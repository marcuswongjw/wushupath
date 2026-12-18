"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/competitions", label: "Results" },
  { href: "/athletes", label: "Athletes" },
  { href: "/rankings", label: "Rankings" },
  { href: "/clubs", label: "Schools & Clubs" },
  { href: "/guide", label: "Guide" },
  { href: "/calendar", label: "Calendar" },
];

export function DesktopNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary navigation"
      className="hidden items-center gap-1 md:flex"
    >
      {NAV_ITEMS.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors lg:px-3 ${
              active
                ? "bg-[var(--wp-color-vermilion-mist)]/80 font-semibold text-[var(--wp-color-vermilion-deep)]"
                : "text-[var(--wp-color-slate)] hover:bg-[var(--wp-color-canvas)] hover:text-[var(--wp-color-ink)]"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
