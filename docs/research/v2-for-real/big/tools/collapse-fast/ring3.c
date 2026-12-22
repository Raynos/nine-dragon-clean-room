/* ring3.py's inner loop: eight-cornered blocks of rock that give way by Mohr-Coulomb (no swelling), brought to rest by small damped steps. The blocks are shared out among the threads, and the sum is the same to the last digit but one, as each adds up its own.
   Built by ring3.py: cc -O3 -ffast-math -shared -fPIC. Units kN, m, kPa. Stresses: pull is plus, order xx yy zz xy yz zx. */
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <dispatch/dispatch.h>

/* principal values and directions of a symmetric 3x3 matrix (Jacobi) */
static void eig(double a[3][3], double v[3][3]) {
  for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) v[i][j] = i == j;
  for (int s = 0; s < 12; s++) {
    double off = fabs(a[0][1]) + fabs(a[0][2]) + fabs(a[1][2]), d = fabs(a[0][0]) + fabs(a[1][1]) + fabs(a[2][2]);
    if (off <= 1e-10 * d + 1e-14) break;
    for (int p = 0; p < 2; p++) for (int q = p + 1; q < 3; q++) {
      if (fabs(a[p][q]) < 1e-15) continue;
      double th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (fabs(th) + sqrt(th * th + 1)), c = 1 / sqrt(t * t + 1), n = t * c;
      for (int k = 0; k < 3; k++) { double x = a[k][p], y = a[k][q]; a[k][p] = c * x - n * y; a[k][q] = n * x + c * y; }
      for (int k = 0; k < 3; k++) { double x = a[p][k], y = a[q][k]; a[p][k] = c * x - n * y; a[q][k] = n * x + c * y; }
      for (int k = 0; k < 3; k++) { double x = v[k][p], y = v[k][q]; v[k][p] = c * x - n * y; v[k][q] = n * x + c * y; }
    }
  }
}

/* back to the limit: the mean stress stays, as rock that slides does not swell. Returns 1 if it gave way */
int yield_(double *s, double c, double sn) {
  double N = (1 + sn) / (1 - sn), K = 2 * c * sqrt(N), a[3][3] = {{-s[0], -s[3], -s[5]}, {-s[3], -s[1], -s[4]}, {-s[5], -s[4], -s[2]}}, v[3][3];      /* pressure is plus in here */
  double m = (a[0][0] + a[1][1] + a[2][2]) / 3, x = a[0][0] - m, y = a[1][1] - m, z = a[2][2] - m, j2 = .5 * (x * x + y * y + z * z) + a[0][1] * a[0][1] + a[1][2] * a[1][2] + a[0][2] * a[0][2], r = 2 * sqrt(j2 / 3);
  if (m - r > 0 && (m + r) - N * (m - r) < K) return 0;      /* surely inside: no need to look closer */
  eig(a, v); int o[3] = {0, 1, 2}; double p[3] = {a[0][0], a[1][1], a[2][2]};
  for (int i = 0; i < 2; i++) for (int j = i + 1; j < 3; j++) if (p[o[j]] > p[o[i]]) { int t = o[i]; o[i] = o[j]; o[j] = t; }
  double p1 = p[o[0]], p2 = p[o[1]], p3 = p[o[2]], f = p1 - N * p3 - K; if (f <= 1e-9 * (fabs(K) + 1)) return 0;
  double q = p1 + p2 + p3, apex = N > 1 + 1e-9 ? -K / (N - 1) : -1e300;
  if (q / 3 <= apex) p1 = p2 = p3 = apex;      /* pulled apart: nothing left but what holds it together */
  else {
    double M = p1 + p3, b3 = (M - K) / (1 + N), b1 = M - b3;
    if (p2 > b1) { b3 = (q - 2 * K) / (1 + 2 * N); b1 = p2 = (q - b3) / 2; } else if (p2 < b3) { b3 = p2 = (q - K) / (2 + N); b1 = q - 2 * b3; }
    p1 = b1; p3 = b3;
  }
  p[o[0]] = p1; p[o[1]] = p2; p[o[2]] = p3; double t[3][3];
  for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) t[i][j] = -(v[i][0] * p[0] * v[j][0] + v[i][1] * p[1] * v[j][1] + v[i][2] * p[2] * v[j][2]);
  s[0] = t[0][0]; s[1] = t[1][1]; s[2] = t[2][2]; s[3] = t[0][1]; s[4] = t[1][2]; s[5] = t[0][2]; return 1;
}

/* the push of blocks from..to on their corners, taken off q. Returns the points that gave way */
static long push(long from, long to, const int *el, const double *G, const double *wt, const double *lam, const double *mu, const double *c, const double *sn, const double *v, double *S, double *q) {
  long gave = 0;
    for (long e = from; e < to; e++) {
      double d[8][3], F[8][3] = {{0}}, V = 0, mean[8][3] = {{0}}; const int *n = el + 8 * e; const double *g = G + 192 * e, *w = wt + 8 * e;
      for (int i = 0; i < 8; i++) for (int k = 0; k < 3; k++) d[i][k] = v[3 * n[i] + k];
      for (int p = 0; p < 8; p++) { V += w[p]; for (int i = 0; i < 8; i++) for (int k = 0; k < 3; k++) mean[i][k] += w[p] * g[24 * p + 3 * i + k]; }
      double vol = 0; for (int i = 0; i < 8; i++) for (int k = 0; k < 3; k++) { mean[i][k] /= V; vol += mean[i][k] * d[i][k]; }      /* the block swells as a whole, or it would jam when it yields */
      for (int p = 0; p < 8; p++) {
        const double *h = g + 24 * p; double L[3][3] = {{0}}, *s = S + 48 * e + 6 * p;
        for (int i = 0; i < 8; i++) for (int a = 0; a < 3; a++) for (int b = 0; b < 3; b++) L[a][b] += d[i][a] * h[3 * i + b];
        double tr = L[0][0] + L[1][1] + L[2][2], x = (vol - tr) / 3, l = lam[e] * vol, M = 2 * mu[e];
        s[0] += l + M * (L[0][0] + x); s[1] += l + M * (L[1][1] + x); s[2] += l + M * (L[2][2] + x); s[3] += mu[e] * (L[0][1] + L[1][0]); s[4] += mu[e] * (L[1][2] + L[2][1]); s[5] += mu[e] * (L[2][0] + L[0][2]);
        gave += yield_(s, c[e], sn[e]); double pm = (s[0] + s[1] + s[2]) / 3;
        for (int i = 0; i < 8; i++) { const double *b = h + 3 * i; F[i][0] += w[p] * ((s[0] - pm) * b[0] + s[3] * b[1] + s[5] * b[2] + pm * mean[i][0]); F[i][1] += w[p] * (s[3] * b[0] + (s[1] - pm) * b[1] + s[4] * b[2] + pm * mean[i][1]); F[i][2] += w[p] * (s[5] * b[0] + s[4] * b[1] + (s[2] - pm) * b[2] + pm * mean[i][2]); }
      }
      for (int i = 0; i < 8; i++) for (int k = 0; k < 3; k++) q[3 * n[i] + k] -= F[i][k];
    }
  return gave;
}

/* nn nodes, ne blocks; el[ne*8]; G[ne*8*8*3]: how each corner moves each of the 8 points inside; wt[ne*8]; lam, mu, c, sn by block; f: load; fix: 1 where held; m: made-up mass;
   u, v, S go in and out. Writes the largest move after every `each` steps to hist, and the share of the load not yet in balance to bal. Returns blocks' points that gave way in the last step */
long run(long nn, long ne, const int *el, const double *G, const double *wt, const double *lam, const double *mu, const double *c, const double *sn, const double *f, const unsigned char *fix, const double *m, double *u, double *v, double *S, long steps, long each, double damp, double *hist, double *bal, long nt) {
  double *q = malloc(sizeof(double) * 3 * nn), all = 0; long gave = 0, *ng = malloc(sizeof(long) * nt); double *own = nt > 1 ? malloc(sizeof(double) * 3 * nn * nt) : 0; for (long i = 0; i < 3 * nn; i++) if (!fix[i]) all += fabs(f[i]);
  for (long t = 0; t < steps; t++) {
    memcpy(q, f, sizeof(double) * 3 * nn); gave = 0;
    if (nt < 2) gave = push(0, ne, el, G, wt, lam, mu, c, sn, v, S, q);
    else {
      memset(own, 0, sizeof(double) * 3 * nn * nt);
      dispatch_apply(nt, DISPATCH_APPLY_AUTO, ^(size_t k) { ng[k] = push(ne * k / nt, ne * (k + 1) / nt, el, G, wt, lam, mu, c, sn, v, S, own + 3 * nn * k); });
      dispatch_apply(nt, DISPATCH_APPLY_AUTO, ^(size_t k) { for (long i = 3 * nn * k / nt; i < 3 * nn * (k + 1) / nt; i++) for (long j = 0; j < nt; j++) q[i] += own[3 * nn * j + i]; });
      for (long k = 0; k < nt; k++) gave += ng[k];
    }
    double r = 0; for (long i = 0; i < 3 * nn; i++) { if (fix[i]) { v[i] = 0; continue; } r += fabs(q[i]); double a = q[i] - damp * fabs(q[i]) * (v[i] > 0 ? 1 : v[i] < 0 ? -1 : 0); v[i] += a / m[i]; u[i] += v[i]; }
    if ((t + 1) % each == 0) { double top = 0; for (long i = 0; i < nn; i++) { double x = u[3 * i] * u[3 * i] + u[3 * i + 1] * u[3 * i + 1] + u[3 * i + 2] * u[3 * i + 2]; if (x > top) top = x; } hist[t / each] = sqrt(top); bal[t / each] = r / all; if (!(top < 1e4)) break; }
  }
  free(q); free(own); free(ng); return gave;
}
