// Fast parts of the collapse tester: which boxes touch, the sparse solve, the force checks and the pictures.
// Built by core.py with: clang -O3 -shared -framework Accelerate. Metres, kilonewtons, y up.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <float.h>
#include <pthread.h>
#include <dispatch/dispatch.h>
#include <Accelerate/Accelerate.h>
#define PAR(n, i) dispatch_apply((size_t)(n), dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^(size_t i)
typedef double D3[3];
static inline double dot3(const double *a, const double *b) { return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]; }
static inline void cross3(const double *a, const double *b, double *o) { o[0]=a[1]*b[2]-a[2]*b[1]; o[1]=a[2]*b[0]-a[0]*b[2]; o[2]=a[0]*b[1]-a[1]*b[0]; }

// ---------------------------------------------------------------- box tree
typedef struct { float lo[3], hi[3]; int first, count, right; } Node;
typedef struct { int n, nn; int *ord; Node *nd; float *lo, *hi; } Tree;
static void swapi(int *a, int *b) { int t = *a; *a = *b; *b = t; }
static int build(Tree *t, int first, int count) {
  int me = t->nn++; Node *q = t->nd + me; float clo[3], chi[3];
  for (int k = 0; k < 3; k++) { q->lo[k] = clo[k] = FLT_MAX; q->hi[k] = chi[k] = -FLT_MAX; }
  for (int i = first; i < first + count; i++) { int b = t->ord[i]; for (int k = 0; k < 3; k++) {
    float l = t->lo[3*b+k], h = t->hi[3*b+k], c = l + h; if (l < q->lo[k]) q->lo[k] = l; if (h > q->hi[k]) q->hi[k] = h; if (c < clo[k]) clo[k] = c; if (c > chi[k]) chi[k] = c; } }
  q->first = first; q->count = count; q->right = -1;
  if (count <= 4) return me;
  int ax = 0; for (int k = 1; k < 3; k++) if (chi[k] - clo[k] > chi[ax] - clo[ax]) ax = k;
  if (chi[ax] - clo[ax] < 1e-6f) { if (count <= 16) return me; }
  int l = first, r = first + count - 1, m = first + count / 2; const float *L = t->lo, *H = t->hi;
  #define KEY(i) (L[3*t->ord[i]+ax] + H[3*t->ord[i]+ax])
  while (l < r) { float p = KEY((l + r) / 2); int i = l, j = r; while (i <= j) { while (KEY(i) < p) i++; while (KEY(j) > p) j--; if (i <= j) { swapi(t->ord+i, t->ord+j); i++; j--; } } if (m <= j) r = j; else if (m >= i) l = i; else break; }
  build(t, first, m - first); int rr = build(t, m, first + count - m); t->nd[me].right = rr; t->nd[me].count = 0; return me;
}
void *tree_new(int n, const float *lo, const float *hi) {
  Tree *t = calloc(1, sizeof *t); t->n = n; t->ord = malloc(sizeof(int) * (n + 1)); t->nd = malloc(sizeof(Node) * (2 * n + 2)); t->lo = malloc(12 * (n + 1)); t->hi = malloc(12 * (n + 1));
  memcpy(t->lo, lo, 12 * n); memcpy(t->hi, hi, 12 * n); for (int i = 0; i < n; i++) t->ord[i] = i; if (n) build(t, 0, n); return t; }
void tree_free(void *p) { Tree *t = p; if (!t) return; free(t->ord); free(t->nd); free(t->lo); free(t->hi); free(t); }

// ---------------------------------------------------------------- which boxes touch
typedef struct { int a, b; double p[3], f[9], w1, w2, area, sink; } Contact;   // f: normal a to b, then two directions in the patch
typedef struct { Contact *c; long n, cap; } List;
static void push(List *l, const Contact *c) { if (l->n == l->cap) { l->cap = l->cap ? l->cap * 2 : 256; l->c = realloc(l->c, l->cap * sizeof(Contact)); } l->c[l->n++] = *c; }
#define MAXV 64
typedef struct { int n; D3 v[MAXV]; } Poly;
static void clip(Poly *p, const double *n, double d) {                       // keep n.x <= d
  Poly o; o.n = 0; for (int i = 0; i < p->n; i++) { double *a = p->v[i], *b = p->v[(i+1)%p->n]; double da = dot3(n,a)-d, db = dot3(n,b)-d;
    if (da <= 0 && o.n < MAXV) memcpy(o.v[o.n++], a, 24);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) { double t = da/(da-db); if (o.n < MAXV) { for (int k = 0; k < 3; k++) o.v[o.n][k] = a[k]+t*(b[k]-a[k]); o.n++; } } }
  *p = o; }
static int touch_rot(const double *pa, const double *ha, const double *Ra, const double *pb, const double *hb, const double *Rb, double gap, Contact *c) {
  double g = gap * .5; Poly faces[12]; int nf = 0; const double *P[2] = {pa, pb}, *H[2] = {ha, hb}, *R[2] = {Ra, Rb};
  for (int s = 0; s < 2; s++) { const double *p = P[s], *h = H[s], *r = R[s], *q = P[1-s], *hq = H[1-s], *rq = R[1-s]; double gs = g - (s ? 1e-4 : 0), gq = g - (s ? 0 : 1e-4);      // one box a hair smaller, so flush sides are not counted twice
    for (int k = 0; k < 3; k++) for (int sg = -1; sg <= 1; sg += 2) { int u = (k+1)%3, v = (k+2)%3; Poly f; f.n = 4; const int su[4] = {-1,1,1,-1}, sv[4] = {-1,-1,1,1};
      for (int i = 0; i < 4; i++) for (int x = 0; x < 3; x++) f.v[i][x] = p[x] + r[3*x+k]*sg*(h[k]+gs) + r[3*x+u]*su[i]*(h[u]+gs) + r[3*x+v]*sv[i]*(h[v]+gs);
      for (int m = 0; m < 3 && f.n; m++) { double n[3] = {rq[m], rq[3+m], rq[6+m]}; double o = dot3(n, q); clip(&f, n, o + hq[m] + gq); for (int x = 0; x < 3; x++) n[x] = -n[x]; if (f.n) clip(&f, n, -o + hq[m] + gq); }
      if (f.n >= 3) faces[nf++] = f; } }
  if (nf < 3) return 0;
  double r0[3] = {0,0,0}; int cnt = 0; for (int i = 0; i < nf; i++) for (int j = 0; j < faces[i].n; j++) { for (int k = 0; k < 3; k++) r0[k] += faces[i].v[j][k]; cnt++; } for (int k = 0; k < 3; k++) r0[k] /= cnt;
  double vol = 0, cen[3] = {0,0,0}; for (int i = 0; i < nf; i++) for (int j = 1; j + 1 < faces[i].n; j++) { double a[3], b[3], e[3], x[3]; for (int k = 0; k < 3; k++) { a[k] = faces[i].v[0][k]-r0[k]; b[k] = faces[i].v[j][k]-r0[k]; e[k] = faces[i].v[j+1][k]-r0[k]; } cross3(b, e, x); double v = fabs(dot3(a, x))/6; vol += v; for (int k = 0; k < 3; k++) cen[k] += v*(r0[k]+(a[k]+b[k]+e[k])/4); }
  if (vol < 1e-6) return 0; for (int k = 0; k < 3; k++) cen[k] /= vol;
  double best = 1e9, ex[2][3]; int bs = 0, bk = 0;
  for (int s = 0; s < 2; s++) for (int k = 0; k < 3; k++) { double n[3] = {R[s][k], R[s][3+k], R[s][6+k]}, lo = 1e18, hi = -1e18; for (int i = 0; i < nf; i++) for (int j = 0; j < faces[i].n; j++) { double d = dot3(n, faces[i].v[j]); if (d < lo) lo = d; if (d > hi) hi = d; } ex[s][k] = hi - lo; if (ex[s][k] < best - 1e-6) { best = ex[s][k]; bs = s; bk = k; } }
  int u = (bk+1)%3, v = (bk+2)%3; double e1 = ex[bs][u], e2 = ex[bs][v], w1 = e1-2*g, w2 = e2-2*g, area = w1 > 0 && w2 > 0 ? vol/best*w1*w2/(e1*e2) : 0; if (w1 < .06 || w2 < .06 || area < .004) return 0;
  double s = sqrt(fmin(1, area/(w1*w2))); const double *r = R[bs]; double n[3] = {r[bk], r[3+bk], r[6+bk]}, d[3] = {pb[0]-pa[0], pb[1]-pa[1], pb[2]-pa[2]}; double sg = dot3(n, d) < 0 ? -1 : 1;
  for (int k = 0; k < 3; k++) { c->p[k] = cen[k]; c->f[k] = sg*n[k]; c->f[3+k] = r[3*k+u]; c->f[6+k] = r[3*k+v]; }
  c->w1 = w1*s; c->w2 = w2*s; c->area = area; c->sink = best - 2*g; return 1; }
static int touch_box(const double *pa, const double *ha, const double *pb, const double *hb, double gap, Contact *c) {
  double ov[3], lo[3]; for (int k = 0; k < 3; k++) { double l = fmax(pa[k]-ha[k], pb[k]-hb[k]), h = fmin(pa[k]+ha[k], pb[k]+hb[k]); ov[k] = h-l; lo[k] = (l+h)*.5; if (ov[k] < -gap) return 0; }
  int m = ov[0] < ov[1] ? (ov[0] < ov[2] ? 0 : 2) : (ov[1] < ov[2] ? 1 : 2); int u = (m+1)%3, v = (m+2)%3; if (ov[u] < .02 || ov[v] < .02) return 0;
  memset(c->f, 0, 72); c->f[m] = pb[m] >= pa[m] ? 1 : -1; c->f[3+u] = 1; c->f[6+v] = 1; memcpy(c->p, lo, 24); c->w1 = ov[u]; c->w2 = ov[v]; c->area = ov[u]*ov[v]; c->sink = ov[m]; return 1; }
long contacts(int n, const double *pos, const double *half, const double *rot, const unsigned char *flat, const int *piece, double gap, Contact **out) {
  float *lo = malloc(12*(n+1)), *hi = malloc(12*(n+1));
  for (int i = 0; i < n; i++) for (int k = 0; k < 3; k++) { double e = 0; for (int m = 0; m < 3; m++) e += fabs(rot[9*i+3*k+m])*half[3*i+m]; lo[3*i+k] = pos[3*i+k]-e-gap*.51-.001; hi[3*i+k] = pos[3*i+k]+e+gap*.51+.001; }
  Tree *t = tree_new(n, lo, hi); int nc = (n + 511)/512; List *ls = calloc(nc + 1, sizeof(List));
  PAR(nc, ch) { List *l = ls + ch; int st[128];
    for (int i = ch*512; i < n && i < (int)(ch+1)*512; i++) { int sp = 0; st[sp++] = 0; const float *a = lo+3*i, *b = hi+3*i;
      while (sp) { int q = st[--sp]; const Node *d = t->nd + q; if (d->lo[0] > b[0] || d->hi[0] < a[0] || d->lo[1] > b[1] || d->hi[1] < a[1] || d->lo[2] > b[2] || d->hi[2] < a[2]) continue;
        if (d->right >= 0) { st[sp++] = d->right; st[sp++] = q + 1; continue; }
        for (int e = d->first; e < d->first + d->count; e++) { int j = t->ord[e]; if (j <= i || piece[i] == piece[j]) continue; const float *u = lo+3*j, *v = hi+3*j; if (u[0] > b[0] || v[0] < a[0] || u[1] > b[1] || v[1] < a[1] || u[2] > b[2] || v[2] < a[2]) continue;
          Contact c; c.a = i; c.b = j; int ok = flat[i] && flat[j] ? touch_box(pos+3*i, half+3*i, pos+3*j, half+3*j, gap, &c) : touch_rot(pos+3*i, half+3*i, rot+9*i, pos+3*j, half+3*j, rot+9*j, gap, &c); if (ok) push(l, &c); } } } });
  long tot = 0; for (int i = 0; i < nc; i++) tot += ls[i].n; Contact *o = malloc((tot+1)*sizeof(Contact)); long k = 0; for (int i = 0; i < nc; i++) { memcpy(o+k, ls[i].c, ls[i].n*sizeof(Contact)); k += ls[i].n; free(ls[i].c); }
  free(ls); tree_free(t); free(lo); free(hi); *out = o; return tot; }
void release(void *p) { free(p); }

// straight down from each point: the first live box whose top is below it (-1: nothing). Boxes are taken by their upright bounds.
void drop(void *tp, int nq, const double *q, const unsigned char *alive, int *hit, double *top) { Tree *t = tp;
  PAR(nq, i) { const double *p = q+3*i; int st[128], sp = 0, best = -1; double by = -1e9; if (t->n) st[sp++] = 0;
    while (sp) { int m = st[--sp]; const Node *d = t->nd+m; if (d->lo[0] > p[0] || d->hi[0] < p[0] || d->lo[2] > p[2] || d->hi[2] < p[2] || d->lo[1] > p[1] || d->hi[1] <= by) continue;
      if (d->right >= 0) { st[sp++] = d->right; st[sp++] = m+1; continue; }
      for (int e = d->first; e < d->first+d->count; e++) { int j = t->ord[e]; if (!alive[j]) continue; const float *l = t->lo+3*j, *h = t->hi+3*j; if (l[0] <= p[0] && h[0] >= p[0] && l[2] <= p[2] && h[2] >= p[2] && l[1] < p[1] && h[1] > by && h[1] <= p[1]+.6) { by = h[1]; best = j; } } }
    hit[i] = best; top[i] = by; }); }

// ---------------------------------------------------------------- sparse stiffness: six unknowns a body, solved exactly
typedef struct { int nb; long nj, nz; const int *ja, *jb; long *col; int *row; long *slot; double *val; SparseOpaqueSymbolicFactorization sym; SparseOpaqueFactorization_Double fac; int hassym, hasfac; } Solver;
static int cmpl(const void *a, const void *b) { long x = *(const long*)a, y = *(const long*)b; return x < y ? -1 : x > y; }
void *solver_new(int nb, long nj, const int *ja, const int *jb) {             // ja may be -1 (the earth), jb never
  Solver *s = calloc(1, sizeof *s); s->nb = nb; s->nj = nj; int *a = malloc(4*(nj+1)), *b = malloc(4*(nj+1)); memcpy(a, ja, 4*nj); memcpy(b, jb, 4*nj); s->ja = a; s->jb = b;
  long *key = malloc(8*(nj+nb+1)), nk = 0; for (int i = 0; i < nb; i++) key[nk++] = (long)i*nb+i; for (long j = 0; j < nj; j++) if (a[j] >= 0) { int c = a[j] < b[j] ? a[j] : b[j], r = a[j] < b[j] ? b[j] : a[j]; key[nk++] = (long)c*nb+r; }
  qsort(key, nk, 8, cmpl); long m = 0; for (long i = 0; i < nk; i++) if (!i || key[i] != key[i-1]) key[m++] = key[i];
  s->nz = m; s->col = calloc(nb+1, 8); s->row = malloc(4*(m+1)); for (long i = 0; i < m; i++) { s->row[i] = key[i]%nb; s->col[key[i]/nb+1]++; } for (int i = 0; i < nb; i++) s->col[i+1] += s->col[i];
  s->slot = malloc(8*(nj+1)); PAR((nj+4095)/4096, ch) { for (long j = ch*4096; j < nj && j < (long)(ch+1)*4096; j++) { if (a[j] < 0) { s->slot[j] = -1; continue; } int c = a[j] < b[j] ? a[j] : b[j], r = a[j] < b[j] ? b[j] : a[j]; long k = (long)c*nb+r; long *f = bsearch(&k, key, m, 8, cmpl); s->slot[j] = f-key; } });
  free(key); s->val = malloc(m*36*8+8); return s; }
void solver_free(void *p) { Solver *s = p; if (!s) return; if (s->hasfac) SparseCleanup(s->fac); if (s->hassym) SparseCleanup(s->sym); free((void*)s->ja); free((void*)s->jb); free(s->col); free(s->row); free(s->slot); free(s->val); free(s); }
static void bmat(const double *f, const double *r, double B[3][6]) {           // movement along the three joint directions from a body's six unknowns
  for (int m = 0; m < 3; m++) { const double *e = f+3*m; double x[3]; cross3(r, e, x); for (int k = 0; k < 3; k++) { B[m][k] = e[k]; B[m][3+k] = x[k]; } } }
static pthread_mutex_t LK[1024];
int solver_factor(void *p, const double *k, const double *f, const double *ra, const double *rb, const double *diag) {   // k: nj x 6 (three pushes, three turns)
  Solver *s = p; static int init = 0; if (!init) { for (int i = 0; i < 1024; i++) pthread_mutex_init(LK+i, 0); init = 1; }
  PAR((s->nz+4095)/4096, ch) { long a = ch*4096, b = a+4096 < s->nz ? a+4096 : s->nz; memset(s->val+a*36, 0, (b-a)*36*8); });
  for (int i = 0; i < s->nb; i++) for (int d = 0; d < 6; d++) s->val[s->col[i]*36+d*7] = diag[6*i+d];
  PAR((s->nj+1023)/1024, ch) { for (long j = ch*1024; j < s->nj && j < (long)(ch+1)*1024; j++) { const double *kk = k+6*j; if (kk[0]+kk[1]+kk[2] <= 0) continue; const double *fr = f+9*j; int A = s->ja[j], B = s->jb[j]; double Ba[3][6], Bb[3][6]; bmat(fr, rb+3*j, Bb); if (A >= 0) bmat(fr, ra+3*j, Ba);
    double aa[36] = {0}, bb[36] = {0}, ab[36] = {0};                           // column-major blocks
    for (int m = 0; m < 3; m++) for (int x = 0; x < 6; x++) for (int y = 0; y < 6; y++) { bb[y*6+x] += kk[m]*Bb[m][x]*Bb[m][y]; if (A >= 0) { aa[y*6+x] += kk[m]*Ba[m][x]*Ba[m][y]; ab[y*6+x] -= kk[m]*Bb[m][x]*Ba[m][y]; } }
    for (int m = 0; m < 3; m++) for (int x = 0; x < 3; x++) for (int y = 0; y < 3; y++) { double q = kk[3+m]*fr[3*m+x]*fr[3*m+y]; bb[(3+y)*6+3+x] += q; if (A >= 0) { aa[(3+y)*6+3+x] += q; ab[(3+y)*6+3+x] -= q; } }
    double *d = s->val+s->col[B]*36; pthread_mutex_lock(LK+(B&1023)); for (int i = 0; i < 36; i++) d[i] += bb[i]; pthread_mutex_unlock(LK+(B&1023));
    if (A >= 0) { d = s->val+s->col[A]*36; pthread_mutex_lock(LK+(A&1023)); for (int i = 0; i < 36; i++) d[i] += aa[i]; pthread_mutex_unlock(LK+(A&1023));
      d = s->val+s->slot[j]*36; int h = (int)(s->slot[j]&1023); pthread_mutex_lock(LK+h); if (B > A) for (int i = 0; i < 36; i++) d[i] += ab[i]; else for (int x = 0; x < 6; x++) for (int y = 0; y < 6; y++) d[x*6+y] += ab[y*6+x]; pthread_mutex_unlock(LK+h); } } });
  SparseAttributes_t at = {0}; at.kind = SparseSymmetric; at.triangle = SparseLowerTriangle;
  SparseMatrixStructure st = { .rowCount = s->nb, .columnCount = s->nb, .columnStarts = s->col, .rowIndices = s->row, .attributes = at, .blockSize = 6 };
  SparseMatrix_Double M = { .structure = st, .data = s->val };
  if (!s->hassym) { SparseSymbolicFactorOptions o = { .control = SparseDefaultControl, .orderMethod = SparseOrderMetis, .order = NULL, .ignoreRowsAndColumns = NULL, .malloc = malloc, .free = free, .reportError = NULL }; s->sym = SparseFactor(SparseFactorizationCholesky, st, o); if (s->sym.status != SparseStatusOK) return -1000 + (int)s->sym.status; s->hassym = 1; }
  if (s->hasfac) SparseRefactor(M, &s->fac); else { s->fac = SparseFactor(s->sym, M); s->hasfac = 1; }
  return s->fac.status == SparseStatusOK ? 0 : (int)s->fac.status - 100; }
void solver_solve(void *p, double *x, int nrhs) { Solver *s = p; DenseMatrix_Double X = { .rowCount = s->nb*6, .columnCount = nrhs, .columnStride = s->nb*6, .data = x }; SparseSolve(s->fac, X); }
double solver_size(void *p) { Solver *s = p; return (double)s->sym.factorSize_Double; }

// forces in every joint, for each load case: push along the joint, two slides, twist, two bends (on the b side)
void joint_forces(long nj, const int *ja, const int *jb, const double *k, const double *f, const double *ra, const double *rb, const double *u, double *out) {
  PAR((nj+2047)/2048, ch) { for (long j = ch*2048; j < nj && j < (long)(ch+1)*2048; j++) { double x[3], d[3], t[3]; const double *b = u+6*jb[j]; cross3(b+3, rb+3*j, x); for (int q = 0; q < 3; q++) { d[q] = b[q]+x[q]; t[q] = b[3+q]; }
    if (ja[j] >= 0) { const double *a = u+6*ja[j]; cross3(a+3, ra+3*j, x); for (int q = 0; q < 3; q++) { d[q] -= a[q]+x[q]; t[q] -= a[3+q]; } }
    for (int m = 0; m < 3; m++) { out[6*j+m] = -k[6*j+m]*dot3(f+9*j+3*m, d); out[6*j+3+m] = -k[6*j+3+m]*dot3(f+9*j+3*m, t); } } }); }

// ---------------------------------------------------------------- limits
// Block of material that can take fc in crushing and ft in pulling, both spread evenly: the bend it can take while carrying N.
static inline double bend(double N, double A, double w, double fc, double ft) { double n = N+ft*A, c = (fc+ft)*A; if (n <= 0 || n >= c) return 0; return n*w*.5*(1-n/c); }
// Share of breaking when push N and bends M1 (over depth w1) and M2 (over depth w2) all grow together from nothing: 1 is on the edge.
static inline double both(double N, double M1, double w1, double M2, double w2, double A, double fc, double ft) {
  double c = (fc+ft)*A, x = ft/(fc+ft), n = N/c, m = hypot(M1/(w1*.5*c), M2/(w2*.5*c)); if (m < 1e-12) return 0;
  double b = m-n*(1-2*x), q = x*(1-x), l = fabs(n) < 1e-9 ? q/m : 2*q/(b+sqrt(b*b+4*n*n*q)); return l > 1e-6 ? 1/l : 1e6; }
void both_many(long n, const double *a, double *out) { for (long i = 0; i < n; i++) { const double *q = a+8*i; out[i] = both(q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7]); } }
// lim: fc, ft, v, mu, area, w1, w2. flag: 1 hinge (no bend check), 2 sits on something (cannot pull), 4 foot of a building.
// A foot that lifts is not broken: the whole building is looked at again with that foot off the ground. But the pressure under its edge counts. Sliding is a matter for the whole building too.
static double judge(const double *q, const double *l, int flag, int *why) {
  double N = q[0], A = l[4], u = 0; *why = 0; int foot = flag&4;
  if (N < 0 && foot) return 0;
  if (N >= 0) { u = N/(l[0]*A); *why = 1; } else if (l[1] > 0) { u = -N/(l[1]*A); *why = 2; } else { u = 9; *why = 2; }
  if (foot) { if (!(flag&1) && u > .02) { double a = fmax(l[6]-2*fabs(q[4])/N, 0)*fmax(l[5]-2*fabs(q[5])/N, 0)*fmin(1, A/(l[5]*l[6])), x = a > 1e-9 ? fmin(N/(l[0]*a), 9) : 9; if (x > u) { u = x; *why = 4; } } return u; }
  double V = hypot(q[1], q[2]) + (flag&1 ? 0 : fabs(q[3])/(flag&2 ? .25*hypot(l[5], l[6]) : .4*fmin(l[5], l[6]))); double vc = l[2]*A + l[3]*fmax(N, 0); { double x = V/(vc+1e-6); if (x > u) { u = x; *why = 3; } }
  if (!(flag&1)) { double x; if (l[1] > 0) x = both(N, q[4], l[6], q[5], l[5], A, l[0], l[1]); else { double c1 = bend(N, A, l[6], l[0], 0), c2 = bend(N, A, l[5], l[0], 0); x = c1 > 0 && c2 > 0 ? hypot(q[4]/c1, q[5]/c2) : 0; } if (x > u) { u = x; *why = 4; } }
  return u; }
// Q: nc cases x nj x 6. mix: nm x nc, how much of each case is in each mixture; mixture 0 is weight alone. Q0: weight case of the round before, daf: how hard a sudden loss hits, one a joint.
void check_joints(long nj, const unsigned char *on, int nc, int nm, const double *mix, const double *Q, const double *Q0, const double *daf, const double *lim, const unsigned char *flag, double *use, unsigned char *why, unsigned char *kase) {
  PAR((nj+2047)/2048, ch) { for (long j = ch*2048; j < nj && j < (long)(ch+1)*2048; j++) { use[j] = 0; why[j] = kase[j] = 0; if (!on[j]) continue; const double *g = Q+6*j; double b[6]; for (int m = 0; m < 6; m++) b[m] = Q0 ? Q0[6*j+m]+daf[j]*(g[m]-Q0[6*j+m]) : g[m]; if (Q0 && flag[j]&2 && b[0] <= .1*g[0] && g[0] > 0) for (int m = 0; m < 6; m++) b[m] = g[m];      // what only rests may lift for a moment when its load goes: it is judged as it settles
   
    for (int c = 0; c < nm; c++) { double q[6]; const double *x = mix+c*nc; for (int m = 0; m < 6; m++) q[m] = b[m]; for (int k = 1; k < nc; k++) if (x[k]) { const double *w = Q+6*nj*k+6*j; for (int m = 0; m < 6; m++) q[m] += x[k]*w[m]; }
      int y; double u = judge(q, lim+7*j, flag[j], &y); if (u > use[j]) { use[j] = u; why[j] = y; kase[j] = c; } } } }); }

// Cut every body at nine places along each asked-for direction and compare what must pass through the cut with what the section can take.
// lim, nb x 10: crush along each axis with slenderness counted (3), crush, pull, shear, the stress at which it would buckle along each axis (3), depth of a slab (0 if it is not one). ext: nc x nb x 6, loads put straight on the body.
void check_cuts(int nb, const unsigned char *on, const unsigned char *axes, const double *rot, const double *half, const double *lim, int nc, int nm, const double *mix, const double *ext, const int *adj0, const long *adj, const double *side,
                long nj, const double *Q, const double *Q0, const double *daf, const double *fr, const double *ra, const double *rb, const double *w12, double *use, unsigned char *why) {
  PAR((nb+255)/256, ch) { double (*g)[6] = malloc(sizeof(double)*6*4096); for (int i = ch*256; i < nb && i < (int)(ch+1)*256; i++) { use[i] = 0; why[i] = 0; if (!on[i] || !axes[i]) continue; const double *R = rot+9*i, *h = half+3*i, *l = lim+10*i; int na = adj0[i+1]-adj0[i]; if (na > 4096) { g = realloc(g, sizeof(double)*6*na); }
    for (int c = 0; c < nm; c++) { const double *mx = mix+c*nc; double e[6]; for (int m = 0; m < 6; m++) { e[m] = ext[6*(long)i+m]; for (int k = 1; k < nc; k++) if (mx[k]) e[m] += mx[k]*ext[6*(k*(long)nb+i)+m]; }
      for (int q = 0; q < na; q++) { long j = adj[adj0[i]+q]; for (int m = 0; m < 6; m++) { double z = Q0 ? Q0[6*j+m]+daf[i]*(Q[6*j+m]-Q0[6*j+m]) : Q[6*j+m]; for (int k = 1; k < nc; k++) if (mx[k]) z += mx[k]*Q[6*nj*k+6*j+m]; g[q][m] = z; } }
      for (int a = 0; a < 3; a++) { if (!(axes[i]>>a&1)) continue; int bx = (a+1)%3, cx = (a+2)%3; double ea[3] = {R[a],R[3+a],R[6+a]}, eb[3] = {R[bx],R[3+bx],R[6+bx]}, ec[3] = {R[cx],R[3+cx],R[6+cx]}; double L = 2*h[a], wb = 2*h[bx], wd = 2*h[cx], A = wb*wd;
        double Vs[9], Mmax = 0, us[9]; int ys[9];
        for (int kx = 0; kx < 9; kx++) { double cut = -h[a]+L*(kx+.5)/9, F[3] = {0}, M[3] = {0}, part = (cut+h[a])/L;                  // everything on the low side of the cut
          for (int m = 0; m < 3; m++) F[m] = part*e[m]; { double r[3], x[3]; for (int m = 0; m < 3; m++) r[m] = -ea[m]*L*part*.5; /* the low part's centre is this far below the cut */ cross3(r, F, x); for (int m = 0; m < 3; m++) M[m] += x[m]+part*e[3+m]; }
          for (int q = 0; q < na; q++) { long j = adj[adj0[i]+q]; double sg = side[adj0[i]+q]; const double *f = fr+9*j, *arm = sg > 0 ? rb+3*j : ra+3*j; double v[3] = {0}, t[3] = {0};
            for (int m = 0; m < 6; m++) for (int x = 0; x < 3; x++) (m < 3 ? v : t)[x] += sg*g[q][m]*f[3*(m%3)+x];
            double pa = dot3(arm, ea), hw = .5*(fabs(dot3(f+3, ea))*w12[2*j]+fabs(dot3(f+6, ea))*w12[2*j+1]); double fz, dz;                          // the patch may straddle the cut: take the share below it
            if (hw < 1e-3) { fz = pa < cut ? 1 : 0; dz = pa; } else { double y = (cut-pa)/hw; if (y <= -1) fz = 0, dz = pa; else if (y >= 1) fz = 1, dz = pa; else { fz = (y+1)*.5; dz = pa+hw*(y-1)*.5; } }
            if (fz <= 0) continue; double r[3], x[3]; for (int m = 0; m < 3; m++) r[m] = arm[m]-ea[m]*pa+ea[m]*(dz-cut); cross3(r, v, x); double tz = fz*fz*(3-2*fz); for (int m = 0; m < 3; m++) { F[m] += fz*v[m]; M[m] += fz*x[m]+tz*t[m]; }
            if (hw >= 1e-3 && fz < 1) { double an = dot3(f, ea), z[3]; if (fabs(an) < .7) { cross3(ea, f, z); double g_ = -6*fz*(1-fz)*dot3(t, z)/(2*hw); for (int m = 0; m < 3; m++) F[m] += g_*f[m]; } }      // a patch that is pressed harder on one side: the low share of it is not its mean
            }
          double N = dot3(F, ea), V = hypot(dot3(F, eb), dot3(F, ec)), Mb = dot3(M, eb), Mc = dot3(M, ec), u, x; int y;           // push from below is squeeze
          if (N >= 0) { u = N/(l[a]*A); y = l[a] < .5*l[3] ? 7 : 1; } else { u = -N/(l[4]*A+1e-6); y = 2; } Vs[kx] = V; if (hypot(Mb, Mc) > Mmax) Mmax = hypot(Mb, Mc);
          double grow = N > 0 ? 1/(1-fmin(N/(l[6+a]*A), .95)) : 1; x = both(N, Mb*grow, wd, Mc*grow, wb, A, l[3], l[4]); if (x > u) { u = x; y = 4; }           // a bent post that is squeezed bends further
          us[kx] = u; ys[kx] = y; }
        for (int kx = 0; kx < 9; kx++) { double u = us[kx], x = Vs[kx]/(l[5]*A); int y = ys[kx]; if (l[9] > 0) x /= fmin(fmax(2*l[9]*Vs[kx]/(Mmax+1e-9), 1), 2);      // a load close to a support goes straight down to it
          if (x > u) { u = x; y = 3; } if (u > use[i]) { use[i] = u; why[i] = y; } } } } } free(g); }); }

// ---------------------------------------------------------------- straight lines through boxes: what is in the way, for how long, and what it weighs
typedef struct { double a, b, r; } Span;
static int cmps(const void *x, const void *y) { double a = ((const Span*)x)->a, b = ((const Span*)y)->a; return a < b ? -1 : a > b; }
// From each origin along dir (unit) for tmax: run = how far the line stays inside boxes without a break wider than tol; mass = weight along that run;
// gap = longest stretch in the open, gapat = where it starts. ok: which boxes count. skip: one box to leave out, or -1.
void rays(void *tp, const double *pos, const double *half, const double *rot, const double *rho, const unsigned char *ok, long nq, const double *org, const double *dir, const double *tmax, double tol, const int *skip, double *run, double *mass, double *gap, double *gapat) { Tree *t = tp;
  PAR((nq+255)/256, ch) { Span *S = malloc(sizeof(Span)*2048); for (long i = ch*256; i < nq && i < (long)(ch+1)*256; i++) { const double *o = org+3*i, *d = dir+3*i; double T = tmax[i]; int st[128], sp = 0, n = 0; if (t->n) st[sp++] = 0;
    while (sp) { int m = st[--sp]; const Node *q = t->nd+m; double a = 0, b = T; int hit = 1; for (int k = 0; k < 3 && hit; k++) { double l = q->lo[k]-1e-3, h = q->hi[k]+1e-3; if (fabs(d[k]) < 1e-9) { if (o[k] < l || o[k] > h) hit = 0; } else { double x = (l-o[k])/d[k], y = (h-o[k])/d[k]; if (x > y) { double z = x; x = y; y = z; } if (x > a) a = x; if (y < b) b = y; if (a > b) hit = 0; } } if (!hit) continue;
      if (q->right >= 0) { st[sp++] = q->right; st[sp++] = m+1; continue; }
      for (int e = q->first; e < q->first+q->count; e++) { int j = t->ord[e]; if (!ok[j] || (skip && skip[i] == j)) continue; const double *R = rot+9*j, *h = half+3*j, *p = pos+3*j; double r[3] = {o[0]-p[0], o[1]-p[1], o[2]-p[2]}, t0 = -1e18, t1 = 1e18; int in = 1;
        for (int k = 0; k < 3 && in; k++) { double lo = R[k]*r[0]+R[3+k]*r[1]+R[6+k]*r[2], ld = R[k]*d[0]+R[3+k]*d[1]+R[6+k]*d[2]; if (fabs(ld) < 1e-9) { if (fabs(lo) > h[k]+1e-4) in = 0; } else { double x = (-h[k]-lo)/ld, y = (h[k]-lo)/ld; if (x > y) { double z = x; x = y; y = z; } if (x > t0) t0 = x; if (y < t1) t1 = y; if (t0 > t1) in = 0; } }
        if (in && t1 > 0 && t0 < T && n < 2048) { S[n].a = t0 > 0 ? t0 : 0; S[n].b = t1 < T ? t1 : T; S[n++].r = rho ? rho[j] : 0; } } }
    qsort(S, n, sizeof(Span), cmps); double cur = 0, w = 0, r = 0, g = 0, ga = 0; int broken = 0;
    for (int k = 0; k < n; k++) { if (S[k].a > cur+tol && !broken) { broken = 1; r = cur; } if (S[k].a-cur > g) { g = S[k].a-cur; ga = cur; } if (S[k].b > cur) { if (!broken) w += S[k].r*(S[k].b-fmax(S[k].a, cur)); cur = S[k].b; } }
    if (!broken) r = cur; if (T-cur > g) { g = T-cur; ga = cur; } if (run) run[i] = r; if (mass) mass[i] = w; if (gap) gap[i] = g; if (gapat) gapat[i] = ga; } free(S); }); }
// the box a point lies in (or within tol of), -1 for none
void who(void *tp, const double *pos, const double *half, const double *rot, const unsigned char *ok, long nq, const double *q, double tol, int *out) { Tree *t = tp;
  PAR((nq+255)/256, ch) { for (long i = ch*256; i < nq && i < (long)(ch+1)*256; i++) { const double *p = q+3*i; int st[128], sp = 0; out[i] = -1; double best = 1e18; if (t->n) st[sp++] = 0;
    while (sp) { int m = st[--sp]; const Node *d = t->nd+m; int hit = 1; for (int k = 0; k < 3; k++) if (p[k] < d->lo[k]-tol-1e-3 || p[k] > d->hi[k]+tol+1e-3) hit = 0; if (!hit) continue; if (d->right >= 0) { st[sp++] = d->right; st[sp++] = m+1; continue; }
      for (int e = d->first; e < d->first+d->count; e++) { int j = t->ord[e]; if (!ok[j]) continue; const double *R = rot+9*j, *h = half+3*j, *c = pos+3*j; double r[3] = {p[0]-c[0], p[1]-c[1], p[2]-c[2]}, x = -1e18; for (int k = 0; k < 3; k++) { double z = fabs(R[k]*r[0]+R[3+k]*r[1]+R[6+k]*r[2])-h[k]; if (z > x) x = z; } if (x <= tol && x < best) { best = x; out[i] = j; } } } } }); }

// ---------------------------------------------------------------- pictures: a small ray tracer over boxes
typedef struct { float o[3], d[3], id[3]; } Ray;
typedef struct { int n; const float *pos, *half, *rot, *col; const unsigned char *style; Tree *t; } Scene;
static inline int hitbox(const Scene *s, int b, const Ray *r, float tm, float *t, int *ax, float *u, float *v, float *side) {
  const float *R = s->rot+9*b, *h = s->half+3*b, *p = s->pos+3*b; float o[3] = {r->o[0]-p[0], r->o[1]-p[1], r->o[2]-p[2]}, t0 = -1e9f, t1 = 1e9f, lo[3], ld[3]; int a = 0;
  for (int k = 0; k < 3; k++) { lo[k] = R[k]*o[0]+R[3+k]*o[1]+R[6+k]*o[2]; ld[k] = R[k]*r->d[0]+R[3+k]*r->d[1]+R[6+k]*r->d[2]; if (fabsf(ld[k]) < 1e-8f) { if (fabsf(lo[k]) > h[k]) return 0; continue; } float i = 1/ld[k], x = (-h[k]-lo[k])*i, y = (h[k]-lo[k])*i; if (x > y) { float z = x; x = y; y = z; } if (x > t0) { t0 = x; a = k; } if (y < t1) t1 = y; }
  if (t0 > t1 || t0 < 1e-3f || t0 >= tm) return 0; *t = t0; if (ax) { *ax = a; int i = (a+1)%3, j = (a+2)%3; *u = lo[i]+ld[i]*t0; *v = lo[j]+ld[j]*t0; *side = ld[a] > 0 ? -1 : 1; } return 1; }
static int walk(const Scene *s, const Ray *r, float tm, int any, float *th, int *ax, float *u, float *v, float *side) {
  int st[128], sp = 0, best = -1; if (s->t->n) st[sp++] = 0;
  while (sp) { int q = st[--sp]; const Node *d = s->t->nd+q; float a = 0, b = tm; for (int k = 0; k < 3; k++) { float x = (d->lo[k]-r->o[k])*r->id[k], y = (d->hi[k]-r->o[k])*r->id[k]; if (x > y) { float z = x; x = y; y = z; } if (x > a) a = x; if (y < b) b = y; } if (a > b) continue;
    if (d->right >= 0) { int l = q+1, rr = d->right; const Node *n = s->t->nd+l, *m = s->t->nd+rr; float x = 0, y = 0; for (int k = 0; k < 3; k++) { x += (n->lo[k]+n->hi[k])*r->d[k]; y += (m->lo[k]+m->hi[k])*r->d[k]; } if (x < y) { st[sp++] = rr; st[sp++] = l; } else { st[sp++] = l; st[sp++] = rr; } continue; }
    for (int e = d->first; e < d->first+d->count; e++) { int bx = s->t->ord[e]; float t; if (any) { if (hitbox(s, bx, r, tm, &t, 0, 0, 0, 0)) return bx; } else if (hitbox(s, bx, r, tm, &t, ax, u, v, side)) { tm = t; best = bx; *th = t; } } }
  return best; }
static void setray(Ray *r, const float *o, const float *d) { for (int k = 0; k < 3; k++) { r->o[k] = o[k]; r->d[k] = d[k]; r->id[k] = fabsf(d[k]) < 1e-9f ? (d[k] < 0 ? -1e9f : 1e9f) : 1/d[k]; } }
static inline float h1(unsigned x) { x ^= x>>16; x *= 0x7feb352du; x ^= x>>15; x *= 0x846ca68bu; x ^= x>>16; return (x&0xffffff)/16777216.f; }
// cam: eye 3, right 3, up 3, forward 3, tan of half the height. style: 0 plain, 1 building (windows), 2 ground, 3 steps, 4 lattice. Out: RGB8.
void render(int W, int Hh, const float *cam, int n, const float *pos, const float *half, const float *rot, const float *col, const unsigned char *style, const float *home, float fog, int aa, unsigned char *out) {
  float *lo = malloc(12*(n+1)), *hi = malloc(12*(n+1)); for (int i = 0; i < n; i++) for (int k = 0; k < 3; k++) { float e = 0; for (int m = 0; m < 3; m++) e += fabsf(rot[9*i+3*k+m])*half[3*i+m]; lo[3*i+k] = pos[3*i+k]-e; hi[3*i+k] = pos[3*i+k]+e; }
  Scene S = {n, pos, half, rot, col, style, tree_new(n, lo, hi)}; const Scene *s = &S; float sun[3] = {-.45f, .78f, .43f}; { float l = sqrtf(sun[0]*sun[0]+sun[1]*sun[1]+sun[2]*sun[2]); for (int k = 0; k < 3; k++) sun[k] /= l; } const float *sn = sun; float sx = sn[0], sy = sn[1], sz = sn[2];
  PAR(Hh, y) { for (int x = 0; x < W; x++) { float acc[3] = {0};
    for (int q = 0; q < aa*aa; q++) { float px = ((x+(q%aa+.5f)/aa)/W*2-1)*cam[12]*W/Hh, py = (1-(y+(q/aa+.5f)/aa)/Hh*2)*cam[12], d[3]; float L = 0; for (int k = 0; k < 3; k++) { d[k] = cam[9+k]+cam[3+k]*px+cam[6+k]*py; L += d[k]*d[k]; } L = 1/sqrtf(L); for (int k = 0; k < 3; k++) d[k] *= L;
      Ray r; setray(&r, cam, d); float t = 1e9f, u, v, sd; int ax; int b = walk(s, &r, 4000, 0, &t, &ax, &u, &v, &sd); float up = fmaxf(d[1], 0), sky[3] = {.80f-.34f*up, .85f-.24f*up, .90f-.08f*up};
      if (b < 0) { for (int k = 0; k < 3; k++) acc[k] += sky[k]; continue; }
      const float *R = rot+9*b, *h = half+3*b; float nn[3] = {R[ax]*sd, R[3+ax]*sd, R[6+ax]*sd}, p[3], c[3] = {col[3*b], col[3*b+1], col[3*b+2]}; for (int k = 0; k < 3; k++) p[k] = cam[k]+d[k]*t+nn[k]*.01f;
      int st = style[b]; float glow = 0; int i1 = (ax+1)%3, i2 = (ax+2)%3; float du = h[i1]-fabsf(u), dv = h[i2]-fabsf(v), ed = fminf(du, dv); float px1 = t*cam[12]*2/Hh;
float q3[3]; { float e[3] = {p[0]-pos[3*b], p[1]-pos[3*b+1], p[2]-pos[3*b+2]}; for (int k = 0; k < 3; k++) q3[k] = R[k]*e[0]+R[3+k]*e[1]+R[6+k]*e[2]+home[3*b+k]; }     /* where this point was before it moved */
      if (st == 1 && ax != 1) { float hy = q3[1], hz = ax == 0 ? q3[2] : q3[0]; float fy = hy/3-floorf(hy/3), fz = hz/2-floorf(hz/2); if (px1 < 1.2f) { if (fy > .32f && fy < .82f && fz > .22f && fz < .78f) { float z = h1((unsigned)((int)floorf(hy/3)*7919+(int)floorf(hz/2)*104729+(ax*2+(sd > 0))*31)); if (z > .8f) { c[0] = .98f; c[1] = .80f; c[2] = .50f; glow = .5f; } else for (int k = 0; k < 3; k++) c[k] *= .36f; } else if (fy < .07f) for (int k = 0; k < 3; k++) c[k] *= .72f; } else for (int k = 0; k < 3; k++) c[k] *= .82f; }
      else if (st == 3 && fabsf(nn[1]) > .3f) { float a = (ax == 0 ? 0 : ax == 1 ? v : u); (void)a; float w = R[0]*(p[0]-pos[3*b])+R[3]*(p[1]-pos[3*b+1])+R[6]*(p[2]-pos[3*b+2]); float z = w/.6f-floorf(w/.6f); if (z < .3f) for (int k = 0; k < 3; k++) c[k] *= .62f; }
      else if (st == 4) { float a = u+v, e = u-v; a = a/2-floorf(a/2); e = e/2-floorf(e/2); if (!(a < .22f || e < .22f || ed < .22f)) for (int k = 0; k < 3; k++) c[k] = c[k]*.35f; }
      else if (st == 2) { float z = q3[1]/2.5f-floorf(q3[1]/2.5f); if (fabsf(nn[1]) < .5f && z < .12f) for (int k = 0; k < 3; k++) c[k] *= .86f; }
      if (st != 2 && st != 1 && ed < fmaxf(.05f, px1*.8f) && px1 < .35f) for (int k = 0; k < 3; k++) c[k] *= .6f;
      float nl = nn[0]*sx+nn[1]*sy+nn[2]*sz, lit = 0; if (nl > 0) { Ray z; float sd2[3] = {sx, sy, sz}; setray(&z, p, sd2); float a; lit = walk(s, &z, 1500, 1, &a, 0, 0, 0, 0) < 0 ? nl : 0; }
      float ao = 0; int na = 4; unsigned sd0 = (unsigned)(x*73856093u ^ (unsigned)y*19349663u ^ (unsigned)q*83492791u); for (int e = 0; e < na; e++) { float a = 6.2831853f*h1(sd0+e*2+1), z = h1(sd0+e*2+2), rr = sqrtf(z), T1[3], T2[3]; float ux = fabsf(nn[1]) < .9f ? 0 : 1, uy = 1-ux; T1[0] = uy*nn[2]; T1[1] = -ux*nn[2]; T1[2] = ux*nn[1]-uy*nn[0]; float l = 1/sqrtf(T1[0]*T1[0]+T1[1]*T1[1]+T1[2]*T1[2]+1e-12f); for (int k = 0; k < 3; k++) T1[k] *= l; T2[0] = nn[1]*T1[2]-nn[2]*T1[1]; T2[1] = nn[2]*T1[0]-nn[0]*T1[2]; T2[2] = nn[0]*T1[1]-nn[1]*T1[0]; float dd[3]; for (int k = 0; k < 3; k++) dd[k] = T1[k]*rr*cosf(a)+T2[k]*rr*sinf(a)+nn[k]*sqrtf(1-z); Ray g; setray(&g, p, dd); float w; ao += walk(s, &g, 28, 1, &w, 0, 0, 0, 0) < 0 ? 1.f/na : 0; }
      float am = .16f+.50f*ao*(.72f+.28f*nn[1]), fg = 1-expf(-t/fog); for (int k = 0; k < 3; k++) { float w = k == 0 ? 1.0f : k == 1 ? .95f : .86f, a = k == 0 ? .90f : k == 1 ? .97f : 1.08f; float z = c[k]*(am*a+lit*.86f*w); if (glow > 0) z = z*(1-glow)+c[k]*glow; acc[k] += z*(1-fg)+sky[k]*fg; } }
    for (int k = 0; k < 3; k++) { float z = acc[k]/(aa*aa); z = powf(fminf(fmaxf(z, 0), 1), .86f); out[3*(y*W+x)+k] = (unsigned char)(z*255+.5f); } } });
  tree_free(S.t); free(lo); free(hi); }
