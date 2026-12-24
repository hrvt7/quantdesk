// HRVT_StreamCore.mqh compiled outside MT5: g++ -std=c++17 -o /tmp/stream mt5/test/stream.cpp && /tmp/stream
#include <string>
#include <vector>
#include <cmath>
#include <cstdio>
#include <cassert>
#include <cstdlib>
struct string : std::string { using std::string::string; string(){} string(const std::string&s):std::string(s){} };
template<class T> struct Arr { std::vector<T> v; T& operator[](int i){return v[i];} };
int StringLen(const string&s){return s.size();} int StringGetCharacter(const string&s,int i){return (unsigned char)s[i];}
void StringReplace(string&s,const char*a,const char*b){size_t p;while((p=s.find(a))!=std::string::npos)s.replace(p,1,b);}
int StringSplit(const string&s,char c,Arr<string>&o){o.v.clear();size_t a=0;for(;;){size_t p=s.find(c,a);o.v.push_back(string(s.substr(a,p==std::string::npos?p:p-a)));if(p==std::string::npos)break;a=p+1;}return o.v.size();}
long StringToInteger(const string&s){return atol(s.c_str());} double StringToDouble(const string&s){return atof(s.c_str());}
double MathAbs(double x){return fabs(x);}
template<class T> void ArrayResize(Arr<T>&a,int n){a.v.resize(n);}
#include "/tmp/core_cpp.h"
int main(){long now;Arr<Mirror> m;
 int n=ParseList("\"HRVT1|1798200000;ELO-a|buy|100|3661.7|3635.23|3705.94|1798199990|1|5.2;ELO-b|sell|50|3600|3610|3580|1798100000|0|;ELO-bad|buy|10|3600|3610|3650|1798199990|1|;short|row\"",now,m);
 assert(n==2&&now==1798200000&&m[0].side==1&&m[0].open&&m[0].hasGap&&fabs(m[0].gap-5.2)<1e-9&&m[1].side==-1&&!m[1].open&&!m[1].hasGap);
 assert(ParseList("{message: error}",now,m)==-1);assert(ParseList("",now,m)==-1);assert(ParseList("\"HRVT1|1798200000\"",now,m)==0);
 ParseList("HRVT1|1798200000;ELO-a|buy|100|3661.7|3635.23|3705.94|1798199990|1|5.2;ELO-s|sell|50|3600|3610|3580|1798199990|1|5",now,m);
 assert(WhyNot(m[0],now,3656.5,5.2,180)=="");assert(WhyNot(m[0],now+200,3656.5,5.2,180)!="");assert(WhyNot(m[0],now,3664,5.2,180)!="");assert(WhyNot(m[0],now,3634,5.2,180)!="");assert(WhyNot(m[0],now,3656.5,80,180)!="");
 assert(WhyNot(m[1],now,3595,5,180)=="");assert(WhyNot(m[1],now,3591,5,180)!="");assert(WhyNot(m[1],now,3604,5,180)!="");
 assert(IdHash("ELO-a")!=IdHash("ELO-b"));puts("ok");}
