import type { Metadata } from "next";
import Link from "next/link";
import { PublicNav, PublicFooter } from "@/components/layout/PublicShell";
import { publicContext, pageMeta, JsonLd, breadcrumbJsonLd, cleanName } from "@/lib/seo";

const PATH = "/visual-perception/differences";
const PDF = "/downloads/zehnesabz-tafavot.pdf";

export async function generateMetadata(): Promise<Metadata> {
  const { s } = await publicContext();
  return pageMeta(s, {
    title: "ادراک دیداری کودکان: تمرین‌های تشخیص تفاوت‌ها (دانلود رایگان PDF)",
    description: `فایل PDF رایگان ${cleanName(s)} از مجموعه ادراک دیداری، بخش تشخیص تفاوت‌ها: ۳۲ تمرین «کدام تصویر فرق دارد؟» در سه گروه سنی ۲ تا ۳ سال، ۳ تا ۴ سال و ۴ سال به بالا، همراه با جدول رشد مهارت تشخیص شباهت و تفاوت و راهنمای والدین.`,
    path: PATH,
    image: "/downloads/tafavot-cover.jpg",
    keywords: ["ادراک دیداری کودکان", "تمرین ادراک دیداری", "تمرین تشخیص تفاوت کودک", "کاربرگ کودکان PDF", "تمرین ادراک بینایی", "کاردرمانی کودکان", "تمرین در خانه"],
  });
}

const groups = [
  { title: "۲ تا ۳ سال", count: "۸ تمرین", text: "تفاوت‌های واضح در رنگ، اندازه و شکل اشیای آشنا.", img: "/downloads/tafavot-a1.jpg", cls: "bg-brand-600" },
  { title: "۳ تا ۴ سال", count: "۶ تمرین", text: "تفاوت‌های ظریف‌تر در جزئیات و حالت چهره.", img: "/downloads/tafavot-b3.jpg", cls: "bg-gold-500" },
  { title: "۴ سال به بالا", count: "۱۸ تمرین", text: "تفاوت‌های جزئی در طرح‌ها که دقت و تمرکز بیشتری می‌خواهد.", img: "/downloads/tafavot-c7.jpg", cls: "bg-sky-600" },
];

/** صفحه دانلود فایل PDF «ادراک دیداری — بخش تشخیص تفاوت‌ها» (لینک کوتاه اینستاگرام zehnesabz.com/tamrin به اینجا منتقل می‌شود) */
export default async function DifferencesPage() {
  const { s, clinic } = await publicContext();
  return (
    <div className="bg-sand-50">
      <JsonLd data={breadcrumbJsonLd(s, [{ name: "ادراک دیداری", path: "/visual-perception" }, { name: "تشخیص تفاوت‌ها", path: PATH }])} />
      <PublicNav clinicName={s["clinic.name"] ?? ""} logo={s["clinic.logo"]} />
      <div className="mx-auto max-w-5xl px-4 py-10">
        <nav className="mb-4 text-xs text-slate-400"><Link href="/" className="hover:text-brand-700">خانه</Link> / <Link href="/visual-perception" className="hover:text-brand-700">ادراک دیداری</Link> / تشخیص تفاوت‌ها</nav>
        <div className="grid items-center gap-8 md:grid-cols-[1fr_320px]">
          <div>
            <div className="flex flex-wrap gap-2"><span className="inline-block rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800">ادراک دیداری</span><span className="inline-block rounded-full bg-gold-100 px-3 py-1 text-xs font-bold text-gold-800">فایل رایگان PDF</span></div>
            <h1 className="mt-3 text-3xl font-black leading-snug text-brand-900 md:text-4xl">ادراک دیداری کودکان<span className="mt-1 block text-2xl text-brand-700 md:text-3xl">بخش تشخیص تفاوت‌ها</span></h1>
            <p className="mt-4 leading-8 text-slate-600">
              تشخیص تفاوت‌ها یکی از مهارت‌های ادراک دیداری است. این فایل ۳۲ تمرین «کدام تصویر با بقیه فرق دارد؟» دارد که بر اساس سن مرتب شده‌اند، به‌همراه جدول رشد مهارت تشخیص شباهت و تفاوت در کودکان و راهنمای کوتاه برای والدین. فایل را دانلود کنید و در خانه با کودکتان تمرین کنید؛ می‌توانید آن را روی گوشی ببینید یا چاپ کنید.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a href={PDF} download className="btn-primary px-6 py-3 text-base">⬇ دانلود فایل PDF</a>
              <a href={PDF} target="_blank" rel="noopener" className="btn-secondary px-5 py-3">مشاهده آنلاین</a>
            </div>
            <p className="mt-3 text-xs text-slate-400">۳۷ صفحه، اندازه A4، حدود ۴ مگابایت</p>
          </div>
          <a href={PDF} target="_blank" rel="noopener" className="block overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-card">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/downloads/tafavot-cover.jpg" alt="جدول رشد مهارت تشخیص شباهت و تفاوت در کودکان" className="w-full" />
          </a>
        </div>

        <h2 className="mt-14 text-xl font-black text-brand-900">داخل فایل چه چیزی هست؟</h2>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          {groups.map((g) => (
            <div key={g.title} className="card overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={g.img} alt={`نمونه تمرین ${g.title}`} className="aspect-[4/5] w-full object-cover" loading="lazy" />
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <span className={`rounded-full px-3 py-1 text-sm font-bold text-white ${g.cls}`}>{g.title}</span>
                  <span className="text-sm font-bold text-slate-500">{g.count}</span>
                </div>
                <p className="mt-3 text-sm leading-7 text-slate-600">{g.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="card mt-10 p-6">
          <h2 className="font-black text-brand-800">راهنمای والدین</h2>
          <ul className="mt-3 list-disc space-y-2 pr-5 text-sm leading-7 text-slate-600">
            <li>در هر صفحه یکی از تصویرها با بقیه فرق دارد؛ از کودک بخواهید آن را پیدا کند و دورش خط بکشد.</li>
            <li>اگر نتوانست، با سؤال راهنمایی کنید: «به رنگش نگاه کن»، «به جزئیاتش دقت کن».</li>
            <li>از کودک بخواهید بگوید تصویر پیدا شده چه فرقی با بقیه دارد.</li>
            <li>تمرین را کوتاه و شاد نگه دارید و برای تلاشش او را تشویق کنید.</li>
          </ul>
          <p className="mt-4 rounded-xl bg-gold-50 p-3 text-xs leading-6 text-gold-800">
            این تمرین‌ها برای آموزش و تمرین در خانه هستند و آزمون تشخیصی یا جایگزین ارزیابی تخصصی نیستند. سنین ذکرشده تقریبی‌اند و توانایی کودکان تفاوت فردی دارد.
          </p>
        </div>

        <div className="mt-10 rounded-2xl bg-brand-800 p-6 text-center text-white">
          <p className="leading-8">اگر دربارهٔ مهارت‌های دیداری، توجه یا رشد کودکتان سؤال دارید، کاردرمانگران {cleanName(s)} می‌توانند ارزیابی دقیق انجام دهند.</p>
          <Link href="/book" className="mt-4 inline-block rounded-xl bg-gold-400 px-6 py-3 font-bold text-brand-950">نوبت‌گیری آنلاین</Link>
        </div>
      </div>
      <PublicFooter settings={s} services={clinic?.services ?? []} />
    </div>
  );
}
