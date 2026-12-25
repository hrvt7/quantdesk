// The robot's Bitcoin rule on hourly CSV bars: g++ -O2 -o btc mt5/test/btc.cpp && ./btc bars.csv  → entry bar, side, 4h bars held
#include <cstdio>
#include <cmath>
#include <cfloat>
#include <vector>
struct MqlRates { long time; double open, high, low, close; long tick_volume; int spread; long real_volume; };
static inline double MathMax(double a, double b) { return a > b ? a : b; }
static inline double MathMin(double a, double b) { return a < b ? a : b; }
static inline double MathAbs(double a) { return fabs(a); }
static inline double MathRound(double a) { return floor(a + 0.5); }
#include "rules_cpp.h"
#include "btc_cpp.h"
int main(int c, char **v) {
  std::vector<MqlRates> r; FILE *f = fopen(v[1], "r"); MqlRates x = {}; while (fscanf(f, "%ld,%lf,%lf,%lf,%lf", &x.time, &x.open, &x.high, &x.low, &x.close) == 5) r.push_back(x);
  size_t i = 4800; long held = 0; int side = 0; double stop = 0;
  auto at = [&](size_t n) { size_t k = n > 5200 ? n - 5200 : 0; return std::pair<const MqlRates *, int>(&r[k], (int)(n - k)); };
  for (; i < r.size(); i++) {
    if (held > 0 && (side > 0 ? r[i].low <= stop : r[i].high >= stop)) { printf("%ld,%d,%ld\n", held, side, (r[i].time / 14400 * 14400 - held) / 14400); held = -1; }   // out on its stop inside the candle
    long now = r[i].time / 14400 * 14400 + 14400; bool border = i + 1 < r.size() && r[i + 1].time >= now; if (!border) continue;
    if (held == -1) { held = 0; continue; }                                                                          // like the backtest: the next entry is looked for one candle later
    auto w = at(i + 1); Plan p = {};
    if (held) { if (BtcLeave(w.first, w.second, now, side, held)) { printf("%ld,%d,%ld\n", held, side, (now - 14400 - held) / 14400); held = 0; } }
    else if (SigBtc(w.first, w.second, now, p)) { held = now - 14400; side = p.side; stop = p.stop; }
  }
}
