// The robot's morning floor break on 1-minute CSV bars: g++ -O2 -o floor mt5/test/floor.cpp && ./floor m1.csv h1.csv → every signal: candle, side, stop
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
#include "../HRVT_Floor.mqh"
std::vector<MqlRates> rd(const char *p) { std::vector<MqlRates> r; FILE *f = fopen(p, "r"); MqlRates x = {}; while (fscanf(f, "%ld,%lf,%lf,%lf,%lf", &x.time, &x.open, &x.high, &x.low, &x.close) == 5) r.push_back(x); return r; }
int main(int c, char **v) { auto m = rd(v[1]), h = rd(v[2]); size_t q = 0;
  for (size_t i = FLOOR_BARS; i < m.size(); i++) { while (q < h.size() && h[q].time + 3600 <= m[i].time + 60) q++; if (q < FLOOR_HOURS) continue; Plan p = {}; if (SigFloor(&m[i + 1 - FLOOR_BARS], FLOOR_BARS, &h[q - FLOOR_HOURS], FLOOR_HOURS, p)) printf("%ld,%d,%.4f,%.4f\n", m[i].time, p.side, p.stop, p.target); } }
