
// Throwaway ray tracer for the design sketch: a 1 m height field plus boxes and pipes.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <dispatch/dispatch.h>
#define N 500
#define BN 250
typedef struct{float x,y,z;}V; typedef struct{float f[16];}P;
static float *T,*G; static unsigned char *S,*L; static P*pr; static int np; static int *bs,*bi; static float pmax=0; static float*ylo,*yhi;
static inline V v(float x,float y,float z){V a={x,y,z};return a;}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline V cross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline V nrm(V a){return mul(a,1/sqrtf(dot(a,a)));}
typedef struct{float t;V n;int kind;int cell;int prev;int prim;float u,w;}Hit; // kind 0 none 1 side 2 top 3 prim
static int box(const P*p,V o,V d,float tm,Hit*h,int id){
 float c=cosf(p->f[7]),s=sinf(p->f[7]); float ox=o.x-p->f[1],oy=o.y-p->f[2],oz=o.z-p->f[3];
 float lo[3]={ox*c+oz*s,oy,-ox*s+oz*c},ld[3]={d.x*c+d.z*s,d.y,-d.x*s+d.z*c}; float t0=-1e9,t1=1e9;int ax=0;
 for(int i=0;i<3;i++){float hs=p->f[4+i]; if(fabsf(ld[i])<1e-7f){if(fabsf(lo[i])>hs)return 0;continue;}
  float a=(-hs-lo[i])/ld[i],b=(hs-lo[i])/ld[i]; if(a>b){float q=a;a=b;b=q;} if(a>t0){t0=a;ax=i;} if(b<t1)t1=b;}
 if(t0>t1||t0<1e-3f||t0>=tm)return 0; float q[3]={lo[0]+ld[0]*t0,lo[1]+ld[1]*t0,lo[2]+ld[2]*t0};
 if((int)p->f[11]==3){float a=q[0]/p->f[4],b=q[1]/p->f[5]; if(a*a+b*b>1)return 0;}
 float n[3]={0,0,0}; n[ax]=ld[ax]>0?-1:1; h->t=t0;h->n=v(n[0]*c-n[2]*s,n[1],n[0]*s+n[2]*c);h->kind=3;h->prim=id;h->prev=ax;h->u=ax==0?q[2]:q[0];h->w=q[1]+p->f[5];return 1;}
static int cyl(const P*p,V o,V d,float tm,Hit*h,int id){
 V a=v(p->f[1],p->f[2],p->f[3]),b=v(p->f[4],p->f[5],p->f[6]); float r=p->f[7]; V ba=add(b,mul(a,-1)),oa=add(o,mul(a,-1));
 float baba=dot(ba,ba),bard=dot(ba,d),baoa=dot(ba,oa),rdoa=dot(d,oa),oaoa=dot(oa,oa); float A=baba-bard*bard,B=baba*rdoa-baoa*bard,C=baba*oaoa-baoa*baoa-r*r*baba,H=B*B-A*C;
 if(H>=0&&A>1e-9f){float t=(-B-sqrtf(H))/A,y=baoa+t*bard; if(y>0&&y<baba&&t>1e-3f&&t<tm){V q=add(oa,mul(d,t));h->n=nrm(add(q,mul(ba,-y/baba)));h->t=t;h->kind=3;h->prim=id;h->w=y/baba;h->u=0;return 1;}}
 for(int e=0;e<2;e++){V c=e?b:a;V oc=add(o,mul(c,-1));float bb=dot(d,oc),cc=dot(oc,oc)-r*r,hh=bb*bb-cc;if(hh>0){float t=-bb-sqrtf(hh);if(t>1e-3f&&t<tm){tm=t;h->n=nrm(add(oc,mul(d,t)));h->t=t;h->kind=3;h->prim=id;h->w=e;h->u=0;return 1;}}}
 return 0;}
static int trace(V o,V d,float tmax,Hit*h,int any){
 h->kind=0;h->t=tmax; float px=o.x+250,pz=o.z+250; float t=0;
 if(px<0||px>=N||pz<0||pz>=N)return 0;
 int i=(int)px,k=(int)pz,si=d.x>0?1:-1,sk=d.z>0?1:-1; float dx=fabsf(d.x)<1e-8f?1e9f:1/fabsf(d.x),dz=fabsf(d.z)<1e-8f?1e9f:1/fabsf(d.z);
 float hl=sqrtf(d.x*d.x+d.z*d.z),bt=hl<1e-6f?1e9f:2.9f/hl; float tx=fabsf(d.x)<1e-8f?1e9f:(d.x>0?(i+1-px):(px-i))*dx,tz=fabsf(d.z)<1e-8f?1e9f:(d.z>0?(k+1-pz):(pz-k))*dz; int ax=-1,prev=k*N+i,lb=-1;
 for(;;){ int c=k*N+i; int b=(k>>1)*BN+(i>>1);
  if(b!=lb){lb=b; float ya=o.y+d.y*t,yb=o.y+d.y*fminf(t+bt,1e4f); if(ya>yb){float z=ya;ya=yb;yb=z;} for(int q=bs[b];q<bs[b+1];q++){int id=bi[q]; if(ylo[id]>yb||yhi[id]<ya)continue; const P*p=pr+id; int g=p->f[0]==0?box(p,o,d,h->t,h,id):cyl(p,o,d,h->t,h,id); if(g&&any)return 1;}}
  if(h->kind==3&&h->t<t)return 1;
  float y0=o.y+d.y*t,tn=tx<tz?tx:tz,y1=o.y+d.y*tn,tp=T[c];
  if(y0<tp&&ax>=0){ if(t<h->t){h->kind=1;h->t=t;h->n=ax==0?v(-si,0,0):v(0,0,-sk);h->cell=c;h->prev=prev;} return 1;}
  if(y1<tp&&d.y<0){ float tt=(tp-o.y)/d.y; if(tt<h->t&&tt>1e-3f){h->kind=2;h->t=tt;h->n=v(0,1,0);h->cell=c;h->prev=c;} if(h->kind)return 1;}
  t=tn; if(t>h->t)return h->kind!=0; if(t>tmax)return h->kind!=0; if(d.y>0&&y1>505&&y1>pmax)return h->kind!=0; prev=c;
  if(tx<tz){tx+=dx;i+=si;ax=0;if(i<0||i>=N)return h->kind!=0;} else {tz+=dz;k+=sk;ax=2;if(k<0||k>=N)return h->kind!=0;}
 }}
static inline float hs(int a,int b,int c){unsigned h=a*374761393u+b*668265263u+c*2147483647u;h=(h^(h>>13))*1274126177u;return ((h^(h>>16))&0xffff)/65535.f;}
static V SUN; static float FOG=330;
static V shade(V o,V d,int px,int py,int*sky){ Hit h; V sk; { float u=fmaxf(d.y,0); sk=v(.72f-.36f*u,.83f-.26f*u,.93f-.09f*u);} 
 if(!trace(o,d,900,&h,0)){*sky=1;return sk;} *sky=0;
 V p=add(o,mul(d,h.t)); V b; float em=0;
 if(h.kind==3){const P*q=pr+h.prim;int m=(int)q->f[11];b=v(q->f[8],q->f[9],q->f[10]); em=q->f[12];
  if(m==1){ float hh=h.w; float s=fmodf(hh,3.f); if(fabsf(h.n.y)<.5f&&s>.9f&&s<2.4f&&fmodf(fabsf(h.u)+50,2.2f)>.5f){b=hs((int)(h.u/2.2f+50),(int)(hh/3),h.prim)>.6f?v(.95f,.78f,.46f):v(.16f,.18f,.2f); if(b.x>.5f)em=.55f;} }
  if(m==2&&fabsf(h.n.y)<.5f){ float s=fmodf(h.w,3.f); if(s>.6f&&s<2.6f){ float a=fmodf(fabsf(h.u)+50,1.5f); if(a<.14f)b=v(.50f,.15f,.11f); else if(s<1.25f)b=v(.26f,.30f,.31f); else {float q2=hs((int)((h.u+50)/1.5f),h.prim,3); b=q2>.35f?v(.95f,.72f,.40f):v(.22f,.27f,.30f);em=q2>.35f?.4f:0; if(hs((int)((h.u+50)/.5f),h.prim,8)>.72f&&s<2.2f){b=v(.14f,.12f,.14f);em=0;}} } }
  if(m==3){float dx=h.u/q->f[4],dy=(h.w-q->f[5])/q->f[5],rr=sqrtf(dx*dx+dy*dy),an=atan2f(dy,dx); if(q->f[4]<6){ if(rr>.78f&&rr<.92f&&fmodf(an+10,.3142f)<.07f)b=v(.15f,.12f,.1f); if(rr<.75f&&fabsf(sinf(an-.7f))*rr<.035f&&cosf(an-.7f)>0)b=v(.65f,.12f,.08f);} }
  if(m==4){ if(fmodf(fabsf(h.u)+50,1.2f)<.6f)b=mul(b,.8f);}
  if(m>=5&&m<=7&&h.prev!=1){ float hu=h.prev==0?q->f[6]:q->f[4],W2=2*hu,H2=2*q->f[5],uu=h.u+hu,ww=h.w; 
   if(m==5){ int vert=H2>W2; float sml=vert?W2:H2,lng=vert?H2:W2; int nc=(int)fmaxf(1,roundf(lng/sml)); float cl=lng/nc,ll=vert?H2-ww:uu,ss=vert?uu:ww; int id=(int)(ll/cl); float a=(ll-id*cl)/cl,c2=ss/sml; if(vert){float z=a;a=c2;c2=1-z;} V col=b; b=mul(col,.16f);em=.10f;
     if(uu<.07f||ww<.07f||W2-uu<.07f||H2-ww<.07f){b=col;em=.9f;} else if(a>.16f&&a<.84f&&c2>.14f&&c2<.86f){ int gx=(int)((a-.16f)/.68f*7),gy=(int)((c2-.14f)/.72f*7); int on=(gy%2==0&&hs(gy,id*31+h.prim,3)>.30f&&hs(gx/2,gy,h.prim+id)>.18f)||(gx%3==0&&hs(gx,id*17+h.prim,5)>.35f&&hs(gx,gy/2,h.prim+id*3)>.2f); if(on){b=col;em=1.f;} } }
   if(m==6){ float a=uu/W2,c2=ww/H2; b=v(.10f+.75f*c2*hs(h.prim,1,1),.18f+.45f*a,.50f+.4f*(1-c2)); float fx=(a-.55f)/.20f,fy=(c2-.52f)/.30f; float rr=fx*fx+fy*fy; if(rr<1)b=v(.95f,.72f-.2f*fy*0,.66f); if(rr<1.5f&&fy>.35f)b=v(.12f,.10f,.22f); if(rr<1&&fabsf(fy-.12f)<.07f&&fabsf(fx)<.7f)b=v(.2f,1.f,.95f); if(c2<.12f)b=v(.95f,.25f,.55f); if(fmodf(ww,.24f)<.05f)b=mul(b,.7f); em=.75f; }
   if(m==7){ float a=fmodf(uu,1.1f),c2=fmodf(ww,.62f); b=v(.98f,.74f,.38f); em=.62f; if(c2<.09f||a<.07f){b=v(.45f,.24f,.13f);em=.1f;} else { float z=hs((int)(uu/.28f),(int)(ww/.62f),h.prim); if(z<.45f&&c2<.40f){b=z<.15f?v(.75f,.22f,.16f):z<.3f?v(.24f,.50f,.45f):v(.85f,.82f,.70f);em=.35f;} } } } }
 else { int c=h.cell; float r=L[c]/255.f; int s=S[c];
  if(h.kind==2){ if(s==0){b=v(.44f+.1f*r,.43f+.08f*r,.40f+.08f*r); float a=fmodf(p.x+250,2.f),e=fmodf(p.z+250,2.f); if(a<.08f||e<.08f)b=mul(b,.9f);} else { b=s==2?v(.60f,.54f,.45f):v(.55f,.51f,.45f); float a=fmodf(p.x+250,2.f),e=fmodf(p.z+250,2.f); if(a<.06f||e<.06f)b=mul(b,.86f);} }
  else { float base=T[h.prev]; int front=S[h.prev]!=0; float y=p.y-base; float u=h.n.x!=0?p.z:p.x; 
   int id=L[c]; float a1=hs(id,1,7),a2=hs(id,2,9),a3=hs(id,3,11),a4=hs(id,4,5);
   static const float C[14][3]={{.66f,.60f,.50f},{.55f,.52f,.47f},{.52f,.60f,.55f},{.72f,.52f,.42f},{.48f,.54f,.58f},{.60f,.44f,.36f},{.47f,.46f,.42f},{.72f,.69f,.60f},{.68f,.55f,.52f},{.42f,.50f,.48f},{.74f,.62f,.40f},{.56f,.36f,.30f},{.60f,.64f,.62f},{.64f,.50f,.34f}};
   int hue=(int)(a3*13.99f); b=v(C[hue][0],C[hue][1],C[hue][2]);
   float sh=2.8f+.2f*(int)(a1*3.99f),yl=p.y+a4*sh; int st=(int)floorf(yl/sh); float f=yl-st*sh; int sty=(int)(a2*7.99f);
   static const float PT[8]={2.4f,3.2f,1.7f,2.8f,2.3f,2.6f,2.0f,3.6f},WW[8]={1.4f,2.5f,.85f,2.1f,1.2f,1.3f,1.25f,3.1f},WL[8]={.95f,1.0f,.6f,.6f,.9f,1.0f,1.1f,.45f},WH[8]={2.35f,2.3f,2.45f,2.4f,2.3f,2.2f,2.25f,2.55f};
   float pt=PT[sty],uo=fabsf(u+a4*7)+500,uu=fmodf(uo,pt); int un=(int)(uo/pt); 
   if(p.y<G[c]-.05f){ b=v(.46f,.39f,.33f); if(fmodf(p.y+500,2.f)<.12f||fmodf(fabsf(u)+500+(((int)(p.y/2))&1)*1.5f,3.f)<.1f)b=mul(b,.75f); }
   else { 
     int shop=front&&y<3.4f; float gal=hs(st,id,77); int hi=!shop&&y>3.4f&&((front&&y<10.5f&&gal<.20f)||gal<.05f);
     if(shop||hi){ float us=fmodf(fabsf(u)+500+a1*3,hi?3.4f:4.6f); int ui=(int)((fabsf(u)+500+a1*3)/(hi?3.4f:4.6f)); float yy=hi?f:y,top=hi?sh-.45f:2.9f; float q=hs(ui,id,hi?st:3);
       if(us<.35f){b=v(.34f,.15f,.11f);} else if(yy>top){ b=q>.75f?v(.75f,.16f,.12f):q>.5f?v(.12f,.42f,.40f):q>.25f?v(.80f,.60f,.20f):v(.30f,.24f,.34f); em=.18f; if(fmodf(us,.5f)>.18f&&yy>top+.12f&&yy<top+.36f&&hs((int)(us/.5f),ui,id)>.3f){b=v(1.f,.90f,.66f);em=.7f;} }
       else { float w5=hi?3.4f:4.6f,sx=(us-.35f)/(w5-.35f),sy=yy/top; int kd=(int)(hs(ui,id,hi?st*7+1:11)*6.99f); float tw=hs(ui,id,12);
         if(kd<=1){ b=v(.96f,.70f+.12f*tw,.38f+.2f*tw);em=.48f; if(sy<.32f){b=v(.42f-.1f*tw,.24f+.1f*tw,.16f+.1f*tw);em=.05f;} else if(fmodf(yy,.62f)<.09f){b=mul(b,.45f);em=.15f;} else { float z=hs((int)(us/.3f),(int)(yy/.62f),ui*13+id); if(z<.4f&&fmodf(yy,.62f)<.42f){b=z<.13f?v(.72f,.22f,.16f):z<.26f?v(.22f,.46f,.42f):v(.86f,.84f,.74f);em=.25f;} } }
         else if(kd==2){ b=v(.46f,.27f,.15f);em=.16f; if(sy<.34f)b=v(.30f,.17f,.11f); if(sy>.62f&&sy<.76f&&fmodf(us,.9f)<.32f){b=v(1.f,.62f,.26f);em=1.f;} if(sy>.34f&&sy<.60f&&hs((int)(us/.45f),ui,id)>.55f)b=v(.16f,.12f,.12f); }
         else if(kd==3){ b=v(.40f,.74f,.74f);em=.42f; if(sy<.18f||sx<.04f||fabsf(sx-.5f)<.02f){b=v(.20f,.22f,.24f);em=0;} else if(sy<.72f&&fmodf(us,1.3f)<.36f){b=v(.20f+.6f*tw,.24f,.34f);em=.1f;} }
         else if(kd==4){ b=tw>.5f?v(.36f,.42f,.42f):v(.50f,.40f,.32f); if(fmodf(yy,.22f)<.05f)b=mul(b,.7f); if(sy>.25f&&sy<.55f&&sx>.25f&&sx<.75f&&hs((int)(us/.2f),(int)(yy/.2f),id)>.5f)b=v(.70f,.24f,.30f); }
         else if(kd==5){ b=v(.62f,.56f,.48f); if(sx>.30f&&sx<.72f&&sy<.86f){ b=v(.13f,.10f,.09f); float stp=fmodf(yy,.3f); if(stp<.07f)b=v(.5f,.36f,.2f); em=.05f; if(sy>.70f&&fabsf(sx-.5f)<.05f){b=v(1.f,.8f,.5f);em=1.f;} } }
         else { b=v(.88f,.88f,.80f);em=.38f; if(sy<.40f){b=v(.42f,.58f,.56f);em=.1f;if(fmodf(us,.3f)<.03f||fmodf(yy,.3f)<.03f)b=mul(b,.8f);} else if(hs((int)(us/.5f),(int)(yy/.5f),ui)>.6f){b=v(.36f,.40f,.44f);em=.05f;} } } }
     else { float pq=hs(un/2,st,id*3+1); if(pq<.13f){ static const float I[5][3]={{.34f,.50f,.56f},{.60f,.30f,.20f},{.38f,.52f,.36f},{.76f,.72f,.62f},{.70f,.52f,.26f}}; int z=(int)(hs(un/2,st,id*5+2)*4.99f); b=v(I[z][0],I[z][1],I[z][2]); if(fmodf(uo,.3f)<.05f)b=mul(b,.82f); }
       else { if(sty==4&&uu<.75f)b=v(b.x*.62f+.10f,b.y*.70f,b.z*.72f); if(sty==6&&f<.95f)b=mul(b,.72f); }
       float x0=(pt-WW[sty])/2; int win=f>WL[sty]&&f<fminf(WH[sty],sh-.25f)&&uu>x0&&uu<pt-x0; if(sty==5&&hs(un,(int)(a1*99),id)<.45f)win=0;
       if(f<.16f&&pq>=.13f)b=mul(b,.62f);
       else if(win){ float q=hs(un,st,id); V wb=b; if(q>.72f){ float w2=hs(un,st,id+9); b=w2>.8f?v(.60f,.85f,.88f):w2>.72f?v(.92f,.50f,.62f):v(.95f,.74f,.42f); em=.42f; if(hs(un,st,id+4)>.5f&&uu<pt*.5f){b=mul(b,.55f);em=.2f;} } else if(q>.60f){b=v(.62f,.58f,.50f);if(hs(un,st,5)>.5f)b=v(.50f,.30f,.28f);} else b=v(.15f,.19f,.22f);
         if((sty==3||hs(un,st,id+21)<.25f)&&(fmodf(uu,.28f)<.05f||fmodf(f,.4f)<.05f)){b=mul(wb,.5f);em=0;} if(sty==7||sty==1){float m2=fmodf(uu-x0,1.05f);if(m2<.07f){b=mul(wb,.6f);em=0;}} }
       else { float dr=hs((int)(uo/.7f),id,31); if(dr>.72f)b=mul(b,.80f+.16f*fminf(1,fmodf(yl,9.f)/9)); if(f>.35f&&f<.85f&&uu>x0&&uu<x0+.8f&&hs(un,st,id+33)>.66f){b=v(.74f,.75f,.72f);if(fmodf(uu,.2f)<.06f)b=mul(b,.6f);} } }
     if(T[c]-p.y<.45f)b=mul(b,.7f); } } }
 float warm=0; if(h.kind==2&&S[h.cell])warm=.20f; if(h.kind==1&&S[h.prev]){float y=p.y-T[h.prev]; warm=.24f*expf(-y/6);} if(h.kind==3)warm=.06f;
 float nl=dot(h.n,SUN); float sun=0; V q=add(p,mul(h.n,.03f)); if(nl>0){Hit g; if(!trace(q,SUN,900,&g,1))sun=nl;}
 float ao=0; int na=8; V tn=fabsf(h.n.y)>.5f?v(1,0,0):v(0,1,0),bt=cross(h.n,tn);
 for(int a=0;a<na;a++){ float r1=hs(px,py,a*2+1),r2=(a+hs(py,px,a*2+2))/na; float rr=sqrtf(r1),ph=6.2831853f*r2; V w=add(add(mul(tn,rr*cosf(ph)),mul(bt,rr*sinf(ph))),mul(h.n,sqrtf(1-r1))); Hit g; if(!trace(q,w,22,&g,1))ao+=1; else ao+=.25f*g.t/22; }
 ao/=na; V amb=v(.62f,.68f,.76f); V c=v(b.x*(sun*1.25f+amb.x*(.40f+.90f*ao)+warm*1.0f),b.y*(sun*1.12f+amb.y*(.40f+.90f*ao)+warm*.74f),b.z*(sun*.88f+amb.z*(.40f+.90f*ao)+warm*.42f));
 c=add(c,mul(b,em*.75f)); float fg=1-expf(-h.t/FOG); fg*=.93f; V hz=v(.66f,.76f,.86f); return add(mul(c,1-fg),mul(hz,fg)); }
int main(int ac,char**av){ int survey=!strcmp(av[3],"survey"); // data out w h ex ey ez lx ly lz fov
 FILE*f=fopen(av[1],"rb"); int n; T=malloc(4*N*N);G=malloc(4*N*N);S=malloc(N*N);L=malloc(N*N); fread(T,4,N*N,f);fread(G,4,N*N,f);fread(S,1,N*N,f);fread(L,1,N*N,f);fread(&n,4,1,f);np=n;pr=malloc(sizeof(P)*n);fread(pr,sizeof(P),n,f);fclose(f); ylo=malloc(4*n+4);yhi=malloc(4*n+4); for(int i=0;i<n;i++){float*a=pr[i].f; if(a[0]==0){ylo[i]=a[2]-a[5]-.01f;yhi[i]=a[2]+a[5]+.01f;}else{ylo[i]=fminf(a[2],a[5])-a[7]-.01f;yhi[i]=fmaxf(a[2],a[5])+a[7]+.01f;}}
 bs=calloc(BN*BN+1,4); for(int pass=0;pass<2;pass++){ static int*fill; if(pass){for(int i=0;i<BN*BN;i++)bs[i+1]+=bs[i];bi=malloc(4*(bs[BN*BN]+1));fill=malloc(4*BN*BN);memcpy(fill,bs,4*BN*BN);}
  for(int i=0;i<n;i++){float*a=pr[i].f;float x0,x1,z0,z1,ym; if(a[0]==0){float c=fabsf(cosf(a[7])),s=fabsf(sinf(a[7]));float hx=a[4]*c+a[6]*s,hz=a[4]*s+a[6]*c;x0=a[1]-hx;x1=a[1]+hx;z0=a[3]-hz;z1=a[3]+hz;ym=a[2]+a[5];}else{x0=fminf(a[1],a[4])-a[7];x1=fmaxf(a[1],a[4])+a[7];z0=fminf(a[3],a[6])-a[7];z1=fmaxf(a[3],a[6])+a[7];ym=fmaxf(a[2],a[5])+a[7];}
   if(ym>pmax)pmax=ym; int i0=(int)floorf((x0+250)/2),i1=(int)floorf((x1+250)/2),k0=(int)floorf((z0+250)/2),k1=(int)floorf((z1+250)/2); if(i0<0)i0=0;if(k0<0)k0=0;if(i1>=BN)i1=BN-1;if(k1>=BN)k1=BN-1;
   for(int k=k0;k<=k1;k++)for(int j=i0;j<=i1;j++){ if(pass)bi[fill[k*BN+j]++]=i; else bs[k*BN+j+1]++; } } }

 if(survey){ // data out survey eyes w h aspect-from-wh: writes cell, prev, kind, distance per ray
  FILE*q=fopen(av[4],"rb"); int m; fread(&m,4,1,q); float*E=malloc(m*28); fread(E,28,m,q); fclose(q); int w=atoi(av[5]),h=atoi(av[6]); float*O=malloc((size_t)m*w*h*16);
  dispatch_apply(m,dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^(size_t j){ float*e=E+j*7; V o=v(e[0],e[1],e[2]),fw=nrm(add(v(e[3],e[4],e[5]),mul(o,-1))),rt=nrm(cross(fw,v(0,1,0))),up=cross(rt,fw); float t=tanf(e[6]*M_PI/360);
   for(int y=0;y<h;y++)for(int x=0;x<w;x++){ V d=nrm(add(add(fw,mul(rt,((x+.5f)/w*2-1)*t*w/h)),mul(up,(1-(y+.5f)/h*2)*t))); Hit g; int k=trace(o,d,900,&g,0); float*z=O+(j*w*h+y*w+x)*4; z[0]=k?(g.kind==3?-2-g.prim:g.cell):-1; z[1]=k&&g.kind!=3?g.prev:-1; z[2]=k?g.kind:0; z[3]=k?g.t:-o.y*0-1; } });
  f=fopen(av[2],"wb"); fwrite(O,16,(size_t)m*w*h,f); fclose(f); return 0; }
 SUN=v(sinf(225*M_PI/180)*.5f,.8660254f,-cosf(225*M_PI/180)*.5f);
 int film=!strcmp(av[3],"film"); int w,h,nf=1,AA=3; float one[8],*E=one; 
 if(film){ FILE*q=fopen(av[4],"rb"); fread(&nf,4,1,q); E=malloc(nf*32); fread(E,32,nf,q); fclose(q); w=atoi(av[5]);h=atoi(av[6]);AA=atoi(av[7]); }
 else { w=atoi(av[3]);h=atoi(av[4]); for(int i=0;i<7;i++)one[i]=atof(av[5+i]); one[7]=ac>12?atof(av[12]):330; }
 unsigned char*im=malloc(w*h*3);
 for(int fr=0;fr<nf;fr++){ float*c0=E+fr*8; V e=v(c0[0],c0[1],c0[2]); FOG=c0[7]; V fw=nrm(add(v(c0[3],c0[4],c0[5]),mul(e,-1))),rt=nrm(cross(fw,v(0,1,0))),up=cross(rt,fw); float t=tanf(c0[6]*M_PI/360); long*skyc=calloc(h,sizeof(long));
  dispatch_apply(h,dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^(size_t y){ for(int x=0;x<w;x++){ V c=v(0,0,0); for(int a=0;a<AA*AA;a++){ float sx=((x+((a%AA)+.5f)/AA)/w*2-1)*t*w/h,sy=(1-(y+((a/AA)+.5f)/AA)/h*2)*t; V d=nrm(add(add(fw,mul(rt,sx)),mul(up,sy))); int s; c=add(c,shade(e,d,x*AA+a%AA,(int)y*AA+a/AA,&s)); if(a==0&&s)skyc[y]++; }
   c=mul(c,1.f/(AA*AA)); float g[3]={c.x,c.y,c.z}; for(int q=0;q<3;q++){float z=g[q]*1.16f; z=z/(1+.12f*z); z=powf(z<0?0:z,.86f); im[(y*w+x)*3+q]=z>1?255:(unsigned char)(z*255);} } });
  long sk=0; for(int y=0;y<h;y++)sk+=skyc[y]; free(skyc);
  if(film){ fwrite(im,1,w*h*3,stdout); fflush(stdout); if(fr%60==0)fprintf(stderr,"%d/%d\n",fr,nf); }
  else { f=fopen(av[2],"wb"); fprintf(f,"P6\n%d %d\n255\n",w,h); fwrite(im,1,w*h*3,f); fclose(f); printf("%s sky %.1f%%\n",av[2],100.*sk/(w*h)); } }
 return 0; }
