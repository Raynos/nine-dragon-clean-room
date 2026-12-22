// What a designer reads: how hard each piece works, what fell and why, what is unusual, where a load goes.
#pragma once
#include <sstream>
#include "run.h"

inline std::string fmt(const char* f, ...) { char b[600]; va_list a; va_start(a, f); vsnprintf(b, sizeof b, f, a); va_end(a); return b; }
inline std::string commas(double v) { std::string s = fmt("%.0f", v); for (int i = (int)s.size()-3; i > (s[0] == '-' ? 1 : 0); i -= 3) s.insert(i, ","); return s; }

struct Report {
  struct Line { double load = 0, fell = 0, ground = 0; std::string limit, reason; int round = -1; };
  struct Summary { int fell = 0, blown = 0, of = 0, cracked = 0; double share = 0, hardest = 0; } sum;
  std::vector<Line> line; std::vector<std::pair<std::string, std::string>> odd; std::vector<std::string> near_miss;
  const City& c; const Run& r;

  Report(const City& c_, const Run& r_) : c(c_), r(r_) {
    int np = (int)c.piece.size(); line.resize(np); auto& f = r.first; std::vector<int> tot(np, 0);
    if (!f.use.empty()) {
      for (int b = 0; b < c.nb; b++) { Line& l = line[c.pc[b]]; if (f.cut[b] > l.load) { l.load = f.cut[b]; l.limit = WHY[f.cut_why[b]]; } sum.hardest = std::max(sum.hardest, f.cut[b]); }
      for (int j = 0; j < (int)c.joint.size(); j++) {
        auto& q = c.joint[j]; sum.hardest = std::max(sum.hardest, f.use[j]); if (q.foot) line[c.pc[q.b]].ground = std::max(line[c.pc[q.b]].ground, f.Q[18*(size_t)j]/q.area);
        for (int s = 0; s < (q.earth ? 1 : 2); s++) { Line& l = line[c.pc[s ? q.a : q.b]]; if (f.use[j] > l.load) { l.load = f.use[j]; l.limit = q.earth && f.why[j] == 1 ? "pressure on the ground" : std::string("joint ")+WHY[f.why[j]]; } }
      }
    }
    double vol = 0, down = 0;
    for (int b = 0; b < c.nb; b++) {
      Line& l = line[c.pc[b]]; tot[c.pc[b]]++; bool fell = r.fell[b] >= 0; l.fell += fell; if (fell && (l.round < 0 || r.fell[b] < l.round)) { l.round = r.fell[b]; l.reason = r.why[b]; }
      sum.blown += r.blown[b]; if (c.held[b]) continue;
      sum.of++; sum.fell += fell; vol += c.vol[b]; if (fell) down += c.vol[b];
    }
    for (int p = 0; p < np; p++) line[p].fell /= tot[p];
    sum.share = down/std::max(vol, 1e-9); for (int j = 0; j < (int)c.joint.size(); j++) sum.cracked += (r.hinge[j][0] || r.hinge[j][1]) && r.on[j] && c.joint[j].type == FIXED;
    find_odd(); find_near();
  }

  // Not breaking, but not something people build.
  void find_odd() {
    static const std::map<std::pair<int, std::string>, std::pair<double, double>> SPAN = {{{BRIDGE, "box"}, {60, 30}}, {{TRUSS, "lattice"}, {60, 30}}, {{SLAB, "rc"}, {10, 26}}, {{BEAM, "rc"}, {15, 26}}, {{BEAM, "steel"}, {25, 30}}, {{STAIR, "rc"}, {10, 23}}, {{BEAM, "timber"}, {10, 20}}};
    auto& f = r.first; int np = (int)c.piece.size(); std::vector<std::vector<int>> of(np); std::vector<double> W(np, 0);
    if (!f.use.empty()) { for (int j = 0; j < (int)c.joint.size(); j++) { auto& q = c.joint[j]; if (!q.outer) continue; of[c.pc[q.b]].push_back(j); if (!q.earth) of[c.pc[q.a]].push_back(j); } for (int b = 0; b < c.nb; b++) W[c.pc[b]] += f.W[b]; }
    for (int p = 0; p < np; p++) {
      auto& q = c.piece[p]; int k = q.kind; const double* S = q.size; const char* kn = KIND[k].name;
      if ((k == BRIDGE || k == TRUSS || k == BEAM || k == STAIR || k == SLAB) && !of[p].empty()) {
        int a = S[0] >= S[2] || q.line ? 0 : 2; double ax[3] = {q.rot[a], q.rot[3+a], q.rot[6+a]}, L = S[a]; std::vector<double> lo, hi;
        for (int j : of[p]) {
          auto& J = c.joint[j]; const double* z = &f.Q[18*(size_t)j]; double fy = (z[0]*J.f[1]+z[1]*J.f[4]+z[2]*J.f[7])*(c.pc[J.b] == p ? 1 : -1); if (!(fy > .02*W[p])) continue;
          double d[3] = {J.p[0]-q.cen[0], J.p[1]-q.cen[1], J.p[2]-q.cen[2]}, at = dot3(d, ax), h = .5*(std::fabs(dot3(J.f+3, ax))*J.w1+std::fabs(dot3(J.f+6, ax))*J.w2); auto clip = [&](double v) { return std::min(std::max(v, -L/2), L/2); }; lo.push_back(clip(at-h)); hi.push_back(clip(at+h));
        }
        if (!lo.empty()) {
          std::sort(lo.begin(), lo.end()); std::sort(hi.begin(), hi.end()); double span = 0, far = hi[0], over = std::max(lo[0]+L/2, L/2-hi.back()), d = S[1]; for (size_t i = 1; i < lo.size(); i++) { span = std::max(span, lo[i]-far); far = std::max(far, hi[i]); }
          auto it = SPAN.find({k, q.mat}); double mx = it == SPAN.end() ? 15 : it->second.first, rt = it == SPAN.end() ? 26 : it->second.second;
          if (span > mx || span/d > rt) odd.push_back({q.id, fmt("%s spans %.0f m, %.0f times its depth; people build up to %g m and %g times", kn, span, span/d, mx, rt)});
          if (((k == SLAB || k == BEAM) && over/d > 10) || over > 12) odd.push_back({q.id, fmt("%s hangs out %.1f m, %.0f times its depth; 7 to 10 times is usual", kn, over, over/d)});
        }
      }
      if (k == COLUMN && S[1]/std::min(S[0], S[2]) > 30) odd.push_back({q.id, fmt("column is %.0f times as tall as it is thick; 30 needs care, 60 is the limit", S[1]/std::min(S[0], S[2]))});
    }
    struct Box { double lo[3] = {1e18, 1e18, 1e18}, hi[3] = {-1e18, -1e18, -1e18}; bool shell = false; }; std::vector<Box> B(c.ns);
    for (int b = 0; b < c.nb; b++) { Box& x = B[c.st[b]]; x.shell |= c.kind[b] == SHELL; for (int k = 0; k < 3; k++) { x.lo[k] = std::min(x.lo[k], c.pos[3*b+k]-c.half[3*b+k]); x.hi[k] = std::max(x.hi[k], c.pos[3*b+k]+c.half[3*b+k]); } }
    for (int s = 0; s < c.ns; s++) if (B[s].shell) { double H = B[s].hi[1]-B[s].lo[1], w = std::min(B[s].hi[0]-B[s].lo[0], B[s].hi[2]-B[s].lo[2]); if (H/w > 10) odd.push_back({r.sname(s), fmt("tower is %.0f times as tall as it is wide; over 10 is a pencil tower", H/w)}); }
  }

  // Pieces that fell for want of a joint, and how far they were from the nearest piece: usually a drawing slip.
  void find_near() {
    std::vector<std::array<double, 6>> box(c.piece.size(), {1e18, 1e18, 1e18, -1e18, -1e18, -1e18}); std::set<int> lost;
    auto bounds = [&](int b, double* lo, double* hi) { for (int k = 0; k < 3; k++) { double e = 0; for (int m = 0; m < 3; m++) e += std::fabs(c.rot[9*b+3*k+m])*c.half[3*b+m]; lo[k] = c.pos[3*b+k]-e; hi[k] = c.pos[3*b+k]+e; } };
    for (int b = 0; b < c.nb; b++) if (r.fell[b] == 0 && !c.held[b] && !r.blown[b]) lost.insert(c.pc[b]);
    if (lost.empty() || lost.size() > 5000) return;
    std::vector<double> lo(3*(size_t)c.nb), hi(3*(size_t)c.nb); for (int b = 0; b < c.nb; b++) { bounds(b, &lo[3*b], &hi[3*b]); auto& x = box[c.pc[b]]; for (int k = 0; k < 3; k++) { x[k] = std::min(x[k], lo[3*b+k]); x[3+k] = std::max(x[3+k], hi[3*b+k]); } }
    int n = 0;
    for (int p : lost) {
      if (n++ >= 400) break;
      double best = 1e18; int who = -1; auto& x = box[p];
      for (int b = 0; b < c.nb; b++) { if (c.pc[b] == p) continue; double g = 0; for (int k = 0; k < 3; k++) { double d = std::max({lo[3*b+k]-x[3+k], x[k]-hi[3*b+k], 0.}); g += d*d; } if (g < best) { best = g; who = b; } }
      best = std::sqrt(best); if (best > GAP && best <= 1) near_miss.push_back(fmt("%s is %g m short of touching %s", c.piece[p].id.c_str(), std::round(best*100)/100, c.piece[c.pc[who]].id.c_str()));
    }
  }

  // Follow the weight of one piece down to the ground, always along the biggest share.
  std::string path(const std::string& name, int deep = 40) const {
    int i = c.index.at(name); auto& f = r.first; std::map<int, std::map<int, double>> flow; double W = 0; std::string out;      // the ground of piece g is -1-g
    for (int j = 0; j < (int)c.joint.size(); j++) { auto& q = c.joint[j]; if (!q.outer) continue; const double* z = &f.Q[18*(size_t)j]; double v = z[0]*q.f[1]+z[1]*q.f[4]+z[2]*q.f[7]; if (std::fabs(v) <= .05) continue; int a = q.earth ? -1-c.pc[q.a] : c.pc[q.a], b = c.pc[q.b]; if (v >= 0) flow[b][a] += v; else flow[a][b] -= v; }
    for (int b = 0; b < c.nb; b++) if (c.pc[b] == i) W += f.W[b];
    out = name+" ("+KIND[c.piece[i].kind].name+") weighs "+commas(W)+" kN\n"; std::set<int> seen = {i};
    for (int n = 0; n < deep; n++) {
      auto& to = flow[i]; if (to.empty()) { out += "  goes nowhere: no way down to the ground\n"; break; }
      double tot = 0, v = -1; int y = 0; for (auto& q : to) { tot += q.second; if (q.second > v) { v = q.second; y = q.first; } }
      std::string more = to.size() > 1 ? ", and "+std::to_string(to.size()-1)+" more take "+commas(tot-v)+" kN" : "";
      if (y < 0) { out += "  "+commas(v)+" kN into the ground at "+c.piece[-1-y].id+more+"\n"; break; }
      out += "  "+commas(v)+" kN to "+c.piece[y].id+" ("+KIND[c.piece[y].kind].name+")"+more+"\n"; if (!seen.insert(y).second) { out += "  back where it has been: these pieces share the load\n"; break; }
      i = y;
    }
    return out;
  }

  std::string verdict() const {
    if (r.o.blast) return fmt("%d blocks blown out, %d more fall: %.1f%% of the built volume", sum.blown, sum.fell-sum.blown, 100*sum.share);
    return sum.fell == 0 ? "STANDS" : sum.share >= .005 ? fmt("%.0f%% OF THE BUILT VOLUME FALLS", 100*sum.share) : fmt("%d small blocks fall", sum.fell);
  }
  std::string text(int top) const {
    std::ostringstream o; std::map<std::string, std::vector<std::pair<int, int>>> why; std::vector<int> hot;
    for (int p = 0; p < (int)line.size(); p++) { if (!line[p].reason.empty() && line[p].fell > 0) why[line[p].reason].push_back({line[p].round, p}); if (line[p].load >= WORK) hot.push_back(p); }
    std::vector<std::pair<int, std::string>> order; for (auto& w : why) { std::stable_sort(w.second.begin(), w.second.end(), [](auto& a, auto& b) { return a.first < b.first; }); order.push_back({w.second[0].first, w.first}); } std::stable_sort(order.begin(), order.end(), [](auto& a, auto& b) { return a.first < b.first; });
    for (auto& w : order) { auto& v = why[w.second]; o << "  " << w.second << ": " << v.size() << " pieces, first "; for (size_t i = 0; i < std::min<size_t>(5, v.size()); i++) o << (i ? ", " : "") << c.piece[v[i].second].id; o << "\n"; }
    for (size_t i = 0; i < std::min<size_t>(top, near_miss.size()); i++) o << "  " << near_miss[i] << "\n";
    std::stable_sort(hot.begin(), hot.end(), [&](int a, int b) { return line[a].load > line[b].load; });
    if (hot.empty()) o << "nothing is over the working limit\n"; else o << "over the working limit (60% of breaking): " << hot.size() << " pieces\n";
    for (size_t i = 0; i < std::min<size_t>(top, hot.size()); i++) { auto& l = line[hot[i]]; o << fmt("  %6.0f%%  %s (%s): %s\n", l.load*100, c.piece[hot[i]].id.c_str(), KIND[c.piece[hot[i]].kind].name, l.limit.c_str()); }
    if (!odd.empty()) o << "not wrong, but not how people build: " << odd.size() << "\n"; for (size_t i = 0; i < std::min<size_t>(top, odd.size()); i++) o << "  " << odd[i].first << ": " << odd[i].second << "\n";
    return o.str();
  }
  std::string json() const {
    std::string s; s.reserve(200*line.size()); auto n = [](double v, int d) { std::string x = fmt("%.*f", d, v); return x; };
    s += "{\n \"summary\": {\"name\": "+quote(c.name)+", \"pieces\": "+std::to_string(c.piece.size())+", \"blocks\": "+std::to_string(c.nb)+", \"joints\": "+std::to_string(c.joint.size())+", \"fell\": "+std::to_string(sum.fell)+", \"blown\": "+std::to_string(sum.blown)+", \"of\": "+std::to_string(sum.of)+", \"share\": "+fmt("%.6g", sum.share)+", \"rounds\": "+std::to_string(r.rounds)+", \"broke\": "+std::to_string(r.broke)+", \"hardest\": "+fmt("%.6g", sum.hardest)+", \"cracked\": "+std::to_string(sum.cracked)+"},\n \"pieces\": [";
    for (size_t p = 0; p < line.size(); p++) { auto& l = line[p]; s += (p ? ",\n  " : "\n  ")+std::string("{\"id\": ")+quote(c.piece[p].id)+", \"kind\": \""+KIND[c.piece[p].kind].name+"\", \"load\": "+n(l.load*100, 1)+", \"limit\": "+quote(l.limit)+", \"fell\": "+n(l.fell, 3)+", \"round\": "+(l.round < 0 ? "null" : std::to_string(l.round))+", \"reason\": "+quote(l.reason)+", \"ground_kpa\": "+(l.ground ? n(l.ground, 0) : "null")+"}"; }
    s += "\n ],\n \"odd\": ["; for (size_t i = 0; i < odd.size(); i++) s += (i ? ",\n  [" : "\n  [")+quote(odd[i].first)+", "+quote(odd[i].second)+"]";
    s += "\n ],\n \"near_misses\": ["; for (size_t i = 0; i < near_miss.size(); i++) s += (i ? ", " : "")+quote(near_miss[i]);
    s += "],\n \"input_errors\": ["; for (size_t i = 0; i < c.err.size(); i++) s += (i ? ", " : "")+quote(c.err[i]);
    s += "],\n \"rounds\": ["; for (size_t i = 0; i < r.history.size(); i++) { auto& h = r.history[i]; s += (i ? ",\n  " : "\n  ")+std::string("{\"round\": ")+std::to_string(h.round)+", \"fell\": "+std::to_string(h.fell)+", \"hinged\": "+std::to_string(h.hinged)+", \"note\": ["; for (size_t k = 0; k < h.note.size(); k++) s += (k ? ", " : "")+quote(h.note[k]); s += "], \"standing\": "+std::to_string(h.standing)+"}"; }
    return s+"\n ]\n}\n";
  }
};
