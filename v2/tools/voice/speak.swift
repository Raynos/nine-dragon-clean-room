// Speaks lines with macOS's own voices into raw files and says where every word starts: the known truth the
// mouth timer learns from (train.mjs). Standard input, one line each: voice id TAB rate TAB pitch TAB out TAB text
import AVFoundation
import Foundation

let synth = AVSpeechSynthesizer()
while let line = readLine() {
  let f = line.components(separatedBy: "\t")
  guard f.count == 5, let voice = AVSpeechSynthesisVoice(identifier: f[0]) else { continue }
  let u = AVSpeechUtterance(string: f[4])
  u.voice = voice; u.rate = Float(f[1])!; u.pitchMultiplier = Float(f[2])!
  var sound = Data(), rate = 0.0, words: [[Int]] = [], done = false
  synth.write(u, toBufferCallback: { b in
    guard let p = b as? AVAudioPCMBuffer, p.frameLength > 0 else { done = true; return }
    rate = p.format.sampleRate
    let n = Int(p.frameLength)
    if let d = p.floatChannelData { sound.append(Data(bytes: d[0], count: n * 4)) }
    else if let d = p.int16ChannelData { let s = (0..<n).map { Float(d[0][$0]) / 32768 }; s.withUnsafeBytes { sound.append(contentsOf: $0) } }
  }, toMarkerCallback: { ms in
    for m in ms where m.mark == .word { words.append([m.byteSampleOffset, m.textRange.location, m.textRange.length]) }
  })
  let end = Date().addingTimeInterval(20)
  while !done && Date() < end { RunLoop.main.run(until: Date().addingTimeInterval(0.002)) }
  // (some voices work in 16-bit samples, and their offsets count those bytes)
  try? sound.write(to: URL(fileURLWithPath: f[3]))
  print("{\"file\":\"\(f[3])\",\"voice\":\"\(f[0])\",\"rate\":\(rate),\"samples\":\(sound.count / 4),\"words\":\(words)}")
  fflush(stdout)
}
