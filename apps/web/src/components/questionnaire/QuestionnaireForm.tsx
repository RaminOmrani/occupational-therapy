"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CheckCircle2, Send, Info, LogIn, Play, Phone, SearchCheck, CalendarClock } from "lucide-react";
import { SCREENING_MESSAGES, toPersianDigits, type QuestionnaireDef, type ScreeningOutcome } from "@toranj/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Button, Field, Input } from "@/components/ui";
import { cn } from "@/lib/utils";

type Answers = Record<string, number>;

/**
 * فرم تکمیل پرسشنامه (پروفایل حسی و ...)؛ هم در سایت عمومی و هم در پنل مراجع.
 * مراجع وارد شده: پاسخ در پرونده خودش ثبت می‌شود.
 * مهمان: اول شماره موبایل (و اختیاری نام والد، نام و سن کودک) را می‌دهد و «شروع آزمون» می‌زند؛
 * بعد از ارسال، فقط پیام کوتاه نتیجه (در محدوده معمول / نیاز به بررسی دقیق‌تر) نشان داده می‌شود؛ نمره و جزئیات فقط در پنل کلینیک است.
 * پاسخ‌ها تا ارسال، در همین مرورگر نگه داشته می‌شوند تا با بستن صفحه از دست نروند.
 */
export function QuestionnaireForm({ def, responseId, onDone, loginHref }: { def: QuestionnaireDef; responseId?: string; onDone?: () => void; loginHref?: string }) {
  const { user, loading: authLoading } = useAuth();
  const member = user?.role === "PATIENT";
  const draftKey = `q-draft:${def.type}:${responseId ?? "new"}`;
  const [answers, setAnswers] = useState<Answers>({});
  const [info, setInfo] = useState({ respondentName: "", respondentPhone: "", subjectName: "", subjectAge: "" });
  const [missing, setMissing] = useState<number[]>([]);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [startId, setStartId] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [result, setResult] = useState<ScreeningOutcome | null>(null);
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) { const d = JSON.parse(raw); if (d.answers) setAnswers(d.answers); if (d.info) setInfo((v) => ({ ...v, ...d.info })); if (d.startId) setStartId(d.startId); }
    } catch { /* ذخیره موقت در دسترس نیست */ }
    loaded.current = true;
  }, [draftKey]);
  useEffect(() => {
    if (!loaded.current) return;
    try { localStorage.setItem(draftKey, JSON.stringify({ answers, info, startId })); } catch { /* ignore */ }
  }, [answers, info, startId, draftKey]);
  useEffect(() => {
    if (member && user) setInfo((v) => ({ ...v, respondentName: v.respondentName || `${user.firstName} ${user.lastName}` }));
  }, [member, user]);

  const allNos = useMemo(() => def.sections.flatMap((s) => s.items.map((i) => i.no)), [def]);
  const answered = allNos.filter((n) => typeof answers[String(n)] === "number").length;
  const pct = Math.round((answered / allNos.length) * 100);

  const pick = (no: number, v: number) => {
    setAnswers((a) => ({ ...a, [String(no)]: v }));
    if (missing.includes(no)) setMissing((m) => m.filter((x) => x !== no));
  };

  const start = async () => {
    if (!/^(0?9\d{9}|989\d{9})$/.test(info.respondentPhone.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/\D/g, ""))) return toast.error("شماره موبایل را درست وارد کنید (مثال: ۰۹۱۲۱۲۳۴۵۶۷)");
    setStarting(true);
    try {
      const r = await api.post<{ id: string }>(`/questionnaires/start/${def.type}`, { phone: info.respondentPhone, respondentName: info.respondentName || undefined, subjectName: info.subjectName || undefined, subjectAge: info.subjectAge || undefined });
      setStartId(r.id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e: any) { toast.error(e.message); } finally { setStarting(false); }
  };

  const submit = async () => {
    const miss = allNos.filter((n) => typeof answers[String(n)] !== "number");
    if (miss.length) {
      setMissing(miss);
      toast.error(`${toPersianDigits(miss.length)} سؤال هنوز پاسخ داده نشده است`);
      document.getElementById(`q-${miss[0]}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSending(true);
    try {
      const r = await api.post<{ outcome?: ScreeningOutcome }>(`/questionnaires/submit/${def.type}`, { answers, ...info, responseId: member ? responseId : startId ?? undefined });
      if (!member && r.outcome) setResult(r.outcome);
      try { localStorage.removeItem(draftKey); } catch { /* ignore */ }
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      onDone?.();
    } catch (e: any) { toast.error(e.message); } finally { setSending(false); }
  };

  if (done && result && !member) {
    const msg = SCREENING_MESSAGES[result];
    const refer = result === "refer";
    return (
      <div className="space-y-4">
        <div className={cn("card p-6 text-center sm:p-8", refer ? "border-amber-400/50 bg-amber-400/5" : "border-sage-300 bg-sage-100/40")}>
          {refer ? <SearchCheck className="mx-auto h-12 w-12 text-amber-600" /> : <CheckCircle2 className="mx-auto h-12 w-12 text-sage-600" />}
          <h2 className="mt-3 text-xl font-black text-brand-900">{msg.title}</h2>
          <p className="mx-auto mt-3 max-w-xl text-base leading-8 text-slate-700">{msg.text}</p>
          {!refer && <p className="mx-auto mt-3 flex max-w-xl items-center justify-center gap-1.5 text-xs text-slate-500"><CalendarClock className="h-4 w-4" />پیشنهاد: ۲ تا ۳ ماه دیگر دوباره همین تست را انجام دهید.</p>}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link href="/book" className={refer ? "btn-primary" : "btn-secondary"}>{refer ? "درخواست نوبت ارزیابی" : "نوبت مشاوره"}</Link>
            <Link href="/contact" className="btn-secondary">تماس با کلینیک</Link>
          </div>
        </div>
        <p className="mx-auto max-w-xl text-center text-xs leading-6 text-slate-500">پاسخ‌ها برای کاردرمانگر کلینیک هم ارسال شد. این غربالگری به‌تنهایی تشخیص نیست و فقط نشان می‌دهد که آیا بررسی دقیق‌تر لازم است یا نه.</p>
      </div>
    );
  }

  if (done) {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="mx-auto h-14 w-14 text-sage-600" />
        <h2 className="mt-4 text-xl font-black text-brand-900">پاسخ‌ها با موفقیت ثبت شد</h2>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-7 text-slate-600">
          {member ? "پرسشنامه در پرونده شما ثبت شد و برای کاردرمانگر ارسال شد. پس از بررسی، نتیجه در بخش «پرسشنامه‌ها» پنل شما نمایش داده می‌شود." : "پاسخ‌ها برای کاردرمانگر کلینیک ارسال شد. پس از بررسی، همکاران ما برای توضیح نتیجه و در صورت نیاز تعیین وقت ارزیابی با شما تماس می‌گیرند."}
        </p>
        <p className="mx-auto mt-2 max-w-lg text-xs leading-6 text-slate-400">این پرسشنامه به‌تنهایی تشخیص‌دهنده نیست و نتیجه آن باید در کنار سایر اطلاعات رشد و عملکرد کودک توسط متخصص تفسیر شود.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {member ? <Link href="/panel/my/questionnaires" className="btn-primary">پرسشنامه‌های من</Link> : <Link href="/book" className="btn-primary">درخواست نوبت ارزیابی</Link>}
          <Link href="/" className="btn-secondary">صفحه اصلی</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {!authLoading && !member && !startId && (
        <div className="card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-brand-900">شروع آزمون</h2>
            {loginHref && <Link href={loginHref} className="flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"><LogIn className="h-4 w-4" />مراجع کلینیک هستید؟ وارد شوید تا در پرونده‌تان ثبت شود</Link>}
          </div>
          <p className="mb-4 text-sm leading-7 text-slate-600">برای شروع، شماره موبایل خود را وارد کنید. بعد از پاسخ به سؤال‌ها، نتیجه همین‌جا نمایش داده می‌شود.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="شماره موبایل" required className="sm:col-span-2">
              <div className="relative">
                <Phone className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input value={info.respondentPhone} onChange={(e) => setInfo({ ...info, respondentPhone: e.target.value })} dir="ltr" inputMode="tel" className="num pr-9 text-left" placeholder="09121234567" autoComplete="tel" />
              </div>
            </Field>
            <Field label="نام والد (اختیاری)"><Input value={info.respondentName} onChange={(e) => setInfo({ ...info, respondentName: e.target.value })} autoComplete="name" /></Field>
            <Field label="نام کودک (اختیاری)"><Input value={info.subjectName} onChange={(e) => setInfo({ ...info, subjectName: e.target.value })} /></Field>
            <Field label="سن کودک (اختیاری)"><Input value={info.subjectAge} onChange={(e) => setInfo({ ...info, subjectAge: e.target.value })} placeholder="مثلاً ۵ سال و ۳ ماه" /></Field>
          </div>
          <Button size="lg" className="mt-5 w-full sm:w-auto" loading={starting} onClick={start} icon={<Play className="h-4 w-4" />}>شروع آزمون</Button>
          <p className="mt-3 text-xs leading-6 text-slate-400">شماره شما فقط نزد کلینیک می‌ماند و برای اعلام نتیجه و هماهنگی استفاده می‌شود.</p>
        </div>
      )}
      {!authLoading && !member && startId && (info.subjectName || info.respondentPhone) && (
        <div className="card flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs text-slate-600">
          <span>آزمون برای <b>{info.subjectName || "کودک شما"}</b> · <span className="num" dir="ltr">{toPersianDigits(info.respondentPhone)}</span></span>
          <button type="button" className="text-brand-700 hover:underline" onClick={() => setStartId(null)}>ویرایش مشخصات</button>
        </div>
      )}
      {member && (
        <div className="card grid gap-4 p-5 sm:grid-cols-2">
          <Field label="نام کودک (اگر پرسشنامه برای فرزندتان است)"><Input value={info.subjectName} onChange={(e) => setInfo({ ...info, subjectName: e.target.value })} /></Field>
          <Field label="سن کودک"><Input value={info.subjectAge} onChange={(e) => setInfo({ ...info, subjectAge: e.target.value })} placeholder="مثلاً ۵ سال و ۳ ماه" /></Field>
        </div>
      )}

      {(member || startId) && <>
      <div className="card p-4 text-xs leading-6 text-slate-600">
        <p className="flex items-start gap-1.5"><Info className="mt-1 h-4 w-4 shrink-0 text-brand-600" />{def.respondentHint} برای هر جمله، گزینه‌ای را انتخاب کنید که بیشتر با رفتار معمول کودک مطابقت دارد.</p>
        <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6">
          {def.scale.map((sc) => <div key={sc.value} className="rounded-lg bg-sand-100 px-2 py-1.5 text-center"><b className="block text-slate-700">{sc.label}</b><span className="text-[10px] text-slate-500">{sc.hint}</span></div>)}
        </div>
      </div>

      <div className="sticky top-2 z-20 rounded-2xl border border-sand-200 bg-white/95 px-4 py-3 shadow-soft backdrop-blur">
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="font-medium text-slate-600"><span className="num">{toPersianDigits(answered)}</span> از <span className="num">{toPersianDigits(allNos.length)}</span> سؤال</span>
          <span className="num font-bold text-brand-700">{toPersianDigits(pct)}٪</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-sand-200"><div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${pct}%` }} /></div>
      </div>

      {def.sections.map((sec) => (
        <section key={sec.key} className="card overflow-hidden">
          <h2 className="border-b border-sand-200 bg-brand-50 px-5 py-3 font-bold text-brand-900">{sec.title}</h2>
          <ol className="divide-y divide-sand-100">
            {sec.items.map((it) => {
              const val = answers[String(it.no)];
              const isMissing = missing.includes(it.no);
              return (
                <li key={it.no} id={`q-${it.no}`} className={cn("px-4 py-4 sm:px-5", isMissing && "bg-coral-500/10")}>
                  <p className="text-sm leading-7 text-slate-800"><span className="num ml-1.5 inline-grid h-6 min-w-6 place-items-center rounded-full bg-sand-200 px-1.5 text-xs font-bold text-slate-600">{toPersianDigits(it.no)}</span>{it.text}</p>
                  <div className="mt-3 grid grid-cols-3 gap-1.5 sm:grid-cols-6" role="radiogroup" aria-label={`سؤال ${it.no}`}>
                    {def.scale.map((sc) => (
                      <button key={sc.value} type="button" role="radio" aria-checked={val === sc.value} onClick={() => pick(it.no, sc.value)} className={cn("rounded-xl border px-1 py-2 text-[11px] font-medium leading-4 transition sm:text-xs", val === sc.value ? "border-brand-600 bg-brand-600 text-white shadow-sm" : "border-sand-300 bg-white text-slate-600 hover:border-brand-400")}>
                        {sc.label}
                      </button>
                    ))}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}

      <div className="card flex flex-col items-center gap-3 p-5 text-center">
        <p className="text-xs leading-6 text-slate-500">{member ? "با ارسال، پاسخ‌ها برای کاردرمانگر کلینیک فرستاده می‌شود." : "با ارسال، نتیجه همین‌جا نمایش داده می‌شود و پاسخ‌ها برای کاردرمانگر کلینیک هم فرستاده می‌شود."} این پرسشنامه به‌تنهایی تشخیص‌دهنده نیست.</p>
        <Button size="lg" loading={sending} onClick={submit} icon={<Send className="h-4 w-4" />}>{member ? "ارسال پاسخ‌ها" : "ارسال و دیدن نتیجه"}</Button>
      </div>
      </>}
    </div>
  );
}
