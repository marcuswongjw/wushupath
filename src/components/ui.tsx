type Medal = "gold" | "silver" | "bronze" | undefined;

const MEDAL_STYLES: Record<string, string> = {
  gold: "bg-[var(--wp-color-gold-mist)] text-[var(--wp-color-gold)] ring-[var(--wp-color-gold)]/30",
  silver: "bg-slate-100 text-slate-600 ring-slate-300",
  bronze: "bg-orange-50 text-orange-800 ring-orange-300",
};

export function RankBadge({ rank, medal }: { rank: number; medal?: Medal }) {
  if (medal) {
    return (
      <span
        className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold tabular-nums ring-1 ${MEDAL_STYLES[medal]}`}
        aria-label={`${medal} medal, rank ${rank}`}
      >
        {rank}
      </span>
    );
  }
  return (
    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold tabular-nums text-[var(--wp-color-slate)]">
      {rank}
    </span>
  );
}

export function SourceBadge({
  status,
  label,
}: {
  status: "official" | "provisional" | "upcoming";
  label?: string;
}) {
  const styles =
    status === "official"
      ? "bg-[var(--wp-color-jade-mist)] text-[var(--wp-color-jade-deep)]"
      : status === "provisional"
        ? "bg-[var(--wp-color-gold-mist)] text-[var(--wp-color-gold)]"
        : "bg-[var(--wp-color-veil)] text-[var(--wp-color-slate)]";
  const text =
    status === "official" ? "Official" : status === "provisional" ? "Provisional" : "Upcoming";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {text}
      {label ? <span className="font-normal opacity-80">· {label}</span> : null}
    </span>
  );
}

export function AbcBreakdown({ a, b, c }: { a: string; b: string; c: string }) {
  return (
    <span className="inline-flex gap-2 text-xs tabular-nums text-[var(--wp-color-slate)]">
      <span><span className="font-semibold text-[var(--wp-color-ink)]">A</span> {a}</span>
      <span><span className="font-semibold text-[var(--wp-color-ink)]">B</span> {b}</span>
      <span><span className="font-semibold text-[var(--wp-color-ink)]">C</span> {c}</span>
    </span>
  );
}
