// stand: which parts of a city stand and which fall. See README.md.
#include <cstdarg>
#include <cstring>
#include <fstream>
#include <iostream>
#include <sys/resource.h>
#include <unistd.h>
#include "cache.h"
#include "report.h"
#include "state.h"

static const char* USAGE =
  "stand check city.json                          does this city stand up?\n"
  "stand blast city.json --at x,y,z [--radius 8]  what falls if a hole is blown?\n"
  "stand path  city.json piece-id                 where does this load go?\n"
  "  --report out.json   everything it found, one entry a piece\n"
  "  --state out.bin     the whole run, for film.py\n"
  "  --coarse 2          cut whole buildings (shells) into blocks this many times bigger: quicker and rougher\n"
  "  --threads 4         most threads at once\n"
  "  --rounds 60         stop after this many rounds\n"
  "  --sudden 1.5        how much harder a sudden loss hits\n"
  "  --top 12            how many lines of each list to print\n"
  "  --again             work it out even if the answer is already known\n"
  "  --foreground        do not run at background priority\n"
  "  --quiet             no progress on the way\n"
  "  --times             where the time went\n"
  "for checking: --together (every structure in step with every other)\n";

int main(int argc, char** argv) {
  std::vector<std::string> pos; Options o; int threads = 4, top = 12; double coarse = 1; bool foreground = false, times = false, again = false; std::string report, state;
  auto fail = [](const std::string& s) { std::cerr << s << "\n"; exit(2); };
  for (int i = 1; i < argc; i++) {
    std::string a = argv[i]; auto next = [&]() -> std::string { if (i+1 >= argc) fail(a+" needs a value"); return argv[++i]; };
    if (a == "--report") report = next();
    else if (a == "--state") state = next();
    else if (a == "--coarse") coarse = std::max(1., atof(next().c_str()));
    else if (a == "--threads") threads = std::max(1, atoi(next().c_str()));
    else if (a == "--rounds") o.max_rounds = atoi(next().c_str());
    else if (a == "--sudden") o.sudden = atof(next().c_str());
    else if (a == "--radius") o.radius = atof(next().c_str());
    else if (a == "--top") top = std::max(0, atoi(next().c_str()));
    else if (a == "--at") { std::string v = next(); if (sscanf(v.c_str(), "%lf,%lf,%lf", o.at, o.at+1, o.at+2) != 3) fail("--at needs x,y,z"); o.blast = true; }
    else if (a == "--again") again = true;
    else if (a == "--foreground") foreground = true;
    else if (a == "--quiet") o.quiet = true;
    else if (a == "--times") times = true;
    else if (a == "--together") o.together = true;
    else if (a == "--help" || a == "-h") { std::cout << USAGE; return 0; }
    else if (a.rfind("--", 0) == 0) fail("unknown option "+a+"\n"+USAGE);
    else pos.push_back(a);
  }
  if (pos.size() < 2 || (pos[0] != "check" && pos[0] != "blast" && pos[0] != "path")) fail(USAGE);
  if (pos[0] == "blast" && !o.blast) fail("blast needs --at x,y,z");
  if (pos[0] == "path" && pos.size() < 3) fail("path needs the id of a piece");
  if (pos[0] != "blast") o.blast = false;
  // Apple's solver spreads one structure over every core whatever it is told later, and burns twice the time to finish a third sooner.
  // It listens only to this, and only at the start, so set it and start again: the threads then go to structures, one each.
  if (!getenv("VECLIB_MAXIMUM_THREADS") || strcmp(getenv("VECLIB_MAXIMUM_THREADS"), "1")) { setenv("VECLIB_MAXIMUM_THREADS", "1", 1); char me[4096]; uint32_t n = sizeof me; if (_NSGetExecutablePath(me, &n) == 0) execv(me, argv); }
  std::cout << "NOT FOR VERDICTS: this old program calls 130 of 376 test cities sounder than the repaired tester does. Ask ../collapse, or quick.py with real=1.\n";
  if (!foreground) { setpriority(PRIO_DARWIN_PROCESS, 0, PRIO_DARWIN_BG); setpriority(PRIO_PROCESS, 0, 19); }
  if (__builtin_available(macOS 15.0, *)) BLASSetThreading(BLAS_THREADING_SINGLE_THREADED);      // the threads are ours to hand out
  double w0 = wall_now();
  try {
    if (access(pos[1].c_str(), R_OK)) fail("cannot read "+pos[1]);
    std::string bytes = Cache::slurp(pos[1]), text, js; int code = 0; Cache cache; cache.on = !again && state.empty();
    cache.open(fmt("%s %s %d %d %g %d %g %g %g %g %g %d", pos[0].c_str(), pos.size() > 2 ? pos[2].c_str() : "", top, o.max_rounds, o.sudden, o.blast, o.at[0], o.at[1], o.at[2], o.radius, coarse, o.together), bytes);
    if (cache.get(text, js, code)) {
      std::cout << text; if (!report.empty()) std::ofstream(report) << js;
      if (times) std::cout << fmt("cpu %.2f s, wall %.2f s: this city has not changed since it was last worked out\n", cpu_now(), wall_now()-w0);
      return code;
    }
    cache.on = state.empty();
    double c0 = cpu_now(); Json d = Json::parse(bytes); double c1 = cpu_now(); City city(d, coarse); d = Json(); double c2 = cpu_now(); std::ostringstream out;
    for (size_t i = 0; i < std::min<size_t>(20, city.err.size()); i++) out << "  input: " << city.err[i] << "\n";
    out << city.name << ": " << city.piece.size() << " pieces, " << city.nb << " blocks, " << city.joint.size() << " joints\n"; std::cout << out.str() << std::flush;
    if (pos[0] == "path" && !city.index.count(pos[2])) fail("no piece called "+pos[2]);
    Pool pool(threads); Run run(city, pool, o); run.go(); double c3 = cpu_now(); Report rep(city, run);
    std::string rest = pos[0] == "path" ? rep.path(pos[2]) : rep.verdict()+". "+std::to_string(run.rounds)+" rounds\n"+rep.text(top);
    std::cout << rest; js = rep.json(); code = rep.sum.fell == 0 || o.blast || pos[0] == "path" ? 0 : 1; cache.put(out.str()+rest, js, code);
    if (!report.empty()) std::ofstream(report) << js;
    if (!state.empty()) write_state(state, city, run);
    if (times) {
      rusage r; getrusage(RUSAGE_SELF, &r);
      std::cout << fmt("cpu %.2f s, wall %.2f s, peak memory %.0f MB | read %.2f, blocks and joints %.2f, rounds %.2f, report %.2f\n", cpu_now(), wall_now()-w0, r.ru_maxrss/1e6, c1-c0, c2-c1, c3-c2, cpu_now()-c3);
      std::cout << fmt("  %ld structures solved (%ld blocks), %ld factorisations, %ld solves;", run.parts_solved.load(), run.bodies_solved.load(), run.factors.load(), run.solves.load());
      for (auto& t : run.t) std::cout << fmt(" %s %.2f", t.first.c_str(), t.second);
      std::cout << "\n";
    }
    return code;
  } catch (const std::exception& e) { fail(e.what()); }
}
