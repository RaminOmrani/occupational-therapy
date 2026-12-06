import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatJalali } from "@toranj/shared";
import { PublicNav, PublicFooter } from "@/components/layout/PublicShell";
import { publicContext, pageMeta, JsonLd, breadcrumbJsonLd, articleJsonLd, cleanName } from "@/lib/seo";
import { serverGet } from "@/lib/api";
import { SENSORY_TOPICS, topicBySlug } from "@/lib/sensoryTopics";

interface Item { id: string; slug: string; title: string; excerpt: string | null; type: string; coverImage: string | null; mediaUrl: string | null; embedSrc: string | null; publishedAt: string | null; updatedAt: string; authorName: string | null; duration: string | null; tags: string[] }

export async function generateMetadata({ params }: { params: Promise<{ topic: string }> }): Promise<Metadata> {
  const { topic } = await params;
  const t = topicBySlug(topic);
  const { s } = await publicContext();
  if (!t) return pageMeta(s, { title: "یکپارچگی حسی", description: "یکپارچگی حسی", path: "/sensory-integration" });
  return pageMeta(s, {
    title: `${t.title} (${t.en}) در کودکان: ویدیو و آموزش`,
    description: `${t.summary} ویدیوها و مطالب آموزشی ${cleanName(s)} درباره ${t.title}.`,
    path: `/sensory-integration/${t.slug}`,
    keywords: [t.title, `${t.title} کودکان`, "یکپارچگی حسی", "کاردرمانی کودکان"],
  });
}

/** صفحه یک موضوع یکپارچگی حسی (مثلاً حس عمقی)؛ ویدیوها همین‌جا پخش می‌شوند */
export default async function SensoryTopicPage({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  const t = topicBySlug(topic);
  if (!t) notFound();
  const { s, clinic } = await publicContext();
  const data = await serverGet<{ items: Item[] }>(`/articles/public?category=${encodeURIComponent(t.category)}`, 60);
  const items = data?.items ?? [];
  const path = `/sensory-integration/${t.slug}`;
  const others = SENSORY_TOPICS.filter((x) => x.slug !== t.slug);
  return (
    <div className="bg-sand-50">
      <JsonLd data={[breadcrumbJsonLd(s, [{ name: "یکپارچگی حسی", path: "/sensory-integration" }, { name: t.title, path }]), ...items.filter((a) => a.type === "VIDEO").map((a) => articleJsonLd(s, a))]} />
      <PublicNav clinicName={s["clinic.name"] ?? ""} logo={s["clinic.logo"]} />
      <div className="mx-auto max-w-4xl px-4 py-10">
        <nav className="mb-4 text-xs text-slate-400"><Link href="/" className="hover:text-brand-700">خانه</Link> / <Link href="/sensory-integration" className="hover:text-brand-700">یکپارچگی حسی</Link> / {t.title}</nav>
        <span className="inline-block rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-800">یکپارچگی حسی</span>
        <h1 className="mt-3 text-3xl font-black text-brand-900 md:text-4xl">{t.title} <span className="text-lg font-bold text-slate-400" dir="ltr">{t.en}</span></h1>
        <div className="mt-4 space-y-3 leading-8 text-slate-600">{t.intro.map((p) => <p key={p}>{p}</p>)}</div>

        <div className="mt-8 space-y-8">
          {items.map((a) => (
            <article key={a.id} id={a.slug} className="card overflow-hidden">
              {a.type === "VIDEO" && (a.embedSrc ? (
                <div className="media-embed"><iframe src={a.embedSrc} title={a.title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen /></div>
              ) : a.mediaUrl ? (
                <video controls playsInline preload="metadata" poster={a.coverImage ?? undefined} src={a.mediaUrl} className="max-h-[80vh] w-full bg-slate-900" />
              ) : null)}
              {a.type !== "VIDEO" && a.coverImage && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={a.coverImage} alt={a.title} className="max-h-80 w-full object-cover" loading="lazy" />
              )}
              <div className="p-5">
                <h2 className="text-xl font-black text-brand-900">{a.title}</h2>
                <p className="mt-1 text-xs text-slate-400">{a.publishedAt ? formatJalali(a.publishedAt) : ""}{a.authorName ? ` · ${a.authorName}` : ""}{a.duration ? ` · ${a.duration}` : ""}</p>
                {a.excerpt && <p className="mt-3 text-sm leading-7 text-slate-600">{a.excerpt}</p>}
                <Link href={`/media/${encodeURIComponent(a.slug)}`} className="mt-3 inline-block text-sm font-bold text-brand-700 hover:underline">{a.type === "VIDEO" ? "توضیحات کامل ویدیو ←" : "خواندن مطلب ←"}</Link>
              </div>
            </article>
          ))}
          {items.length === 0 && <div className="card p-8 text-center text-sm text-slate-500">ویدیوها و مطالب این بخش به‌زودی اضافه می‌شود.</div>}
        </div>

        <div className="mt-10 rounded-2xl bg-brand-800 p-6 text-center text-white">
          <p className="leading-8">اگر دربارهٔ پردازش حسی کودکتان سؤال دارید، کاردرمانگران {cleanName(s)} می‌توانند ارزیابی دقیق انجام دهند.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link href="/book" className="rounded-xl bg-gold-400 px-6 py-3 font-bold text-brand-950">نوبت‌گیری آنلاین</Link>
            <Link href="/tests/visual-screening" className="rounded-xl border border-white/40 px-5 py-3 font-bold text-white">تست کوتاه پروفایل حسی</Link>
          </div>
        </div>
        {others.length > 0 && (
          <div className="mt-8">
            <h2 className="mb-3 font-black text-brand-900">سایر حواس</h2>
            <div className="flex flex-wrap gap-2">{others.map((o) => <Link key={o.slug} href={`/sensory-integration/${o.slug}`} className="btn-secondary">{o.title}</Link>)}</div>
          </div>
        )}
      </div>
      <PublicFooter settings={s} services={clinic?.services ?? []} />
    </div>
  );
}
