import type { Metadata } from "next";
import Link from "next/link";
import { SENSORY_PROFILE_2_VISUAL as def, toPersianDigits } from "@toranj/shared";
import { PublicNav, PublicFooter } from "@/components/layout/PublicShell";
import { QuestionnaireForm } from "@/components/questionnaire/QuestionnaireForm";
import { publicContext, pageMeta, JsonLd, breadcrumbJsonLd, cleanName } from "@/lib/seo";

const PATH = "/tests/visual-screening";

export async function generateMetadata(): Promise<Metadata> {
  const { s } = await publicContext();
  return pageMeta(s, {
    title: `غربالگری پردازش بینایی کودک (پروفایل حسی) | ${cleanName(s)}`,
    description: `تست کوتاه آنلاین برای والدین: ۷ سؤال از بخش پردازش بینایی آزمون پروفایل حسی ۲. نتیجه بلافاصله نمایش داده می‌شود و پاسخ‌ها توسط کاردرمانگر ${cleanName(s)} بررسی می‌شود.`,
    path: PATH,
    noTitleSuffix: true,
    keywords: ["پروفایل حسی", "پردازش بینایی کودک", "تست پردازش حسی", "غربالگری کودک", "کاردرمانی کودکان"],
  });
}

/** غربالگری کوتاه پردازش بینایی برای خانواده‌ها؛ لینک کوتاه اینستاگرام zehnesabz.com/azmoon به اینجا می‌آید */
export default async function VisualScreeningPage() {
  const { s, clinic } = await publicContext();
  const count = def.sections.reduce((n, sec) => n + sec.items.length, 0);
  return (
    <div className="bg-sand-50">
      <JsonLd data={breadcrumbJsonLd(s, [{ name: "آزمون پروفایل حسی کودک", path: "/tests/sensory-profile" }, { name: "غربالگری پردازش بینایی", path: PATH }])} />
      <PublicNav clinicName={s["clinic.name"] ?? ""} logo={s["clinic.logo"]} />
      <div className="mx-auto max-w-4xl px-4 py-10">
        <nav className="mb-4 text-xs text-slate-400"><Link href="/" className="hover:text-brand-700">خانه</Link> / <Link href="/tests/sensory-profile" className="hover:text-brand-700">آزمون پروفایل حسی</Link> / غربالگری پردازش بینایی</nav>
        <h1 className="text-2xl font-black leading-tight text-brand-900 sm:text-3xl">غربالگری پردازش بینایی کودک</h1>
        <p className="mt-1 text-sm font-bold text-brand-700">بخش بینایی آزمون پروفایل حسی ۲</p>
        <p className="mt-3 text-sm leading-8 text-slate-600">{def.intro}</p>
        <ul className="mt-4 grid gap-2 text-xs text-slate-600 sm:grid-cols-3">
          <li className="card px-4 py-3"><b className="num block text-lg text-brand-800">{toPersianDigits(count)} سؤال</b>فقط بخش پردازش بینایی</li>
          <li className="card px-4 py-3"><b className="block text-lg text-brand-800">حدود ۲ دقیقه</b>زمان تقریبی تکمیل</li>
          <li className="card px-4 py-3"><b className="block text-lg text-brand-800">نتیجه فوری</b>بلافاصله می‌بینید آیا بررسی دقیق‌تر لازم است</li>
        </ul>
        <p className="mt-4 rounded-2xl border border-amber-400/40 bg-amber-400/10 px-4 py-3 text-xs leading-6 text-slate-600">این غربالگری به‌تنهایی تشخیص‌دهنده اختلال نیست و فقط نشان می‌دهد که آیا بررسی دقیق‌تر توسط کاردرمانگر پیشنهاد می‌شود یا نه.</p>
        <div className="mt-6">
          <QuestionnaireForm def={def} loginHref={`/login?next=${encodeURIComponent(PATH)}`} />
        </div>
        <p className="mt-8 text-center text-xs text-slate-500">می‌خواهید همه حوزه‌های حسی (شنیداری، لمسی، حرکتی و ...) بررسی شود؟ <Link href="/tests/sensory-profile" className="font-bold text-brand-700 hover:underline">آزمون کامل پروفایل حسی (۸۶ سؤال)</Link></p>
      </div>
      <PublicFooter settings={s} services={clinic?.services ?? []} />
    </div>
  );
}
