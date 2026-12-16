"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface SearchResults {
  athletes: Array<{
    handle: string;
    fullName: string;
    chineseName: string | null;
    schoolName: string;
  }>;
  clubs: Array<{
    slug: string;
    name: string;
    chineseName: string | null;
    orgType: string;
  }>;
  competitions: Array<{
    slug: string;
    name: string;
    year: number;
    organiser: string;
  }>;
}

const EMPTY: SearchResults = { athletes: [], clubs: [], competitions: [] };

export function GlobalSearchModal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<SearchResults>(EMPTY);
  const inputRef = useRef<HTMLInputElement>(null);

  // Cmd+K / Ctrl+K shortcut and Escape
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const json = (await res.json()) as SearchResults;
          setData(json);
        }
      } catch {
        // Ignore abort / network errors
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const activeData = query.trim().length < 2 ? EMPTY : data;
  const isLoading = query.trim().length >= 2 && loading;
  const totalCount =
    activeData.athletes.length +
    activeData.clubs.length +
    activeData.competitions.length;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setOpen(false);
    router.push(`/athletes?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Quick search athletes, schools, and competitions"
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] px-2.5 text-xs font-medium text-[var(--wp-color-slate)] transition-colors hover:border-[var(--wp-color-vermilion)]/40 hover:text-[var(--wp-color-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--wp-color-vermilion)]"
      >
        <svg
          viewBox="0 0 20 20"
          className="h-4 w-4 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <circle cx="9" cy="9" r="6" />
          <path strokeLinecap="round" d="M13.5 13.5L17 17" />
        </svg>
        <span className="hidden lg:inline">Search…</span>
        <kbd className="hidden rounded border border-[var(--wp-color-veil)] bg-white px-1.5 py-0.5 font-sans text-[10px] font-semibold text-[var(--wp-color-slate)] lg:inline">
          ⌘K
        </kbd>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Quick search"
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-4 pt-16 backdrop-blur-[1px] sm:pt-24"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="w-full max-w-xl overflow-hidden rounded-[var(--wp-radius-xl)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-2xl">
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 border-b border-[var(--wp-color-veil)] px-4 py-3"
            >
              <svg
                viewBox="0 0 20 20"
                className="h-4 w-4 shrink-0 text-[var(--wp-color-slate)]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="9" cy="9" r="6" />
                <path strokeLinecap="round" d="M13.5 13.5L17 17" />
              </svg>
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search athletes, schools, clubs, or competitions…"
                className="h-8 flex-1 bg-transparent text-sm text-[var(--wp-color-ink)] outline-none placeholder:text-[var(--wp-color-slate)]"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded px-2 py-1 text-xs font-semibold text-[var(--wp-color-slate)] hover:bg-[var(--wp-color-canvas)] hover:text-[var(--wp-color-ink)]"
              >
                Esc
              </button>
            </form>

            <div className="max-h-[65vh] overflow-y-auto p-3">
              {query.trim().length < 2 ? (
                <div className="px-2 py-4 text-xs text-[var(--wp-color-slate)]">
                  Type at least 2 characters to jump to any athlete, school/club,
                  or competition.
                </div>
              ) : isLoading ? (
                <div className="px-2 py-4 text-xs text-[var(--wp-color-slate)]">
                  Searching…
                </div>
              ) : totalCount === 0 ? (
                <div className="px-2 py-4 text-xs text-[var(--wp-color-slate)]">
                  No matches for “{query.trim()}”. Press Enter to search the full
                  athlete directory.
                </div>
              ) : (
                <div className="space-y-4">
                  {activeData.athletes.length > 0 ? (
                    <div>
                      <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--wp-color-slate)]">
                        Athletes
                      </p>
                      <ul className="mt-1 space-y-0.5">
                        {activeData.athletes.map((a) => (
                          <li key={a.handle}>
                            <Link
                              href={`/athletes/${a.handle}`}
                              onClick={() => setOpen(false)}
                              className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm hover:bg-[var(--wp-color-canvas)]"
                            >
                              <span className="font-semibold text-[var(--wp-color-ink)]">
                                {a.fullName}{" "}
                                {a.chineseName ? (
                                  <span className="font-normal text-[var(--wp-color-slate)]">
                                    {a.chineseName}
                                  </span>
                                ) : null}
                              </span>
                              <span className="ml-2 truncate text-xs text-[var(--wp-color-slate)]">
                                {a.schoolName}
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {activeData.clubs.length > 0 ? (
                    <div>
                      <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--wp-color-slate)]">
                        Schools &amp; Clubs
                      </p>
                      <ul className="mt-1 space-y-0.5">
                        {activeData.clubs.map((c) => (
                          <li key={c.slug}>
                            <Link
                              href={`/clubs/${c.slug}`}
                              onClick={() => setOpen(false)}
                              className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm hover:bg-[var(--wp-color-canvas)]"
                            >
                              <span className="font-semibold text-[var(--wp-color-ink)]">
                                {c.name}
                              </span>
                              <span className="ml-2 shrink-0 text-xs text-[var(--wp-color-slate)]">
                                {c.orgType}
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {activeData.competitions.length > 0 ? (
                    <div>
                      <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--wp-color-slate)]">
                        Competitions
                      </p>
                      <ul className="mt-1 space-y-0.5">
                        {activeData.competitions.map((comp) => (
                          <li key={comp.slug}>
                            <Link
                              href={`/competitions/${comp.slug}`}
                              onClick={() => setOpen(false)}
                              className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm hover:bg-[var(--wp-color-canvas)]"
                            >
                              <span className="font-semibold text-[var(--wp-color-ink)]">
                                {comp.name}
                              </span>
                              <span className="ml-2 shrink-0 text-xs text-[var(--wp-color-slate)]">
                                {comp.organiser}
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
