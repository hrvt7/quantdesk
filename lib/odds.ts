// How the trades of each public gold rule ended in the backtest, and how trades stood on the way (Dec 24, Ádám: the analyst should see this before every opening).
// Source: research/2026-12-24/adaptive-sltp (2022-09 → 2026-12, the rule's own stop and target, after costs). Shares in percent, times in hours (median).
type Odds = { n: number; target: number; stop: number; time: number; hTarget: number; hStop: number; timeWin: number };
export const ODDS: Record<string, Odds> = {
  flag: { n: 148, target: 37, stop: 48, time: 15, hTarget: 10.8, hStop: 6.8, timeWin: 64 },
  turtle55: { n: 525, target: 36, stop: 62, time: 2, hTarget: 17.3, hStop: 7.8, timeWin: 89 },
  early_range: { n: 266, target: 19, stop: 39, time: 42, hTarget: 6.8, hStop: 5, timeWin: 71 },
  day_range: { n: 581, target: 10, stop: 27, time: 63, hTarget: 6.3, hStop: 5.5, timeWin: 66 },
  orb: { n: 556, target: 13, stop: 29, time: 58, hTarget: 2.3, hStop: 1.8, timeWin: 64 },
};
/** Trades still open after 2, 4 and 8 hours, by where they stood (in units of the risk): share that still reached the target, the stop, and that closed in profit. */
export const MID = {
  2: [{ at: "at -0.5R or worse", target: 10, stop: 76, profit: 18 }, { at: "between -0.5R and 0", target: 14, stop: 39, profit: 37 }, { at: "between 0 and +0.5R", target: 20, stop: 28, profit: 57 }, { at: "above +0.5R", target: 42, stop: 16, profit: 80 }],
  4: [{ at: "at -0.5R or worse", target: 7, stop: 58, profit: 14 }, { at: "between -0.5R and 0", target: 12, stop: 37, profit: 34 }, { at: "between 0 and +0.5R", target: 17, stop: 26, profit: 61 }, { at: "above +0.5R", target: 38, stop: 12, profit: 84 }],
  8: [{ at: "at -0.5R or worse", target: 6, stop: 62, profit: 10 }, { at: "between -0.5R and 0", target: 13, stop: 34, profit: 28 }, { at: "between 0 and +0.5R", target: 18, stop: 27, profit: 62 }, { at: "above +0.5R", target: 42, stop: 11, profit: 86 }],
} as const;
/** What the analyst reads next to a signal. */
export const oddsView = (strategy: string) => { const o = ODDS[strategy]; return o ? { "backtest trades": o.n, "reached the target %": o.target, "hit the stop %": o.stop, "closed at the time limit %": o.time, "of those time-limit exits, in profit %": o.timeWin, "typical hours to the target": o.hTarget, "typical hours to the stop": o.hStop } : null; };
export const ODDS_NOTE = "HOW ITS TRADES ENDED is the past of this rule with its own stop and target, after costs. We checked such rates on trades the estimate had not seen: where they said 15 / 37 / 59 % for the target, 14 / 36 / 58 % happened. They describe the rule, they do not predict this trade, and a low target rate is not a reason to skip: the rule earned its result with exactly these rates.";
export const oddsEn = (strategy: string) => { const o = ODDS[strategy]; return o ? `In the backtest, trades of this rule reached the target ${o.target}% of the time, hit the stop ${o.stop}% and closed at the time limit ${o.time}%.` : ""; };
export const oddsHu = (strategy: string) => { const o = ODDS[strategy], h = (x: number) => String(x).replace(".", ","); return o ? `Múltbeli arány (${o.n} kötés): cél ${o.target}% · stop ${o.stop}% · időzárás ${o.time}%\nJellemzően ${h(o.hTarget)} óra a célig, ${h(o.hStop)} óra a stopig` : ""; };
