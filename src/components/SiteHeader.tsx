import Link from "next/link";
import { AuthControls } from "./AuthControls";
import { DesktopNav } from "./DesktopNav";
import { GlobalSearchModal } from "./GlobalSearchModal";
import { MobileNavMenu } from "./MobileNavMenu";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--wp-color-veil)] bg-[var(--wp-color-card)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand Wordmark + Seal Logo */}
        <Link href="/" className="group flex shrink-0 items-center gap-2.5">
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
            <span className="hidden text-xs font-medium text-[var(--wp-color-slate)] xl:inline">
              武术路径 · SG
            </span>
          </div>
        </Link>

        {/* Primary Desktop Navigation */}
        <DesktopNav />

        {/* Search + Auth / Workspace CTA + Mobile Menu */}
        <div className="flex shrink-0 items-center gap-2">
          <GlobalSearchModal />
          <AuthControls />
          <MobileNavMenu />
        </div>
      </div>
    </header>
  );
}
