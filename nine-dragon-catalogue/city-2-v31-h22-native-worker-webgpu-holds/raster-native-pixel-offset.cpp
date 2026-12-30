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
#include <unordered_map>
struct V{double x,y,z;V operator+(V v)const{return{x+v.x,y+v.y,z+v.z};}V operator-(V v)const{return{x-v.x,y-v.y,z-v.z};}V operator*(double s)const{return{x*s,y*s,z*s};}double dot(V v)const{return x*v.x+y*v.y+z*v.z;}V cross(V v)const{return{y*v.z-z*v.y,z*v.x-x*v.z,x*v.y-y*v.x};}V unit()const{return *this*(1/std::sqrt(dot(*this)));}};
struct Vert{V p,n;double kind,tint,coord,own,owner;double dx,dy,z;};
struct Pixel{float x,y,z,nx,ny,nz,kind,tint,coord,own,near,owner;};
Vert interp(Vert a,Vert b,double t){Vert o; o.p=a.p+(b.p-a.p)*t;o.n=a.n+(b.n-a.n)*t;o.kind=a.kind+(b.kind-a.kind)*t;o.tint=a.tint+(b.tint-a.tint)*t;o.coord=a.coord+(b.coord-a.coord)*t;o.own=a.own+(b.own-a.own)*t;o.owner=a.owner+(b.owner-a.owner)*t;o.dx=a.dx+(b.dx-a.dx)*t;o.dy=a.dy+(b.dy-a.dy)*t;o.z=a.z+(b.z-a.z)*t;return o;}
int main(int argc,char**argv){
 if(argc!=12&&argc!=15){std::cerr<<"raster input output W H ex ey ez tx ty tz fov\n";return 2;}
 std::unordered_set<int> replacements; if(const char* list=std::getenv("ND2_RASTER_TRIAL_LIST")){std::ifstream f(list);if(!f) return 8;int id;while(f>>id) replacements.insert(id);}
 int W=atoi(argv[3]),H=atoi(argv[4]);auto a=[&](int i){return atof(argv[i]);};V eye{a(5),a(6),a(7)},target{a(8),a(9),a(10)},f=(target-eye).unit(),r=f.cross(argc==15?V{a(12),a(13),a(14)}:V{0,1,0}).unit(),up=r.cross(f).unit();
 double focal=(H*.5)/tan(a(11)*3.141592653589793/360),eps=.2;
 std::vector<float> dep(W*H,1e20f);std::vector<Pixel> im(W*H);for(auto &pixel:im){pixel.kind=-1;pixel.owner=-1;}
 std::ifstream in(argv[1],std::ios::binary);if(!in)return 3;uint64_t total=0,draw=0;
 auto tri=[&](Vert aa,Vert bb,Vert cc,float near){if ((bb.p-aa.p).cross(cc.p-aa.p).dot(aa.p-eye)>=0) return; std::array<Vert,3> vs{aa,bb,cc};std::array<double,3>x,y,z;for(int i=0;i<3;i++){z[i]=1/vs[i].z;x[i]=W*.5+focal*vs[i].dx*z[i];y[i]=H*.5-focal*vs[i].dy*z[i];}
 double div=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2]);if(abs(div)<1e-7)return;
 int l=std::max(0,(int)floor(std::max(-1e8,std::min({x[0],x[1],x[2]})))),rr=std::min(W-1,(int)ceil(std::min(1e8,std::max({x[0],x[1],x[2]})))),t=std::max(0,(int)floor(std::max(-1e8,std::min({y[0],y[1],y[2]})))),b=std::min(H-1,(int)ceil(std::min(1e8,std::max({y[0],y[1],y[2]}))));if(rr<l||b<t)return;draw++;
 for(int j=t;j<=b;j++)for(int i=l;i<=rr;i++){double px=i+.5+(std::getenv("ND2_RASTER_SAMPLE_X")?atof(std::getenv("ND2_RASTER_SAMPLE_X")):0),py=j+.5+(std::getenv("ND2_RASTER_SAMPLE_Y")?atof(std::getenv("ND2_RASTER_SAMPLE_Y")):0),w0=((y[1]-y[2])*(px-x[2])+(x[2]-x[1])*(py-y[2]))/div,w1=((y[2]-y[0])*(px-x[2])+(x[0]-x[2])*(py-y[2]))/div,w2=1-w0-w1;if(w0<0||w1<0||w2<0)continue;double iz=w0*z[0]+w1*z[1]+w2*z[2],d=1/iz;if(d>=dep[j*W+i])continue;dep[j*W+i]=d;double A=w0*z[0]*d,B=w1*z[1]*d,C=w2*z[2]*d;auto p=aa.p*A+bb.p*B+cc.p*C,n=(aa.n*A+bb.n*B+cc.n*C).unit();
 im[j*W+i]={(float)p.x,(float)p.y,(float)p.z,(float)n.x,(float)n.y,(float)n.z,(float)(aa.kind*A+bb.kind*B+cc.kind*C),(float)(aa.tint*A+bb.tint*B+cc.tint*C),(float)(aa.coord*A+bb.coord*B+cc.coord*C),(float)(aa.own*A+bb.own*B+cc.own*C),near,(float)aa.owner};}
 };

 // Candidate triangles are emitted in the ORIGINAL source face's draw location,
 // not appended at the end of the scene. A coplanar neighbor then retains native
 // draw ordering. This matters at exact shared seams even on the CPU.
 struct T {Vert a,b,c;};
 std::unordered_map<int,std::vector<T>> replaceTri; std::unordered_set<int> replaced;
 auto chunks=[&](bool collect) {
  in.clear();in.seekg(0);
  while(true){uint32_t h[3];in.read((char*)h,sizeof(h));if(!in)break;
   uint32_t nv=h[0],ni=h[1];float near=h[2]==1?1:0;bool trial=h[2]==2;
   if((collect&&!trial)||(!collect&&trial)){
    in.seekg((uint64_t)nv*(3*4+4+3+4)+(uint64_t)ni*4,std::ios::cur);continue;
   }
   std::vector<float> p(nv*3);std::vector<int8_t> n(nv*4);std::vector<uint8_t> paint(nv*3);std::vector<float> owners(nv);std::vector<uint32_t> idx(ni);
   in.read((char*)p.data(),p.size()*4);in.read((char*)n.data(),n.size());in.read((char*)paint.data(),paint.size());in.read((char*)owners.data(),owners.size()*4);in.read((char*)idx.data(),idx.size()*4);if(!in)throw std::runtime_error("short input");
   std::vector<Vert> vs(nv);for(uint32_t i=0;i<nv;i++){V PP{p[3*i],p[3*i+1],p[3*i+2]},NN{n[4*i]/127.,n[4*i+1]/127.,n[4*i+2]/127.},Q=PP-eye;vs[i]={PP,NN,double(uint8_t(n[4*i+3])&127),double(paint[3*i]),double(paint[3*i+1]),double(paint[3*i+2]),double(owners[i]),r.dot(Q),up.dot(Q),f.dot(Q)};}
   auto clipped=[&](Vert a,Vert b,Vert c){total++;if(a.z<eps&&b.z<eps&&c.z<eps)return;if(a.z>=eps&&b.z>=eps&&c.z>=eps){tri(a,b,c,near);return;}
    std::array<Vert,3> vv{a,b,c};std::vector<Vert> out;for(int j=0;j<3;j++){Vert l=vv[j],rr=vv[(j+1)%3];if(l.z>=eps)out.push_back(l);if((l.z>=eps)!=(rr.z>=eps)){auto t=interp(l,rr,(eps-l.z)/(rr.z-l.z));t.z=eps;out.push_back(t);}}
    for(int j=1;j+1<(int)out.size();j++)tri(out[0],out[j],out[j+1],near);
   };
   for(uint32_t i=0;i<ni;i+=3){Vert a=vs[idx[i]],b=vs[idx[i+1]],c=vs[idx[i+2]];int id=int(a.owner);bool selected=id>=0&&replacements.count(id)&&a.owner==b.owner&&a.owner==c.owner;
    if(collect){if(selected)replaceTri[id].push_back({a,b,c});continue;}
    if(selected){if(!replaced.count(id)){auto it=replaceTri.find(id);if(it==replaceTri.end())throw std::runtime_error("missing candidate");for(const auto& q:it->second)clipped(q.a,q.b,q.c);replaced.insert(id);}continue;}
    clipped(a,b,c);
   }
  }
 };
 if(!replacements.empty())chunks(true);chunks(false);
 std::ofstream out(argv[2],std::ios::binary);out.write((char*)im.data(),im.size()*sizeof(Pixel));std::cout<<total<<" triangles, "<<draw<<" raster candidates\n";
}
