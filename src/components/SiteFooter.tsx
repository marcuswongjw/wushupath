import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-[var(--wp-color-veil)] bg-[var(--wp-color-card)]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-base font-extrabold tracking-tight text-[var(--wp-color-ink)]">
                WushuPath
              </span>
              <span className="text-xs text-[var(--wp-color-slate)]">
                Singapore · 武术路径
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--wp-color-slate)]">
              Independent Singapore Wushu results, athlete progression, and
              training logbooks. Not an official MOE or SWDLDF site.
            </p>
          </div>

          <div className="flex flex-wrap gap-5 text-xs font-medium text-[var(--wp-color-slate)]">
            <Link href="/competitions" className="hover:text-[var(--wp-color-ink)]">
              Results
            </Link>
            <Link href="/athletes" className="hover:text-[var(--wp-color-ink)]">
              Athletes
            </Link>
            <Link href="/clubs" className="hover:text-[var(--wp-color-ink)]">
              Schools &amp; Clubs
            </Link>
            <Link href="/stats" className="hover:text-[var(--wp-color-ink)]">
              Stats
            </Link>
            <Link href="/guide" className="hover:text-[var(--wp-color-ink)]">
              Wushu Guide
            </Link>
            <Link href="/how-scoring-works" className="hover:text-[var(--wp-color-ink)]">
              How Scoring Works
            </Link>
            <Link href="/calendar" className="hover:text-[var(--wp-color-ink)]">
              Calendar
            </Link>
            <Link href="/privacy" className="hover:text-[var(--wp-color-ink)]">
              Privacy &amp; Corrections
            </Link>
            <Link href="/login" className="hover:text-[var(--wp-color-ink)]">
              Log in
            </Link>
          </div>
        </div>
        <div className="mt-6 border-t border-[var(--wp-color-veil)] pt-5 text-xs text-[var(--wp-color-slate)]">
          © {new Date().getFullYear()} WushuPath · Sibling platform to{" "}
          <a
            href="https://sailorpath.com"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-[var(--wp-color-jade)] underline underline-offset-2"
          >
            SailorPath
          </a>
        </div>
      </div>
    </footer>
  );
}
