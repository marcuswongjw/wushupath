import Link from "next/link";
import { AuthControls } from "./AuthControls";
import { GlobalSearchModal } from "./GlobalSearchModal";
import { MobileNavMenu } from "./MobileNavMenu";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--wp-color-veil)] bg-[var(--wp-color-card)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Brand Wordmark + Seal Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--wp-color-vermilion)] text-white shadow-sm transition-transform group-hover:scale-105">
            <svg
              viewBox="0 0 32 32"
              className="h-5 w-5"
              fill="none"
              aria-hidden="true"
            >
              {/* Stylized ascending W / martial ribbon path inside a seal */}
              <path
                d="M6 10L11 22L16 12L21 22L26 9"
                stroke="currentColor"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="26" cy="9" r="2" fill="currentColor" />
            </svg>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-lg font-extrabold tracking-tight text-[var(--wp-color-ink)]">
              WushuPath
            </span>
            <span className="hidden text-xs font-medium text-[var(--wp-color-slate)] sm:inline">
              武术路径 · SG
            </span>
          </div>
        </Link>

        {/* Primary Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 text-sm font-medium text-[var(--wp-color-slate)] md:flex"
        >
          <Link
            href="/competitions"
            className="transition-colors hover:text-[var(--wp-color-ink)]"
          >
            Results
          </Link>
          <Link
            href="/athletes"
            className="transition-colors hover:text-[var(--wp-color-ink)]"
          >
            Athletes
          </Link>
          <Link
            href="/rankings"
            className="transition-colors hover:text-[var(--wp-color-ink)]"
          >
            Rankings
          </Link>
          <Link
            href="/clubs"
            className="transition-colors hover:text-[var(--wp-color-ink)]"
          >
            Schools &amp; Clubs
          </Link>
          <Link
            href="/guide"
            className="transition-colors hover:text-[var(--wp-color-ink)]"
          >
            Guide
          </Link>
          <Link
            href="/calendar"
            className="transition-colors hover:text-[var(--wp-color-ink)]"
          >
            Calendar
          </Link>
        </nav>

        {/* Search + Auth / Workspace CTA + Mobile Menu */}
        <div className="flex items-center gap-2">
          <GlobalSearchModal />
          <AuthControls />
          <MobileNavMenu />
        </div>
      </div>
    </header>
  );
}
