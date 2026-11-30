"use client";
import { useEffect, useState } from "react";
import { Download, Eye, Loader2, Phone } from "lucide-react";
import { api } from "@/lib/api";

interface Links { url: string; viewUrl: string }

/**
 * فرم «شماره موبایل قبل از دانلود»؛ شماره در پنل ← «دانلودکنندگان فایل» ذخیره می‌شود.
 * لینک دانلود بعد از ثبت، در همین مرورگر به خاطر سپرده می‌شود تا دفعه بعد فرم دوباره نیاید.
 */
export function DownloadGate({ resource, ages }: { resource: string; ages?: string[] }) {
  const storeKey = `dl:${resource}`;
  const [links, setLinks] = useState<Links | null>(null);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [childAge, setChildAge] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try { const v = localStorage.getItem(storeKey); if (v) setLinks(JSON.parse(v)); } catch { /* حالت خصوصی مرورگر */ }
  }, [storeKey]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const digits = phone.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/\D/g, "");
    if (!/^(0?9\d{9}|989\d{9})$/.test(digits)) { setError("شماره موبایل را درست وارد کنید (مثال: ۰۹۱۲۱۲۳۴۵۶۷)"); return; }
    setBusy(true);
    try {
      const r = await api.post<Links & { ok: boolean }>(`/public/downloads/${resource}`, { phone, name: name || undefined, childAge: childAge || undefined });
      const l = { url: r.url, viewUrl: r.viewUrl };
      setLinks(l);
      try { localStorage.setItem(storeKey, JSON.stringify(l)); } catch { /* */ }
      window.location.href = r.url;
    } catch (err: any) {
      setError(err?.message ?? "خطا در ثبت؛ دوباره تلاش کنید");
    } finally { setBusy(false); }
  };

  if (links) {
    return (
      <div className="rounded-2xl border border-brand-200 bg-brand-50 p-5">
        <p className="font-bold text-brand-800">✅ شماره شما ثبت شد. فایل آماده دانلود است.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a href={links.url} className="btn-primary px-6 py-3 text-base"><Download className="h-5 w-5" />دانلود فایل PDF</a>
          <a href={links.viewUrl} target="_blank" rel="noopener" className="btn-secondary px-5 py-3"><Eye className="h-5 w-5" />مشاهده آنلاین</a>
        </div>
        <p className="mt-3 text-xs leading-6 text-slate-500">اگر دانلود در اینستاگرام شروع نشد، از منوی ⋮ بالای صفحه گزینه «باز کردن در مرورگر» (Open in browser) را بزنید.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-sand-200 bg-white p-5 shadow-soft" id="download">
      <p className="font-bold text-brand-800">برای دریافت رایگان فایل، شماره موبایل خود را وارد کنید</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="mb-1 block text-sm font-medium text-slate-700">شماره موبایل <span className="text-coral-500">*</span></span>
          <div className="relative">
            <Phone className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input className="input pr-9 text-left" dir="ltr" inputMode="tel" autoComplete="tel" placeholder="09121234567" value={phone} onChange={(e) => setPhone(e.target.value)} required />
          </div>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">نام (اختیاری)</span>
          <input className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
        </label>
        {ages && (
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">سن کودک (اختیاری)</span>
            <select className="input" value={childAge} onChange={(e) => setChildAge(e.target.value)}>
              <option value="">انتخاب کنید</option>
              {ages.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
        )}
      </div>
      {error && <p className="mt-3 text-sm text-coral-600">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary mt-4 w-full px-6 py-3 text-base sm:w-auto">
        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Download className="h-5 w-5" />}دریافت فایل PDF
      </button>
      <p className="mt-3 text-xs leading-6 text-slate-400">شماره شما فقط نزد کلینیک می‌ماند و در اختیار شخص دیگری قرار نمی‌گیرد.</p>
    </form>
  );
}
