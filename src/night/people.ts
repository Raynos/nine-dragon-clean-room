// Who is in the night market while it is a place of peace: the stallholders and those who stand and talk, where mission 1 has them (one/crowds.ts), people
// at the food stalls with a bowl, and others who go through. Mrs Fong stands at her lamp post.
import { Color } from 'three/webgpu';
import type { Extra, Game } from '../../pages/one/types';
import type { Vec } from '../core/hook';
import { LIES } from '../kit/wreck-hall';
import { hash2 } from '../core/rng';
import { FloorShade } from '../crowd/floor-shade';
import type { Pose } from '../crowd/poses';
import { SHOPS, SKY } from '../crowd/sky';
import { Things, type Thing } from '../crowd/things';
import { CrowdView, type Live } from '../crowd/view';
import { HER, nightDye, nightRoster } from '../crowd/wardrobe';
import { POST } from '../look/market/market';
import { MARKET } from '../one/crowds';
import { FONG } from '../one/folk';
import { Standing, headed } from '../one/standing';
import { Startle } from '../one/startle';
import { mirrored } from '../town/figures';
import type { StreetVoiceId } from '../town/lines';
import { partsOf } from '../yard/parts';
import { street } from '../zone/people';
import { STALLS, TABLES } from './floor';
import { IceRound, ROUND } from './ice-round';
import { Walker, type Body, type Way } from './walk';

const VOICES: readonly StreetVoiceId[] = ['shop', 'porter', 'granny', 'tiles', 'bun', 'shop', 'skewer', 'porter'], S = 0, N = Math.PI, E = Math.PI / 2, W = -Math.PI / 2;
/** Who stood in the aisle ran from it in mission 1; here nobody stands in the way, and a trader sells what one can wear */
const STAND = [...MARKET.filter((p) => !p.leaves && !(p.holds && p.x > 12) && !(p.x > 9.5 && p.x < 10.5 && p.z > 4)), { x: -3.5, z: 3.3, face: N },
  // she ladles the noodles out, behind her cart. (Where the mother and her child stood in mission 1, he stands and eats)
  { x: 9.35, z: 6.5, face: N },
  // behind the southern stalls, and who buys there. (North of the errand's stool, SPOTS.errand, nobody stands or goes: he comes from there, and the lens after him)
  { x: 0.1, z: 3.25, face: N, holds: true }, { x: 1.95, z: 3.25, face: N, holds: true }, { x: 10.4, z: 3.2, face: N, holds: true }, { x: 2.5, z: 1.4, face: S }, { x: 12.8, z: 1.35, face: S },
  // before the goldfish, the kites, the masks and the shadow play
  { x: -9.3, z: 9.5, face: N, child: true }, { x: -10.4, z: -0.35, face: N }, { x: 17.6, z: 9.2, face: N }, { x: 18.6, z: 10.75, face: S },
  // who buys at the northern stalls, seen from behind down the whole aisle
  { x: -3.9, z: -2.4, face: N }, { x: 3.2, z: -2.4, face: N, holds: true }, { x: 6.75, z: -2.4, face: N }, { x: 9.75, z: -2.4, face: N, holds: true }, { x: 11.75, z: -2.4, face: N }, { x: 12.5, z: -2.35, face: N },
  // behind the fruit counter in the south, and who buys there
  { x: 6.95, z: 3.25, face: N, holds: true }, { x: 6.2, z: 1.35, face: S }, { x: 7.55, z: 1.4, face: S, holds: true }, { x: 9.75, z: 1.35, face: S },
];
/** who rests on his way does it at a counter, never in the middle: a lane of 3 m through the aisle stays free of whoever stands.
 *  the ways through: the aisle, before the shops, the lane between them, the passages. Free of the stalls, the pillars and what stands about */
export const WAYS: readonly (Way & { holds?: readonly Thing[] })[] = [
  { stops: [[-14.6, 0.5, 5, W], [-5.6, 0.4], [-3.4, -1.9, 5, N], [5.1, -1.7], [9.2, -2.3, 7, N]], rests: 'fold' },
  { stops: [[9.3, 1.1, 6, S], [7.2, 0.6], [4.95, 1], [4.95, 3.5], [7.5, 4.4, 8, S], [9.3, 3.7], [13.2, 4], [13.3, 8.6], [15.6, 10], [21.4, 10, 6, E]], rests: 'hip' },
  { stops: [[-12.6, 10.4, 5, W], [-5.4, 10.3], [-3.6, 8.6], [-3.4, 4.3], [0.2, 4.6, 8, S], [-1.75, 4], [-1.75, 0.6], [1.2, 1.1, 5, S]], rests: 'behind' },
  { stops: [[-13.8, 0.6, 4, W], [-5.4, 0.6], [4.4, -0.3], [8.6, 1.1, 5, S]], holds: ['pack'], pace: 1.2, rests: 'strap' },
  { stops: [[21, 9.9, 5, E], [15.8, 9.9], [13.25, 8.4], [13.1, 4], [10.9, 3.9], [4.95, 3.7], [4.95, 0.6], [2.9, -2.3, 7, N], [-2.6, -2.2, 5, N]], holds: ['bag'], rests: 'bag' },
  { stops: [[-1.8, 3.8, 6, S], [-1.75, 0.6], [1.5, 1.15, 6, S], [4.95, 0.7], [4.95, 3.3, 5, S]], rests: 'phone', holds: ['phone'], pace: 0.9 },
  { stops: [[-12.2, 10.4, 6, W], [-5.6, 10.3], [-3.8, 9], [-3.4, 4.3], [-1.8, 3.8], [-1.75, 0.6], [-1.8, -1.6, 6, N], [6.3, -1.9, 6, N]], rests: 'pockets' },
  // up and down the aisle
  { stops: [[11.4, 1.1, 4, S], [7.6, -0.3], [2.1, -0.9], [-2.4, -2.1, 5, N], [3.4, 0.3], [8.8, -0.7]], holds: ['bag'], rests: 'bag', pace: 0.85 },
  { stops: [[-2.6, 1.05, 3, S], [4.4, 0.4], [10.8, -2.1, 6, N], [5.2, -1.1]], rests: 'behind' },
  { stops: [[8.5, 1.1, 5, S], [8.3, -2.1, 5, N], [6.8, -0.9], [0.4, 1.1, 4, S]], holds: ['pack'], rests: 'strap' },
];
/** who sits and eats, on the stools before the dumplings (look/catalogue/market-props.ts, STANDS); and who eats standing */
export const EATS: readonly { at: readonly [number, number]; face: number; seat?: number; pose: Pose; holds: readonly Thing[] }[] = [
  { at: [10.9, 5.1], face: 0.35, seat: 0.45, pose: 'eat', holds: ['bowl', 'sticks'] }, { at: [11.75, 5.25], face: -0.4, seat: 0.45, pose: 'eat', holds: ['bowl', 'sticks'] }, { at: [12.75, 5.35], face: -0.6, pose: 'eat', holds: ['bowl', 'sticks'] },
];

/** On the great floor round the hall, in the city's metres: along the gorge, through the long hall in the south, round the lanterns in the middle, past the kitchens, and across from street to street */
export const STREETS: readonly (Way & { holds?: readonly Thing[] })[] = [
  { stops: [[-25.4, 90], [-25.2, 111], [-25.2, 122.8, 6, W], [-25.2, 133], [-20.6, 138], [-15, 132], [-14.6, 116], [-14.6, 98], [-21, 90]], ring: true, rests: 'behind' },
  { stops: [[-22, 140.6, 6, S], [-15.4, 136.2], [-11.5, 133.4], [-5, 137], [2, 136.8], [9, 140.8, 7, S], [17, 140.8, 5, S], [24.6, 139], [26, 131], [17, 129.4, 5, N], [15.4, 129.6]], holds: ['bag'], rests: 'bag' },
  { stops: [[1, 108.4], [6, 111.4], [5.4, 117], [1, 119.2], [-3.6, 117.2], [-4, 111.4]], ring: true, pace: 0.8, rests: 'fold' },
  { stops: [[26, 97.4], [27.2, 106, 7, E], [26.8, 119.4, 6, E], [23.4, 124.4], [16, 118], [14.6, 110], [15.8, 98.4], [22.4, 97.4]], ring: true, rests: 'hip' },
  { stops: [[1, 101], [2.6, 106.6], [-7, 105.6], [-16, 104], [-25.2, 102.8, 8, W], [-25.2, 106, 6, W]], holds: ['pack'], rests: 'strap' },
  { stops: [[27, 90.6], [25.8, 108.6], [16, 123], [5, 126.4], [-6, 126.4], [-16, 124], [-25.2, 119.5, 6, W]], holds: ['pack'], pace: 1.25, rests: 'strap' },
  { stops: [[-22.6, 100.4], [-22.8, 128], [-15.2, 129.8, 6, E], [-15, 126.5, 5, E]], rests: 'pockets' },
  { stops: [[25.8, 134], [27, 140.8, 6, E], [18.4, 137.4], [10.8, 140.8, 6, S], [4, 131], [14, 129.4, 6, N]], rests: 'phone', holds: ['phone'], pace: 0.9 },
];
/** who sells at every stall there but each third, and who sits at the round tables: x, z, facing, the city's metres */
export const SELLERS: readonly (readonly [number, number, number])[] = STALLS.filter((_, i) => i % 3 !== 1).map(([x, z, turn]) => { const a = turn * Math.PI / 180; return [x - Math.sin(a) * 0.55, z - Math.cos(a) * 0.55, a]; });
export const DINERS: readonly (readonly [number, number, number])[] = TABLES.flatMap(([x, z], i) => [0, 1, 2, 3].filter((k) => (k + i) % 4 < 2 - i % 2).map((k) => { const a = k * Math.PI / 2 + x, c = Math.cos(a), d = Math.sin(a); return [x + c * 0.92, z + d * 0.92, Math.atan2(-c, -d)] as const; }));

class One implements Live {
  readonly who: Live['who']; readonly pos: Vec; readonly vel: Vec = { x: 0, y: 0, z: 0 }; facing = 0; doing: Live['doing'] = 'stand'; look: Vec | null = null; far = 0; readonly idle = true; act: Live['act'] = null; wears?: Live['wears']; job: Live['job'] = null; seat?: number; pose: Pose | null = null; holds: readonly Thing[] = [];
  constructor(id: string, seed: number, voice: StreetVoiceId, child = false) { this.who = { id, role: 'watcher', kind: child ? 'child' : undefined, voice, seed, pace: 0, stops: [], walks: [] }; this.pos = { x: 0, y: 0, z: 0 }; }
}
/** he is looked at by whoever he comes so near to (m), for a while, now and then */
const NOTICED = 2.4, /** m before him, the way the lens looks */ AHEAD = [1.6, 3, 4.6];
/** who buys in a light robe, so that not all of them are as dark as the stone behind: by where they stand, and one who goes up and down */
const dyed = (coat: number, trim: number, legs: number): NonNullable<Live['wears']> => { const c = (h: number): [number, number, number] => new Color(h).toArray() as [number, number, number]; return { coat: c(coat), trim: c(trim), legs: c(legs) }; };
const SAND = dyed(0xb6a080, 0x7a5a3c, 0x3c3630), SEA = dyed(0x648a83, 0xb6a080, 0x2e3638), LIGHT: readonly (readonly [number, number, NonNullable<Live['wears']>])[] = [[3.2, -2.4, SAND], [6.75, -2.4, SEA], [12.5, -2.35, SAND], [2.5, 1.4, SEA], [7.55, 1.4, SAND]], LIGHT_WALKS: Readonly<Record<number, NonNullable<Live['wears']>>> = { 1: SEA, 8: SAND };

/** a story has Mrs Fong for itself just now, on the same spot: then this one is not to be seen */
export const AWAY = { fong: false };

/** `at`: where the hall's zero lies, if not at 0. Who goes where is reckoned in the hall's own metres, and only what is drawn stands in the city's */
export async function people(game: Game, at: Vec = { x: 0, y: 0, z: 0 }): Promise<Extra & { readonly round: IceRound }> {
  const view = new CrowdView(game.scene, game.camera, { bodies: 16, roster: nightRoster(24).filter((o) => o.key !== HER), most: 40, dye: nightDye, night: true, shade: new FloorShade(), things: new Things(64), layer: 1 });
  // (the numbers they go by in MARKET change when some are left out)
  const place = new Map(STAND.map((p, i) => [MARKET.indexOf(p as (typeof MARKET)[number]), i])), calm = new Startle(STAND.map((p) => ({ ...p, with: p.with === undefined ? undefined : place.get(p.with), pulls: p.pulls === undefined ? undefined : place.get(p.pulls) })));
  const stand = STAND.map((p, i) => new One(`night/${i}`, 830 + i * 11, p.pulls === undefined ? VOICES[i % VOICES.length] : 'shop', p.child));
  const goes = WAYS.map((way, i) => new Walker(way, 1210 + i * 17)), walk = WAYS.map((_, i) => new One(`night/goes/${i}`, 1210 + i * 17, VOICES[(i * 3 + 1) % VOICES.length]));
  const eat = EATS.map((e, i) => { const o = new One(`night/eats/${i}`, 1400 + i * 13, VOICES[(i * 2 + 3) % VOICES.length]); Object.assign(o.pos, { x: at.x + e.at[0], y: at.y, z: at.z + e.at[1] }); o.facing = e.face; o.pose = e.pose; o.holds = e.holds; o.seat = e.seat; if (e.seat) o.job = 'sit'; return o; });
  /** they serve: noodles out of the pot, tea by the bowl */ const serves = new Map(([[9.35, 6.5, 'pot', ['pan', 'ladle']], [5.55, 8.9, 'bowl', ['bowl']]] as const).map(([x, z, pose, holds]) => [STAND.findIndex((q) => q.x === x && q.z === z), { pose, holds }]));
  for (const [i, { holds }] of serves) stand[i].holds = holds;
  // the great floor's: they stand and sit where they are, and walk ways of their own, which the ice does not cross
  const by = LIES, own = (id: string, i: number): One => { const o = new One(`night/${id}/${i}`, 1600 + i * 19 + id.length * 7, VOICES[(i * 5 + 2) % VOICES.length]); o.pos.y = at.y; return o; };
  const sells = SELLERS.map(([x, z, facing], i) => { const o = own('sells', i); o.pos.x = at.x + x - by.x; o.pos.z = at.z + z - by.z; o.facing = facing; o.pose = i % 3 ? 'behind' : 'fold'; return o; }), dines = DINERS.map(([x, z, facing], i) => { const o = own('dines', i); o.pos.x = at.x + x - by.x; o.pos.z = at.z + z - by.z; o.facing = facing; o.pose = 'eat'; o.holds = ['bowl', 'sticks']; o.seat = 0.46; o.job = 'sit'; return o; });
  const roams = STREETS.map((way, i) => new Walker({ ...way, stops: way.stops.map(([x, z, ...how]) => [x - by.x, z - by.z, ...how] as const) }, 2210 + i * 23)), roam = STREETS.map((_, i) => own('roams', i));
  const all = [...stand, ...walk, ...eat, ...sells, ...dines, ...roam], lamp = { x: POST.x - 0.75, z: POST.z + 0.35 }, eats = EATS.map((e) => ({ x: e.at[0], z: e.at[1] })); for (const p of [...stand, ...walk]) p.pos.y = at.y; await view.make();
  const fong = new Standing(game.scene, FONG, { x: at.x + lamp.x, z: at.z + lamp.z, y: at.y, facing: W }, { parts: await partsOf(FONG, 'npc', true) }); await headed(fong.body, 'mrs-fong', false, false); game.light.edge?.on(fong.body.group); fong.looks = () => { const { pos } = game.hero; return Math.hypot(pos.x - at.x - lamp.x, pos.y - at.y, pos.z - at.z - lamp.z) < 6 ? pos : null; };
  /** the fishmonger, before his counter */ const fish = STAND.findIndex((q) => q.x === 0.35 && q.z === 5.9), ID = 'ice-round', round = new IceRound(goes, (what, q) => { game.sound(what === 'bell' ? 'bell' : 'clack', { x: at.x + q.x, y: at.y + 1.1, z: at.z + q.z }); });
  /** other things may happen in the city again (nobody ticks a crowd that sleeps, so it must not keep the street to itself) */ const frees = (): void => { if (street.event === ID) street.event = null; };
  for (const [x, z, wears] of LIGHT) { const i = STAND.findIndex((q) => q.x === x && q.z === z); if (i >= 0) stand[i].wears = wears; } for (const [i, wears] of Object.entries(LIGHT_WALKS)) walk[Number(i)].wears = wears;
  let clock = 0;
  const step = (dt: number): void => {
    clock += dt; const { pos } = game.hero, him = { x: pos.x - at.x, y: pos.y - at.y, z: pos.z - at.z }, eyes = { x: pos.x, y: pos.y + 1.5, z: pos.z }; calm.tick(dt, him); calm.t = -1;
    stand.forEach((p, i) => { const s = calm.people[i]; p.pos.x = at.x + s.x; p.pos.z = at.z + s.z; p.facing = s.facing; p.pose = (i === fish ? round.keeper : null) ?? serves.get(i)?.pose ?? talks(i, clock) ?? s.pose; });
    round.tick(dt, Math.abs(him.y) < 2.5 ? him : { x: 1e3, z: 0 }, street.event === null); if (round.on) street.event ??= ID; else frees(); const now = round.walkers();
    const others = [...calm.people, ...eats, ...now, ...(round.at ? [round.at] : []), lamp], { position: eye } = game.camera, lens: Body[] = [0.35, 0.6, 0.85].map((k) => ({ x: him.x + (eye.x - pos.x) * k, z: him.z + (eye.z - pos.z) * k }));
    // (and nobody's back fills the picture close before him)
    const off = Math.hypot(pos.x - eye.x, pos.z - eye.z) || 1; for (const d of AHEAD) lens.push({ x: him.x + (pos.x - eye.x) / off * d, z: him.z + (pos.z - eye.z) / off * d, room: 0.95 });
    now.forEach((g, i) => { g.tick(dt, others, him, round.stays(i) ? [] : lens); const p = walk[i]; p.pos.x = at.x + g.x; p.pos.z = at.z + g.z; p.vel.x = g.vx; p.vel.z = g.vz; p.facing = g.facing; const goesOn = Math.hypot(g.vx, g.vz) > 0.15; p.doing = goesOn ? 'walk' : 'stand'; p.holds = WAYS[i].holds ?? []; p.pose = goesOn ? (p.holds.includes('pack') ? 'strap' : p.holds.includes('bag') ? 'bag' : null) : WAYS[i].rests ?? 'fold'; const d = round.does(i, goesOn); if (d) { p.pose = d.pose; p.holds = d.holds; } });
    roams.forEach((g, i) => { g.tick(dt, roams, him, lens); const p = roam[i], goesOn = Math.hypot(g.vx, g.vz) > 0.15; p.pos.x = at.x + g.x; p.pos.z = at.z + g.z; p.vel.x = g.vx; p.vel.z = g.vz; p.facing = g.facing; p.doing = goesOn ? 'walk' : 'stand'; p.holds = STREETS[i].holds ?? []; p.pose = goesOn ? null : STREETS[i].rests ?? null; });
    const there = round.at, sees = there && { x: at.x + there.x, y: at.y + 0.4, z: at.z + there.z };
    for (const p of all) p.look = sees && Math.hypot(p.pos.x - sees.x, p.pos.z - sees.z) < ROUND.looks ? sees : Math.hypot(p.pos.x - pos.x, p.pos.y - pos.y, p.pos.z - pos.z) < NOTICED && Math.sin(clock * 0.5 + p.who.seed) > -0.2 ? eyes : null;
    fong.tick(dt);
  };
  /** two who stand together have the word by turns */
  const talks = (i: number, t: number): Pose | null => { const w = calm.places[i].with; return w === undefined ? null : Math.floor(t / (4.5 + 2 * hash2(Math.min(i, w), 41)) + (i < w ? 0 : 1)) % 2 ? 'talk' : 'listen'; };
  step(0.001);
  return {
    /** for whoever plays it by keys or takes a picture of it */ round,
    tick: step, nearest: () => { const { pos } = game.hero; let d = Infinity; for (const p of all) d = Math.min(d, Math.hypot(p.pos.x - pos.x, p.pos.y - pos.y, p.pos.z - pos.z)); return d; },
    draw(dt) { mirrored.value = 0; SHOPS.much.value = 0; SKY.much.value = 0.35; view.draw(dt, clock, game.camera.position, all, null); fong.draw(dt); fong.body.group.visible = !AWAY.fong; },
    sleeps(yes) { view.group.visible = fong.body.group.visible = !yes; if (yes) frees(); },
    stop() { frees(); game.scene.remove(view.group); fong.stop(); },
  };
}
