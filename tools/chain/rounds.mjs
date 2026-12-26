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

// His way to the arrow, on stairs that fold back. (All three from mission 3, where the third strict run ended through him: Sparrow Town, 24 December 2026)
/** He has been at that corner, on the step he is on now: it is behind him, even if he runs a metre too far. (He turned back to it, came round it the wrong way and went up the flight he had just come down, three times) */
export const passed = (at, corner) => flat(at, corner) < 0.7 && Math.abs(at.y - corner.y) < 1.5;
/** The corner he goes to now: the old one until he has been there, for the arrow goes on a little before he is round it, and straight on he stood under the stair. `to`: the arrow, `id`: the mission, `now`: ms */
export const cornerOf = (corner, s, to, id, now) => (!corner || corner.id !== id || corner.past || passed(s, corner) || Math.abs(corner.y - s.y) > 1.5 || now - corner.t > 5000 || Math.hypot(corner.x - to.x, corner.y - to.y, corner.z - to.z) < 0.6 ? { x: to.x, y: to.y, z: to.z, id, t: now } : corner);
/** Whether he leaps now, having not got on for so many ms. `backs`: so often he has gone back some steps; `leapt`: where he leapt last, or null.
 *  At once only where the arrow lies more down than on, from a ledge or a roof no way leads on foot. (The next landing of a stair, 3.2 m down and 6 m on, is no such place: he leapt from it over the side, 68 m down.)
 *  And once in every place, however late: his step before can take him past the four seconds. (On a bar 12 cm wide, where walking does nothing and a leap frees him, he never leapt) */
export const leaps = (s, to, { backs, ms, leapt }) => (backs >= 2 || s.y - to.y > Math.max(3, flat(s, to))) && ms > 5000 && (ms < 9000 || !leapt || flat(leapt, s) > 2 || Math.abs(leapt.y - s.y) > 2);
/** ms in fights, one after the other on one spot, in which nobody has landed a blow: then whoever plays walks on, for they don't reach each other.
 *  (Red Thread stood 0.7 m under his floor before Red Door's stop, and something low between them: nine such fights in a row, and he hung there till the walk was over. Mission 3 by finger, 25 December 2026) */
export const VAIN = 20_000;
/** That time after one more fight, or null as soon as a blow has landed on either. `was`: what this gave after the fight before; `q`: where he stands, how long it was in ms, whether he was hurt, and their health before and after it */
export const vain = (was, { at, ms, hurt, before, after }) => (hurt || after < before ? null : was && flat(was, at) < 2 && Math.abs(was.y - at.y) < 1.5 ? { ...was, ms: was.ms + ms } : { x: at.x, y: at.y, z: at.z, ms });

/** The arrow changes its mind: twice within `within` ms it leads him by another place than before. Told each picture he looks (`by`: the name it gives, '' for none), it says so once with the names, and begins anew.
 *  (Between the low road and Drowned Market it led him on, back and on again, in one walk of six. 25 December 2026) */
export const minds = (within = 60_000) => { let last, turns = []; return (by, now) => { if (last === undefined) { last = by; return null; } if (by !== last) { turns.push({ from: last, to: by, t: now }); last = by; } turns = turns.filter((q) => now - q.t <= within); if (turns.length < 2) return null; const said = [turns[0].from, ...turns.map((q) => q.to)]; turns = []; return said; }; };
/** Where the arrow's point must not lie on the way to that place: the pocket south-west of Drowned Market's hall has no way out to it. x, height and z from, to */
export const POCKET = { to: 'Drowned Market', x: [60, 90], y: [62, 68], z: [105, 180] };
/** it lies there */
export const inPocket = (goal, p, q = POCKET) => goal === q.to && ['x', 'y', 'z'].every((k) => p[k] >= q[k][0] && p[k] <= q[k][1]);
