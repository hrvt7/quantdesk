import test from "node:test";
import assert from "node:assert/strict";
import { checkReleases, freshNews } from "../lib/elo/fresh";

const T = Date.parse("2026-12-24T07:01:00Z");
test("yesterday's news and news from before a release are not used", () => {
  assert.equal(freshNews("2026-12-23T11:40:00Z", T), false);
  assert.equal(freshNews("2026-12-23T11:40:00Z", Date.parse("2026-12-23T12:30:00Z")), true);
  assert.equal(freshNews("2026-12-23T11:40:00Z", Date.parse("2026-12-23T14:00:00Z")), false);
  assert.equal(freshNews("2026-12-24T06:40:00Z", T), true);
});
test("a release that is not on today's calendar is not announced", () => {
  const post = "I take this long at half size because the 4H trend is down. US PCE and GDP are due at 14:30 and could move gold sharply, and it is Christmas Eve. The 1H uptrend still supports the trade.";
  assert.equal(checkReleases(post, T), "I take this long at half size because the 4H trend is down. The 1H uptrend still supports the trade.");
  assert.equal(checkReleases("US PCE inflation and GDP are due at 14:30 today, and either release could move gold.", T), "");
  const real = "US PCE and GDP are due at 14:30 today.";
  assert.equal(checkReleases(real, Date.parse("2026-12-23T09:00:00Z")), real);
  for (const s of ["Payrolls follow on Friday 8 January and CPI on Wednesday 13 January.", "US PCE came out yesterday at 14:30.", "Gold trades at 3,656.0 today, above the previous day high."]) assert.equal(checkReleases(s, T), s);
});
