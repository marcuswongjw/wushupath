import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const metadata = {
  title: "My Account & Profile Claims — WushuPath",
};

export default async function AccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/account");
  }

  const [{ data: profile }, { data: claims }] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, email, role")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("profile_claims")
      .select(
        "id, relationship, verification_note, status, created_at, athletes(handle, full_name)"
      )
      .eq("requester_user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--wp-color-vermilion)]">
        Account · 账户
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
        {profile?.display_name || user.email}
      </h1>
      <p className="mt-1 text-sm text-[var(--wp-color-slate)]">
        {user.email}
        {profile?.role ? ` · ${profile.role}` : ""}
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Link
          href="/parent"
          className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)] transition-colors hover:border-[var(--wp-color-vermilion)]/40"
        >
          <p className="text-xs font-semibold text-[var(--wp-color-jade)]">
            Family Workspace
          </p>
          <p className="mt-0.5 font-bold text-[var(--wp-color-ink)]">
            Parent &amp; Children Dashboard →
          </p>
          <p className="mt-1 text-xs text-[var(--wp-color-slate)]">
            Linked children, routine logbook &amp; shared coach notes.
          </p>
        </Link>
        <Link
          href="/coach"
          className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)] transition-colors hover:border-[var(--wp-color-vermilion)]/40"
        >
          <p className="text-xs font-semibold text-[var(--wp-color-jade)]">
            Squad Workspace
          </p>
          <p className="mt-0.5 font-bold text-[var(--wp-color-ink)]">
            Coach &amp; CCA Dashboard →
          </p>
          <p className="mt-1 text-xs text-[var(--wp-color-slate)]">
            Squad roster, podium benchmarks &amp; athlete debriefs.
          </p>
        </Link>
      </div>

      {profile?.role === "superadmin" ? (
        <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] border-l-4 border-l-[var(--wp-color-vermilion)] bg-[var(--wp-color-card)] px-5 py-4 shadow-[var(--wp-shadow-sm)] sm:flex-row sm:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--wp-color-vermilion)]">
              Superadmin
            </p>
            <p className="text-sm font-bold text-[var(--wp-color-ink)]">
              Review pending athlete profile claims
            </p>
          </div>
          <Link
            href="/admin"
            className="shrink-0 rounded-lg bg-[var(--wp-color-ink)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--wp-color-vermilion)]"
          >
            Open Admin Workspace →
          </Link>
        </div>
      ) : null}

      <section className="mt-8">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
            My profile claims ({claims?.length ?? 0})
          </h2>
          <Link
            href="/athletes"
            className="text-xs font-semibold text-[var(--wp-color-jade)] hover:underline"
          >
            Find an athlete to claim →
          </Link>
        </div>

        {!claims || claims.length === 0 ? (
          <div className="mt-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-6 text-sm text-[var(--wp-color-slate)]">
            You haven&apos;t claimed any athlete profiles yet. Search for your
            profile or your child&apos;s profile in the{" "}
            <Link
              href="/athletes"
              className="font-semibold text-[var(--wp-color-jade)] underline"
            >
              Athlete Directory
            </Link>{" "}
            and click <strong>Claim profile</strong>.
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--wp-color-veil)] overflow-hidden rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
            {claims.map((c) => {
              const ath = (
                Array.isArray(c.athletes) ? c.athletes[0] : c.athletes
              ) as { handle?: string; full_name?: string } | null;
              const badgeStyle =
                c.status === "approved"
                  ? "bg-[var(--wp-color-jade-mist)] text-[var(--wp-color-jade-deep)]"
                  : c.status === "rejected"
                    ? "bg-[var(--wp-color-vermilion-mist)] text-[var(--wp-color-vermilion-deep)]"
                    : "bg-[var(--wp-color-gold-mist)] text-[var(--wp-color-gold)]";
              return (
                <li
                  key={c.id}
                  className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    {ath?.handle ? (
                      <Link
                        href={`/athletes/${ath.handle}`}
                        className="font-semibold text-[var(--wp-color-ink)] hover:text-[var(--wp-color-vermilion)] hover:underline"
                      >
                        {ath.full_name}
                      </Link>
                    ) : (
                      <p className="font-semibold text-[var(--wp-color-ink)]">
                        Athlete
                      </p>
                    )}
                    <p className="text-xs text-[var(--wp-color-slate)]">
                      Relationship: <span className="capitalize">{c.relationship}</span>
                      {c.verification_note ? ` · “${c.verification_note}”` : ""}
                    </p>
                  </div>
                  <span
                    className={`w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeStyle}`}
                  >
                    {c.status}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
