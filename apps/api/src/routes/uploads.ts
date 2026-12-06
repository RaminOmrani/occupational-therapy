import { Router } from "express";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireStaff, requireAdmin, canAccessPatient } from "../middleware/auth.js";
import { setSetting } from "../lib/settings.js";
import { badRequest, forbidden } from "../lib/errors.js";
import { validate } from "../lib/validate.js";
import { hasFfmpeg, prepareUploadedVideo, videoJobStatus } from "../lib/video.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR = path.resolve(__dirname, "../../uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase().slice(0, 8);
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`);
  },
});
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"];
const upload = multer({ storage, limits: { fileSize: 8 * 1024 * 1024 }, fileFilter: (_req, file, cb) => (ALLOWED.includes(file.mimetype) ? cb(null, true) : cb(badRequest("فقط تصویر یا PDF مجاز است"))) });

export const uploadsRouter = Router();
uploadsRouter.use(requireAuth, requireStaff);

/** آپلود عمومی (تصویر مقاله، آواتار) */
uploadsRouter.post("/", upload.single("file"), (req, res) => {
  if (!req.file) throw badRequest("فایلی ارسال نشد");
  res.status(201).json({ url: `/uploads/${req.file.filename}`, name: req.file.originalname, size: req.file.size, mimeType: req.file.mimetype });
});

/** مدارک مراجع (عکس نسخه، گزارش پزشکی و...) */
uploadsRouter.post("/patients/:patientId/documents", upload.single("file"), async (req, res) => {
  if (!req.file) throw badRequest("فایلی ارسال نشد");
  const body = validate(z.object({ title: z.string().min(1).optional() }), req.body ?? {});
  const doc = await prisma.document.create({ data: { patientId: String(req.params.patientId), title: body.title || req.file.originalname, fileUrl: `/uploads/${req.file.filename}`, mimeType: req.file.mimetype, size: req.file.size } });
  res.status(201).json({ document: doc });
});

export const documentsRouter = Router();
documentsRouter.use(requireAuth);
documentsRouter.get("/patients/:patientId/documents", async (req, res) => {
  if (!canAccessPatient(req, String(req.params.patientId))) throw forbidden();
  const items = await prisma.document.findMany({ where: { patientId: String(req.params.patientId) }, orderBy: { createdAt: "desc" } });
  res.json({ items });
});
documentsRouter.delete("/documents/:id", requireStaff, async (req, res) => {
  const d = await prisma.document.findUnique({ where: { id: String(req.params.id) } });
  if (d) {
    await prisma.document.delete({ where: { id: d.id } });
    fs.promises.unlink(path.join(UPLOAD_DIR, path.basename(d.fileUrl))).catch(() => null);
  }
  res.json({ ok: true });
});

/** آپلود عکس پروفایل مراجع/کاربر یا لوگوی کلینیک؛ target = patient | user | clinic */
export const avatarRouter = Router();
avatarRouter.use(requireAuth);
avatarRouter.post("/avatar", upload.single("file"), async (req, res) => {
  if (!req.file) throw badRequest("فایلی ارسال نشد");
  if (!req.file.mimetype.startsWith("image/")) throw badRequest("فقط تصویر مجاز است");
  const body = validate(z.object({ target: z.enum(["patient", "user", "clinic"]), id: z.string().optional() }), req.body ?? {});
  const url = `/uploads/${req.file.filename}`;
  const me = req.user!;
  if (body.target === "clinic") {
    if (me.role !== "ADMIN") throw forbidden();
    await setSetting("clinic.logo", url);
  } else if (body.target === "patient") {
    const id = body.id ?? me.patientId ?? "";
    if (!id || !canAccessPatient(req, id)) throw forbidden();
    const p = await prisma.patient.update({ where: { id }, data: { avatar: url } });
    if (p.userId) await prisma.user.update({ where: { id: p.userId }, data: { avatar: url } }).catch(() => null);
  } else {
    const id = body.id ?? me.id;
    if (id !== me.id && me.role !== "ADMIN") throw forbidden();
    const u = await prisma.user.update({ where: { id }, data: { avatar: url }, include: { patient: { select: { id: true } } } });
    if (u.patient) await prisma.patient.update({ where: { id: u.patient.id }, data: { avatar: url } }).catch(() => null);
  }
  res.status(201).json({ url });
});

/** آپلود فایل APK اندروید (فقط مدیر)؛ لینک دانلود در تنظیمات app.apkUrl ثبت می‌شود */
const apkUpload = multer({
  storage: multer.diskStorage({ destination: UPLOAD_DIR, filename: (_req, _file, cb) => cb(null, `zehnesabz-${Date.now()}.apk`) }),
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => (path.extname(file.originalname).toLowerCase() === ".apk" ? cb(null, true) : cb(badRequest("فقط فایل .apk مجاز است"))),
});
export const apkRouter = Router();
apkRouter.use(requireAuth, requireAdmin);
apkRouter.post("/apk", apkUpload.single("file"), async (req, res) => {
  if (!req.file) throw badRequest("فایلی ارسال نشد");
  // نسخه‌های قبلی حذف می‌شوند تا فضای سرور پر نشود
  for (const f of fs.readdirSync(UPLOAD_DIR)) {
    if (/^zehnesabz-\d+\.apk$/.test(f) && f !== req.file.filename) fs.rmSync(path.join(UPLOAD_DIR, f), { force: true });
  }
  const url = `/uploads/${req.file.filename}`;
  await setSetting("app.apkUrl", url);
  res.status(201).json({ url, size: req.file.size });
});

/** آپلود رسانه (صوت، ویدیو، PDF) برای بخش محتوا؛ کارکنان؛ تا ۳۰۰ مگابایت */
const MEDIA_EXT = [".mp3", ".m4a", ".aac", ".ogg", ".wav", ".mp4", ".webm", ".mov", ".m4v", ".3gp", ".mkv", ".pdf", ".epub"];
const mediaUpload = multer({
  storage: multer.diskStorage({ destination: UPLOAD_DIR, filename: (_req, file, cb) => cb(null, `media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${path.extname(file.originalname).toLowerCase().slice(0, 8)}`) }),
  limits: { fileSize: 300 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => (MEDIA_EXT.includes(path.extname(file.originalname).toLowerCase()) ? cb(null, true) : cb(badRequest("فقط فایل صوتی، ویدیویی، PDF یا ePub مجاز است"))),
});
export const mediaRouter = Router();
mediaRouter.use(requireAuth, requireStaff);
mediaRouter.post("/media", mediaUpload.single("file"), (req, res) => {
  if (!req.file) throw badRequest("فایلی ارسال نشد");
  const url = `/uploads/${req.file.filename}`;
  // ویدیوی ناسازگار (HEVC و ...) در پس‌زمینه به H.264 تبدیل می‌شود؛ پنل وضعیت را از /media/status می‌پرسد
  const video = prepareUploadedVideo(req.file.path, url);
  res.status(201).json({ url, name: req.file.originalname, size: req.file.size, mimeType: req.file.mimetype, processing: video.processing, ...(video.reason ? { warning: video.reason } : {}) });
});

/** وضعیت تبدیل ویدیو: processing | done (با آدرس نهایی) | failed */
mediaRouter.get("/media/status", (req, res) => {
  const url = String(req.query.url ?? "");
  const s = videoJobStatus(url);
  res.json(s ?? { state: "none", url, ffmpeg: hasFfmpeg() });
});
