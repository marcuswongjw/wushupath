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
      <div className="flex items-center gap-2">
        <Link
          href="/account"
          title={email}
          className="hidden h-9 items-center rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)] px-2.5 text-xs font-semibold text-[var(--wp-color-ink)] transition-colors hover:border-[var(--wp-color-vermilion)]/40 hover:text-[var(--wp-color-vermilion)] sm:inline-flex"
        >
          <span className="xl:hidden">Account</span>
          <span className="hidden max-w-[140px] truncate xl:inline">{email}</span>
        </Link>
        <form action="/auth/signout" method="post">
          <button
            type="submit"
            className="inline-flex h-9 items-center whitespace-nowrap rounded-lg border border-[var(--wp-color-veil)] bg-white px-3 text-xs font-semibold text-[var(--wp-color-ink)] transition-colors hover:bg-[var(--wp-color-canvas)]"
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
      className="inline-flex h-9 items-center whitespace-nowrap rounded-lg bg-[var(--wp-color-ink)] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion)]"
    >
      Log in
    </Link>
  );
}
