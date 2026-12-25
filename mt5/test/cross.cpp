// The robot's average cross on hourly CSV bars: g++ -O2 -o cross mt5/test/cross.cpp && ./cross bars.csv  → every signal: candle, side, stop, first 4h candle on which it is left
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
#include "cross_cpp.h"
int main(int c, char **v) {
  std::vector<MqlRates> r; FILE *f = fopen(v[1], "r"); MqlRates x = {}; while (fscanf(f, "%ld,%lf,%lf,%lf,%lf", &x.time, &x.open, &x.high, &x.low, &x.close) == 5) r.push_back(x);
  long held = 0; int side = 0; double stop = 0;
  for (size_t i = 1400; i + 1 < r.size(); i++) {
    long now = r[i].time / 14400 * 14400 + 14400; if (r[i + 1].time < now) continue;
    const MqlRates *w = &r[i + 1 - 1400]; Plan p = {};
    if (held && CrossLeave(w, 1400, now, side, held)) { printf("%ld,%d,%.2f,%ld\n", held, side, stop, now - 14400); held = 0; }
    if (!held && SigCross(w, 1400, now, p)) { held = now - 14400; side = p.side; stop = p.stop; }
  }
}
