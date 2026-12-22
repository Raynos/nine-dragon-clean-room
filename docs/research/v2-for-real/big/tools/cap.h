// Put in front of the city's C files when they are built here (clang -include). Every parallel loop then
// uses at most MINI_THREADS threads (12 if unset). The files themselves are not changed.
#include <dispatch/dispatch.h>
#include <stdatomic.h>
#include <stdlib.h>
static inline void mini_apply(size_t n, dispatch_queue_t q, void (^f)(size_t)) {
  const char *z = getenv("MINI_THREADS"); int T = z ? atoi(z) : 12; if (T < 1 || T > 12) T = 12;
  _Atomic size_t next = 0, *p = &next;
  dispatch_apply(n < (size_t)T ? n : (size_t)T, q, ^(size_t t) { (void)t; for (size_t i; (i = atomic_fetch_add(p, 1)) < n;) f(i); });
}
#define dispatch_apply mini_apply
#define APPLY4 mini_apply
