import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
/** فایل‌های رایگان سایت خارج از public نگهداری می‌شوند تا فقط بعد از ثبت شماره دانلود شوند */
export const RESOURCES_DIR = path.resolve(__dirname, "../../assets/downloads");

export interface FreeResource {
  title: string;
  file: string;
  /** صفحه سایت که فرم دانلود در آن است */
  page: string;
}

/** برای فایل جدید: فایل را در apps/api/assets/downloads بگذارید و یک کلید اینجا اضافه کنید */
export const RESOURCES: Record<string, FreeResource> = {
  tafavot: { title: "ادراک دیداری — تشخیص تفاوت‌ها", file: "zehnesabz-tafavot.pdf", page: "/visual-perception/differences" },
};

export function resourcePath(key: string): string | null {
  const r = RESOURCES[key];
  return r ? path.join(RESOURCES_DIR, r.file) : null;
}
