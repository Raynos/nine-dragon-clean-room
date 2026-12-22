// Tells a file made from Epic's person by what is inside it, whatever it is called.
//
// Two signs: Epic's own notice, which its exports carry, and prints. A print is the hash of a piece
// of a file. The pieces are cut where the bytes themselves say so, so the same mesh or picture is
// still found when it sits inside another file. tools/ship/epic-prints.json holds hashes only: no
// model or picture can be made from them.
//
// What it cannot see: a mesh that was bent, thinned or packed again without its notice, and a picture
// that was drawn, resized or saved again. For models the SOURCE.txt rule in checks/epic.mjs is there.
import { createHash } from 'node:crypto';

const NOTICE = /assets from Epic Games|unrealengine\.com\/eula|Copyright 1998 .{1,3} ?20\d\d, Epic Games/;
const SAVED = /"engine"\s*:\s*"epic"/;
const SMALLEST = 1024, LARGEST = 16384;

// One fixed random number for each value of a byte.
const GEAR = Uint32Array.from({ length: 256 }, (_, i) => createHash('sha256').update(`gear ${i}`).digest().readUInt32LE(0));

/** The prints of a file: a quarter of its pieces of about 4 KB, always the same quarter. */
export function prints(bytes) {
  const found = new Set();
  for (let from = 0; from < bytes.length;) {
    const end = Math.min(from + LARGEST, bytes.length);
    let at = Math.min(from + SMALLEST, end);
    for (let mix = 0; at < end; at++) {
      mix = ((mix << 1) + GEAR[bytes[at]]) >>> 0;
      if (mix >>> 20 === 0) { at++; break; }
    }
    const piece = bytes.subarray(from, at);
    from = at;
    // Runs of nothing and simple counting look alike in every model.
    if (piece.length < SMALLEST || new Set(piece).size < 48) continue;
    const hash = createHash('sha256').update(piece).digest();
    if (hash[31] % 4 === 0) found.add(hash.toString('base64url', 0, 9));
  }
  return found;
}
export const whole = (bytes) => createHash('sha256').update(bytes).digest('base64url');

/** Why this file must stay out, or null. `known` is epic-prints.json. */
export function madeFromEpic(bytes, known) {
  const text = bytes.toString('latin1');
  if (NOTICE.test(text)) return 'carries Epic\'s own notice';
  if (SAVED.test(text)) return 'is a person saved on Epic\'s base';
  if (known.files.has(whole(bytes))) return 'is one of the private files';
  let same = 0;
  for (const print of prints(bytes)) if (known.pieces.has(print) && ++same === 2) return 'holds pieces of one of the private files';
  return null;
}
