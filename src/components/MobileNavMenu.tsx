"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const NAV_LINKS = [
  { href: "/competitions", label: "Results" },
  { href: "/athletes", label: "Athletes" },
  { href: "/rankings", label: "Rankings & Rising Stars" },
  { href: "/clubs", label: "Schools & Clubs" },
  { href: "/guide", label: "Guide" },
  { href: "/calendar", label: "Calendar" },
];

const WORKSPACE_LINKS = [
  { href: "/parent", label: "Parent & Family Dashboard" },
  { href: "/coach", label: "Coach & CCA Dashboard" },
  { href: "/account", label: "My Account & Claims" },
];

export function MobileNavMenu() {
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenPath(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={open}
        aria-controls="mobile-primary-nav"
        onClick={() => setOpenPath(open ? null : pathname)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] text-[var(--wp-color-ink)] transition-colors hover:border-[var(--wp-color-vermilion)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wp-color-vermilion)]"
      >
        {open ? (
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        ) : (
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        )}
      </button>

      {open ? (
        <nav
          id="mobile-primary-nav"
          aria-label="Mobile navigation"
          className="fixed inset-x-0 top-16 z-50 border-b border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] px-4 py-4 shadow-[var(--wp-shadow-md)]"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpenPath(null)}
                  className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wp-color-vermilion)] ${
                    active
                      ? "bg-[var(--wp-color-vermilion)]/10 text-[var(--wp-color-vermilion)]"
                      : "text-[var(--wp-color-ink)] hover:bg-[var(--wp-color-canvas)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="mt-3 border-t border-[var(--wp-color-veil)] pt-3">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--wp-color-slate)]">
              Workspaces
            </p>
            <div className="mt-1 flex flex-col gap-1">
              {WORKSPACE_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpenPath(null)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-[var(--wp-color-slate)] transition-colors hover:bg-[var(--wp-color-canvas)] hover:text-[var(--wp-color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wp-color-vermilion)]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </nav>
      ) : null}
    </div>
  );
}
