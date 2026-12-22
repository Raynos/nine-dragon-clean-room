// How wide is the way? Every place where walk.c lets a person stand is looked at again on a grid of a tenth of a metre. For each of these points: how far
// is it to the nearest wall, rail or edge (more than half a metre up or down is one)? Then the widest way from the start to everywhere: the one whose narrowest spot is as wide as can be.
//   wide walk-in.bin walk-out.bin START targets.bin wide-out.bin      see wide.py
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define N 1000
#define S 5
#define SS 25
#define FINE .1f
#define CAP 130
typedef struct { float t, x, y, z, hx, hy, hz, c, s, p0, p1, p2; } Box;
typedef struct { float a, b; int rock; } Iv;
static float G[251][251]; static Box *B; static int nb;
static int cmp(const void *p, const void *q) { float a = ((const Iv *)p)->a, b = ((const Iv *)q)->a; return a < b ? -1 : a > b; }
static int np_, *pc, *adj; static float *PY, *y; static unsigned char *d;
static long nbr(long k, int dir) {                                         // the point a tenth of a metre on: +x -x +z -z
  long p = k / SS; int s = k % SS, i = s % S, j = s / S, a = i + (dir == 0) - (dir == 1), b = j + (dir == 2) - (dir == 3); if (a >= 0 && b >= 0 && a < S && b < S) { long e = p * SS + b * S + a; return !isnan(y[e]) && fabsf(y[e] - y[k]) <= .505f ? e : -1; }
  int s2 = ((b + S) % S) * S + (a + S) % S; long best = -1; float near = .505f; for (int m = 0; m < 4; m++) { int q = adj[16 * p + 4 * dir + m]; if (q < 0) continue; long e = (long)q * SS + s2; if (!isnan(y[e]) && fabsf(y[e] - y[k]) <= near) near = fabsf(y[e] - y[k]), best = e; } return best;
}
static long beside(long k, int dir, float h) {                             // the same step whether or not there is ground; h: about how high
  long p = k / SS; int s = k % SS, i = s % S, j = s / S, a = i + (dir == 0) - (dir == 1), b = j + (dir == 2) - (dir == 3); if (a >= 0 && b >= 0 && a < S && b < S) return p * SS + b * S + a;
  int s2 = ((b + S) % S) * S + (a + S) % S; long best = -1; float near = 1.f; for (int m = 0; m < 4; m++) { int q = adj[16 * p + 4 * dir + m]; if (q >= 0 && fabsf(PY[q] - h) < near) near = fabsf(PY[q] - h), best = (long)q * SS + s2; } return best;
}
static int hole;      // set by ground_at(): there is no floor here, and nothing stands here either
static long *at; static int *L; static float limit; static Iv T[100000];
static float ground_at(int p, float x, float z) {                         // how high one stands here, beside this place; NAN: not at all
    float gx = (x + 250) / 2, gz = (z + 250) / 2; int a = gx, b = gz; if (a > 249) a = 249; if (b > 249) b = 249; float fa = gx - a, fb = gz - b, g = (G[b][a] * (1 - fa) + G[b][a + 1] * fa) * (1 - fb) + (G[b + 1][a] * (1 - fa) + G[b + 1][a + 1] * fa) * fb; float sx = ((G[b][a + 1] - G[b][a]) * (1 - fb) + (G[b + 1][a + 1] - G[b + 1][a]) * fb) / 2, sz = ((G[b + 1][a] - G[b][a]) * (1 - fa) + (G[b + 1][a + 1] - G[b][a + 1]) * fa) / 2; int steep = sx * sx + sz * sz > limit * limit, m = 0, r = 0; Iv R[64]; float wet = -1e9f;
    for (long l = at[pc[p]]; l < at[pc[p] + 1]; l++) { Box *q = B + L[l]; float more = q->t == 8 ? q->p0 : 0, dx = x - q->x, dz = z - q->z, u = dx * q->c - dz * q->s, w = dx * q->s + dz * q->c; if (fabsf(u) > fmaxf(q->hx, .051f) + more || fabsf(w) > fmaxf(q->hz, .051f) + more) continue; float lo = q->y - q->hy, hi = q->y + q->hy;
      if (q->t == 1 && fabsf(u) < q->p0) { float k = u / q->p0; lo += q->p1 + q->p2 * sqrtf(fmaxf(0, 1 - k * k)); if (lo >= hi - .02f) continue; } if (q->t == 7) { if (r < 64) R[r++] = (Iv){lo, hi, 0}; } else if (q->t == 8) { if (hi > wet && hi < PY[p] + 6) wet = hi; } else if (m < 99000) T[m++] = (Iv){lo, hi, 0}; }
    qsort(R, r, sizeof(Iv), cmp); float lo = -400; for (int k = 0; k < r; k++) { if (R[k].a > g) break; if (R[k].a > lo) T[m++] = (Iv){lo, R[k].a, 1}; if (R[k].b > lo) lo = R[k].b; } if (lo < g) T[m++] = (Iv){lo, g, 1};
    float top = -1e9f, built = -1e9f; for (int k = 0; k < m; k++) { if (T[k].b <= PY[p] + .56f && T[k].b > top) top = T[k].b; } hole = 0; if (top < PY[p] - .56f) { hole = 1; for (int k = 0; k < m; k++) if (T[k].b > PY[p] + .06f && T[k].a < PY[p] + 1.9f) hole = 0; return NAN; } int stop = 0; for (int k = 0; k < m && !stop; k++) { stop = T[k].b > top + 1e-4f && T[k].a < top + 1.9f; if (!T[k].rock && T[k].b <= top + 1e-4f && T[k].b > built) built = T[k].b; }
    if (stop || (steep && fabsf(top - g) < .03f && built < top - .1f)) return NAN; if (wet > top + .5f) { int dry = 0; for (int k = 0; k < m; k++) dry |= T[k].a > top && T[k].a < wet; if (!dry) return NAN; } return top;
}
static int *uf; static int find(int a) { while (uf[a] != a) a = uf[a] = uf[uf[a]]; return a; }
int main(int n, char **v) {
  if (n < 6) return 2;
  FILE *f = fopen(v[1], "rb"); if (!f || fread(&nb, 4, 1, f) != 1) return 2; B = malloc(sizeof(Box) * (nb + 1)); if (fread(B, sizeof(Box), nb, f) != (size_t)nb || fread(G, 4, 251 * 251, f) != 251 * 251) return 2; fclose(f);
  int h[2]; f = fopen(v[2], "rb"); if (!f || fread(h, 4, 2, f) != 2) return 2; int nn = h[0]; int *col = malloc(4L * nn), *comp = malloc(4L * nn); float *Y = malloc(4L * nn); if (fread(col, 4, nn, f) != (size_t)nn || fread(Y, 4, nn, f) != (size_t)nn || fread(comp, 4, nn, f) != (size_t)nn) return 2; fclose(f);
  int start = atoi(v[3]), home = comp[start]; limit = getenv("SLOPE") ? atof(getenv("SLOPE")) : 1.28f;
  // the places: his own, and the columns beside them whose middle is in a wall or over an edge but whose side is not
  int *mine = malloc(4L * nn); int cap = 0; for (int k = 0; k < nn; k++) cap += comp[k] == home; cap = cap * 5 + 10; pc = malloc(4L * cap); PY = malloc(4L * cap); int *head = malloc(4L * N * N), *next = malloc(4L * cap); memset(head, 255, 4L * N * N);
  for (int k = 0; k < nn; k++) { mine[k] = -1; if (comp[k] == home) { mine[k] = np_; pc[np_] = col[k]; PY[np_] = Y[k]; next[np_] = head[col[k]]; head[col[k]] = np_++; } } int real = np_;
  for (int from = 0, to = np_, ring = 0; ring < 2; ring++, from = to, to = np_) for (int p = from; p < to; p++) for (int e = 0; e < 4; e++) { int i = pc[p] % N + (e == 0) - (e == 1), j = pc[p] / N + (e == 2) - (e == 3); if (i < 0 || j < 0 || i >= N || j >= N) continue; int c = j * N + i, q; for (q = head[c]; q >= 0; q = next[q]) if (fabsf(PY[q] - PY[p]) < 1.f) break; if (q >= 0 || np_ >= cap) continue; pc[np_] = c; PY[np_] = PY[p]; next[np_] = head[c]; head[c] = np_++; }
  adj = malloc(64L * np_); memset(adj, 255, 64L * np_);
  for (int p = 0; p < np_; p++) for (int e = 0; e < 4; e++) { int i = pc[p] % N + (e == 0) - (e == 1), j = pc[p] / N + (e == 2) - (e == 3), m = 0; if (i < 0 || j < 0 || i >= N || j >= N) continue; for (int q = head[j * N + i]; q >= 0 && m < 4; q = next[q]) if (fabsf(PY[q] - PY[p]) < 1.65f) adj[16L * p + 4 * e + m++] = q; }
  // the boxes over each column; a thin one is taken at least a tenth thick, so that no step can pass through it
  at = calloc(N * N + 1, 8); long *fill = 0;
  for (int pass = 0; pass < 2; pass++) { for (int k = 0; k < nb; k++) { Box *b = B + k; float hx = fmaxf(b->hx, .051f) + (b->t == 8 ? b->p0 : 0), hz = fmaxf(b->hz, .051f) + (b->t == 8 ? b->p0 : 0), ex = fabsf(hx * b->c) + fabsf(hz * b->s), ez = fabsf(hx * b->s) + fabsf(hz * b->c); int i0 = floorf((b->x - ex + 250) * 2), i1 = floorf((b->x + ex + 250) * 2), j0 = floorf((b->z - ez + 250) * 2), j1 = floorf((b->z + ez + 250) * 2); if (i0 < 0) i0 = 0; if (j0 < 0) j0 = 0; if (i1 >= N) i1 = N - 1; if (j1 >= N) j1 = N - 1;
      for (int j = j0; j <= j1; j++) for (int i = i0; i <= i1; i++) { int c = j * N + i; if (head[c] < 0) continue; float dx = (i + .5f) * .5f - 250 - b->x, dz = (j + .5f) * .5f - 250 - b->z; if (fabsf(dx * b->c - dz * b->s) > hx + .47f || fabsf(dx * b->s + dz * b->c) > hz + .47f) continue; int hit = b->t == 7 || b->t == 8; for (int q = head[c]; q >= 0 && !hit; q = next[q]) hit = b->y - b->hy < PY[q] + 2.6f && b->y + b->hy > PY[q] - .7f; if (!hit) continue; if (!pass) at[c + 1]++; else L[fill[c]++] = k; } }
    if (!pass) { for (long c = 0; c < N * N; c++) at[c + 1] += at[c]; L = malloc(4 * (at[N * N] + 1)); fill = malloc(8L * N * N); memcpy(fill, at, 8L * N * N); } }
  free(fill); long K = (long)np_ * SS; y = malloc(4 * K); d = calloc(K, 1);
  for (int p = 0; p < np_; p++) for (int s = 0; s < SS; s++) { y[(long)p * SS + s] = ground_at(p, (pc[p] % N) * .5f - 250 + (s % S + .5f) * FINE, (pc[p] / N) * .5f - 250 + (s / S + .5f) * FINE); d[(long)p * SS + s] = hole; }
  // a crack between two floors, up to two points of the grid wide, is stepped over like a joint in a pavement: it counts as floor, unless something stands in it
  { long nf = 0; for (long k = 0; k < K; k++) if (d[k] && isnan(y[k])) for (int a = 0; a < 4 && d[k] == 1; a += 2) { float h[2] = {NAN, NAN}; int far[2] = {9, 9}; for (int e = 0; e < 2; e++) { long q = k; for (int m = 1; m <= 2; m++) { q = beside(q, a + e, PY[k / SS]); if (q < 0) break; if (!isnan(y[q]) && d[q] != 2) { h[e] = y[q], far[e] = m; break; } if (!d[q]) break; } } if (far[0] + far[1] <= 3 && fabsf(h[0] - h[1]) <= .3f) y[k] = fmaxf(h[0], h[1]), d[k] = 2, nf++; } }
  // the distance to the nearest wall or edge: it runs outward from there, each point remembering which way its nearest one lies
  short *ox = calloc(K, 2), *oz = calloc(K, 2); memset(d, CAP, K); int *line = malloc(4 * K); long qh = 0, qt = 0; const int DX[4] = {1, -1, 0, 0}, DZ[4] = {0, 0, 1, -1}; unsigned char *in = calloc(K, 1);
  for (long k = 0; k < K; k++) if (!isnan(y[k])) for (int e = 0; e < 4; e++) if (nbr(k, e) < 0) {      // where between the two points does the ground end?
    int p = k / SS, s = k % SS, a = 0, b = 10; float x = (pc[p] % N) * .5f - 250 + (s % S + .5f) * FINE, z = (pc[p] / N) * .5f - 250 + (s / S + .5f) * FINE; while (b - a > 1) { int m = (a + b) / 2; float h = ground_at(p, x + DX[e] * m * .01f, z + DZ[e] * m * .01f); if (!isnan(h) && fabsf(h - y[k]) <= .505f) a = m; else b = m; }
    if (b < d[k]) { ox[k] = DX[e] * b, oz[k] = DZ[e] * b, d[k] = b; if (!in[k]) in[k] = 1, line[qt++] = (int)k; } }
  long live = qt; while (live) { int k = line[qh]; qh = (qh + 1) % K; live--; in[k] = 0; for (int e = 0; e < 4; e++) { long w = nbr(k, e); if (w < 0) continue; int a = ox[k] - 10 * DX[e], b = oz[k] - 10 * DZ[e]; float r = fmaxf(1, sqrtf(a * a + b * b)); if (r < d[w] - .5f) { d[w] = (unsigned char)(r + .5f), ox[w] = a, oz[w] = b; if (!in[w]) { in[w] = 1; line[qt % K] = (int)w; qt = (qt + 1) % K; live++; } } } }
  free(ox); free(oz); free(L); free(at);
  // the widest ways: points join from the widest to the narrowest, and every join that ties two parts together is kept
  long cnt[258] = {0}; for (long k = 0; k < K; k++) if (!isnan(y[k])) cnt[CAP - d[k] + 1]++; for (int k = 0; k < 257; k++) cnt[k + 1] += cnt[k]; long all = cnt[257]; for (long k = 0; k < K; k++) if (!isnan(y[k])) line[cnt[CAP - d[k]]++] = (int)k; uf = malloc(4 * K); for (long k = 0; k < K; k++) uf[k] = (int)k; memset(in, 0, K); unsigned char *tie = calloc(K, 1);
  for (long l = 0; l < all; l++) { int k = line[l]; in[k] = 1; for (int e = 0; e < 4; e++) { long w = nbr(k, e); if (w < 0 || !in[w] || nbr(w, e ^ 1) != k) continue; int a = find(k), b = find((int)w); if (a != b) uf[a] = b, tie[k] |= 1 << e, tie[w] |= 1 << (e ^ 1); } }
  unsigned char *way = calloc(K, 1), *back = malloc(K); long s0 = -1; for (int s = 0; s < SS; s++) { long k = (long)mine[start] * SS + s; if (!isnan(y[k]) && (s0 < 0 || d[k] > d[s0])) s0 = k; } if (s0 < 0) return 3;
  { int r0 = find((int)s0), ci = pc[s0 / SS] % N, cj = pc[s0 / SS] / N; float h0 = y[s0]; for (int j = cj - 3; j <= cj + 3; j++) for (int i = ci - 3; i <= ci + 3; i++) if (i >= 0 && j >= 0 && i < N && j < N && (i - ci) * (i - ci) + (j - cj) * (j - cj) <= 9) for (int p = head[j * N + i]; p >= 0; p = next[p]) for (int s = 0; s < SS; s++) { long k = (long)p * SS + s; if (!isnan(y[k]) && fabsf(y[k] - h0) < .6f && d[k] > d[s0] && find((int)k) == r0) s0 = k; } }      // he may stand at a rail: his way begins at the widest spot within 1.5 m
  free(uf); way[s0] = d[s0]; back[s0] = 9; qh = 0, qt = 1; line[0] = (int)s0;
  while (qh < qt) { int k = line[qh++]; for (int e = 0; e < 4; e++) if (tie[k] >> e & 1) { long w = nbr(k, e); if (w < 0 || way[w]) continue; way[w] = d[w] < way[k] ? d[w] : way[k]; back[w] = e ^ 1; line[qt++] = (int)w; } }
  f = fopen(v[4], "rb"); int nt = 0; if (!f || fread(&nt, 4, 1, f) != 1) return 2; float *P = malloc(16L * (nt + 1)); if (fread(P, 16, nt, f) != (size_t)nt) return 2; fclose(f); FILE *o = fopen(v[5], "wb"); fwrite(&nn, 4, 1, o); fwrite(&nt, 4, 1, o);
  // around each point where a body as wide as its way can stand, everything within half a metre belongs to that way
  unsigned char *w0 = malloc(K), *w1 = malloc(K); memcpy(w0, way, K); for (int r = 0; r < 5; r++) { for (long k = 0; k < K; k++) { unsigned char b = w0[k]; if (!isnan(y[k])) for (int e = 0; e < 4; e++) { long w = nbr(k, e); if (w >= 0 && w0[w] > b) b = w0[w]; } w1[k] = b; } unsigned char *t = w0; w0 = w1; w1 = t; }
  unsigned char *out = calloc(2L * nn, 1); for (int k = 0; k < nn; k++) if (mine[k] >= 0) for (int s = 0; s < SS; s++) { long e = (long)mine[k] * SS + s; if (isnan(y[e])) continue; if (w0[e] > out[k]) out[k] = w0[e]; if (d[e] > out[nn + k]) out[nn + k] = d[e]; } fwrite(out, 1, 2L * nn, o);
  for (int t = 0; t < nt; t++) { float *q = P + 4 * t; long best = -1; float far = 1e9f; int r = (int)(q[3] * 2) + 1, ci = (q[0] + 250) * 2, cj = (q[2] + 250) * 2; for (int j = cj - r; j <= cj + r; j++) for (int i = ci - r; i <= ci + r; i++) if (i >= 0 && j >= 0 && i < N && j < N) for (int p = head[j * N + i]; p >= 0; p = next[p]) if (fabsf(PY[p] - q[1]) < 1.6f) for (int s = 0; s < SS; s++) { long k = (long)p * SS + s; if (isnan(y[k]) || !way[k] || fabsf(y[k] - q[1]) > 1.f) continue; float dx = i * .5f - 250 + (s % S + .5f) * FINE - q[0], dz = j * .5f - 250 + (s / S + .5f) * FINE - q[2], e = dx * dx + dz * dz; if (e > q[3] * q[3]) continue; if (best < 0 || way[k] > way[best] || (way[k] == way[best] && e < far)) best = k, far = e; }
    int len = 0; if (best >= 0) for (long k = best; ; k = nbr(k, back[k])) { len++; if (back[k] == 9) break; } fwrite(&len, 4, 1, o); if (best >= 0) for (long k = best; ; k = nbr(k, back[k])) { long p = k / SS; int s = k % SS; float e[4] = {(pc[p] % N) * .5f - 250 + (s % S + .5f) * FINE, y[k], (pc[p] / N) * .5f - 250 + (s / S + .5f) * FINE, d[k]}; fwrite(e, 4, 4, o); if (back[k] == 9) break; } }
  fclose(o); printf("%d places, %d more beside them, %ld points of a tenth of a metre, %ld joined to the start\n", real, np_ - real, all, qt); return 0;
}
