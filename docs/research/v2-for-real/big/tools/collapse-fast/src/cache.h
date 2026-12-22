// Answers already worked out, kept by a hash of the city, the question and the program itself: an unchanged city costs nothing.
#pragma once
#include <CommonCrypto/CommonDigest.h>
#include <algorithm>
#include <dirent.h>
#include <fstream>
#include <mach-o/dyld.h>
#include <string>
#include <sys/stat.h>
#include <sys/time.h>
#include <unistd.h>
#include <vector>

struct Cache {
  std::string dir, key; bool on = true;
  static std::string slurp(const std::string& p) { std::ifstream f(p, std::ios::binary); return {std::istreambuf_iterator<char>(f), {}}; }
  void open(const std::string& question, const std::string& city) {
    const char* home = getenv("HOME"); if (dir.empty()) { if (!home) { on = false; return; } dir = std::string(home)+"/Library/Caches/stand-collapse"; }
    char me[4096]; uint32_t n = sizeof me; std::string self = _NSGetExecutablePath(me, &n) == 0 ? slurp(me) : "";
    unsigned char h[CC_SHA256_DIGEST_LENGTH]; CC_SHA256_CTX c; CC_SHA256_Init(&c); for (const std::string* s : std::initializer_list<const std::string*>{&self, &question, &city}) { uint64_t l = s->size(); CC_SHA256_Update(&c, &l, 8); CC_SHA256_Update(&c, s->data(), (CC_LONG)l); } CC_SHA256_Final(h, &c);
    char b[3]; for (int i = 0; i < 16; i++) { snprintf(b, 3, "%02x", h[i]); key += b; }
  }
  // text: what was printed, first line the exit code. report: the JSON.
  bool get(std::string& text, std::string& report, int& code) const {
    if (!on) return false;
    text = slurp(dir+"/"+key+".txt"); report = slurp(dir+"/"+key+".json"); size_t e = text.find('\n'); if (e == std::string::npos || report.empty()) return false;
    code = atoi(text.c_str()); text.erase(0, e+1); utimes((dir+"/"+key+".txt").c_str(), nullptr); return true;
  }
  void put(const std::string& text, const std::string& report, int code) const {
    if (!on) return;
    mkdir(dir.c_str(), 0755); auto save = [&](const char* ext, const std::string& s) { std::string p = dir+"/"+key+ext, q = p+"."+std::to_string(getpid()); std::ofstream(q, std::ios::binary) << s; rename(q.c_str(), p.c_str()); };
    save(".json", report); save(".txt", std::to_string(code)+"\n"+text); prune(60);
  }
  void prune(size_t most) const {                            // forget the answers nobody asked for lately
    std::vector<std::pair<time_t, std::string>> all; DIR* d = opendir(dir.c_str()); if (!d) return;
    while (dirent* e = readdir(d)) { std::string n = e->d_name; struct stat s; if (n.size() == 36 && n.substr(32) == ".txt" && !stat((dir+"/"+n).c_str(), &s)) all.push_back({s.st_mtime, n.substr(0, 32)}); } closedir(d);
    std::sort(all.rbegin(), all.rend()); for (size_t i = most; i < all.size(); i++) for (auto* x : {".txt", ".json"}) unlink((dir+"/"+all[i].second+x).c_str());
  }
};
