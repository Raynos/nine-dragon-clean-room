// The ordinary save has to open with the same progress, possessions and
// position. A fallback to an older slot can be valid and still lose a day.
import { isDeepStrictEqual } from 'node:util';
import { record } from './journey-save.mjs';

const hero = 'test-one.both-hands.hero.1', mine = 'test-one.both-hands.mine.1';

export function continuation(snapshot) {
  const checked = inspectRecord(snapshot);
  if (checked.active) throw Error('A mission is still in progress');
  return checked;
}

// Only for auditing consecutive saves on a single page. An active mission
// can explain an early recording, but cannot be used as a Continue.
export function inspectRecord(snapshot) {
  const n = Number(snapshot?.after?.slice(1));
  if (!Number.isInteger(n) || n < 1 || n > 20 || !snapshot.kept ||
      !isDeepStrictEqual(record(snapshot.kept, n), snapshot))
    throw Error('Expected an intact normal mission handoff from a joined walk');
  const { kept } = snapshot;
  for (const key of [hero, mine, 'test-one.both-hands.city.1', 'test-one.stood', 'test-one.world']) {
    if (!kept[key]) throw Error('Missing ' + key);
  }
  if (!Object.values(kept).every(v => typeof v === 'string')) throw Error('Expected stored strings');
  const { gear } = JSON.parse(kept[hero]).parts;
  const { story, beat } = JSON.parse(kept[mine]).parts;
  const { place, at } = JSON.parse(kept['test-one.stood']);
  if (!gear || !place || ![at?.x, at?.y, at?.z].every(Number.isFinite))
    throw Error('Missing inventory or position');
  const { level, xp, coins } = snapshot.player;
  const active = Object.entries(beat?.at ?? {}).filter(([k, v]) => /^m\d+ amid$/.test(k) && v === 'yes');
  if (active.length) {
    const current = 'm' + n, scene = beat.at[current];
    if (active.length !== 1 || active[0][0] !== current + ' amid' || typeof scene !== 'string' || !scene ||
        !story.on?.['m' + (n + 1)]) throw Error('A mission is still in progress');
    return { n, active: scene };
  }
  return { n, kept, expected: {
    gear, place, at, level, xp, coins, over: story.over, chose: story.chose, flags: story.flags, ease: 'normal',
  } };
}

// Run once in a fresh context before the page starts. No re-serialization
// of the strings, rewriting a world marker or restoring over a real slot.
function restore(kept) {
  if (window.top !== window || !['127.0.0.1', 'localhost'].includes(location.hostname) || localStorage.length) return;
  for (const [k, v] of Object.entries(kept)) localStorage.setItem(k, v);
  window.journeyRestored = Object.entries(kept).every(([k, v]) => localStorage.getItem(k) === v);
}

export const init = kept => `(${restore})(${JSON.stringify(kept)})`;

function opened() {
  const { visit, game } = window.one;
  const { x, y, z } = game.hero.pos, { level, xp, coins } = visit.earner.person;
  const { over, chose, flags } = JSON.parse(JSON.stringify(visit.quests.save));
  return {
    restored: window.journeyRestored === true, gear: JSON.parse(JSON.stringify(visit.gear)),
    level, xp, coins, ease: game.fight.ease.id, over, chose, flags,
    place: game.id, at: { x, y, z },
  };
}

// readGear restores the earned reward IDs in catalogue order. Compare their
// multiplicity, leaving the order of equipped, bag and claim slots untouched.
const gear = value => Array.isArray(value?.rewards)
  ? { ...value, rewards: [...value.rewards].sort() }
  : value;

export function changed(expected, got) {
  const changes = [];
  if (!got.restored) changes.push('restoration in an empty profile');
  for (const key of ['level', 'xp', 'coins', 'gear', 'place', 'over', 'chose', 'flags', 'ease'])
    if (!(key === 'gear' ? isDeepStrictEqual(gear(expected.gear), gear(got.gear))
      : isDeepStrictEqual(expected[key], got[key]))) changes.push(key);
  const a = expected.at, b = got.at;
  if (!(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 3)) changes.push('position');
  return changes;
}

export async function resume(w, previous) {
  const now = await w.p.evaluate(opened);
  const differences = changed(previous.expected, now);
  const label = 'ordinary Continue after M' + previous.n;
  return w.check(label, !differences.length, JSON.stringify(differences.length
    ? { differences, now, expected: previous.expected }
    : { level: now.level, xp: now.xp, coins: now.coins, at: now.at }));
}
