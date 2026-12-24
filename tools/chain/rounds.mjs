// For tools/walks/the-chain.mjs: which of the words he is offered on his way he would press, and whether he goes round in a circle. (Mission 3, 24 December 2026: at a food cart at a corner of his way he rightly
// left "Eat" alone, but each step still ended there before it began. A walk's clock goes on only while it waits, so it stood still, and with it every limit that counts by it: 44 minutes without a word.)

/** m from the arrow's point, where he presses what is offered */ export const REACH = 3.2;
/** what takes him on; all else (a room's "Go in", where he stood for good in the tailor's shop; food, seats, shops, side jobs, travel stops) he leaves alone on his way and presses only where the arrow ends */ const ON = /^(Go(?! in\b)|Get|Ride|Step|Climb|Jump|Call|Take the lift|Open|Let|Cross|Swing|Slide)\b/;
/** what is always offered at its place, a telescope and a tailor's rail: no mission asks for either in these words, so he takes them only where the step itself says so. (Two metres from Zhen on the deck he looked out over the city for ever, and under the iron he opened the tailor's window at every try. Mission 16, 24 December 2026) */ const STANDS = { 'Look out': /\blook out\b/i, Clothes: /\b(clothes|coat|wear)\b/i };
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** The word he presses where he is now, or null. The step he takes ends for the same word and for no other: both ask here. `near`: so near the arrow's point */
export function presses(s, near = REACH) {
  const { goal, use, prompt } = s, word = use ?? prompt?.text ?? ''; if (!goal || !(use || prompt?.hold || prompt?.press)) return null;
  if (Math.min(flat(s, goal.to), flat(s, goal.at)) >= near || Math.min(Math.abs(s.y - goal.to.y), Math.abs(s.y - goal.at.y)) >= 3) return null;
  if (STANDS[word] && !STANDS[word].test(goal.says ?? '')) return null;
  return flat(s, goal.at) < REACH || ON.test(word) ? word : null;
}
/** He hangs by his hands while somebody is after him: up, and once more, and the third time in one place he lets go. `last`: what this said before, or null. (In mission 15 he struck at the air from a ledge for forty minutes, a man with 13 health 2 m above him, 24 December 2026) */
export function offLedge(last, s, now) {
  const n = last && Math.hypot(last.x - s.x, last.y - s.y, last.z - s.z) < 2 && now - last.t < 15_000 ? last.n + 1 : 0;
  return { x: s.x, y: s.y, z: s.z, t: now, n, up: n % 3 < 2 };
}
/** so many rounds one after the other in which he waited for nothing: then he goes round in a circle */ export const MOST = 50;
/** Counts them. `clock`: the walk's own time at the head of a round, compared with that at the beginning of the one before (`begins`, told after whatever the counter's owner waits himself:
 *  otherwise his own wait would hide the circle); true: it is one */
export const rounds = (most = MOST) => { let was = null, n = 0; return { get n() { return n; }, round(clock) { n = clock === was ? n + 1 : 0; return n >= most; }, begins(clock) { was = clock; } }; };
