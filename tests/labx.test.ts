import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
// the extra trades of the lab (account labx) may never reach an account, a ticket or a post: every hand-over in the route takes account "lab" only
const S = readFileSync(new URL("../app/api/scalp/route.ts", import.meta.url), "utf8"), after = S.slice(S.indexOf("opens.splice(0, opens.length"));
test("everything after the opening block hands over account lab only", () => {
  assert.ok(after.length > 1000); assert.ok(!after.includes("labx")); const uses = after.match(/opens\.(filter|some)\(\(\w+\) => (?!MX_RULES)[^)]{0,30}/g) ?? []; assert.ok(uses.length >= 5); for (const u of uses) assert.match(u, /account === "lab"/, u);
});
test("a later signal of a rule stops before the mirrors to the 500 € accounts", () => assert.ok(S.includes("if (more || isCandle(st.key)) continue;") && S.indexOf("if (more || isCandle(st.key)) continue;") < S.indexOf('take("eur500", s.key, balE, entry, RISK_E, risk)')));
