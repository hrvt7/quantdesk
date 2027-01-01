# Losing streaks: does the limit computed from the win rate alone hold on the real trade sequences? Input: every trade behind lib/btref.ts (reftrades.json).
import json, re, collections, sys
T = json.load(open("/home/claude/ideas/reftrades.json")); d = collections.defaultdict(list)
for a, b, c, t, r in T: d[f"{a}|{b}|{c}"].append((t, r))
def atleast(p, L, n=100):   # chance of L or more losers in a row somewhere in n trades
    q = 1 - p; s = [1.0] + [0.0] * (L - 1); hit = 0.0
    for _ in range(n):
        hit += s[-1] * q; s = [sum(s) * p] + [x * q for x in s[:-1]]
    return hit
def limit(p):   # the longest streak that still turns up in at least 5 of 100 such stretches
    L = 1
    while atleast(p, L + 1) >= .05: L += 1
    return L
def longest(x):
    m = c = 0
    for r in x: c = c + 1 if r <= 0 else 0; m = max(m, c)
    return m
W = {}; over = tot = 0; big = []
for k, v in d.items():
    v.sort(); r = [x for _, x in v]; n = len(r)
    if n < 30: continue
    p = sum(x > 0 for x in r) / n; W[k] = [round(100 * p), longest(r)]
    if n >= 200:
        l = limit(p); o = t = 0
        for i in range(0, n - 99, 100): t += 1; o += longest(r[i:i+100]) > l
        over += o; tot += t; big.append((o / t, k, round(100 * p), l, W[k][1], n))
print("cellak", len(W), "| 100-as szakaszok", tot, "| a hatar folott", over, f"= {100*over/tot:.1f} %")
for p in (.25, .3, .33, .4, .5): print(f"nyero {p:.0%}: hatar {limit(p)}, 6+ bukó eselye {atleast(p,6):.0%}, 10+ {atleast(p,10):.0%}")
big.sort(reverse=True); print(*big[:8], sep="\n")
json.dump(W, open("/tmp/wins.json", "w"), separators=(",", ":"))
