//+------------------------------------------------------------------+
//| HRVT_Follow.mqh: where the stop of a trade opened by hand goes.  |
//| Plain arithmetic, also compiled in test/follow.cpp.              |
//| side 1 buy, -1 sell. r: risk in price. best: best price so far.  |
//| price: where the trade could be closed now. cur: stop now (0 =   |
//| none). be: distance from the entry that covers the costs.        |
//| Returns the new stop, or 0 when nothing should change.           |
//+------------------------------------------------------------------+
double NextStop(int side,double entry,double r,double best,double price,double cur,double be,double start,double dist,double gap)
  {
   if(r<=0 || entry<=0 || price<=0 || (side!=1 && side!=-1)) return 0;
   if(side*(best-entry)<start*r) return 0;                       // not far enough yet: the stop stays where he put it
   double want=entry+side*be;                                    // costs covered
   double trail=best-side*dist*r; if(dist>0 && side*(trail-want)>0) want=trail;
   if(side*(price-want)<gap) return 0;                           // the price is already there: no stop inside the broker's distance
   if(cur>0 && side*(want-cur)<0.1*r && !(side*(cur-entry)<be && side*(want-cur)>0)) return 0;   // small steps are saved up, only the first move to the costs is never delayed
   if(cur>0 && side*(want-cur)<=0) return 0;                     // never backwards
   return want;
  }
//--- a stop he moves further away than the risk counted so far is the new risk; a closer one never shrinks it (more room, not less)
bool NewRisk(double r,double own) { return own>r*1.000001; }
