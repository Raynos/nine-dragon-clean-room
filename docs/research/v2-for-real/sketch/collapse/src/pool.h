// A few threads that take numbered jobs from one list. The caller works too.
#pragma once
#include <atomic>
#include <condition_variable>
#include <functional>
#include <mutex>
#include <thread>
#include <vector>

class Pool {
  std::vector<std::thread> t; std::mutex m; std::condition_variable go, done;
  const std::function<void(int)>* job = nullptr; std::atomic<int> next{0}; int count = 0, busy = 0; uint64_t turn = 0; bool stop = false; std::atomic<bool> inside{false};
  void work() { int i; while ((i = next.fetch_add(1)) < count) (*job)(i); }
 public:
  explicit Pool(int n) { for (int i = 1; i < n; i++) t.emplace_back([this] { uint64_t seen = 0; while (true) { { std::unique_lock<std::mutex> l(m); go.wait(l, [&] { return stop || turn != seen; }); if (stop) return; seen = turn; } work(); { std::lock_guard<std::mutex> l(m); if (!--busy) done.notify_one(); } } }); }
  ~Pool() { { std::lock_guard<std::mutex> l(m); stop = true; } go.notify_all(); for (auto& x : t) x.join(); }
  int size() const { return (int)t.size()+1; }
  // f(0 .. n-1), in any order. Called from inside a job it simply runs them one after another.
  void each(int n, const std::function<void(int)>& f) {
    bool idle = false;
    if (n <= 1 || t.empty() || !inside.compare_exchange_strong(idle, true)) { for (int i = 0; i < n; i++) f(i); return; }
    { std::lock_guard<std::mutex> l(m); job = &f; count = n; next = 0; busy = (int)t.size(); turn++; } go.notify_all(); work();
    { std::unique_lock<std::mutex> l(m); done.wait(l, [&] { return !busy; }); job = nullptr; } inside = false;
  }
};
