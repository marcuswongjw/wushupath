import { ImageResponse } from "next/og";
import { getCompetitionDetail } from "@/lib/data";

export const alt = "WushuPath Competition Scorecard";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function CompetitionOgImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const comp = await getCompetitionDetail(slug);

  const title = comp?.name ?? "Singapore Wushu Competition";
  const organiser = comp?.organiser ?? "WushuPath";
  const dates = comp?.dateRange ?? "";
  const events = comp?.eventCount ?? 0;
  const entries = comp?.totalEntries ?? 0;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#1C2B2D",
          padding: "56px 64px",
          fontFamily: "sans-serif",
          color: "#FFFCF8",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "12px",
                backgroundColor: "#C83226",
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
                fontWeight: 800,
              }}
            >
              W
            </div>
            <span style={{ fontSize: "26px", fontWeight: 800 }}>WushuPath</span>
          </div>
          <span
            style={{
              fontSize: "15px",
              fontWeight: 700,
              color: "#F3D38C",
              letterSpacing: "0.08em",
            }}
          >
            OFFICIAL SCORECARDS
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div style={{ fontSize: "54px", fontWeight: 800, lineHeight: 1.12 }}>
            {title}
          </div>
          <div style={{ fontSize: "24px", color: "#CBD5E1" }}>
            {organiser}
            {dates ? ` · ${dates}` : ""}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.16)",
            paddingTop: "24px",
            fontSize: "22px",
            color: "#E2E8F0",
          }}
        >
          <div style={{ display: "flex", gap: "36px" }}>
            <span>
              <strong style={{ color: "#FFFFFF" }}>
                {events.toLocaleString()}
              </strong>{" "}
              events
            </span>
            <span>
              <strong style={{ color: "#FFFFFF" }}>
                {entries.toLocaleString()}
              </strong>{" "}
              entries
            </span>
          </div>
          <span style={{ color: "#F3D38C", fontWeight: 700 }}>
            wushupath.com
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
