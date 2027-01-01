# Háttérfutások a Supabase-ben

2027. január 1-jén a Vercel Hobby csomag Fluid Active CPU kerete betelt (4 óra 43 perc a 4 órából), a Vercel az egész fiókot letiltotta.
A percenkénti háttérfutások ezért Supabase Edge Functionként futnak; a Vercelen (vagy más gazdánál) csak az oldal marad.

## Hogyan működik

- A futások kódja ugyanaz, mint eddig: `app/api/<név>/route.ts`. Az `edge/build.mjs` ebből épít futásonként egy fájlt.
- A kész kód a `private.edge_code` táblában van. Minden futáshoz tartozik egy kis betöltő (`edge/loader.ts`, a `__NAME__` helyén a futás nevével), ez az Edge Function. Induláskor beolvassa a kódot, és percenként megnézi, van-e újabb.
- A scan token nincs a függvényben: a pg_cron küldi a `x-scan-token` fejlécben, a betöltő a `scan_ok` függvénnyel ellenőrzi.
- A Telegram-adatok és a TwelveData-kulcs az adatbázisból jönnek, ahogy eddig.

## Mi fut itt (2027-01-01)

| pg_cron | Edge Function | megjegyzés |
|---|---|---|
| quantdesk-scalp | `scalp` | labor, jelzések |
| quantdesk-coach | `coach` | Coach, napi áttekintő |
| quantdesk-elemzes | `elemzes` | élő elemzés |
| quantdesk-figyelo | `figyelo` | Piacfigyelő |
| quantdesk-watch | `watch` | részvényekhez `ALPACA_API_KEY_ID` és `ALPACA_API_SECRET_KEY` titok kell |

Még a régi címre mutat (AI-kulcs kell hozzá, a Supabase titkai közé `ANTHROPIC_API_KEY` néven): `ai2k`, `scan`, `trader`, `elo-brain`.
Az `elo-brain` a kártyaképekhez a `next/og`-t használja, az Deno alatt külön munka.

## Új változat kitétele

1. `npm i --no-save esbuild && node edge/build.mjs`
2. Az adatbázisban ideiglenesen létre kell hozni a `public.edge_code_put(p_word, p_name, p_code, p_sha)` függvényt egy egyszer használt szóval (a feltöltés után el kell dobni), majd `node edge/upload.mjs <szó>`.
3. A futó függvények egy percen belül átveszik az új kódot. A betöltőt csak akkor kell újra telepíteni, ha maga a betöltő változik.

## Korlátok

Az Edge Function futásonként kevés processzoridőt kap. Ha egy futás ebbe beleütközik, a naplóban (Edge Functions → Logs) látszik.
