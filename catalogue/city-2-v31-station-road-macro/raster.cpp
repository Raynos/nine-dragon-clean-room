// Native mesh CPU depth-buffer comparison. Diagnostic palette shader; not game graphics.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <limits>
#include <string>
#include <vector>
struct V {double x,y,z; V operator+(V p)const{return{x+p.x,y+p.y,z+p.z};} V operator-(V p)const{return{x-p.x,y-p.y,z-p.z};} V operator*(double a)const{return{x*a,y*a,z*a};}};
double dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} V cross(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
V norm(V a){return a*(1/std::sqrt(dot(a,a)+1e-30));}
template<class T> std::vector<T> read(const std::string&p){std::ifstream f(p,std::ios::binary|std::ios::ate);if(!f)throw std::runtime_error(p);size_t n=f.tellg();if(n%sizeof(T))throw std::runtime_error("size");std::vector<T>a(n/sizeof(T));f.seekg(0);f.read((char*)a.data(),n);if(!f)throw std::runtime_error("read");return a;}
struct C{double r,g,b;};
struct P{double x,y,w;};
struct Render{
 int W,H; V E,F,R,U;double f;std::vector<float> depth;std::vector<uint8_t> color,owner;
 Render(int w,int h,V e,V target,double fov):W(w),H(h),E(e),F(norm(target-E)),R(norm(cross(F,{0,1,0}))),U(cross(R,F)),f(H*.5/std::tan(fov*3.141592653589793/360)),depth(W*H,0),color(W*H*3),owner(W*H,0){
 for(int y=0;y<H;++y)for(int x=0;x<W;++x){double q=double(y)/H;color[3*(y*W+x)]=uint8_t(168+38*q);color[3*(y*W+x)+1]=uint8_t(193+24*q);color[3*(y*W+x)+2]=uint8_t(217+16*q);}}
 V view(V a){a=a-E;return{dot(a,R),dot(a,U),dot(a,F)};}
 P screen(V a){return{W*.5+f*a.x/a.z,H*.5-f*a.y/a.z,1/a.z};}
 static double edge(P a,P b,double x,double y){return (b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x);}
 void tri(V a,V b,V c,C rgb,uint8_t id){
  auto n=norm(cross(b-a,c-a));if(dot(n,E-a)<0)n=n*(-1);
  const double light=.48+.52*std::max(0.,dot(n,norm({-.55,.78,-.28})));
  auto aq=view(a),bq=view(b),cq=view(c);std::vector<V> p={aq,bq,cq},q;
  for(int i=0;i<3;i++){V j=p[i],k=p[(i+1)%3];if(j.z>=.1)q.push_back(j);if((j.z>=.1)!=(k.z>=.1))q.push_back(j+(k-j)*((.1-j.z)/(k.z-j.z)));}
  for(size_t j=1;j+1<q.size();j++)draw(screen(q[0]),screen(q[j]),screen(q[j+1]),rgb,light,id);
 }
 void draw(P a,P b,P c,C rgb,double light,uint8_t id){
  double ar=edge(a,b,c.x,c.y);if(std::abs(ar)<1e-10)return;
  int x0=std::max(0,(int)std::floor(std::min({a.x,b.x,c.x}))),x1=std::min(W-1,(int)std::ceil(std::max({a.x,b.x,c.x})));
  int y0=std::max(0,(int)std::floor(std::min({a.y,b.y,c.y}))),y1=std::min(H-1,(int)std::ceil(std::max({a.y,b.y,c.y})));
  if(x0>x1||y0>y1)return;
  for(int y=y0;y<=y1;++y)for(int x=x0;x<=x1;++x){
   double u=edge(b,c,x+.5,y+.5)/ar,v=edge(c,a,x+.5,y+.5)/ar,w=1-u-v;if(u<0||v<0||w<0)continue;
   const double z=u*a.w+v*b.w+w*c.w;size_t ix=y*W+x;if(z<=depth[ix])continue;depth[ix]=z;owner[ix]=id;
   double haze=1-std::exp(-std::max(0.,1/z-25)*.00135);double vals[]={rgb.r*light,rgb.g*light,rgb.b*light};double hazec[]={.46,.58,.71};
   for(int k=0;k<3;++k){double s=std::clamp(vals[k]*(1-haze)+hazec[k]*haze,0.,1.);color[3*ix+k]=uint8_t(std::round(255*std::pow(s,1/2.2)));}
  }
 }
 void mesh(std::string name,uint8_t id){
  auto p=read<float>(name+"-pos.bin"),c=read<float>(name+"-rgba.bin");auto idx=read<uint32_t>(name+"-idx.bin");if(p.size()/3!=c.size()/4)throw std::runtime_error("c");
  auto point=[&](uint32_t i){size_t j=3ull*i;return V{p.at(j),p.at(j+1),p.at(j+2)};};
  for(size_t i=0;i<idx.size();i+=3){uint32_t k=idx[i];size_t j=k*4ull;tri(point(k),point(idx[i+1]),point(idx[i+2]),{c[j],c[j+1],c[j+2]},id);}
 }
 void save(std::string name){std::ofstream f(name,std::ios::binary);f<<"P6\n"<<W<<" "<<H<<"\n255\n";f.write((char*)color.data(),color.size());}
};
int main(int argc,char**argv){if(argc!=9)return 1;std::string dir=argv[1];Render r(2560,1600,{std::stod(argv[2]),std::stod(argv[3]),std::stod(argv[4])},{std::stod(argv[5]),std::stod(argv[6]),std::stod(argv[7])},std::stod(argv[8]));r.mesh(dir+"/route-stock",1);r.mesh(dir+"/route-windows",3);r.save(dir+"/native-stock.ppm");auto d=r.depth;auto c=r.color;auto o=r.owner;
 r.mesh(dir+"/route-trial",2);r.save(dir+"/native-relief.ppm");std::cout<<"relief winning supersamples "<<std::count(r.owner.begin(),r.owner.end(),2)<<"\n";
 r.depth=d;r.color=c;r.owner=o;r.mesh(dir+"/route-planar",2);r.save(dir+"/native-planar.ppm");std::cout<<"planar winning supersamples "<<std::count(r.owner.begin(),r.owner.end(),2)<<"\n";
}
