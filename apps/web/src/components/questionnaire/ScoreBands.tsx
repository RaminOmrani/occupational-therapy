import { SCORE_BANDS, toPersianDigits, type QuestionnaireDef, type QuestionnaireScoreRow, type QuestionnaireScores } from "@toranj/shared";
import { cn } from "@/lib/utils";

const TONE = ["bg-sky-500", "bg-sky-300", "bg-sage-500", "bg-amber-400", "bg-coral-500"];
const TEXT = ["text-sky-700", "text-sky-600", "text-sage-700", "text-amber-700", "text-coral-600"];

/** نوار ۵ خانه‌ای «خیلی کمتر از دیگران» تا «خیلی بیشتر از دیگران» با خانه فعال */
function BandScale({ band }: { band?: number }) {
  return (
    <div className="flex gap-0.5" aria-hidden>
      {SCORE_BANDS.map((b, i) => <span key={b.key} className={cn("h-2.5 flex-1 rounded-sm", i === band ? TONE[i] : "bg-sand-200")} />)}
    </div>
  );
}

function Row({ r, hint }: { r: QuestionnaireScoreRow; hint?: string }) {
  return (
    <div className="rounded-xl border border-sand-200 bg-white p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-slate-800">{r.title}</p>
          {hint && <p className="mt-0.5 text-[11px] leading-5 text-slate-500">{hint}</p>}
        </div>
        <span className="num shrink-0 text-xs text-slate-400">{toPersianDigits(r.score)} از {toPersianDigits(r.max)}</span>
      </div>
      <div className="mt-2"><BandScale band={r.band} /></div>
      {r.bandLabel && <p className={cn("mt-1.5 text-xs font-bold", TEXT[r.band ?? 2])}>{r.bandLabel}</p>}
    </div>
  );
}

/** جدول نتیجه پروفایل حسی: ربع‌ها و حوزه‌ها با طبقه هر کدام (برای سایت، پنل کارکنان و پنل مراجع) */
export function ScoreBands({ def, scores, compact }: { def: QuestionnaireDef; scores: QuestionnaireScores; compact?: boolean }) {
  const sensoryKeys = def.sections.slice(0, 6).map((s) => s.key);
  const sensory = scores.sections.filter((r) => sensoryKeys.includes(r.key));
  const behavioral = scores.sections.filter((r) => !sensoryKeys.includes(r.key));
  const quadHint = (key: string) => def.quadrants.find((q) => q.key === key)?.description;
  const grid = compact ? "grid gap-2 sm:grid-cols-2" : "grid gap-3 sm:grid-cols-2";
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500">
        {SCORE_BANDS.map((b, i) => <span key={b.key} className="flex items-center gap-1"><span className={cn("h-2.5 w-4 rounded-sm", TONE[i])} />{b.label}</span>)}
      </div>
      <div>
        <h3 className="mb-2 text-sm font-black text-brand-900">الگوهای پردازش حسی (چهار ربع)</h3>
        <div className={grid}>{scores.quadrants.map((r) => <Row key={r.key} r={r} hint={quadHint(r.key)} />)}</div>
      </div>
      <div>
        <h3 className="mb-2 text-sm font-black text-brand-900">حوزه‌های حسی</h3>
        <div className={grid}>{sensory.map((r) => <Row key={r.key} r={r} />)}</div>
      </div>
      {behavioral.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-black text-brand-900">حوزه‌های رفتاری</h3>
          <div className={grid}>{behavioral.map((r) => <Row key={r.key} r={r} />)}</div>
        </div>
      )}
    </div>
  );
}
