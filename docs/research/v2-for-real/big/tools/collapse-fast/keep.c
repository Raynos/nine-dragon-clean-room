// An exact solver for the stiffness of a whole city that keeps its work. When a few joints change it redoes only the parts of the sum that depend on them.
// It holds no rule about what stands or falls: it answers K u = f for core.py, as fast.c does, and nothing else.
// Cholesky, front by front (multifrontal), six unknowns a body. Apple's library gives the order of elimination and does the small dense sums.
#define PLACES 32      // questions of one round that are remembered: core.py adds the lean up in as many as 20 passes. Room is taken only when a place is used
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdatomic.h>
#include <pthread.h>
#include <mach/mach_time.h>
#include <dispatch/dispatch.h>
#include <Accelerate/Accelerate.h>
#ifdef dispatch_apply
#undef dispatch_apply
#endif

static int TH = 5;
void keep_threads(int t) { TH = t < 1 ? 1 : t > 12 ? 12 : t; }
static void team(int t, void (^f)(int)) { if (t <= 1) { f(0); return; } dispatch_apply((size_t)t, dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^(size_t i) { if (__builtin_available(macOS 15.0, *)) BLASSetThreading(BLAS_THREADING_SINGLE_THREADED); f((int)i); }); }
static void each(long n, long chunk, void (^f)(long, long)) { long nc = (n+chunk-1)/chunk; if (nc <= 1) { if (n > 0) f(0, n); return; } _Atomic long next = 0, *p = &next; team(nc < TH ? (int)nc : TH, ^(int t) { (void)t; for (long i; (i = atomic_fetch_add(p, 1)) < nc;) f(i*chunk, (i+1)*chunk < n ? (i+1)*chunk : n); }); }
static double now(void) { return clock_gettime_nsec_np(CLOCK_UPTIME_RAW)*1e-9; }
static void cross3(const double *a, const double *b, double *o) { o[0]=a[1]*b[2]-a[2]*b[1]; o[1]=a[2]*b[0]-a[0]*b[2]; o[2]=a[0]*b[1]-a[1]*b[0]; }

typedef struct {
  int nb; long nj; int *ja, *jb; double *f, *ra, *rb;     // the whole city, by its own numbers. ja is -1 for the earth
  double *k, *dg;                                          // what is in the sum now
  long *b0, *bj;                                           // joints of each body
  int n, *pos, *inv;                                       // place of a body in the order of elimination, -1 if it is left out
  long *a0; int *arow, *apos; double *aval, *dval; long *slot; long *s0, *sj;      // blocks below the diagonal, and the joints that make each
  int ns, *first, *sn, *par, *tree, ntree; long *r0; int *rows, *rel; int *c0, *ch;   // fronts: columns, rows below, parent, place of its rows in the parent, children
  double **L, **U; unsigned char *dirty, *bdirty, *sdirty, *ddirty; int *job, njob, *top, ntop; double *cost; int *sub1;      // job: roots of the subtrees that one thread does alone; sub1: first front of a subtree
  long *w0; double *W; long wcap; double *X; long xcap; _Atomic int *wait; long *stamp, now_;
  unsigned char *may; long *fver, *tver; struct Memo { double *B, *X, *Y, *W; long *when, n, w; int m; long whole; } memo[PLACES];      // fver, tver: when a front, a tree was last worked out. memo: earlier answers, by the place in core.py that asks
  double lsize, usize; long done, skipped; double t[4]; long n_factor, n_solve;
} Keep;

// ---------------------------------------------------------------- the order of elimination and the fronts
static int cmpi(const void *a, const void *b) { int x = *(const int*)a, y = *(const int*)b; return x < y ? -1 : x > y; }
static int cmpl(const void *a, const void *b) { long x = *(const long*)a, y = *(const long*)b; return x < y ? -1 : x > y; }
static void drop_fronts(Keep *q) {
  if (q->L) for (int s = 0; s < q->ns; s++) { free(q->L[s]); free(q->U[s]); }
  void *v[] = {q->pos, q->inv, q->a0, q->arow, q->apos, q->aval, q->dval, q->slot, q->s0, q->sj, q->first, q->sn, q->par, q->tree, q->r0, q->rows, q->rel, q->c0, q->ch, q->L, q->U, q->dirty, q->bdirty, q->sdirty, q->ddirty, q->job, q->top, q->cost, q->sub1, q->w0, (void*)q->wait, q->fver, q->tver};
  for (size_t i = 0; i < sizeof v/sizeof *v; i++) free(v[i]);
  q->pos = q->inv = q->arow = q->apos = q->first = q->sn = q->par = q->tree = q->rows = q->rel = q->c0 = q->ch = q->job = q->top = q->sub1 = 0; q->a0 = q->slot = q->s0 = q->sj = q->r0 = q->w0 = 0; q->aval = q->dval = q->cost = 0; q->L = q->U = 0; q->dirty = q->bdirty = q->sdirty = q->ddirty = 0; q->wait = 0; q->fver = q->tver = 0; q->ns = 0;
}
static void drop_memo(Keep *q) { for (int i = 0; i < PLACES; i++) { free(q->memo[i].B); free(q->memo[i].X); free(q->memo[i].Y); free(q->memo[i].W); free(q->memo[i].when); memset(&q->memo[i], 0, sizeof q->memo[i]); } }
int keep_order(void *p, const unsigned char *in, const unsigned char *may) {            // in: bodies that take part; may: joints that hold now or may yet. Everything is worked out afresh after this
  Keep *q = p; double t0 = now(); drop_fronts(q); drop_memo(q); memcpy(q->may, may, q->nj); int nb = q->nb, n = 0; q->pos = malloc(4*(nb+1)); int *of = malloc(4*(nb+1)), *id = malloc(4*(nb+1));
  for (int b = 0; b < nb; b++) { if (in[b]) { of[n] = b; id[b] = n++; } else id[b] = -1; }
  q->n = n; if (!n) { for (int b = 0; b < nb; b++) q->pos[b] = -1; q->inv = of; free(id); return 0; }
  // pairs of bodies that some joint ties
  long *key = malloc(8*(q->nj+1)), nk = 0; for (long j = 0; j < q->nj; j++) if (may[j] && q->ja[j] >= 0 && in[q->ja[j]] && in[q->jb[j]]) { long a = id[q->ja[j]], b = id[q->jb[j]]; if (a != b) key[nk++] = a < b ? a*n+b : b*n+a; }
  qsort(key, nk, 8, cmpl); long m = 0; for (long i = 0; i < nk; i++) if (!i || key[i] != key[i-1]) key[m++] = key[i];
  int *perm = malloc(4*n);
  { long *col = calloc(n+1, 8); int *row = malloc(4*(m+n+1)); double *val = malloc(8*(m+n+1)); long i = 0, z = 0; for (int c = 0; c < n; c++) { row[z++] = c; while (i < m && key[i]/n == c) row[z++] = (int)(key[i++]%n); col[c+1] = z; } (void)val;
    SparseAttributes_t at = {0}; at.kind = SparseSymmetric; at.triangle = SparseLowerTriangle; SparseMatrixStructure st = { .rowCount = n, .columnCount = n, .columnStarts = col, .rowIndices = row, .attributes = at, .blockSize = 1 };
    SparseSymbolicFactorOptions o = { .control = SparseDefaultControl, .orderMethod = n < 40 ? SparseOrderAMD : SparseOrderMetis, .order = perm, .ignoreRowsAndColumns = NULL, .malloc = malloc, .free = free, .reportError = NULL };
    SparseOpaqueSymbolicFactorization sy = SparseFactor(SparseFactorizationCholesky, st, o); int bad = sy.status != SparseStatusOK; if (!bad) SparseCleanup(sy); free(col); free(row); free(val); if (bad) { free(key); free(perm); free(of); free(id); return -1; } }
  // neighbours of each body
  long *n0 = calloc(n+2, 8); for (long i = 0; i < m; i++) { n0[key[i]/n+1]++; n0[key[i]%n+1]++; } for (int i = 0; i < n; i++) n0[i+1] += n0[i]; int *nn = malloc(4*(2*m+1)); { long *w = malloc(8*(n+1)); memcpy(w, n0, 8*(n+1)); for (long i = 0; i < m; i++) { int a = (int)(key[i]/n), b = (int)(key[i]%n); nn[w[a]++] = b; nn[w[b]++] = a; } free(w); } free(key);
  // Apple's array may hold the order either way round: take the one that fills in less
  int *at = malloc(4*n), *par = malloc(4*n), *anc = malloc(4*n), *bestat = malloc(4*n); double bestf = 1e300; int *cnt = calloc(n+1, 4), *mark = malloc(4*n);
  for (int way = 0; way < 2; way++) {
    int ok = 1; for (int i = 0; i < n; i++) at[i] = -1;
    if (way) for (int i = 0; i < n; i++) { if (perm[i] < 0 || perm[i] >= n || at[perm[i]] >= 0) ok = 0; else at[perm[i]] = i; } else memcpy(at, perm, 4*n);
    if (!ok) continue;
    int *who = malloc(4*n); for (int i = 0; i < n; i++) who[at[i]] = i;
    for (int j = 0; j < n; j++) { par[j] = anc[j] = -1; int v = who[j]; for (long e = n0[v]; e < n0[v+1]; e++) { int i = at[nn[e]]; while (i >= 0 && i < j) { int x = anc[i]; anc[i] = j; if (x < 0) { par[i] = j; break; } if (x == j) break; i = x; } } }
    double f = 0; for (int j = 0; j < n; j++) { cnt[j] = 0; mark[j] = -1; } for (int j = 0; j < n; j++) { mark[j] = j; int v = who[j]; for (long e = n0[v]; e < n0[v+1]; e++) { int i = at[nn[e]]; if (i >= j) continue; while (i >= 0 && mark[i] != j) { cnt[i]++; mark[i] = j; i = par[i]; } } }
    for (int j = 0; j < n; j++) f += (double)cnt[j]*cnt[j]; if (f < bestf) { bestf = f; memcpy(bestat, at, 4*n); } free(who);
  }
  free(perm); if (bestf > 1e299) return -2;
  // children before parents, each subtree in one run of numbers
  { int *who = malloc(4*n); memcpy(at, bestat, 4*n); for (int i = 0; i < n; i++) who[at[i]] = i;
    for (int j = 0; j < n; j++) { par[j] = anc[j] = -1; int v = who[j]; for (long e = n0[v]; e < n0[v+1]; e++) { int i = at[nn[e]]; while (i >= 0 && i < j) { int x = anc[i]; anc[i] = j; if (x < 0) { par[i] = j; break; } if (x == j) break; i = x; } } }
    int *head = malloc(4*(n+1)), *next = malloc(4*n), *st = malloc(4*n), *po = malloc(4*n), sp = 0, z = 0; for (int i = 0; i <= n; i++) head[i] = -1; for (int j = n-1; j >= 0; j--) { int a = par[j] < 0 ? n : par[j]; next[j] = head[a]; head[a] = j; }
    for (int r = head[n]; r >= 0; r = next[r]) { st[sp++] = r; while (sp) { int v = st[sp-1], c = head[v]; if (c >= 0) { head[v] = next[c]; st[sp++] = c; } else { po[v] = z++; sp--; } } }
    int *np = malloc(4*n); for (int j = 0; j < n; j++) np[po[j]] = par[j] < 0 ? -1 : po[par[j]]; memcpy(par, np, 4*n); for (int i = 0; i < n; i++) at[i] = po[at[i]]; free(np); free(head); free(next); free(st); free(po); free(who); }
  q->inv = malloc(4*(n+1)); for (int b = 0; b < nb; b++) q->pos[b] = in[b] ? at[id[b]] : -1; for (int i = 0; i < n; i++) q->inv[at[i]] = of[i];
  int *who = malloc(4*n); for (int i = 0; i < n; i++) who[at[i]] = i;
  // rows of every column
  int **S = calloc(n, sizeof(int*)); int *hd = malloc(4*n), *nx = malloc(4*n), *buf = malloc(4*(n+1)); for (int i = 0; i < n; i++) hd[i] = mark[i] = -1; for (int j = n-1; j >= 0; j--) if (par[j] >= 0) { nx[j] = hd[par[j]]; hd[par[j]] = j; }
  for (int j = 0; j < n; j++) { int z = 0, v = who[j]; mark[j] = j; for (long e = n0[v]; e < n0[v+1]; e++) { int i = at[nn[e]]; if (i > j && mark[i] != j) { mark[i] = j; buf[z++] = i; } } for (int c = hd[j]; c >= 0; c = nx[c]) for (int x = 0; x < cnt[c]; x++) { int i = S[c][x]; if (i > j && mark[i] != j) { mark[i] = j; buf[z++] = i; } } qsort(buf, z, 4, cmpi); S[j] = malloc(4*(z+1)); memcpy(S[j], buf, 4*z); cnt[j] = z; }
  // columns alike go together, and small ones are let in with a few noughts
  int *fst = malloc(4*(n+1)), k = 0; double *zer = malloc(8*(n+1)); int *lst = malloc(4*(n+1));
  for (int j = 0; j < n;) { int l = j; while (l+1 < n && par[l] == l+1 && cnt[l] == cnt[l+1]+1) l++; int fj = j; double z = 0;
    while (k > 0) { int c = lst[k-1]; if (par[c] < fj || par[c] > l) break; int cq = c-fst[k-1]+1, cp = l-fj+1; double zz = z+zer[k-1]+(double)cq*(cp+cnt[l]-cnt[c]); int w = cq+cp; double all = w*(w+1)*.5+(double)w*cnt[l]; if (!(w <= 4 || zz/all < (w <= 16 ? .25 : w <= 48 ? .12 : .05))) break; z = zz; fj = fst[k-1]; k--; }
    fst[k] = fj; lst[k] = l; zer[k++] = z; j = l+1; }
  int ns = q->ns = k; q->first = malloc(4*(ns+1)); memcpy(q->first, fst, 4*ns); q->first[ns] = n; q->sn = malloc(4*(n+1)); for (int s = 0; s < ns; s++) for (int j = q->first[s]; j < q->first[s+1]; j++) q->sn[j] = s;
  q->r0 = calloc(ns+1, 8); for (int s = 0; s < ns; s++) q->r0[s+1] = q->r0[s]+cnt[lst[s]]; q->rows = malloc(4*(q->r0[ns]+1)); q->rel = malloc(4*(q->r0[ns]+1)); q->par = malloc(4*(ns+1)); for (int s = 0; s < ns; s++) { memcpy(q->rows+q->r0[s], S[lst[s]], 4*cnt[lst[s]]); q->par[s] = par[lst[s]] < 0 ? -1 : q->sn[par[lst[s]]]; }
  for (int j = 0; j < n; j++) free(S[j]); free(S); free(hd); free(nx); free(buf); free(zer); free(lst); free(fst);
  q->c0 = calloc(ns+2, 4); for (int s = 0; s < ns; s++) if (q->par[s] >= 0) q->c0[q->par[s]+1]++; for (int s = 0; s < ns; s++) q->c0[s+1] += q->c0[s]; q->ch = malloc(4*(ns+1)); { int *w = malloc(4*(ns+1)); memcpy(w, q->c0, 4*(ns+1)); for (int s = 0; s < ns; s++) if (q->par[s] >= 0) q->ch[w[q->par[s]]++] = s; free(w); }
  for (int s = 0; s < ns; s++) { int a = q->par[s]; if (a < 0) continue; int nc = q->first[a+1]-q->first[a]; const int *R = q->rows+q->r0[a]; int nr = (int)(q->r0[a+1]-q->r0[a]), x = 0; for (long e = q->r0[s]; e < q->r0[s+1]; e++) { int i = q->rows[e]; if (i < q->first[a+1]) q->rel[e] = i-q->first[a]; else { while (x < nr && R[x] < i) x++; q->rel[e] = nc+x; } } }
  // the blocks of the sum, and which joints make them
  q->a0 = calloc(n+1, 8); for (int j = 0; j < n; j++) { int v = who[j]; long z = 0; for (long e = n0[v]; e < n0[v+1]; e++) if (at[nn[e]] > j) z++; q->a0[j+1] = q->a0[j]+z; } long nz = q->a0[n]; q->arow = malloc(4*(nz+1)); q->apos = malloc(4*(nz+1)); q->aval = calloc(36*nz+1, 8); q->dval = calloc(36*(long)n+1, 8);
  for (int j = 0; j < n; j++) { int v = who[j]; long z = q->a0[j]; for (long e = n0[v]; e < n0[v+1]; e++) if (at[nn[e]] > j) q->arow[z++] = at[nn[e]]; qsort(q->arow+q->a0[j], z-q->a0[j], 4, cmpi); int s = q->sn[j], nc = q->first[s+1]-q->first[s]; const int *R = q->rows+q->r0[s]; long x = 0; for (z = q->a0[j]; z < q->a0[j+1]; z++) { int i = q->arow[z]; if (i < q->first[s+1]) q->apos[z] = i-q->first[s]; else { while (R[x] < i) x++; q->apos[z] = nc+(int)x; } } }
  q->slot = malloc(8*(q->nj+1)); q->s0 = calloc(nz+2, 8); for (long j = 0; j < q->nj; j++) { q->slot[j] = -1; if (!may[j] || q->ja[j] < 0 || q->ja[j] == q->jb[j]) continue; int a = q->pos[q->ja[j]], b = q->pos[q->jb[j]]; if (a < 0 || b < 0) continue; int c = a < b ? a : b, r = a < b ? b : a; int *f = bsearch(&r, q->arow+q->a0[c], q->a0[c+1]-q->a0[c], 4, cmpi); q->slot[j] = f-q->arow; q->s0[q->slot[j]+1]++; }
  for (long i = 0; i < nz; i++) q->s0[i+1] += q->s0[i]; q->sj = malloc(8*(q->s0[nz]+1)); { long *w = malloc(8*(nz+1)); memcpy(w, q->s0, 8*(nz+1)); for (long j = 0; j < q->nj; j++) if (q->slot[j] >= 0) q->sj[w[q->slot[j]]++] = j; free(w); }
  // how the work is shared out
  q->cost = calloc(ns+1, 8); q->sub1 = malloc(4*(ns+1)); q->tree = malloc(4*(ns+1)); q->w0 = calloc(ns+1, 8); q->lsize = q->usize = 0; double all = 0;
  for (int s = 0; s < ns; s++) { q->sub1[s] = s; double c = 6.*(q->first[s+1]-q->first[s]), r = 6.*(q->r0[s+1]-q->r0[s]), w = c*c*c/3+c*c*r+c*r*r+2000; q->cost[s] += w; all += w; q->lsize += c*(c+r); q->usize += r*r; q->w0[s+1] = q->w0[s]+(long)r; }
  for (int s = 0; s < ns; s++) { int a = q->par[s]; if (a >= 0) { q->cost[a] += q->cost[s]; if (q->sub1[s] < q->sub1[a]) q->sub1[a] = q->sub1[s]; } } q->ntree = 0; for (int s = ns-1; s >= 0; s--) q->tree[s] = q->par[s] < 0 ? q->ntree++ : q->tree[q->par[s]];
  double lim = all/(TH*10.); q->job = malloc(4*(ns+1)); q->top = malloc(4*(ns+1)); q->njob = q->ntop = 0; for (int s = 0; s < ns; s++) { if (q->cost[s] > lim) q->top[q->ntop++] = s; else if (q->par[s] < 0 || q->cost[q->par[s]] > lim) q->job[q->njob++] = s; }
  { double *c = q->cost; for (int i = 1; i < q->njob; i++) { int v = q->job[i], j = i; if (q->njob > 4000) break; while (j > 0 && c[q->job[j-1]] < c[v]) { q->job[j] = q->job[j-1]; j--; } q->job[j] = v; } }
  q->L = calloc(ns+1, sizeof(double*)); q->U = calloc(ns+1, sizeof(double*)); q->dirty = malloc(ns+1); memset(q->dirty, 1, ns+1); q->bdirty = malloc(n+1); memset(q->bdirty, 1, n+1); q->sdirty = malloc(nz+1); memset(q->sdirty, 1, nz+1); q->ddirty = 0; q->wait = calloc(ns+1, sizeof(_Atomic int)); q->fver = calloc(ns+1, 8); q->tver = calloc(q->ntree+1, 8);
  free(who); free(at); free(bestat); free(par); free(anc); free(cnt); free(mark); free(n0); free(nn); free(of); free(id); q->t[0] += now()-t0; return 0; }

void *keep_new(int nb, long nj, const int *ja, const int *jb, const double *f, const double *ra, const double *rb) {
  Keep *q = calloc(1, sizeof *q); q->nb = nb; q->nj = nj; q->ja = malloc(4*nj+4); q->jb = malloc(4*nj+4); memcpy(q->ja, ja, 4*nj); memcpy(q->jb, jb, 4*nj); q->f = malloc(72*nj+8); memcpy(q->f, f, 72*nj); q->ra = malloc(24*nj+8); memcpy(q->ra, ra, 24*nj); q->rb = malloc(24*nj+8); memcpy(q->rb, rb, 24*nj);
  q->k = calloc(6*nj+1, 8); q->dg = malloc(48*(long)nb+8); for (long i = 0; i < 6*(long)nb; i++) q->dg[i] = 1; q->stamp = calloc(nj+1, 8); q->may = malloc(nj+1);
  q->b0 = calloc(nb+2, 8); for (long j = 0; j < nj; j++) { q->b0[jb[j]+1]++; if (ja[j] >= 0) q->b0[ja[j]+1]++; } for (int b = 0; b < nb; b++) q->b0[b+1] += q->b0[b]; q->bj = malloc(8*(q->b0[nb]+1)); long *w = malloc(8*(nb+1)); memcpy(w, q->b0, 8*(nb+1)); for (long j = 0; j < nj; j++) { q->bj[w[jb[j]]++] = j; if (ja[j] >= 0) q->bj[w[ja[j]]++] = j; } free(w); return q; }
void keep_free(void *p) { Keep *q = p; if (!q) return; drop_fronts(q); drop_memo(q); void *v[] = {q->may, q->ja, q->jb, q->f, q->ra, q->rb, q->k, q->dg, q->b0, q->bj, q->stamp, q->W, q->X}; for (size_t i = 0; i < sizeof v/sizeof *v; i++) free(v[i]); free(q); }
void keep_facts(void *p, double *o) { Keep *q = p; o[0] = q->n; o[1] = q->ns; o[2] = q->lsize*8; o[3] = q->usize*8; o[4] = q->t[0]; o[5] = q->t[1]; o[6] = q->t[2]; o[7] = q->t[3]; o[8] = (double)q->done; o[9] = q->n_factor; o[10] = q->n_solve; o[11] = q->ntop; o[12] = q->njob; o[13] = q->ntree; o[14] = 0; o[15] = (double)q->skipped; for (int s = 0; s < q->ns; s++) if (q->par[s] < 0) o[14] += q->cost[s]; }

// ---------------------------------------------------------------- the sum itself
static void bmat(const double *f, const double *r, double B[3][6]) { for (int m = 0; m < 3; m++) { const double *e = f+3*m; double x[3]; cross3(r, e, x); for (int k = 0; k < 3; k++) { B[m][k] = e[k]; B[m][3+k] = x[k]; } } }
static void own_block(Keep *q, int i) {                                         // what one body feels when it alone moves
  int b = q->inv[i]; double *d = q->dval+36*(long)i; memset(d, 0, 288); for (int m = 0; m < 6; m++) d[7*m] = q->dg[6*(long)b+m];
  for (long e = q->b0[b]; e < q->b0[b+1]; e++) { long j = q->bj[e]; const double *k = q->k+6*j, *f = q->f+9*j; if (k[0]+k[1]+k[2] <= 0) continue; double B[3][6]; bmat(f, (q->jb[j] == b ? q->rb : q->ra)+3*j, B);
    for (int m = 0; m < 3; m++) for (int y = 0; y < 6; y++) { double v = k[m]*B[m][y]; for (int x = 0; x < 6; x++) d[6*y+x] += v*B[m][x]; } for (int m = 0; m < 3; m++) for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++) d[6*(3+y)+3+x] += k[3+m]*f[3*m+x]*f[3*m+y]; } }
static void pair_block(Keep *q, long s) {                                       // rows: the later of the two
  double *d = q->aval+36*s; memset(d, 0, 288); for (long e = q->s0[s]; e < q->s0[s+1]; e++) { long j = q->sj[e]; const double *k = q->k+6*j, *f = q->f+9*j; if (k[0]+k[1]+k[2] <= 0) continue; double A[3][6], B[3][6]; bmat(f, q->ra+3*j, A); bmat(f, q->rb+3*j, B); int low = q->pos[q->jb[j]] > q->pos[q->ja[j]]; double (*R)[6] = low ? B : A, (*C)[6] = low ? A : B;
    for (int m = 0; m < 3; m++) for (int y = 0; y < 6; y++) { double v = k[m]*C[m][y]; for (int x = 0; x < 6; x++) d[6*y+x] -= v*R[m][x]; } for (int m = 0; m < 3; m++) for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++) d[6*(3+y)+3+x] -= k[3+m]*f[3*m+x]*f[3*m+y]; } }
static int front(Keep *q, int s) {
  int nc = q->first[s+1]-q->first[s], nr = (int)(q->r0[s+1]-q->r0[s]), c6 = 6*nc, r6 = 6*nr, m = c6+r6; if (!q->L[s]) { q->L[s] = malloc(8*(long)m*c6); q->U[s] = r6 ? malloc(8*(long)r6*r6) : 0; } double *L = q->L[s], *U = q->U[s]; memset(L, 0, 8*(long)m*c6); if (r6) memset(U, 0, 8*(long)r6*r6);
  for (int c = 0; c < nc; c++) { int j = q->first[s]+c; const double *d = q->dval+36*(long)j; for (int y = 0; y < 6; y++) for (int x = 0; x < 6; x++) L[(long)m*(6*c+y)+6*c+x] = d[6*y+x]; for (long z = q->a0[j]; z < q->a0[j+1]; z++) { const double *a = q->aval+36*z; long o = 6*(long)q->apos[z]; for (int y = 0; y < 6; y++) for (int x = 0; x < 6; x++) L[(long)m*(6*c+y)+o+x] += a[6*y+x]; } }
  for (int e = q->c0[s]; e < q->c0[s+1]; e++) { int c = q->ch[e], n = (int)(q->r0[c+1]-q->r0[c]); long n6 = 6*n; const int *R = q->rel+q->r0[c]; const double *V = q->U[c];
    for (int b = 0; b < n; b++) for (int y = 0; y < 6; y++) { const double *v = V+n6*(6*b+y); double *o = R[b] < nc ? L+(long)m*(6*R[b]+y) : U+(long)r6*(6*(R[b]-nc)+y)-c6; for (int a = b; a < n;) { int l = a+1; while (l < n && R[l] == R[l-1]+1) l++; double *to = o+6*R[a]; const double *fr = v+6*a; int z = 6*(l-a); for (int x = (a == b ? y : 0); x < z; x++) to[x] += fr[x]; a = l; } } }
  __LAPACK_int N = c6, M = m, bad = 0; dpotrf_("L", &N, L, &M, &bad); if (bad) return (int)bad;
  if (r6) { cblas_dtrsm(CblasColMajor, CblasRight, CblasLower, CblasTrans, CblasNonUnit, r6, c6, 1, L, m, L+c6, m); cblas_dsyrk(CblasColMajor, CblasLower, CblasNoTrans, r6, c6, -1, L+c6, m, 1, U, r6); } return 0; }

// joints jn[0..nv) get the stiffness k, bodies idx[0..ni) the diagonal d. Joints of those bodies that are not named are off. whole: the rest of the city is off as well, else it stays as it was
static int FORGET = 0;
void keep_forget(int on) { FORGET = on; }      // everything is worked out afresh each time: what is kept must give the same answer to the last bit (test_keep.py bits)
int keep_factor(void *p, int ni, const int *idx, long nv, const long *jn, const double *k, const double *d, int whole) {
  Keep *q = p; double t0 = now(); if (!q->n) return 0; if (FORGET) { memset(q->bdirty, 1, q->n); memset(q->sdirty, 1, q->a0[q->n]); memset(q->dirty, 1, q->ns); drop_memo(q); } long st = ++q->now_; static const double none[6] = {0}, one[6] = {1, 1, 1, 1, 1, 1};
  __block int lost = 0; void (^set)(long, const double*) = ^(long j, const double *v) { if (v[0]+v[1]+v[2] <= 0) v = none; int b = q->pos[q->jb[j]], a = q->ja[j] < 0 ? -1 : q->pos[q->ja[j]]; if (v != none && q->slot[j] < 0 && (b < 0 || (q->ja[j] >= 0 && a != b))) lost = 1; if (!memcmp(q->k+6*j, v, 48)) return; memcpy(q->k+6*j, v, 48); if (b >= 0) q->bdirty[b] = 1; if (a >= 0) q->bdirty[a] = 1; if (q->slot[j] >= 0) q->sdirty[q->slot[j]] = 1; };      // no place in this order: asked first, as its stiffness may be what it was
  for (long i = 0; i < nv; i++) { long j = jn[i]; q->stamp[j] = st; set(j, k+6*i); }
  if (whole) { for (long j = 0; j < q->nj; j++) if (q->stamp[j] != st) set(j, none); } else for (int i = 0; i < ni; i++) for (long e = q->b0[idx[i]]; e < q->b0[idx[i]+1]; e++) if (q->stamp[q->bj[e]] != st) { q->stamp[q->bj[e]] = st; set(q->bj[e], none); }
  if (whole) { unsigned char *in = calloc(q->nb+1, 1); for (int i = 0; i < ni; i++) in[idx[i]] = 1; for (int b = 0; b < q->nb; b++) if (!in[b] && q->pos[b] >= 0 && memcmp(q->dg+6*(long)b, one, 48)) { memcpy(q->dg+6*(long)b, one, 48); q->bdirty[q->pos[b]] = 1; } free(in); }
  for (int i = 0; i < ni; i++) { long b = idx[i]; if (q->pos[b] < 0) continue; if (memcmp(q->dg+6*b, d+6*(long)i, 48)) { memcpy(q->dg+6*b, d+6*(long)i, 48); q->bdirty[q->pos[b]] = 1; } }
  if (lost) return -4;                                                             // a joint holds that was given up: a new order is needed
  each(q->n, 512, ^(long a, long z) { for (long i = a; i < z; i++) { int hot = q->bdirty[i]; if (hot) { own_block(q, (int)i); q->bdirty[i] = 0; } for (long s = q->a0[i]; s < q->a0[i+1]; s++) if (q->sdirty[s]) { pair_block(q, s); q->sdirty[s] = 0; hot = 1; } if (hot) __atomic_store_n(&q->dirty[q->sn[i]], 1, __ATOMIC_RELAXED); } });
  long todo = 0; for (int s = 0; s < q->ns; s++) if (q->dirty[s]) { todo++; q->fver[s] = q->tver[q->tree[s]] = q->now_; if (q->par[s] >= 0) q->dirty[q->par[s]] = 1; }
  q->done += todo; q->n_factor++; q->t[1] += now()-t0; t0 = now(); if (!todo) return 0;
  // subtrees side by side, then what is above them, each as soon as its last child is done
  _Atomic int bad = 0, *pb = &bad; for (int i = 0; i < q->ntop; i++) { int s = q->top[i], w = 0; for (int e = q->c0[s]; e < q->c0[s+1]; e++) w += q->dirty[q->ch[e]]; atomic_store(&q->wait[s], w); }
  int *go = malloc(4*(q->njob+q->ntop+1)), ng = 0; for (int i = 0; i < q->njob; i++) if (q->dirty[q->job[i]]) go[ng++] = q->job[i]; int nsub = ng; for (int i = 0; i < q->ntop; i++) if (q->dirty[q->top[i]] && !q->wait[q->top[i]]) go[ng++] = q->top[i]; _Atomic int next = 0, *pn = &next;
  team(ng < TH ? ng : TH, ^(int t) { (void)t; for (int i; (i = atomic_fetch_add(pn, 1)) < ng;) { int s = go[i]; if (i < nsub) { for (int z = q->sub1[s]; z <= s; z++) if (q->dirty[z] && !atomic_load(pb)) { int r = front(q, z); if (r) atomic_store(pb, r); } } else if (!atomic_load(pb)) { int r = front(q, s); if (r) atomic_store(pb, r); }
      for (int a = q->par[s]; a >= 0; a = q->par[a]) { if (atomic_fetch_sub(&q->wait[a], 1) != 1) break; if (!atomic_load(pb)) { int r = front(q, a); if (r) atomic_store(pb, r); } } } });
  free(go); int r = atomic_load(pb); if (!r) memset(q->dirty, 0, q->ns); q->t[2] += now()-t0; return r; }

// x: nrhs times ni bodies times 6, loads in, movement out. Bodies that are not named carry nothing
static void down1(Keep *q, int s, double *X, long N, double *W, int m) {        // loads go up the tree
  int nc = q->first[s+1]-q->first[s], nr = (int)(q->r0[s+1]-q->r0[s]), c6 = 6*nc, r6 = 6*nr, M = c6+r6; double *x = X+6*(long)q->first[s], *w = W+q->w0[s]*m; if (r6) memset(w, 0, 8*(long)r6*m);
  for (int e = q->c0[s]; e < q->c0[s+1]; e++) { int c = q->ch[e], n = (int)(q->r0[c+1]-q->r0[c]); const int *R = q->rel+q->r0[c]; const double *v = W+q->w0[c]*m; for (int h = 0; h < m; h++) for (int a = 0; a < n; a++) { double *o = R[a] < nc ? x+N*h+6*R[a] : w+(long)r6*h+6*(R[a]-nc); const double *z = v+6*(long)n*h+6*a; for (int i = 0; i < 6; i++) o[i] += z[i]; } }
  cblas_dtrsm(CblasColMajor, CblasLeft, CblasLower, CblasNoTrans, CblasNonUnit, c6, m, 1, q->L[s], M, x, (int)N); if (r6) cblas_dgemm(CblasColMajor, CblasNoTrans, CblasNoTrans, r6, m, c6, -1, q->L[s]+c6, M, x, (int)N, 1, w, r6); }
static void up1(Keep *q, int s, double *X, long N, double *W, int m) {          // and movements come down it
  int nc = q->first[s+1]-q->first[s], nr = (int)(q->r0[s+1]-q->r0[s]), c6 = 6*nc, r6 = 6*nr, M = c6+r6; double *x = X+6*(long)q->first[s], *w = W+q->w0[s]*m; const int *R = q->rows+q->r0[s];
  if (r6) { for (int h = 0; h < m; h++) for (int a = 0; a < nr; a++) memcpy(w+(long)r6*h+6*a, X+N*h+6*(long)R[a], 48); cblas_dgemm(CblasColMajor, CblasTrans, CblasNoTrans, c6, m, r6, -1, q->L[s]+c6, M, w, r6, 1, x, (int)N); }
  cblas_dtrsm(CblasColMajor, CblasLeft, CblasLower, CblasTrans, CblasNonUnit, c6, m, 1, q->L[s], M, x, (int)N); }
// place: which question of core.py this is, 0 to PLACES-1, or -1 to remember nothing. A tree of bodies whose sum and loads are what they were gives the answer it gave.
int keep_solve(void *p, int ni, const int *idx, double *x, int m, int place) {
  Keep *q = p; double t0 = now(); if (!q->n || !ni) return 0; long N = 6*(long)q->n, S = 6*(long)ni; for (int i = 0; i < ni; i++) if (q->pos[idx[i]] < 0) for (int h = 0; h < m; h++) for (int e = 0; e < 6; e++) if (x[S*h+6*i+e] != 0) return -3;      // a fallen block may be named, but it carries nothing and stays where it is
  struct Memo *o = place >= 0 && place < PLACES && !FORGET ? &q->memo[place] : 0; double *X, *W, *Y = 0; int fresh = 0;
  if (o) { if (o->m != m || o->n != N) { free(o->B); free(o->X); free(o->Y); free(o->W); free(o->when); o->m = m; o->n = N; o->B = malloc(8*N*m); o->X = malloc(8*N*m); o->when = malloc(8*(q->ntree+1)); for (int t = 0; t < q->ntree; t++) o->when[t] = -1; o->Y = place ? 0 : malloc(8*N*m); o->W = place ? 0 : malloc(8*q->w0[q->ns]*m+8); fresh = 1; } X = o->X; Y = o->Y; } (void)fresh;
  if (!o) { if (q->xcap < N*m) { free(q->X); q->xcap = N*m; q->X = malloc(8*q->xcap); } X = q->X; memset(X, 0, 8*N*m); }
  if (o && o->W) W = o->W; else { if (q->wcap < q->w0[q->ns]*m) { free(q->W); q->wcap = q->w0[q->ns]*m; q->W = malloc(8*q->wcap+8); } W = q->W; }
  unsigned char *hot = calloc(q->ntree+1, 1), *redo = 0; double *in = 0; if (o) { in = malloc(8*N*m); memset(in, 0, 8*N*m); } else in = X; double *to = in;      // hot: 1 there are loads, 2 it must be worked out
  each(ni, 2048, ^(long a, long z) { for (long i = a; i < z; i++) { if (q->pos[idx[i]] < 0) continue; long at = 6*(long)q->pos[idx[i]]; int any = 0; for (int h = 0; h < m; h++) { double *v = x+S*h+6*i; memcpy(to+N*h+at, v, 48); for (int e = 0; e < 6; e++) any |= v[e] != 0; } if (any) __atomic_store_n(&hot[q->tree[q->sn[q->pos[idx[i]]]]], 1, __ATOMIC_RELAXED); } });
  if (o) { redo = calloc(q->ns+1, 1); unsigned char *rd = redo; each(q->ns, 256, ^(long a, long z) { for (long s = a; s < z; s++) { int t = q->tree[s]; long f = 6*(long)q->first[s], l = 48*(long)(q->first[s+1]-q->first[s]); int c = o->when[t] < 0 || o->when[t] < q->fver[s]; for (int h = 0; h < m && !c; h++) c = memcmp(in+N*h+f, o->B+N*h+f, l) != 0; if (c) { rd[s] = 1; __atomic_fetch_or(&hot[t], 2, __ATOMIC_RELAXED); } } });
    double *old = o->B; o->B = in; free(old); for (int s = 0; s < q->ns; s++) if (redo[s] && q->par[s] >= 0) redo[q->par[s]] = 1;
    for (int t = 0; t < q->ntree; t++) if (hot[t]&2) o->when[t] = q->now_; else q->skipped++;
    each(q->ns, 256, ^(long a, long z) { for (long s = a; s < z; s++) if (hot[q->tree[s]]&2) { long f = 6*(long)q->first[s], l = 48*(long)(q->first[s+1]-q->first[s]); for (int h = 0; h < m; h++) if (!Y || rd[s]) memcpy(X+N*h+f, o->B+N*h+f, l); else memcpy(X+N*h+f, Y+N*h+f, l); } }); }
  else for (int t = 0; t < q->ntree; t++) hot[t] = hot[t] ? 2 : 0;
  void (^dn)(int) = ^(int s) { if (Y && !redo[s]) return; down1(q, s, X, N, W, m); if (Y) for (int h = 0; h < m; h++) memcpy(Y+N*h+6*(long)q->first[s], X+N*h+6*(long)q->first[s], 48*(long)(q->first[s+1]-q->first[s])); };
  double *V = W; if (o && o->W) { if (q->wcap < q->w0[q->ns]*m) { free(q->W); q->wcap = q->w0[q->ns]*m; q->W = malloc(8*q->wcap+8); } V = q->W; }      // what was handed up stays as it is: the way down writes elsewhere
  int *go = malloc(4*(q->njob+1)), ng = 0; for (int i = 0; i < q->njob; i++) if (hot[q->tree[q->job[i]]]&2) go[ng++] = q->job[i]; _Atomic int n1 = 0, *p1 = &n1, n2 = 0, *p2 = &n2;
  team(ng < TH ? ng : TH, ^(int t) { (void)t; for (int i; (i = atomic_fetch_add(p1, 1)) < ng;) for (int s = q->sub1[go[i]]; s <= go[i]; s++) dn(s); });
  if (__builtin_available(macOS 15.0, *)) BLASSetThreading(BLAS_THREADING_SINGLE_THREADED);
  for (int i = 0; i < q->ntop; i++) if (hot[q->tree[q->top[i]]]&2) dn(q->top[i]); for (int i = q->ntop-1; i >= 0; i--) if (hot[q->tree[q->top[i]]]&2) up1(q, q->top[i], X, N, V, m);
  team(ng < TH ? ng : TH, ^(int t) { (void)t; for (int i; (i = atomic_fetch_add(p2, 1)) < ng;) for (int s = go[i]; s >= q->sub1[go[i]]; s--) up1(q, s, X, N, V, m); });
  each(ni, 2048, ^(long a, long z) { for (long i = a; i < z; i++) if (q->pos[idx[i]] >= 0) for (int h = 0; h < m; h++) memcpy(x+S*h+6*i, X+N*h+6*(long)q->pos[idx[i]], 48); }); free(go); free(hot); free(redo); q->n_solve++; q->t[3] += now()-t0; return 0; }
