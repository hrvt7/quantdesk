"""Builds one self-contained HTML page from a finished study: open it from disk, it needs no server and no network."""
import json, os
import numpy as np
from dataclasses import replace
def build(D, c, R, log, M, curves, out, split="holdout"):
    from pairs import run, splits
    ts, n = D["ts"], len(D["ts"]); lo, hi = splits(n)[split]
    alt = {"dollar": replace(c, hedge="dollar"), "late": replace(c, delay=1), "fail": replace(c, fail_p=1.0)}
    A = {k: {x["signal"]: x for x in run(D, v, lo, hi, M)[0]} for k, v in alt.items()}; tr = []
    def pack(x, o): return dict(why=x["why"], gross=round(x["gross"], 2), fees=round(x["fees"], 2), slip=round(x["slip"], 2), fund=round(x["funding"], 2), net=round(x["net"], 2), legs=[[l[0] - o, l[1], l[2], l[3], round(l[4], 2), round(l[5], 2)] for l in sorted(x["legs"], key=lambda l: (l[0], l[6] != "open"))])
    # the failed leg is measured on every base trade, also on the few that the variant run skips
    for x in (x for x in log if x["split"] == split):
        t = x["signal"]; o = t - 40; e = min(n, x["exit"] + 8); i = slice(o, e); z = M["z"][i].copy(); k = np.arange(o, e) > t; z[k] = ((M["y"][i] - x["a"] - x["beta"] * M["x"][i]) / x["s"])[k]
        P = lambda s, d: [[round(float(v), d) for v in D[f"{s}_{q}"][i]] for q in ("open", "high", "low", "close")] if s + "_high" in D else [[round(float(v), d) for v in D[f"{s}_{q}"][i]] for q in ("open", "open", "close", "close")]
        s = {"beta": pack(x, o)}; s.update({q: pack(a[t], o) for q, a in A.items() if t in a})
        tr.append(dict(id=x["id"], t0=int(ts[o]), sig=40, side=-1 if x["side"].startswith("short") else 1, beta=round(x["beta"], 3), r2=round(x["r2"], 3), z=[round(float(v), 3) for v in np.nan_to_num(z)], b=P("btc", 1), e=P("eth", 2), s=s))
    step = max(1, n // 700); C = {k: [round(float(v)) for v in np.append(q[::step], q[-1])] for k, q in curves.items()}
    B = R["base"]; hold = [int(n * .5) / n, int(n * .7) / n]
    data = json.dumps(dict(R={k: R[k] for k in ("quotes", "cost_bp", "fee", "splits", "base", "variants", "broken", "tuning", "years", "contracts")}, tr=tr, curves=C, hold=hold, t0=int(ts[0]), t1=int(ts[-1]), cap=c.capital), separators=(",", ":"))
    html = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "dashboard.html"), encoding="utf-8").read().replace("/*DATA*/null", data.replace("</", "<\\/")); p = os.path.join(out, "dashboard.html"); open(p, "w", encoding="utf-8").write(html); return p
