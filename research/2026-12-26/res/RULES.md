# Rés a bróker bitcoin-grafikonján: hányszor tölti ki? — futtatás ELŐTT rögzítve, 2026-12-26 (Ádám: „Mennyi esetbe tölti ki?")
A tőzsde nem áll meg, a rés a bróker napi szünetéből jön (szerver-éjfél = 22:00 UTC télen, 21:00 nyáron). Utánzás a Binance perces adatán (2020-tól): a szünet előtti utolsó záró és a szünet utáni nyitó különbsége, 5 és 15 perces szünettel. Méret: 0,1–0,25 %, 0,25–0,5 %, 0,5 % fölött.
KITÖLTVE: az ár visszaér a szünet előtti záróig 1, 4, 24 órán, 7 napon belül. Mérce: ugyanennyi idő alatt hányszor ment ugyanekkorát a rés IRÁNYÁBA tovább, és melyik jött előbb.

```
2020-01-01 00:00:00+00:00 2026-12-22 23:59:00+00:00 3669120

szunet 5 perc
mind >=0,1%          n 1056 kitoltve 1/4/24 ora/7 nap: 69%/85%/94%/98% | ugyanannyit tovabb: 68%/83%/93%/98% | elobb a kitoltes 47%
0,1-0,25%            n  709 kitoltve 1/4/24 ora/7 nap: 72%/87%/94%/98% | ugyanannyit tovabb: 75%/87%/94%/98% | elobb a kitoltes 45%
0,25-0,5%            n  253 kitoltve 1/4/24 ora/7 nap: 62%/83%/94%/98% | ugyanannyit tovabb: 58%/79%/92%/98% | elobb a kitoltes 49%
0,5% folott          n   94 kitoltve 1/4/24 ora/7 nap: 60%/76%/89%/97% | ugyanannyit tovabb: 43%/68%/86%/95% | elobb a kitoltes 55%
folfele res >=0,25%  n  182 kitoltve 1/4/24 ora/7 nap: 58%/80%/92%/97% | ugyanannyit tovabb: 52%/81%/91%/97% | elobb a kitoltes 53%

szunet 15 perc
mind >=0,1%          n 1580 kitoltve 1/4/24 ora/7 nap: 60%/80%/91%/97% | ugyanannyit tovabb: 57%/77%/90%/97% | elobb a kitoltes 50%
0,1-0,25%            n  907 kitoltve 1/4/24 ora/7 nap: 67%/84%/94%/98% | ugyanannyit tovabb: 65%/82%/93%/99% | elobb a kitoltes 49%
0,25-0,5%            n  445 kitoltve 1/4/24 ora/7 nap: 53%/78%/91%/97% | ugyanannyit tovabb: 48%/73%/89%/97% | elobb a kitoltes 52%
0,5% folott          n  228 kitoltve 1/4/24 ora/7 nap: 43%/67%/81%/94% | ugyanannyit tovabb: 40%/63%/81%/94% | elobb a kitoltes 51%
folfele res >=0,25%  n  375 kitoltve 1/4/24 ora/7 nap: 46%/74%/88%/95% | ugyanannyit tovabb: 45%/69%/86%/97% | elobb a kitoltes 52%
```
