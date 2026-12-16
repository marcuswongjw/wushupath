import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAthleteProfile } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  PortfolioView,
  type PortfolioLogItem,
} from "@/components/PortfolioView";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const a = await getAthleteProfile(handle);
  if (!a) return { title: "Portfolio not found — WushuPath" };
  return {
    title: `${a.fullName} — DSA Wushu Portfolio — WushuPath`,
    description: `Printable DSA-Sec / DSA-JC Wushu portfolio and verified Singapore competition record for ${a.fullName} (${a.schoolName}).`,
  };
}

export default async function AthletePortfolioPage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const athlete = await getAthleteProfile(handle);
  if (!athlete) notFound();

  let hasPrivateAccess = false;
  const trainingLogs: PortfolioLogItem[] = [];
  const coachNotes: PortfolioLogItem[] = [];

  // If viewer is signed in and linked (self, approved parent, or linked coach),
  // also load private training milestones & shared coach notes for optional inclusion.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const admin = createAdminClient();
    const { data: athRow } = await admin
      .from("athletes")
      .select("id, claimed_by_user_id")
      .eq("handle", handle)
      .maybeSingle();

    if (athRow) {
      const [famRes, coachRes] = await Promise.all([
        admin
          .from("family_connections")
          .select("id")
          .eq("athlete_id", athRow.id)
          .eq("parent_user_id", user.id)
          .eq("status", "approved")
          .maybeSingle(),
        admin
          .from("coach_squad_members")
          .select("id")
          .eq("athlete_id", athRow.id)
          .eq("coach_user_id", user.id)
          .maybeSingle(),
      ]);

      const isSelf = athRow.claimed_by_user_id === user.id;
      const isParent = Boolean(famRes.data);
      const isCoach = Boolean(coachRes.data);
      hasPrivateAccess = isSelf || isParent || isCoach;

      if (hasPrivateAccess) {
        const { data: entries } = await admin
          .from("logbook_entries")
          .select(
            "id, author_user_id, entry_date, title, readiness, notes, nandu_checklist, is_shared_with_parent, is_shared_with_coach, disciplines(name), author:profiles!logbook_entries_author_user_id_profiles_id_fk(display_name, role)"
          )
          .eq("athlete_id", athRow.id)
          .order("entry_date", { ascending: false })
          .limit(30);

        for (const e of entries || []) {
          const author = (
            Array.isArray(e.author) ? e.author[0] : e.author
          ) as { display_name?: string; role?: string } | null;
          const disc = (
            Array.isArray(e.disciplines) ? e.disciplines[0] : e.disciplines
          ) as { name?: string } | null;

          // Respect visibility: non-authors only see entries shared with their role
          const isAuthor = e.author_user_id === user.id;
          const canSee =
            isAuthor ||
            ((isSelf || isParent) && e.is_shared_with_parent) ||
            (isCoach && e.is_shared_with_coach);
          if (!canSee) continue;

          const nanduList = Array.isArray(e.nandu_checklist)
            ? (e.nandu_checklist as Array<{ name?: string }>)
                .map((x) => x.name)
                .filter((x): x is string => Boolean(x))
            : [];

          const item: PortfolioLogItem = {
            id: e.id,
            entryDate: e.entry_date,
            title: e.title,
            disciplineName: disc?.name ?? null,
            readiness: e.readiness,
            notes: e.notes ?? null,
            nanduNames: nanduList,
            authorName: author?.display_name ?? "Coach",
            isCoachNote: author?.role === "coach",
          };

          if (item.isCoachNote) {
            coachNotes.push(item);
          } else {
            trainingLogs.push(item);
          }
        }
      }
    }
  }

  const generatedDate = new Date().toLocaleDateString("en-SG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Singapore",
  });

  return (
    <PortfolioView
      athlete={athlete}
      trainingLogs={trainingLogs}
      coachNotes={coachNotes}
      hasPrivateAccess={hasPrivateAccess}
      generatedDate={generatedDate}
    />
  );
}
