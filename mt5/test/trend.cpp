// The big gold trend on hourly CSV bars, once a day: g++ -O2 -o trend mt5/test/trend.cpp && ./trend bars.csv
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
#include "../HRVT_Trend.mqh"
int main(int c, char **v) { std::vector<MqlRates> r; FILE *f = fopen(v[1], "r"); MqlRates x = {}; while (fscanf(f, "%ld,%lf,%lf,%lf,%lf", &x.time, &x.open, &x.high, &x.low, &x.close) == 5) r.push_back(x);
  for (size_t i = 3300; i < r.size(); i += 7) { size_t k = i > 3200 ? i - 3200 : 0; printf("%ld,%d\n", r[i].time, BigTrend(&r[k], (int)(i - k), r[i].time)); } }
