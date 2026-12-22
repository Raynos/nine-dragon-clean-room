// Pictures of a run, for film.py: a small ray tracer over boxes. Built with clang -O3 -shared.
#include <dispatch/dispatch.h>
#include <float.h>
#include <math.h>
#include <stdlib.h>
#include <string.h>
#define PAR(n, i) dispatch_apply((size_t)(n), dispatch_get_global_queue(QOS_CLASS_UTILITY, 0), ^(size_t i)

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
