// Deterministic offline raster of actual native far-cell triangles, source
// palette, nominal target-window proxies, and exact source Shape candidates.
// Never represented as gameplay or shader output. Perspective-correct depth,
// fixed authored source camera and common directional palette lighting.
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <vector>
#include <string>
#include <array>
#include <algorithm>
#include <iostream>
using namespace std;
struct V {float x,y,z;V operator+(V o)const{return {x+o.x,y+o.y,z+o.z};}V operator-(V o)const{return {x-o.x,y-o.y,z-o.z};}V operator*(float n)const{return{x*n,y*n,z*n};}};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}V unit(V a){return a*(1.f/max(1e-10f,sqrtf(dot(a,a))));}
template<class T> vector<T> rd(const string&p){ifstream f(p,ios::binary|ios::ate);if(!f)abort();auto n=f.tellg();f.seekg(0);vector<T>a(n/sizeof(T));f.read((char*)a.data(),n);return a;}
struct Camera {V eye,forward,right,up;float fov;int W,H;Camera(V e,V target,float a,int w,int h,V upAxis={0,1,0}):eye(e),fov(a),W(w),H(h){forward=unit(target-eye);right=unit(cross(forward,upAxis));up=cross(right,forward);} V cam(V p){V d=p-eye;return {dot(d,right),dot(d,up),dot(d,forward)};} V proj(V p){float f=H*.5f/tanf(fov*3.14159265f/360);return {W*.5f+f*p.x/p.z,H*.5f-f*p.y/p.z,1.f/p.z};}};
struct Raster {Camera cam;vector<float> depth;vector<array<float,3>> color;vector<uint8_t> owners;Raster(Camera c):cam(c),depth(c.W*c.H,0),color(c.W*c.H),owners(c.W*c.H,0){for(int y=0;y<c.H;y++)for(int x=0;x<c.W;x++){float t=(float)y/c.H;color[y*c.W+x]={.39f+.25f*t,.54f+.19f*t,.68f+.06f*t};}} 
void tri(V a,V b,V c,array<float,3> col,uint8_t owner){
 V normal=unit(cross(b-a,c-a));if(dot(normal,cam.eye-a)<=0)return;float lambert=max(0.f,dot(normal,unit({.54f,.72f,-.42f})));float fill=max(0.f,dot(normal,unit({-.53f,.63f,.41f})));
 float shade=.42f+.60f*lambert+.16f*fill; // linear proxy lighting
 float distance=dot(((a+b+c)*(1.f/3.f))-cam.eye,cam.forward);
 float haze=1-expf(-max(0.f,distance)*.00115f);array<float,3> sky={.47f,.58f,.66f};
 for(int k=0;k<3;k++)col[k]=powf(max(0.f,col[k]*shade*(1-haze*.55f)+sky[k]*haze*.55f),1.f/2.12f);
 V v[4]={cam.cam(a),cam.cam(b),cam.cam(c)};V clip[6];int n=0; const float near=.1f;
 for(int i=0;i<3;i++){V A=v[i],B=v[(i+1)%3]; bool fa=A.z>=near,fb=B.z>=near;if(fa)clip[n++]=A;if(fa!=fb){float t=(near-A.z)/(B.z-A.z);clip[n++]=A+(B-A)*t;}}
 if(n<3)return;for(int i=1;i+1<n;i++) flat(cam.proj(clip[0]),cam.proj(clip[i]),cam.proj(clip[i+1]),col,owner);
}
void flat(V a,V b,V c,array<float,3> col,uint8_t owner){float bx=b.x-a.x,by=b.y-a.y,cx=c.x-a.x,cy=c.y-a.y,den=bx*cy-by*cx;if(fabsf(den)<1e-8f)return;
 int x0=max(0,(int)floorf(min({a.x,b.x,c.x}))),x1=min(cam.W-1,(int)ceilf(max({a.x,b.x,c.x}))),y0=max(0,(int)floorf(min({a.y,b.y,c.y}))),y1=min(cam.H-1,(int)ceilf(max({a.y,b.y,c.y})));if(x0>x1||y0>y1)return;float inv=1/den;
 for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){float X=x+.5f-a.x,Y=y+.5f-a.y,u=(X*cy-Y*cx)*inv,v=(bx*Y-by*X)*inv;if(u<0||v<0||u+v>1)continue;float z=a.z+u*(b.z-a.z)+v*(c.z-a.z);int i=y*cam.W+x;if(z>depth[i]){depth[i]=z;color[i]=col;owners[i]=owner;}}
}
void mesh(string prefix,bool label){auto pos=rd<float>(prefix+"-pos.bin"),col=rd<float>(prefix+"-rgba.bin");auto ix=rd<uint32_t>(prefix+"-idx.bin");vector<uint8_t> tags;if(label)tags=rd<uint8_t>(prefix+"-tags.bin");
 auto p=[&](uint32_t j){return V{pos[j*3],pos[j*3+1],pos[j*3+2]};};for(size_t i=0;i<ix.size();i+=3){auto a=ix[i],b=ix[i+1],c=ix[i+2];array<float,3> C;for(int j=0;j<3;j++)C[j]=(col[4*a+j]+col[4*b+j]+col[4*c+j])/3;tri(p(a),p(b),p(c),C,label?tags[i/3]:0);}}
void write(string path){ofstream f(path+".ppm",ios::binary);f<<"P6\n"<<cam.W<<" "<<cam.H<<"\n255\n";for(int y=0;y<cam.H;y++)for(int x=0;x<cam.W;x++){int idx=y*cam.W+x;auto a=color[idx];float contour=0; uint8_t c[3];for(int k=0;k<3;k++)c[k]=lroundf(max(0.f,min(1.f,a[k]*(1-contour)))*255.f);f.write((char*)c,3);}ofstream m(path+"-owners.bin",ios::binary);m.write((char*)owners.data(),owners.size());}
};

float sm(float a,float b,float x){float t=clamp((x-a)/(b-a),0.f,1.f);return t*t*(3-2*t);}
float sf(float x){return x-floorf(x);}
float periodicDist(float t,float period){return abs(sf(t/period+.5f)-.5f)*period;}
V pointPlane(const Camera& c,float x,float y){float f=c.H*.5f/tanf(c.fov*3.14159265f/360.f);V d=c.forward+c.right*((x-c.W*.5f)/f)+c.up*((c.H*.5f-y)/f);float k=(250-c.eye.y)/d.y;return c.eye+d*k;}
array<float,3> macroRoof(V p,float foot){
 float dx=p.x-120.f,dz=p.z-140.f,r=sqrtf(dx*dx+dz*dz),ang=atan2f(dz,dx),arc=ang*34.55f;
 // Broad world-space bands. Geometry/tint untouched. Small joints fade
 // before subpixel shimmer; curb-colour is only pigment, no raised geometry.
 float macro=.50f+.25f*sinf(dx*.21f+dz*.14f)+.15f*sinf(dx*.08f-dz*.25f+.6f)+.10f*cosf(dx*.37f+dz*.23f);
 float patch=sm(.63f,.89f,macro)*(.5f+.5f*sinf(ang*6.f+r*.45f));
 float repair=sm(.75f,.96f,.5f+.25f*sinf(ang*10.f+r*.61f)+.25f*cosf(ang*25.f-r*.28f));
 float fade=1-sm(.45f,2.20f,foot);
 float aa=max(.055f,min(foot*.72f,1.f));
 float ringSeam=(1-sm(.07f,.07f+aa,periodicDist(r-25.f,5.5f)))*fade;
 float crossSeam=(1-sm(.06f,.06f+aa,periodicDist(arc,2.f*3.14159265f*34.55f/32.f)))*fade;
 float seams=max(ringSeam,crossSeam*.72f);
 float gutter=sm(38.7f,40.2f,r)*(1-sm(43.3f,45.2f,r));
 float wet=sm(.43f,.80f,macro)*gutter;
 float inner=sm(22.9f,24.4f,r)*(1-sm(27.f,28.f,r));
 float tone=1.035f+.17f*(macro-.5f)-.24f*patch-.23f*repair-.40f*seams-.26f*gutter-.11f*wet-.08f*inner;
 tone=clamp(tone,.52f,1.18f);
 return {tone*(1.075f-.045f*wet),tone*(1.015f-.04f*wet),tone*(.935f+.015f*wet)};
}
int main(int argc,char**argv){
 string p=argv[1];int W=atoi(argv[2]),H=atoi(argv[3]);V eye={stof(argv[4]),stof(argv[5]),stof(argv[6])},at={stof(argv[7]),stof(argv[8]),stof(argv[9])};float fov=stof(argv[10]);Camera cam(eye,at,fov,W,H,argc>13?V{stof(argv[11]),stof(argv[12]),stof(argv[13])}:V{0,1,0});
 Raster r(cam);r.mesh(p,true);r.write(p+"-stock");
 size_t touched=0;for(int y=0;y<H;y++)for(int x=0;x<W;x++){int i=y*W+x;if(!r.owners[i])continue;V q=pointPlane(cam,x+.5f,y+.5f),qx=pointPlane(cam,x+1.5f,y+.5f),qy=pointPlane(cam,x+.5f,y+1.5f);float foot=max(sqrtf(dot(qx-q,qx-q)),sqrtf(dot(qy-q,qy-q)));
 auto f=macroRoof(q,foot);float dist=1.f/max(r.depth[i],1e-9f),haze=1-expf(-max(0.f,dist)*.00115f);
 // preserve CPU proxy haze; scale only the visible cast albedo response.
 for(int k=0;k<3;k++)r.color[i][k]*=powf(1+(f[k]-1)*(1-haze*.55f),1.f/2.12f);
 touched++;
 }
 r.write(p+"-candidate");cout<<"marked visible top-face pixels "<<touched<<"\n";
}
