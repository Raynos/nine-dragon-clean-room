#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <algorithm>
#include <cstdint>
#include <cstring>
#include <fstream>
#include <iostream>
#include <unordered_map>
#include <string>
struct V {float x,y,z;V operator+(V o)const{return {x+o.x,y+o.y,z+o.z};}V operator-(V o)const{return {x-o.x,y-o.y,z-o.z};}V operator*(float f)const{return {x*f,y*f,z*f};}};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}V norm(V a){return a*(1/std::sqrt(dot(a,a)));}
struct T{V p[3],rgb,nrm;int32_t id,kind,tag;};static_assert(sizeof(T)==72);
struct P{V v;float x,y,z;};
float fract(float x){return x-std::floor(x);}float clamp(float x,float a=0,float b=1){return std::max(a,std::min(b,x));}
float smooth(float a,float b,float x){float q=clamp((x-a)/(b-a));return q*q*(3-2*q);}
float band(float p,float period,float width){float k=std::abs(fract(p/period+.5f)-.5f)*period;return 1-smooth(width*.45f,width,k);}
float hash(float a){return fract(std::sin(a*12.9898f+19.561f)*43758.5453f);}
int main(int argc,char**argv){if(argc!=3)return 1;std::ifstream f(argv[1],std::ios::binary);V eye,target;float fov;uint32_t N;f.read((char*)&eye,12);f.read((char*)&target,12);f.read((char*)&fov,4);f.read((char*)&N,4);int W=960,H=600;V z=norm(target-eye), x=norm(cross(z,{0,1,0})), y=cross(x,z);float fy=H*.5f/std::tan(fov*(3.14159265f/360));std::vector<float> dep(W*H,-1), xx(W*H),yy(W*H),zz(W*H);std::vector<int32_t> ids(W*H,-1),kinds(W*H,-1),tags(W*H,0);std::vector<V> cols(W*H,{122,148,163}), normals(W*H,{0,0,0});
 auto map=[&](V v){V q=v-eye;return P{v,dot(q,x),dot(q,y),dot(q,z)};};
 auto renderTri=[&](P a,P b,P c,const T&t){
  float A[2]={W*.5f+a.x*fy/a.z,H*.5f-a.y*fy/a.z},B[2]={W*.5f+b.x*fy/b.z,H*.5f-b.y*fy/b.z},C[2]={W*.5f+c.x*fy/c.z,H*.5f-c.y*fy/c.z};
  float den=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1]);if(std::abs(den)<1e-10)return;
  int loX=std::max(0,(int)std::floor(std::min({A[0],B[0],C[0]}))),hiX=std::min(W-1,(int)std::ceil(std::max({A[0],B[0],C[0]})));
  int loY=std::max(0,(int)std::floor(std::min({A[1],B[1],C[1]}))),hiY=std::min(H-1,(int)std::ceil(std::max({A[1],B[1],C[1]})));float ia=1/a.z,ib=1/b.z,ic=1/c.z;
  for(int Y=loY;Y<=hiY;Y++)for(int X=loX;X<=hiX;X++){
   float sx=X+.5f,sy=Y+.5f;float u=((B[1]-C[1])*(sx-C[0])+(C[0]-B[0])*(sy-C[1]))/den,v=((C[1]-A[1])*(sx-C[0])+(A[0]-C[0])*(sy-C[1]))/den,w=1-u-v;if(u<0||v<0||w<0)continue;
   float inv=u*ia+v*ib+w*ic;int i=Y*W+X;if(inv<=dep[i])continue;dep[i]=inv;V q=(a.v*(u*ia)+b.v*(v*ib)+c.v*(w*ic))*(1/inv);
   xx[i]=q.x;yy[i]=q.y;zz[i]=q.z;cols[i]=t.rgb;normals[i]=t.nrm;ids[i]=t.id;kinds[i]=t.kind;tags[i]=t.tag;
  }
 };
 for(uint32_t i=0;i<N;i++){T t;f.read((char*)&t,sizeof(t));if(!f)return 2;V center=(t.p[0]+t.p[1]+t.p[2])*(1.f/3);if(dot(t.nrm,eye-center)<0)continue;P p[3]={map(t.p[0]),map(t.p[1]),map(t.p[2])};std::vector<P> q;
  for(int j=0;j<3;j++){P a=p[j],b=p[(j+1)%3];bool aa=a.z>=.1f,bb=b.z>=.1f;if(aa)q.push_back(a);if(aa!=bb){float k=(.1f-a.z)/(b.z-a.z);q.push_back({a.v+(b.v-a.v)*k,a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k,.1f});}}
  for(size_t j=1;j+1<q.size();j++)renderTri(q[0],q[j],q[j+1],t);
 }
 std::vector<unsigned char> stock(W*H*3),cand(stock.size()),mask(W*H);int selected=0,significant=0;std::unordered_map<int,int> vis;V sun=norm({-.45f,.85f,.24f});
 for(int i=0;i<W*H;i++){
  V v=cols[i];if(dep[i]>0){float s=.65f+.35f*std::max(0.f,dot(normals[i],sun));v=v*s;}
  float ds=0, tint=0;if(tags[i]&&dep[i]>0){
   selected++;vis[ids[i]]++;float along=std::abs(normals[i].x)>std::abs(normals[i].z)?zz[i]:xx[i];
   float h=yy[i],dist=1/dep[i];float a=smooth(55,95,dist);float floorBlock=std::floor(h/10.8f), offset=hash(floorBlock+float(ids[i])*.003f)*2.0f;
   float panel=band(along+offset,9.6f,.48f), slab=band(h,10.8f,.75f), top=band(h-.61f,10.8f,.33f), low=band(h+.8f,10.8f,.49f);
   float column=1-smooth(.57f,1.12f,std::abs(fract((along+offset)/9.6f+.5f)-.5f)*9.6f);float infill=hash(std::floor((along+offset)/9.6f)*3+floorBlock*11+float(ids[i])*.01f)-.5f;
   ds=a*(-.24f*panel-.36f*slab+.32f*top-.15f*low+.19f*column+.13f*infill);tint=a*infill*9;
   mask[i]=255;
  }
  int maxi=0;float q[3]={v.x,v.y,v.z};for(int j=0;j<3;j++){int a=(int)std::round(clamp(q[j],0,255));int b=(int)std::round(clamp(q[j]*(1+ds)+tint*(j==0?1.0f:j==2?-.7f:.1f),0,255));stock[i*3+j]=a;cand[i*3+j]=b;maxi=std::max(maxi,std::abs(a-b));}if(maxi>=8)significant++;
 }
 std::string base=argv[2];auto write=[&](std::string n,const char*p,size_t s){std::ofstream o(base+n,std::ios::binary);o.write(p,s);};
 write("-stock.rgb",(char*)stock.data(),stock.size());write("-candidate.rgb",(char*)cand.data(),cand.size());write("-mask.raw",(char*)mask.data(),mask.size());write("-owner.int32",(char*)ids.data(),ids.size()*4);write("-depth.f32",(char*)dep.data(),dep.size()*4);std::ofstream o(base+"-visible.csv");o<<"owner,pixels\n";for(auto [k,v]:vis)o<<k<<","<<v<<"\n";
 std::cout<<N<<" source triangles "<<selected<<" selected pixels "<<significant<<" significant "<<vis.size()<<" source owners\n";
}
