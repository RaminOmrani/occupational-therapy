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

interface ProbeInfo { codec?: string; pixFmt?: string; profile?: string; format?: string; index?: number; videoStreams: number; audioIndex?: number }
/**
 * ترک‌های فایل را می‌خواند و «ترک اصلی تصویر» را پیدا می‌کند: ترک تصویری که عکس کاور نیست و بیشترین فریم را دارد.
 * بعضی برنامه‌های ادیت، کاور یا یک تصویر ثابت را به‌عنوان اولین ترک تصویر داخل فایل می‌گذارند؛ مرورگر همان را نشان می‌دهد و فقط صدا پخش می‌شود.
 */
export function probeVideo(file: string): ProbeInfo | null {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=index,codec_type,codec_name,pix_fmt,profile,nb_frames,duration:stream_disposition=attached_pic:format=format_name", "-of", "json", file], { encoding: "utf8", timeout: 30_000 });
  if (r.status !== 0) return null;
  try {
    const j = JSON.parse(r.stdout);
    const streams: any[] = j.streams ?? [];
    const videos = streams.filter((s) => s.codec_type === "video");
    const real = videos.filter((s) => !s.disposition?.attached_pic && !["mjpeg", "png", "bmp", "gif"].includes(s.codec_name));
    const pool = real.length ? real : videos;
    const score = (s: any) => Number(s.nb_frames) || Number(s.duration) || 0;
    const main = pool.sort((a, b) => score(b) - score(a))[0];
    const audio = streams.find((s) => s.codec_type === "audio");
    return { codec: main?.codec_name, pixFmt: main?.pix_fmt, profile: main?.profile, format: j.format?.format_name, index: main?.index, videoStreams: videos.length, audioIndex: audio?.index };
  } catch { return null; }
}

/** آیا ویدیو در همه مرورگرها پخش می‌شود؟ (فقط یک ترک تصویر، H.264 هشت‌بیتی 4:2:0 یا VP8/VP9 در WebM) */
export function isWebSafe(info: ProbeInfo, ext: string): boolean {
  if (!info.codec) return true; // فقط صدا
  if (info.videoStreams > 1) return false; // کاور/تصویر ثابت داخل فایل
  const pix8 = !info.pixFmt || ["yuv420p", "yuvj420p"].includes(info.pixFmt);
  if (info.codec === "h264") return pix8 && !/10|4:2:2|4:4:4/.test(info.profile ?? "") && [".mp4", ".m4v"].includes(ext);
  if (["vp8", "vp9", "av1"].includes(info.codec)) return ext === ".webm" && pix8;
  return false;
}

type JobState = { state: "processing" | "done" | "failed"; url: string; error?: string };
const jobs = new Map<string, JobState>(); // کلید: آدرس اصلی آپلود
const queue: { src: string; srcUrl: string; info: ProbeInfo }[] = [];
let running = false;

export function videoJobStatus(srcUrl: string): JobState | null {
  return jobs.get(srcUrl) ?? null;
}

/** بررسی فایل آپلودشده؛ اگر سازگار نیست در صف تبدیل می‌گذارد. خروجی: آیا در حال تبدیل است */
export function prepareUploadedVideo(file: string, url: string): { processing: boolean; reason?: string } {
  const ext = path.extname(file).toLowerCase();
  if (!VIDEO_EXT.includes(ext)) return { processing: false };
  if (!hasFfmpeg()) return { processing: false, reason: "no-ffmpeg" };
  const info = probeVideo(file);
  if (!info || isWebSafe(info, ext)) return { processing: false };
  enqueue(file, url, info);
  return { processing: true };
}

function enqueue(src: string, srcUrl: string, info: ProbeInfo) {
  if (jobs.get(srcUrl)?.state === "processing") return;
  jobs.set(srcUrl, { state: "processing", url: srcUrl });
  queue.push({ src, srcUrl, info });
  void runNext();
}

async function runNext() {
  if (running) return;
  const job = queue.shift();
  if (!job) return;
  running = true;
  const dir = path.dirname(job.src);
  const base = path.basename(job.src, path.extname(job.src));
  // نام تازه تا نسخه قبلی در کش مرورگرها نماند: x.mp4 → x-web.mp4 → (اگر دوباره لازم شد) x-web2.mp4
  const m = base.match(/^(.*?)-web(\d*)$/);
  const outName = m ? `${m[1]}-web${Number(m[2] || 1) + 1}.mp4` : `${base}-web.mp4`;
  const tmp = path.join(dir, `${base}.converting.mp4`);
  const out = path.join(dir, outName);
  const outUrl = job.srcUrl.replace(/[^/]+$/, outName);
  const args = [
    "-hide_banner", "-loglevel", "error", "-y", "-i", job.src,
    // فقط ترک اصلی تصویر (نه کاور) و اولین ترک صدا
    "-map", `0:${job.info.index ?? "v:0"}`, ...(job.info.audioIndex !== undefined ? ["-map", `0:${job.info.audioIndex}`] : []), "-dn", "-sn",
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
