// CPU triangle visibility, no graphics renderer or gameplay claim.
// Actual source triangle position, packed paint coordinate and interpolated depth.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <vector>
#include <unordered_set>
#include <sstream>
struct V{double x,y,z;V operator+(V v)const{return{x+v.x,y+v.y,z+v.z};}V operator-(V v)const{return{x-v.x,y-v.y,z-v.z};}V operator*(double s)const{return{x*s,y*s,z*s};}double dot(V v)const{return x*v.x+y*v.y+z*v.z;}V cross(V v)const{return{y*v.z-z*v.y,z*v.x-x*v.z,x*v.y-y*v.x};}V unit()const{return *this*(1/std::sqrt(dot(*this)));}};
struct Vert{V p,n;double kind,tint,coord,own;double dx,dy,z;};
struct Pixel{float x,y,z,nx,ny,nz,kind,tint,coord,own,near,source,face;};
Vert interp(Vert a,Vert b,double t){Vert o; o.p=a.p+(b.p-a.p)*t;o.n=a.n+(b.n-a.n)*t;o.kind=a.kind+(b.kind-a.kind)*t;o.tint=a.tint+(b.tint-a.tint)*t;o.coord=a.coord+(b.coord-a.coord)*t;o.own=a.own+(b.own-a.own)*t;o.dx=a.dx+(b.dx-a.dx)*t;o.dy=a.dy+(b.dy-a.dy)*t;o.z=a.z+(b.z-a.z)*t;return o;}
int main(int argc,char**argv){
 if(argc!=12&&argc!=15){std::cerr<<"raster input output W H ex ey ez tx ty tz fov\n";return 2;}
 std::unordered_set<uint32_t> replace; if(const char* xs=std::getenv("ND2_REPLACE_OWNERS")){std::istringstream input(xs);std::string item;while(std::getline(input,item,','))if(!item.empty()) replace.insert((uint32_t)std::stoul(item));}
 int W=atoi(argv[3]),H=atoi(argv[4]);auto a=[&](int i){return atof(argv[i]);};V eye{a(5),a(6),a(7)},target{a(8),a(9),a(10)},f=(target-eye).unit(),r=f.cross(argc==15?V{a(12),a(13),a(14)}:V{0,1,0}).unit(),up=r.cross(f).unit();
 double focal=(H*.5)/tan(a(11)*3.141592653589793/360),eps=.1;
 std::vector<float> dep(W*H,1e20f);std::vector<Pixel> im(W*H);for(auto &pixel:im)pixel.kind=-1;
 std::ifstream file; if(std::string(argv[1])!="-") file.open(argv[1],std::ios::binary); std::istream& in=std::string(argv[1])=="-"?std::cin:file; if(!in)return 3; uint64_t total=0,draw=0,back=0;
 auto tri=[&](Vert aa,Vert bb,Vert cc,float near,float source,float face){std::array<Vert,3> vs{aa,bb,cc};std::array<double,3>x,y,z;for(int i=0;i<3;i++){z[i]=1/vs[i].z;x[i]=W*.5+focal*vs[i].dx*z[i];y[i]=H*.5-focal*vs[i].dy*z[i];}
 double div=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2]);if(abs(div)<1e-7)return;
 int l=std::max(0,(int)floor(std::max(-1e8,std::min({x[0],x[1],x[2]})))),rr=std::min(W-1,(int)ceil(std::min(1e8,std::max({x[0],x[1],x[2]})))),t=std::max(0,(int)floor(std::max(-1e8,std::min({y[0],y[1],y[2]})))),b=std::min(H-1,(int)ceil(std::min(1e8,std::max({y[0],y[1],y[2]}))));if(rr<l||b<t)return;draw++;
 for(int j=t;j<=b;j++)for(int i=l;i<=rr;i++){double px=i+.5,py=j+.5,w0=((y[1]-y[2])*(px-x[2])+(x[2]-x[1])*(py-y[2]))/div,w1=((y[2]-y[0])*(px-x[2])+(x[0]-x[2])*(py-y[2]))/div,w2=1-w0-w1;if(w0<0||w1<0||w2<0)continue;double iz=w0*z[0]+w1*z[1]+w2*z[2],d=1/iz;if(!std::getenv("PAINTER") && d>=dep[j*W+i])continue;dep[j*W+i]=d;double A=w0*z[0]*d,B=w1*z[1]*d,C=w2*z[2]*d;auto p=aa.p*A+bb.p*B+cc.p*C,n=(aa.n*A+bb.n*B+cc.n*C).unit();
 im[j*W+i]={(float)p.x,(float)p.y,(float)p.z,(float)n.x,(float)n.y,(float)n.z,(float)(aa.kind*A+bb.kind*B+cc.kind*C),(float)(aa.tint*A+bb.tint*B+cc.tint*C),(float)(aa.coord*A+bb.coord*B+cc.coord*C),(float)(aa.own*A+bb.own*B+cc.own*C),near,source,face};}
 };
 while(true){uint32_t h[4];in.read((char*)h,sizeof(h));if(!in)break;uint32_t nv=h[0],ni=h[1],nb=h[3];bool candidate=h[2]>1;uint32_t special=candidate?h[2]-1:0;float near=!candidate&&h[2]?1:0;std::vector<float> p(nv*3);std::vector<int8_t> n(nv*4);std::vector<uint8_t> paint(nv*3);std::vector<uint32_t> idx(ni),owners(nb);in.read((char*)p.data(),p.size()*4);in.read((char*)n.data(),n.size());in.read((char*)paint.data(),paint.size());in.read((char*)idx.data(),idx.size()*4);in.read((char*)owners.data(),owners.size()*4);if(!in)throw std::runtime_error("short input");if(candidate&&replace.count(special)==0)continue;
 std::vector<Vert> vs(nv);for(uint32_t i=0;i<nv;i++){V PP{p[3*i],p[3*i+1],p[3*i+2]},NN{n[4*i]/127.,n[4*i+1]/127.,n[4*i+2]/127.},Q=PP-eye;vs[i]={PP,NN,double(uint8_t(n[4*i+3])&127),double(paint[3*i]),double(paint[3*i+1]),double(paint[3*i+2]),r.dot(Q),up.dot(Q),f.dot(Q)};}
 for(uint32_t i=0;i<ni;i+=3){total++;uint32_t source=candidate?special:idx[i]/24<owners.size()?owners[idx[i]/24]:0,face=candidate?0:idx[i]/24<owners.size()?(idx[i]/4)%6:0;if(!candidate&&!near&&replace.count(source))continue;Vert a=vs[idx[i]],b=vs[idx[i+1]],c=vs[idx[i+2]];if((b.p-a.p).cross(c.p-a.p).dot(a.p-eye)>=0){back++;continue;} if(a.z<eps&&b.z<eps&&c.z<eps)continue;if(a.z>=eps&&b.z>=eps&&c.z>=eps){tri(a,b,c,near,source,face);continue;}
 std::array<Vert,3> vv{a,b,c};std::vector<Vert> out; for(int j=0;j<3;j++){Vert l=vv[j],rr=vv[(j+1)%3];if(l.z>=eps)out.push_back(l);if((l.z>=eps)!=(rr.z>=eps)){auto t=interp(l,rr,(eps-l.z)/(rr.z-l.z));t.z=eps;out.push_back(t);}}for(int j=1;j+1<(int)out.size();j++)tri(out[0],out[j],out[j+1],near,source,face);
 }
 }
 std::ofstream out(argv[2],std::ios::binary);out.write((char*)im.data(),im.size()*sizeof(Pixel));std::cout<<total<<" triangles, "<<draw<<" raster candidates; "<<back<<" backface culled\n";
}
