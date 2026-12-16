export interface CalendarMilestone {
  id: string;
  month: string;
  title: string;
  organiser: string;
  dates: string;
  venue: string;
  registrationNote: string;
  status: "upcoming";
  /** Inclusive YYYYMMDD start date for .ics export (indicative) */
  icsStart: string;
  /** Exclusive YYYYMMDD end date for .ics export (indicative) */
  icsEnd: string;
}

export const SINGAPORE_WUSHU_CALENDAR_2027: CalendarMilestone[] = [
  {
    id: "2027-nsg-briefing",
    month: "Jan 2027",
    title: "2027 NSG Wushu Briefing & Competition Draw (Primary & Sec/JC)",
    organiser: "MOE SPSSC / SSSC",
    dates: "Mid Jan 2027 (TBC)",
    venue: "Convenor Schools",
    registrationNote: "School CCA teachers submit NSG entries via MOE portal (Jan–Feb).",
    status: "upcoming",
    icsStart: "20270118",
    icsEnd: "20270119",
  },
  {
    id: "2027-nsg-primary",
    month: "Mar – Apr 2027",
    title: "2027 National School Games Wushu (Primary)",
    organiser: "MOE SPSSC",
    dates: "Late Mar – Apr 2027 (TBC)",
    venue: "Toa Payoh Sports Hall",
    registrationNote: "Registration via Primary School CCA teacher-in-charge.",
    status: "upcoming",
    icsStart: "20270329",
    icsEnd: "20270417",
  },
  {
    id: "2027-nsg-sec-jc",
    month: "Apr 2027",
    title: "2027 National School Games Wushu (Sec / JC / CI)",
    organiser: "MOE SSSC",
    dates: "Apr 2027 (TBC)",
    venue: "Toa Payoh Sports Hall",
    registrationNote: "Registration via Secondary / JC / CI Wushu CCA teacher-in-charge.",
    status: "upcoming",
    icsStart: "20270412",
    icsEnd: "20270425",
  },
  {
    id: "2027-pesta-sukan",
    month: "Jul 2027",
    title: "2027 Pesta Sukan National Wushu Championships",
    organiser: "SportSG & SWDLDF",
    dates: "Jul 2027 (TBC)",
    venue: "TBC",
    registrationNote: "Open to clubs & individuals via SWDLDF / ActiveSG (typically closes May–Jun).",
    status: "upcoming",
    icsStart: "20270717",
    icsEnd: "20270720",
  },
  {
    id: "2027-snwc",
    month: "Nov 2027",
    title: "2027 Singapore National Wushu Championships",
    organiser: "SWDLDF",
    dates: "Nov 2027 (TBC)",
    venue: "OCBC Arena",
    registrationNote: "Club & independent registration via SWDLDF (typically opens Sep–Oct).",
    status: "upcoming",
    icsStart: "20271113",
    icsEnd: "20271117",
  },
];
