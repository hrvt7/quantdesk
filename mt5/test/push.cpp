// The robot's push16 rule on hourly CSV bars: g++ -O2 -o push mt5/test/push.cpp && ./push bars.csv  → every signal: candle, side, stop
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
#include "../HRVT_Push.mqh"
int main(int c, char **v) { std::vector<MqlRates> r; FILE *f = fopen(v[1], "r"); MqlRates x = {}; while (fscanf(f, "%ld,%lf,%lf,%lf,%lf", &x.time, &x.open, &x.high, &x.low, &x.close) == 5) r.push_back(x);
  for (size_t i = PUSH_BARS; i < r.size(); i++) { Plan p = {}; if (SigPush(&r[i + 1 - PUSH_BARS], PUSH_BARS, p)) printf("%ld,%d,%.4f\n", r[i].time, p.side, p.stop); } }
