#include <vector>
#include <fstream>
#include <cmath>
#include <algorithm>
#include <array>
#include <cstdint>
#include <iostream>
using namespace std;
struct V {float x,y,z,u,v;};
struct T {V vs[3];float rgb[3];int32_t tx,owner;};
struct Img {uint32_t w,h;vector<unsigned char> p;};
static V lerp(V a,V b,float s){return {a.x+(b.x-a.x)*s,a.y+(b.y-a.y)*s,a.z+(b.z-a.z)*s,a.u+(b.u-a.u)*s,a.v+(b.v-a.v)*s};}
static float edge(float a,float b,float c,float d,float x,float y){return (x-a)*(d-b)-(y-b)*(c-a);}
int main(int argc,char**argv){
 if(argc!=4)return 1;ifstream in(argv[1],ios::binary);uint32_t nt,ni;float fov;in.read((char*)&nt,4);in.read((char*)&ni,4);in.read((char*)&fov,4);vector<T> ts(nt);in.read((char*)ts.data(),sizeof(T)*nt);vector<Img> im(ni);
 for(auto &a:im){in.read((char*)&a.w,4);in.read((char*)&a.h,4);a.p.resize(3*a.w*a.h);in.read((char*)a.p.data(),a.p.size());}
 const int W=2440,H=1520;vector<float> depth(W*H,1e10);vector<uint16_t> owners(W*H,0);vector<unsigned char> rgb(W*H*3);
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){auto i=(y*W+x)*3;rgb[i]=uint8_t(112-y*23.f/H);rgb[i+1]=uint8_t(139-y*35.f/H);rgb[i+2]=uint8_t(162-y*42.f/H);}
 float focal=H*.5f/tan(fov*M_PI/360.f);
 for(const auto&t:ts){
  // homogeneous near clipping in eye-space; interpolate all source coordinates before projection.
  vector<V> q;
  for(int j=0;j<3;j++){V a=t.vs[j],b=t.vs[(j+1)%3];bool A=a.z>=.1,B=b.z>=.1;if(A)q.push_back(a);if(A!=B)q.push_back(lerp(a,b,(.1-a.z)/(b.z-a.z)));}
  for(int f=1;f+1<(int)q.size();f++){V a=q[0],b=q[f],c=q[f+1];float ax=W*.5f+a.x*focal/a.z,ay=H*.5f-a.y*focal/a.z,bx=W*.5f+b.x*focal/b.z,by=H*.5f-b.y*focal/b.z,cx=W*.5f+c.x*focal/c.z,cy=H*.5f-c.y*focal/c.z;
  float A=edge(ax,ay,bx,by,cx,cy);if(abs(A)<1e-8)continue;
  int x0=max(0,(int)floor(min({ax,bx,cx}))),x1=min(W-1,(int)ceil(max({ax,bx,cx}))),y0=max(0,(int)floor(min({ay,by,cy}))),y1=min(H-1,(int)ceil(max({ay,by,cy})));if(x0>x1||y0>y1)continue;
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float p=edge(bx,by,cx,cy,x+.5f,y+.5f)/A,q=edge(cx,cy,ax,ay,x+.5f,y+.5f)/A,s=1-p-q;if(p<0||q<0||s<0)continue;
   float iz=p/a.z+q/b.z+s/c.z,z=1/iz;int i=y*W+x;if(z>=depth[i])continue;depth[i]=z;owners[i]=uint16_t(t.owner);
   float r[3]={t.rgb[0],t.rgb[1],t.rgb[2]};
   if(t.tx>=0){auto& tex=im[t.tx];float u=(p*a.u/a.z+q*b.u/b.z+s*c.u/c.z)*z,v=(p*a.v/a.z+q*b.v/b.z+s*c.v/c.z)*z;int ix=clamp((int)(u*tex.w),0,(int)tex.w-1),iy=clamp((int)(v*tex.h),0,(int)tex.h-1);for(int k=0;k<3;k++)r[k]*=tex.p[(iy*tex.w+ix)*3+k]/255.f;}
   float haze=clamp((z-45.f)/520.f,0.f,.55f), bg[]={.53f,.62f,.70f};for(int k=0;k<3;k++)rgb[i*3+k]=(unsigned char)(clamp(r[k]*(1-haze)+bg[k]*haze,0.f,1.f)*255);
  }
 }
 }
 ofstream out(argv[2],ios::binary);out<<"P6\n"<<W<<" "<<H<<"\n255\n";out.write((char*)rgb.data(),rgb.size()); ofstream k(argv[3],ios::binary);k.write((char*)owners.data(),owners.size()*sizeof(uint16_t));
}
