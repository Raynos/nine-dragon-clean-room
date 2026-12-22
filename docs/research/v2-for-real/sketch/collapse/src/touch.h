// Which boxes touch, over what patch, and what lies straight below a point. A tree of boxes keeps both cheap.
#pragma once
#include <cfloat>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <utility>
#include <vector>

inline double dot3(const double* a, const double* b) { return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }
inline void cross3(const double* a, const double* b, double* o) { o[0] = a[1]*b[2]-a[2]*b[1]; o[1] = a[2]*b[0]-a[0]*b[2]; o[2] = a[0]*b[1]-a[1]*b[0]; }

struct BoxTree {
  struct Node { float lo[3], hi[3]; int first, count, right; };
  std::vector<int> ord; std::vector<Node> node; std::vector<float> lo, hi;
  void build(std::vector<float> l, std::vector<float> h) { lo = std::move(l); hi = std::move(h); int n = (int)lo.size()/3; ord.resize(n); for (int i = 0; i < n; i++) ord[i] = i; node.clear(); node.reserve(2*n+2); if (n) part(0, n); }
  bool empty() const { return node.empty(); }
 private:
  int part(int first, int count) {
    int me = (int)node.size(); node.emplace_back(); float cl[3], ch[3], *nl = node[me].lo, *nh = node[me].hi;
    for (int k = 0; k < 3; k++) { nl[k] = cl[k] = FLT_MAX; nh[k] = ch[k] = -FLT_MAX; }
    for (int i = first; i < first+count; i++) { int b = ord[i]; for (int k = 0; k < 3; k++) { float l = lo[3*b+k], h = hi[3*b+k], c = l+h; nl[k] = std::min(nl[k], l); nh[k] = std::max(nh[k], h); cl[k] = std::min(cl[k], c); ch[k] = std::max(ch[k], c); } }
    node[me].first = first; node[me].count = count; node[me].right = -1; if (count <= 4) return me;
    int ax = 0; for (int k = 1; k < 3; k++) if (ch[k]-cl[k] > ch[ax]-cl[ax]) ax = k;
    if (ch[ax]-cl[ax] < 1e-6f && count <= 16) return me;
    int l = first, r = first+count-1, m = first+count/2; auto key = [&](int i) { return lo[3*ord[i]+ax]+hi[3*ord[i]+ax]; };      // where two boxes are equally good (rubble on the line between them) the order here decides, so it is fixed
    while (l < r) { float p = key((l+r)/2); int i = l, j = r; while (i <= j) { while (key(i) < p) i++; while (key(j) > p) j--; if (i <= j) { std::swap(ord[i], ord[j]); i++; j--; } } if (m <= j) r = j; else if (m >= i) l = i; else break; }
    part(first, m-first); int next = part(m, first+count-m); node[me].right = next; node[me].count = 0; return me;
  }
};

struct Contact { int a, b; double p[3], f[9], w1, w2, area, sink; };     // f: normal a to b, then two directions in the patch. sink: how far one is inside the other

namespace touching {
struct Poly { int n; double v[64][3]; };
inline void clip(Poly& p, const double* n, double d) {                    // keep n.x <= d
  Poly o; o.n = 0;
  for (int i = 0; i < p.n; i++) { double *a = p.v[i], *b = p.v[(i+1)%p.n], da = dot3(n, a)-d, db = dot3(n, b)-d;
    if (da <= 0 && o.n < 64) memcpy(o.v[o.n++], a, 24);
    if (((da < 0 && db > 0) || (da > 0 && db < 0)) && o.n < 64) { double t = da/(da-db); for (int k = 0; k < 3; k++) o.v[o.n][k] = a[k]+t*(b[k]-a[k]); o.n++; } }
  p = o;
}
// Two turned boxes, each half a gap larger: the shape they share is cut out face by face, and its thin side is the direction of the contact.
inline bool turned(const double* pa, const double* ha, const double* Ra, const double* pb, const double* hb, const double* Rb, double gap, Contact& c) {
  double g = gap*.5; static thread_local Poly faces[12]; int nf = 0; const double *P[2] = {pa, pb}, *H[2] = {ha, hb}, *R[2] = {Ra, Rb};
  for (int s = 0; s < 2; s++) {
    const double *p = P[s], *h = H[s], *r = R[s], *q = P[1-s], *hq = H[1-s], *rq = R[1-s]; double gs = g-(s ? 1e-4 : 0), gq = g-(s ? 0 : 1e-4);      // one box a hair smaller, so flush sides are not counted twice
    for (int k = 0; k < 3; k++) for (int sg = -1; sg <= 1; sg += 2) {
      int u = (k+1)%3, v = (k+2)%3; Poly f; f.n = 4; static const int su[4] = {-1, 1, 1, -1}, sv[4] = {-1, -1, 1, 1};
      for (int i = 0; i < 4; i++) for (int x = 0; x < 3; x++) f.v[i][x] = p[x]+r[3*x+k]*sg*(h[k]+gs)+r[3*x+u]*su[i]*(h[u]+gs)+r[3*x+v]*sv[i]*(h[v]+gs);
      for (int m = 0; m < 3 && f.n; m++) { double n[3] = {rq[m], rq[3+m], rq[6+m]}, o = dot3(n, q); clip(f, n, o+hq[m]+gq); for (double& x : n) x = -x; if (f.n) clip(f, n, -o+hq[m]+gq); }
      if (f.n >= 3) faces[nf++] = f; }
  }
  if (nf < 3) return false;
  double r0[3] = {0, 0, 0}, vol = 0, cen[3] = {0, 0, 0}; int cnt = 0;
  for (int i = 0; i < nf; i++) for (int j = 0; j < faces[i].n; j++, cnt++) for (int k = 0; k < 3; k++) r0[k] += faces[i].v[j][k];
  for (double& x : r0) x /= cnt;
  for (int i = 0; i < nf; i++) for (int j = 1; j+1 < faces[i].n; j++) { double a[3], b[3], e[3], x[3]; for (int k = 0; k < 3; k++) { a[k] = faces[i].v[0][k]-r0[k]; b[k] = faces[i].v[j][k]-r0[k]; e[k] = faces[i].v[j+1][k]-r0[k]; } cross3(b, e, x); double v = std::fabs(dot3(a, x))/6; vol += v; for (int k = 0; k < 3; k++) cen[k] += v*(r0[k]+(a[k]+b[k]+e[k])/4); }
  if (vol < 1e-6) return false; for (double& x : cen) x /= vol;
  double best = 1e9, ex[2][3]; int bs = 0, bk = 0;
  for (int s = 0; s < 2; s++) for (int k = 0; k < 3; k++) { double n[3] = {R[s][k], R[s][3+k], R[s][6+k]}, lo = 1e18, hi = -1e18; for (int i = 0; i < nf; i++) for (int j = 0; j < faces[i].n; j++) { double d = dot3(n, faces[i].v[j]); lo = std::fmin(lo, d); hi = std::fmax(hi, d); } ex[s][k] = hi-lo; if (hi-lo < best-1e-6) { best = hi-lo; bs = s; bk = k; } }
  int u = (bk+1)%3, v = (bk+2)%3; double e1 = ex[bs][u], e2 = ex[bs][v], w1 = e1-2*g, w2 = e2-2*g, area = w1 > 0 && w2 > 0 ? vol/best*w1*w2/(e1*e2) : 0; if (w1 < .06 || w2 < .06 || area < .004) return false;
  double s = std::sqrt(std::fmin(1, area/(w1*w2))); const double* r = R[bs]; double n[3] = {r[bk], r[3+bk], r[6+bk]}, d[3] = {pb[0]-pa[0], pb[1]-pa[1], pb[2]-pa[2]}, sg = dot3(n, d) < 0 ? -1 : 1;
  for (int k = 0; k < 3; k++) { c.p[k] = cen[k]; c.f[k] = sg*n[k]; c.f[3+k] = r[3*k+u]; c.f[6+k] = r[3*k+v]; }
  c.w1 = w1*s; c.w2 = w2*s; c.area = area; c.sink = best-2*g; return true;
}
inline bool square(const double* pa, const double* ha, const double* pb, const double* hb, double gap, Contact& c) {
  double ov[3], mid[3]; for (int k = 0; k < 3; k++) { double l = std::fmax(pa[k]-ha[k], pb[k]-hb[k]), h = std::fmin(pa[k]+ha[k], pb[k]+hb[k]); ov[k] = h-l; mid[k] = (l+h)*.5; if (ov[k] < -gap) return false; }
  int m = ov[0] < ov[1] ? (ov[0] < ov[2] ? 0 : 2) : (ov[1] < ov[2] ? 1 : 2), u = (m+1)%3, v = (m+2)%3; if (ov[u] < .02 || ov[v] < .02) return false;
  memset(c.f, 0, 72); c.f[m] = pb[m] >= pa[m] ? 1 : -1; c.f[3+u] = 1; c.f[6+v] = 1; memcpy(c.p, mid, 24); c.w1 = ov[u]; c.w2 = ov[v]; c.area = ov[u]*ov[v]; c.sink = ov[m]; return true;
}
}  // namespace touching

inline std::vector<Contact> contacts(int n, const double* pos, const double* half, const double* rot, const uint8_t* flat, const int* piece, double gap) {
  std::vector<float> lo(3*(size_t)n), hi(3*(size_t)n); std::vector<Contact> out;
  for (int i = 0; i < n; i++) for (int k = 0; k < 3; k++) { double e = 0; for (int m = 0; m < 3; m++) e += std::fabs(rot[9*i+3*k+m])*half[3*i+m]; lo[3*i+k] = pos[3*i+k]-e-gap*.51-.001; hi[3*i+k] = pos[3*i+k]+e+gap*.51+.001; }
  BoxTree t; t.build(lo, hi); int st[128];
  for (int i = 0; i < n; i++) { int sp = 0; st[sp++] = 0; const float *a = &lo[3*i], *b = &hi[3*i];
    while (sp) { int q = st[--sp]; const auto& d = t.node[q]; if (d.lo[0] > b[0] || d.hi[0] < a[0] || d.lo[1] > b[1] || d.hi[1] < a[1] || d.lo[2] > b[2] || d.hi[2] < a[2]) continue;
      if (d.right >= 0) { st[sp++] = d.right; st[sp++] = q+1; continue; }
      for (int e = d.first; e < d.first+d.count; e++) { int j = t.ord[e]; if (j <= i || piece[i] == piece[j]) continue; const float *u = &lo[3*j], *v = &hi[3*j]; if (u[0] > b[0] || v[0] < a[0] || u[1] > b[1] || v[1] < a[1] || u[2] > b[2] || v[2] < a[2]) continue;
        Contact c; c.a = i; c.b = j; if (flat[i] && flat[j] ? touching::square(pos+3*i, half+3*i, pos+3*j, half+3*j, gap, c) : touching::turned(pos+3*i, half+3*i, rot+9*i, pos+3*j, half+3*j, rot+9*j, gap, c)) out.push_back(c); } } }
  return out;
}

// The first live box whose top is below the point p, or -1. Boxes are taken by their upright bounds.
inline int below(const BoxTree& t, const double* p, const std::vector<uint8_t>& there) {
  int st[128], sp = 0, best = -1; double by = -1e9; if (!t.empty()) st[sp++] = 0;
  while (sp) { int m = st[--sp]; const auto& d = t.node[m]; if (d.lo[0] > p[0] || d.hi[0] < p[0] || d.lo[2] > p[2] || d.hi[2] < p[2] || d.lo[1] > p[1] || d.hi[1] <= by) continue;
    if (d.right >= 0) { st[sp++] = d.right; st[sp++] = m+1; continue; }
    for (int e = d.first; e < d.first+d.count; e++) { int j = t.ord[e]; if (!there[j]) continue; const float *l = &t.lo[3*j], *h = &t.hi[3*j]; if (l[0] <= p[0] && h[0] >= p[0] && l[2] <= p[2] && h[2] >= p[2] && l[1] < p[1] && h[1] > by && h[1] <= p[1]+.6) { by = h[1]; best = j; } } }
  return best;
}
