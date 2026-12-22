// Where can a person stand and walk? The city is cut into upright columns half a metre wide. In each, every solid thing is a stretch from
// its bottom to its top. A person stands on a top with 1.9 m of air over it, and steps to the next column if that is at most 0.55 m up or down.
// Water is never ground. What lies more than 0.5 m under a water surface, with nothing solid between, is no place to stand; up to 0.5 m he wades.
// What is thinner than half a metre can lie between two columns, where neither sees it: a beam across a gate, a rail, a shop front. So every step
// is looked at as well: anything between 0.5 m and 1.9 m over the higher of the two floors stops it. The steps it stops stand at the end of out.bin.
// A crack of up to 0.2 m between two floors is stepped over, as in wide.c. A column's middle can lie right in such a crack and see no floor, and then a whole street is cut in two: so there
// is floor in the middle of a crack too, if a floor lies on both sides of it, opposite each other, at the same height, and no more than CRACK apart. An edge with nothing beyond it stays an edge.
//   walk in.bin out.bin       see walk.py for both files
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define N 1000
#define CELL .5f
typedef struct { float t, x, y, z, hx, hy, hz, c, s, p0, p1, p2; } Box;       // t 0 solid, 1 arch (p0 half width, p1 straight, p2 rise), 7 room cut in the rock, 8 water (p0: how far it is taken to reach past its drawn edge)
typedef struct { float a, b; int n; } Iv;      // n: 1 a tread less than half a metre deep, 2 rock
typedef struct { float y; int k, inner; } Wa;
#define DEEP .5f
#define CRACK .201f
typedef struct { float a, b, d, nx, nz; } Side;      // a floor beside the column's middle: its bottom and top, how far off it is, and the way from its edge to the middle
static int cmp(const void *p, const void *q) { float a = ((const Iv *)p)->a, b = ((const Iv *)q)->a; return a < b ? -1 : a > b; }
int main(int n, char **v) {
  if (n < 3) return 2;
  FILE *f = fopen(v[1], "rb"); int nb, start[2]; float up = 1.9f, step = getenv("STEPUP") ? atof(getenv("STEPUP")) : .505f, flight = .55f, limit = getenv("SLOPE") ? atof(getenv("SLOPE")) : 1.28f; if (!f || fread(&nb, 4, 1, f) != 1) return 2;
  Box *B = malloc(sizeof(Box) * (size_t)(nb + 1)); static float G[251][251]; if (fread(B, sizeof(Box), nb, f) != (size_t)nb || fread(G, 4, 251 * 251, f) != 251 * 251) return 2; fclose(f); (void)start;
  long *at = calloc(N * N + 1, sizeof(long)); Iv *I = 0; long *fill = 0; Iv *R = 0; long *rat = calloc(N * N + 1, sizeof(long)), *rfill = 0;      // I: solid stretches; R: rooms cut in rock
  long *wat = calloc(N * N + 1, sizeof(long)), *wfill = 0; Wa *WA = 0; double *wsum = calloc(nb + 1, 8); long *wn = calloc(nb + 1, 8), *wdeep = calloc(nb + 1, 8), drowned = 0;
  long *nat = calloc(N * N + 1, sizeof(long)), *nfill = 0, cracks = 0; Side *NE = 0;      // floors whose edge ends just short of the column's middle
  for (int pass = 0; pass < 2; pass++) {
    for (int k = 0; k < nb; k++) {
      Box *b = B + k; int room = b->t == 7, water = b->t == 8; float more = water ? b->p0 : 0; b->hx += more, b->hz += more; float edge = b->t == 0 && fminf(b->hx, b->hz) >= .25f && !getenv("NOCRACK") ? CRACK : 0, wider = edge * (fabsf(b->c) + fabsf(b->s)), ex = fabsf(b->hx * b->c) + fabsf(b->hz * b->s) + wider, ez = fabsf(b->hx * b->s) + fabsf(b->hz * b->c) + wider; int i0 = (int)ceilf((b->x - ex + 250) / CELL - .5f), i1 = (int)floorf((b->x + ex + 250) / CELL - .5f), j0 = (int)ceilf((b->z - ez + 250) / CELL - .5f), j1 = (int)floorf((b->z + ez + 250) / CELL - .5f);
      if (i0 < 0) i0 = 0; if (j0 < 0) j0 = 0; if (i1 >= N) i1 = N - 1; if (j1 >= N) j1 = N - 1;
      for (int j = j0; j <= j1; j++) for (int i = i0; i <= i1; i++) {
        float dx = (i + .5f) * CELL - 250 - b->x, dz = (j + .5f) * CELL - 250 - b->z, u = dx * b->c - dz * b->s, w = dx * b->s + dz * b->c; if (fabsf(u) > b->hx || fabsf(w) > b->hz) { if (edge > 0 && fabsf(u) <= b->hx + edge && fabsf(w) <= b->hz + edge) { long c = (long)j * N + i; if (!pass) nat[c + 1]++; else { float du = fmaxf(fabsf(u) - b->hx, 0), dw = fmaxf(fabsf(w) - b->hz, 0); if (u < 0) du = -du; if (w < 0) dw = -dw; float d = sqrtf(du * du + dw * dw); NE[nfill[c]++] = (Side){b->y - b->hy, b->y + b->hy, d, (du * b->c + dw * b->s) / d, (dw * b->c - du * b->s) / d}; } } continue; }
        float lo = b->y - b->hy, hi = b->y + b->hy; if (b->t == 1 && fabsf(u) < b->p0) { float q = u / b->p0; lo += b->p1 + b->p2 * sqrtf(fmaxf(0, 1 - q * q)); if (lo >= hi - .02f) continue; }
        long c = (long)j * N + i; if (water) { if (!pass) wat[c + 1]++; else WA[wfill[c]++] = (Wa){hi, k, fabsf(u) <= b->hx - more && fabsf(w) <= b->hz - more}; continue; }
        if (!pass) (room ? rat : at)[c + 1]++; else if (room) R[rfill[c]++] = (Iv){lo, hi}; else I[fill[c]++] = (Iv){lo, hi, fminf(b->hx, b->hz) < .25f};
      }
      b->hx -= more, b->hz -= more;
    }
    if (!pass) { for (long c = 0; c < N * N; c++) nat[c + 1] += nat[c]; NE = malloc(sizeof(Side) * (nat[N * N] + 1)); nfill = malloc(sizeof(long) * N * N); memcpy(nfill, nat, sizeof(long) * N * N);
      for (long c = 0; c < N * N; c++) wat[c + 1] += wat[c]; WA = malloc(sizeof(Wa) * (wat[N * N] + 1)); wfill = malloc(sizeof(long) * N * N); memcpy(wfill, wat, sizeof(long) * N * N); for (long c = 0; c < N * N; c++) at[c + 1] += at[c], rat[c + 1] += rat[c]; I = malloc(sizeof(Iv) * (at[N * N] + 1)); fill = malloc(sizeof(long) * N * N); memcpy(fill, at, sizeof(long) * N * N); R = malloc(sizeof(Iv) * (rat[N * N] + 1)); rfill = malloc(sizeof(long) * N * N); memcpy(rfill, rat, sizeof(long) * N * N); }
  }
  long cap = 1 << 24, nn = 0; float *Y = malloc(4 * cap), *Air = malloc(4 * cap), *Wet = malloc(4 * cap); char *Nar = malloc(cap); int *col = malloc(4 * cap); long *first = malloc(sizeof(long) * (N * N + 1)); Iv *T = malloc(sizeof(Iv) * 400000);
  for (long c = 0; c < N * N; c++) {
    first[c] = nn; long m = at[c + 1] - at[c]; if (m > 390000) m = 390000; memcpy(T, I + at[c], sizeof(Iv) * m);
    float gx = ((c % N + .5f) * CELL) / 2, gz = ((c / N + .5f) * CELL) / 2; int a = (int)gx, b = (int)gz; float fa = gx - a, fb = gz - b, g = (G[b][a] * (1 - fa) + G[b][a + 1] * fa) * (1 - fb) + (G[b + 1][a] * (1 - fa) + G[b + 1][a + 1] * fa) * fb;
    long r = rat[c + 1] - rat[c]; Iv *Q = R + rat[c]; qsort(Q, r, sizeof(Iv), cmp); float lo = -400; for (long k = 0; k < r; k++) { if (Q[k].a > g) break; if (Q[k].a > lo) T[m++] = (Iv){lo, Q[k].a, 2}; if (Q[k].b > lo) lo = Q[k].b; } if (lo < g) T[m++] = (Iv){lo, g, 2};
    qsort(T, m, sizeof(Iv), cmp); float top = T[0].b; int narrow = T[0].n; float built = narrow == 2 ? -1e9f : top;      // built: the highest thing drawn so far. A floor flush with the rock is a floor, not bare rock
    float sx = ((G[b][a + 1] - G[b][a]) * (1 - fb) + (G[b + 1][a + 1] - G[b + 1][a]) * fb) / 2, sz = ((G[b + 1][a] - G[b][a]) * (1 - fa) + (G[b + 1][a + 1] - G[b][a + 1]) * fa) / 2; int steep = sx * sx + sz * sz > limit * limit;      // the hill's slope over the 2 m of its grid. Bare rock steeper than the hero can walk is no place to stand
    for (long k = 1; k <= m; k++) {
      float under = -1e9f; if (k == m || T[k].a > top) for (long w = wat[c]; w < wat[c + 1]; w++) if (WA[w].y > top && (k == m || WA[w].y <= T[k].a)) { float d = WA[w].y - top; if (WA[w].inner) wn[WA[w].k]++, wsum[WA[w].k] += d, wdeep[WA[w].k] += d > DEEP; if (d > DEEP && WA[w].y > under) under = WA[w].y; }
      if (k == m || T[k].a > top + up) { if (nn < cap && !(steep && fabsf(top - g) < .03f && built < top - .1f)) { Wet[nn] = under; Air[nn] = k == m ? 1e9f : T[k].a; Y[nn] = top; Nar[nn] = narrow == 1; col[nn++] = (int)c; } if (k == m) break; }
      if (T[k].n != 2 && T[k].b > built) built = T[k].b; if (T[k].b > top) top = T[k].b, narrow = T[k].n;
    }
    for (long e = nat[c]; e < nat[c + 1]; e++) {
      float y = NE[e].b, air = 1e9f; int no = 1; for (long o = nat[c]; o < nat[c + 1] && no; o++) no = !(fabsf(NE[o].b - y) <= .05f && NE[o].d + NE[e].d <= CRACK && NE[o].nx * NE[e].nx + NE[o].nz * NE[e].nz < -.7f); for (long k = 0; k < m && !no; k++) { no = T[k].a < y + up && T[k].b > y - .5f; if (T[k].a >= y && T[k].a < air) air = T[k].a; }
      for (long k = first[c]; k < nn && !no; k++) no = fabsf(Y[k] - y) < .5f;
      for (long w = wat[c]; w < wat[c + 1] && !no; w++) no = WA[w].y > y + DEEP && WA[w].y <= air;
      if (!no && nn < cap) { Wet[nn] = -1e9f; Air[nn] = air; Y[nn] = y; Nar[nn] = 0; col[nn++] = (int)c; cracks++; }
    }
  }
  long *et = calloc(2 * N * N + 1, sizeof(long)), *ef = 0; Iv *E = 0;      // thin things between one column and the next, along x (2c) and along z (2c+1)
  for (int pass = 0; pass < 2; pass++) {
    for (int k = 0; k < nb; k++) {
      Box *b = B + k; if (b->t > 1 || fminf(b->hx, b->hz) >= .25f || getenv("THIN0")) continue; float ex = fabsf(b->hx * b->c) + fabsf(b->hz * b->s), ez = fabsf(b->hx * b->s) + fabsf(b->hz * b->c);
      int i0 = (int)floorf((b->x - ex + 250) / CELL - .5f), i1 = (int)floorf((b->x + ex + 250) / CELL - .5f), j0 = (int)floorf((b->z - ez + 250) / CELL - .5f), j1 = (int)floorf((b->z + ez + 250) / CELL - .5f); if (i0 < 0) i0 = 0; if (j0 < 0) j0 = 0; if (i1 >= N - 1) i1 = N - 2; if (j1 >= N - 1) j1 = N - 2;
      for (int j = j0; j <= j1; j++) for (int i = i0; i <= i1; i++) for (int d = 0; d < 2; d++) {
        float dx = (i + .5f) * CELL - 250 - b->x, dz = (j + .5f) * CELL - 250 - b->z, p[2] = {dx * b->c - dz * b->s, dx * b->s + dz * b->c}, r[2] = {d ? -b->s * CELL : b->c * CELL, d ? b->c * CELL : b->s * CELL}, h[2] = {b->hx, b->hz}, t0 = 0, t1 = 1;
        for (int a = 0; a < 2; a++) { if (fabsf(r[a]) < 1e-6f) { if (fabsf(p[a]) > h[a]) t0 = 2; continue; } float x0 = (-h[a] - p[a]) / r[a], x1 = (h[a] - p[a]) / r[a]; if (x0 > x1) { float x = x0; x0 = x1; x1 = x; } if (x0 > t0) t0 = x0; if (x1 < t1) t1 = x1; }
        if (t0 > t1) continue; float lo = b->y - b->hy, hi = b->y + b->hy, u = p[0] + r[0] * (t0 + t1) / 2; if (b->t == 1 && fabsf(u) < b->p0) { float q = u / b->p0; lo += b->p1 + b->p2 * sqrtf(fmaxf(0, 1 - q * q)); if (lo >= hi - .02f) continue; }
        long e = 2 * ((long)j * N + i) + d; if (!pass) et[e + 1]++; else E[ef[e]++] = (Iv){lo, hi, 0};
      }
    }
    if (!pass) { for (long e = 0; e < 2 * N * N; e++) et[e + 1] += et[e]; E = malloc(sizeof(Iv) * (et[2 * N * N] + 1)); ef = malloc(sizeof(long) * 2 * N * N); memcpy(ef, et, sizeof(long) * 2 * N * N); }
  }
  first[N * N] = nn;
  {                                                                      // water runs on into what lies open beside it and lower than its surface, up to 6 m: the foot of a stair that ends in a river is under water too
    long *line = malloc(sizeof(long) * (nn + 1)), h = 0, t = 0, end; for (long k = 0; k < nn; k++) if (Wet[k] > -1e8f) line[t++] = k;
    for (int far = 0; far < 12; far++) for (end = t; h < end; h++) { long k = line[h], c = col[k]; int i = c % N, j = c / N; for (int d = 0; d < 4; d++) { int a = i + (d == 0) - (d == 1), b = j + (d == 2) - (d == 3); if (a < 0 || b < 0 || a >= N || b >= N) continue; long e = (long)b * N + a; for (long w = first[e]; w < first[e + 1]; w++) if (Wet[w] < -1e8f && Y[w] < Wet[k] - DEEP && Air[w] >= Wet[k]) { Wet[w] = Wet[k]; line[t++] = w; } } }
    long o = 0; for (long c = 0; c < N * N; c++) { long from = first[c], to = first[c + 1]; first[c] = o; for (long k = from; k < to; k++) if (Wet[k] < -1e8f) { Y[o] = Y[k]; Nar[o] = Nar[k]; col[o++] = col[k]; } }
    drowned = nn - o; nn = o; first[N * N] = nn;
  }
  int *comp = malloc(4 * (nn + 1)), *par = malloc(4 * (nn + 1)), *q = malloc(4 * (nn + 1)); for (long k = 0; k < nn; k++) comp[k] = par[k] = -1;
  long bans = 0, bcap = 1 << 20; int *ban = malloc(8 * bcap);
  int nc = 0; for (long s = 0; s < nn; s++) if (comp[s] < 0) {
    long h = 0, t = 0; q[t++] = (int)s; comp[s] = nc;
    while (h < t) { int k = q[h++]; long c = col[k]; int i = c % N, j = c / N; for (int d = 0; d < 4; d++) { int a = i + (d == 0) - (d == 1), b = j + (d == 2) - (d == 3); if (a < 0 || b < 0 || a >= N || b >= N) continue; long e = (long)b * N + a; for (long w = first[e]; w < first[e + 1]; w++) if (fabsf(Y[w] - Y[k]) <= (Nar[w] || Nar[k] ? flight : step)) {
          long g = 2 * (d == 1 || d == 3 ? e : c) + (d > 1); float floor_ = fmaxf(Y[w], Y[k]); int stop = 0; for (long m = et[g]; m < et[g + 1] && !stop; m++) stop = E[m].a < floor_ + up - .001f && E[m].b > floor_ + flight;
          if (stop) { if (k < w) { if (bans == bcap) ban = realloc(ban, 8 * (bcap *= 2)); ban[2 * bans] = k; ban[2 * bans++ + 1] = (int)w; } continue; }
          if (comp[w] >= 0) continue; comp[w] = nc; par[w] = k; q[t++] = (int)w; } } }
    nc++;
  }
  for (int k = 0; k < nb; k++) if (B[k].t == 8) printf("water %d %ld %.2f %ld\n", k, wn[k], wn[k] ? wsum[k] / wn[k] : 0, wdeep[k]);
  printf("%ld places lie under water, no ground\n%ld places stand on a crack of up to 0.2 m between two floors\n", drowned, cracks);
  f = fopen(v[2], "wb"); int h[2] = {(int)nn, nc}; fwrite(h, 4, 2, f); fwrite(col, 4, nn, f); fwrite(Y, 4, nn, f); fwrite(comp, 4, nn, f); fwrite(Nar, 1, nn, f); h[0] = (int)bans; fwrite(h, 4, 1, f); fwrite(ban, 8, bans, f); fclose(f); printf("%ld steps are stopped by something thin between two places\n", bans); printf("%ld places to stand, %d separate pieces of ground\n", nn, nc); return 0;
}
