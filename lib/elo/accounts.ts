// The accounts that have a page of their own: /elo is the public one, /ai is the AI analyst's small one. Notes are kept apart by `lang`.
import { AI2K, AI2K_EUR } from "../ai2k";
import { SHOW_EUR, SHOW_ID } from "./show";
export type Account = { id: string; eur: number; started: string; lang: string; trade: string; note: string; name: string };
const LIST: Account[] = [{ id: SHOW_ID, eur: SHOW_EUR, started: "2026-12-23", lang: "en", trade: "ELO-", note: "d-", name: "Virtual account" }, { id: AI2K, eur: AI2K_EUR, started: "2026-12-24", lang: AI2K, trade: "A2-", note: "d2-", name: "AI analyst, virtual" }];
export const accountOf = (id: string | null | undefined): Account => LIST.find((a) => a.id === id) ?? LIST[0];
