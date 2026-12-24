import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { keyOf, sentences } from "../lib/elo/speech";
import { fixedLines } from "../lib/elo/talk";
test("sentences are whole and nothing is lost", () => { assert.deepEqual(sentences("It starts at midnight U.T.C. and ends later. Price is 3600.5 now. Yes. That is all we need."), ["It starts at midnight U.T.C. and ends later.", "Price is 3600.5 now.", "Yes. That is all we need."]); for (const t of fixedLines()) { const s = sentences(t); assert.equal(s.join(" "), t); assert.ok(s.every((x) => x.length <= 330)); } });
test("every fixed line has its recording, under its own name", () => { const k = fixedLines().map(keyOf), have = new Set(JSON.parse(readFileSync("public/voice/index.json", "utf8")) as string[]); assert.equal(new Set(k).size, k.length); for (const x of k) assert.ok(have.has(x) && existsSync(`public/voice/${x}.ogg`), "run scripts/voice.mjs"); });
