import { Router, type Request } from "express";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { QUESTIONNAIRES, QUESTIONNAIRE_TYPES, SCREENING_MESSAGES, isValidMobile, normalizePhone, scoreQuestionnaire, screeningOutcome, validateAnswers, type QuestionnaireType } from "@toranj/shared";
import { prisma, parseJson } from "../lib/prisma.js";
import { validate, zOptionalString } from "../lib/validate.js";
import { badRequest, forbidden, notFound } from "../lib/errors.js";
import { requireAuth, requireStaff, requireAdminOrSecretary, requireRole } from "../middleware/auth.js";
import { nextNumber } from "../lib/numbering.js";
import { getSetting, getSettingBool } from "../lib/settings.js";
import { sendTemplateSms } from "../lib/sms/service.js";
import { audit } from "../lib/audit.js";
import { assignQuestionnaire, notifyAnalysisShared, notifySubmitted, DEFAULT_QUESTIONNAIRE } from "../lib/questionnaires.js";

export const questionnairesRouter = Router();

const defOf = (type: string) => {
  const d = QUESTIONNAIRES[type as QuestionnaireType];
  if (!d) throw notFound("پرسشنامه یافت نشد");
  return d;
};

async function isAnalyst(req: Request) {
  if (!req.user) return false;
  if (req.user.role === "ADMIN") return true;
  const u = await prisma.user.findUnique({ where: { id: req.user.id }, select: { testAnalyst: true } });
  return !!u?.testAnalyst;
}

const patientSel = { select: { id: true, firstName: true, lastName: true, fileNumber: true, phone: true, birthDate: true, primaryTherapistId: true, primaryTherapist: { select: { user: { select: { firstName: true, lastName: true } } } } } } as const;

function shape(r: any, withAnswers = false) {
  const def = QUESTIONNAIRES[r.type as QuestionnaireType];
  const answers = parseJson<Record<string, number>>(r.answers ?? "null", {}) ?? {};
  return {
    id: r.id,
    type: r.type,
    title: def?.title ?? r.type,
    status: r.status,
    source: r.source,
    patientId: r.patientId,
    patient: r.patient ? { id: r.patient.id, fullName: `${r.patient.firstName} ${r.patient.lastName}`, fileNumber: r.patient.fileNumber, phone: r.patient.phone, therapistName: r.patient.primaryTherapist ? `${r.patient.primaryTherapist.user.firstName} ${r.patient.primaryTherapist.user.lastName}` : null } : null,
    respondentName: r.respondentName,
    respondentPhone: r.respondentPhone,
    subjectName: r.subjectName,
    subjectAge: r.subjectAge,
    leadId: r.leadId,
    analysis: r.analysis,
    shareWithPatient: r.shareWithPatient,
    createdAt: r.createdAt,
    approvedAt: r.approvedAt,
    submittedAt: r.submittedAt,
    analyzedAt: r.analyzedAt,
    scores: def && r.answers ? scoreQuestionnaire(def, answers) : null,
    ...(withAnswers ? { answers } : {}),
  };
}

/* ───────── تکمیل پرسشنامه (سایت عمومی و پنل مراجع) ───────── */
const submitLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 12, standardHeaders: true, legacyHeaders: false, message: { message: "تعداد ارسال‌ها زیاد است؛ کمی بعد دوباره امتحان کنید" } });

const submitSchema = z.object({
  answers: z.record(z.string(), z.number().int().min(0).max(5).nullable()),
  respondentName: zOptionalString,
  respondentPhone: zOptionalString,
  subjectName: zOptionalString,
  subjectAge: zOptionalString,
  responseId: zOptionalString,
});

/** لید CRM برای مهمانی که شماره داده (اگر مراجع کلینیک نباشد) */
async function guestLead(phone: string, def: { title: string }, respondentName: string | null, subjectName: string | null, subjectAge: string | null, note: string): Promise<string | null> {
  const patient = await prisma.patient.findFirst({ where: { phone }, select: { id: true } });
  if (patient) return null;
  const existing = await prisma.lead.findFirst({ where: { phone, status: { in: ["NEW", "CONTACTED", "INTERESTED"] } } });
  const [firstName, ...rest] = (respondentName ?? "").trim().split(/\s+/).filter(Boolean);
  const lead = existing ?? (await prisma.lead.create({ data: { leadNumber: await nextNumber("lead", "L-"), firstName: firstName ?? "مراجع سایت", lastName: rest.join(" "), phone, source: "WEBSITE", interest: `${def.title}${subjectName ? ` برای ${subjectName}` : ""}` } }));
  await prisma.leadActivity.create({ data: { leadId: lead.id, type: "NOTE", content: `${note}${subjectName ? ` (کودک: ${subjectName}${subjectAge ? `، سن ${subjectAge}` : ""})` : subjectAge ? ` (سن کودک: ${subjectAge})` : ""}`, byName: "سایت" } });
  return lead.id;
}

/** نتیجه غربالگری برای مهمان: فقط «در محدوده معمول» یا «نیاز به بررسی دقیق‌تر» (بدون نمره) + پیامک اختیاری */
async function guestOutcome(responseId: string, phone: string, subjectName: string | null, scores: ReturnType<typeof scoreQuestionnaire>) {
  const outcome = screeningOutcome(scores);
  if (await getSettingBool("sms.autoScreening", true)) {
    await sendTemplateSms(outcome === "refer" ? "screening_refer" : "screening_typical", phone, { child: subjectName || "کودک شما" }, { related: { type: "questionnaire", id: responseId } }).catch((e) => console.error("screening sms", e));
  }
  const d = SCREENING_MESSAGES[outcome];
  const message = { title: (await getSetting(`screening.${outcome}Title`, d.title)) || d.title, text: (await getSetting(`screening.${outcome}Text`, d.text)) || d.text };
  return { outcome, message };
}

const startLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false, message: { message: "درخواست‌های زیاد؛ کمی بعد دوباره امتحان کنید" } });

/**
 * مهمان سایت قبل از شروع آزمون شماره می‌دهد؛ یک ردیف «شروع‌شده» ساخته می‌شود تا اگر آزمون را نیمه‌کاره رها کرد،
 * کلینیک بتواند تماس بگیرد. شناسه برگشتی هنگام ارسال پاسخ‌ها فرستاده می‌شود.
 */
questionnairesRouter.post("/start/:type", startLimiter, async (req, res) => {
  const def = defOf(String(req.params.type));
  const body = validate(z.object({ phone: z.string().min(10, "شماره موبایل را وارد کنید"), respondentName: zOptionalString, subjectName: zOptionalString, subjectAge: zOptionalString }), req.body);
  const phone = normalizePhone(body.phone);
  if (!isValidMobile(phone)) throw badRequest("شماره موبایل معتبر نیست (مثال: ۰۹۱۲۱۲۳۴۵۶۷)");
  const clip = (v?: string | null) => (v?.trim() ? v.trim().slice(0, 80) : null);
  const extra = { respondentName: clip(body.respondentName), subjectName: clip(body.subjectName), subjectAge: clip(body.subjectAge) };
  const recent = await prisma.questionnaireResponse.findFirst({ where: { type: def.type, source: "PUBLIC", status: "STARTED", respondentPhone: phone, createdAt: { gte: new Date(Date.now() - 7 * 86400_000) } }, orderBy: { createdAt: "desc" } });
  if (recent) {
    await prisma.questionnaireResponse.update({ where: { id: recent.id }, data: { respondentName: extra.respondentName ?? recent.respondentName, subjectName: extra.subjectName ?? recent.subjectName, subjectAge: extra.subjectAge ?? recent.subjectAge } });
    return res.json({ id: recent.id });
  }
  const leadId = await guestLead(phone, def, extra.respondentName, extra.subjectName, extra.subjectAge, `${def.title} را در سایت شروع کرد`);
  const r = await prisma.questionnaireResponse.create({ data: { ...extra, type: def.type, source: "PUBLIC", status: "STARTED", respondentPhone: phone, leadId } });
  res.status(201).json({ id: r.id });
});

/**
 * مراجع عضو (وارد شده): پاسخ در پرونده خودش ثبت می‌شود (اگر پرسشنامه ارسال‌شده‌ای داشته باشد همان تکمیل می‌شود).
 * مهمان سایت: شماره لازم است (معمولاً قبل از شروع با /start ثبت شده)؛ به‌عنوان لید در CRM ثبت می‌شود و نتیجه غربالگری (معمول / نیاز به بررسی، بدون نمره) همان لحظه برمی‌گردد.
 */
questionnairesRouter.post("/submit/:type", submitLimiter, async (req, res) => {
  const def = defOf(String(req.params.type));
  const body = validate(submitSchema, req.body);
  const v = validateAnswers(def, body.answers);
  if (!v.ok) throw badRequest(`به همه سؤال‌ها پاسخ دهید (${v.missing.length} سؤال بی‌پاسخ، مثلاً سؤال ${v.missing.slice(0, 5).join("، ")})`);
  const scores = JSON.stringify(scoreQuestionnaire(def, v.clean));
  const answers = JSON.stringify(v.clean);
  const extra = { respondentName: body.respondentName ?? null, subjectName: body.subjectName ?? null, subjectAge: body.subjectAge ?? null };

  if (req.user?.role === "PATIENT" && req.user.patientId) {
    const patientId = req.user.patientId;
    const target = body.responseId
      ? await prisma.questionnaireResponse.findFirst({ where: { id: body.responseId, patientId, status: "ASSIGNED" } })
      : await prisma.questionnaireResponse.findFirst({ where: { patientId, type: def.type, status: { in: ["ASSIGNED", "PENDING_APPROVAL"] } }, orderBy: { createdAt: "desc" } });
    const data = { ...extra, respondentPhone: req.user.phone, answers, scores, status: "SUBMITTED", submittedAt: new Date() };
    const r = target
      ? await prisma.questionnaireResponse.update({ where: { id: target.id }, data })
      : await prisma.questionnaireResponse.create({ data: { ...data, type: def.type, source: "SELF", patientId } });
    await notifySubmitted(r.id);
    await audit(req.user.id, "submit", "questionnaire", r.id);
    return res.status(201).json({ ok: true, id: r.id, member: true });
  }

  // مهمان (یا کارمندی که از سایت عمومی تکمیل می‌کند)
  const result = scoreQuestionnaire(def, v.clean);
  // مسیر جدید: شماره قبل از شروع ثبت شده (ردیف «شروع‌شده»)
  if (body.responseId) {
    const started = await prisma.questionnaireResponse.findFirst({ where: { id: body.responseId, source: "PUBLIC", status: "STARTED" } });
    if (started) {
      const r = await prisma.questionnaireResponse.update({
        where: { id: started.id },
        data: { answers, scores, status: "SUBMITTED", submittedAt: new Date(), respondentName: extra.respondentName ?? started.respondentName, subjectName: extra.subjectName ?? started.subjectName, subjectAge: extra.subjectAge ?? started.subjectAge },
      });
      if (r.leadId) await prisma.leadActivity.create({ data: { leadId: r.leadId, type: "NOTE", content: `${def.title} را در سایت کامل کرد`, byName: "سایت" } });
      await notifySubmitted(r.id);
      const res2 = await guestOutcome(r.id, r.respondentPhone ?? "", r.subjectName, result);
      return res.status(201).json({ ok: true, id: r.id, member: false, ...res2 });
    }
  }
  const phone = normalizePhone(body.respondentPhone ?? "");
  if (!isValidMobile(phone)) throw badRequest("شماره موبایل معتبر نیست (مثال: 09123456789)");
  const leadId = await guestLead(phone, def, extra.respondentName, extra.subjectName, extra.subjectAge, `${def.title} را از سایت تکمیل کرد`);
  // پاسخ مهمان مستقیم به پرونده وصل نمی‌شود؛ اگر شماره با مراجعی یکی باشد، کارکنان در بخش تحلیل آن را متصل می‌کنند
  const r = await prisma.questionnaireResponse.create({ data: { ...extra, type: def.type, source: "PUBLIC", status: "SUBMITTED", respondentPhone: phone, leadId, answers, scores, submittedAt: new Date() } });
  await notifySubmitted(r.id);
  const res2 = await guestOutcome(r.id, phone, r.subjectName, result);
  res.status(201).json({ ok: true, id: r.id, member: false, ...res2 });
});

questionnairesRouter.use(requireAuth);

/* ───────── مراجع ───────── */
questionnairesRouter.get("/my", requireRole("PATIENT"), async (req, res) => {
  const rows = await prisma.questionnaireResponse.findMany({ where: { patientId: req.user!.patientId ?? "-", status: { not: "DECLINED" }, NOT: { status: "PENDING_APPROVAL" } }, orderBy: { createdAt: "desc" } });
  res.json({
    items: rows.map((r) => {
      const s = shape(r);
      const shared = r.status === "ANALYZED" && r.shareWithPatient;
      return { ...s, analysis: shared ? r.analysis : null, scores: shared ? s.scores : null };
    }),
  });
});

/* ───────── کارکنان ───────── */
questionnairesRouter.get("/", requireStaff, async (req, res) => {
  const where: any = {};
  if (req.query.status) where.status = String(req.query.status);
  if (req.query.patientId) where.patientId = String(req.query.patientId);
  if (req.query.type) where.type = String(req.query.type);
  const analyst = await isAnalyst(req);
  // درمانگر بدون دسترسی تحلیل فقط پرسشنامه مراجعین خودش را می‌بیند
  if (req.user!.role === "THERAPIST" && !analyst) where.patient = { primaryTherapistId: req.user!.therapistId ?? "-" };
  const rows = await prisma.questionnaireResponse.findMany({ where, include: { patient: patientSel }, orderBy: { updatedAt: "desc" }, take: 300 });
  const base: any = req.user!.role === "THERAPIST" && !analyst ? { patient: { primaryTherapistId: req.user!.therapistId ?? "-" } } : {};
  const grouped = await prisma.questionnaireResponse.groupBy({ by: ["status"], where: base, _count: { _all: true } });
  const counts = Object.fromEntries(grouped.map((g) => [g.status, g._count._all]));
  res.json({ items: rows.map((r) => shape(r)), counts, canAnalyze: analyst });
});

questionnairesRouter.get("/:id", requireStaff, async (req, res) => {
  const r = await prisma.questionnaireResponse.findUnique({ where: { id: String(req.params.id) }, include: { patient: patientSel } });
  if (!r) throw notFound("پرسشنامه یافت نشد");
  const analyst = await isAnalyst(req);
  if (req.user!.role === "THERAPIST" && !analyst && r.patient?.primaryTherapistId !== req.user!.therapistId) throw forbidden();
  const ids = [r.approvedById, r.analyzedById, r.requestedById].filter(Boolean) as string[];
  const users = await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, firstName: true, lastName: true } });
  const nameOf = (id: string | null) => { const u = users.find((x) => x.id === id); return u ? `${u.firstName} ${u.lastName}` : null; };
  // برای پاسخ مهمان: مراجعی با همین شماره (برای اتصال به پرونده)
  const match = !r.patientId && r.respondentPhone ? await prisma.patient.findFirst({ where: { phone: r.respondentPhone }, select: { id: true, firstName: true, lastName: true, fileNumber: true } }) : null;
  res.json({ item: { ...shape(r, true), approvedBy: nameOf(r.approvedById), analyzedBy: nameOf(r.analyzedById) }, canAnalyze: analyst, phoneMatch: match ? { id: match.id, fullName: `${match.firstName} ${match.lastName}`, fileNumber: match.fileNumber } : null });
});

/** ارسال مستقیم پرسشنامه برای یک مراجع (از پرونده یا فرم مراجع جدید) */
questionnairesRouter.post("/send", requireStaff, async (req, res) => {
  const body = validate(z.object({ patientId: z.string().min(1), type: z.enum(QUESTIONNAIRE_TYPES).optional() }), req.body);
  const type = body.type ?? DEFAULT_QUESTIONNAIRE;
  const p = await prisma.patient.findUnique({ where: { id: body.patientId }, select: { id: true, primaryTherapistId: true } });
  if (!p) throw notFound("مراجع یافت نشد");
  if (req.user!.role === "THERAPIST" && p.primaryTherapistId !== req.user!.therapistId && !(await isAnalyst(req))) throw forbidden();
  const open = await prisma.questionnaireResponse.findFirst({ where: { patientId: p.id, type, status: { in: ["ASSIGNED", "PENDING_APPROVAL"] } } });
  if (open?.status === "ASSIGNED") throw badRequest("این پرسشنامه قبلاً برای مراجع ارسال شده و منتظر تکمیل است");
  const r = open ?? (await prisma.questionnaireResponse.create({ data: { type, patientId: p.id, source: "STAFF", requestedById: req.user!.id } }));
  const out = await assignQuestionnaire(r.id, req.user!.id);
  await audit(req.user!.id, "send", "questionnaire", r.id);
  res.status(201).json({ item: out });
});

questionnairesRouter.post("/:id/approve", requireAdminOrSecretary, async (req, res) => {
  const r = await prisma.questionnaireResponse.findUnique({ where: { id: String(req.params.id) } });
  if (!r || r.status !== "PENDING_APPROVAL") throw notFound("درخواست یافت نشد یا قبلاً بررسی شده");
  const out = await assignQuestionnaire(r.id, req.user!.id);
  await audit(req.user!.id, "approve", "questionnaire", r.id);
  res.json({ item: out });
});

questionnairesRouter.post("/:id/decline", requireAdminOrSecretary, async (req, res) => {
  const r = await prisma.questionnaireResponse.findUnique({ where: { id: String(req.params.id) } });
  if (!r || r.status !== "PENDING_APPROVAL") throw notFound("درخواست یافت نشد یا قبلاً بررسی شده");
  await prisma.questionnaireResponse.update({ where: { id: r.id }, data: { status: "DECLINED", approvedById: req.user!.id, approvedAt: new Date() } });
  await audit(req.user!.id, "decline", "questionnaire", r.id);
  res.json({ ok: true });
});

/** اتصال پاسخ مهمان سایت به پرونده مراجع */
questionnairesRouter.post("/:id/link", requireStaff, async (req, res) => {
  const body = validate(z.object({ patientId: z.string().min(1) }), req.body);
  const r = await prisma.questionnaireResponse.findUnique({ where: { id: String(req.params.id) } });
  if (!r) throw notFound("پرسشنامه یافت نشد");
  const p = await prisma.patient.findUnique({ where: { id: body.patientId }, select: { id: true } });
  if (!p) throw notFound("مراجع یافت نشد");
  await prisma.questionnaireResponse.update({ where: { id: r.id }, data: { patientId: p.id } });
  await audit(req.user!.id, "link", "questionnaire", r.id, { patientId: p.id });
  res.json({ ok: true });
});

/** تحلیل آزمون: فقط مدیر و کاربرانی که دسترسی «تحلیل آزمون‌ها» دارند */
questionnairesRouter.patch("/:id/analysis", requireStaff, async (req, res) => {
  if (!(await isAnalyst(req))) throw forbidden();
  const body = validate(z.object({ analysis: z.string().max(20000).optional(), shareWithPatient: z.boolean().optional(), finalize: z.boolean().optional() }), req.body);
  const r = await prisma.questionnaireResponse.findUnique({ where: { id: String(req.params.id) } });
  if (!r || !["SUBMITTED", "ANALYZED"].includes(r.status)) throw badRequest("این پرسشنامه هنوز تکمیل نشده است");
  const finalize = body.finalize ?? r.status === "ANALYZED";
  const share = body.shareWithPatient ?? r.shareWithPatient;
  const out = await prisma.questionnaireResponse.update({
    where: { id: r.id },
    data: { analysis: body.analysis ?? r.analysis, shareWithPatient: share, ...(finalize ? { status: "ANALYZED", analyzedById: req.user!.id, analyzedAt: r.analyzedAt ?? new Date() } : {}) },
  });
  if (finalize && share && (!r.shareWithPatient || r.status !== "ANALYZED")) await notifyAnalysisShared(r.id);
  await audit(req.user!.id, "analyze", "questionnaire", r.id, { finalize, share });
  res.json({ item: shape(out) });
});

questionnairesRouter.delete("/:id", requireRole("ADMIN"), async (req, res) => {
  const r = await prisma.questionnaireResponse.findUnique({ where: { id: String(req.params.id) } });
  if (!r) throw notFound();
  await prisma.questionnaireResponse.delete({ where: { id: r.id } });
  await audit(req.user!.id, "delete", "questionnaire", r.id);
  res.json({ ok: true });
});
