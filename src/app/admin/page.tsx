import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  AdminClaimsQueue,
  type AdminClaimItem,
} from "@/components/AdminClaimsQueue";

export const metadata = {
  title: "Admin Workspace — WushuPath",
};

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/admin");
  }

  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("role, display_name")
    .eq("id", user.id)
    .maybeSingle();

  if (callerProfile?.role !== "superadmin") {
    redirect("/");
  }

  const admin = createAdminClient();
  const [claimsRes, countsRes] = await Promise.all([
    admin
      .from("profile_claims")
      .select(
        "id, relationship, verification_note, status, created_at, reviewed_at, athletes(handle, full_name), requester:profiles!profile_claims_requester_user_id_profiles_id_fk(display_name, email)"
      )
      .order("created_at", { ascending: false })
      .limit(100),
    Promise.all([
      admin.from("athletes").select("id", { count: "exact", head: true }),
      admin
        .from("athletes")
        .select("id", { count: "exact", head: true })
        .not("claimed_by_user_id", "is", null),
      admin.from("results").select("id", { count: "exact", head: true }),
    ]),
  ]);

  const allClaims: AdminClaimItem[] = (claimsRes.data || []).map((row) => {
    const ath = (Array.isArray(row.athletes) ? row.athletes[0] : row.athletes) as {
      handle?: string;
      full_name?: string;
    } | null;
    const req = (
      Array.isArray(row.requester) ? row.requester[0] : row.requester
    ) as { display_name?: string; email?: string } | null;

    return {
      id: row.id,
      relationship: row.relationship,
      verificationNote: row.verification_note,
      status: row.status as "pending" | "approved" | "rejected",
      createdAt: row.created_at,
      reviewedAt: row.reviewed_at,
      athleteHandle: ath?.handle ?? "",
      athleteName: ath?.full_name ?? "Unknown athlete",
      requesterName: req?.display_name ?? "User",
      requesterEmail: req?.email ?? "",
    };
  });

  const pending = allClaims.filter((c) => c.status === "pending");
  const reviewed = allClaims.filter((c) => c.status !== "pending");
  const totalAthletes = countsRes[0].count ?? 0;
  const claimedAthletes = countsRes[1].count ?? 0;
  const totalResults = countsRes[2].count ?? 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--wp-color-veil)] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--wp-color-vermilion)]">
            Admin Workspace · Superadmin
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
            Profile Claims &amp; Review
          </h1>
          <p className="mt-1 text-sm text-[var(--wp-color-slate)]">
            Signed in as {callerProfile.display_name || user.email}. Approving a
            claim unlocks profile ownership, family links, or coach squad
            membership.
          </p>
        </div>
        <Link
          href="/account"
          className="rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] px-3.5 py-2 text-xs font-semibold text-[var(--wp-color-ink)] hover:bg-white"
        >
          ← Back to account
        </Link>
      </div>

      {/* Overview counters */}
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Pending claims", String(pending.length), "text-[var(--wp-color-vermilion)]"],
          ["Claimed profiles", String(claimedAthletes), "text-[var(--wp-color-jade)]"],
          ["Total athletes", totalAthletes.toLocaleString(), "text-[var(--wp-color-ink)]"],
          ["Total results", totalResults.toLocaleString(), "text-[var(--wp-color-ink)]"],
        ].map(([label, val, cls]) => (
          <div
            key={label}
            className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)]"
          >
            <dt className="text-xs text-[var(--wp-color-slate)]">{label}</dt>
            <dd
              className={`mt-1 font-display text-2xl font-extrabold tabular-nums ${cls}`}
            >
              {val}
            </dd>
          </div>
        ))}
      </dl>

      {/* Pending queue */}
      <section className="mt-8">
        <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
          Pending review ({pending.length})
        </h2>
        <AdminClaimsQueue claims={pending} />
      </section>

      {/* Recent decisions */}
      <section className="mt-10">
        <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
          Recent decisions ({reviewed.length})
        </h2>
        {reviewed.length === 0 ? (
          <div className="mt-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 text-sm text-[var(--wp-color-slate)]">
            No reviewed claims yet.
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--wp-color-veil)] overflow-hidden rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
            {reviewed.map((c) => (
              <li
                key={c.id}
                className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <Link
                    href={`/athletes/${c.athleteHandle}`}
                    className="font-semibold text-[var(--wp-color-ink)] hover:underline"
                  >
                    {c.athleteName}
                  </Link>
                  <span className="ml-2 text-xs text-[var(--wp-color-slate)]">
                    ({c.relationship}) · {c.requesterName} ({c.requesterEmail})
                  </span>
                </div>
                <span
                  className={`w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                    c.status === "approved"
                      ? "bg-[var(--wp-color-jade-mist)] text-[var(--wp-color-jade-deep)]"
                      : "bg-[var(--wp-color-vermilion-mist)] text-[var(--wp-color-vermilion-deep)]"
                  }`}
                >
                  {c.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
