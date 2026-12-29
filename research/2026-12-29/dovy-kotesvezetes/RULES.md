# Trade management: stop to entry early and let it run for days (written 2026-12-29 16:30, before any result was seen)

Source: Dovy's MT5 history, 2026-02-26 to 03-09: 10 trades, 6 closed by the stop, mostly at or next to the entry; one Nasdaq short held 4 days made 86 % of the money.
Question: with the SAME entries, does this management earn more than a fixed target?
Data: gold 1-minute (2009-2026 as in dovy-arany-london) and QQQ 5-minute with extended hours (2016 to 2025-06) in place of the Nasdaq.
Entries (one a day a side, entry next bar's open)
- Z random: random time 08:00-12:00 New York (QQQ 09:30-12:00), random side, stop 0.15 % away. Shows what the management does alone.
- S sweep and turn, with the daily direction (yesterday's close against its 20-day average): 03:00-12:00 New York (QQQ 09:30-12:00) price goes beyond the extreme of the previous 2 hours, then within 60 minutes a 5-minute close breaks the last confirmed 5-minute swing (2 bars). Stop beyond the extreme since the sweep. Risk 0.05 to 0.5 % of the price.
Management, all on the first stop, all out at the latest at the end of the 4th trading day
- F2, F4: fixed 2R / 4R target, stop never moved
- B4: 4R target, stop to entry at +1R
- HOLD: no target, stop never moved
- RUN (his): stop to entry at +1R, no target
- RUNT: RUN, and from the next day the stop trails under yesterday's low
- HALF: half out at +2R, the rest like RUN
Stop first if stop and target fall in one bar; a stop moved in a bar works from the next bar. Gaps fill at the open. Cost 0.017 % of the price a round trip (min 0.30 $ gold; QQQ 0.01 %), plus 0.01 % a night.
Accept (RUN, RUNT or HALF): > +0.05R, both halves positive, t >= 3 on entry S, AND better than the best of F2/F4 with a paired t >= 3, in both markets.
Also shown: win rate, share closed at about zero, part of the total profit made by the best 5 % of trades, longest run without a winner.

Result (2026-12-29): REJECTED. Gold, entry S: RUN +0.087R (t 1.2) against F2 -0.091R, paired t 2.5, so better but not proven. QQQ, entry S: RUN -0.154R against F2 -0.019R, the other way round. Random entries: no management made money (gold -0.06 to -0.15R, QQQ -0.09 to +0.03R, none significant). Stop to entry at +1R did not help consistently (B4 below F4 in three of four). RUN has a real winner in only 4-8 % of the trades and up to 105 (gold) / 59 (QQQ) trades in a row without one; without the best 5 % it loses 0.5-0.7R a trade.
