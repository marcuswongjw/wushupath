import { ImageResponse } from "next/og";
import { getAthleteProfile } from "@/lib/data";

export const alt = "WushuPath Athlete Profile";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function AthleteOgImage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const a = await getAthleteProfile(handle);

  const name = a?.fullName ?? "WushuPath Athlete";
  const school = a?.schoolName ?? "Singapore Wushu";
  const pb = a?.personalBests[0];
  const medals = (a?.history ?? []).reduce(
    (acc, h) => (h.medal ? { ...acc, [h.medal]: acc[h.medal] + 1 } : acc),
    { gold: 0, silver: 0, bronze: 0 }
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#F7F4EF",
          padding: "56px 64px",
          fontFamily: "sans-serif",
          color: "#1C2B2D",
        }}
      >
        {/* Top brand bar */}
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
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "26px", fontWeight: 800 }}>
                WushuPath
              </span>
              <span style={{ fontSize: "14px", color: "#526266" }}>
                Singapore Wushu Results &amp; Progression
              </span>
            </div>
          </div>
          <span
            style={{
              fontSize: "16px",
              fontWeight: 700,
              color: "#2E6F65",
              letterSpacing: "0.08em",
            }}
          >
            ATHLETE PROFILE
          </span>
        </div>

        {/* Main athlete details */}
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div
            style={{
              fontSize: "62px",
              fontWeight: 800,
              lineHeight: 1.08,
              color: "#1C2B2D",
            }}
          >
            {name}
          </div>
          <div style={{ fontSize: "26px", color: "#526266", fontWeight: 600 }}>
            {school}
          </div>
        </div>

        {/* Bottom stats strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "2px solid #E6E0D6",
            paddingTop: "28px",
          }}
        >
          <div style={{ display: "flex", gap: "16px" }}>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                backgroundColor: "#FDF3DC",
                padding: "14px 24px",
                borderRadius: "14px",
              }}
            >
              <span
                style={{ fontSize: "30px", fontWeight: 800, color: "#B57B14" }}
              >
                {medals.gold}
              </span>
              <span style={{ fontSize: "13px", color: "#B57B14", fontWeight: 700 }}>
                GOLD
              </span>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                backgroundColor: "#EEF2F6",
                padding: "14px 24px",
                borderRadius: "14px",
              }}
            >
              <span
                style={{ fontSize: "30px", fontWeight: 800, color: "#475569" }}
              >
                {medals.silver}
              </span>
              <span style={{ fontSize: "13px", color: "#475569", fontWeight: 700 }}>
                SILVER
              </span>
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                backgroundColor: "#FFF3EB",
                padding: "14px 24px",
                borderRadius: "14px",
              }}
            >
              <span
                style={{ fontSize: "30px", fontWeight: 800, color: "#9A3412" }}
              >
                {medals.bronze}
              </span>
              <span style={{ fontSize: "13px", color: "#9A3412", fontWeight: 700 }}>
                BRONZE
              </span>
            </div>
          </div>

          {pb ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
              }}
            >
              <span style={{ fontSize: "14px", color: "#526266", fontWeight: 600 }}>
                PERSONAL BEST · {pb.discipline}
              </span>
              <span
                style={{ fontSize: "46px", fontWeight: 800, color: "#C83226" }}
              >
                {pb.score}
              </span>
            </div>
          ) : (
            <span style={{ fontSize: "20px", fontWeight: 700, color: "#2E6F65" }}>
              wushupath.com
            </span>
          )}
        </div>
      </div>
    ),
    { ...size }
  );
}
