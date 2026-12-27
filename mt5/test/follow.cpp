// The stop follower on real 1-minute bars: g++ -O2 -o follow mt5/test/follow.cpp && ./follow bars.csv (time,open,high,low,close)
#include <cstdio>
#include <cmath>
#include <cstdlib>
#include <vector>
#include "../HRVT_Follow.mqh"
int main(int c, char **v) {
  auto ok = [](bool x, const char *m) { if (!x) { printf("FAILED: %s\n", m); exit(1); } };
  // his short of Dec 26: 49,062, no stop, risk 350: at 48,712 the stop goes under the entry by the costs, later it follows
  ok(NextStop(-1, 49062, 350, 48800, 48800, 0, 40, 1, 2, 2) == 0, "too early");
  ok(NextStop(-1, 49062, 350, 48700, 48700, 0, 40, 1, 2, 2) == 49022, "costs covered"); ok(NextStop(-1, 49062, 350, 48700, 48700, 49500, 40, 1, 2, 2) == 49022, "from his own stop");
  ok(NextStop(-1, 49062, 350, 48700, 48700, 49000, 40, 1, 2, 2) == 0, "his own closer stop stays"); ok(NextStop(-1, 49062, 350, 48000, 48050, 49022, 40, 1, 2, 2) == 48700, "follows");
  ok(NextStop(-1, 49062, 350, 48700, 49021, 0, 40, 1, 2, 2) == 0, "price already back"); ok(NextStop(1, 100, 10, 145, 144, 120, 1, 1, 2, .1) == 125, "a buy");
  // Dec 27: a tight first stop, then moved further away: the wide one counts; a stop pulled closer or into profit does not shrink the risk
  ok(NewRisk(126.41, 267), "wider stop is the new risk"); ok(!NewRisk(267, 126), "closer stop"); ok(!NewRisk(267, -40), "stop in profit"); ok(!NewRisk(579, 232), "closer than the market distance"); ok(!NewRisk(267, 0), "no stop");
  std::vector<double> o, h, l, cl; FILE *f = fopen(v[1], "r"); double t, a, b, d, e; while (fscanf(f, "%lf,%lf,%lf,%lf,%lf%*[^\n]", &t, &a, &b, &d, &e) == 5) { o.push_back(a); h.push_back(b); l.push_back(d); cl.push_back(e); }
  srand(7); long moves = 0, trades = 0, days = 0, most = 0, be0 = 0, fail = 0;
  for (size_t i = 100; i + 3000 < o.size(); i += 1200) for (int s = -1; s <= 1; s += 2) {
    double en = o[i], r = en * (.004 + .01 * (rand() / (double)RAND_MAX)), cur = rand() % 2 ? en - s * r : 0, be = en * .001, best = en, gap = en * 5e-5; long n = 0; bool covered = false; trades++;
    for (size_t j = i; j < i + 2880; j++) { double p = cl[j]; if (cur > 0 && (s > 0 ? l[j] <= cur : h[j] >= cur)) { if (covered) { be0++; if (s * (cur - en) < be * .999) fail++; } break; }
      if (s * (p - best) > 0) { best = p; }
      double w = NextStop(s, en, r, best, p, cur, be, 1, 2, gap); if (w == 0) continue;
      ok(cur == 0 || s * (w - cur) > 0, "moved backwards"); ok(s * (p - w) >= gap * .999, "too close to the price"); ok(s * (w - en) >= be * .999, "below the costs"); ok(s * (best - en) >= r * .999, "moved too early"); cur = w; covered = true; n++; }
    moves += n; days++; if (n > most) most = n; }
  ok(fail == 0, "a covered trade ended below its costs"); printf("ok: %ld trades, %ld stop moves, at most %ld in one trade, %ld covered trades ended on the stop, none below the costs\n", trades, moves, most, be0);
}
