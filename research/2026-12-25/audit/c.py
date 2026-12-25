import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): exec(open('audit.py').read())
O15=oc.pct_change()
def lagcorr(d0,d1):
    a=m.close[d0:d1].pct_change(); return {k:round(a.corr(O15.reindex(a.index+pd.Timedelta(minutes=15*k)).set_axis(a.index)),3) for k in(-4,0,4)}
for w in(('2026-03-01','2026-03-07'),('2026-03-08','2026-03-14'),('2026-03-15','2026-03-21'),('2026-03-22','2026-03-28'),('2026-03-29','2026-04-04'),('2026-10-18','2026-10-24'),('2026-10-25','2026-10-31'),('2026-11-01','2026-11-07')): print(w,'corr when our clock is moved by -1h / 0 / +1h',lagcorr(*w))
# when does the daily break start in New York time, by window and year (must always be 17:00)
ny=m.index.tz_convert('America/New_York'); br=[(t.date(),ny[i].hour+ny[i].minute/60) for i,t in enumerate(m.index[:-1]) if 3000<(m.index[i+1]-t).total_seconds()<2.2*3600+900 and ny[i].weekday()<4]
s=pd.Series([x[1] for x in br],index=pd.to_datetime([x[0] for x in br])); odd=s[(s<16.7)|(s>16.8)]; print('days whose break is not at 17:00 New York:',len(odd),'of',len(s)); print(odd.groupby([odd.index.year,odd.index.month]).agg(['count','median',]).to_string())
