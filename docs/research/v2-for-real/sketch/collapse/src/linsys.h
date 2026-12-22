// The stiffness of one structure: six unknowns a body, one 6x6 block a pair of joined bodies. Apple's sparse Cholesky does the factorising.
#pragma once
#include <Accelerate/Accelerate.h>
#include <algorithm>
#include <cstdint>
#include <cstring>
#include <vector>

struct LinSys {
  int n = 0;
  std::vector<long> col; std::vector<int> row; std::vector<double> val;       // lower half by columns, the body itself first; blocks column-major
  SparseOpaqueSymbolicFactorization sym{}; SparseOpaqueFactorization_Double fac{}; bool has_sym = false, has_fac = false;
  double size = 0;                                                            // bytes of the factor
  LinSys() = default;
  LinSys(const LinSys&) = delete;
  ~LinSys() { drop(); if (has_sym) SparseCleanup(sym); }
  void drop() { if (has_fac) SparseCleanup(fac); has_fac = false; }

  void setup(int bodies, const std::vector<std::pair<int, int>>& pairs) {     // any order, repeats allowed
    n = bodies; std::vector<std::pair<int, int>> e; e.reserve(pairs.size());
    for (auto& p : pairs) e.push_back({std::min(p.first, p.second), std::max(p.first, p.second)});
    std::sort(e.begin(), e.end()); e.erase(std::unique(e.begin(), e.end()), e.end());
    col.assign(n+1, 0); row.clear(); row.reserve(n+e.size()); size_t i = 0;
    for (int c = 0; c < n; c++) { row.push_back(c); while (i < e.size() && e[i].first == c) row.push_back(e[i++].second); col[c+1] = (long)row.size(); }
    val.assign(36*row.size(), 0);
  }
  long slot(int r, int c) const { auto a = row.begin()+col[c], b = row.begin()+col[c+1]; return std::lower_bound(a, b, r)-row.begin(); }     // r >= c

  SparseMatrixStructure shape() {
    SparseAttributes_t at{}; at.kind = SparseSymmetric; at.triangle = SparseLowerTriangle;
    return {n, n, col.data(), row.data(), at, 6};
  }
  bool factor() {
    SparseMatrix_Double M{shape(), val.data()};
    if (!has_sym) {
      SparseSymbolicFactorOptions o{}; o.control = SparseDefaultControl; o.orderMethod = n < 40 ? SparseOrderAMD : SparseOrderMetis; o.malloc = malloc; o.free = free;
      sym = SparseFactor(SparseFactorizationCholesky, shape(), o); has_sym = true;
      if (sym.status != SparseStatusOK) return false;
      size = (double)sym.factorSize_Double;
    }
    if (has_fac) SparseRefactor(M, &fac); else { fac = SparseFactor(sym, M); has_fac = true; }
    if (fac.status != SparseStatusOK) { drop(); return false; }
    return true;
  }
  void solve(double* x, int m) const { DenseMatrix_Double X{n*6, m, n*6, {}, x}; SparseSolve(fac, X); }
};
