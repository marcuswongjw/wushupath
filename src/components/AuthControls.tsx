"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export function AuthControls() {
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anon) return;

    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? null);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user?.email ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  if (email) {
    return (
      <div className="flex items-center gap-2.5">
        <Link
          href="/account"
          className="hidden max-w-[160px] truncate text-xs font-semibold text-[var(--wp-color-ink)] hover:text-[var(--wp-color-vermilion)] sm:inline"
        >
          {email}
        </Link>
        <form action="/auth/signout" method="post">
          <button
            type="submit"
            className="whitespace-nowrap rounded-lg border border-[var(--wp-color-veil)] bg-white px-2.5 py-1.5 text-xs font-semibold text-[var(--wp-color-ink)] transition-colors hover:bg-[var(--wp-color-canvas)] sm:px-3"
          >
            Sign out
          </button>
        </form>
      </div>
    );
  }

  return (
    <Link
      href="/login"
      className="whitespace-nowrap rounded-lg border border-[var(--wp-color-veil)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--wp-color-ink)] transition-colors hover:border-[var(--wp-color-ink)]/30 hover:bg-[var(--wp-color-canvas)] sm:px-3.5 sm:py-2 sm:text-sm"
    >
      <span className="sm:hidden">Log in</span>
      <span className="hidden sm:inline">Log in or sign up</span>
    </Link>
  );
}
