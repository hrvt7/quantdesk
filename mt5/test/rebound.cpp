// Rebound rule against the research code: g++ -O2 -o rebound mt5/test/rebound.cpp && ./rebound bars.csv  (unix,open,high,low,close; prints signal hours)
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
#include "../HRVT_Rebound.mqh"
int main(int, char **v) {
  std::vector<MqlRates> m; FILE *f = fopen(v[1], "r"); MqlRates r{}; long last = 0; Plan p; double fall;
  while (fscanf(f, "%ld,%lf,%lf,%lf,%lf", &r.time, &r.open, &r.high, &r.low, &r.close) == 5) m.push_back(r);
  for (size_t i = 30; i < m.size(); i++) if (SigRebound(&m[i - 29], 30, m[i].time + 3600, last, fall, p)) { last = m[i].time + 3600; printf("%ld %.6f %.6f\n", last, p.entry, p.stop); }
}
