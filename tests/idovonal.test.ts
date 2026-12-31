import assert from "node:assert/strict"; import { test } from "node:test";
import { days } from "../app/naplo/Idovonal"; import type { Trade } from "../lib/naplo";
const t = (id: string, close: string, pnl: number): Trade => ({ id, sym: "XAUUSD", side: "buy", lots: 1, open: close, close, in: 1, out: 2, pnl } as Trade);
test("calendar days: results, shares of the day's opening balance, news, every day once", () => {
  const l = days([t("1", "2026-12-29T10:00:00Z", 1000), t("2", "2026-12-29T23:30:00Z", -200), t("3", "2026-12-30T12:00:00Z", 100)], [{ key: "nfp", name: "NFP", at: "2027-01-08T13:30:00Z", impact: "magas", hits: ["*"] }], "2026-12-31", 80900), g = (d: string) => l.find((x) => x.d === d)!;
  assert.equal(g("2026-12-29").net, 1000); assert.equal(g("2026-12-30").net, -100); assert.equal(+g("2026-12-30").pct!.toFixed(4), +((-100 / 81000) * 100).toFixed(4)); assert.equal(+g("2026-12-29").pct!.toFixed(4), 1.25);   // half past eleven at night UTC is already the next day in Budapest
  assert.equal(g("2027-01-08").ev.length, 1); assert.equal(l[0].d, "2026-12-24"); assert.equal(l.at(-1)!.d, "2027-01-14"); assert.equal(new Set(l.map((x) => x.d)).size, l.length); assert.equal(g("2026-12-31").net, null);
});
