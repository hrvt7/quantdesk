// Keeps out-of-date releases out of what the AI says (Dec 24: a summary from the day before announced "PCE at 14:30 today" in a channel post).
import { MACRO } from "../macro";

const dayOf = (t: number) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Vienna" }).format(new Date(t));
/** A news summary counts only on the day it was written, and only until the next release on the calendar comes out. */
export const freshNews = (ts: string, now = Date.now()) => { const t = Date.parse(ts); return dayOf(t) === dayOf(now) && !MACRO.some((e) => { const a = Date.parse(e.at); return a > t && a <= now; }); };

const NAMES: [RegExp, string[]][] = [[/\bPCE\b/i, ["pce"]], [/\bGDP\b/i, ["pce"]], [/\bCPI\b/i, ["cpi"]], [/\bPPI\b/i, ["ppi"]], [/payroll|\bNFP\b/i, ["nfp"]], [/\bFOMC\b/i, ["fomc"]], [/\bECB\b/i, ["ecb"]], [/\bBoJ\b/i, ["boj"]]];
const SOON = /\b(today|tonight|this (morning|afternoon|evening)|shortly|in (a few|\d+) (minutes|hours)|due at|out at|come out at|scheduled for \d)/i, OUT = /\b(already|yesterday|has been released|is out|are out|came out|was released|were released)\b/i, DATED = /\b(January|February|March|April|May|June|July|August|September|October|November|December|Monday|Tuesday|Wednesday|Thursday|Friday|the \d+(st|nd|rd|th))\b/;
/** Drops sentences that announce a release for today when the calendar has none still ahead today. */
export function checkReleases(text: string, now = Date.now()): string {
  return text.split(/(?<=[.!?])\s+(?=[A-Z])/).filter((s) => {
    if (!SOON.test(s) || OUT.test(s) || (DATED.test(s) && !/\btoday\b/i.test(s))) return true;
    return NAMES.every(([re, keys]) => !re.test(s) || MACRO.some((e) => keys.some((k) => e.key.startsWith(`${k}-`)) && Date.parse(e.at) > now && dayOf(Date.parse(e.at)) === dayOf(now)));
  }).join(" ").trim();
}
