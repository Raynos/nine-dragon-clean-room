// A city of pieces, cut into stiff blocks, with a joint wherever two blocks touch.
// Metres, kilonewtons, y up (x east, z south). The numbers are breaking values in kPa, chosen for a game-design check, not engineering.
#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <functional>
#include <map>
#include <numeric>
#include <string>
#include <unordered_map>
#include <vector>
#include "json.h"
#include "touch.h"

struct Mat { double E, fc, ft, v, mu, rho; };            // stiffness, crush, pull, shear, friction, weight kN/m3
static const std::map<std::string, Mat> MAT = {
  {"rc",      {15e6, 26800, 5000, 2000, .6, 24.5}},      // concrete with one per cent of bars; E halved for cracks and creep
  {"rc_old",  {9e6, 13400, 2500, 1000, .6, 24.5}},       // poor concrete, half the bars
  {"steel",   {27e6, 46000, 46000, 16000, .3, 10}},      // a rolled or box section: 13% of the outline is metal
  {"brick",   {5e6, 5000, 100, 300, .6, 21.7}},
  {"stone",   {15e6, 15000, 100, 500, .6, 27}},
  {"timber",  {8e6, 20000, 14000, 2500, .4, 6}},
  {"rock",    {10e6, 20000, 500, 1000, .7, 26}},
  {"fill",    {5e4, 600, 0, 0, .6, 20}},
  {"box",     {12e6, 14000, 6500, 900, .6, 11}},         // prestressed or steel box deck, 45% solid
  {"lattice", {2.9e6, 5000, 5000, 700, .3, 1.1}},        // steel truss: 1.4% of the outline is metal
  {"strand",  {160e6, 1, 1.57e6, 1, 0, 77}},
};
// A building shell is mostly air: strengths are over the whole plan.
static const std::map<std::string, Mat> SHELL_MAT = {
  {"rc",     {9e5, 1600, 300, 130, .6, 5.0}}, {"rc_old", {4e5, 540, 100, 45, .6, 5.2}}, {"mega", {2.4e6, 4300, 900, 330, .6, 6.5}},
  {"steel",  {8e5, 1400, 1400, 160, .4, 3.0}}, {"brick", {6e5, 600, 12, 36, .6, 6.5}}, {"timber", {2e5, 300, 200, 40, .4, 2.2}},
};
struct Soil { double bear, E; bool soft; };              // allowable pressure under a foot, stiffness, loose ground
static const std::map<std::string, Soil> SOIL = {
  {"rock_strong", {10000, 2e7, false}}, {"rock", {5000, 1e7, false}}, {"rock_weak", {3000, 3e6, false}}, {"soil", {300, 8e4, true}}, {"fill", {100, 3e4, true}},
};
constexpr double BEAR_BREAK = 3;                         // a foot gives way at three times the allowable pressure
constexpr double WORK = .6;                              // working limit as a share of breaking
constexpr double SEAT = 4;                               // a beam lands on a floor edge or a column, stronger than the plan on average
constexpr double KA = .3;                                // push of retained fill
constexpr double FILL_FACE = 1.5;                        // an upright face of loose ground taller than this needs a wall
constexpr double DOWEL = 300;                            // sideways hold of the pins in a bearing, kPa of its patch
constexpr double GAP = .10;                              // pieces this close count as touching
constexpr double WIND_CF = 1.3;

enum Kind : uint8_t { GROUND, FOUNDATION, COLUMN, WALL, RETAINING, SLAB, BEAM, STAIR, BRIDGE, TRUSS, ARCH, CABLE, SHELL, KINDS };
constexpr double WHOLE = 1e9;
struct KindInfo { const char* name; const char* mat; double live; double cell[3]; int cut; };     // cut: which sections to test, 1 along, 2 up, 4 across
static const KindInfo KIND[KINDS] = {
  {"ground", "rock", 0, {WHOLE, WHOLE, WHOLE}, 0},   {"foundation", "rc", 0, {8, WHOLE, 8}, 0},  {"column", "rc", 0, {WHOLE, 8, WHOLE}, 2},
  {"wall", "rc", 0, {6, 6, WHOLE}, 2},               {"retaining", "rc", 0, {8, WHOLE, WHOLE}, 2}, {"slab", "rc", 5, {6, WHOLE, 6}, 5},
  {"beam", "rc", 0, {6, WHOLE, WHOLE}, 1},           {"stair", "rc", 5, {6, WHOLE, WHOLE}, 1},   {"bridge", "box", 5, {6, WHOLE, WHOLE}, 1},
  {"truss", "lattice", 5, {6, WHOLE, WHOLE}, 1},     {"arch", "rc", 0, {WHOLE, WHOLE, WHOLE}, 0}, {"cable", "strand", 0, {WHOLE, WHOLE, WHOLE}, 0},
  {"shell", "rc", 0, {6, 6, 6}, 0},
};
inline bool is_line(int k) { return k == BEAM || k == STAIR || k == BRIDGE || k == TRUSS || k == ARCH || k == CABLE; }
inline bool is_laid(int k) { return k == STAIR || k == BRIDGE || k == TRUSS; }      // these rest on what is under them

enum JointType : uint8_t { FIXED, PIN, REST };
struct Joint {
  int a, b;                                              // the ground, or whatever is underneath, is on the a side
  double f[9], p[3], ra[3], rb[3];                       // normal a to b and two directions in the patch; the place; the arms from both middles
  double w1, w2, area;
  double k[6];                                           // springs: push, two slides, twist, two bends
  double fc, ft, v, mu;
  JointType type; bool earth, foot, anchor, outer, basal, bearing, slides, cable;
};
struct Piece { std::string id, group, mat; int kind, igroup = -1; double cen[3], size[3], rot[9], gust[2] = {1, 1}; Mat m; double live; bool anchor, firm, line; };
struct Cover { int g, o, face; double area, p[3], sink; };     // something in front of an upright face of loose ground

struct City {
  std::string name; double base, wind, edge;
  std::vector<Piece> piece; std::unordered_map<std::string, int> index; std::vector<std::string> err, group;
  // blocks
  int nb = 0; std::vector<double> pos, half, rot, nib, dead, live, vol, wx, wz; std::vector<int> pc, st; std::vector<uint8_t> flat, held, soft, isground, kind;
  int ns = 0;                                            // structures: named groups, or everything cast together
  std::vector<Joint> joint; std::vector<Cover> cover; std::vector<int> soft_blocks;
  std::vector<int> adj0, adj;                            // joints of each block
  const Mat& mat(int b) const { return piece[pc[b]].m; }

  double coarse;                                         // blocks of whole buildings this many times bigger than usual

  explicit City(const Json& d, double coarse_ = 1) : coarse(coarse_) {
    name = d.text("name", "city"); base = d.number("base", 0); wind = d.number("wind", 1); edge = d.number("edge", 250);
    auto* ps = d.find("pieces"); if (!ps) throw std::runtime_error("the city has no list of pieces");
    split(*ps); touch_all(d);
  }

 private:
  struct Inner { int a, b, ax; double p[3], d1, d2; };
  std::vector<Inner> inner;

  static void frame(const double* p, const double* q, double& len, double* R) {      // axes of a piece that runs from p to q: along, up, across, as columns
    double x[3], s[3]; len = 0; for (int k = 0; k < 3; k++) { x[k] = q[k]-p[k]; len += x[k]*x[k]; } len = std::sqrt(len); for (double& v : x) v /= len;
    double Y[3] = {0, 1, 0}; cross3(x, Y, s); double l = std::sqrt(dot3(s, s)); if (l > 1e-6) for (double& v : s) v /= l; else { s[0] = s[1] = 0; s[2] = 1; }
    double u[3]; cross3(s, x, u); for (int k = 0; k < 3; k++) { R[3*k] = x[k]; R[3*k+1] = u[k]; R[3*k+2] = s[k]; }
  }
  static bool vec(const Json* j, double* o) { if (!j || j->type != Json::Array || j->list.size() < 3) return false; for (int k = 0; k < 3; k++) o[k] = j->list[k].num; return true; }
  int block(int piece_, const double* c, const double* h, const double* R, double nib_) {
    pos.insert(pos.end(), c, c+3); half.insert(half.end(), h, h+3); rot.insert(rot.end(), R, R+9); pc.push_back(piece_); nib.push_back(nib_); return nb++; }

  void split(const Json& ps) {
    std::unordered_map<std::string, int> groups; int count = (int)ps.list.size(); piece.reserve(count);
    for (int i = 0; i < count; i++) {
      const Json& p = ps.list[i]; Piece q; std::string kn = p.text("kind", "?");
      q.id = p.has("id") ? p.text("id", "") : kn+std::to_string(i); if (q.id.empty() && p.find("id")->type == Json::Number) { char b[40]; snprintf(b, sizeof b, "%g", p.find("id")->num); q.id = b; }
      auto fail = [&](const std::string& w) { throw std::runtime_error(q.id+": "+w); };
      q.kind = -1; for (int k = 0; k < KINDS; k++) if (kn == KIND[k].name) q.kind = k;
      if (q.kind < 0) { std::string all; for (auto& k : KIND) all += std::string(all.empty() ? "" : ", ")+k.name; fail("unknown kind "+kn+". Use one of "+all); }
      if (index.count(q.id)) err.push_back("two pieces are called "+q.id); index[q.id] = i;
      const KindInfo& K = KIND[q.kind]; q.line = p.has("from"); q.anchor = p.flag("anchor"); q.firm = p.flag("firm"); q.group = p.flag("group") ? p.text("group", "") : ""; q.live = p.number("live", K.live);
      if (!q.group.empty()) { auto it = groups.emplace(q.group, (int)group.size()); if (it.second) group.push_back(q.group); q.igroup = it.first->second; }
      q.mat = p.text("mat", K.mat); if (auto* g = p.find("gust"); g && g->type == Json::Array && g->list.size() == 2) { q.gust[0] = g->list[0].num; q.gust[1] = g->list[1].num; }
      if (q.kind == GROUND) { if (!SOIL.count(q.mat)) fail("unknown ground "+q.mat); q.m = MAT.at(SOIL.at(q.mat).soft ? "fill" : "rock"); }
      else { auto& T = q.kind == SHELL ? SHELL_MAT : MAT; auto it = T.find(q.mat); if (it == T.end()) fail("unknown material "+q.mat+" for a "+K.name); q.m = it->second; }
      double str = p.number("strength", 1); q.m.fc *= str; q.m.ft *= str; q.m.v *= str; q.m.rho = p.number("weight", q.m.rho);

      double S[3], c[3], R[9] = {1, 0, 0, 0, 1, 0, 0, 0, 1}, A[3], B[3]; const Json* size = p.find("size"); if (!size) fail("needs a size");
      double w = 0, dep = 0;
      if (q.line) {
        if (!vec(p.find("from"), A) || !vec(p.find("to"), B)) fail("from and to need three numbers each");
        double L; frame(A, B, L, R); w = size->type == Json::Array ? size->list.at(0).num : size->num; dep = size->type == Json::Array && size->list.size() > 1 ? size->list[1].num : w;
        if (q.kind == CABLE) w = dep = w*.886;
        S[0] = L; S[1] = dep; S[2] = w; for (int k = 0; k < 3; k++) c[k] = (A[k]+B[k])/2;
        if (q.kind != CABLE && q.kind != ARCH) for (int k = 0; k < 3; k++) c[k] -= R[3*k+1]*dep/2;      // the line runs along the top face
      } else {
        if (!vec(size, S)) fail("size needs three numbers");
        double yaw = std::fmod(p.number("yaw", 0), 360); if (yaw < 0) yaw += 360;
        double half_turn = std::fmod(yaw, 180); if (half_turn == 90) std::swap(S[0], S[2]); else if (half_turn != 0) { double t = yaw*M_PI/180, co = std::cos(t), si = std::sin(t); double T[9] = {co, 0, si, 0, 1, 0, -si, 0, co}; std::copy(T, T+9, R); }
        if (vec(p.find("foot"), c)) c[1] += S[1]/2; else if (vec(p.find("top"), c)) c[1] -= S[1]/2; else if (!vec(p.find("mid"), c)) fail("needs foot, top, mid, or from and to");
      }
      if (!(std::min({S[0], S[1], S[2]}) > 0)) fail("size must be more than nothing");
      std::copy(c, c+3, q.cen); std::copy(S, S+3, q.size); std::copy(R, R+9, q.rot);

      if (q.kind == ARCH) {
        if (!q.line) fail("an arch needs from and to"); int N = (int)p.number("parts", 10); double rise = p.number("rise", 0); std::vector<std::array<double, 3>> pt(N+1);
        for (int m = 0; m <= N; m++) { double t = (double)m/N; for (int k = 0; k < 3; k++) pt[m][k] = A[k]+(B[k]-A[k])*t; pt[m][1] += 4*rise*t*(1-t); }
        for (int m = 0; m < N; m++) { double l, r[9], mid[3]; frame(pt[m].data(), pt[m+1].data(), l, r); for (int k = 0; k < 3; k++) mid[k] = (pt[m][k]+pt[m+1][k])/2; double h[3] = {l/2, dep/2, w/2}; int b = block(i, mid, h, r, m == 0 || m == N-1 ? .15 : 0); if (m) inner.push_back({b-1, b, 3, {pt[m][0], pt[m][1], pt[m][2]}, dep, w}); }
        piece.push_back(std::move(q)); continue;
      }
      double cell[3]; for (int k = 0; k < 3; k++) cell[k] = K.cell[k]*(q.kind == SHELL ? coarse : 1);
      if (auto* z = p.find("cell")) { if (z->type == Json::Number) cell[0] = cell[1] = cell[2] = z->num; else if (!vec(z, cell)) fail("cell needs one number or three"); if (q.kind == SHELL) for (double& v : cell) v *= coarse; }
      if ((q.kind == WALL || q.kind == RETAINING) && S[2] > S[0]) std::swap(cell[0], cell[2]);
      int n[3]; double h[3]; for (int k = 0; k < 3; k++) { n[k] = std::max(1, (int)std::ceil(S[k]/cell[k]-.25)); h[k] = S[k]/n[k]/2; }
      bool line = is_line(q.kind);
      if (n[0]*n[1]*n[2] == 1) block(i, c, h, R, line ? .15 : 0);
      else {
        int first = nb;
        for (int x = 0; x < n[0]; x++) for (int y = 0; y < n[1]; y++) for (int z = 0; z < n[2]; z++) {
          double l[3] = {(2*x+1)*h[0]-S[0]/2, (2*y+1)*h[1]-S[1]/2, (2*z+1)*h[2]-S[2]/2}, m[3]; for (int k = 0; k < 3; k++) m[k] = c[k]+R[3*k]*l[0]+R[3*k+1]*l[1]+R[3*k+2]*l[2];
          block(i, m, h, R, line && (x == 0 || x == n[0]-1) ? .15 : 0); }
        auto at = [&](int x, int y, int z) { return first+(x*n[1]+y)*n[2]+z; };
        for (int ax = 0; ax < 3; ax++) for (int x = 0; x < n[0]-(ax == 0); x++) for (int y = 0; y < n[1]-(ax == 1); y++) for (int z = 0; z < n[2]-(ax == 2); z++) {
          Inner j; j.a = at(x, y, z); j.b = at(x+(ax == 0), y+(ax == 1), z+(ax == 2)); j.ax = ax; for (int k = 0; k < 3; k++) j.p[k] = pos[3*j.a+k]+R[3*k+ax]*h[ax]; j.d1 = 2*h[(ax+1)%3]; j.d2 = 2*h[(ax+2)%3]; inner.push_back(j); }
      }
      piece.push_back(std::move(q));
    }
    flat.resize(nb); isground.resize(nb); kind.resize(nb); dead.resize(nb); live.resize(nb); vol.resize(nb);
    for (int b = 0; b < nb; b++) {
      const double *R = &rot[9*b], *h = &half[3*b]; const Piece& p = piece[pc[b]]; bool f = true; for (int k = 0; k < 9; k++) f &= std::fabs(R[k]-(k%4 ? 0 : 1)) < 1e-9;
      flat[b] = f; kind[b] = p.kind; isground[b] = p.kind == GROUND; vol[b] = 8*h[0]*h[1]*h[2]; dead[b] = p.m.rho*vol[b]; live[b] = p.live*4*h[0]*h[2]*std::fabs(R[4]);
    }
  }

  void touch_all(const Json& d) {
    std::vector<double> h = half; for (int b = 0; b < nb; b++) h[3*b] += nib[b];
    std::vector<Contact> con = contacts(nb, pos.data(), h.data(), rot.data(), flat.data(), pc.data(), GAP);
    auto upright = [](const Contact& c) { return std::fabs(c.f[1]) > .7; };
    // ground that is held by the earth: touches the bottom of the world, or lies on ground that is. The rest is a load that must be carried.
    held.assign(nb, 0); for (int b = 0; b < nb; b++) held[b] = isground[b] && (pos[3*b+1]-half[3*b+1] <= base+.05 || piece[pc[b]].firm);      // firm: pretend it cannot move, to test one part of a city by itself
    std::vector<const Contact*> gg; for (auto& c : con) if (isground[c.a] && isground[c.b] && upright(c)) gg.push_back(&c);
    std::vector<double> cov(nb);
    for (int it = 0; it < 200 && !gg.empty(); it++) {
      std::fill(cov.begin(), cov.end(), 0); bool same = true; for (auto* c : gg) { int hi = c->f[1] > 0 ? c->b : c->a, lo = c->f[1] > 0 ? c->a : c->b; if (held[lo]) cov[hi] += c->area; }
      for (int b = 0; b < nb; b++) if (isground[b] && !held[b] && cov[b] > .6*4*half[3*b]*half[3*b+2]) { held[b] = 2; same = false; }
      if (same) break;
    }
    for (auto& x : held) x = x != 0;
    soft.assign(nb, 0); for (int b = 0; b < nb; b++) { soft[b] = held[b] && SOIL.at(piece[pc[b]].mat).soft; if (soft[b] && flat[b]) soft_blocks.push_back(b); }
    for (auto& c : con) if (!upright(c) && (soft[c.a] || soft[c.b])) { bool s = soft[c.a]; double nx = s ? c.f[0] : -c.f[0], nz = s ? c.f[2] : -c.f[2]; Cover v; v.g = s ? c.a : c.b; v.o = s ? c.b : c.a; v.face = std::fabs(nx) > std::fabs(nz) ? (nx > 0 ? 0 : 1) : (nz > 0 ? 2 : 3); v.area = c.area; v.sink = c.sink; std::copy(c.p, c.p+3, v.p); cover.push_back(v); }

    // what each pair of pieces was told to be, if anything
    std::map<std::pair<int, int>, std::pair<std::string, bool>> told;
    if (auto* js = d.find("joints")) for (auto& q : js->list) {
      std::string a = q.text("a", ""), b = q.text("b", ""), ty = q.text("type", ""); auto x = index.find(a), y = index.find(b);
      if (x == index.end() || y == index.end()) { err.push_back("joint between "+a+" and "+b+": no such piece"); continue; }
      if (ty != "fixed" && ty != "pin" && ty != "rest" && ty != "none" && ty != "anchor") throw std::runtime_error("joint between "+a+" and "+b+": unknown type "+ty);
      told[std::minmax(x->second, y->second)] = {ty, false};
    }
    joint.reserve(con.size()+inner.size());
    for (auto& c : con) {
      if (held[c.a] && held[c.b]) continue;
      Joint j{}; j.a = c.a; j.b = c.b; std::copy(c.f, c.f+9, j.f); bool turn = held[c.b]; if (!turn && !held[c.a] && c.f[1] < -.7) turn = true;
      if (turn) { std::swap(j.a, j.b); for (int k = 0; k < 3; k++) j.f[k] *= -1; }
      bool up = upright(c), e = held[j.a], keep = true, sock = c.sink > .15; int ka = kind[j.a], kb = kind[j.b], g1 = piece[pc[j.a]].igroup, g2 = piece[pc[j.b]].igroup; bool other = g1 >= 0 && g2 >= 0 && g1 != g2 && !e; int t = FIXED;
      if (other && up) t = REST;
      if (other && !up && !(is_line(ka) || is_line(kb))) keep = false;                          // buildings that only touch side by side do not hold each other
      bool la = is_laid(ka), lb = is_laid(kb), cab = ka == CABLE || kb == CABLE;
      if (!e && (la || lb)) { t = up && !sock ? REST : PIN; if (la && lb && ((ka == kb && ka == TRUSS) || (g1 >= 0 && g1 == g2))) t = FIXED; }     // lengths of one deck, named as one group, run through
      if (!e && cab) t = PIN;
      bool foot = e && up && j.f[1] > 0; if (foot) t = REST;
      if (e && up && j.f[1] <= 0 && !is_line(kb)) keep = false;
      if (e && !up) { if (!is_line(kb) && kb != SLAB) keep = false; if (soft[j.a]) keep = false; t = PIN; }
      if (e && kb == CABLE) t = PIN; if (e && kb == ARCH) t = FIXED; if (kb == CABLE || kb == ARCH) foot = false;
      bool anchor = false;
      if (!told.empty()) { auto it = told.find(std::minmax(pc[j.a], pc[j.b])); if (it != told.end()) { it->second.second = true; const std::string& ty = it->second.first; if (ty == "none") keep = false; else { keep = true; t = ty == "pin" ? PIN : ty == "rest" ? REST : FIXED; if (ty == "anchor") anchor = true; } } }
      if (e && piece[pc[j.b]].anchor) anchor = true;
      if (e && piece[pc[j.a]].firm) anchor = keep = true;
      if (anchor) t = FIXED;
      if (!keep) continue;
      j.type = (JointType)t; j.earth = e; j.foot = foot; j.anchor = anchor; j.outer = true; std::copy(c.p, c.p+3, j.p); j.w1 = c.w1; j.w2 = c.w2; j.area = c.area; joint.push_back(j);
    }
    for (auto& t : told) if (!t.second.second) err.push_back("joint between "+piece[t.first.first].id+" and "+piece[t.first.second].id+": they do not touch");
    for (auto& q : inner) { Joint j{}; j.a = q.a; j.b = q.b; int ax = q.ax == 3 ? 0 : q.ax; const double* R = &rot[9*q.a]; for (int m = 0; m < 3; m++) for (int k = 0; k < 3; k++) j.f[3*m+k] = R[3*k+(ax+m)%3]; j.type = FIXED; std::copy(q.p, q.p+3, j.p); j.w1 = q.d1; j.w2 = q.d2; j.area = q.d1*q.d2; joint.push_back(j); }
    for (auto& j : joint) strengths(j);
    // structures: named groups, or everything cast together
    std::vector<int> up(nb); std::iota(up.begin(), up.end(), 0); std::function<int(int)> root = [&](int x) { while (up[x] != x) x = up[x] = up[up[x]]; return x; };
    for (auto& j : joint) if (j.type == FIXED && !j.earth) { int a = root(j.a), b = root(j.b); if (a != b) up[std::max(a, b)] = std::min(a, b); }
    std::vector<int> num(group.size()+nb, -1); st.resize(nb); for (int b = 0; b < nb; b++) { int g = piece[pc[b]].igroup, key = g >= 0 ? g : (int)group.size()+root(b); if (num[key] < 0) num[key] = ns++; st[b] = num[key]; }
    for (auto& j : joint) j.basal = (j.foot && !j.anchor) || (j.type == REST && std::fabs(j.f[1]) > .7 && !j.earth && st[j.a] != st[j.b] && !is_laid(kind[j.b]));
    // wind on every face nothing covers
    std::vector<double> cv(3*(size_t)nb, 0); auto hide = [&](int b, const double* n, double area) { double best = -1; int d = 0; for (int k = 0; k < 3; k++) { double v = std::fabs(rot[9*b+k]*n[0]+rot[9*b+3+k]*n[1]+rot[9*b+6+k]*n[2]); if (v > best) { best = v; d = k; } } cv[3*b+d] += area; };
    for (auto& c : con) { hide(c.a, c.f, c.area); hide(c.b, c.f, c.area); }
    for (auto& q : inner) { int ax = q.ax == 3 ? 0 : q.ax; cv[3*q.a+ax] += q.d1*q.d2; cv[3*q.b+ax] += q.d1*q.d2; }
    wx.resize(nb); wz.resize(nb);
    for (int b = 0; b < nb; b++) { const double *h = &half[3*b], *R = &rot[9*b]; double A[3] = {8*h[1]*h[2], 8*h[0]*h[2], 8*h[0]*h[1]}, x = 0, y = 0; for (int k = 0; k < 3; k++) { double f = std::max(A[k]-cv[3*b+k], 0.); x += f*std::fabs(R[k]); y += f*std::fabs(R[6+k]); }
      double z = std::max(pos[3*b+1]-base, 2.5), q = 3.7*std::pow(std::min(z, 500.)/500, .16)*WIND_CF*.5*wind*(kind[b] == TRUSS ? .35 : 1); wx[b] = q*x*piece[pc[b]].gust[0]; wz[b] = q*y*piece[pc[b]].gust[1]; }
    adj0.assign(nb+1, 0); for (auto& j : joint) { adj0[j.b+1]++; if (!j.earth) adj0[j.a+1]++; } for (int b = 0; b < nb; b++) adj0[b+1] += adj0[b];
    adj.resize(adj0[nb]); std::vector<int> w(adj0.begin(), adj0.end()-1); for (int i = 0; i < (int)joint.size(); i++) { adj[w[joint[i].b]++] = i; if (!joint[i].earth) adj[w[joint[i].a]++] = i; }
  }

  double reach_along(int b, const double* n) const { const double *R = &rot[9*b], *h = &half[3*b]; double s = 0; for (int k = 0; k < 3; k++) s += std::fabs(R[k]*n[0]+R[3+k]*n[1]+R[6+k]*n[2])*h[k]; return 2*s; }
  void strengths(Joint& j) const {
    for (int k = 0; k < 3; k++) { j.ra[k] = j.p[k]-pos[3*j.a+k]; j.rb[k] = j.p[k]-pos[3*j.b+k]; }
    const Mat &A = mat(j.a), &B = mat(j.b); int ka = kind[j.a], kb = kind[j.b]; bool e = j.earth, lb = is_laid(kb); j.cable = kb == CABLE || (!e && ka == CABLE);
    j.fc = std::min(A.fc, B.fc); j.ft = std::min(A.ft, B.ft); j.v = std::min(A.v, B.v); j.mu = std::min(A.mu, B.mu);      // the weaker side
    double soilE = 1e7;
    if (e) { const Soil& s = SOIL.at(piece[pc[j.a]].mat); soilE = s.E; j.fc = std::min(s.bear*BEAR_BREAK, B.fc); j.ft = j.v = 0; j.mu = .6; if (j.type != REST && !soft[j.a]) { j.ft = std::min(500., B.ft); j.v = std::min(1000., B.v); } }
    if (j.cable) j.fc = j.ft = j.v = 1e9;
    if (j.anchor && e) j.ft = j.v = 1000;
    if (j.type == REST) j.ft = j.v = 0;
    bool pin = j.type == PIN && !j.cable && !e; if (pin) j.ft *= .5;
    if (!e && j.outer && (ka == SHELL) != (kb == SHELL)) { const Mat &s = kb == SHELL ? B : A, &o = kb == SHELL ? A : B; j.fc = std::min(s.fc*SEAT, o.fc); j.ft = std::min(s.ft*SEAT, o.ft); j.v = std::min(s.v*SEAT, o.v); if (j.type == REST) j.ft = j.v = 0; if (pin) j.ft *= .5; }
    // springs: half of each block in line
    double flex = reach_along(j.b, j.f)/2/B.E+(e ? std::sqrt(j.area)/2/soilE : reach_along(j.a, j.f)/2/A.E), kn = j.area/flex, sh = kb == SHELL ? .2 : .4, a = j.w1*j.w1, b = j.w2*j.w2;
    double k[6] = {kn, kn*sh, kn*sh, kn*sh*.3*a*b/(a+b), kn*b/12, kn*a/12}; if (j.type == PIN) k[4] = k[5] = 0; if (j.cable) k[3] = k[4] = k[5] = 0;
    if (j.type == REST && lb) { k[1] = std::min(k[1], 2000*j.area); k[2] = std::min(k[2], 2000*j.area); k[3] *= .02; if (j.outer && !e) { j.ft = DOWEL/2; j.v = DOWEL; j.bearing = true; } }      // a bearing slides a little rather than push its piers apart
    j.slides = j.outer && j.type == PIN && (lb || is_laid(ka)); std::copy(k, k+6, j.k);
  }
};
