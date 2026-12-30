"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { SCALPS } from "@/lib/scalp";
import { CONF } from "@/lib/confluence";
import { EARLY } from "@/lib/earlyrange";
import { fetchAll } from "@/lib/all";
import { fit } from "@/lib/btref";
import { NAMES, fpx, liveOf, mkt, n2, rTxt, when } from "@/lib/names";
import { tradeLimit } from "@/lib/hours";
import { MINED_NAMES } from "@/lib/mined";
import { costSplit } from "@/lib/costs";

type ST = { id: string; strategy: string; symbol: string; timeframe: string; side: string; qty: number; entry: number; stop: number; target: number;
  opened_at: string; entry_bar?: number; max_bars?: number; closed_at: string | null; exit: number | null; gross: number | null; fee: number | null; pnl: number | null; r: number | null; status: string; exit_reason: string | null };

const usd = (x: number) => `${x >= 0 ? "+" : "−"}${n2(Math.abs(x), 0)} $`;
// strategies that no longer open trades in the lab (Dec 21)
const RETIRED = new Set(["vwap_revert", "asian_sweep"]);

const CAND = new Set(["day_range", "orb", "flag", "double_top", "orb_ny"]);   // passed the full backtest (Dec 22), traded on the demo accounts
/** Our own gold rules, then the lab-only ones that were missing from the list. */
const OWN_LIST: { key: string; name: string; idea: string }[] = [
  { key: "stairs", name: "HRVT Lépcső", idea: "saját szabály, arany, 1 órás: 24 órás sima mozgás után rövid pihenő, belépés, amikor a gyertya az előzőn túl zár az eredeti irányba; stop 2 ATR, fele 3R, fele 5R (teszt 2015–2026: +0,15R, 526 kötés, nem bizonyított)" },
  { key: "second_chance", name: "HRVT Második esély", idea: "saját szabály, arany, 1 órás: 55 órás kitörés után az ár visszatér a szintre, belépés, amikor újra elindul; stop 2 ATR, fele 3R, fele 5R (teszt 2015–2026: +0,14R, 593 kötés, nem bizonyított)" },
  { key: "turtle55_trend", name: "Teknős 55, csak trenddel", idea: "arany, 1 órás: ugyanaz, mint a Teknős 55, de csak a 100 napos nagy trend irányába köt; tizedkockázat (teszt 2022–2026: trenddel +0,18R, ellene −0,09R, nem bizonyított)" },
  { key: "trend_pause", name: "Arany trend, kivárással", idea: "Ádám ötlete, arany, 4 órás: 100 napos eső trendben csak elad, emelkedőben csak vesz; nagyobb visszapattanásnál (2 napi ATR) kiszáll, és csak új kétnapos mélypontnál vagy csúcsnál lép vissza; tizedkockázat (teszt 2015–2026: +0,37R, 142 kötés, nem bizonyított)" },
  { key: "push16", name: "Órás lendület", idea: "saját minta 15 év arany adataiból, 1 órás: ha az utolsó 16 óra mozgása nagyobb, mint 4,8 ATR, abba az irányba lép be, 8 és 20 óra között; stop 2 ATR, cél 2R, legfeljebb 48 óra; tizedkockázat (teszt FTMO-díjjal, csúszás nélkül: 2009–2020 +0,09R, 2021–2025 +0,07R, 2026 +0,06R; kb. 525 ezer változatból utólag kiválasztva, nem bizonyított)" },
  { key: "break_three", name: "Órás sávkitörés, három zárással", idea: "arany, 1 órás: ha az ár áttöri az utolsó 120 óra kész csúcsát vagy mélypontját, és három egymás utáni órás gyertya is rajta túl zár, miközben az 1 és a 4 órás gyors átlag (20) is a lassú (50) megfelelő oldalán áll, a harmadik záráskor belép, 8 és 22 óra között; stop a szint mögött 1 ATR, cél 2R, legfeljebb 48 óra; tizedkockázat (teszt 2009–2026: +0,09R, 401 kötés, az első fele mínuszos, nem bizonyított)" },
  { key: "two_shift", name: "Két váltás, két 50 %", idea: "egy Instagram-posztból, arany: a 4 órás gyertya az eddigi trend ellen zár az utolsó forduló túloldalán, az ár visszajön a mozgás feléig, ott a 15 perces is visszavált, majd annak a felénél egy erős gyertya zárásakor belép, 8 és 22 óra között; stop a visszahúzás vége, cél 2R, legfeljebb 10 nap; tizedkockázat, Telegram-üzenettel (teszt 2009–2026: +0,09R, 340 kötés, nem bizonyított)" },
  { key: "two_shift_half", name: "Két váltás, egyszerű 50 %", idea: "ugyanaz a 4 órás váltás, de már akkor belép, amikor az ár a nagy mozgás feléhez ér (a 15 perces gyertya zárásakor); stop a mozgás kezdete, cél 2R, legfeljebb 10 nap; tizedkockázat (teszt 2009–2026: +0,06R, 715 kötés, nem bizonyított)" },
  { key: "donchian_early", name: "20 gyertyás kitörés, előbb", idea: "arany, 4 órás: nem várja meg a zárást, 0,1 ATR-rel a 20 gyertyás szint előtt lép be; jelölt, nem bizonyított" },
  { key: "turtle55_early", name: "Teknős 55, előbb", idea: "arany, 1 órás: nem várja meg a zárást, 0,25 ATR-rel az 55 gyertyás szint előtt lép be; jelölt, nem bizonyított" },
  { key: "ema_chase", name: "Elszaladt ár (20/50)", idea: "arany, 15 perces és 1 órás: a 20-as és az 50-es átlag friss kereszteződése után az első gyertya, amelyik 4 ATR-nél messzebb zár a 20-astól, abba az irányba köt, 8 és 22 óra között; stop 4 ATR, cél a háromszorosa, legfeljebb 3 nap; tizedkockázat (teszt 2009–2026: 15 perces +0,16R, 540 kötés; órás +0,23R, 215 kötés; jelölt, nem bizonyított)" },
  { key: "big_candle", name: "Nagy gyertya, négyórás", idea: "tíz érme (bitcoin, Ethereum, BNB, XRP, Litecoin, Cardano, Solana, Chainlink, Dogecoin, Avalanche), 4 órás: ha a gyertya teste nagyobb, mint 1,6 ATR, a gyertya irányába köt a zárásakor; stop 2 ATR, cél a kétszerese, legfeljebb 200 gyertya; tizedkockázat (teszt 2018–2026: +0,18R, 3167 kötés, mind a tíz érme és mind a kilenc év pluszos; halványul, 2023 óta +0,09R, 2026-ban nulla; más mérés közben találtuk, nem bizonyított)" },
  { key: "noise_band", name: "Nasdaq zajsáv", idea: "Nasdaq (QQQ), New York-i idő szerint 10:00 és 15:30 között félóránként: ha az ár a nyitáshoz képest kilép a szokásos napi mozgásából (az előző 14 nap átlaga ugyanabban a percben), és a nap átlagára is mellette szól, arra köt; stop a napi ATR negyede, kiszáll, ha visszajött a sávba, legkésőbb záráskor; mikro határidős díjjal számolva; tizedkockázat (teszt 0,01 %-os díjjal 2016–2025: +0,12R, 2091 kötés; friss, addig nem látott adaton 2025 júniusa óta +0,06R, 339 kötés; nem bizonyított)" },
  { key: "dovy_list", name: "Dovy listája, Nasdaq", idea: "126 videójából kiolvasott négy pont, a számok a mieink; Nasdaq (QQQ), 5 perces, New York 9:30–12:00: az előző heti gyertya iránya, oldalazó sáv, kiszúrás és visszazárás, belépő a rés visszatesztjénél; stop a kiszúrás mögött, cél 4R, zárás 16:00-kor; tizedkockázat (teszt 2016–2025: +0,41R, 117 kötés; friss, addig nem látott adaton 2025 júniusa óta −0,30R, 23 kötés; nem bizonyított)" },
  { key: "floor_break", name: "Reggeli padlótörés", idea: "arany, 1 perces, 8 és 11 óra között: letörik egy legalább háromszor megfogott padló (vagy áttörik egy tető), és az órás irány, a csúcsok sora és az 1 perces átlagok is arra mutatnak; stop a gyertya túloldalán, cél 4R, legfeljebb 4 óra; tizedkockázat (teszt 2009–2026, 185 kötés: díj előtt +0,48R, díj után +0,25R; nem bizonyított)" },
  { key: "floor_break60", name: "Reggeli padlótörés, friss padlóval", idea: "ugyanaz, de a padlót az utolsó egy óra fordulópontjaiból keresi (teszt 2009–2026, 279 kötés: díj előtt +0,26R, díj után 0; összehasonlításnak fut)" },
  { key: "toll_break", name: "Vám utáni kitörés", idea: "arany, 1 perces, bécsi idő szerint 15 és 17 óra között, napi egy kötés: nagy mozgás, visszahúzódás, az ár egy kanóccal beszúr egy kis szint mögé (ez a vám), aztán túlmegy a kanóc végén; stop 1,2 ATR, fele 2,5R, utána a stop a belépőn, a többi 4R; tizedkockázat (teszt 15 évnyi új adaton, 2002 kötés: Raw Spread áron, csúszás nélkül kb. 0 és +0,11R között, FTMO áron nulla; nem bizonyított)" },
  { key: "ma_cross_4h_calm", name: "Átlagkereszt, négyórás, nyugodt piacon", idea: "ugyanaz, mint a négyórás átlagkereszt, de kimarad, ha a piac ideges (a napi ATR az elmúlt év felső harmadában van); a szűretlen mellett fut, hogy összevethessük (teszt hét érmén: átengedett +1,13R, 782 kötés; kihagyott −0,01R, 204 kötés; nem bizonyított)" },
  { key: "ma_cross_4h", name: "Átlagkereszt, négyórás", idea: "bitcoin és hat érme, 4 órás: a 20-as átlag keresztezi a 200-ast, minden kereszt; stop 3 ATR, cél nincs, kilépés a következő keresztnél; tizedkockázat (teszt 2018–2026: bitcoin +1,77R, 158 kötés; hat érme +0,83R, 892 kötés, 2022 közepe óta +0,46R; kevés nagy nyerőből jön, nem bizonyított)" },
  { key: "ma_cross_calm", name: "Átlagkereszt, nyugodt piacon", idea: "ugyanaz, mint a 15 perces átlagkereszt a lassú vonallal, de kimarad, ha a piac ideges (a napi ATR az elmúlt év felső harmadában van); a szűretlen mellett fut; tizedkockázat (teszt 2018–2026, bitcoin: átengedett kb. +0,32R, 597 kötés; kihagyott −0,10R, 271 kötés; nem bizonyított)" },
  { key: "ma_cross_wait", name: "Átlagkereszt, kivárással", idea: "Ádám ötlete, bitcoin és hat érme, 15 perces: ugyanaz, mint az átlagkereszt a lassú vonallal, de ha a lassú a keresztnél még nem megy arra, három gyertyán belül még beléphet, ha az ár nem ment el 1 ATR-nél messzebb; a mostani mellett fut; tizedkockázat (teszt 2018–2026: bitcoin +0,30R a +0,22R helyett, 1050 kötés; hat érme +0,10R a +0,11R helyett; nem bizonyított)" },
  { key: "ma_cross", name: "Átlagkereszt, lassú vonallal", idea: "bitcoin és hat érme, 15 perces: a 20-as átlag keresztezi a 200-ast, és a lassú is abba az irányba megy; stop 3 ATR, cél nincs, kilépés a következő keresztnél; tizedkockázat (teszt 2018–2026: bitcoin +0,29R, 945 kötés; hat érme +0,12R, 5563 kötés; pár nagy nyerőből jön, nem bizonyított)" },
  { key: "btc_break20_low", name: "Bitcoin kitörés az átlag alatt", idea: "bitcoin, 4 órás, csak vétel: 20 napos csúcs áttörése záróval, amikor az ár még a 200 napos átlag alatt van; stop 3 ATR, cél nincs, kilépés a 10 napos mélypont alatt; tizedkockázat (teszt 2018–2026: +1,87R, 31 kötés, három nagy kötésből; nem bizonyított)" },
  { key: "btc_break20", name: "Bitcoin 20 napos kitörés", idea: "bitcoin, 4 órás: 20 napos csúcs vagy mélypont áttörése záróval, csak a 200 napos átlag irányába; stop 3 ATR, cél nincs, kilépés a 10 napos ellenkező szélső átlépésekor; tizedkockázat (teszt 2017–2026: +1,22R, 69 kötés, jelölt, nem bizonyított)" },
  { key: "supertrend", name: "Supertrend, csak vétel", idea: "arany, 1 órás: vétel, amikor a Supertrend felfelé fordul és az ár a 200 napos átlag fölött van; kilépés, amikor egy órás záró lefelé fordítja, cél nincs; tizedkockázat (teszt 2022–2026: +0,25R, 216 kötés, főleg az arany emelkedése, nem bizonyított)" },
  { key: "nr7", name: "NR7: szűk nap utáni kitörés", idea: "arany: ha a tegnapi nap volt a legszűkebb a hét utóbbi napból, belépés a tegnapi csúcs vagy mélypont első érintésekor 8 és 22 óra között; stop a sáv túloldalán, 2R, legkésőbb nap végén zár; tizedkockázat (teszt 2022–2026: +0,12R, 101 kötés, nem bizonyított)" },
  ...["front_run", "turtle55_35", "flag_35", "day_range_35", "orb_35", "early_range_35", ...Object.keys(MINED_NAMES)].map((key) => ({ key, name: NAMES[key] ?? key, idea: "csak arany, csak labor, nem bizonyított" })),
];
/** Micro-trading lab: 6 scalping strategies on BTC/ETH 1m and 5m, a separate virtual 100k account, fees booked per trade. */
const SECS: Record<string, number> = { "1m": 60, "5m": 300, "15m": 900, "1h": 3600, "4h": 14400, "1d": 86400 };
const until = (r: { symbol: string; strategy: string; opened_at: string; entry_bar?: number; max_bars?: number; timeframe: string }) => r.entry_bar && r.max_bars ? new Date(tradeLimit({ ...r, entry_bar: Number(r.entry_bar), max_bars: Number(r.max_bars) }, SECS[r.timeframe] ?? 60) * 1000).toLocaleString("hu-HU", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "";

export default function ScalpLab({ px = {} }: { px?: Record<string, number> }) {
  const [every, setRows] = useState<ST[]>([]), [all, setAll] = useState(true);
  // lab: one trade at a time per rule, market and timeframe, as in the backtest; labx: the signals that came while that trade was open
  const rows = useMemo(() => every.filter((r) => (r as unknown as { account: string }).account !== "labx"), [every]);
  const [acc, setAcc] = useState<{ balance: number; start_balance: number } | null>(null);
  const [tf, setTf] = useState<string>("all");
  const load = useCallback(async () => {
    const [t, a] = await Promise.all([
      fetchAll<ST>((f, to) => supabase.from("scalp_trades").select("*").in("account", ["lab", "labx"]).order("opened_at", { ascending: false }).order("id").range(f, to)),
      supabase.from("paper_account").select("balance,start_balance").eq("id", "scalp").maybeSingle(),
    ]);
    setRows(t);
    if (a.data) setAcc(a.data as { balance: number; start_balance: number });
  }, []);
  useEffect(() => {
    load();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const ch = supabase.channel("scalp").on("postgres_changes", { event: "*", schema: "public", table: "scalp_trades" }, () => {
      if (timer) clearTimeout(timer); timer = setTimeout(load, 800);        // a run writes many rows at once
    }).subscribe();
    return () => { supabase.removeChannel(ch); if (timer) clearTimeout(timer); };
  }, [load]);

  const shown = rows.filter((r) => tf === "all" || r.timeframe === tf);
  const closed = shown.filter((r) => r.status === "lezárt");
  const pool = useMemo(() => (all ? every.filter((r) => tf === "all" || r.timeframe === tf) : shown), [all, every, shown, tf]), sClosed = pool.filter((r) => r.status === "lezárt"), sOpen = pool.filter((r) => r.status === "nyitott"), extra = every.length - rows.length;
  const stats = useMemo(() => [...OWN_LIST, ...SCALPS, CONF, EARLY, { key: "funding", name: "Finanszírozási ráta", idea: "nagyon alacsony/magas futures-finanszírozásnál ellenirányban, 3×ATR stop, 2× cél, max. 72 óra" }, { key: "toptrader", name: "Nagy traderek túl longban", idea: "ha a legnagyobb számlák long/short aránya a 30 napos csúcs 10%-ában van: short, 3×ATR stop, 2× cél" }, { key: "oi_follow", name: "OI-emelkedés eséskor", idea: "a nyitott pozíciók 24 óra alatt a 30 napos felső 10%-ba nőnek, miközben az ár >1%-ot esett: short vele (teszt: ETH +0,28R, záró 3 hó +0,70R)" }, { key: "oi_capit", name: "OI-kapituláció", idea: "a nyitott pozíciók zuhannak (alsó 10%) és az ár >1%-ot esett: long (teszt: BTC +0,13R)" }, { key: "crowd_long", name: "Tömeg túl longban", idea: "a számlák long/short aránya a 30 napos felső 10%-ban: short (teszt: BTC +0,08R, ETH +0,13R; záró 3 hó +0,5R)" }, { key: "orb_ny", name: "NY nyitási sáv (QQQ)", idea: "a 9:30–9:45-ös New York-i sáv első 15 perces zárásos kitörése 12:00 előtt, csak a napi trend irányába (előző záró vs. 20 napos átlag), stop a sáv túloldalán, 2R, zárás 16:00-kor (teszt 2022–2026: +0,115R, 601 kötés, PF 1,28)" }, { key: "orb_ny5", name: "NY nyitási sáv, 5p belépés (QQQ)", idea: "ugyanaz a 9:30–9:45-ös sáv és trendszűrő, de az első 5 perces zárásos kitörésre lép be (teszt 2025–2026: +0,09R vs. a 15 perces +0,03R, 222 kötés, még nem bizonyított)" }, { key: "liq_cascade", name: "Likvidációs hullám", idea: "rendkívüli kényszerzárás-hullám (a 7 napos 95%-os szint fölött, legalább a medián 3-szorosa) után ellenirányban: a longok kiütése után long, stop a gyertya végén túl, 2R" }].map((s) => {
    const c = sClosed.filter((r) => r.strategy === s.key);
    const sum = (f: (r: ST) => number) => c.reduce((a, r) => a + f(r), 0);
    return { ...s, n: c.length, win: c.length ? c.filter((r) => Number(r.pnl) > 0).length / c.length : 0, net: sum((r) => Number(r.pnl)), gross: sum((r) => Number(r.gross)), fee: sum((r) => Number(r.fee)),
      avgR: c.length ? sum((r) => Number(r.r)) / c.length : 0, fit: fit(closed.filter((r) => r.strategy === s.key)), wins: c.filter((r) => Number(r.pnl) > 0).length, open: sOpen.filter((r) => r.strategy === s.key).length };
  }).sort((a, b) => b.net - a.net), [sClosed, sOpen, closed]);
  const tot = { n: closed.length, net: closed.reduce((a, r) => a + Number(r.pnl), 0), gross: closed.reduce((a, r) => a + Number(r.gross), 0), fee: closed.reduce((a, r) => a + Number(r.fee), 0) };
  // equity incl. open trades (server marks), the same figure the overview card shows
  const unrealAll = rows.filter((r) => r.status === "nyitott").reduce((a, r) => a + Number((r as unknown as { upnl?: number }).upnl ?? 0), 0);
  const bal = (acc ? Number(acc.balance) : 100000) + unrealAll, ret = acc ? (bal / Number(acc.start_balance) - 1) * 100 : 0;

  const live = stats.filter((s) => s.n), idle = stats.filter((s) => !s.n), mx = Math.max(...live.map((s) => Math.abs(s.net)), 1);
  const wins = closed.filter((r) => Number(r.pnl) > 0).length;

  const cf = costSplit(shown), eur = (x: number) => `${x >= 0 ? "+" : "−"}${n2(Math.abs(x), 0)} €`;
  return (
    <>
      <section className="panel lab-sum" aria-label="Labor összesen">
        <div className="pf-eq"><span>Labor-számla, 100 000 $-ról indult</span><b>{n2(bal, 0)} $</b><em className={ret >= 0 ? "up" : "dn"}>{ret >= 0 ? "+" : "−"}{n2(Math.abs(ret))}%, {rows.filter((r) => r.status === "nyitott").length} nyitott kötéssel</em></div>
        <dl>
          <div><dt>Lezárt kötés</dt><dd>{tot.n}</dd><small>{tot.n ? Math.round((wins / tot.n) * 100) : 0}% nyerő</small></div>
          <div><dt>Díj előtt</dt><dd className={tot.gross >= 0 ? "up" : "dn"}>{usd(tot.gross)}</dd><small>csak az árból</small></div>
          <div><dt>Díj</dt><dd>−{n2(tot.fee, 0)} $</dd><small>IC Markets átlagos költségei</small></div>
          <div><dt>Díj után</dt><dd className={tot.net >= 0 ? "up" : "dn"}>{usd(tot.net)}</dd><small>lezárt kötések</small></div>
        </dl>
      </section>

      <section className="panel lab-sum" aria-label="Díjszűrő">
        <div className="pf-eq"><span>Díjszűrővel, december 24. 10:30 óta</span><b className={cf.keep.eur >= 0 ? "up" : "dn"}>{eur(cf.keep.eur)}</b><em>1000 € kockázattal kötésenként, {cf.keep.n} lezárt és {cf.keep.open} nyitott kötés</em></div>
        <dl>
          <div><dt>Szűrő nélkül</dt><dd className={cf.keep.eur + cf.skip.eur >= 0 ? "up" : "dn"}>{eur(cf.keep.eur + cf.skip.eur)}</dd><small>{cf.keep.n + cf.skip.n} lezárt kötés</small></div>
          <div><dt>Kihagyta volna</dt><dd className={cf.skip.eur >= 0 ? "up" : "dn"}>{eur(cf.skip.eur)}</dd><small>{cf.skip.n} lezárt, {cf.skip.open} nyitott</small></div>
          <div><dt>Megtartott átlag</dt><dd className={cf.keep.avg >= 0 ? "up" : "dn"}>{cf.keep.n ? eur(cf.keep.avg) : "nincs még"}</dd><small>kötésenként</small></div>
          <div><dt>Kihagyott átlag</dt><dd className={cf.skip.avg >= 0 ? "up" : "dn"}>{cf.skip.n ? eur(cf.skip.avg) : "nincs még"}</dd><small>kötésenként</small></div>
        </dl>
        <p className="sl-n">Kihagyja azt a kötést, ahol a várható díj a kockázat 20%-ánál több. A labor közben mindent tovább köt. Ítélet 300 új lezárt kötésnél.</p>
      </section>

      <section className="panel" aria-label="Stratégiák">
        <div className="ph"><h2>Stratégiák</h2>
          <div className="seg sm" role="group" aria-label="Idősík">
            {([["all", "Mind"], ["15m", "15 perc"], ["1h", "1 óra"], ["4h", "4 óra"], ["1d", "Napi"]] as const).map(([k, l]) => <button key={k} className={tf === k ? "on" : ""} aria-pressed={tf === k} onClick={() => setTf(k)}>{l}</button>)}
          </div>
        </div>
        <div className="seg sm" role="group" aria-label="Melyik kötések számítanak">
          <button className={all ? "on" : ""} aria-pressed={all} onClick={() => setAll(true)}>Minden jel</button><button className={all ? "" : "on"} aria-pressed={!all} onClick={() => setAll(false)}>Egyszerre egy</button>
        </div>
        <p className="sl-n"><b>Minden jel</b>: az új jel akkor is kötést nyit, ha a szabály előző kötése még tart. December 26. óta mér, eddig {extra} ilyen kötés van. <b>Egyszerre egy</b>: ahogy a visszateszt és a számlák kötnek; a labor-számla és a díjszűrő ezt mutatja.</p>
        <p className="sl-n"><b>Visszateszt</b>: mit hozott ugyanez a szabály ugyanezeken a piacokon 2022–2026 adatain, a bróker díjaival (131 ezer kötés). A 663 stratégia–piac–idősík párosból 4 ment át a szűrőn, ennyi véletlenül is kijön. Ahol az élő eredmény jobb a visszatesztnél, ott egyelőre a szerencse a valószínűbb magyarázat.</p>
        <p className="sl-n"><em>jelölt</em>: a visszateszten átment, de csak egy piacon: napi sáv, nyitási sáv (arany, 15p), zászló (arany, 1ó), dupla csúcs (BTC, 15p), QQQ nyitási sáv (15p). Az agresszív 500 €-s számla csak ezeket köti, az Alpaca a QQQ-t, és próbára öt nem bizonyított 1 órás részvényszabályt.</p>
        <div className="sl" role="list">
          <div className="sl-h" aria-hidden="true"><span>Stratégia</span><span>Kötés</span><span>Nyerő</span><span>Élő átlag</span><span>Visszateszt</span><span>Díj után</span></div>
          {live.map((s) => (
            <details key={s.key} role="listitem">
              <summary>
                <span className="nm"><b>{s.name}</b>{tf === "all" && (CAND.has(s.key) ? <em className="go">jelölt</em> : RETIRED.has(s.key) ? <em>kivezetve</em> : null)}<small className="sm-only">{s.n} kötés, {(s.win * 100).toFixed(0)}% nyerő{s.fit ? `, visszateszt ${rTxt(s.fit.exp)}` : ""}</small><small className="lg-only">{s.open ? `${s.open} nyitott` : ""}</small></span>
                <span className="c">{s.n}</span><span className="c">{(s.win * 100).toFixed(0)}%</span>
                <span className={`a ${s.avgR >= 0 ? "up" : "dn"}`}>{rTxt(s.avgR)}</span>
                <span className={`c btv ${s.fit ? (s.fit.exp > 0.02 ? "up" : s.fit.exp < -0.02 ? "dn" : "") : ""}`}>{s.fit ? rTxt(s.fit.exp) : "—"}</span>
                <span className={`net ${s.net >= 0 ? "up" : "dn"}`}><i aria-hidden="true"><s style={s.net >= 0 ? { left: "50%", width: `${(s.net / mx) * 50}%` } : { right: "50%", width: `${(-s.net / mx) * 50}%` }} /></i><b>{usd(s.net)}</b></span>
              </summary>
              <p>{s.idea[0].toUpperCase() + s.idea.slice(1)}. Díj előtt {usd(s.gross)}, díj {n2(s.fee, 0)} $.</p>
              {s.fit ? <p className={`fitp ${s.fit.verdict === "gyengébb a vártnál" ? "bad" : ""}`}><b>Visszateszt és élő:</b> a visszateszt ugyanezeken a piacokon {rTxt(s.fit.exp)} kötésenként ({n2(s.fit.refN, 0)} kötés alapján), élőben {rTxt(s.fit.live)} {s.fit.n} kötésen. {s.fit.verdict === "kevés adat" ? `Ítélethez legalább 30 élő kötés kell, még ${30 - s.fit.n} hiányzik.` : s.fit.verdict === "a várt sávban" ? "Az élő eredmény belefér abba, amit a visszateszt alapján várni lehet." : s.fit.verdict === "jobb a vártnál" ? "Az élő eredmény jobb, mint amit a visszateszt alapján várni lehet; ez lehet szerencsés időszak is." : "Az élő eredmény rosszabb, mint amit a visszateszt alapján várni lehet."}{s.fit.exp <= 0 ? " A visszateszt szerint ez a szabály díjak után nem nyereséges ezeken a piacokon." : ""}</p> : <p className="fitp">Ehhez a szabályhoz nincs visszateszt ezeken a piacokon.</p>}
            </details>
          ))}
          {!live.length && <p className="empty">Ezen az idősíkon még nem zárult kötés.</p>}
        </div>
        {idle.length > 0 && <details className="idle"><summary>Még nem zárt kötést: {idle.length} stratégia</summary>
          <ul>{idle.map((s) => <li key={s.key}><b>{s.name}</b>{s.open ? <em>{s.open} nyitott</em> : null}<p>{s.idea[0].toUpperCase() + s.idea.slice(1)}.</p></li>)}</ul></details>}
      </section>

      <section className="panel" aria-label="Legutóbbi lezárt kötések">
        <div className="ph"><h2>Legutóbbi lezárt kötések</h2></div>
        {!closed.length && <p className="empty">Ezen az idősíkon még nem zárult kötés.</p>}
        <ul className="tr-list flat">{[...closed].sort((a, b) => Date.parse(b.closed_at ?? "") - Date.parse(a.closed_at ?? "")).slice(0, 14).map((r) => { const o = r.status === "nyitott", l = o ? liveOf(r, px) : { px: r.exit, pnl: Number(r.pnl), r: Number(r.r) }; return (
          <li key={r.id}><div>
            <span className="nm"><em className={`side ${r.side === "buy" ? "b" : "s"}`}>{r.side === "buy" ? "Long" : "Short"}</em><b>{mkt(r.symbol)}</b> {r.timeframe}<small>{NAMES[r.strategy] ?? r.strategy}{o ? ", nyitott" : r.exit_reason ? `, ${r.exit_reason}` : ""}</small></span>
            <span className="px">{fpx(r.symbol, Number(r.entry))} → {l.px != null ? fpx(r.symbol, Number(l.px)) : "—"}<small>{o ? `legkésőbb ${until(r)}` : r.closed_at ? when(r.closed_at) : ""}</small></span>
            <span className={`res ${l.r >= 0 ? "up" : "dn"}`}><b>{rTxt(l.r)}</b><small>{usd(l.pnl)}</small></span>
          </div></li>); })}</ul>
      </section>
    </>
  );
}
