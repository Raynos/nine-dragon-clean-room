#include <cstdio>
#include <vector>
#include <cmath>
#include <algorithm>
#include <cstdint>
#include <fstream>
#include <iostream>
using namespace std;
struct V {float x,y,z; V operator+(V b) const{return{x+b.x,y+b.y,z+b.z};} V operator-(V b) const{return{x-b.x,y-b.y,z-b.z};} V operator*(float k)const{return{x*k,y*k,z*k};} };
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};} V unit(V a){float d=sqrt(dot(a,a));return d>1e-9?a*(1/d):V{0,1,0};}
struct Tri{V a,b,c,col;uint32_t type;}; struct Q{float x,y,z;};
float edge(Q a,Q b,float x,float y){return (x-a.x)*(b.y-a.y)-(y-a.y)*(b.x-a.x);}
float clamp(float x,float a,float b){return min(b,max(a,x));}
int main(int argc,char**argv){
 if(argc<12)return 1;const char *in=argv[1],*out=argv[2];int W=atoi(argv[3]),H=atoi(argv[4]);V eye{float(atof(argv[5])),float(atof(argv[6])),float(atof(argv[7]))},target{float(atof(argv[8])),float(atof(argv[9])),float(atof(argv[10]))};float fov=atof(argv[11]);V F=unit(target-eye),R=unit(cross(F,{0,1,0})),U=unit(cross(R,F)),sun=unit({-.45,.7,.55});float focal=H*.5/tan(fov*0.00872664626);
 ifstream s(in,ios::binary);uint32_t n;s.read((char*)&n,4);vector<Tri> tt(n);s.read((char*)tt.data(),n*sizeof(Tri));if(!s){cerr<<"input "<<n<<" error\n";return 1;}
 vector<float> depth(W*H,1e10f);vector<unsigned char> rgb(W*H*3);vector<uint8_t> owner(W*H,0);
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){float t=y/float(H);size_t i=(y*W+x)*3;rgb[i]=uint8_t(41+33*t);rgb[i+1]=uint8_t(53+24*t);rgb[i+2]=uint8_t(60+19*t);}
 auto q=[&](V a)->Q{V d=a-eye;float z=dot(d,F);return{W*.5+dot(d,R)*focal/z,H*.5-dot(d,U)*focal/z,z};};
 for(auto &t:tt){Q a=q(t.a),b=q(t.b),c=q(t.c);if(min({a.z,b.z,c.z})<.5f)continue;float A=edge(a,b,c.x,c.y);if(abs(A)<1e-6)continue;int x0=max(0,int(floor(min({a.x,b.x,c.x})))),x1=min(W-1,int(ceil(max({a.x,b.x,c.x}))));int y0=max(0,int(floor(min({a.y,b.y,c.y})))),y1=min(H-1,int(ceil(max({a.y,b.y,c.y}))));if(x0>x1||y0>y1)continue;
 V normal=unit(cross(t.b-t.a,t.c-t.a));if(dot(normal,eye-t.a)<0)normal=normal*(-1);float light=.64f+.42f*max(0.f,dot(normal,sun)); if(t.type==2) light=1.12f;
 for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float u=edge(b,c,x+.5f,y+.5f)/A,v=edge(c,a,x+.5f,y+.5f)/A,w=1-u-v;if(min({u,v,w})<-.00002f)continue;float iz=u/a.z+v/b.z+w/c.z,z=1/iz;size_t i=size_t(y)*W+x;if(z>=depth[i])continue;depth[i]=z;owner[i]=t.type;
 V at=(t.a*(u/a.z)+t.b*(v/b.z)+t.c*(w/c.z))*z;float tone=1;
 if(t.type==1){
 float stripes=.77f+.14f*sin(at.y*.3f+sin(at.z*.12f+at.x*.11f)*1.6f)+.08f*sin(at.y*1.8f+sin(at.x*.66f)*1.2f);
 float grains=.94f+.06f*sin(at.y*7.3f+at.z*5.9f+at.x*7.5f)+.04f*sin(at.x*12.1f+at.z*9.3f);
 tone=clamp(stripes*grains,.56f,1.22f);
 }else if(t.type==3){tone=.92f+.08f*sin(at.x*22+at.y*42+at.z*29);}
 V C=t.col*(tone*light);float mist=clamp((z-55)/165,.0f,.22f);V fog={.17,.22,.23};C=C*(1-mist)+fog*mist;for(int k=0;k<3;k++){float v=k==0?C.x:k==1?C.y:C.z;rgb[i*3+k]=uint8_t(clamp(pow(max(v,0.f),.454545f)*255,0,255));}
 }
 }
 FILE*f=fopen(out,"wb");fwrite(rgb.data(),1,rgb.size(),f);fclose(f);string own=string(out)+".owner";f=fopen(own.c_str(),"wb");fwrite(owner.data(),1,owner.size(),f);fclose(f);
}
