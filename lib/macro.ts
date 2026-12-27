// Macro calendar: central-bank decisions and key US data (official schedules, fetched Dec 20, 2026).
// Times are the announcement in UTC. BoJ has no fixed hour; ~03:00 UTC is typical.
import { closingSoon } from "./hours";
export type MacroEvent = { key: string; name: string; at: string; impact: "magas" | "közepes"; hits: string[] };

const FOMC = ["2027-01-27", "2027-03-17", "2027-04-28", "2027-06-09", "2027-07-28", "2027-09-15", "2027-11-17"]; // Oct 26–27 is strategy-only, no decision
const ECB = ["2027-02-04", "2027-03-18", "2027-04-29", "2027-06-10", "2027-07-22", "2027-09-09", "2027-10-28", "2027-12-16"];
const BOJ = ["2027-01-22", "2027-03-18", "2027-04-28", "2027-06-11", "2027-07-22", "2027-09-22", "2027-10-29", "2027-12-17"];

// US PCE inflation, with GDP on the same morning, 8:30 New York (Dec 23 from the BEA schedule, the 2027 dates from calendars quoting it; missing here until Dec 23)
const PCE = ["2026-12-23", "2027-01-28", "2027-02-25", "2027-03-31", "2027-04-29", "2027-05-27", "2027-06-25"];
// summer time shifts US/EU announcements one hour earlier in UTC (roughly mid-March to early November)
const summer = (d: string) => d >= "2027-03-14" && d < "2027-11-07";
const euSummer = (d: string) => d >= "2027-03-28" && d < "2027-10-31";

export const MACRO: MacroEvent[] = [
  ...FOMC.map((d) => ({ key: `fomc-${d}`, name: "Fed kamatdöntés (FOMC)", at: `${d}T${summer(d) ? "18" : "19"}:00:00Z`, impact: "magas" as const, hits: ["*"] })),
  ...ECB.map((d) => ({ key: `ecb-${d}`, name: "EKB kamatdöntés", at: `${d}T${euSummer(d) ? "12" : "13"}:15:00Z`, impact: "magas" as const, hits: ["GOLD", "BTC", "ETH"] })),
  ...BOJ.map((d) => ({ key: `boj-${d}`, name: "Japán jegybank döntés", at: `${d}T03:00:00Z`, impact: "közepes" as const, hits: ["GOLD", "BTC", "ETH"] })),
  ...PCE.map((d) => ({ key: `pce-${d}`, name: "USA infláció (PCE) és GDP", at: `${d}T${summer(d) ? "12" : "13"}:30:00Z`, impact: "magas" as const, hits: ["*"] })),
  { key: "minutes-2026-12-30", name: "Fed jegyzőkönyv (december)", at: "2026-12-30T19:00:00Z", impact: "közepes", hits: ["*"] } as MacroEvent,   // published three weeks after the meeting, 14:00 New York
  { key: "nfp-2027-01-08", name: "USA munkaerőpiaci jelentés (NFP)", at: "2027-01-08T13:30:00Z", impact: "magas", hits: ["*"] } as MacroEvent,
  { key: "cpi-2027-01-13", name: "USA infláció (CPI)", at: "2027-01-13T13:30:00Z", impact: "magas", hits: ["*"] } as MacroEvent,
  { key: "ppi-2027-01-14", name: "USA termelői árak (PPI)", at: "2027-01-14T13:30:00Z", impact: "közepes", hits: ["*"] } as MacroEvent,
].sort((a, b) => a.at.localeCompare(b.at));

export function upcoming(now = Date.now(), n = 5) {
  return MACRO.filter((e) => Date.parse(e.at) > now - 3600e3).slice(0, n);
}

/** High-impact event touching this instrument within [−2 h, +1 h] of now: no new trades then. */
export function blackout(symbol: string, now = Date.now()): MacroEvent | null {
  return MACRO.find((e) => {
    const t = Date.parse(e.at);
    return e.impact === "magas" && (e.hits.includes("*") || e.hits.includes(symbol)) && now >= t - 2 * 3600e3 && now <= t + 3600e3;
  }) ?? null;
}

export const fmtHu = (iso: string) => new Date(iso).toLocaleString("hu-HU", { timeZone: "Europe/Budapest", month: "short", day: "numeric", weekday: "short", hour: "2-digit", minute: "2-digit" });

/** Trading hours of the system (Dec 21 decision): new positions only 8:00–22:00 Vienna time. The night will not be traded live,
 *  and the night trades of Dec 20–21 (−61R of −62R) distorted the strategy statistics. Open positions are still managed at night. */
export function offHours(symbol?: string, now = new Date()) {
  if (symbol === "BTC") return false;   // Dec 23 (Ádám): Bitcoin may open at any hour, every other market keeps 8:00–22:00
  const h = +new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", hour12: false }).format(now) % 24;
  return h < 8 || h >= 22 || (!!symbol && closingSoon(symbol, now.getTime() / 1000));   // Dec 24 (Ádám): nothing new on a closed market or in the last hour before a holiday close
}
