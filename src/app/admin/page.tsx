import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  AdminClaimsQueue,
  type AdminClaimItem,
} from "@/components/AdminClaimsQueue";
import {
  AdminLinksManager,
  type AdminCoachLink,
  type AdminParentLink,
  type AdminSelfLink,
  type ClubOption,
} from "@/components/AdminLinksManager";
import {
  AdminUsersManager,
  type AdminUserItem,
} from "@/components/AdminUsersManager";
import { AdminAthletesManager } from "@/components/AdminAthletesManager";
import { AdminClubsManager } from "@/components/AdminClubsManager";
import {
  AdminCompetitionsManager,
  type AdminCompetitionItem,
} from "@/components/AdminCompetitionsManager";
import {
  AdminInboxManager,
  type AdminCorrectionItem,
} from "@/components/AdminInboxManager";
import { AdminAuditLog, type AdminAuditItem } from "@/components/AdminAuditLog";
import {
  AdminDataHealth,
  type AdminHealthReport,
} from "@/components/AdminDataHealth";
import {
  AdminSiteStats,
  type AdminSiteStatsData,
} from "@/components/AdminSiteStats";

export const metadata = {
  title: "Admin Workspace — WushuPath",
};

type AdminTab =
  | "stats"
  | "claims"
  | "links"
  | "users"
  | "athletes"
  | "clubs"
  | "competitions"
  | "inbox"
  | "health"
  | "audit";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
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

  const { tab: rawTab } = await searchParams;
  const activeTab: AdminTab =
    rawTab === "stats" ||
    rawTab === "links" ||
    rawTab === "users" ||
    rawTab === "athletes" ||
    rawTab === "clubs" ||
    rawTab === "competitions" ||
    rawTab === "inbox" ||
    rawTab === "health" ||
    rawTab === "audit"
      ? rawTab
      : "claims";

  const admin = createAdminClient();

  // Single fast RPC for both overview counters and Site Stats tab
  const { data: siteStatsRaw } = await admin.rpc("get_admin_site_stats");
  const siteStats = (siteStatsRaw ?? null) as AdminSiteStatsData | null;

  const pendingCount = siteStats?.totals.claimsPending ?? 0;
  const usersCount = siteStats?.totals.users ?? 0;
  const totalActiveLinks =
    (siteStats?.totals.approvedParentLinks ?? 0) +
    (siteStats?.totals.coachSquadLinks ?? 0) +
    (siteStats?.totals.claimedAthletes ?? 0);
  const openInboxCount = siteStats?.totals.correctionsOpen ?? 0;

  // Tab-specific data
  let pendingClaims: AdminClaimItem[] = [];
  let reviewedClaims: AdminClaimItem[] = [];
  let selfLinks: AdminSelfLink[] = [];
  let parentLinks: AdminParentLink[] = [];
  let coachLinks: AdminCoachLink[] = [];
  let clubs: ClubOption[] = [];
  let userItems: AdminUserItem[] = [];
  let competitionsList: AdminCompetitionItem[] = [];
  let inboxItems: AdminCorrectionItem[] = [];
  let auditLogs: AdminAuditItem[] = [];
  let healthReport: AdminHealthReport | null = null;

  if (activeTab === "claims") {
    const { data: claimsData } = await admin
      .from("profile_claims")
      .select(
        "id, relationship, verification_note, status, created_at, reviewed_at, athletes(handle, full_name), requester:profiles!profile_claims_requester_user_id_profiles_id_fk(display_name, email)"
      )
      .order("created_at", { ascending: false })
      .limit(100);

    const allClaims: AdminClaimItem[] = (claimsData || []).map((row) => {
      const ath = (
        Array.isArray(row.athletes) ? row.athletes[0] : row.athletes
      ) as { handle?: string; full_name?: string } | null;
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

    pendingClaims = allClaims.filter((c) => c.status === "pending");
    reviewedClaims = allClaims.filter((c) => c.status !== "pending");
  }

  if (
    activeTab === "links" ||
    activeTab === "athletes" ||
    activeTab === "competitions"
  ) {
    const { data: clubRows } = await admin
      .from("schools_clubs")
      .select("id, name")
      .order("name", { ascending: true })
      .limit(400);
    clubs = (clubRows || []).map((c) => ({ id: c.id, name: c.name }));
  }

  if (activeTab === "links") {
    const [selfRes, famRes, coachRes] = await Promise.all([
      admin
        .from("athletes")
        .select(
          "id, handle, full_name, claimed_by_user_id, owner:profiles!athletes_claimed_by_user_id_profiles_id_fk(display_name, email)"
        )
        .not("claimed_by_user_id", "is", null)
        .order("full_name", { ascending: true })
        .limit(200),
      admin
        .from("family_connections")
        .select(
          "id, status, created_at, athletes(handle, full_name), parent:profiles!family_connections_parent_user_id_profiles_id_fk(display_name, email)"
        )
        .order("created_at", { ascending: false })
        .limit(200),
      admin
        .from("coach_squad_members")
        .select(
          "id, created_at, school_club_id, athletes(handle, full_name), coach:profiles!coach_squad_members_coach_user_id_profiles_id_fk(display_name, email), schools_clubs(id, name)"
        )
        .order("created_at", { ascending: false })
        .limit(200),
    ]);

    selfLinks = (selfRes.data || []).map((row) => {
      const owner = (
        Array.isArray(row.owner) ? row.owner[0] : row.owner
      ) as { display_name?: string; email?: string } | null;
      return {
        athleteId: row.id,
        athleteHandle: row.handle,
        athleteName: row.full_name,
        userId: row.claimed_by_user_id ?? "",
        userName: owner?.display_name ?? "User",
        userEmail: owner?.email ?? "",
      };
    });

    parentLinks = (famRes.data || []).map((row) => {
      const ath = (
        Array.isArray(row.athletes) ? row.athletes[0] : row.athletes
      ) as { handle?: string; full_name?: string } | null;
      const parent = (
        Array.isArray(row.parent) ? row.parent[0] : row.parent
      ) as { display_name?: string; email?: string } | null;
      return {
        id: row.id,
        status: row.status,
        createdAt: row.created_at,
        athleteHandle: ath?.handle ?? "",
        athleteName: ath?.full_name ?? "Unknown athlete",
        parentName: parent?.display_name ?? "Parent",
        parentEmail: parent?.email ?? "",
      };
    });

    coachLinks = (coachRes.data || []).map((row) => {
      const ath = (
        Array.isArray(row.athletes) ? row.athletes[0] : row.athletes
      ) as { handle?: string; full_name?: string } | null;
      const coach = (
        Array.isArray(row.coach) ? row.coach[0] : row.coach
      ) as { display_name?: string; email?: string } | null;
      const club = (
        Array.isArray(row.schools_clubs)
          ? row.schools_clubs[0]
          : row.schools_clubs
      ) as { id?: string; name?: string } | null;
      return {
        id: row.id,
        createdAt: row.created_at,
        athleteHandle: ath?.handle ?? "",
        athleteName: ath?.full_name ?? "Unknown athlete",
        coachName: coach?.display_name ?? "Coach",
        coachEmail: coach?.email ?? "",
        schoolClubId: row.school_club_id ?? null,
        schoolClubName: club?.name ?? null,
      };
    });
  }

  if (activeTab === "users") {
    const [profilesRes, allClaimsRes, allFamRes, allCoachRes] =
      await Promise.all([
        admin
          .from("profiles")
          .select("id, email, display_name, role, created_at")
          .order("created_at", { ascending: false })
          .limit(300),
        admin.from("profile_claims").select("requester_user_id"),
        admin
          .from("family_connections")
          .select("parent_user_id")
          .eq("status", "approved"),
        admin.from("coach_squad_members").select("coach_user_id"),
      ]);

    const claimsByUser = new Map<string, number>();
    for (const r of allClaimsRes.data || []) {
      claimsByUser.set(
        r.requester_user_id,
        (claimsByUser.get(r.requester_user_id) ?? 0) + 1
      );
    }
    const famByUser = new Map<string, number>();
    for (const r of allFamRes.data || []) {
      famByUser.set(
        r.parent_user_id,
        (famByUser.get(r.parent_user_id) ?? 0) + 1
      );
    }
    const coachByUser = new Map<string, number>();
    for (const r of allCoachRes.data || []) {
      coachByUser.set(
        r.coach_user_id,
        (coachByUser.get(r.coach_user_id) ?? 0) + 1
      );
    }

    userItems = (profilesRes.data || []).map((p) => ({
      id: p.id,
      email: p.email,
      displayName: p.display_name || p.email,
      role: p.role as AdminUserItem["role"],
      createdAt: p.created_at,
      claimsCount: claimsByUser.get(p.id) ?? 0,
      childrenCount: famByUser.get(p.id) ?? 0,
      squadCount: coachByUser.get(p.id) ?? 0,
    }));
  }

  if (activeTab === "competitions") {
    const { data: compRows } = await admin
      .from("competitions")
      .select("id, slug, name, year, status, source_label, source_url, last_imported_at")
      .order("start_date", { ascending: false })
      .limit(50);

    competitionsList = (compRows || []).map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      year: c.year,
      status: c.status,
      sourceLabel: c.source_label ?? "",
      sourceUrl: c.source_url ?? "",
      lastImportedAt: c.last_imported_at ?? "",
    }));
  }

  if (activeTab === "inbox") {
    const { data: inboxRows } = await admin
      .from("correction_requests")
      .select(
        "id, category, target_url, requester_name, requester_email, details, status, admin_note, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(150);

    inboxItems = (inboxRows || []).map((r) => ({
      id: r.id,
      category: r.category,
      targetUrl: r.target_url ?? null,
      requesterName: r.requester_name ?? null,
      requesterEmail: r.requester_email ?? null,
      details: r.details,
      status: r.status as "open" | "resolved" | "dismissed",
      adminNote: r.admin_note ?? null,
      createdAt: r.created_at,
    }));
  }

  if (activeTab === "health") {
    const { data: report } = await admin.rpc("get_admin_data_health");
    if (report) {
      healthReport = report as AdminHealthReport;
    }
  }

  if (activeTab === "audit") {
    const { data: logRows } = await admin
      .from("admin_audit_logs")
      .select("id, actor_email, action, target_type, target_id, summary, created_at")
      .order("created_at", { ascending: false })
      .limit(100);

    auditLogs = (logRows || []).map((r) => ({
      id: r.id,
      actorEmail: r.actor_email ?? null,
      action: r.action,
      targetType: r.target_type,
      targetId: r.target_id ?? null,
      summary: r.summary,
      createdAt: r.created_at,
    }));
  }

  const tabs: Array<{ id: AdminTab; label: string; badge?: number }> = [
    { id: "stats", label: "Site Stats" },
    { id: "claims", label: "Profile Claims", badge: pendingCount },
    { id: "links", label: "Linked Accounts", badge: totalActiveLinks },
    { id: "users", label: "Users & Roles", badge: usersCount },
    { id: "athletes", label: "Athletes & Merge" },
    { id: "clubs", label: "Clubs & Merge" },
    { id: "competitions", label: "Competitions & Results" },
    { id: "inbox", label: "Corrections Inbox", badge: openInboxCount },
    { id: "health", label: "Data Health" },
    { id: "audit", label: "Audit Log" },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--wp-color-veil)] pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--wp-color-vermilion)]">
            Admin Workspace · Superadmin
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--wp-color-ink)]">
            WushuPath Operations
          </h1>
          <p className="mt-1 text-sm text-[var(--wp-color-slate)]">
            Signed in as {callerProfile.display_name || user.email}. Superadmin
            tools are scoped exclusively to{" "}
            <code className="text-xs">/admin</code>.
          </p>
        </div>
        <Link
          href="/"
          className="rounded-lg border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] px-3.5 py-2 text-xs font-semibold text-[var(--wp-color-ink)] hover:bg-white"
        >
          ← Back to public site
        </Link>
      </div>

      {/* Overview counters */}
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          [
            "Pending claims",
            String(pendingCount),
            "text-[var(--wp-color-vermilion)]",
          ],
          [
            "Active links",
            String(totalActiveLinks),
            "text-[var(--wp-color-jade)]",
          ],
          ["Registered users", String(usersCount), "text-[var(--wp-color-ink)]"],
          [
            "Open corrections",
            String(openInboxCount),
            openInboxCount > 0
              ? "text-[var(--wp-color-vermilion)]"
              : "text-[var(--wp-color-ink)]",
          ],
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

      {/* Compact live site stats bar */}
      {siteStats ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)]/80 px-4 py-2.5 text-xs text-[var(--wp-color-slate)] tabular-nums">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              <strong className="text-[var(--wp-color-ink)]">
                {siteStats.totals.competitions.toLocaleString()}
              </strong>{" "}
              competitions
            </span>
            <span>
              <strong className="text-[var(--wp-color-ink)]">
                {siteStats.totals.events.toLocaleString()}
              </strong>{" "}
              events
            </span>
            <span>
              <strong className="text-[var(--wp-color-ink)]">
                {siteStats.totals.athletes.toLocaleString()}
              </strong>{" "}
              athletes
            </span>
            <span>
              <strong className="text-[var(--wp-color-ink)]">
                {siteStats.totals.results.toLocaleString()}
              </strong>{" "}
              results
            </span>
            <span>
              <strong className="text-[var(--wp-color-ink)]">
                {siteStats.totals.clubs.toLocaleString()}
              </strong>{" "}
              clubs
            </span>
            <span>
              <strong className="text-[var(--wp-color-ink)]">
                {siteStats.totals.logbookEntries.toLocaleString()}
              </strong>{" "}
              logbooks
            </span>
          </div>
          {activeTab !== "stats" ? (
            <Link
              href="/admin?tab=stats"
              className="font-semibold text-[var(--wp-color-jade)] hover:underline"
            >
              Full site stats →
            </Link>
          ) : null}
        </div>
      ) : null}

      {/* Admin navigation tabs */}
      <nav
        aria-label="Admin sections"
        className="mt-6 flex flex-wrap gap-2 border-b border-[var(--wp-color-veil)] pb-3"
      >
        {tabs.map((t) => {
          const isActive = activeTab === t.id;
          return (
            <Link
              key={t.id}
              href={t.id === "claims" ? "/admin" : `/admin?tab=${t.id}`}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                isActive
                  ? "bg-[var(--wp-color-ink)] text-white"
                  : "border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] text-[var(--wp-color-ink)] hover:border-[var(--wp-color-vermilion)]/40"
              }`}
            >
              <span>{t.label}</span>
              {t.badge !== undefined ? (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-[var(--wp-color-canvas)] text-[var(--wp-color-slate)]"
                  }`}
                >
                  {t.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      {/* Active tab body */}
      {activeTab === "stats" && siteStats ? (
        <AdminSiteStats data={siteStats} />
      ) : null}
      {activeTab === "claims" ? (
        <>
          <section className="mt-6">
            <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
              Pending review ({pendingClaims.length})
            </h2>
            <AdminClaimsQueue claims={pendingClaims} mode="pending" />
          </section>

          <section className="mt-10">
            <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
              Recent decisions ({reviewedClaims.length})
            </h2>
            <AdminClaimsQueue claims={reviewedClaims} mode="reviewed" />
          </section>
        </>
      ) : null}

      {activeTab === "links" ? (
        <AdminLinksManager
          selfLinks={selfLinks}
          parentLinks={parentLinks}
          coachLinks={coachLinks}
          clubs={clubs}
        />
      ) : null}

      {activeTab === "users" ? (
        <AdminUsersManager users={userItems} currentUserId={user.id} />
      ) : null}

      {activeTab === "athletes" ? (
        <AdminAthletesManager clubs={clubs} />
      ) : null}

      {activeTab === "clubs" ? <AdminClubsManager /> : null}

      {activeTab === "competitions" ? (
        <AdminCompetitionsManager
          competitions={competitionsList}
          clubs={clubs}
        />
      ) : null}

      {activeTab === "inbox" ? <AdminInboxManager items={inboxItems} /> : null}

      {activeTab === "health" && healthReport ? (
        <AdminDataHealth report={healthReport} />
      ) : null}

      {activeTab === "audit" ? <AdminAuditLog logs={auditLogs} /> : null}
    </div>
  );
}
