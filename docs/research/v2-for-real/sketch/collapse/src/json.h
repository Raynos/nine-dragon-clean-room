// Just enough JSON: read a file into a tree, and write text safely.
#pragma once
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

struct Json {
  enum Type : uint8_t { Null, False, True, Number, String, Array, Object } type = Null;
  double num = 0;
  std::string str;
  std::vector<Json> list;                                // values of an array, or of an object in the order of keys
  std::vector<std::string> keys;

  const Json* find(const char* k) const { for (size_t i = 0; i < keys.size(); i++) if (keys[i] == k) return &list[i]; return nullptr; }
  bool has(const char* k) const { return find(k) != nullptr; }
  double number(const char* k, double other) const { auto* j = find(k); return j && j->type == Number ? j->num : j && j->type == True ? 1 : j && j->type == False ? 0 : other; }
  std::string text(const char* k, const char* other) const { auto* j = find(k); return j && j->type == String ? j->str : std::string(other); }
  bool truthy() const { return type == True || (type == Number && num != 0) || (type == String && !str.empty()) || ((type == Array || type == Object) && !list.empty()); }
  bool flag(const char* k) const { auto* j = find(k); return j && j->truthy(); }

  static Json parse(const std::string& s) { const char* p = s.data(); Json j = value(p, p+s.size()); return j; }

 private:
  [[noreturn]] static void bad(const char* what) { throw std::runtime_error(std::string("bad JSON: ")+what); }
  static void skip(const char*& p, const char* e) { while (p < e && (*p == ' ' || *p == '\n' || *p == '\t' || *p == '\r')) p++; }
  static std::string quoted(const char*& p, const char* e) {
    std::string o; p++;
    while (p < e && *p != '"') {
      if (*p != '\\') { o += *p++; continue; }
      if (++p >= e) break;
      char c = *p++;
      if (c == 'n') o += '\n'; else if (c == 't') o += '\t'; else if (c == 'r') o += '\r'; else if (c == 'b') o += '\b'; else if (c == 'f') o += '\f';
      else if (c == 'u' && e-p >= 4) { unsigned u = (unsigned)strtoul(std::string(p, 4).c_str(), nullptr, 16); p += 4; if (u < 0x80) o += (char)u; else if (u < 0x800) { o += (char)(0xC0|u>>6); o += (char)(0x80|(u&63)); } else { o += (char)(0xE0|u>>12); o += (char)(0x80|((u>>6)&63)); o += (char)(0x80|(u&63)); } }
      else o += c;
    }
    if (p >= e) bad("text without an end");
    p++; return o;
  }
  static Json value(const char*& p, const char* e) {
    skip(p, e); Json j; if (p >= e) bad("ends too early");
    if (*p == '{' || *p == '[') {
      bool obj = *p == '{'; char end = obj ? '}' : ']'; j.type = obj ? Object : Array; p++; skip(p, e);
      while (p < e && *p != end) {
        if (obj) { skip(p, e); if (p >= e || *p != '"') bad("a name was expected"); j.keys.push_back(quoted(p, e)); skip(p, e); if (p >= e || *p != ':') bad("a colon was expected"); p++; }
        j.list.push_back(value(p, e)); skip(p, e);
        if (p < e && *p == ',') { p++; skip(p, e); } else if (p < e && *p != end) bad("a comma was expected");
      }
      if (p >= e) bad("ends too early"); p++; return j;
    }
    if (*p == '"') { j.type = String; j.str = quoted(p, e); return j; }
    if (e-p >= 4 && !strncmp(p, "true", 4)) { j.type = True; p += 4; return j; }
    if (e-p >= 5 && !strncmp(p, "false", 5)) { j.type = False; p += 5; return j; }
    if (e-p >= 4 && !strncmp(p, "null", 4)) { p += 4; return j; }
    char* q; j.num = strtod(p, &q); if (q == p) bad("something that is not a value"); j.type = Number; p = q; return j;
  }
};

inline std::string quote(const std::string& s) {
  std::string o = "\""; char b[8];
  for (unsigned char c : s) { if (c == '"' || c == '\\') { o += '\\'; o += (char)c; } else if (c < 32) { snprintf(b, sizeof b, "\\u%04x", c); o += b; } else o += (char)c; }
  return o+"\"";
}
