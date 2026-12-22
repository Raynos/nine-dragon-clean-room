// What runs through a whole cut of a drawn piece, added up over all its blocks. See lines.py. Forces as in ../collapse/fast.c, check_cuts.
#include <math.h>
#include <stdlib.h>
#include <string.h>
#include <dispatch/dispatch.h>
static double dot3(const double *a, const double *b) { return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }
static void cross3(const double *a, const double *b, double *o) { o[0] = a[1]*b[2]-a[2]*b[1]; o[1] = a[2]*b[0]-a[0]*b[2]; o[2] = a[0]*b[1]-a[1]*b[0]; }
// share of breaking of a section that must yield all over before it goes; w1, w2: its depth against M1 and M2
double line_both(double N, double M1, double w1, double M2, double w2, double A, double fc, double ft) {
  double c = (fc+ft)*A, x = ft/(fc+ft), n = N/c, m = hypot(M1/(w1*.5*c), M2/(w2*.5*c)), q = x*(1-x), b = m-n*(1-2*x), u = m < 1e-12 ? 0 : (b+sqrt(b*b+4*n*n*q))/(2*q); return fmax(u, N >= 0 ? N/(fc*A) : -N/(ft*A)); }
// One section with all that runs through it: the hardest of bending with push or pull (4, or 1 and 2 if it is that alone) and shear with twist (3).
double line_use(double N, double V, double T, double Mb, double Mc, double wb, double wd, const double *m, int *why) {
  double A = wb*wd, u = line_both(N, Mb, wd, Mc, wb, A, m[0], m[1]), cap = m[2]*A, v = V/cap+fabs(T)/(cap*sqrt((wb*wb+wd*wd)/12)); *why = 4; if (u <= fabs(N)/((N > 0 ? m[0] : m[1])*A)*1.0001) *why = N > 0 ? 1 : 2; if (v > u) { u = v; *why = 3; } return u; }
// first: first block of each piece; n: blocks along its three axes; mat: fc ft v mu a piece. out: figure, why, axis, x y z of the middle of the line, its length, mixture
void lines(int np, const int *first, const int *n, const double *mat, const double *pos, const double *rot, const double *half, int nc, int nm, const double *mix, long nb, const double *ext, const int *adj0, const long *adj, const double *side,
           long nj, const double *Q, const double *fr, const double *ra, const double *rb, const double *w12, double *out) {
  dispatch_apply(np, DISPATCH_APPLY_AUTO, ^(size_t p) { const int *d = n+3*p; int tot = d[0]*d[1]*d[2]; double *o = out+8*p; memset(o, 0, 64);
    double (*S)[6] = malloc(sizeof(double)*6*tot); const double *R = rot+9*(long)first[p], *h = half+3*(long)first[p]; int st[3] = {d[1]*d[2], d[2], 1};
    for (int a = 0; a < 3; a++) { int bx = (a+1)%3, cx = (a+2)%3; double L = 2*h[a]*d[a], Lb = 2*h[bx]*d[bx], Lc = 2*h[cx]*d[cx]; if (L < .75*fmin(Lb, Lc)) continue;
      double E[3][3]; for (int k = 0; k < 3; k++) for (int m = 0; m < 3; m++) E[k][m] = R[3*m+k]; const double *ea = E[a], *eb = E[bx], *ec = E[cx];
      int lb = Lb >= Lc, nl = lb ? d[bx] : d[cx], ns = lb ? d[cx] : d[bx], sl = st[lb ? bx : cx], ss = st[lb ? cx : bx]; double hl = h[lb ? bx : cx], len = fmin(fmax(Lb, Lc), 2*L); int win = (int)ceil(len/(2*hl)-1e-6), loc; if (win > nl) win = nl; if (win < 1) win = 1; loc = (int)ceil(4*fmin(Lb, Lc)/(2*hl)-1e-6); if (loc < 1) loc = 1;      // a load spreads one across for one along, no more
      for (int c = 0; c < nm; c++) { const double *mx = mix+c*nc; for (int row = 0; row < d[a]; row++) for (int kx = 0; kx < 11; kx++) { double cut = -h[a]+2*h[a]*(kx == 0 ? .001 : kx == 10 ? .999 : (kx-.5)/9), part = (cut+h[a])/(2*h[a]);
        for (int x = 0; x < nl; x++) for (int y = 0; y < ns; y++) { int i = first[p]+row*st[a]+x*sl+y*ss; double *F = S[x*ns+y], *M = F+3, e[6]; memset(F, 0, 48);
          for (int m = 0; m < 6; m++) { e[m] = ext[6*(long)i+m]; for (int k = 1; k < nc; k++) if (mx[k]) e[m] += mx[k]*ext[6*(k*nb+i)+m]; F[m] = part*e[m]; }
          { double r[3], z[3]; for (int m = 0; m < 3; m++) r[m] = -ea[m]*2*h[a]*part*.5; cross3(r, F, z); for (int m = 0; m < 3; m++) M[m] += z[m]; }
          for (int q = adj0[i]; q < adj0[i+1]; q++) { long j = adj[q]; double sg = side[q], G[6]; const double *f = fr+9*j, *arm = sg > 0 ? rb+3*j : ra+3*j; for (int m = 0; m < 6; m++) { G[m] = Q[6*j+m]; for (int k = 1; k < nc; k++) if (mx[k]) G[m] += mx[k]*Q[6*nj*k+6*j+m]; }
            double v[3] = {0}, t[3] = {0}, r[3], z[3]; for (int m = 0; m < 6; m++) for (int w = 0; w < 3; w++) (m < 3 ? v : t)[w] += sg*G[m]*f[3*(m%3)+w];
            double pa = dot3(arm, ea), hw = .5*(fabs(dot3(f+3, ea))*w12[2*j]+fabs(dot3(f+6, ea))*w12[2*j+1]), fz, dz; if (hw < 1e-3) { fz = pa < cut; dz = pa; } else { double u = (cut-pa)/hw; if (u <= -1) fz = 0, dz = pa; else if (u >= 1) fz = 1, dz = pa; else { fz = (u+1)*.5; dz = pa+hw*(u-1)*.5; } }
            if (fz <= 0) continue; for (int m = 0; m < 3; m++) r[m] = arm[m]-ea[m]*pa+ea[m]*(dz-cut); cross3(r, v, z); double tz = fz*fz*(3-2*fz); for (int m = 0; m < 3; m++) { F[m] += fz*v[m]; M[m] += fz*z[m]+tz*t[m]; }
            if (hw >= 1e-3 && fz < 1 && fabs(dot3(f, ea)) < .7) { cross3(ea, f, z); double g_ = -6*fz*(1-fz)*dot3(t, z)/(2*hw); for (int m = 0; m < 3; m++) F[m] += g_*f[m]; } } }
        for (int x0 = 0; x0+win <= nl; x0++) { double F[3] = {0}, M[3] = {0}, mid[3] = {0}; for (int x = x0; x < x0+win; x++) for (int y = 0; y < ns; y++) { const double *q = pos+3*(long)(first[p]+row*st[a]+x*sl+y*ss); for (int m = 0; m < 3; m++) mid[m] += (q[m]+ea[m]*cut)/(win*ns); }
          for (int x = x0; x < x0+win; x++) for (int y = 0; y < ns; y++) { const double *q = pos+3*(long)(first[p]+row*st[a]+x*sl+y*ss), *s = S[x*ns+y]; double r[3], z[3]; for (int m = 0; m < 3; m++) r[m] = q[m]+ea[m]*cut-mid[m]; cross3(r, s, z); for (int m = 0; m < 3; m++) { F[m] += s[m]; M[m] += s[3+m]+z[m]; } }
          double wl = 2*hl*win; int y; double u = line_use(dot3(F, ea), hypot(dot3(F, eb), dot3(F, ec)), dot3(M, ea), dot3(M, eb), dot3(M, ec), lb ? wl : Lb, lb ? Lc : wl, mat+4*p, &y); if (u > o[0]) { o[0] = u; o[1] = y; o[2] = a; for (int m = 0; m < 3; m++) o[3+m] = mid[m]; o[6] = wl; o[7] = c; }
          // bending out of the flat face stays local: a stretch of four thicknesses, or one block if that is longer, with the whole line's mean push
          if (loc < win) for (int x1 = x0; x1+loc <= x0+win; x1++) { double B = 0, w1 = 2*hl*loc, th = lb ? Lc : Lb; const double *el = lb ? eb : ec; for (int x = x1; x < x1+loc; x++) for (int y = 0; y < ns; y++) { const double *q = pos+3*(long)(first[p]+row*st[a]+x*sl+y*ss), *s = S[x*ns+y]; double r[3], z[3]; for (int m = 0; m < 3; m++) r[m] = q[m]+ea[m]*cut-mid[m]; cross3(r, s, z); B += dot3(s+3, el)+dot3(z, el); }
            double v = line_both(dot3(F, ea)*w1/wl, B, th, 0, w1, w1*th, mat[4*p], mat[4*p+1]); if (v > o[0]) { const double *q = pos+3*(long)(first[p]+row*st[a]+(x1+loc/2)*sl); o[0] = v; o[1] = 5; o[2] = a; for (int m = 0; m < 3; m++) o[3+m] = q[m]+ea[m]*cut; o[6] = w1; o[7] = c; } } } } } }
    free(S); }); }
void line_many(long n, const double *q, double *o) { for (long i = 0; i < n; i++, q += 11) { int y; o[2*i] = line_use(q[0], q[1], q[2], q[3], q[4], q[5], q[6], q+7, &y); o[2*i+1] = y; } }
