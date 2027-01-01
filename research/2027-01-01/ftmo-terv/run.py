import json, statistics as S, datetime as D
from zoneinfo import ZoneInfo
PR, VI = ZoneInfo("Europe/Prague"), ZoneInfo("Europe/Vienna")
d = json.load(open('/home/claude/ideas/reftrades.json'))
KEEP = {('flag','GOLD','1h'),('turtle55','GOLD','1h'),('day_range','GOLD','15m'),('orb','GOLD','15m'),('orb','QQQ','15m')}
T = sorted((r[3], r[4], r[0]+'|'+r[1]) for r in d if (r[0],r[1],r[2]) in KEEP)
rows = []
for t, r, k in T:
    dt = D.datetime.fromtimestamp(t, D.timezone.utc)
    if not (8 <= dt.astimezone(VI).hour < 22): continue
    rows.append((dt.astimezone(PR).date(), r, k))
print('kötés összesen', len(T), '8–22 között', len(rows), 'átlag R', round(S.mean(r for _, r, _ in rows), 3), 'nyerő %', round(100*sum(r > 0 for _, r, _ in rows)/len(rows)))
days = {}
for day, r, k in rows: days.setdefault(day, []).append(r)
DAYS = sorted(days); print('kereskedési nap', len(DAYS), 'kötés/nap átlag', round(len(rows)/len(DAYS), 2), DAYS[0], DAYS[-1])
def phase(i0, risk, target, plan):
    bal, n = 100000.0, 0
    for i in range(i0, len(DAYS)):
        rs = days[DAYS[i]]; run, lost = 0.0, 0; taken = 0
        for r in rs:
            if plan and (taken >= 3 or lost >= 2): break
            taken += 1; run += r * risk; lost += r < 0
            if run <= -5000 or bal + run <= 90000: return 'buk', i
        if taken: n += 1
        bal += run
        if bal >= 100000 + target and n >= 4: return 'át', i
    return 'nyitott', len(DAYS) - 1
def starts(a, b):
    out, x = [], D.date(2022, 10, 3)
    while x <= D.date(2026, 6, 29):
        if a <= x <= b: out.append(x)
        x += D.timedelta(days=7)
    return out
def idx(day): return next(i for i, q in enumerate(DAYS) if q >= day)
HALVES = [('teljes', D.date(2022,10,3), D.date(2026,6,29)), ('1. fél', D.date(2022,10,3), D.date(2024,10,31)), ('2. fél', D.date(2024,11,1), D.date(2026,6,29))]
for plan in (False, True):
    print('\n== ' + ('B) terv korlátaival (max 3/nap, 2 bukó után állj)' if plan else 'A) minden jel'))
    for pct in (0.25, 0.5, 0.75, 1.0):
        risk = 100000 * pct / 100
        for name, a, b in HALVES:
            st = starts(a, b); p1 = {'át': 0, 'buk': 0, 'nyitott': 0}; both = {'át': 0, 'buk': 0, 'nyitott': 0}; d1, d2 = [], []
            for s in st:
                i = idx(s); o, j = phase(i, risk, 10000, plan); p1[o] += 1
                if o == 'át':
                    d1.append((DAYS[j] - s).days); o2, j2 = phase(j + 1, risk, 5000, plan) if j + 1 < len(DAYS) else ('nyitott', j); both[o2] += 1
                    if o2 == 'át': d2.append((DAYS[j2] - s).days)
                else: both[o] += 1
            n = len(st); f = lambda x: f"{100*x/n:4.0f}%"
            print(f"{pct:4.2f}% {name:7s} n={n:3d} | 1. fázis: át {f(p1['át'])} buk {f(p1['buk'])} nyitott {f(p1['nyitott'])} medián {int(S.median(d1)) if d1 else '-':>4} nap | mindkettő: át {f(both['át'])} buk {f(both['buk'])} nyitott {f(both['nyitott'])} medián {int(S.median(d2)) if d2 else '-':>4} nap")
# the longest losing run and the worst day in R, for the plan's own limits
worst = min(sum(v) for v in days.values()); run = best = 0
for _, r, _ in rows: run = run + 1 if r < 0 else 0; best = max(best, run)
print('\nlegrosszabb nap (minden jel)', round(worst, 2), 'R; leghosszabb bukósorozat', best)
bal = 0; peak = 0; dd = 0
for _, r, _ in rows: bal += r; peak = max(peak, bal); dd = max(dd, peak - bal)
print('legnagyobb visszaesés R-ben (minden jel)', round(dd, 1), '| összes R', round(bal, 1))
per = {}
for _, r, k in rows: per.setdefault(k, []).append(r)
for k, v in per.items(): print(k, len(v), round(S.mean(v), 3), round(100*sum(x > 0 for x in v)/len(v)))
