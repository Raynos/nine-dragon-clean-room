// The load trace and the collapse: the city as drawn, then what gives way, round by round, until it stands still.
// Every structure that hangs together is solved on its own, and only again when something in it changed.
#pragma once
#include <functional>
#include <memory>
#include <set>
#include <time.h>
#include "city.h"
#include "linsys.h"
#include "touch.h"
#include "pool.h"

struct Options {
  double sudden = 1.5, impact = 2, after_wind = .2, radius = 8, at[3] = {0, 0, 0};
  int max_rounds = 60; bool blast = false, quiet = false;
  bool together = false;                   // for checking only: every structure in step with every other, as the first tool did
};
struct Round { int round, fell, hinged, standing; std::vector<std::string> note; };
static const char* const WHY[5] = {"", "crushed", "pulled apart", "sheared", "bent too far"};
inline double cpu_now() { return clock_gettime_nsec_np(CLOCK_PROCESS_CPUTIME_ID)*1e-9; }
inline double wall_now() { return clock_gettime_nsec_np(CLOCK_UPTIME_RAW)*1e-9; }

using Flags = std::vector<uint8_t>;
using Nums = std::vector<double>;

struct Run {
  const City& c; Pool& pool; Options o; int nb, nj;
  // blocks
  Flags alive, lost_ground, blown, slack, smashed;
  Flags dirty;                             // changed since it was last solved
  Flags judged;                            // 2 solved this round, 1 solved the round before
  Nums soften, rub, hit, lean, W, load, u, rho, cut; std::vector<int> fell; std::vector<std::string> why; Flags cut_why;
  // joints. Q: weight, wind along x, wind along z, six numbers each. Q0: the weight case of the round before
  Flags on, slip, slid; std::vector<std::array<uint8_t, 2>> hinge; std::vector<int> off_at; Nums Q, Q0, use; Flags use_why, use_case;
  Nums tip, tip_lean;                      // structures
  struct First { Nums use, cut, tip, rho, Q, W, u; Flags why, cut_why; } first;            // the loads worth reading: as first drawn if something falls, settled (joints cracked, bearings turned) if nothing does
  std::vector<Round> history; std::set<int> tipped; int rounds = 0, broke = 0, blast_gone = 0, blast_weak = 0; bool has_before = false; double ws = 1, livef = 1;
  std::map<std::string, double> t; std::atomic<long> factors{0}, solves{0}, parts_solved{0}, bodies_solved{0};

  Run(const City& c_, Pool& p, Options o_) : c(c_), pool(p), o(o_), nb(c_.nb), nj((int)c_.joint.size()) {
    alive.resize(nb); for (int b = 0; b < nb; b++) alive[b] = !c.held[b];
    for (auto* v : {&lost_ground, &blown, &slack, &smashed, &judged, &cut_why}) v->assign(nb, 0);
    for (auto* v : {&rub, &hit, &rho, &cut}) v->assign(nb, 0);
    dirty.assign(nb, 1); soften.assign(nb, 1); W.assign(nb, -1); lean.assign(3*(size_t)nb, 0); load.assign(18*(size_t)nb, 0); u.assign(18*(size_t)nb, 0); fell.assign(nb, -1); why.assign(nb, "");
    on.resize(nj); for (int j = 0; j < nj; j++) { auto& q = c.joint[j]; on[j] = alive[q.b] && (q.earth || alive[q.a]); }
    for (auto* v : {&slip, &slid, &use_why, &use_case}) v->assign(nj, 0);
    hinge.assign(nj, {0, 0}); off_at.assign(nj, 1 << 30); Q.assign(18*(size_t)nj, 0); Q0.assign(6*(size_t)nj, 0); use.assign(nj, 0);
    tip.assign(c.ns, 0); tip_lean.assign(3*(size_t)c.ns, 0); owner.assign(nb, nullptr);
    is_cable.resize(nb); reach_of.resize(nb);
    for (int b = 0; b < nb; b++) { is_cable[b] = c.kind[b] == CABLE; reach_of[b] = is_cable[b] ? 0 : std::max({c.half[3*b], c.half[3*b+1], c.half[3*b+2]}); }
  }

  void go() {
    if (!o.blast) { play(0, false); return; }
    // first find out how the sound city carries its load, then blow the hole
    trim(); { auto r = reach(); for (int b = 0; b < nb; b++) if (!r[b]) take(b, "no way down to the ground", 0); } trim();
    ws = o.after_wind; solve(); remember(false); bang();
    say("  blast at ("+num(o.at[0])+", "+num(o.at[1])+", "+num(o.at[2])+") radius "+num(o.radius)+" m: "+std::to_string(blast_gone)+" blocks gone, "+std::to_string(blast_weak)+" weakened");
    trim(); livef = .5; play(1, true);
  }
  static std::string num(double v) { char b[32]; snprintf(b, sizeof b, "%g", v); return b; }
  std::string sname(int s) const { for (int b = 0; b < nb; b++) if (c.st[b] == s) { auto& p = c.piece[c.pc[b]]; return p.group.empty() ? p.id : p.group; } return "?"; }

 private:
  Flags is_cable; Nums reach_of;           // furthest corner along an axis; nothing for a cable, which may spin
  void say(const std::string& s) { if (!o.quiet) { fprintf(stderr, "%s%s\n", isatty(2) ? "\r\033[K" : "", s.c_str()); fflush(stderr); } }
  struct Clock { Run& r; const char* k; double w; Clock(Run& r_, const char* k_) : r(r_), k(k_), w(cpu_now()) {} ~Clock() { r.t[k] += cpu_now()-w; } };

  // ---------------------------------------------------------------- taking things out
  void take(int b, const std::string& w, int rnd) { if (alive[b]) { alive[b] = 0; fell[b] = rnd; why[b] = w; } }
  void mark(int j) { auto& q = c.joint[j]; dirty[q.b] = 1; if (!q.earth) dirty[q.a] = 1; }
  void part_joint(int j) { on[j] = 0; mark(j); }
  void trim() {                            // joints with nothing left on one side
    for (int j = 0; j < nj; j++) if (on[j]) { auto& q = c.joint[j]; if (!alive[q.b] || (q.earth ? lost_ground[q.a] : !alive[q.a])) part_joint(j); }
  }
  // Blocks with a way down to the ground. A piece that merely rests holds up what is on it, never what is under it.
  Flags reach() const {
    Flags ok(nb, 0); std::vector<int> todo;
    for (int j = 0; j < nj; j++) { int b = c.joint[j].b; if (on[j] && c.joint[j].earth && !ok[b]) { ok[b] = 1; todo.push_back(b); } }
    while (!todo.empty()) {
      int b = todo.back(); todo.pop_back();
      for (int e = c.adj0[b]; e < c.adj0[b+1]; e++) {
        int j = c.adj[e]; auto& q = c.joint[j]; if (!on[j] || q.earth) continue;
        int to = q.a == b ? q.b : q.type != REST ? q.a : -1; if (to >= 0 && !ok[to]) { ok[to] = 1; todo.push_back(to); }
      }
    }
    return ok;
  }
  // Loose ground with a tall upright face and nothing in front of it slumps.
  void faces(int rnd, std::vector<std::string>& note) {
    if (c.soft_blocks.empty()) return;
    std::vector<std::array<double, 4>> cov(nb, {0, 0, 0, 0}); std::vector<int> bad;
    for (auto& v : c.cover) if (c.held[v.o] ? !lost_ground[v.o] : alive[v.o]) cov[v.g][v.face] += v.area;
    for (int b : c.soft_blocks) {
      if (lost_ground[b]) continue;
      const double *h = &c.half[3*b], *p = &c.pos[3*b];
      double A[4] = {4*h[1]*h[2], 4*h[1]*h[2], 4*h[1]*h[0], 4*h[1]*h[0]}, edge[4] = {p[0]+h[0], p[0]-h[0], p[2]+h[2], p[2]-h[2]}, worst = 0;
      for (int k = 0; k < 4; k++) { double show = 2*h[1]*(1-std::min(1., cov[b][k]/A[k])); if (show > FILL_FACE && std::fabs(edge[k]) < c.edge-.5) worst = std::max(worst, show); }      // the edge of the world is not a face
      if (worst <= 0) continue;
      char s[80]; snprintf(s, sizeof s, "loose ground with an open face %.0f m high", worst); bad.push_back(b); fell[b] = rnd; why[b] = s; note.push_back(c.piece[c.pc[b]].id+" slumps");
    }
    for (int b : bad) lost_ground[b] = 1;
  }

  // ---------------------------------------------------------------- loads: weight; wind along x; wind along z
  void loads() {
    Clock k(*this, "loads"); double side = 1/200./std::max(ws, .05); Nums push; if (!c.cover.empty()) push.assign(6*(size_t)nb, 0);
    for (auto& v : c.cover) {              // push of retained fill on whatever holds it
      int g = v.g, b = v.o; if (!alive[b] || lost_ground[g] || v.sink >= .3 || c.isground[b]) continue;
      double z = std::max(c.pos[3*g+1]+c.half[3*g+1]-v.p[1], 0.), P = KA*20*z*v.area, F[3] = {0, 0, 0}, arm[3], x[3]; F[v.face < 2 ? 0 : 2] = v.face%2 ? -P : P;
      double h = v.area/std::max((v.face < 2 ? c.half[3*b+2] : c.half[3*b])*2, .1);
      for (int i = 0; i < 3; i++) arm[i] = v.p[i]-c.pos[3*b+i];
      arm[1] -= h/6*std::min(1., h/std::max(2*z, .1)); cross3(arm, F, x);
      for (int i = 0; i < 3; i++) { push[6*b+i] += F[i]; push[6*b+3+i] += x[i]; }
    }
    for (int b = 0; b < nb; b++) {         // sideways: half a per cent of the weight whatever the wind
      double w = c.dead[b]+livef*c.live[b]+rub[b]+hit[b], *f = &load[18*(size_t)b], g[18] = {0};
      if (!push.empty()) for (int i = 0; i < 6; i++) g[i] = push[6*b+i];
      g[1] -= w; g[6] = c.wx[b]+w*side; g[14] = c.wz[b]+w*side;
      if (w != W[b] || !std::equal(g, g+18, f)) { std::copy(g, g+18, f); W[b] = w; dirty[b] = 1; }
    }
  }

  // ---------------------------------------------------------------- parts: everything that hangs together, the ground left out
  struct Part { std::vector<int> body, joint; };
  struct Store { LinSys sys; std::vector<int> body; };
  struct Work { std::shared_ptr<Store> s; Nums k, dg, rhs, x, tot; bool wild = false; };      // stiffness, a little ground under every block, loads, movement, movement with the lean
  std::vector<std::shared_ptr<Store>> owner; std::vector<int> local, part_of; std::vector<Part> part;

  template <class F> std::vector<int> label(F join) const {                   // number the bodies by what they are joined to
    std::vector<int> up(nb); std::iota(up.begin(), up.end(), 0);
    auto root = [&](int x) { while (up[x] != x) x = up[x] = up[up[x]]; return x; };
    for (int j = 0; j < nj; j++) if (!c.joint[j].earth && join(j)) { int a = root(c.joint[j].a), b = root(c.joint[j].b); if (a != b) up[std::max(a, b)] = std::min(a, b); }
    for (int b = 0; b < nb; b++) up[b] = root(b);
    return up;
  }

  void solve() {
    loads(); if (o.together) std::fill(dirty.begin(), dirty.end(), 1);
    {
      Clock k(*this, "parts");
      for (int j = 0; j < nj; j++) if (!on[j]) std::fill(&Q[18*(size_t)j], &Q[18*(size_t)j]+18, 0.);
      for (int b = 0; b < nb; b++) if (!alive[b]) { std::fill(&u[18*(size_t)b], &u[18*(size_t)b]+18, 0.); rho[b] = 0; owner[b].reset(); }
      auto up = label([&](int j) { return on[j]; }); Flags stale(nb, 0); std::vector<int> num(nb, -1); part.clear(); part_of.assign(nb, -1); local.assign(nb, -1);
      for (int b = 0; b < nb; b++) if (alive[b] && dirty[b]) stale[up[b]] = 1;
      for (int b = 0; b < nb; b++) if (alive[b] && stale[up[b]]) {
        int& q = num[up[b]]; if (q < 0) { q = (int)part.size(); part.emplace_back(); }
        part_of[b] = q; local[b] = (int)part[q].body.size(); part[q].body.push_back(b);
      }
      for (int j = 0; j < nj; j++) if (on[j] && part_of[c.joint[j].b] >= 0) part[part_of[c.joint[j].b]].joint.push_back(j);
      for (int b = 0; b < nb; b++) { judged[b] = part_of[b] >= 0 ? 2 : judged[b] ? judged[b]-1 : 0; dirty[b] = 0; }
    }
    Clock k(*this, "solve"); std::vector<int> todo(part.size()); std::iota(todo.begin(), todo.end(), 0);
    std::sort(todo.begin(), todo.end(), [&](int a, int b) { return part[a].body.size() > part[b].body.size(); });
    std::vector<Work> w(part.size());
    if (!o.together) { pool.each((int)todo.size(), [&](int i) { Part& p = part[todo[i]]; Work& q = w[todo[i]]; begin(p, q); for (int it = 0;; it++) { step(p, q); if (it == 7 || !let_go(p, laid_over(p))) break; } sway(p, q); finish(p, q, q.wild); q.s->sys.drop(); Nums().swap(q.s->sys.val); q = Work(); }); return; }
    pool.each((int)todo.size(), [&](int i) { begin(part[i], w[i]); });
    for (int it = 0;; it++) {
      pool.each((int)todo.size(), [&](int i) { step(part[i], w[i]); }); if (it == 7) break;
      bool laid = false, any = false; for (auto& p : part) laid |= laid_over(p);
      for (auto& p : part) any |= let_go(p, laid);
      if (!any) break;
    }
    bool wild = false; pool.each((int)todo.size(), [&](int i) { sway(part[i], w[i]); }); for (auto& q : w) wild |= q.wild;
    for (size_t i = 0; i < part.size(); i++) finish(part[i], w[i], wild);
  }

  void stiffness(const Part& p, Nums& k) const {
    k.resize(6*p.joint.size());
    for (size_t i = 0; i < p.joint.size(); i++) {
      int j = p.joint[i]; auto& q = c.joint[j]; double* K = &k[6*i]; double f = on[j] ? std::max(std::min(soften[q.b], q.earth ? 1 : soften[q.a]), .05) : 0;
      for (int d = 0; d < 6; d++) K[d] = q.k[d]*f;
      if (hinge[j][0]) K[4] = 0;
      if (hinge[j][1]) K[5] = 0;
      if (slip[j]) K[0] *= 1e-3;
      if (slid[j]) { K[1] *= 1e-3; K[2] *= 1e-3; }
    }
  }
  void assemble(const Part& p, LinSys& S, const Nums& k, const Nums& dg) const {
    S.val.assign(36*S.row.size(), 0.);
    for (int i = 0; i < (int)p.body.size(); i++) for (int d = 0; d < 6; d++) S.val[S.col[i]*36+d*7] = dg[2*i+(d > 2)];
    for (size_t i = 0; i < p.joint.size(); i++) {
      const Joint& q = c.joint[p.joint[i]]; const double* K = &k[6*i]; double Ba[3][6], Bb[3][6];         // movement along the three joint directions from each body's six unknowns
      for (int m = 0; m < 3; m++) {
        const double* e = q.f+3*m; double x[3]; cross3(q.rb, e, x); for (int z = 0; z < 3; z++) { Bb[m][z] = e[z]; Bb[m][3+z] = x[z]; }
        if (!q.earth) { cross3(q.ra, e, x); for (int z = 0; z < 3; z++) { Ba[m][z] = e[z]; Ba[m][3+z] = x[z]; } }
      }
      int B = local[q.b], A = q.earth ? -1 : local[q.a]; bool low = B > A;
      double *bb = &S.val[36*S.col[B]], *aa = A < 0 ? nullptr : &S.val[36*S.col[A]], *ab = A < 0 ? nullptr : &S.val[36*(low ? S.slot(B, A) : S.slot(A, B))];
      for (int m = 0; m < 3; m++) {
        double s = K[m]; if (s == 0) continue;
        for (int y = 0; y < 6; y++) {
          double by = s*Bb[m][y]; for (int x = 0; x < 6; x++) bb[6*y+x] += by*Bb[m][x];
          if (!aa) continue;
          double ay = s*Ba[m][y]; for (int x = 0; x < 6; x++) aa[6*y+x] += ay*Ba[m][x];
          if (low) for (int x = 0; x < 6; x++) ab[6*y+x] -= ay*Bb[m][x]; else for (int x = 0; x < 6; x++) ab[6*y+x] -= by*Ba[m][x];
        }
      }
      for (int m = 0; m < 3; m++) {
        double s = K[3+m]; if (s == 0) continue;
        const double* e = q.f+3*m;
        for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++) { double v = s*e[x]*e[y]; int w = 6*(3+y)+3+x; bb[w] += v; if (aa) { aa[w] += v; ab[w] -= v; } }
      }
    }
  }
  // Push along the joint, two slides, twist, two bends, on the b side, for the three load cases.
  void joint_forces(const Part& p, const Nums& k, const Nums& x) {
    size_t R = 6*p.body.size();
    for (size_t i = 0; i < p.joint.size(); i++) {
      int j = p.joint[i]; const Joint& q = c.joint[j]; const double* K = &k[6*i];
      for (int s = 0; s < 3; s++) {
        const double* b = &x[R*s+6*local[q.b]]; double y[3], d[3], r[3]; cross3(b+3, q.rb, y); for (int m = 0; m < 3; m++) { d[m] = b[m]+y[m]; r[m] = b[3+m]; }
        if (!q.earth) { const double* a = &x[R*s+6*local[q.a]]; cross3(a+3, q.ra, y); for (int m = 0; m < 3; m++) { d[m] -= a[m]+y[m]; r[m] -= a[3+m]; } }
        double* z = &Q[18*(size_t)j+6*s]; for (int m = 0; m < 3; m++) { z[m] = -K[m]*dot3(q.f+3*m, d); z[3+m] = -K[3+m]*dot3(q.f+3*m, r); }
      }
    }
  }

  // One structure: solve it, let what only rests lift off or turn on its edge, solve again; then see how far its weight pushes it further.
  void begin(const Part& p, Work& w) {
    int n = (int)p.body.size(), m = (int)p.joint.size(); size_t R = 6*(size_t)n; Nums &dg = w.dg, &rhs = w.rhs; dg.resize(2*(size_t)n); rhs.resize(3*R);
    std::shared_ptr<Store>& s = w.s; s = owner[p.body[0]];
    if (!(s && s->body == p.body)) {
      s = std::make_shared<Store>(); s->body = p.body; std::vector<std::pair<int, int>> e; e.reserve(m);
      for (int j : p.joint) { auto& q = c.joint[j]; if (!q.earth) e.push_back({local[q.a], local[q.b]}); }
      s->sys.setup(n, e); for (int b : p.body) owner[b] = s;
    }
    for (int i = 0; i < n; i++) {
      int b = p.body[i]; double w = std::max(W[b], .5), D = 2*std::max({c.half[3*b], c.half[3*b+1], c.half[3*b+2]}); dg[2*i] = w/2000; dg[2*i+1] = w*D*D/8000*(is_cable[b] ? 1000 : 1);
      for (int q = 0; q < 3; q++) std::copy(&load[18*(size_t)b+6*q], &load[18*(size_t)b+6*q]+6, &rhs[R*q+6*i]);
    }
    parts_solved++; bodies_solved += n;
  }
  void step(const Part& p, Work& w) {
    stiffness(p, w.k); assemble(p, w.s->sys, w.k, w.dg);
    if (!w.s->sys.factor()) throw std::runtime_error("the solve failed near "+c.piece[c.pc[p.body[0]]].id);
    factors++; w.x = w.rhs; answer(w, w.x); joint_forces(p, w.k, w.x);
  }
  void answer(const Work& w, Nums& x) { w.s->sys.solve(x.data(), 3); solves++; }        // loads in, movement out, three cases at once

  // Which end of its cable a joint is at, and how hard it pulls there.
  int cable_end(int j, double& end, double& up, double& pull) const {
    auto& q = c.joint[j]; int b = is_cable[q.b] ? q.b : q.a; const double *R = &c.rot[9*b], *z = &Q[18*(size_t)j]; double s = 0; pull = 0;
    for (int d = 0; d < 3; d++) { s += (q.p[d]-c.pos[3*b+d])*R[3*d]; pull += z[d]*(q.f[3*d]*R[0]+q.f[3*d+1]*R[3]+q.f[3*d+2]*R[6]); }
    end = s > 0 ? 1 : s < 0 ? -1 : 0; up = R[3] > 0 ? 1 : R[3] < 0 ? -1 : 0; pull *= end*(q.b == b ? 1 : -1); return b;
  }
  // Things that only rest lift off when pulled, slack cables go slack, and a bearing pushed off centre turns on its edge. True if anything did.
  double off_centre(int j, int a) const {  // how far off centre the push on a bearing is: over 1 it is past the edge
    auto& q = c.joint[j]; const double* z = &Q[18*(size_t)j]; if (!on[j] || hinge[j][a] || q.type != REST || !(z[0] > .1)) return 0;
    double arm = z[0]*.5*(1-std::min(z[0]/(q.fc*q.area), .999)); return std::fabs(z[4+a])/std::max(arm*(a ? q.w1 : q.w2), 1e-6);
  }
  bool laid_over(const Part& p) const { for (int j : p.joint) if (is_laid(c.kind[c.joint[j].b]) && (off_centre(j, 0) > 1 || off_centre(j, 1) > 1)) return true; return false; }
  bool let_go(const Part& p, bool laid) {
    int m = (int)p.joint.size(); std::vector<int> lift, loose, turn; Flags up(m, 0);
    for (int i = 0; i < m; i++) { int j = p.joint[i]; auto& q = c.joint[j]; if (on[j] && q.type == REST && Q[18*(size_t)j] < -.02*std::min(W[q.b], 1e9)-.1) up[i] = 1; }
    for (int i = 0; i < m; i++) { int j = p.joint[i]; if (!on[j] || !c.joint[j].cable) continue; double end, hi, pull; int b = cable_end(j, end, hi, pull); if (pull < -.6*W[b] && !slack[b]) loose.push_back(b); }
    if (!loose.empty()) {                  // a slack cable hangs from its upper end
      for (int b : loose) slack[b] = 1;
      for (int i = 0; i < m; i++) { int j = p.joint[i]; if (!on[j] || !c.joint[j].cable) continue; double end, hi, pull; int b = cable_end(j, end, hi, pull); if (std::find(loose.begin(), loose.end(), b) != loose.end() && !(end*hi > 0)) up[i] = 1; }
    }
    for (int i = 0; i < m; i++) if (up[i]) lift.push_back(i);
    std::vector<std::array<double, 2>> off(m, {0, 0}); Nums top(p.body.size(), 0);
    for (int i = 0; i < m; i++) {          // bearings of decks and stairs turn first
      int j = p.joint[i]; auto& q = c.joint[j]; if (!up[i] && (!laid || is_laid(c.kind[q.b]))) off[i] = {off_centre(j, 0), off_centre(j, 1)};
      double v = std::max(off[i][0], off[i][1]); top[local[q.b]] = std::max(top[local[q.b]], v); if (!q.earth) top[local[q.a]] = std::max(top[local[q.a]], v);
    }
    for (int i = 0; i < m; i++) { auto& q = c.joint[p.joint[i]]; double v = std::max(off[i][0], off[i][1]); if (v > 1 && v >= top[local[q.b]]*.999 && (q.earth || v >= top[local[q.a]]*.999)) turn.push_back(i); }      // the worst of its neighbours first
    for (int i : lift) on[p.joint[i]] = 0;
    for (int i : turn) hinge[p.joint[i]][off[i][1] > off[i][0]] = 1;
    return !lift.empty() || !turn.empty();
  }

  // Leaning: weight pushes further what the wind has already pushed over.
  void sway(const Part& p, Work& w) {
    const Nums& x = w.x; Nums& tot = w.tot; tot = x; int n = (int)p.body.size(); size_t R = 6*(size_t)n; Nums K(9*(size_t)n, 0);
    auto add = [&](int i, const double* arm, const double* f, double sg) {
      double *z = &K[9*(size_t)i], d = dot3(arm, f)*sg; for (int a = 0; a < 3; a++) for (int b = 0; b < 3; b++) z[3*a+b] += .5*sg*(arm[a]*f[b]+arm[b]*f[a])-(a == b ? d : 0); };
    for (int j : p.joint) {
      auto& q = c.joint[j]; const double* z = &Q[18*(size_t)j]; double f[3] = {0, 0, 0}; for (int d = 0; d < 3; d++) for (int e = 0; e < 3; e++) f[e] += z[d]*q.f[3*d+e];
      add(local[q.b], q.rb, f, 1); if (!q.earth) add(local[q.a], q.ra, f, -1);
    }
    std::vector<int> stn(n); int ns = 0; { std::unordered_map<int, int> q; for (int i = 0; i < n; i++) { auto it = q.emplace(c.st[p.body[i]], ns); if (it.second) ns++; stn[i] = it.first->second; } }
    Nums d = x, f(3*R), r, s1(n), prev(n), rh(n, 0), ref(ns, 0), same(ns); bool& wild = w.wild;
    auto size = [&](const Nums& y, Nums& out) { for (int i = 0; i < n; i++) { double ra = reach_of[p.body[i]], v = 0; for (int q = 1; q < 3; q++) { const double* z = &y[R*q+6*i]; v += dot3(z, z)+dot3(z+3, z+3)*ra*ra; } out[i] = std::sqrt(v); } };
    size(d, prev); for (int i = 0; i < n; i++) ref[stn[i]] = std::max(ref[stn[i]], prev[i]);
    for (int it = 0; it < 4; it++) {
      std::fill(f.begin(), f.end(), 0.);
      for (int q = 0; q < 3; q++) for (int i = 0; i < n; i++) { const double* z = &d[R*q+6*i+3]; for (int a = 0; a < 3; a++) f[R*q+6*i+3+a] = dot3(&K[9*(size_t)i+3*a], z); }
      r = f; answer(w, r); std::fill(same.begin(), same.end(), 0.);
      for (int q = 1; q < 3; q++) for (int i = 0; i < n; i++) for (int a = 0; a < 6; a++) same[stn[i]] += r[R*q+6*i+a]*d[R*q+6*i+a];
      d = r; size(d, s1);
      for (int i = 0; i < n; i++) { double v = s1[i] > 1e-5*ref[stn[i]]+1e-7 ? s1[i]/std::max(prev[i], 1e-12) : 0; if (v >= .95) wild = true; rh[i] = same[stn[i]] < 0 ? 0 : v; }      // a hanging thing is steadied by its load: each step then points back
      prev = s1; for (size_t i = 0; i < 3*R; i++) tot[i] += std::min(std::max(r[i], -1e3), 1e3);
      bool still = true; for (int i = 0; i < n && still; i++) still = s1[i] <= 1e-3*ref[stn[i]]+1e-6;
      if (it && still) break;              // nothing leans enough to matter
    }
    // only the part that really moves
    std::vector<int> up(n); std::iota(up.begin(), up.end(), 0); auto root = [&](int a) { while (up[a] != a) a = up[a] = up[up[a]]; return a; };
    for (int j : p.joint) { auto& q = c.joint[j]; if (on[j] && !q.earth) { int a = root(local[q.a]), b = root(local[q.b]); if (a != b) up[std::max(a, b)] = std::min(a, b); } }
    Nums peak(n, 0); for (int i = 0; i < n; i++) { double& v = peak[root(i)]; v = std::max(v, s1[i]); }
    for (int i = 0; i < n; i++) rho[p.body[i]] = s1[i] < .05*peak[root(i)] ? std::min(rh[i], .9) : rh[i];
  }
  void finish(const Part& p, const Work& w, bool wild) {
    int n = (int)p.body.size(); size_t R = 6*(size_t)n; const Nums& y = wild ? w.x : w.tot; joint_forces(p, w.k, y);      // when something is going over, judge the rest as it stood
    for (int i = 0; i < n; i++) for (int q = 0; q < 3; q++) std::copy(&y[R*q+6*i], &y[R*q+6*i]+6, &u[18*(size_t)p.body[i]+6*q]);
  }

  // ---------------------------------------------------------------- limits
  // Material that can take fc in crushing and ft in pulling, both spread evenly: the bend it can take while carrying N.
  static double bend(double N, double A, double w, double fc, double ft) { double n = N+ft*A, q = (fc+ft)*A; return n <= 0 || n >= q ? 0 : n*w*.5*(1-n/q); }
  // Share of breaking when push N and bends M1 (over depth w1) and M2 (over depth w2) all grow together from nothing: 1 is on the edge.
  static double both(double N, double M1, double w1, double M2, double w2, double A, double fc, double ft) {
    double q = (fc+ft)*A, x = ft/(fc+ft), n = N/q, m = std::hypot(M1/(w1*.5*q), M2/(w2*.5*q)); if (m < 1e-12) return 0;
    double b = m-n*(1-2*x), g = x*(1-x), l = std::fabs(n) < 1e-9 ? g/m : 2*g/(b+std::sqrt(b*b+4*n*n*g)); return l > 1e-6 ? 1/l : 1e6;
  }
  static double judge(const Joint& j, const double* q, double fc, double ft, double v, double mu, bool wind, int& y) {
    double N = q[0], A = j.area, w, x; bool pin = j.type == PIN, foot = j.basal && wind;                  // the wind lift of a foot is checked for the whole building
    if (N >= 0) { w = N/(fc*A); y = 1; } else if (ft > 0) { w = -N/(ft*A); y = 2; } else if (!foot) { w = 9; y = 2; } else { y = 0; return 0; }
    if (foot) return w;
    double V = std::hypot(q[1], q[2])+(pin ? 0 : std::fabs(q[3])/(j.type == REST ? .25*std::hypot(j.w1, j.w2) : .4*std::min(j.w1, j.w2)));
    x = V/(v*A+mu*std::max(N, 0.)+1e-6); if (x > w) { w = x; y = 3; }
    if (pin) return w;
    if (ft > 0) x = both(N, q[4], j.w2, q[5], j.w1, A, fc, ft); else { double a = bend(N, A, j.w2, fc, 0), b = bend(N, A, j.w1, fc, 0); x = a > 0 && b > 0 ? std::hypot(q[4]/a, q[5]/b) : 0; }
    if (x > w) { w = x; y = 4; }
    return w;
  }
  void judge_joint(int j, bool dyn) {      // dyn: something was lost suddenly, so the change hits harder than it would at rest
    use[j] = 0; use_why[j] = use_case[j] = 0; if (!on[j]) return;
    auto& q = c.joint[j]; const double* z = &Q[18*(size_t)j]; double s = std::min(soften[q.b], q.earth ? 1 : soften[q.a]), b[6];
    for (int m = 0; m < 6; m++) { double p = Q0[6*(size_t)j+m]; b[m] = dyn ? p+o.sudden*(z[m]-p) : z[m]; }
    for (int k = 0; k < (ws > 0 ? 5 : 1); k++) {
      double g[6], f = k ? (k&1 ? ws : -ws) : 0; const double* w = z+(k < 3 ? 6 : 12); for (int m = 0; m < 6; m++) g[m] = k ? b[m]+f*w[m] : b[m];
      int y; double v = judge(q, g, q.fc*s, slip[j] ? 1e9 : q.ft*s, q.v*s, slid[j] ? 1e9 : q.mu, k > 0, y); if (v > use[j]) { use[j] = v; use_why[j] = y; use_case[j] = k; }
    }
    if (q.cable || (q.bearing && z[0] < .02*W[q.b] && use_why[j] == 3)) use[j] = 0;      // a bearing with next to no weight on it just slides
    use[j] = std::min(use[j], 100.);
  }
  // Cut a block at nine places along its length and compare what must pass through the cut with what the section can take.
  void judge_block(int i, bool dyn) {
    cut[i] = 0; cut_why[i] = 0; if (!alive[i]) return;
    const Mat& M = c.mat(i); const double *R = &c.rot[9*i], *h = &c.half[3*i];
    if (is_cable[i]) {                     // pull in a cable against its own strength
      double T = 0; auto len = [](const double* z) { return std::sqrt(dot3(z, z)); };
      for (int e = c.adj0[i]; e < c.adj0[i+1]; e++) { int j = c.adj[e]; auto& q = c.joint[j]; if (!on[j] || (is_cable[q.b] ? q.b : q.a) != i) continue; const double* z = &Q[18*(size_t)j]; T = std::max(T, len(z)+ws*std::max(len(z+6), len(z+12))); }
      cut[i] = T/(M.ft*4*h[1]*h[2]*soften[i]); cut_why[i] = 2; return;
    }
    int axes = KIND[c.kind[i]].cut, na = c.adj0[i+1]-c.adj0[i]; if (slack[i] || !axes) return;
    double fc = M.fc, ft = M.ft*soften[i], v = M.v*soften[i]; const double* L = &load[18*(size_t)i];
    if (c.kind[i] == COLUMN || c.kind[i] == WALL || c.kind[i] == RETAINING) { double th = 2*std::min(h[0], h[2]), l = std::max(2*h[1]*.85, .1), cr = M_PI*M_PI*M.E*th*th/12/(l*l); fc = 1/(1/fc+1/cr); }      // a slender post gives way sideways before it crushes
    fc *= soften[i]; static thread_local Nums g; g.resize(6*(size_t)na);
    for (int kc = 0; kc < (ws > 0 ? 5 : 1); kc++) {
      double s = kc ? (kc&1 ? ws : -ws) : 0; int w = kc < 3 ? 1 : 2;
      for (int q = 0; q < na; q++) {       // what each joint puts on this block, in city axes
        int j = c.adj[c.adj0[i]+q]; auto& J = c.joint[j]; double sg = J.b == i ? 1 : -1; const double* z = &Q[18*(size_t)j]; double* G = &g[6*q]; std::fill(G, G+6, 0.);
        for (int m = 0; m < 6; m++) { double p = Q0[6*(size_t)j+m], y = dyn ? p+o.sudden*(z[m]-p) : z[m]; if (kc) y += s*z[6*w+m]; for (int x = 0; x < 3; x++) G[(m < 3 ? 0 : 3)+x] += sg*y*J.f[3*(m%3)+x]; }
      }
      for (int a = 0; a < 3; a++) {
        if (!(axes>>a&1)) continue;
        int bx = (a+1)%3, cx = (a+2)%3; double ea[3] = {R[a], R[3+a], R[6+a]}, eb[3] = {R[bx], R[3+bx], R[6+bx]}, ec[3] = {R[cx], R[3+cx], R[6+cx]}, len = 2*h[a], wb = 2*h[bx], wd = 2*h[cx], A = wb*wd;
        for (int kx = 0; kx < 9; kx++) {   // everything on the low side of the cut
          double at = -h[a]+len*(kx+.5)/9, F[3], Mo[3], part_ = (at+h[a])/len, r[3], x[3];
          for (int m = 0; m < 3; m++) { F[m] = part_*(L[m]+(kc ? s*L[6*w+m] : 0)); r[m] = -ea[m]*len*part_*.5; }
          cross3(r, F, Mo);
          for (int q = 0; q < na; q++) {   // a patch may straddle the cut: take the share below it
            auto& J = c.joint[c.adj[c.adj0[i]+q]]; const double *arm = J.b == i ? J.rb : J.ra, *G = &g[6*q];
            double pa = dot3(arm, ea), hw = .5*(std::fabs(dot3(J.f+3, ea))*J.w1+std::fabs(dot3(J.f+6, ea))*J.w2), fz, dz = pa;
            if (hw < 1e-3) fz = pa < at; else { double y = (at-pa)/hw; if (y <= -1) continue; if (y >= 1) fz = 1; else { fz = (y+1)*.5; dz = pa+hw*(y-1)*.5; } }
            if (fz <= 0) continue;
            for (int m = 0; m < 3; m++) r[m] = arm[m]-ea[m]*pa+ea[m]*(dz-at);
            cross3(r, G, x); double tz = fz*fz*(3-2*fz); for (int m = 0; m < 3; m++) { F[m] += fz*G[m]; Mo[m] += fz*x[m]+tz*G[3+m]; }
          }
          double N = dot3(F, ea), V = std::hypot(dot3(F, eb), dot3(F, ec)), z = N >= 0 ? N/(fc*A) : -N/(ft*A+1e-6), y; int y_ = N >= 0 ? 1 : 2;      // push from below is squeeze
          y = V/(v*A); if (y > z) { z = y; y_ = 3; }
          y = both(N, dot3(Mo, eb), wd, dot3(Mo, ec), wb, A, fc, ft); if (y > z) { z = y; y_ = 4; }
          if (z > cut[i]) { cut[i] = z; cut_why[i] = y_; }
        }
      }
    }
  }
  void limits(bool dyn) {
    Clock k(*this, "limits"); dyn = dyn && has_before; std::vector<int> B; for (int b = 0; b < nb; b++) if (judged[b]) B.push_back(b);
    const int chunk = 256;
    pool.each(((int)B.size()+chunk-1)/chunk, [&](int q) { for (int i = q*chunk; i < std::min((q+1)*chunk, (int)B.size()); i++) { int b = B[i]; judge_block(b, dyn); for (int e = c.adj0[b]; e < c.adj0[b+1]; e++) if (c.joint[c.adj[e]].b == b) judge_joint(c.adj[e], dyn); } });
    // does the whole building tip? where the push of the ground lands under its feet
    struct Foot { double x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, N[5] = {0}, X[5] = {0}, Z[5] = {0}; }; std::vector<Foot> F(c.ns); std::fill(tip.begin(), tip.end(), 0.); std::fill(tip_lean.begin(), tip_lean.end(), 0.);
    static const int cs[5] = {0, 1, 1, 2, 2}, sg[5] = {0, 1, -1, 1, -1};
    for (int j = 0; j < nj; j++) {
      auto& q = c.joint[j]; if (!q.basal || !on[j]) continue;
      Foot& f = F[c.st[q.b]]; const double* z = &Q[18*(size_t)j]; double hx = .5*(std::fabs(q.f[3])*q.w1+std::fabs(q.f[6])*q.w2), hz = .5*(std::fabs(q.f[5])*q.w1+std::fabs(q.f[8])*q.w2);
      f.x0 = std::min(f.x0, q.p[0]-hx); f.x1 = std::max(f.x1, q.p[0]+hx); f.z0 = std::min(f.z0, q.p[2]-hz); f.z1 = std::max(f.z1, q.p[2]+hz);
      for (int s = 0; s < 5; s++) {
        double g[6]; for (int m = 0; m < 6; m++) g[m] = z[m]+(s ? sg[s]*ws*z[6*cs[s]+m] : 0);
        double fy = g[0]*q.f[1]+g[1]*q.f[4]+g[2]*q.f[7], mz = g[3]*q.f[2]+g[4]*q.f[5]+g[5]*q.f[8], mx = g[3]*q.f[0]+g[4]*q.f[3]+g[5]*q.f[6]; f.N[s] += fy; f.X[s] += fy*q.p[0]+mz; f.Z[s] += fy*q.p[2]-mx;
      }
    }
    auto sign = [](double a) { return a > 0 ? 1. : a < 0 ? -1. : 0.; };
    for (int s = 0; s < c.ns; s++) {
      Foot& f = F[s]; if (f.x1 < f.x0) continue;
      for (int q = 0; q < 5; q++) {
        double N = std::max(f.N[q], 1e-3), ex = f.X[q]/N-(f.x0+f.x1)/2, ez = f.Z[q]/N-(f.z0+f.z1)/2, ux = std::fabs(ex)/std::max((f.x1-f.x0)/2, .01), uz = std::fabs(ez)/std::max((f.z1-f.z0)/2, .01), v = f.N[q] <= 0 ? 9 : std::max(ux, uz);
        if (v > tip[s]) { tip[s] = v; tip_lean[3*s] = ux > uz ? sign(ex) : 0; tip_lean[3*s+2] = ux > uz ? 0 : sign(ez); }
      }
    }
  }

  // ---------------------------------------------------------------- the rounds
  Nums around(const Nums& us, const Nums& cu, int rings = 4) const {          // hardest load within a few blocks of each block
    Nums top = cu; for (int j = 0; j < nj; j++) if (on[j]) { auto& q = c.joint[j]; top[q.b] = std::max(top[q.b], us[j]); if (!q.earth) top[q.a] = std::max(top[q.a], us[j]); }
    if (std::none_of(top.begin(), top.end(), [](double v) { return v >= 1; })) return top;
    for (int r = 0; r < rings; r++) { Nums w = top; for (int j = 0; j < nj; j++) if (on[j] && !c.joint[j].earth) { auto& q = c.joint[j]; w[q.a] = std::max(w[q.a], top[q.b]); w[q.b] = std::max(w[q.b], top[q.a]); } top.swap(w); }
    return top;
  }
  Flags with(const Flags& m) const {       // everything joined to these, however far away
    auto up = label([&](int j) { return on[j]; }); Flags h(nb, 0), out(nb); for (int b = 0; b < nb; b++) if (m[b]) h[up[b]] = 1;
    for (int b = 0; b < nb; b++) out[b] = h[up[b]];
    return out;
  }
  Nums way(bool wind) const {              // which way each building is already going, from its own weight if that says anything, else from the wind
    std::vector<int> far(c.ns, 0); Nums best(c.ns, -1), out(3*(size_t)nb, 0);
    for (int b = 0; b < nb; b++) { const double* z = &u[18*(size_t)b]; double l = std::hypot(z[0], z[2]); if (l >= best[c.st[b]]) { best[c.st[b]] = l; far[c.st[b]] = b; } }
    for (int b = 0; b < nb; b++) {
      const double* z = &u[18*(size_t)far[c.st[b]]]; double x = z[0], y = z[2], l = std::hypot(x, y); if (!(l > .01) && wind) { x = z[6]; y = z[8]; l = std::hypot(x, y); }
      if (l > 1e-3) { out[3*b] = x/l; out[3*b+2] = y/l; }
    }
    return out;
  }
  void remember(bool hinges) {             // the weight case, for the sudden loss of the next round
    for (int j = 0; j < nj; j++) { std::copy(&Q[18*(size_t)j], &Q[18*(size_t)j]+6, &Q0[6*(size_t)j]); if (hinges) for (int a = 0; a < 2; a++) if (hinge[j][a]) Q0[6*(size_t)j+4+a] = 0; }
    has_before = true;
  }
  // Rubble: what has just fallen lands on the first thing standing below it and stays there. A building that tips lands to one side.
  BoxTree tree;
  void land(const std::vector<int>& gone) {
    Clock k(*this, "rubble");
    if (tree.empty()) {
      std::vector<float> lo(3*(size_t)nb), hi(3*(size_t)nb);
      for (int b = 0; b < nb; b++) for (int d = 0; d < 3; d++) { double e = 0; for (int m = 0; m < 3; m++) e += std::fabs(c.rot[9*b+3*d+m])*c.half[3*b+m]; lo[3*b+d] = c.pos[3*b+d]-e; hi[3*b+d] = c.pos[3*b+d]+e; }
      tree.build(lo, hi);
    }
    Nums foot(c.ns, 1e9), add(nb, 0); for (int b : gone) foot[c.st[b]] = std::min(foot[c.st[b]], c.pos[3*b+1]-c.half[3*b+1]);
    Flags there(nb); for (int b = 0; b < nb; b++) there[b] = alive[b] || (c.held[b] && !lost_ground[b]);
    for (int b : gone) {
      const double *p = &c.pos[3*b], *l = &lean[3*b]; double h = std::min(c.half[3*b], c.half[3*b+2])*.6, y0 = foot[c.st[b]], ht = p[1]-y0, w = (c.dead[b]+rub[b])/5;
      bool go = (why[b].rfind("tips", 0) == 0 || why[b].rfind("sways", 0) == 0) && std::fabs(l[0])+std::fabs(l[1])+std::fabs(l[2]) > .1;
      for (int i = 0; i < 5; i++) {
        double q[3] = {p[0], p[1], p[2]};
        if (go) { double a = (15+15*i)*M_PI/180; for (int d = 0; d < 3; d++) q[d] += l[d]*ht*std::sin(a); q[1] = y0+ht*std::cos(a); }        // a toppling building sweeps an arc
        else if (i) { q[0] += i < 3 ? h : -h; q[2] += i%2 ? h : -h; }
        int to = below(tree, q, there); if (to >= 0 && alive[to]) add[to] += w;
      }
    }
    for (int b = 0; b < nb; b++) { rub[b] += add[b]; hit[b] += (o.impact-1)*add[b]; }
    for (int b : gone) rub[b] = 0;
  }
  // Everything within half the radius goes; from there to the full radius it is weakened, less and less.
  void bang() {
    for (int b = 0; b < nb; b++) {
      if (c.held[b] || !alive[b]) continue;
      double r = 0; for (int k = 0; k < 3; k++) { double d = 0; for (int m = 0; m < 3; m++) d += c.rot[9*b+3*m+k]*(o.at[m]-c.pos[3*b+m]); d = std::max(std::fabs(d)-c.half[3*b+k], 0.); r += d*d; }
      r = std::sqrt(r);
      if (r <= o.radius/2) { blown[b] = 1; take(b, "blown out", 0); blast_gone++; }
      else if (r < o.radius) { soften[b] = std::min(std::max((r-o.radius/2)/(o.radius/2), .05), 1.); dirty[b] = 1; blast_weak++; }
    }
  }
  void name_lost(int rnd) {                // whatever has no way down to the ground
    auto r = reach(); std::vector<int> lost; for (int b = 0; b < nb; b++) if (alive[b] && !r[b]) lost.push_back(b);
    if (lost.empty()) return;
    auto up = label([&](int j) { auto& q = c.joint[j]; return on[j] && alive[q.a] && !r[q.a] && alive[q.b] && !r[q.b]; }); std::set<std::pair<int, int>> seen; std::unordered_map<int, int> size;
    for (int b : lost) if (seen.insert({up[b], c.pc[b]}).second) size[up[b]]++;
    for (int b : lost) { int s = size[up[b]]; take(b, tipped.count(c.st[b]) ? "tips over" : rnd ? "lost what held it" : s <= 1 ? "nothing under it" : std::to_string(s)+" pieces that hold up only each other", rnd); }
  }
  void note_round(int rnd, const Flags& before, const std::vector<std::string>& note, int hinged) {
    int n = 0, st = 0; for (int b = 0; b < nb; b++) { n += before[b] && !alive[b]; st += alive[b]; }
    for (int j = 0; j < nj; j++) if (!on[j] && off_at[j] == 1 << 30) off_at[j] = rnd;
    history.push_back({rnd, n, hinged, st, note}); if (!n && !hinged && note.empty()) return;
    std::string s = "  round "+std::to_string(rnd)+": "+std::to_string(n)+" blocks fall, "+std::to_string(hinged)+" joints crack"; for (size_t i = 0; i < std::min<size_t>(note.size(), 6); i++) s += "; "+note[i];
    say(s);
  }

  void read_off() { first.use = use; first.why = use_why; first.cut = cut; first.cut_why = cut_why; first.tip = tip; first.rho = rho; first.Q = Q; first.W = W; first.u = u; }
  void play(int rnd, bool dyn) {
    int start = rnd; bool still = false;
    while (rnd < o.max_rounds+start) {
      Flags before = alive; std::vector<std::string> note; int cracks = 0;
      faces(rnd, note); trim(); name_lost(rnd); trim();
      if (std::find(alive.begin(), alive.end(), 1) == alive.end()) { note_round(rnd, before, note, 0); still = true; break; }
      solve();

      // what sags or swings more than a metre is hardly held. In each loose cluster the worst go first; what they were tied to is looked at again without them
      Nums m(nb); Flags sag(nb, 0), free(nb, 0), near(nb, 0); bool any_sag = false, any_free = false;
      for (int b = 0; b < nb; b++) { const double* z = &u[18*(size_t)b]; m[b] = std::sqrt(dot3(z, z))+std::sqrt(dot3(z+3, z+3))*reach_of[b]; sag[b] = alive[b] && m[b] > 1 && !slack[b]; any_sag |= sag[b]; }
      if (any_sag) {
        auto up = label([&](int j) { return on[j] && sag[c.joint[j].a] && sag[c.joint[j].b]; }); Nums peak(nb, 0); for (int b = 0; b < nb; b++) if (sag[b]) peak[up[b]] = std::max(peak[up[b]], m[b]);
        for (int b = 0; b < nb; b++) { free[b] = sag[b] && m[b] > .1*peak[up[b]]; any_free |= free[b]; }
        near = sag; for (int r = 0; r < 2; r++) { Flags w = near; for (int j = 0; j < nj; j++) if (on[j] && !c.joint[j].earth) { auto& q = c.joint[j]; w[q.a] |= near[q.b]; w[q.b] |= near[q.a]; } near.swap(w); }
        Flags ss(c.ns, 0), w = with(sag); for (int b = 0; b < nb; b++) if (sag[b]) ss[c.st[b]] = 1;
        for (int b = 0; b < nb; b++) near[b] |= w[b] && !ss[c.st[b]];         // other buildings wait: loose parts are gone before they can push a neighbour over
      }
      if (any_free) { auto l = way(false); for (int b = 0; b < nb; b++) if (free[b]) { take(b, "hardly held: sags or swings more than a metre", rnd); std::copy(&l[3*b], &l[3*b]+3, &lean[3*b]); } }
      limits(dyn);
      if (rnd == start) read_off();

      Clock ck(*this, "decide"); Flags over(nb, 0); bool any_over = false, breaks = false; for (int b = 0; b < nb; b++) over[b] = alive[b] && rho[b] >= .95;
      Nums us = use, cu = cut, ti = tip;
      if (any_sag) {                       // nobody next to something loose is judged yet
        Flags w = with(near); for (int j = 0; j < nj; j++) { auto& q = c.joint[j]; if (near[q.b] || (!q.earth && near[q.a])) us[j] = 0; }
        for (int b = 0; b < nb; b++) { if (near[b]) { cu[b] = 0; ti[c.st[b]] = 0; } if (w[b]) over[b] = 0; }
      }
      if (any_free) trim();
      for (int b = 0; b < nb; b++) { if (!alive[b]) cu[b] = 0; any_over |= over[b]; }
      Nums top = around(us, cu); std::vector<int> off, tips; int kinds[5] = {0};                          // the worst of its neighbourhood gives first
      for (int j = 0; j < nj; j++) {
        auto& q = c.joint[j]; if (!on[j] || !(us[j] >= 1 && us[j] >= .6*top[q.b])) continue;
        int y = use_why[j], k = use_case[j]; const double *z = &Q[18*(size_t)j], *w = z+(k < 3 ? 6 : 12); double s = k ? (k&1 ? ws : -ws) : 0; int ax = std::fabs(z[5]+s*w[5])/q.w1 > std::fabs(z[4]+s*w[4])/q.w2;
        if (y == 4 && !hinge[j][ax]) hinge[j][ax] = 1; else if (y == 2 && q.slides && !slip[j]) slip[j] = 1; else if (y == 3 && q.bearing && !slid[j]) slid[j] = 1; else { off.push_back(j); kinds[y]++; continue; }      // a bearing that is pushed sideways slides: the deck must be held somewhere else
        mark(j); cracks++;
      }
      for (int b = 0; b < nb; b++) if (alive[b] && cu[b] >= 1 && cu[b] >= .6*top[b]) { breaks = true; smashed[b] = 1; take(b, cut_why[b] == 4 ? "snaps: too long or too thin for its load" : WHY[cut_why[b]], rnd); }
      broke += (int)off.size(); for (int j : off) { part_joint(j); auto& q = c.joint[j]; smashed[q.b] = 1; if (!q.earth) smashed[q.a] = 1; }
      for (int s = 0; s < c.ns; s++) if (ti[s] >= 1) { tips.push_back(s); tipped.insert(s); if (tips.size() <= 4) note.push_back(sname(s)+" tips over"); }
      if (!tips.empty()) {
        for (int j = 0; j < nj; j++) if (on[j] && c.joint[j].basal && ti[c.st[c.joint[j].b]] >= 1) part_joint(j);
        for (int b = 0; b < nb; b++) if (alive[b] && ti[c.st[b]] >= 1) std::copy(&tip_lean[3*c.st[b]], &tip_lean[3*c.st[b]]+3, &lean[3*b]);
      }
      if (any_over) { auto l = way(true); for (int b = 0; b < nb; b++) if (over[b] && alive[b]) { take(b, "sways over under its own weight", rnd); std::copy(&l[3*b], &l[3*b]+3, &lean[3*b]); } }
      if (!off.empty()) { std::string s; for (int w = 1; w < 5; w++) if (kinds[w]) s += (s.empty() ? "" : ", ")+std::to_string(kinds[w])+" "+WHY[w]; note.push_back(std::to_string(off.size())+" joints break ("+s+")"); }
      bool moved = breaks || !off.empty() || !tips.empty() || any_over;
      if (!moved && !cracks && alive == before && note.empty()) { note_round(rnd, before, note, 0); still = true; break; }

      trim(); remember(true); std::fill(hit.begin(), hit.end(), 0.); std::vector<int> fresh; for (int b = 0; b < nb; b++) if (before[b] && !alive[b]) fresh.push_back(b);
      if (!fresh.empty()) land(fresh);
      dyn = !fresh.empty() || !note.empty(); note_round(rnd, before, note, cracks); rnd++;
    }
    if (!still) say("  stopped: still moving after the last round");
    rounds = rnd; name_lost(rounds);
    bool sound = !o.blast; for (int b = 0; b < nb && sound; b++) sound = c.held[b] || fell[b] < 0;
    if (sound && rounds > start) read_off();
  }
};
