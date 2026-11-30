import type { Metadata } from "next";
import Link from "next/link";
import { PublicNav, PublicFooter } from "@/components/layout/PublicShell";
import { publicContext, pageMeta, JsonLd, breadcrumbJsonLd, cleanName } from "@/lib/seo";

const PATH = "/visual-perception";

export async function generateMetadata(): Promise<Metadata> {
  const { s } = await publicContext();
  return pageMeta(s, {
    title: "ادراک دیداری کودکان: تمرین‌های رایگان",
    description: `تمرین‌های رایگان ادراک دیداری برای کودکان از ${cleanName(s)}؛ بخش تشخیص تفاوت‌ها با فایل PDF قابل دانلود برای گروه‌های سنی ۲ تا ۳، ۳ تا ۴ و ۴ سال به بالا.`,
    path: PATH,
    image: "/downloads/tafavot-cover.jpg",
    keywords: ["ادراک دیداری", "ادراک دیداری کودکان", "تمرین ادراک دیداری", "کاردرمانی کودکان"],
  });
}

/** بخش‌های ادراک دیداری؛ هر بخش جدید (مثلاً حافظه دیداری) را به این فهرست اضافه کنید */
const parts = [
  {
    href: "/visual-perception/differences",
    title: "تشخیص تفاوت‌ها",
    text: "۳۲ تمرین «کدام تصویر با بقیه فرق دارد؟» در سه گروه سنی، همراه با جدول رشد مهارت تشخیص شباهت و تفاوت و راهنمای والدین.",
    img: "/downloads/tafavot-a1.jpg",
    badge: "PDF رایگان",
  },
];

/** صفحه اصلی بخش «ادراک دیداری» */
export default async function VisualPerceptionPage() {
  const { s, clinic } = await publicContext();
  return (
    <div className="bg-sand-50">
      <JsonLd data={breadcrumbJsonLd(s, [{ name: "ادراک دیداری", path: PATH }])} />
      <PublicNav clinicName={s["clinic.name"] ?? ""} logo={s["clinic.logo"]} />
      <div className="mx-auto max-w-5xl px-4 py-10">
        <nav className="mb-4 text-xs text-slate-400"><Link href="/" className="hover:text-brand-700">خانه</Link> / ادراک دیداری</nav>
        <h1 className="text-3xl font-black text-brand-900 md:text-4xl">ادراک دیداری</h1>
        <p className="mt-4 max-w-3xl leading-8 text-slate-600">
          ادراک دیداری یعنی توانایی کودک در فهمیدن و معنا دادن به آنچه می‌بیند؛ مثل تشخیص رنگ، شکل، اندازه، جزئیات و تفاوت‌ها. در این بخش، تمرین‌های رایگانی برای تمرین در خانه قرار داده‌ایم که بر اساس سن مرتب شده‌اند.
        </p>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 md:grid-cols-3">
          {parts.map((p) => (
            <Link key={p.href} href={p.href} className="card group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.img} alt={p.title} className="aspect-[4/3] w-full object-cover" />
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-black text-brand-800 group-hover:text-brand-600">{p.title}</h2>
                  <span className="rounded-full bg-gold-100 px-2.5 py-0.5 text-xs font-bold text-gold-800">{p.badge}</span>
                </div>
                <p className="mt-2 text-sm leading-7 text-slate-600">{p.text}</p>
                <span className="mt-3 inline-block text-sm font-bold text-brand-700">مشاهده و دانلود ←</span>
              </div>
            </Link>
          ))}
        </div>

        <p className="mt-10 rounded-xl bg-gold-50 p-4 text-xs leading-6 text-gold-800">
          این تمرین‌ها برای آموزش و تمرین در خانه هستند و جایگزین ارزیابی تخصصی کاردرمانی نیستند. برای ارزیابی دقیق می‌توانید <Link href="/book" className="font-bold underline">نوبت آنلاین</Link> بگیرید.
        </p>
      </div>
      <PublicFooter settings={s} services={clinic?.services ?? []} />
    </div>
  );
}
