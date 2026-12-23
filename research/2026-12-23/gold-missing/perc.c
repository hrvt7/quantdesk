// usage: t file.csv   see RULES.md. Shorts are run on mirrored prices.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define N 3700000
static double T[N],O[N],H[N],L[N],C[N];static int n;
typedef struct{double sum,s2,g,h1,h2;int k,w,n1,n2,tp;}S;
static double mid;static void add(S*s,double t,double r,double g,int tp){s->sum+=r;s->s2+=r*r;s->g+=g;s->k++;s->w+=r>0;s->tp+=tp;if(t<mid){s->h1+=r;s->n1++;}else{s->h2+=r;s->n2++;}}
static void pr(const char*nm,S*s){if(!s->k){printf("%-34s none\n",nm);return;}double m=s->sum/s->k,sd=sqrt(s->s2/s->k-m*m);printf("%-34s n=%6d net %+.3fR gross %+.3fR t=%+6.2f halves %+.3f/%+.3f win %2.0f%% target %2.0f%%\n",nm,s->k,m,s->g/s->k,m/(sd/sqrt(s->k)),s->h1/(s->n1?s->n1:1),s->h2/(s->n2?s->n2:1),100.*s->w/s->k,100.*s->tp/s->k);}
#define MK 0.00003
#define TK 0.00006
static double *bh,*bl,*bc,*bt;static int nb;static int *cl; // 15m bars; cl[i] = number of 15m bars closed at the close of minute i
static void build(){nb=0;for(int i=0;i<n;i++){long q=(long)T[i]/900*900;if(!nb||bt[nb-1]!=q){bt[nb]=q;bh[nb]=H[i];bl[nb]=L[i];nb++;}if(H[i]>bh[nb-1])bh[nb-1]=H[i];if(L[i]<bl[nb-1])bl[nb-1]=L[i];bc[nb-1]=C[i];cl[i]=((long)T[i]+60)%900==0?nb:nb-1;}}
typedef struct{double lo,hi,tgt;int be;}V;
static void A(V v,S*s){double sh=NAN,sl=NAN;int bias=0,done=0,armed=0,ta=0,ext=0;double gt[400],gb[400],gc[400];int ng=0;double h1=NAN;int h1i=0,busy=0;
 for(int i=10;i<n;i++){
  // first use what the last closed 15m bar already showed, then see whether this minute touches a gap
  if(bias>0)for(int g=0;g<ng;g++)if(L[i]<=gt[g]){if(!armed||1){armed=1;ta=i;ext=i;}gt[g]=gt[--ng];gb[g]=gb[ng];gc[g]=gc[ng];g--;}
  if(armed&&L[i]<L[ext])ext=i;
  if(armed&&i-ta>240)armed=0;
  int p=i-3;if(H[p]>H[p-1]&&H[p]>H[p-2]&&H[p]>H[p-3]&&H[p]>=H[p+1]&&H[p]>=H[p+2]&&H[p]>=H[p+3]){h1=H[p];h1i=p;}
  if(armed&&i>=busy&&C[i]>h1&&C[i-1]<=h1){double Lo=L[ext],Hi=Lo;for(int j=ext;j<=i;j++)if(H[j]>Hi)Hi=H[j];double best=0,m=0;for(int j=ext+2;j<=i;j++){double z=L[j]-H[j-2];if(z>best){best=z;m=(L[j]+H[j-2])/2;}}
   double ret=best>0?(Hi-m)/(Hi-Lo):-1;
   if(ret>=v.lo&&ret<=v.hi){double a=fabs(m),st=Lo-0.0001*a,risk=m-st,tp=m+v.tgt*risk;int f=-1;for(int j=i+1;j<n&&j<=i+60;j++)if(L[j]<=m){f=j;break;}
    if(f>0){double e=O[f]<m?O[f]:m;double x=NAN,fee=TK,stp=st;int j,hit=0;if(L[f]<=st){x=st;j=f;}else for(j=f+1;j<n;j++){if(L[j]<=stp){x=O[j]<stp?O[j]:stp;break;}if(H[j]>=tp){x=tp;fee=MK;hit=1;break;}if(v.be&&H[j]>=Hi)stp=e>stp?e:stp;if(j-f>=360){x=C[j];break;}}
     if(!isnan(x)){double g=(x-e)/risk,c=(MK*fabs(e)+fee*fabs(x))/risk;add(s,T[f],g-c,g,hit);busy=j+1;armed=0;}}
    else {busy=i+60;armed=0;}}}
  if(cl[i]>done&&cl[i]>8){int b=cl[i]-1;done=cl[i];int q=b-3;int uh=1,ul=1;for(int d=1;d<=3;d++){if(!(bh[q]>bh[q-d]&&bh[q]>=bh[q+d]))uh=0;if(!(bl[q]<bl[q-d]&&bl[q]<=bl[q+d]))ul=0;}if(uh)sh=bh[q];if(ul)sl=bl[q];
   if(bc[b]>sh)bias=1;else if(bc[b]<sl){bias=-1;armed=0;}
   for(int g=0;g<ng;g++)if(T[i]-gc[g]>86400||bl[b]<=gt[g]){gt[g]=gt[--ng];gb[g]=gb[ng];gc[g]=gc[ng];g--;}
   if(bl[b]>bh[b-2]&&ng<399){gt[ng]=bl[b];gb[ng]=bh[b-2];gc[ng++]=T[i];}}
 }}
static void B(double minr,S*s){double e20=C[0],e50=C[0],a=bc[0],b=bc[0],c=bc[0];int done=0,al=0,dn=0,busy=0;double q[3]={6.1,18.3,30.5},lv[3]={.618,.382,.17};
 for(int i=1;i<n;i++){double p20=e20,p50=e50;e20+=(C[i]-e20)*2/21;e50+=(C[i]-e50)*2/51;
  while(done<cl[i]){a+=(bc[done]-a)*2/21;b+=(bc[done]-b)*2/51;c+=(bc[done]-c)*2/201;done++;}al=done>600&&a>b&&b>c;
  if(p20>=p50&&e20<e50)dn=i;
  if(p20<=p50&&e20>e50&&al&&i>=busy&&dn>0){double Lo=L[dn];for(int j=dn;j<=i;j++)if(L[j]<Lo)Lo=L[j];double Hi=Lo;for(int j=dn;j<=i;j++)if(H[j]>Hi)Hi=H[j];
   int f=-1;double lim=0;for(int j=i+1;j<n&&j<=i+240;j++){lim=Lo+.618*(Hi-Lo);if(C[j-1]>lim&&L[j]<=lim){f=j;break;}if(L[j]<Lo)break;if(H[j]>Hi)Hi=H[j];}
   if(f<0||(Hi-Lo)<minr*fabs(lim))continue;double R=Hi-Lo,st=Lo-.05*R,full=0;for(int k=0;k<3;k++)full+=q[k]*(lv[k]+.05)*R;double qs=0,cs=0,fee=0,tp=Lo+1.272*R;int k=0,j,hit=0;double x=NAN,xf=TK;
   for(j=f;j<n;j++){while(k<3&&L[j]<=Lo+lv[k]*R){double e=Lo+lv[k]*R;qs+=q[k];cs+=q[k]*e;fee+=MK*fabs(e)*q[k];k++;if(k>1)tp=cs/qs+(k==2?.175:.212)*full/qs;}
    if(L[j]<=st){x=O[j]<st?O[j]:st;break;}if(j>f&&H[j]>=tp){x=tp;xf=MK;hit=1;break;}if(j-f>1440){x=C[j];break;}}
   if(!isnan(x)){double g=(x*qs-cs)/full;add(s,T[f],g-(fee+xf*fabs(x)*qs)/full,g,hit);busy=j+1;}}}}
int main(int c,char**v){FILE*f=fopen(v[1],"r");double t;while(fscanf(f,"%lf,%lf,%lf,%lf,%lf",&t,O+n,H+n,L+n,C+n)==5)T[n++]=t/1000;bh=malloc(8*N/10);bl=malloc(8*N/10);bc=malloc(8*N/10);bt=malloc(8*N/10);cl=malloc(4*N);mid=(T[0]+T[n-1])/2;
 V vs[]={{.382,.786,2,0},{.5,.618,2,0},{.382,.786,1,0},{.382,.786,3,0},{.382,.786,2,1},{.382,.786,5,1}};const char*nm[]={"A main 2R","A strict 50-61.8% 2R","A 1R","A 3R","A 2R break-even","A 5R break-even"};S a[6]={0},bb[2]={0};
 for(int s=0;s<2;s++){build();for(int k=0;k<6;k++)A(vs[k],a+k);B(0,bb);B(.005,bb+1);if(!s)for(int i=0;i<n;i++){O[i]=-O[i];C[i]=-C[i];double h=H[i];H[i]=-L[i];L[i]=-h;}}
 printf("== %s\n",v[1]);for(int k=0;k<6;k++)pr(nm[k],a+k);pr("B ladder, all",bb);pr("B ladder, range > 0.5%",bb+1);}
