"use client";

import { useState } from "react";

export function CopyProfileLink() {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors in restricted contexts
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--wp-color-ink)] transition-colors hover:border-[var(--wp-color-ink)]/30 hover:bg-white"
    >
      {copied ? (
        <>
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 text-[var(--wp-color-jade)]" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M4 10.5l4 4 8-8.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Link copied</span>
        </>
      ) : (
        <>
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 text-[var(--wp-color-slate)]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M8 12l4-4M10.5 6.5l1.5-1.5a3 3 0 114.2 4.2l-1.5 1.5M9.5 13.5L8 15a3 3 0 01-4.2-4.2l1.5-1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Share profile</span>
        </>
      )}
    </button>
  );
}
