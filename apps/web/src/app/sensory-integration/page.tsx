import type { Metadata } from "next";
import Link from "next/link";
import { PublicNav, PublicFooter } from "@/components/layout/PublicShell";
import { publicContext, pageMeta, JsonLd, breadcrumbJsonLd, cleanName } from "@/lib/seo";
import { serverGet } from "@/lib/api";
import { SENSORY_TOPICS } from "@/lib/sensoryTopics";

const PATH = "/sensory-integration";

export async function generateMetadata(): Promise<Metadata> {
  const { s } = await publicContext();
  return pageMeta(s, {
    title: "یکپارچگی حسی کودکان: ویدیو و آموزش برای والدین",
    description: `بخش یکپارچگی حسی ${cleanName(s)}: ویدیوها و مطالب آموزشی درباره حواس کودک، از جمله حس عمقی، برای آشنایی والدین.`,
    path: PATH,
    keywords: ["یکپارچگی حسی", "حس عمقی", "پردازش حسی کودک", "کاردرمانی کودکان"],
  });
}

/** صفحه اصلی بخش «یکپارچگی حسی»؛ موضوع‌ها از lib/sensoryTopics */
export default async function SensoryIntegrationPage() {
  const { s, clinic } = await publicContext();
  const counts = await Promise.all(SENSORY_TOPICS.map((t) => serverGet<{ items: unknown[] }>(`/articles/public?category=${encodeURIComponent(t.category)}`, 60)));
  const service = (clinic?.services ?? []).find((sv) => sv.title.includes("یکپارچگی حسی"));
  return (
    <div className="bg-sand-50">
      <JsonLd data={breadcrumbJsonLd(s, [{ name: "یکپارچگی حسی", path: PATH }])} />
      <PublicNav clinicName={s["clinic.name"] ?? ""} logo={s["clinic.logo"]} />
      <div className="mx-auto max-w-5xl px-4 py-10">
        <nav className="mb-4 text-xs text-slate-400"><Link href="/" className="hover:text-brand-700">خانه</Link> / یکپارچگی حسی</nav>
        <h1 className="text-3xl font-black text-brand-900 md:text-4xl">یکپارچگی حسی</h1>
        <p className="mt-4 max-w-3xl leading-8 text-slate-600">
          یکپارچگی حسی یعنی توانایی مغز در دریافت، مرتب کردن و استفاده از اطلاعاتی که از حواس مختلف می‌رسد؛ مثل لمس، حرکت، بینایی، شنوایی و حس عمقی. در این بخش، ویدیوها و مطالب آموزشی کلینیک درباره هر حس را برای آشنایی والدین قرار می‌دهیم.
        </p>
        {service && <p className="mt-2 text-sm"><Link href={`/services/${service.slug}`} className="font-bold text-brand-700 hover:underline">درباره خدمات {service.title} در کلینیک ←</Link></p>}

        <div className="mt-8 grid gap-5 sm:grid-cols-2 md:grid-cols-3">
          {SENSORY_TOPICS.map((t, i) => {
            const n = counts[i]?.items.length ?? 0;
            return (
              <Link key={t.slug} href={`${PATH}/${t.slug}`} className="card group p-5 transition hover:-translate-y-0.5 hover:shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl font-black text-brand-800 group-hover:text-brand-600">{t.title}</h2>
                  <span className="text-xs text-slate-400" dir="ltr">{t.en}</span>
                </div>
                <p className="mt-3 text-sm leading-7 text-slate-600">{t.summary}</p>
                <span className="mt-4 inline-block text-sm font-bold text-brand-700">{n > 0 ? `${n.toLocaleString("fa-IR")} ویدیو و مطلب ←` : "مشاهده ←"}</span>
              </Link>
            );
          })}
        </div>
      </div>
      <PublicFooter settings={s} services={clinic?.services ?? []} />
    </div>
  );
}
