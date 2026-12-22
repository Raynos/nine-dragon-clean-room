// Everything about a run in one file, for the films and for comparing with other tools: a line of JSON that names the arrays, then the arrays.
#pragma once
#include <fstream>
#include "run.h"

inline void write_state(const std::string& path, const City& c, const Run& r) {
  std::string head, body; std::vector<std::string> words; std::map<std::string, int> num;
  auto put = [&](const char* name, const char* type, const void* p, size_t bytes, size_t rows, size_t cols) { head += (head.empty() ? "" : ", ")+std::string("[\"")+name+"\", \""+type+"\", "+std::to_string(rows)+", "+std::to_string(cols)+"]"; body.append((const char*)p, bytes); };
  auto nums = [&](const char* name, const Nums& v, size_t rows, size_t cols) { put(name, "f8", v.data(), v.size()*8, v.size()/cols, cols); (void)rows; };
  auto ints = [&](const char* name, const std::vector<int>& v) { put(name, "i4", v.data(), v.size()*4, v.size(), 1); };
  auto flags = [&](const char* name, const Flags& v) { put(name, "u1", v.data(), v.size(), v.size(), 1); };
  size_t nb = c.nb, nj = c.joint.size(); std::vector<int> why(nb), a(nj), b(nj), pk; Nums p(3*nj), fr(9*nj), ar(nj), w(nb), k(6*nj), lim(4*nj); Flags t(nj), e(nj), bs(nj);
  for (size_t i = 0; i < nb; i++) { auto q = num.emplace(r.why[i], (int)words.size()); if (q.second) words.push_back(r.why[i]); why[i] = q.first->second; w[i] = c.mat((int)i).rho; }
  for (size_t j = 0; j < nj; j++) { auto& q = c.joint[j]; a[j] = q.a; b[j] = q.b; t[j] = q.type; e[j] = q.earth; ar[j] = q.area; std::copy(q.f, q.f+9, &fr[9*j]); bs[j] = q.basal; for (int d = 0; d < 3; d++) p[3*j+d] = q.p[d]; for (int d = 0; d < 6; d++) k[6*j+d] = q.k[d]; lim[4*j] = q.fc; lim[4*j+1] = q.ft; lim[4*j+2] = q.v; lim[4*j+3] = q.mu; }
  ints("pc", c.pc); ints("st", c.st); flags("held", c.held); nums("pos", c.pos, nb, 3); nums("half", c.half, nb, 3); nums("rot", c.rot, nb, 9); nums("weight", w, nb, 1); nums("wx", c.wx, nb, 1); nums("wz", c.wz, nb, 1);
  ints("fell", r.fell); ints("why", why); nums("lean", r.lean, nb, 3); flags("blown", r.blown); flags("smashed", r.smashed);
  ints("ja", a); ints("jb", b); flags("jt", t); flags("earth", e); flags("basal", bs); nums("jp", p, nj, 3); nums("area", ar, nj, 1); nums("k", k, nj, 6); nums("lim", lim, nj, 4); nums("frame", fr, nj, 9); ints("off_at", r.off_at);
  auto& f = r.first; if (!f.use.empty()) { nums("cut", f.cut, nb, 1); flags("cut_why", f.cut_why); nums("rho", f.rho, nb, 1); nums("W", f.W, nb, 1); nums("u", f.u, nb, 18); nums("use", f.use, nj, 1); flags("use_why", f.why); nums("Q", f.Q, nj, 18); nums("tip", f.tip, c.ns, 1); }
  std::string s = "{\"rounds\": "+std::to_string(r.rounds)+", \"words\": ["; for (size_t i = 0; i < words.size(); i++) s += (i ? ", " : "")+quote(words[i]);
  std::ofstream(path, std::ios::binary) << s << "], \"arrays\": [" << head << "]}\n" << body;
}
