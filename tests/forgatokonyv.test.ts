import test from "node:test";
import assert from "node:assert/strict";
import { fkHitText, fkText, reached, scenarios } from "../lib/forgatokonyv";

const z = (lo: number, hi: number, n = 2) => ({ lo, hi, n, last: 0 }), zs = { above: [z(47100, 47120), z(47650, 47680, 3), z(48140, 48145)], below: [z(46350, 46450), z(46050, 46170, 3), z(44400, 44470)] };
test("one sell zone above and one buy zone below, not nearer than one hourly move", () => {
  const l = scenarios(zs, 47060, 200, -1, 1000); assert.equal(l.length, 2); const [s, b] = l;
  assert.deepEqual([s.side, s.lo, s.hi, s.entry, s.big], [-1, 47650, 47680, 47650, 1]); assert.equal(s.stop, 48050);   // at least two hourly moves from the edge
  assert.equal(s.target, 46450); assert.ok(s.fixed); assert.ok(s.entry - s.target >= 2 * (s.stop - s.entry)); assert.equal(s.until, 1000 + 48 * 3600);
  assert.deepEqual([b.side, b.entry, b.stop, b.big], [1, 46450, 46050, -1]); assert.equal(b.target, 47650);
  assert.equal(scenarios(zs, 47060, 0, 0, 1).length, 0); assert.equal(scenarios({ above: [], below: [] }, 1, 1, 0, 1).length, 0);
  const far = scenarios({ above: [z(50000, 50010)], below: [] }, 47060, 200, 0, 1); assert.equal(far.length, 0);   // more than twelve hourly moves away
  const lone = scenarios({ above: [z(47650, 47680)], below: [] }, 47060, 200, 0, 1)[0]; assert.equal(lone.fixed, false); assert.equal(lone.target, 47650 - 2 * 400); assert.equal(lone.big, 0);
});
test("reached only from the near edge on", () => { const s = scenarios(zs, 47060, 200, -1, 1000)[0]; assert.ok(!reached(s, [{ high: 47649, low: 47000 }], 47600)); assert.ok(reached(s, [{ high: 47651, low: 47000 }], 47600)); assert.ok(reached(s, [], 47650)); const b = scenarios(zs, 47060, 200, -1, 1000)[1]; assert.ok(reached(b, [{ high: 47000, low: 46449 }], 46600)); });
test("the texts say it is preparation and carry no link", () => { const l = scenarios(zs, 47060, 200, -1, 1798898000), t = fkText("Bitcoin", 47060, -1, l, 1798898000), h = fkHitText("Bitcoin", l[0], 47655);
  assert.match(t, /Forgatókönyv · Bitcoin/); assert.match(t, /Nagy irány: lefelé/); assert.match(t, /eladási zóna, a nagy iránnyal\./); assert.match(t, /vételi zóna, a nagy iránnyal szemben/); assert.match(t, /Felkészülés, nem jelzés/); assert.match(h, /odaért a tervezett eladási zónához/); assert.ok(!/https?:|netlify/.test(t + h)); });
