import type { Metadata } from "next";
import { getRankingsDataset } from "@/lib/rankings";
import { RankingsClient } from "./RankingsClient";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Top Performers & Rising Stars — WushuPath",
  description:
    "Singapore Wushu season medal leaders, all-around standouts, routine high scores, and rising stars tracked across 2023–2026 NSG, Pesta Sukan, and National Championships.",
};

export default async function RankingsPage() {
  const dataset = await getRankingsDataset();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <header className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--wp-color-vermilion)]">
          Singapore Wushu Spotlight · 2023–2026
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[var(--wp-color-ink)] sm:text-4xl">
          Top Performers &amp; Rising Stars
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--wp-color-slate)] sm:text-base">
          Objective, data-backed leaderboards celebrating Singapore&rsquo;s top Taolu medalists,
          multi-weapon all-around standouts, and emerging athletes climbing the scoring pathway.
        </p>
      </header>

      <RankingsClient dataset={dataset} />
    </div>
  );
}
