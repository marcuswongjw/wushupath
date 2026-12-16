import { SINGAPORE_WUSHU_CALENDAR_2027 } from "@/lib/calendar-events";

function escapeIcs(s: string) {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim();

  const events = id
    ? SINGAPORE_WUSHU_CALENDAR_2027.filter((e) => e.id === id)
    : SINGAPORE_WUSHU_CALENDAR_2027;

  const dtStamp =
    new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//WushuPath//Singapore Wushu Calendar//EN",
    "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:Singapore Wushu Calendar (WushuPath)",
    "X-WR-TIMEZONE:Asia/Singapore",
  ];

  for (const ev of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${ev.id}@wushupath.com`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;VALUE=DATE:${ev.icsStart}`,
      `DTEND;VALUE=DATE:${ev.icsEnd}`,
      `SUMMARY:${escapeIcs(ev.title)}`,
      `LOCATION:${escapeIcs(ev.venue)}`,
      `DESCRIPTION:${escapeIcs(`${ev.organiser} · ${ev.dates}. ${ev.registrationNote} (Indicative dates — verify with official circular.)`)}`,
      "URL:https://wushupath.com/calendar",
      "END:VEVENT"
    );
  }

  lines.push("END:VCALENDAR");

  const filename = id ? `${id}.ics` : "wushupath-sg-2027.ics";
  return new Response(lines.join("\r\n") + "\r\n", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
