// In the real city, with the men a mission sends and its ways: the hero stands two flights below them and two flights above, as in mission 3 on the stair under Red Door, where the last man stayed up there and the
// fight had no end (26 December 2026). Whatever stands between them, after a while the man is at him or the fight goes on without him (src/foes/reach.ts).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import now from '../../pages/city/now.json';
import places from '../../pages/city/places.json';
import { Physics } from '../../src/core/physics';
import { Place, type Solid } from '../../src/core/place';
import { cellMid } from '../../src/core/space';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import { builtCity, type Packed } from '../../src/page/city-file';
import { placed } from '../../src/zone/city/bake';
import { bodyOf, type Row } from '../../src/zone/city/bodies';
import { CARDS, EVERY, spread } from '../../src/zone/city/district';
import { unpackLand } from '../../src/zone/city/land';
import type { Shapes } from '../../src/zone/city/shapes';
import { undress } from '../../src/zone/city/undress';
import { solids as foot, walks } from '../../src/districts/new-tower/foot';

import { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import type { Foe } from '../../src/foes/foe';
import { send } from '../../src/foes/kinds';
import type { Nav } from '../../src/foes/nav';
import { REACH } from '../../src/foes/reach';
import { MEN } from '../../src/one/m10/street';
import { POSTS } from '../../src/one/m13/falls';
import { YARD } from '../../src/one/m13/where';
import { LANDING } from '../../src/one/m3/landing';
import { HEAP } from '../../src/one/m7/where';
import { HOLE } from '../../src/one/m5-where';
import { NOON } from '../../src/one/m8/where';
import { WARD_AT } from '../../src/one/m14/where';
import { GATE_AT } from '../../src/one/m9/where';
import { all as net } from '../zone/follows';
import { KitPad } from '../../src/kit/pad';

const DIR = '.vite/films', film = existsSync(DIR) ? readdirSync(DIR).find((f) => f.startsWith(`${now.city}-`) && f.endsWith('.city.gz')) : undefined;
const BODIES = import.meta.glob<readonly Row[]>('../../src/zone/city/bodies/*/*.json', { eager: true, import: 'default' });

const at = ([x, z]: readonly [number, number] | readonly number[], d: { to(x: number, y: number, z: number): Vec }, y = 0.05): Vec => d.to(x!, y, z!);
/** eight mission fights: the mission, whom it sends, and where he stands */
const FIGHTS: readonly (readonly [string, string, Vec])[] = [
  ['mission 3, the stair under Red Door', 'docker', LANDING.to(0.6, 0.05, -3.1)], ['mission 7, the heap', 'baton', { ...HEAP.at, y: HEAP.at.y + 0.05 }], ['mission 9, the gate', 'baton', { ...GATE_AT.at, y: GATE_AT.at.y + 0.05 }],
  ['mission 5, the hole', 'baton', { ...HOLE.at, y: HOLE.at.y + 0.05 }], ['mission 14, the ward', 'baton', { ...WARD_AT.at, y: WARD_AT.at.y + 0.05 }], ['mission 20, the noon terrace', 'baton', { ...NOON.at, y: NOON.at.y + 0.05 }], ['mission 10, the street before the gate', 'torch', { ...MEN[0]! }], ['mission 13, the falls', 'baton', at(POSTS[0]!, YARD)],
];
/** there the city has no floor of the ways two flights above */
const ONLY_UNDER = ['mission 5, the hole', 'mission 14, the ward'];
const dist = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), says = (p: Vec): string => [p.x, p.y, p.z].map((v) => v.toFixed(1)).join(' ');
/** the floor of the ways nearest under or over him, two flights off (4 to 8 m), as far as 14 m to a side */
function floorOff(p: Vec, side: 1 | -1): Vec | null {
  let best: Vec | null = null, far = Infinity; for (let dx = -14; dx <= 14; dx += 1) for (let dz = -14; dz <= 14; dz += 1) for (const dy of [5.7, 4.6, 6.8]) { const q = net.nearest({ x: p.x + dx, y: p.y + side * dy, z: p.z + dz }, 0.9); if (!q || (q.y - p.y) * side < 4 || (q.y - p.y) * side > 8) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < far) { far = d; best = q; } }
  return best;
}
describe.skipIf(!film)('a man out of reach, in the real city', () => {
  const SHAPES = import.meta.glob<Shapes>('../../src/districts/*/shapes.ts', { import: 'shapes' }), FLOORS = import.meta.glob<{ floors(): Solid[] }>('../../src/districts/*/floors.ts'), AWAY = 32;
  /** all that is solid in the city, read once for all of them: its blocks, what each district sets in, and the bodies. (Of it only what stands within AWAY of a place is taken: whole columns of the city took four minutes) */ let all: Solid[] = []; const land = film ? unpackLand(new Uint8Array(gunzipSync(readFileSync(`src/zone/city/land/${now.city}.land`))).buffer) : [];
  beforeAll(async () => {
    const file = JSON.parse(gunzipSync(readFileSync(`${DIR}/${film}`)).toString()) as Packed; undress(file, EVERY); all = [...builtCity(file, places as never).geo.solids as Solid[], ...Object.entries(BODIES).filter(([f]) => f.includes(`/${now.city}/`)).flatMap(([, rows]) => rows.map(bodyOf))];
    /* (only the districts within 40 m of a railing: all of them took over two minutes on a full machine) */ const near = (b: { min: { x: number; y: number; z: number }; max: { x: number; y: number; z: number } }): boolean => FIGHTS.some(([, , { x, y, z }]) => x > b.min.x - 40 && x < b.max.x + 40 && y > b.min.y - 40 && y < b.max.y + 40 && z > b.min.z - 40 && z < b.max.z + 40);
    for (const { id, open, box } of EVERY) if (open && near(box)) { const made = (await SHAPES[`../../src/districts/${id}/shapes.ts`]?.())?.({ phone: false }); all.push(.../* (it has no floors.ts, and without its railings he walked off the bridge beside the Sunken Court) */ id === 'new-tower' ? foot(true, walks()).filter((b) => !b.edge) : [], ...(await FLOORS[`../../src/districts/${id}/floors.ts`]?.())?.floors() ?? [], ...made ? placed(made) : []); }
  }, 300_000);

  const until = 100, trace = !!process.env.TRACE;
  async function play(kind: string, man: Vec, him: Vec, rule = true): Promise<{ foe: Foe; end: string; secs: number; said: string[] }> {
    const close = (x: number, y: number, z: number, hx: number, hy: number, hz: number): boolean => [man, him].some((p) => Math.abs(p.x - x) < hx + AWAY && Math.abs(p.y - y) < hy + AWAY && Math.abs(p.z - z) < hz + AWAY), phys = await Physics.create();
    const place = new Place(phys, { solids: all.filter((b) => { const { hx, hy, hz } = spread(b); return close(b.x, b.y, b.z, hx, hy, hz); }), anchors: [], updrafts: [], labels: [], spawn: { ...him } }), half = M.cellSize / 2; for (const [id, tris] of land) { const { x, y, z } = cellMid(id); if (close(x, y, z, half, half, half)) phys.addStatic([], tris); } phys.step(); phys.refreshQueries();
    const hero = new Climber(place, { ...him, y: him.y + 0.1 }, 0), look = { yaw: Math.atan2(man.x - him.x, man.z - him.z) + Math.PI, pitch: 0 }, pad = new KitPad(), said: string[] = [], log = vi.spyOn(console, 'info').mockImplementation((s: string) => { said.push(s); });
    const fight = new Fight({ place, hero, level: 8, seed: 'reach', nav: net as Nav }); if (!rule) (fight as unknown as { reach: { tick(): void } }).reach.tick = () => undefined; const foe = send(fight, kind, 8, man, { committed: true }); foe.wake(); let t = 0, end = 'nobody comes', struck = false, there = 0; fight.on((e) => { if (e.type === 'hurt') struck = true; });
    for (; t < until; t += M.tick) { fight.fighter.hp = fight.fighter.maxHp; if (dist(hero.pos, him) > 2) hero.teleport({ ...him, y: him.y + 0.05 }, 0); fight.tick(pad, look); if (!foe.alive || foe.gone) { end = 'he is out of it'; break; } if (dist(foe.pos, hero.pos) < 3 && Math.abs(foe.pos.y - hero.pos.y) < 1.5) { end = 'he is there'; break; } there = foe.seeks === 'there' && fight.clear(foe.chest, { ...hero.pos, y: hero.pos.y + 1.2 }) ? there + M.tick : 0; if (struck || there > 15) { end = 'he fights him from where he is, and they see each other'; break; } if (trace && Math.round(t * 60) % 300 === 0) said.push(`(${t.toFixed(0)} s ${says(foe.pos)} ${foe.st} ${foe.seeks} ${foe.wayLeft.toFixed(1)})`); }
    log.mockRestore(); console.log(`CITY ${kind} from ${says(man)}, the hero at ${says(him)}${rule ? '' : ', without the rule'}: ${end} after ${t.toFixed(0)} s${said.length ? ` | ${said.join(' | ')}` : ''}`); return { foe, end, secs: t, said };
  }
  for (const [name, kind, man] of FIGHTS) for (const [side, word] of [[-1, 'below'], [1, 'above']] as const) if (side < 0 || !ONLY_UNDER.includes(name)) it(`${name}: the hero two flights ${word}`, async () => {
    const him = floorOff(man, side); expect(him, 'a floor for him to stand on').not.toBeNull(); expect((await play(kind, man, him!)).end).not.toBe('nobody comes');
  }, 240_000);
  /* (as the walk by finger had it: the man between the two flights, 1.2 m over the lower one, the hero two flights down) */ const HIM = { x: 142.2, y: 183.5, z: 19.6 }, EDGE = { x: 138.79, y: 188.3, z: 21.86 };
  it('mission 3 as it happened: without the rule nobody comes', async () => { expect((await play('docker', EDGE, HIM, false)).end).toBe('nobody comes'); }, 240_000);
  it('and with it he is there', async () => { const r = await play('docker', EDGE, HIM); expect(r.end).toBe('he is there'); expect(r.said.length).toBeGreaterThan(0); }, 240_000);
});
