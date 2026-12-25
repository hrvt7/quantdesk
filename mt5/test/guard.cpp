// Checks of the exam guard: g++ -O2 -o guard mt5/test/guard.cpp && ./guard
#include <cstdio>
#include <cmath>
#include <cfloat>
#include <ctime>
struct MqlRates { long time; double open, high, low, close; long tick_volume; int spread; long real_volume; };
static inline double MathMax(double a, double b) { return a > b ? a : b; }
static inline double MathMin(double a, double b) { return a < b ? a : b; }
static inline double MathAbs(double a) { return fabs(a); }
static inline double MathRound(double a) { return floor(a + 0.5); }
#include "rules_cpp.h"
#include "../HRVT_Guard.mqh"
int bad = 0; void ok(bool c, const char *w) { if (!c) { bad++; printf("FAIL %s\n", w); } }
long at(int y, int m, int d, int h, int mi) { struct tm t = {}; t.tm_year = y - 1900; t.tm_mon = m - 1; t.tm_mday = d; t.tm_hour = h; t.tm_min = mi; return timegm(&t); }
int main() {
  const double S = 80000;   // Swing: 3 % a day = 2400, 10 % overall = 8000, buffer 0.4 % = 320
  ok(GuardState(80000, 80000, S, 3, 10, .4, 5, false) == G_OK, "start");
  ok(GuardState(77921, 80000, S, 3, 10, .4, 5, false) == G_OK, "just above the daily guard");
  ok(GuardState(77920, 80000, S, 3, 10, .4, 5, false) == G_DAY, "daily guard at -2080");
  ok(GuardState(79500, 82000, S, 3, 10, .4, 5, false) == G_DAY, "the day counts from midnight's balance, also in profit");
  ok(GuardState(72320, 73000, S, 3, 10, .4, 5, false) == G_TOTAL, "total guard");
  ok(GuardState(84041, 83000, S, 3, 10, .4, 5, true) == G_TARGET, "target"); ok(GuardState(84041, 83000, S, 3, 10, .4, 5, false) == G_OK, "target without enough days"); ok(GuardState(90000, 89000, S, 3, 10, .4, 0, true) == G_OK, "no target set");
  ok(fabs(Room(80000, 80000, S, 3, 10, .4) - 2080) < 1e-6, "room at the start"); ok(fabs(Room(73000, 73000, S, 3, 10, .4) - 680) < 1e-6, "room near the total floor");
  ok(Fits(600, 2080) && Fits(600, 880) && !Fits(600, 680) && !Fits(0, 100), "fits: two losses leave room for a third, not for a fourth");
  // any order of losing days: with 0.75 % risk and fills 15 % worse than the stop the real limits are never touched
  unsigned r = 7; for (int run = 0; run < 200000; run++) { double bal = S; for (int day = 0; day < 40; day++) { double d0 = bal; for (int k = 0; k < 6; k++) { double risk = MathMin(S, bal) * .0075; if (GuardState(bal, d0, S, 3, 10, .4, 0, true) != G_OK || !Fits(risk, Room(bal, d0, S, 3, 10, .4))) break; r = r * 1103515245u + 12345u; double u = (r >> 16 & 1023) / 1023.0; bal += u < .8 ? -risk * (1 + .15 * u) : risk * 2; if (bal <= DayFloor(d0, S, 3) || bal <= HardFloor(S, 10)) { ok(false, "limit touched"); return 1; } } } }
  ok(SpreadOk(.2, 1, 40) && !SpreadOk(16, 1, 40) && !SpreadOk(1.01, 1, 40) && !SpreadOk(.5, 1, 4) && !SpreadOk(-1, 1, 40), "spread");
  ok(DateNum(at(2027, 1, 18, 0, 0) / 86400) == 20270118 && DateNum(at(2028, 2, 29, 0, 0) / 86400) == 20280229 && DateNum(at(2026, 12, 31, 0, 0) / 86400) == 20261231, "dates");
  for (long d = 0; d < 40000; d++) { long n = DateNum(d); if (DaysFromCivil(n / 10000, n / 100 % 100, n % 100) != d) { ok(false, "date round trip"); break; } }
  ok(!GoldClosingSoon(at(2026, 12, 24, 17, 30)) && GoldClosingSoon(at(2026, 12, 24, 17, 46)) && GoldClosingSoon(at(2026, 12, 24, 20, 0)) && GoldClosingSoon(at(2026, 12, 25, 12, 0)), "Christmas");
  ok(GoldClosingSoon(at(2027, 1, 1, 12, 0)) && !GoldClosingSoon(at(2027, 1, 4, 9, 0)) && GoldClosingSoon(at(2027, 1, 8, 21, 30)) && !GoldClosingSoon(at(2027, 1, 7, 20, 30)), "New Year and Friday evening");
  { Cut c = {0, 0, false}; double x = 1600; auto f = [&](double v) { CutStep(c, v, x); return c.on; };
    ok(!f(-600) && !f(-1500) && f(-1600) && f(-2200) && f(-1200) && !f(-1100), "half the risk after 1600, full again at half of the fall"); ok(!f(500) && !f(-1000) && f(-1100), "a new peak moves the line");
    Cut e = {0, 0, false}; CutStep(e, -5000, x); CutStep(e, -2400, x); ok(e.on, "half back but still 2400 below the peak: stays small"); CutStep(e, -1500, x); ok(!e.on, "then full"); Cut z = {0, 0, false}; CutStep(z, -7000, 0); ok(!z.on, "0 switches it off"); }
  printf(bad ? "%d failed\n" : "all passed\n", bad); return bad;
}
