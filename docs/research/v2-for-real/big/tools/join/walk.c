// Where can a person stand and walk? The city is cut into upright columns half a metre wide. In each, every solid thing is a stretch from
// its bottom to its top. A person stands on a top with 1.9 m of air over it, and steps to the next column if that is at most 0.55 m up or down.
//   walk in.bin out.bin       see walk.py for both files
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define N 1000
#define CELL .5f
typedef struct { float t, x, y, z, hx, hy, hz, c, s, p0, p1, p2; } Box;       // t 0 solid, 1 arch (p0 half width, p1 straight, p2 rise), 7 room cut in the rock
typedef struct { float a, b; } Iv;
static int cmp(const void *p, const void *q) { float a = ((const Iv *)p)->a, b = ((const Iv *)q)->a; return a < b ? -1 : a > b; }
int main(int n, char **v) {
  if (n < 3) return 2;
  FILE *f = fopen(v[1], "rb"); int nb, start[2]; float up = 1.9f, step = .55f; if (!f || fread(&nb, 4, 1, f) != 1) return 2;
  Box *B = malloc(sizeof(Box) * (size_t)(nb + 1)); static float G[251][251]; if (fread(B, sizeof(Box), nb, f) != (size_t)nb || fread(G, 4, 251 * 251, f) != 251 * 251) return 2; fclose(f); (void)start;
  long *at = calloc(N * N + 1, sizeof(long)); Iv *I = 0; long *fill = 0; Iv *R = 0; long *rat = calloc(N * N + 1, sizeof(long)), *rfill = 0;      // I: solid stretches; R: rooms cut in rock
  for (int pass = 0; pass < 2; pass++) {
    for (int k = 0; k < nb; k++) {
      Box *b = B + k; int room = b->t == 7; float ex = fabsf(b->hx * b->c) + fabsf(b->hz * b->s), ez = fabsf(b->hx * b->s) + fabsf(b->hz * b->c); int i0 = (int)ceilf((b->x - ex + 250) / CELL - .5f), i1 = (int)floorf((b->x + ex + 250) / CELL - .5f), j0 = (int)ceilf((b->z - ez + 250) / CELL - .5f), j1 = (int)floorf((b->z + ez + 250) / CELL - .5f);
      if (i0 < 0) i0 = 0; if (j0 < 0) j0 = 0; if (i1 >= N) i1 = N - 1; if (j1 >= N) j1 = N - 1;
      for (int j = j0; j <= j1; j++) for (int i = i0; i <= i1; i++) {
        float dx = (i + .5f) * CELL - 250 - b->x, dz = (j + .5f) * CELL - 250 - b->z, u = dx * b->c - dz * b->s, w = dx * b->s + dz * b->c; if (fabsf(u) > b->hx || fabsf(w) > b->hz) continue;
        float lo = b->y - b->hy, hi = b->y + b->hy; if (b->t == 1 && fabsf(u) < b->p0) { float q = u / b->p0; lo += b->p1 + b->p2 * sqrtf(fmaxf(0, 1 - q * q)); if (lo >= hi - .02f) continue; }
        long c = (long)j * N + i; if (!pass) (room ? rat : at)[c + 1]++; else if (room) R[rfill[c]++] = (Iv){lo, hi}; else I[fill[c]++] = (Iv){lo, hi};
      }
    }
    if (!pass) { for (long c = 0; c < N * N; c++) at[c + 1] += at[c], rat[c + 1] += rat[c]; I = malloc(sizeof(Iv) * (at[N * N] + 1)); fill = malloc(sizeof(long) * N * N); memcpy(fill, at, sizeof(long) * N * N); R = malloc(sizeof(Iv) * (rat[N * N] + 1)); rfill = malloc(sizeof(long) * N * N); memcpy(rfill, rat, sizeof(long) * N * N); }
  }
  long cap = 1 << 24, nn = 0; float *Y = malloc(4 * cap); int *col = malloc(4 * cap); long *first = malloc(sizeof(long) * (N * N + 1)); Iv *T = malloc(sizeof(Iv) * 400000);
  for (long c = 0; c < N * N; c++) {
    first[c] = nn; long m = at[c + 1] - at[c]; if (m > 390000) m = 390000; memcpy(T, I + at[c], sizeof(Iv) * m);
    float gx = ((c % N + .5f) * CELL) / 2, gz = ((c / N + .5f) * CELL) / 2; int a = (int)gx, b = (int)gz; float fa = gx - a, fb = gz - b, g = (G[b][a] * (1 - fa) + G[b][a + 1] * fa) * (1 - fb) + (G[b + 1][a] * (1 - fa) + G[b + 1][a + 1] * fa) * fb;
    long r = rat[c + 1] - rat[c]; Iv *Q = R + rat[c]; qsort(Q, r, sizeof(Iv), cmp); float lo = -400; for (long k = 0; k < r; k++) { if (Q[k].a > g) break; if (Q[k].a > lo) T[m++] = (Iv){lo, Q[k].a}; if (Q[k].b > lo) lo = Q[k].b; } if (lo < g) T[m++] = (Iv){lo, g};
    qsort(T, m, sizeof(Iv), cmp); float top = T[0].b;
    for (long k = 1; k <= m; k++) {
      if (k == m || T[k].a > top + up) { if (nn < cap) { Y[nn] = top; col[nn++] = (int)c; } if (k == m) break; }
      if (T[k].b > top) top = T[k].b;
    }
  }
  first[N * N] = nn; int *comp = malloc(4 * (nn + 1)), *par = malloc(4 * (nn + 1)), *q = malloc(4 * (nn + 1)); for (long k = 0; k < nn; k++) comp[k] = par[k] = -1;
  int nc = 0; for (long s = 0; s < nn; s++) if (comp[s] < 0) {
    long h = 0, t = 0; q[t++] = (int)s; comp[s] = nc;
    while (h < t) { int k = q[h++]; long c = col[k]; int i = c % N, j = c / N; for (int d = 0; d < 4; d++) { int a = i + (d == 0) - (d == 1), b = j + (d == 2) - (d == 3); if (a < 0 || b < 0 || a >= N || b >= N) continue; long e = (long)b * N + a; for (long w = first[e]; w < first[e + 1]; w++) if (comp[w] < 0 && fabsf(Y[w] - Y[k]) <= step) { comp[w] = nc; par[w] = k; q[t++] = (int)w; } } }
    nc++;
  }
  f = fopen(v[2], "wb"); int h[2] = {(int)nn, nc}; fwrite(h, 4, 2, f); fwrite(col, 4, nn, f); fwrite(Y, 4, nn, f); fwrite(comp, 4, nn, f); fclose(f); printf("%ld places to stand, %d separate pieces of ground\n", nn, nc); return 0;
}
