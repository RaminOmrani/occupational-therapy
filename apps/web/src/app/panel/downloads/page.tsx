"use client";
import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Download, FileDown, Phone, Trash2, UserPlus, Users, CalendarDays } from "lucide-react";
import { formatJalaliDateTime, toPersianDigits } from "@toranj/shared";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Badge, Button, Card, EmptyState, PageHeader, SearchInput, Select, Spinner, Stat, useConfirm } from "@/components/ui";
import { HelpLink } from "@/components/help/HelpLink";

interface Row { id: string; resource: string; resourceTitle: string; phone: string; name: string | null; childAge: string | null; count: number; leadId: string | null; createdAt: string; lastAt: string }
interface Res { items: Row[]; total: number; page: number; pages: number; stats: { people: number; today: number; downloads: number }; resources: { key: string; title: string; page: string }[] }

/** شماره‌هایی که قبل از دانلود فایل‌های رایگان سایت ثبت شده‌اند */
export default function DownloadsPage() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const { confirm, dialog } = useConfirm();
  const [q, setQ] = useState("");
  const [resource, setResource] = useState("");
  const [page, setPage] = useState(1);
  const params = { q: q || undefined, resource: resource || undefined, page };
  const { data, isLoading } = useQuery({ queryKey: ["downloads", params], queryFn: () => api.get<Res>("/downloads", params) });
  const refresh = () => qc.invalidateQueries({ queryKey: ["downloads"] });

  const toLead = async (r: Row) => {
    try {
      const res = await api.post<{ leadId: string; existed: boolean }>(`/downloads/${r.id}/lead`);
      toast.success(res.existed ? "این شماره از قبل در لیدها بود؛ یادداشت اضافه شد" : "به لیدهای CRM اضافه شد");
      refresh();
    } catch (e: any) { toast.error(e.message); }
  };
  const remove = async (r: Row) => {
    if (!(await confirm(`شماره ${toPersianDigits(r.phone)} از این فهرست حذف شود؟`))) return;
    try { await api.delete(`/downloads/${r.id}`); toast.success("حذف شد"); refresh(); } catch (e: any) { toast.error(e.message); }
  };
  const exportUrl = `/api/downloads/export.csv?${new URLSearchParams({ ...(q ? { q } : {}), ...(resource ? { resource } : {}) }).toString()}`;

  return (
    <>
      {dialog}
      <PageHeader
        title="دانلودکنندگان فایل‌ها"
        subtitle="شماره موبایلی که بازدیدکنندگان سایت قبل از دانلود فایل‌های رایگان وارد کرده‌اند"
        icon={<FileDown className="h-5 w-5" />}
        actions={<><HelpLink anchor="downloads" /><a href={exportUrl} className="btn-secondary"><Download className="h-4 w-4" />خروجی اکسل</a></>}
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <Stat label="تعداد شماره‌ها" value={toPersianDigits(data?.stats.people ?? 0)} icon={<Users className="h-5 w-5" />} />
        <Stat label="شماره‌های جدید امروز" value={toPersianDigits(data?.stats.today ?? 0)} icon={<CalendarDays className="h-5 w-5" />} tone="sage" />
        <Stat label="کل دفعات دانلود" value={toPersianDigits(data?.stats.downloads ?? 0)} icon={<Download className="h-5 w-5" />} tone="amber" />
      </div>
      <Card>
        <div className="mb-4 flex flex-wrap gap-3">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="جستجوی شماره یا نام..." className="min-w-[220px] flex-1" />
          <Select value={resource} onChange={(e) => { setResource(e.target.value); setPage(1); }} className="w-auto">
            <option value="">همه فایل‌ها</option>
            {data?.resources.map((r) => <option key={r.key} value={r.key}>{r.title}</option>)}
          </Select>
        </div>
        {isLoading ? <Spinner /> : data?.items.length ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-xs text-slate-500">
                  <tr className="border-b border-sand-200">
                    <th className="p-2 text-right">شماره موبایل</th><th className="p-2 text-right">نام</th><th className="p-2 text-right">سن کودک</th><th className="p-2 text-right">فایل</th><th className="p-2 text-center">دفعات</th><th className="p-2 text-right">اولین / آخرین دانلود</th><th className="p-2" />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((r) => (
                    <tr key={r.id} className="border-b border-sand-100 last:border-0">
                      <td className="p-2"><a href={`tel:${r.phone}`} className="num inline-flex items-center gap-1 font-bold text-brand-700" dir="ltr"><Phone className="h-3 w-3" />{toPersianDigits(r.phone)}</a></td>
                      <td className="p-2">{r.name ?? <span className="text-slate-300">—</span>}</td>
                      <td className="p-2">{r.childAge ?? <span className="text-slate-300">—</span>}</td>
                      <td className="p-2"><Badge tone="sky">{r.resourceTitle}</Badge></td>
                      <td className="num p-2 text-center">{toPersianDigits(r.count)}</td>
                      <td className="p-2 text-xs text-slate-500">{formatJalaliDateTime(r.createdAt)}{r.count > 1 && <><br />{formatJalaliDateTime(r.lastAt)}</>}</td>
                      <td className="p-2">
                        <div className="flex justify-end gap-1">
                          {r.leadId ? (
                            <Link href={`/panel/leads/${r.leadId}`} className="text-xs text-brand-600 hover:underline">در لیدها</Link>
                          ) : (
                            <Button size="sm" variant="secondary" onClick={() => toLead(r)} icon={<UserPlus className="h-4 w-4" />}>افزودن به لیدها</Button>
                          )}
                          {user?.role === "ADMIN" && <Button size="sm" variant="ghost" onClick={() => remove(r)} icon={<Trash2 className="h-4 w-4" />} aria-label="حذف" />}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.pages > 1 && (
              <div className="mt-4 flex items-center justify-center gap-3 text-sm">
                <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>قبلی</Button>
                <span className="num">{toPersianDigits(page)} از {toPersianDigits(data.pages)}</span>
                <Button size="sm" variant="secondary" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>بعدی</Button>
              </div>
            )}
          </>
        ) : <EmptyState title="هنوز کسی شماره ثبت نکرده است" description="وقتی بازدیدکنندگان در صفحه فایل‌های رایگان شماره وارد کنند، اینجا نمایش داده می‌شود." icon={<FileDown className="h-6 w-6" />} />}
      </Card>
    </>
  );
}
