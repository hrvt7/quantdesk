import { SPEED, VOICE, keyOf, pause, sentences } from "../lib/elo/speech"; import { fixedLines } from "../lib/elo/talk";
console.log(JSON.stringify(fixedLines().map((t) => ({ key: keyOf(t), voice: VOICE, speed: SPEED, parts: sentences(t).map((s, i) => ({ text: s, pause: pause(s, i) })) }))));
