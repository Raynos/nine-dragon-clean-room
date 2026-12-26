// The people of the city's bare floors: the rings, stairs' heads and bridges that no district has a list for. Where one may stand and walk is found by a tool (find.ts, bake.ts); who they are and what
// they do is worked out here from the place alone, so the same one is always there. They live in the one crowd with everybody else (open/people.ts).
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import type { Dye, RGB } from '../../town/clothes';
import type { StreetVoiceId } from '../../town/lines';
import type { Does, Goes, People, Stands } from '../people';
import data from './878defec.json';

/** x, y, z, facing (degrees), by a wall (0) or a railing (1), seen (0 to 100). By a wall under a lamp (3): there they stand together. Or a stall (2): the middle of its counter, the side its buyers stand on, from its middle to its edge (cm), and at which end its keeper stands if there is no room behind it (cm to that end, to the buyers' right if it is less than 0; 1: at neither) */ type Row = readonly [x: number, y: number, z: number, turn: number, kind: number, seen: number, deep?: number, end?: number, /** 1: they eat there */ eats?: number];
/** its points, x, y, z after each other; seen; 1 if it begins at a door, and 1 if it ends at one */ type Way = readonly [pts: readonly number[], seen: number, from: number, to: number];
export interface Baked { spots: readonly Row[]; lines: readonly Way[]; /** how much lamplight falls there, place by place and way by way: 0 to 100 */ lit?: { spots: readonly number[]; lines: readonly number[] } }

const rgb = (h: number, k: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2 * k) as RGB;
/** dark, worn and warm: before a lit shop they are shapes, and under a green lamp whatever is pale glows. Three of fourteen are strong */ const COATS = [0x3b3f49, 0x5c3c30, 0x6a5138, 0x424c40, 0x7a4c2e, 0x4b3038, 0x32404f, 0x57502f, 0x8e3024, 0x4a4038, 0x6b4a42, 0x24484e, 0x8a5c22, 0x4a443a] as const, LEGS = [0x3a3a44, 0x54463a, 0x34363e, 0x5e5444, 0x6a7280] as const, BROLLIES = [0xe03a30, 0xf0b428, 0x2fa8a0, 0xe86a9a, 0x3f7fd0, 0xf4ead2, 0xe8762a, 0x8a4fb0] as const, /** and with it their cut: four of fourteen in a long coat, three in a skirt, three in a jacket, four in an apron. Any four that follow each other are four different ones */ VOICES: readonly StreetVoiceId[] = ['porter', 'shop', 'skewer', 'granny', 'porter', 'shop', 'bun', 'tiles', 'porter', 'shop', 'skewer', 'granny', 'bun', 'tiles'];
/** by a wall: how many together, what each does and how they are turned (degrees from the wall's own side; the first stands to the right of it, m apart) */
const GROUPS: readonly { much: number; who: readonly { does: Does; turn: number; child?: true; old?: true }[] }[] = [
  { much: 30, who: [{ does: 'tells', turn: 62 }, { does: 'hears', turn: -62 }] }, { much: 9, who: [{ does: 'laughs', turn: 55 }, { does: 'tells', turn: 0 }, { does: 'hears', turn: -60 }] }, { much: 5, who: [{ does: 'scolds', turn: 80 }, { does: 'flings', turn: -80 }] },
  { much: 9, who: [{ does: 'smokes', turn: -8 }] }, { much: 4, who: [{ does: 'smokes', turn: 40 }, { does: 'hears', turn: -50 }] }, { much: 6, who: [{ does: 'sweeps', turn: 30 }] }, { much: 6, who: [{ does: 'fold', turn: 8 }] }, { much: 7, who: [{ does: 'pockets', turn: -12 }] }, { much: 7, who: [{ does: 'phone', turn: 5 }] }, { much: 7, who: [{ does: 'cup', turn: -5 }] }, { much: 7, who: [{ does: 'bowl', turn: 0 }, { does: 'bowl', turn: -28 }] }, { much: 6, who: [{ does: 'fan', turn: 0, old: true }] },
  { much: 5, who: [{ does: 'wash', turn: 10 }] }, { much: 5, who: [{ does: 'cage', turn: 0, old: true }, { does: 'behind', turn: -70, old: true }] }, { much: 4, who: [{ does: 'points', turn: 20, child: true }, { does: 'laughs', turn: -50, child: true }, { does: 'behind', turn: 0 }] }, { much: 4, who: [{ does: 'crate', turn: 0 }] },
];
/** before a counter with noodles */ const EATS: readonly Does[] = ['bowl', 'bowl', 'cup'];
/** before a stall, and who keeps it */ const BUYS: readonly Does[] = ['over', 'haggles', 'points', 'bag', 'over', 'bowl', 'fold', 'points'], KEEPS: readonly Does[] = ['calls', 'sell', 'pot', 'sell', 'calls', 'talk'];
const TOGETHER: typeof GROUPS = [{ much: 1, who: [{ does: 'smokes', turn: 35 }, { does: 'tells', turn: -50 }] }, { much: 1, who: [{ does: 'tells', turn: 62 }, { does: 'hears', turn: -62 }] }, { much: 1, who: [{ does: 'crate', turn: 70 }, { does: 'points', turn: -60 }] }, { much: 1, who: [{ does: 'laughs', turn: 55 }, { does: 'tells', turn: 0 }, { does: 'smokes', turn: -60 }] }, { much: 1, who: [{ does: 'scolds', turn: 80 }, { does: 'flings', turn: -80 }] }];
const SUM = GROUPS.reduce((n, g) => n + g.much, 0), CARRIES: readonly Does[] = ['furled', 'sack', 'crate', 'bag', 'furled', 'pole', 'bag', 'crate', 'strap', 'furled', 'pole', 'cage'];
/** m: beyond it the clock alone moves them */ const WAKES = 34;
/** m from one to the next in a group; a walker for so many metres of a line, where he hardly looks and where he does */ const GAP = 0.78, PER = [15, 6] as const;
/** the hours they are about: three of five day and night, the others go home round midnight */ const hours = (s: number): Pick<Stands, 'hours'> => { const k = hash2(s, 31); return k < 0.6 ? {} : { hours: k < 0.8 ? [6, 1.5] : [7, 23.5] }; };
/** `s` the group, `i` who in it: no two beside each other in one coat, nor with one face */ const dye = (g: number, i: number): Dye => { const s = g + i * 131, c = COATS[(Math.floor(hash2(g, 11) * COATS.length) + i * 5) % COATS.length]!, k = 0.8 + 0.3 * hash2(s, 14); return { coat: rgb(c, k), trim: rgb(c, k * 0.35), legs: rgb(LEGS[Math.floor(hash2(s, 15) * LEGS.length)]!, 1) }; };
const voice = (g: number, i: number, does?: Does): StreetVoiceId => { const at = Math.floor(hash2(g, 4) * VOICES.length) + i, v = VOICES[at % VOICES.length]!; /* (nobody that old carries that) */ if (v === 'granny' && (does === 'crate' || does === 'sack' || does === 'pole')) return VOICES[(at + 3) % VOICES.length]!; /* (when it is up, an umbrella's stick would go through that one's wide hat) */ return does === 'furled' && v === 'tiles' ? 'porter' : v; };
const num = (p: Vec): number => Math.abs(Math.round(p.x * 10) * 73 + Math.round(p.z * 10) * 179 + Math.round(p.y) * 1009) % 1e6;

/** The shops and doors of the new house fronts stand in the city. Until they do, nobody haggles before one (they talk there), and nobody goes in at one (they turn round before the wall) */
export const FRONTS = false;
/** cm: only before a front's shop do the buyers stand so far out */ const FRONT = 100;

export function folk({ spots, lines, lit }: Baked = data as unknown as Baked, fronts = FRONTS): People {
  const stands: Stands[] = [], rounds: Goes[] = []; let nth = 0;
  /* (an umbrella is bright; a bag or a pack is of old cloth) */ const looks = (g: number, i = 0, does?: Does): Pick<Stands, 'dye' | 'holding' | 'crowd' | 'wakes'> => { const from = does === 'furled' ? BROLLIES : COATS; return { dye: dye(g, i), holding: rgb(from[(Math.floor(hash2(g, 17) * from.length) + i * 3) % from.length]!, 0.9), crowd: true, wakes: WAKES }; };
  for (const [at, [x, y, z, turn, was, seen, deep = 0, end = 0, eats = 0]] of spots.entries()) {
    const light = lit && { lit: lit.spots[at]! / 100 };
    const kind = was === 2 && deep === FRONT && end === 1 && !fronts ? 3 : was;
    if (kind === 2) {
      const s = num({ x, y, z }), id = `${Math.round(x * 10)}.${Math.round(y)}.${Math.round(z * 10)}`; if (hash2(s, 21) > 0.55 + seen / 180) continue; const t = turn * Math.PI / 180, out = { x: Math.sin(t), z: Math.cos(t) }, many = 1 + Math.floor(hash2(s, 22) * (seen > 30 || eats ? 3 : 2)) , own = hours(s);
      const beside = end ? (Math.abs(end) / 100 + 0.36) * Math.sign(end) : 0, back = end ? 0 : deep / 100 + 0.36;
      if (end !== 1) stands.push({ id: `${id}-keeps`, at: { x: x - out.x * back + out.z * beside, y, z: z - out.z * back - out.x * beside }, facing: t - Math.sign(end) * 0.7, does: eats ? 'pot' : KEEPS[Math.floor(hash2(s, 23) * KEEPS.length)]!, role: 'vendor', voice: voice(s, 0), dry: true, ...looks(s), ...light, ...own });
      for (let i = 0; i < many; i++) { const q = s + 41 + i * 131, o = (i - (many - 1) / 2) * 0.7 + (hash2(q, 1) - 0.5) * 0.14, far = deep / 100 + 0.42 + hash2(q, 2) * 0.22, does: Does = eats ? EATS[i % EATS.length]! : hash2(q, 5) < 0.15 ? 'furled' : BUYS[(Math.floor(hash2(s, 6) * BUYS.length) + i * 3) % BUYS.length]!; stands.push({ id: `${id}-buys${i}`, at: { x: x + out.x * far + out.z * o, y, z: z + out.z * far - out.x * o }, facing: t + Math.PI + (hash2(q, 3) - 0.5) * 0.7, does, role: 'watcher', voice: voice(s, i + 1, does), dry: true, ...looks(s, i + 1, does), ...light, ...own }); }
      continue;
    }
    const rail = kind === 1;
    const s = num({ x, y, z }), id = `${Math.round(x * 10)}.${Math.round(y)}.${Math.round(z * 10)}`;
    const t = turn * Math.PI / 180, left = { x: Math.cos(t), z: -Math.sin(t) }; let k = hash2(s, 1) * SUM; const who = rail ? [{ does: 'rail' as Does, turn: 0 }, ...(hash2(s, 2) < 0.45 ? [{ does: 'rail' as Does, turn: 14 }] : [])] : (kind === 3 ? /* (in turn: two groups under one lamp do not do the same) */ TOGETHER[nth++ % TOGETHER.length]! : GROUPS.find((g) => (k -= g.much) < 0)!).who, own = hours(s);
    who.forEach((w: (typeof GROUPS)[number]['who'][number], i) => { const o = ((who.length - 1) / 2 - i) * -GAP; stands.push({ id: `${id}-${i}`, at: { x: x + left.x * o, y, z: z + left.z * o }, facing: t + w.turn * Math.PI / 180, does: w.does, role: 'watcher', voice: w.old ? 'granny' : voice(s, i, w.does), ...(w.child && { child: true }), dry: true, ...looks(s, i, w.does), ...light, ...own }); });
  }
  for (const [at, [p, seen, inFrom, inTo]] of lines.entries()) {
    const light = lit && { lit: lit.lines[at]! / 100 };
    const from = fronts ? inFrom : 0, to = fronts ? inTo : 0;
    const along = Array.from({ length: p.length / 3 }, (_, i) => ({ x: p[i * 3]!, y: p[i * 3 + 1]!, z: p[i * 3 + 2]! })), mean = along[Math.floor(along.length / 2)]!, s = num(mean), long = along.slice(1).reduce((n, a, i) => n + Math.hypot(a.x - along[i]!.x, a.z - along[i]!.z), 0), last = along.length - 1, /* (by their middle: two ways may begin at one door) */ id = `${Math.round(mean.x * 10)}.${Math.round(mean.y)}.${Math.round(mean.z * 10)}`;
    const many = Math.max(1, Math.round(long / (PER[0] + (PER[1] - PER[0]) * seen / 100)));
    for (let i = 0; i < many; i++) {
      const q = s + i * 131, child = i % 7 === 5, aside = (hash2(q, 1) - 0.5) * 1.1, carries: Does | undefined = child ? 'child runs' : CARRIES[Math.floor(hash2(q, 3) * CARRIES.length)];
      // (each a little beside the middle of the way, but in at the door where it is)
      const own = along.map((a, n) => { if ((n === 0 && from) || (n === last && to)) return a; const b = along[Math.max(0, n - 1)]!, c = along[Math.min(last, n + 1)]!, d = Math.hypot(c.x - b.x, c.z - b.z) || 1; return { x: a.x + (c.z - b.z) / d * aside, y: a.y, z: a.z - (c.x - b.x) / d * aside }; });
      const end = (at: number, door: number): NonNullable<Goes['stops']>[number] => { const a = own[at]!, b = own[at ? at - 1 : 1]!; return door ? { at, secs: 12 + 50 * hash2(q, 6 + at), inside: true, facing: Math.atan2(a.x - b.x, a.z - b.z) } : { at, secs: 2 + 7 * hash2(q, 6 + at), /* (not with their nose to the wall) */ facing: Math.atan2(b.x - a.x, b.z - a.z) }; };
      const mid = Math.floor(last * (0.25 + 0.5 * hash2(q, 5))), waits = !child && mid > 0 && mid < last && hash2(q, 8) < 0.4;
      rounds.push({ id: `${id}-w${i}`, along: own, pace: child ? 2.2 : 0.8 + 0.5 * hash2(q, 2), carries, voice: child ? 'bun' : voice(s, i, carries), ...(child && { child: true }), ...looks(s, i, carries), ...light, stops: [end(0, from), ...(waits ? [{ at: mid, secs: 3 + 6 * hash2(q, 9), facing: hash2(q, 10) * 6.28 }] : []), end(last, to)], ...hours(q) });
    }
  }
  return { stands, rounds };
}
