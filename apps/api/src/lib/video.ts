import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { prisma } from "./prisma.js";

/**
 * سازگار کردن ویدیوهای آپلودی با همه مرورگرها.
 * گوشی‌ها معمولاً HEVC (H.265) یا H.264 ده‌بیتی ضبط می‌کنند که کروم روی خیلی از ویندوزها/اندرویدها فقط صدایش را پخش می‌کند.
 * بعد از آپلود، اگر ffmpeg روی سرور نصب باشد، فایل در پس‌زمینه به H.264 (yuv420p) + AAC با faststart تبدیل می‌شود.
 * فایل نهایی نام تازه (-web.mp4) می‌گیرد تا نسخه قدیمی در کش مرورگرها نماند؛ لینک‌های مقاله‌ها خودکار به‌روز می‌شوند.
 * کارها یکی‌یکی و با اولویت پایین (nice) اجرا می‌شوند تا سرور مشترک کند نشود.
 */

export const VIDEO_EXT = [".mp4", ".mov", ".webm", ".m4v", ".3gp", ".mkv"];
const WEB_SUFFIX = "-web.mp4";

let ffmpegOk: boolean | null = null;
export function hasFfmpeg(): boolean {
  if (ffmpegOk === null) {
    const a = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" });
    const b = spawnSync("ffprobe", ["-version"], { stdio: "ignore" });
    ffmpegOk = a.status === 0 && b.status === 0;
  }
  return ffmpegOk;
}
const hasNice = () => spawnSync("nice", ["--version"], { stdio: "ignore" }).status === 0;

interface ProbeInfo { codec?: string; pixFmt?: string; profile?: string; format?: string }
export function probeVideo(file: string): ProbeInfo | null {
  const r = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=codec_name,pix_fmt,profile:format=format_name", "-of", "json", file], { encoding: "utf8", timeout: 30_000 });
  if (r.status !== 0) return null;
  try {
    const j = JSON.parse(r.stdout);
    const s = j.streams?.[0] ?? {};
    return { codec: s.codec_name, pixFmt: s.pix_fmt, profile: s.profile, format: j.format?.format_name };
  } catch { return null; }
}

/** آیا ویدیو در همه مرورگرها پخش می‌شود؟ (H.264 هشت‌بیتی 4:2:0 یا VP8/VP9 در WebM) */
export function isWebSafe(info: ProbeInfo, ext: string): boolean {
  if (!info.codec) return true; // فقط صدا
  const pix8 = !info.pixFmt || ["yuv420p", "yuvj420p"].includes(info.pixFmt);
  if (info.codec === "h264") return pix8 && !/10|4:2:2|4:4:4/.test(info.profile ?? "") && [".mp4", ".m4v"].includes(ext);
  if (["vp8", "vp9", "av1"].includes(info.codec)) return ext === ".webm" && pix8;
  return false;
}

type JobState = { state: "processing" | "done" | "failed"; url: string; error?: string };
const jobs = new Map<string, JobState>(); // کلید: آدرس اصلی آپلود
const queue: { src: string; srcUrl: string }[] = [];
let running = false;

export function videoJobStatus(srcUrl: string): JobState | null {
  return jobs.get(srcUrl) ?? null;
}

/** بررسی فایل آپلودشده؛ اگر سازگار نیست در صف تبدیل می‌گذارد. خروجی: آیا در حال تبدیل است */
export function prepareUploadedVideo(file: string, url: string): { processing: boolean; reason?: string } {
  const ext = path.extname(file).toLowerCase();
  if (!VIDEO_EXT.includes(ext) || file.endsWith(WEB_SUFFIX)) return { processing: false };
  if (!hasFfmpeg()) return { processing: false, reason: "no-ffmpeg" };
  const info = probeVideo(file);
  if (!info || isWebSafe(info, ext)) return { processing: false };
  enqueue(file, url);
  return { processing: true };
}

function enqueue(src: string, srcUrl: string) {
  if (jobs.get(srcUrl)?.state === "processing") return;
  jobs.set(srcUrl, { state: "processing", url: srcUrl });
  queue.push({ src, srcUrl });
  void runNext();
}

async function runNext() {
  if (running) return;
  const job = queue.shift();
  if (!job) return;
  running = true;
  const dir = path.dirname(job.src);
  const base = path.basename(job.src, path.extname(job.src));
  const outName = `${base}${WEB_SUFFIX}`;
  const tmp = path.join(dir, `${base}.converting.mp4`);
  const out = path.join(dir, outName);
  const outUrl = job.srcUrl.replace(/[^/]+$/, outName);
  const args = [
    "-hide_banner", "-loglevel", "error", "-y", "-i", job.src,
    "-map", "0:v:0", "-map", "0:a:0?",
    // ضلع کوچک‌تر حداکثر ۱۰۸۰ پیکسل (ویدیوی ۴K گوشی سنگین است)
    "-vf", "scale='if(lt(iw,ih),min(1080,iw),-2)':'if(lt(iw,ih),-2,min(1080,ih))'",
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-profile:v", "high", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "128k", "-ac", "2",
    "-movflags", "+faststart", "-threads", "2", tmp,
  ];
  const [cmd, cmdArgs] = hasNice() ? ["nice", ["-n", "15", "ffmpeg", ...args]] : ["ffmpeg", args];
  const started = Date.now();
  const err = await new Promise<string | null>((resolve) => {
    const p = spawn(cmd, cmdArgs as string[], { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    p.stderr.on("data", (d) => { stderr = (stderr + d.toString()).slice(-2000); });
    p.on("error", (e) => resolve(e.message));
    p.on("close", (code) => resolve(code === 0 ? null : stderr || `ffmpeg exit ${code}`));
  });
  try {
    if (err) throw new Error(err);
    fs.renameSync(tmp, out);
    // لینک مقاله‌هایی که فایل قدیمی را دارند به فایل جدید
    await prisma.article.updateMany({ where: { mediaUrl: job.srcUrl }, data: { mediaUrl: outUrl } });
    fs.rmSync(job.src, { force: true });
    jobs.set(job.srcUrl, { state: "done", url: outUrl });
    console.log(`🎬 video converted for web: ${path.basename(job.src)} → ${outName} (${Math.round((Date.now() - started) / 1000)}s)`);
  } catch (e: any) {
    fs.rmSync(tmp, { force: true });
    jobs.set(job.srcUrl, { state: "failed", url: job.srcUrl, error: String(e?.message ?? e).slice(0, 300) });
    console.error("video conversion failed", path.basename(job.src), e?.message ?? e);
  } finally {
    running = false;
    void runNext();
  }
}

/** هنگام شروع API: ویدیوهای قبلی ناسازگار (مثلاً HEVC) را هم تبدیل می‌کند */
export function convertExistingVideos(uploadDir: string) {
  if (!hasFfmpeg()) {
    console.warn("⚠ ffmpeg نصب نیست؛ ویدیوهای HEVC گوشی در بعضی مرورگرها فقط صدا دارند. نصب: apt-get install -y ffmpeg");
    return;
  }
  for (const f of fs.readdirSync(uploadDir)) {
    if (f.endsWith(".converting.mp4")) { fs.rmSync(path.join(uploadDir, f), { force: true }); continue; }
    if (!f.startsWith("media-")) continue;
    prepareUploadedVideo(path.join(uploadDir, f), `/uploads/${f}`);
  }
}
