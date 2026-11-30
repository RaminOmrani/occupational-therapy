import fs from "node:fs";
import { Router } from "express";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { normalizePhone, isValidMobile, formatJalali } from "@toranj/shared";
import { prisma } from "../lib/prisma.js";
import { validate, zOptionalString } from "../lib/validate.js";
import { badRequest, notFound } from "../lib/errors.js";
import { requireAdminOrSecretary, requireAdmin } from "../middleware/auth.js";
import { nextNumber } from "../lib/numbering.js";
import { audit } from "../lib/audit.js";
import { RESOURCES, resourcePath } from "../lib/resources.js";

/** عمومی: ثبت شماره و دریافت لینک دانلود */
export const publicDownloadsRouter = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { message: "درخواست‌های زیاد؛ لطفاً چند دقیقه بعد تلاش کنید" } });

publicDownloadsRouter.post("/:key", limiter, async (req, res) => {
  const key = String(req.params.key);
  const r = RESOURCES[key];
  if (!r) throw notFound("فایل یافت نشد");
  const body = validate(z.object({ phone: z.string().min(10, "شماره موبایل را وارد کنید"), name: zOptionalString, childAge: zOptionalString }), req.body);
  const phone = normalizePhone(body.phone);
  if (!isValidMobile(phone)) throw badRequest("شماره موبایل معتبر نیست (مثال: ۰۹۱۲۱۲۳۴۵۶۷)");
  const name = body.name?.trim().slice(0, 80) || undefined;
  const childAge = body.childAge?.trim().slice(0, 40) || undefined;
  const row = await prisma.resourceDownload.upsert({
    where: { resource_phone: { resource: key, phone } },
    create: { resource: key, phone, name, childAge },
    update: { count: { increment: 1 }, lastAt: new Date(), ...(name ? { name } : {}), ...(childAge ? { childAge } : {}) },
  });
  const base = `/api/public/downloads/${key}/file?t=${row.id}`;
  res.json({ ok: true, url: base, viewUrl: `${base}&inline=1` });
});

/** ارسال فایل؛ فقط با شناسه ثبت شماره */
publicDownloadsRouter.get("/:key/file", async (req, res) => {
  const key = String(req.params.key);
  const file = resourcePath(key);
  const t = String(req.query.t ?? "");
  if (!file || !t) throw notFound("فایل یافت نشد");
  const row = await prisma.resourceDownload.findUnique({ where: { id: t } });
  if (!row || row.resource !== key) throw notFound("لینک دانلود معتبر نیست؛ لطفاً از صفحه سایت دوباره شماره را ثبت کنید");
  if (!fs.existsSync(file)) throw notFound("فایل یافت نشد");
  const name = RESOURCES[key].file;
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `${req.query.inline ? "inline" : "attachment"}; filename="${name}"`);
  res.setHeader("Cache-Control", "private, max-age=3600");
  res.sendFile(file);
});

/** پنل: فهرست شماره‌های ثبت‌شده برای دانلود */
export const downloadsRouter = Router();
downloadsRouter.use(requireAdminOrSecretary);

function whereOf(q: Record<string, unknown>) {
  const s = typeof q.q === "string" ? q.q.trim() : "";
  const resource = typeof q.resource === "string" && q.resource ? q.resource : undefined;
  const digits = normalizePhone(s);
  return {
    ...(resource ? { resource } : {}),
    ...(s ? { OR: [{ phone: { contains: /^\d+$/.test(digits) ? digits : s } }, { name: { contains: s } }] } : {}),
  };
}

downloadsRouter.get("/", async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const take = 50;
  const where = whereOf(req.query);
  const [items, total, all, today, counts] = await Promise.all([
    prisma.resourceDownload.findMany({ where, orderBy: { lastAt: "desc" }, skip: (page - 1) * take, take }),
    prisma.resourceDownload.count({ where }),
    prisma.resourceDownload.count(),
    prisma.resourceDownload.count({ where: { createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } } }),
    prisma.resourceDownload.aggregate({ _sum: { count: true } }),
  ]);
  res.json({
    items: items.map((i) => ({ ...i, resourceTitle: RESOURCES[i.resource]?.title ?? i.resource })),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / take)),
    stats: { people: all, today, downloads: counts._sum.count ?? 0 },
    resources: Object.entries(RESOURCES).map(([key, r]) => ({ key, title: r.title, page: r.page })),
  });
});

/** خروجی اکسل (CSV با BOM برای نمایش درست فارسی) */
downloadsRouter.get("/export.csv", async (req, res) => {
  const items = await prisma.resourceDownload.findMany({ where: whereOf(req.query), orderBy: { createdAt: "desc" } });
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [["شماره موبایل", "نام", "سن کودک", "فایل", "تعداد دانلود", "اولین دانلود", "آخرین دانلود"].map(esc).join(",")];
  for (const i of items) {
    rows.push([i.phone, i.name, i.childAge, RESOURCES[i.resource]?.title ?? i.resource, i.count, formatJalali(i.createdAt, { digits: "en" }), formatJalali(i.lastAt, { digits: "en" })].map(esc).join(","));
  }
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="downloads.csv"`);
  res.send("﻿" + rows.join("\r\n"));
});

/** انتقال به لیدهای CRM برای پیگیری تلفنی */
downloadsRouter.post("/:id/lead", async (req, res) => {
  const row = await prisma.resourceDownload.findUnique({ where: { id: String(req.params.id) } });
  if (!row) throw notFound();
  const existing = await prisma.lead.findFirst({ where: { phone: row.phone, status: { in: ["NEW", "CONTACTED", "INTERESTED"] } } });
  const title = RESOURCES[row.resource]?.title ?? row.resource;
  const [firstName, ...rest] = (row.name ?? "").split(/\s+/).filter(Boolean);
  const lead =
    existing ??
    (await prisma.lead.create({ data: { leadNumber: await nextNumber("lead", "L-"), firstName: firstName ?? "دانلودکننده فایل", lastName: rest.join(" "), phone: row.phone, source: "WEBSITE", interest: `دانلود فایل رایگان: ${title}${row.childAge ? ` (سن کودک: ${row.childAge})` : ""}` } }));
  await prisma.leadActivity.create({ data: { leadId: lead.id, type: "NOTE", content: `فایل «${title}» را از سایت دانلود کرده است`, byName: `${req.user!.firstName} ${req.user!.lastName}`.trim() } });
  await prisma.resourceDownload.update({ where: { id: row.id }, data: { leadId: lead.id } });
  await audit(req.user!.id, "CREATE", "Lead", lead.id, { fromDownload: row.id });
  res.json({ ok: true, leadId: lead.id, existed: !!existing });
});

downloadsRouter.delete("/:id", requireAdmin, async (req, res) => {
  await prisma.resourceDownload.delete({ where: { id: String(req.params.id) } });
  await audit(req.user!.id, "DELETE", "ResourceDownload", String(req.params.id));
  res.json({ ok: true });
});
