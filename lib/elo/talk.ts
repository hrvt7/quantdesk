// What the AI trader says on the stream: it always talks about something that is on the screen, or explains a term. Every number comes from the data on the page.
// Nothing here is advice, and Anthropic (whose model writes the AI's part) gets its price and nothing else.
import { nearest, type NextView } from "./near";
import { onShow } from "./plan";
import { eur, fpx, mkt } from "./en";
import { until, type News, type Scene } from "./events";
import type { Read } from "./candle";
import { labelOf, type Rating } from "./rating";
import { ALL_RULES, isTest, openPnl, reason, ruleOf, stat, type ShowData } from "./show";
import type { Pop } from "../../app/elo/Alert";

export type Lines = { hi: number; lo: number; sma: number | null };
export type Seen = { key: string; tf: string; grid: { k: string; tf: string }[] | null; px: number | null; chg: number | null; shut: boolean; regime: Scene["regime"] | null; read: Read | null; levels: { name: string; price: number }[]; lines: Lines | null; rating: Rating | null; news: News[]; now: number; d: ShowData | null; equity: number | null; pop: Pop | null; next?: Record<string, NextView> | null };
/** where: the part of the screen that lights up; rest: minutes before the same line may come again. */
export type Say = { id: string; title: string; text: string; where: "chart" | "account" | "candle" | "gauge" | "calendar" | "closed" | "ai" | "wait"; rest: number };
const TFN: Record<string, string> = { "5m": "5-minute", "15m": "15-minute", "1h": "1-hour", "4h": "4-hour" };
const an = (s: string) => (/^[aeiou]/i.test(s) ? "an " : "a ") + s;

const CANDLE: Record<string, string> = {
  "Bullish candle": "One green candle is not a signal. What matters is where it closes compared with the levels around it.", "Bearish candle": "One red candle is not a signal. What matters is where it closes compared with the levels around it.",
  Doji: "It is a pause. After a strong move it can mean that the move is running out of energy, but it needs the next candle to confirm it.", "Dragonfly doji": "It tells you that there are buyers waiting below. On its own, it is not a reason to buy.", "Gravestone doji": "It tells you that there are sellers waiting above. On its own, it is not a reason to sell.",
  "Bullish engulfing": "Traders read it as a shift from sellers to buyers. In our own tests, trading it blindly had no edge.", "Bearish engulfing": "Traders read it as a shift from buyers to sellers. In our own tests, trading it blindly had no edge.",
  Hammer: "Many traders look for it at support. We tested candle shapes over several years, and alone they were not enough.", "Hanging man": "It is a warning, not a signal. The rise is still intact until price closes lower.", "Inverted hammer": "The attempt failed for now. If the next candle closes higher, it starts to mean something.", "Shooting star": "It often appears at resistance. Alone it is not enough, so I wait for the close of the next candle.",
  "Bullish marubozu": "That is momentum. The danger is chasing it, because the entry is already far from any sensible stop.", "Bearish marubozu": "That is momentum. The danger is chasing it, because the entry is already far from any sensible stop.",
  "Inside bar": "Think of a spring being pressed. The high and the low of the bigger candle are now the two edges to watch, and it can break either way.", "Wide-range bullish candle": "Moves like this often come from news or from stops being triggered. The next candles show whether it holds.", "Wide-range bearish candle": "Moves like this often come from news or from stops being triggered. The next candles show whether it holds.",
  "Spinning top": "Both sides tried and neither won. I do nothing with it until price picks a direction.", "Narrow-range candle": "Quiet periods and loud periods take turns. Low volatility does not say which way the next move goes, only that one tends to follow.",
};
const REGIME: Record<string, string> = { trend_fel: "In an uptrend my breakout rules work with the current, so longs are the side to look at.", trend_le: "In a downtrend the breakout rules look for shorts, and buying dips is fighting the current.", oldalazás: "Breakouts fail more often inside a range, so patience is part of the job here.", átmeneti: "This is the hardest phase to trade, because the old move has ended and the new one has not shown itself." };
const NEWS: [RegExp, string][] = [[/PCE/, "PCE is the inflation number the Federal Reserve watches most. Higher than expected usually lifts the dollar and pressures gold, lower does the opposite."], [/CPI/, "CPI is consumer inflation. A surprise moves rate expectations, and with them the dollar, gold and tech shares."], [/Payroll/, "Payrolls count the new jobs in the US. A strong number can mean higher rates for longer."], [/PPI/, "PPI is inflation at the producer level. It often hints at what consumer prices do next."], [/FOMC|ECB|BoJ/, "Rate decisions move everything at once, and the press conference often moves more than the decision."]];
const TIPS: [string, string][] = [
  ["Stop loss", "A stop loss is the price where the idea is proven wrong. I set it before I enter, and I never move it further away."],
  ["Risk per trade", "I risk one percent of the account on a full-size trade. Ten losses in a row hurt, but they do not end the game."],
  ["What R means", "R is the amount risked on a trade. If I risk one thousand euros and make two thousand, that is plus two R. It lets you compare trades of any size."],
  ["Win rate", "A high win rate says little on its own. You can win forty percent of the time and still make money, if the winners are bigger than the losers."],
  ["Expectancy", "Expectancy is what a rule makes on average per trade, winners and losers together. If it is not positive after costs, no money management will save it."],
  ["Donchian channel", "The Donchian channel is simple: the highest high and the lowest low of the last fifty-five candles. The Turtle traders made it famous in the nineteen eighties."],
  ["Moving average", "The two hundred period average is slow on purpose. Above it buyers have been in charge for a while, below it sellers have."],
  ["Why wait for the close", "I wait for candles to close. Price can poke through a level many times during a candle, and most of those pokes come back."],
  ["Losing trades", "You will see losing trades here. They stay on the screen, because a record without losers is not a record."],
  ["Revenge trading", "After a loss the urge is to win it back at once. That is why there is a daily stop: after three losses in a row I stop for the day."],
  ["Spread and fees", "Every trade starts slightly negative because of the spread and the fees. The faster you trade, the more of your edge goes there."],
  ["Backtests", "A backtest shows how a rule would have done in the past. It is a filter for bad ideas, not a promise about the future."],
  ["Lucky results", "If you test a hundred ideas, a few will look great by pure luck. So I ask for many trades, over several years, before I trust one."],
  ["Support", "Support is an area where buyers showed up before. It is a zone and not a line, so expect price to overshoot it a little."],
  ["Resistance", "Resistance is where sellers showed up before. Once price closes above it, the same area often turns into support."],
  ["Volume", "Volume counts how much was traded. A breakout on low volume is easier to reverse than one with real participation."],
  ["Timeframes", "The four-hour chart shows the direction, the fifteen-minute chart shows the timing. When they disagree, the bigger one usually wins."],
  ["Take profit", "My target is set together with the stop. I aim for more than I risk, so a losing streak can be repaired by fewer winners."],
  ["Leverage", "Leverage does not change whether a rule is good. It only decides how fast you find out."],
  ["Gold's day", "Gold is quiet overnight and wakes up with London. The busiest hours are the afternoon in Europe, when New York opens."],
  ["Overnight range", "The overnight range is the high and low of the quiet hours. When London comes in, one of those edges is often tested first."],
  ["Correlation", "Two trades on related markets are not two independent bets. If the dollar moves, gold and the euro often move together."],
  ["Liquidations", "On the Bitcoin chart you may see bubbles. Each one is a leveraged position that the exchange closed by force: red for longs, green for shorts. Too much leverage is the usual reason."],
  ["Doing nothing", "Most of trading is waiting. A day without a trade is a normal day, not a broken system."],
  ["How I decide", "Fixed rules give the signal. Then I look at the trend, the levels and the news, and I may take it in full, take half, or skip it."],
];
/** Everything that could be said right now, the most important first. */
export function sayings(s: Seen): Say[] {
  const o: Say[] = [], m = mkt(s.key), tf = TFN[s.tf] ?? s.tf, px = s.px, p = (v: number) => fpx(s.key, v), ant = s.key === "ANT", add = (id: string, title: string, text: string, where: Say["where"], rest: number) => o.push({ id, title, text, where, rest });
  if (s.pop) { const q = s.pop, rows = q.rows?.map((r) => `${r[0]} ${r[1]}`).join(", "); add(`pop-${q.id}`, q.head, `${q.test ? "This is an example alert, not a real trade. " : ""}${q.head}: ${q.title}${q.big ? `, ${q.big.replace("+", "plus ").replace("−", "minus ")}` : ""}. ${rows ? `${rows}. ` : ""}${q.text}${/[.!?]$/.test(q.text) || !q.text ? "" : "."}`, "account", 1e6); return o; }
  if (s.grid) { const same = s.grid.every((c) => c.k === s.grid![0].k), names = s.grid.map((c) => mkt(c.k)); add(`grid-${names.join()}-${s.grid[0].tf}`, same ? `${names[0]}, four timeframes` : "Four markets", same ? `Now you see ${names[0]} on four timeframes at once: ${s.grid.map((c) => TFN[c.tf]).join(", ")}. Read it from the slowest to the fastest. The big one gives the direction, the small one gives the timing.` : `Four markets side by side: ${names.slice(0, 3).join(", ")} and ${names[3]}. They often react to the same thing, the dollar and interest rates.`, "chart", 25); }
  else if (px != null) add(`view-${s.key}-${s.tf}`, `${m}, ${s.tf === "1h" ? "1H" : s.tf === "4h" ? "4H" : s.tf}`, `This is ${m} on the ${tf} chart. ${s.shut ? `The market is closed right now, and the last price is ${p(px)}.` : `Price is ${p(px)}${s.chg != null ? `, ${s.chg < 0 ? "down" : "up"} ${Math.abs(s.chg).toFixed(2)} percent today` : ""}.`}`, "chart", 20);
  for (const t of (s.d?.trades ?? []).filter((x) => !x.closed_at)) { const r = ruleOf(t), up = s.key === t.symbol && px != null ? openPnl(t, px, s.d!.fx) : Number(t.upnl ?? 0); add(`trade-${t.id}`, "Open position", `I have an open ${isTest(t) ? "test trade" : "position"}: ${mkt(t.symbol)} ${t.side === "buy" ? "long" : "short"} from ${fpx(t.symbol, t.entry)}. The stop is at ${fpx(t.symbol, t.stop)} and the target is ${fpx(t.symbol, t.target)}. It is ${up < 0 ? "down" : "up"} ${eur(Math.abs(up))} right now.${r ? ` The rule behind it is the ${r.name}. ${r.how}` : ""}`, "account", 12); }
  const soon = s.news.find((n) => n.at > s.now); if (soon && soon.at - s.now < 24 * 3600e3) add(`news-${soon.key}-${soon.at - s.now < 3600e3 ? "h" : "d"}`, soon.name, `On the calendar: ${soon.name}, ${until(soon.at - s.now)}. ${NEWS.find((n) => n[0].test(soon.name))?.[1] ?? "Expect faster moves around the release."}`, "calendar", 40);
  const mine = (k: string | null) => !k || onShow(s.now / 1000).includes(k);   // only what is on the page
  for (const n of (s.d?.notes ?? []).slice(0, 8)) if (n.kind !== "tanulság" && s.now - Date.parse(n.ts) < 3 * 3600e3 && mine(n.symbol)) add(`note-${n.id}`, n.title, n.kind === "döntés" ? `${n.title}. ${n.body}` : n.body, "ai", 1e6);
  // freshly written every fifteen minutes; each line is said once, the newest first
  for (const n of (s.d?.notes ?? []).filter((x) => mine(x.symbol))) (n.talk ?? []).forEach((q, i) => add(`fresh-${n.id}-${i}`, q.title, q.text, "ai", 1e6));
  const nx = s.next?.[s.key], { up: nu, dn: nd } = nearest(nx?.list ?? []); if (!s.grid && nx && px != null) {
    const say = (t: NonNullable<typeof nu>) => `a ${TFN[t.tf]} candle close ${t.side > 0 ? "above" : "below"} ${p(t.price)}, for a ${t.side > 0 ? "long" : "short"} from the ${t.name}`;
    if (nu || nd) add(`wait-${s.key}-${nu?.price}-${nd?.price}`, "What I am waiting for", `On ${m} I am waiting for ${[nu, nd].filter((x) => x != null).map(say).join(", or ")}. Price is at ${p(px)} now. When the signal comes, I look at the news and the bigger trend, and then I take it in full, take half, or skip it.`, "wait", 20);
    else if (nx.note) add(`wait-${s.key}-${nx.note.slice(0, 24)}`, "Why I wait", nx.note, "wait", 45);
  }
  if (!ant && !s.grid) {
    if (s.read && !s.shut) add(`candle-${s.key}-${s.tf}-${s.read.t}`, s.read.name, `The last ${tf} candle on ${m} is ${an(s.read.name.toLowerCase())}. ${s.read.text} ${CANDLE[s.read.name] ?? ""}`, "candle", 1e6);
    if (s.regime) add(`regime-${s.key}-${s.tf}-${s.regime}`, "Market state", `${m} on the ${tf} chart is ${s.regime === "átmeneti" ? "in transition" : s.regime === "oldalazás" ? "in a range" : s.regime === "trend_fel" ? "in an uptrend" : "in a downtrend"}. ${REGIME[s.regime]}`, "chart", 30);
    if (px != null && s.levels.length) { const up = s.levels.filter((l) => l.price > px).sort((a, b) => a.price - b.price)[0], dn = s.levels.filter((l) => l.price < px).sort((a, b) => b.price - a.price)[0]; if (up || dn) add(`levels-${s.key}-${up?.name}-${dn?.name}`, "Key levels", `Look at the dashed lines.${up ? ` Above us is the ${up.name.toLowerCase()} at ${p(up.price)}.` : ""}${dn ? ` Below us is the ${dn.name.toLowerCase()} at ${p(dn.price)}.` : ""} Orders tend to collect at prices everyone can see, so the reaction there matters more than the middle.`, "chart", 25); }
    if (px != null && s.lines) add(`lines-${s.key}-${s.tf}`, "Lines on the chart", `The blue lines are the edges of the last fifty-five candles: ${p(s.lines.hi)} on top and ${p(s.lines.lo)} at the bottom.${s.lines.sma != null ? ` Price is ${px > s.lines.sma ? "above" : "below"} its two hundred period average, which is ${p(s.lines.sma)}.` : ""} ${px > s.lines.hi || px < s.lines.lo ? "Price is outside the channel now, so this is a breakout if the candle closes there." : "While price stays between them, there is no breakout."}`, "chart", 30);
    if (s.rating) add(`gauge-${s.key}-${s.tf}-${s.rating.label}`, "Technical gauge", `The gauge for ${m} reads ${labelOf(s.rating.all.score).toLowerCase()}: ${s.rating.all.up} readings point up and ${s.rating.all.down} point down. It sums up averages and oscillators. It describes what has happened, and I do not trade from it.`, "gauge", 45);
  }
  if (s.d && s.equity != null) { const c = stat(s.d.trades), g = (s.equity / 100000 - 1) * 100; add(`account-${c.n}-${Math.round(s.now / 36e5)}`, "The account", `The virtual account stands at ${eur(s.equity)}, ${g < 0 ? "down" : "up"} ${Math.abs(g).toFixed(2)} percent since the start. ${c.n ? `${c.wins} closed trades won and ${c.n - c.wins} lost.` : "No trade has been closed yet."} It is virtual money on live prices, so you can watch the rules without the risk.`, "account", 55);
    const l = s.d.trades.filter((x) => x.closed_at).sort((a, b) => b.closed_at!.localeCompare(a.closed_at!))[0]; if (l) add(`last-${l.id}`, "Last closed trade", `The last closed trade was ${mkt(l.symbol)} ${l.side === "buy" ? "long" : "short"}, ${Number(l.pnl) < 0 ? "a loss of" : "a gain of"} ${eur(Math.abs(Number(l.pnl)))}. ${reason(l)}`, "closed", 90); }
  // general talk, in an order that changes from hour to hour
  const h = Math.floor(s.now / 36e5), gen: Say[] = [...TIPS.filter((x) => x[0] !== "Liquidations" || s.key === "BTC").map(([a, b]) => ({ id: `tip-${a}`, title: a, text: b, where: "ai" as const, rest: 100 })), ...ALL_RULES.map((r) => ({ id: `rule-${r.key}`, title: r.name, text: r.test ? `I am also testing the ${r.name} on the ${TFN[r.tf]} chart of ${mkt(r.symbol)}. ${r.how} It is not proven: over ${r.bt[0]} trades in our backtest it averaged ${r.bt[1].toFixed(2)} R after costs. So it only gets a quarter of the usual size.` : `One of my rules is the ${r.name} on ${mkt(r.symbol)}. ${r.how} In our test it made ${r.bt[0]} trades and averaged ${r.bt[1].toFixed(2)} R after costs. That is a small edge, and it is no guarantee.`, where: "ai" as const, rest: 100 }))];
  gen.sort((a, b) => hash(a.id + h) - hash(b.id + h)); return [...o, ...gen];
}
const hash = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return ((h ^ (h >>> 13)) * 2654435761) >>> 0; };
/** The next line that has rested long enough. `said` holds when each was last said (ms). View first, then general talk mixed in: after two lines about the chart comes one that explains something. */
export function pick(all: Say[], said: Map<string, number>, now: number, run: number): Say | null {
  const ok = all.filter((x) => now - (said.get(x.id) ?? -1e15) > x.rest * 60e3), gen = /^(tip|rule|fresh)-/, tip = ok.find((x) => gen.test(x.id)), own = ok.find((x) => !gen.test(x.id)); return (run >= 2 && !ok[0]?.id.startsWith("pop") && tip) || own || tip || null;
}
/** Written text turned into words the voice reads well. */
export function spoken(t: string) {
  return t.replace(/€(\d+(?:,\d{3})*)/g, "$1 euros").replace(/\$(\d[\d,]*(?:\.\d+)?)/g, "$1 dollars").replace(/(\d),(?=\d{3})/g, "$1").replace(/−/g, "minus ").replace(/(\d+)\.(\d)0\b/g, "$1.$2").replace(/(\d+)\.0\b/g, "$1").replace(/%/g, " percent").replace(/\b(\d+)m\b/g, "$1 minutes").replace(/\b(\d+)h\b/gi, "$1 hours").replace(/\b(\d+)d\b/g, "$1 days").replace(/\bEUR\/USD\b/g, "euro dollar").replace(/\bUSD\b/g, "dollar").replace(/\bUS\b/g, "U.S.").replace(/\bNY\b/g, "New York").replace(/\bFOMC\b/g, "F.O.M.C.").replace(/\bSMA\b/g, "moving average").replace(/&/g, "and").replace(/\s+/g, " ").trim();
}
