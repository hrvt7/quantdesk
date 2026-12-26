// The robot's morning rule on hourly CSV bars: g++ -O2 -o morning mt5/test/morning.cpp && ./morning bars.csv  → every signal: candle, side, stop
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
#include "../HRVT_Morning.mqh"
int main(int c, char **v) { std::vector<MqlRates> r; FILE *f = fopen(v[1], "r"); MqlRates x = {}; while (fscanf(f, "%ld,%lf,%lf,%lf,%lf", &x.time, &x.open, &x.high, &x.low, &x.close) == 5) r.push_back(x);
  for (size_t i = MORNING_BARS; i < r.size(); i++) { Plan p = {}; if (SigMorning(&r[i + 1 - MORNING_BARS], MORNING_BARS, p)) printf("%ld,%d,%.4f\n", r[i].time, p.side, p.stop); } }
