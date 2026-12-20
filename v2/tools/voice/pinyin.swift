// Mandarin text in, one character a line out, with its pinyin (the system's own dictionary) after a tab.
import Foundation
let text = String(data: FileHandle.standardInput.readDataToEndOfFile(), encoding: .utf8)!
// phrase by phrase, so a character that has two sounds gets the right one; the syllables come back in order
var run = ""
func flush() {
  guard !run.isEmpty else { return }
  let m = NSMutableString(string: run)
  CFStringTransform(m, nil, kCFStringTransformMandarinLatin, false)
  let said = (m as String).split(separator: " ").map(String.init), chars = run.map(String.init)
  if said.count == chars.count { for (c, s) in zip(chars, said) { print("\(c)\t\(s)") } }
  else { for c in chars { let one = NSMutableString(string: c); CFStringTransform(one, nil, kCFStringTransformMandarinLatin, false); print("\(c)\t\(one)") } }
  run = ""
}
for c in text { if c.unicodeScalars.first.map({ (0x3400...0x9fff).contains($0.value) }) == true { run.append(c) } else { flush(); if !c.isWhitespace { print("\(c)\t") } } }
flush()
