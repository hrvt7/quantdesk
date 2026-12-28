//+------------------------------------------------------------------+
//| HRVT_Follow.mq5                                                  |
//| Looks after the stops of trades opened BY HAND (Dec 26, 2026).   |
//| At a gain of one risk the stop goes to the entry plus costs, and |
//| from two risks on it follows the best price. It only ever moves  |
//| a stop closer. It opens nothing, closes nothing, leaves targets  |
//| and the trades of robots alone. Simulated accounts only.         |
//| Needs a chart of its own: one chart holds one Expert Advisor.    |
//+------------------------------------------------------------------+
#property copyright "HRVT Trading"
#property version   "1.16"
#property description "Moves the stop of trades opened by hand: first to the entry plus costs, then behind the price. Never opens or closes a trade. Put it on a chart of its own."
#include <Trade\Trade.mqh>
#include "HRVT_Follow.mqh"

input double InpStart=1.0;        // Move the stop to the entry plus costs at this gain, in risks
input double InpDist=2.0;         // Follow this far behind the best price, in risks (0 = do not follow)
input double InpAtr=3.0;          // Risk of a trade without a stop: this many 15-minute ATR(14)
input bool   InpFirst=false;      // Give a trade without a stop one at that distance
input bool   InpPush=true;        // Messages to the MetaTrader app on the phone
input bool   InpJournal=true;     // Send every trade of the account to the private journal (allow WebRequest for the data address)
input datetime InpFrom=D'2026.12.27 01:00'; // Journal: only trades opened from here on (server time)

#define SYNC_URL "https://oqozdfzwddkagwmfheww.supabase.co/rest/v1/rpc/hand_sync"
#define SYNC_KEY "sb_publishable_M05WpOrOgGyn971AzaMJWw_TXRbMKWt"
#define SYNC_ROWS 30

CTrade   trade;
string   gNote="starting";
ulong    gTry[]; ulong gTryAt[];

string Key(ulong tk,string what) { return "HRVTF."+IntegerToString((long)tk)+"."+what; }
bool Demo() { return MQLInfoInteger(MQL_TESTER) || AccountInfoInteger(ACCOUNT_TRADE_MODE)==ACCOUNT_TRADE_MODE_DEMO; }
void Tell(string t) { Print(t); if(InpPush && TerminalInfoInteger(TERMINAL_NOTIFICATIONS_ENABLED)) SendNotification("HRVT Follow: "+t); }

//--- average true range of the last 14 closed 15-minute candles; 0 when there is no data
double Atr15(string sym)
  {
   MqlRates r[]; ArraySetAsSeries(r,false); if(CopyRates(sym,PERIOD_M15,1,15,r)!=15) return 0;
   double s=0; for(int i=1;i<15;i++) s+=MathMax(r[i].high,r[i-1].close)-MathMin(r[i].low,r[i-1].close);
   return s/14;
  }
//--- what the trade costs, as a distance in price: commission in and out, financing so far, and the spread
double Costs(ulong tk,string sym,int side,double lots,double entry)
  {
   double money=-MathMin(0,PositionGetDouble(POSITION_SWAP)); long id=PositionGetInteger(POSITION_IDENTIFIER);
   if(HistorySelectByPosition(id)) for(int i=HistoryDealsTotal()-1;i>=0;i--)
     { ulong d=HistoryDealGetTicket(i); if(d!=0 && HistoryDealGetInteger(d,DEAL_ENTRY)==DEAL_ENTRY_IN) money+=2*MathAbs(HistoryDealGetDouble(d,DEAL_COMMISSION)); }
   double v=0,step=entry*0.001; if(!OrderCalcProfit(side>0 ? ORDER_TYPE_BUY : ORDER_TYPE_SELL,sym,lots,entry,entry+side*step,v) || v<=0) return -1;
   return 1.1*money/(v/step)+SymbolInfoDouble(sym,SYMBOL_ASK)-SymbolInfoDouble(sym,SYMBOL_BID);
  }
//--- one try per trade every five seconds
bool May(ulong tk)
  {
   int n=ArraySize(gTry); for(int i=0;i<n;i++) if(gTry[i]==tk) { if(GetTickCount64()-gTryAt[i]<5000) return false; gTryAt[i]=GetTickCount64(); return true; }
   if(n>200) { n=0; } ArrayResize(gTry,n+1); ArrayResize(gTryAt,n+1); gTry[n]=tk; gTryAt[n]=GetTickCount64(); return true;
  }
void Look()
  {
   if(!Demo()) { gNote="simulated accounts only: nothing is moved"; return; }
   if(!TerminalInfoInteger(TERMINAL_CONNECTED) && !MQLInfoInteger(MQL_TESTER)) { gNote="no connection. Stops stay at the broker."; return; }
   if(!TerminalInfoInteger(TERMINAL_TRADE_ALLOWED) || !MQLInfoInteger(MQL_TRADE_ALLOWED)) { gNote="Algo Trading is switched off: nothing is moved"; return; }
   string text=""; int hand=0;
   for(int i=PositionsTotal()-1;i>=0;i--)
     {
      ulong tk=PositionGetTicket(i); if(tk==0 || PositionGetInteger(POSITION_MAGIC)!=0) continue;
      hand++; string sym=PositionGetString(POSITION_SYMBOL); int dig=(int)SymbolInfoInteger(sym,SYMBOL_DIGITS),side=PositionGetInteger(POSITION_TYPE)==POSITION_TYPE_BUY ? 1 : -1;
      double entry=PositionGetDouble(POSITION_PRICE_OPEN),sl=PositionGetDouble(POSITION_SL),tp=PositionGetDouble(POSITION_TP),lots=PositionGetDouble(POSITION_VOLUME);
      double bid=SymbolInfoDouble(sym,SYMBOL_BID),ask=SymbolInfoDouble(sym,SYMBOL_ASK),price=side>0 ? bid : ask; if(bid<=0 || ask<bid) continue;
      if(!MQLInfoInteger(MQL_TESTER) && (long)TimeTradeServer()-(long)SymbolInfoInteger(sym,SYMBOL_TIME)>60) { text+="\n"+sym+": the quote is old, waiting"; continue; }
      //--- the first risk: the stop he set, or a distance from the market when there is none on the losing side
      if(!GlobalVariableCheck(Key(tk,"r")))
        {
         double a=InpAtr*Atr15(sym),d=sl>0 && side*(entry-sl)>0 ? MathAbs(entry-sl) : a; if(d<=0) { text+="\n"+sym+": no candles yet"; continue; }
         GlobalVariableSet(Key(tk,"r"),d); GlobalVariableSet(Key(tk,"best"),price); Print(sym," #",tk,": risk ",DoubleToString(d,dig),sl>0 ? " (your stop)" : " (from the market)");
        }
      //--- a stop he sets or moves further away later is his new risk (Dec 27: a sell was taken out because the first, tight stop still counted)
      double own=sl>0 ? side*(entry-sl) : 0; if(NewRisk(GlobalVariableGet(Key(tk,"r")),own))
        { GlobalVariableSet(Key(tk,"r"),own); Print(sym," #",tk,": risk ",DoubleToString(own,dig)," (your new stop)"); }
      double r=GlobalVariableGet(Key(tk,"r")),best=GlobalVariableGet(Key(tk,"best"));
      if(best<=0 || side*(price-best)>0) { best=price; GlobalVariableSet(Key(tk,"best"),best); }
      double tick=SymbolInfoDouble(sym,SYMBOL_TRADE_TICK_SIZE),pt=SymbolInfoDouble(sym,SYMBOL_POINT); if(tick<=0) tick=pt;
      double gap=(MathMax((double)SymbolInfoInteger(sym,SYMBOL_TRADE_STOPS_LEVEL),(double)SymbolInfoInteger(sym,SYMBOL_TRADE_FREEZE_LEVEL))+1)*pt+(ask-bid);
      double be=Costs(tk,sym,side,lots,entry); if(be<0) { text+="\n"+sym+": the costs cannot be read, waiting"; continue; }
      if(!PositionSelectByTicket(tk)) continue;                  // the history call above may have changed the selection
      double want=NextStop(side,entry,r,best,price,sl,be,InpStart,InpDist,gap); bool first=false;
      if(want==0 && sl==0 && InpFirst && side*(best-entry)<InpStart*r) { double w=entry-side*r; if(side*(price-w)>=gap) { want=w; first=true; } }
      text+=StringFormat("\n%s %s %.2f: stop %s, moves at %s",sym,side>0 ? "buy" : "sell",lots,sl>0 ? DoubleToString(sl,dig) : "NONE",DoubleToString(side*(best-entry)>=InpStart*r ? best+side*0.1*r : entry+side*InpStart*r,dig));
      if(want==0) continue;
      want=side>0 ? MathFloor(want/tick)*tick : MathCeil(want/tick)*tick; want=NormalizeDouble(want,dig);
      if(sl>0 && side*(want-sl)<=0) continue;
      if(!May(tk)) continue;
      if(trade.PositionModify(tk,want,tp) && (trade.ResultRetcode()==TRADE_RETCODE_DONE || trade.ResultRetcode()==TRADE_RETCODE_PLACED))
         Tell(StringFormat("%s %s %.2f: stop %s to %s%s",sym,side>0 ? "buy" : "sell",lots,first ? "set" : "moved",DoubleToString(want,dig),first ? "" : (side*(want-entry)>0 ? " (in profit after costs)" : "")));
      else Print(sym," #",tk,": the stop could not be moved, trying again: ",trade.ResultRetcodeDescription());
     }
   gNote=hand==0 ? "no trade opened by hand" : IntegerToString(hand)+" trade(s) opened by hand"+text;
  }
//--- the journal: one row per position, opened by hand (magic 0) or by a robot, built from its deals; sent when something in it changed
struct Row { long id; string sym; int side; double lots,out,vol,in,pnl,fee,swap,sl,tp; datetime open,close; long magic; };
long   gSentId[]; string gSent[]; ulong gNext=0,gBeat=0; bool gDown=false; string gSync="journal: waiting";
string Num(double v,int d) { return DoubleToString(v,d); }
long   Utc(datetime t) { return (long)t-(long)(MathRound((double)(TimeTradeServer()-TimeGMT())/1800)*1800); }
int    Known(long id) { for(int i=ArraySize(gSentId)-1;i>=0;i--) if(gSentId[i]==id) return i; return -1; }
//--- the broker's own price of the markets he looks at, so that the chart of the journal shows the same number (Dec 28, Ádám: "nem is mutatja jól az árat")
string Quotes()
  {
   string s[]; int n=0; string want[]={"XAUUSD","BTCUSD",""}; want[2]=_Symbol;
   for(int i=0;i<3+PositionsTotal() && n<10;i++)
     {
      string x=i<3 ? want[i] : PositionGetSymbol(i-3); bool had=x==""; for(int j=0;j<n;j++) if(s[j]==x) had=true;
      if(!had && SymbolInfoInteger(x,SYMBOL_SELECT)!=0) { ArrayResize(s,n+1); s[n++]=x; }
     }
   string o=""; for(int i=0;i<n;i++) { double b=SymbolInfoDouble(s[i],SYMBOL_BID),a=SymbolInfoDouble(s[i],SYMBOL_ASK); long age=(long)TimeTradeServer()-SymbolInfoInteger(s[i],SYMBOL_TIME); if(b>0 && a>0 && age<10) o+=(o=="" ? "" : ",")+"\""+s[i]+"\":"+DoubleToString((a+b)/2,(int)SymbolInfoInteger(s[i],SYMBOL_DIGITS)+1); }
   return o;
  }
void Journal()
  {
   if(!InpJournal || MQLInfoInteger(MQL_TESTER)) { gSync="journal: off"; return; }
   if(!TerminalInfoInteger(TERMINAL_CONNECTED) || GetTickCount64()<gNext) return;
   gNext=GetTickCount64()+2000; datetime from=InpFrom; if(GlobalVariableCheck("HRVT_J_from")) from=(datetime)MathMin((double)from,GlobalVariableGet("HRVT_J_from"));
   for(int i=PositionsTotal()-1;i>=0;i--)                                       // a trade still open when the journal starts belongs in it too
     { ulong tk=PositionGetTicket(i); if(tk==0) continue; datetime t=(datetime)PositionGetInteger(POSITION_TIME)-1; if(t<from) { from=t; GlobalVariableSet("HRVT_J_from",(double)t); } }
   if(!HistorySelect(from,TimeTradeServer()+86400)) return;
   Row a[]; int n=0;
   for(int i=0;i<HistoryDealsTotal();i++)
     {
      ulong d=HistoryDealGetTicket(i); if(d==0) continue; long ty=HistoryDealGetInteger(d,DEAL_TYPE); if(ty!=DEAL_TYPE_BUY && ty!=DEAL_TYPE_SELL) continue;
      long id=HistoryDealGetInteger(d,DEAL_POSITION_ID),en=HistoryDealGetInteger(d,DEAL_ENTRY); int k=-1; for(int j=n-1;j>=0;j--) if(a[j].id==id) { k=j; break; }
      if(k<0)
        {
         if(en!=DEAL_ENTRY_IN) continue;                                        // opened before the start
         ArrayResize(a,n+1,64); k=n++; a[k].id=id; a[k].sym=HistoryDealGetString(d,DEAL_SYMBOL); a[k].side=ty==DEAL_TYPE_BUY ? 1 : -1; a[k].open=(datetime)HistoryDealGetInteger(d,DEAL_TIME); a[k].close=0;
         a[k].magic=HistoryDealGetInteger(d,DEAL_MAGIC); a[k].lots=0; a[k].out=0; a[k].vol=0; a[k].in=0; a[k].pnl=0; a[k].fee=0; a[k].swap=0; a[k].sl=0; a[k].tp=0;
        }
      double v=HistoryDealGetDouble(d,DEAL_VOLUME),p=HistoryDealGetDouble(d,DEAL_PRICE); if(v<=0) continue;
      a[k].pnl+=HistoryDealGetDouble(d,DEAL_PROFIT); a[k].fee+=HistoryDealGetDouble(d,DEAL_COMMISSION)+HistoryDealGetDouble(d,DEAL_FEE); a[k].swap+=HistoryDealGetDouble(d,DEAL_SWAP);
      if(en==DEAL_ENTRY_IN) { a[k].in=(a[k].in*a[k].lots+p*v)/(a[k].lots+v); a[k].lots+=v; }
      else { a[k].out=(a[k].out*a[k].vol+p*v)/(a[k].vol+v); a[k].vol+=v; a[k].close=(datetime)HistoryDealGetInteger(d,DEAL_TIME); }
      double s=HistoryDealGetDouble(d,DEAL_SL),t=HistoryDealGetDouble(d,DEAL_TP); if(s>0) a[k].sl=s; if(t>0) a[k].tp=t;   // the last stop and target it had
     }
   string rows=""; long ids[]; string now[]; int c=0;
   for(int i=0;i<n && c<SYNC_ROWS;i++)
     {
      bool done=a[i].vol>=a[i].lots-0.0000001;
      if(!done && PositionSelectByTicket((ulong)a[i].id)) { a[i].sl=PositionGetDouble(POSITION_SL); a[i].tp=PositionGetDouble(POSITION_TP); }
      string r="{\"id\":"+IntegerToString(a[i].id)+",\"sym\":\""+a[i].sym+"\",\"side\":\""+(a[i].side>0 ? "buy" : "sell")+"\",\"open\":"+IntegerToString(Utc(a[i].open))+",\"close\":"+IntegerToString(done ? Utc(a[i].close) : 0)+
               ",\"lots\":"+Num(a[i].lots,2)+",\"in\":"+Num(a[i].in,5)+(a[i].vol>0 ? ",\"out\":"+Num(a[i].out,5) : "")+(a[i].sl>0 ? ",\"sl\":"+Num(a[i].sl,5) : "")+(a[i].tp>0 ? ",\"tp\":"+Num(a[i].tp,5) : "")+
               ",\"pnl\":"+Num(a[i].pnl,2)+",\"fee\":"+Num(a[i].fee,2)+",\"swap\":"+Num(a[i].swap,2)+",\"magic\":"+IntegerToString(a[i].magic)+"}";
      int k=Known(a[i].id); if(k>=0 && gSent[k]==r) continue;
      ArrayResize(ids,c+1); ArrayResize(now,c+1); ids[c]=a[i].id; now[c]=r; rows+=(c>0 ? "," : "")+r; c++;
     }
   string px=Quotes(); if(c==0 && gBeat>0 && GetTickCount64()-gBeat<(ulong)(PositionsTotal()>0 || px!="" ? 1900 : 60000)) return;   // nothing new: a sign of life every minute; while a trade is open the equity goes every two seconds (Dec 28, Ádám: "minden valós időben")
   string j="{\"p\":{\"login\":"+IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN))+",\"cur\":\""+AccountInfoString(ACCOUNT_CURRENCY)+"\",\"balance\":"+Num(AccountInfoDouble(ACCOUNT_BALANCE),2)+",\"equity\":"+Num(AccountInfoDouble(ACCOUNT_EQUITY),2)+(px=="" ? "" : ",\"px\":{"+px+"}")+",\"rows\":["+rows+"]}}";
   char post[],res[]; string head; int len=StringToCharArray(j,post,0,WHOLE_ARRAY,CP_UTF8); if(len>0) ArrayResize(post,len-1);
   ResetLastError(); int code=WebRequest("POST",SYNC_URL,"apikey: "+SYNC_KEY+"\r\nContent-Type: application/json\r\n",2000,post,res,head); int e=GetLastError(); string back=CharArrayToString(res);
   if(code==200 && StringFind(back,"\"ok\"")>=0)
     {
      for(int i=0;i<c;i++) { int k=Known(ids[i]); if(k<0) { k=ArraySize(gSentId); ArrayResize(gSentId,k+1); ArrayResize(gSent,k+1); gSentId[k]=ids[i]; } gSent[k]=now[i]; }
      gDown=false; if(gBeat==0) Print("journal: connected"); gBeat=GetTickCount64(); gSync="journal: connected"; return;
     }
   gDown=true; gNext=GetTickCount64()+20000; string was=gSync;                  // no answer: the request holds up this program, so it rests for 20 seconds and the stops are looked after
   gSync=code==-1 && (e==4014 || e==4060) ? "journal: allow WebRequest for the data address in Tools, Options, Expert Advisors" : code==200 ? "journal: refused, "+back : StringFormat("journal: no connection right now (%d/%d)",code,e);
   if(was!=gSync) Print(gSync);
  }
//--- forget closed trades
void Sweep()
  {
   for(int i=GlobalVariablesTotal()-1;i>=0;i--)
     { string n=GlobalVariableName(i); if(StringFind(n,"HRVTF.")!=0) continue; string p[]; if(StringSplit(n,'.',p)!=3) continue; if(TimeCurrent()-GlobalVariableTime(n)>7*86400 && !PositionSelectByTicket((ulong)StringToInteger(p[1]))) GlobalVariableDel(n); }
  }
int OnInit()
  {
   if(!Demo()) { Alert("HRVT Follow starts on simulated accounts only."); return INIT_FAILED; }
   if(InpStart<=0 || InpDist<0 || InpAtr<=0) { Alert("HRVT Follow: the settings are out of range."); return INIT_PARAMETERS_INCORRECT; }
   EventSetTimer(1); Sweep(); Print("HRVT Follow 1.16 started: costs covered at ",DoubleToString(InpStart,1)," risk, then ",DoubleToString(InpDist,1)," behind the best price"); return INIT_SUCCEEDED;
  }
void OnDeinit(const int reason) { EventKillTimer(); Comment(""); }
void OnTick() { Look(); }
void OnTrade() { if(!gDown) gNext=0; }                                          // an opening, a closing or a moved stop goes out with the next second
void OnTimer() { Look(); Journal(); Comment("HRVT Follow 1.16: ",gNote,"\n",gSync); }
