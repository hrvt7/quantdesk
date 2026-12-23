// g++ twin of the MQL5 rules: reads 15m bars (csv: unix,open,high,low,close), prints every signal.
#include <cstdio>
#include <cmath>
#include <cfloat>
#include <vector>
#include <algorithm>
struct MqlRates { long time; double open, high, low, close; long tick_volume; int spread; long real_volume; };
static inline double MathMax(double a, double b) { return a > b ? a : b; }
static inline double MathMin(double a, double b) { return a < b ? a : b; }
static inline double MathAbs(double a) { return fabs(a); }
static inline double MathRound(double a) { return floor(a + 0.5); }

#include "rules_cpp.h"
int main(int c, char **v) {
  std::vector<MqlRates> m, h; FILE *f = fopen(v[1], "r"); MqlRates r{};
  while (fscanf(f, "%ld,%lf,%lf,%lf,%lf", &r.time, &r.open, &r.high, &r.low, &r.close) == 5) m.push_back(r);
  for (auto &x : m) { long g = x.time / 3600 * 3600; if (h.empty() || h.back().time != g) { MqlRates y = x; y.time = g; h.push_back(y); } else { auto &y = h.back(); y.high = std::max(y.high, x.high); y.low = std::min(y.low, x.low); y.close = x.close; } }
  const int W15 = 1500, W1 = 300, WT = 6000; Plan p; size_t hk = 0;
  for (size_t i = 2000; i < m.size(); i++) {
    const MqlRates *b = &m[i + 1 - W15]; long t = m[i].time;
    if (SigOrbGold(b, W15, p)) printf("orb,%ld,%d,%.3f,%.3f,%d\n", t, p.side, p.stop, p.target, p.maxBars);
    if (SigDayRange(b, W15, p)) printf("day_range,%ld,%d,%.3f,%.3f,%d\n", t, p.side, p.stop, p.target, p.maxBars);
    while (hk + 1 < h.size() && h[hk + 1].time + 3600 <= t + 900) hk++;   // hk = last closed hour at the close of this 15m bar
    if (SigEarly(b, W15, p)) { int n = (int)std::min<size_t>(WT, hk + 1); printf("early,%ld,%d,%.3f,%.3f,%d,%d\n", t, p.side, p.stop, p.target, p.maxBars, FourTrendsAgree(&h[hk + 1 - n], n, t + 900, p.side)); }
    if ((t + 900) % 3600 == 0 && hk >= (size_t)W1 && h[hk].time + 3600 == t + 900) { const MqlRates *q = &h[hk + 1 - W1];
      if (SigTurtle(q, W1, p)) printf("turtle55,%ld,%d,%.3f,%.3f,%d\n", h[hk].time, p.side, p.stop, p.target, p.maxBars);
      if (SigFlag(q, W1, p)) printf("flag,%ld,%d,%.3f,%.3f,%d\n", h[hk].time, p.side, p.stop, p.target, p.maxBars); }
  }
}
