"""Synthetic fixtures: they check the code, they say nothing about the market."""
import json, os, tempfile, numpy as np, pytest
from dataclasses import replace
from pairs import *
SP = {"BTC": {"step": .001, "min": .001}, "ETH": {"step": .001, "min": .001}}
def fx(n=4000, beta=1.2, seed=1, pull=.08, fund=None, noise=.0012):
    r = np.random.default_rng(seed); lb = np.log(30000) + np.cumsum(r.normal(0, .002, n)); u = np.zeros(n)
    for i in range(1, n): u[i] = u[i - 1] * (1 - pull) + r.normal(0, noise)
    le = np.log(2000) + beta * (lb - lb[0]) + u; D = dict(ts=1_600_000_200 // 900 * 900 + 900. * np.arange(n), quotes=False, spec=SP, funding=fund or {"BTC": {1: 0.}, "ETH": {1: 0.}})
    for k, l in (("btc", lb), ("eth", le)): c = np.exp(l); D[k + "_close"] = c; D[k + "_open"] = np.concatenate([[c[0]], c[:-1]])
    return D
C = Cfg()
def test_reverting_pair_makes_money_before_costs():
    T, p, _ = run(fx(noise=.004), replace(C, fee=0, cost_bp=0)); assert len(T) > 20 and sum(x["gross"] for x in T) > 0
def test_regression_matches_numpy_and_excludes_the_current_bar():
    D = fx(); M = fit(D, C); t = 2000; x, y = np.log(D["btc_close"]), np.log(D["eth_close"]); b, a = np.polyfit(x[t - 672:t], y[t - 672:t], 1); s = np.sqrt(((y[t - 672:t] - a - b * x[t - 672:t]) ** 2).sum() / 670)
    assert abs(M["b"][t] - b) < 1e-6 and abs(M["z"][t] - (y[t] - a - b * x[t]) / s) < 1e-5
def test_no_look_ahead():
    D = fx(); T, _, _ = run(D, C); cut = T[len(T) // 2]["end"] + 1; E = {k: v.copy() if isinstance(v, np.ndarray) else v for k, v in D.items()}
    for k in ("btc_open", "btc_close", "eth_open", "eth_close"): E[k][cut + 1:] *= np.linspace(1, 3, len(D["ts"]) - cut - 1)
    U, _, _ = run(E, C); f = lambda Q: [(x["signal"], x["exit"], round(x["net"], 8)) for x in Q if x["end"] <= cut]; assert f(T) == f(U) and f(T)
def test_accounts_agree_and_four_fills_are_charged():
    for c in (C, replace(C, delay=1), replace(C, fail_p=.3), replace(C, hedge="dollar")):
        T, p, _ = run(fx(fund={s: {1_600_000_200 // 900 * 900 + 900 * i: .0003 for i in range(0, 4000, 32)} for s in ("BTC", "ETH")}), c); assert T and abs(p.sum() - sum(x["net"] for x in T)) < 1e-6
        for x in T: assert len(x["legs"]) == (2 if x["why"] == "second leg failed" else 4); assert abs(x["fees"] - sum(l[3] * l[4] * c.fee for l in x["legs"])) < 1e-9
def test_funding_sign_and_boundaries():
    D = fx(); x = run(D, C)[0][0]; e, q = x["entry"], x["exit"]; t = D["ts"]; s = -1 if x["side"].startswith("short") else 1
    for at, hit in ((e, 0), (e + 1, 1), (q, 1), (q + 1, 0)):
        D["funding"] = {"BTC": {1: 0.}, "ETH": {int(t[at]): .001}}; f = run(D, C)[0][0]["funding"]; assert abs(f - hit * -s * x["qe"] * D["eth_open"][at] * .001) < 1e-9
def test_exits_and_frozen_quantities():
    for x in run(fx(noise=.004), C)[0]:
        q = -x["z_exit"] * (1 if x["side"].startswith("long") else -1)
        if x["why"] == "converged": assert q < .4
        elif x["why"] == "stop": assert q > 3.5
        else: assert x["bars"] == 16
        for s in ("BTC", "ETH"): assert len({l[3] for l in x["legs"] if l[1] == s}) == 1
def test_negative_or_unstable_hedge_is_skipped():
    T, _, k = run(fx(beta=-.8), C); assert not T and k["unstable"] > 0
def test_delay_and_failure():
    T, _, _ = run(fx(), replace(C, delay=1)); assert all(min(l[0] for l in x["legs"] if l[1] == "BTC") == x["entry"] + 1 for x in T)
    T, _, _ = run(fx(), replace(C, fail_p=1.)); assert T and all(x["why"] == "second leg failed" and x["bars"] == 1 and abs(x["net"] - x["orphan"]) < 1e-9 for x in T)
def test_gap_blocks_trading():
    D = fx(); x = run(D, C)[0][0]; D["ts"] = D["ts"].copy(); D["ts"][x["signal"] - 5:] += 900; assert all(abs(y["signal"] - x["signal"]) > 5 for y in run(D, C)[0][:1])
def test_recorded_quotes_are_used():
    D = fx(); D["quotes"] = True
    for k in ("btc", "eth"): D[k + "_bid"], D[k + "_ask"] = D[k + "_open"] * .9999, D[k + "_open"] * 1.0001
    a = run(D, replace(C, cost_bp=0)); b = run(fx(), C); assert abs(a[0][0]["net"] - b[0][0]["net"]) < 1e-6 and abs(a[1].sum() - sum(x["net"] for x in a[0])) < 1e-6
def test_missing_files_give_no_result():
    with tempfile.TemporaryDirectory() as d:
        with pytest.raises(Missing, match="bars.csv, funding.csv, contracts.json"): load(d)
        open(d + "/bars.csv", "w").write("ts,btc_open,btc_high,btc_low,btc_close,eth_open,eth_high,eth_low,eth_close\n900,1,1,1,1,1,1,1,1\n"); open(d + "/funding.csv", "w").write("ts,symbol,rate\n0,BTC,0\n0,ETH,0\n"); json.dump(SP, open(d + "/contracts.json", "w"))
        with pytest.raises(Missing, match="no recorded quotes"): load(d)
        assert load(d, need_quotes=False)["ts"][0] == 900
