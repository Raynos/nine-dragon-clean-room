// Mission 19, step 1 before the train (missions/m16-m20.md, M19, "Downhill" and talk A): by Kang's door, which has stood without a house since mission 7 (../m7/set.ts), on the
// morning Engine 3 has stopped. Shing's gift from mission 13 still has its face to the wall, whichever it was. Fei says who has agreed, and under two of her lines go four
// quick pictures of others who get ready: they stand in four rooms of their own (rooms19.ts). Then he pulls the gold band off, and it goes on.
//
// Metres of that door (../m7/where.ts, FRAMED): z out of it to whoever knocks, x to the rail over the gorge, y 0 the paving.
import * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Mark, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { dice } from '../../look/stand/street';
import { FEI } from '../fei';
import { RAIL_KING } from '../m2/folk';
import { Cast } from '../m4/cast';
import { WU_ROLE } from '../m5-folk';
import type { Solid } from '../../core/place';
import { block } from '../../kit/grey';
import { chat } from '../m7/talk';
import { FRAMED } from '../m7/where';
import type { Goes } from '../plain';
import { shot } from '../standing';
import { board } from './boards';
import type { Rooms19 } from './rooms19';

const PI = Math.PI, V = (x: number, y: number, z: number): Vec => ({ x, y, z });
export const PLAN = {
  /** all four stand along the rail and look out over it */ him: V(2.45, 0, 23.7), fei: V(2.55, 0, 25), wu: V(2.5, 0, 22.4), king: V(2.3, 0, 21.2),
  /** where the gift leans, against the wall of the house beside the frame; how high its band is, and how near one comes to take it */ gift: V(-2.95, 0, 21.1), band: 1.12, near: 1.9,
  /** the way there from the rail: round the shut door, between its frame and the plants */ round: V(-1.4, 0, 23.1),
  /** a picture changes after so long (s) */ each: 1.9,
} as const;
export const PLAN_MARKS: Readonly<Record<string, Mark>> = { start: { at: V(PLAN.him.x, 0.05, PLAN.him.z), facing: PI / 2 }, gift: { at: V(PLAN.gift.x + 1.5, 0.05, PLAN.gift.z), facing: -PI / 2 } };
/** nobody walks through it */
export const GIFT_STANDS: Solid = block(PLAN.gift.x - 0.7, PLAN.gift.x + 0.14, 0, 1.9, PLAN.gift.z - 1.3, PLAN.gift.z + 1.3);
export const GIFTS = ['door', 'kang', 'nothing'] as const;

/** the gold band he puts on everything */
export function band(long = 1.7): THREE.Mesh {
  const b = board(long, 0.17, 420, (g, W, H) => {
    const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#f0cf7a'); s.addColorStop(0.5, '#c8962f'); s.addColorStop(1, '#8a5f17'); g.fillStyle = s; g.fillRect(0, 0, W, H);
    g.fillStyle = '#5a0f0c'; g.font = `700 ${Math.round(H * 0.56)}px Georgia, "Times New Roman", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LOVE FROM UNCLE SHING', W / 2, H * 0.54, W * 0.94);
  }, { roughness: 0.4, metalness: 0.25, side: THREE.DoubleSide }); b.name = 'the gold band'; b.castShadow = true; return b;
}
/** Shing's gift, seen from behind: a painted hoarding, a wreath taller than the door frame, or a big empty box. One of the three shows. Its back looks to +x */
export class Gift {
  readonly group = new THREE.Group(); private readonly band = band();
  constructor() {
    const mat = (color: number, roughness = 0.9): THREE.Material => new THREE.MeshStandardNodeMaterial({ color, roughness }), wood = mat(0x6f5233, 0.85), raw = mat(0x9a7a4e), card = mat(0x8a6a42, 0.95), leaf = mat(0x26402a), pale = mat(0xcfc6ae), all = new THREE.Group();
    const put = (g: THREE.Group, geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, turn = 0): THREE.Mesh => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.z = turn; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    const named = (n: (typeof GIFTS)[number]): THREE.Group => { const g = new THREE.Group(); g.name = n; g.visible = false; all.add(g); return g; }, box = (x: number, y: number, z: number): THREE.BufferGeometry => new THREE.BoxGeometry(x, y, z);
    const a = named('door'); put(a, box(2.7, 2.05, 0.03), raw, 0, 1.05, 0.05); for (const y of [0.25, 1.05, 1.85]) put(a, box(2.7, 0.09, 0.05), wood, 0, y, 0); for (const x of [-1.25, 0, 1.25]) put(a, box(0.09, 2.05, 0.04), wood, x, 1.05, 0.01); put(a, box(0.08, 2, 0.04), wood, 0.62, 1.05, -0.005, 0.62); a.rotation.x = 0.13;
    const b = named('kang'), r = dice(77); put(b, new THREE.TorusGeometry(1.12, 0.2, 10, 40), leaf, 0, 1.62, 0.04).scale.z = 0.5;
    for (let i = 0; i < 70; i++) { const t = r() * 2 * PI, q = 1.12 + (r() - 0.5) * 0.34; put(b, new THREE.ConeGeometry(0.05, 0.26, 5), leaf, Math.cos(t) * q, 1.62 + Math.sin(t) * q, 0.02 - 0.05 * r(), t + 1 + r()); if (i % 3 === 0) put(b, new THREE.SphereGeometry(0.055, 8, 6), pale, Math.cos(t) * 1.36, 1.62 + Math.sin(t) * 1.36, 0.1); }
    for (const k of [-1, 1]) put(b, box(0.05, 2.7, 0.05), wood, k * 0.55, 1.3, -0.07, k * 0.16); put(b, box(1.7, 0.06, 0.05), wood, 0, 1.12, -0.06); b.rotation.x = 0.1;
    const c = named('nothing'); put(c, box(1.7, 1.6, 0.9), card, 0, 0.8, 0.35); for (const x of [-0.84, 0.84]) put(c, box(0.05, 1.6, 0.92), wood, x, 0.8, 0.35); for (const y of [0.03, 1.57]) put(c, box(1.72, 0.06, 0.92), wood, 0, y, 0.35);
    this.band.position.set(0, PLAN.band, -0.13); this.band.rotation.y = PI; all.add(this.band); /* (made with its back to -z) */ all.rotation.y = -PI / 2; this.group.add(all); this.group.position.set(PLAN.gift.x, 0, PLAN.gift.z); this.group.name = "Shing's gift";
  }
  /** `which`: what he asked for in mission 13 */
  shows(which: string | null | undefined, banded: boolean): void { const is = (GIFTS as readonly string[]).includes(which ?? '') ? which : 'door'; this.group.traverse((o) => { if ((GIFTS as readonly string[]).includes(o.name)) o.visible = o.name === is; }); this.band.visible = banded; }
}

/** which of the four pictures is up during these words: two under each of the two lines */
export const pictureAt = (line: string | null, since: number): number => (line === 'top' ? (since < PLAN.each ? 0 : 1) : line === 'gao' ? (since < PLAN.each ? 2 : 3) : -1);

/** the four at the rail: made while nobody looks */
export function atRail(game: Game): { fei: ReturnType<Cast['put']>; wu: ReturnType<Cast['put']>; king: ReturnType<Cast['put']> } {
  const c = Cast.in(game), { fei, wu, king } = PLAN; return { fei: c.put('fei', FEI, { ...fei, facing: PI / 2 + 0.5 }), wu: c.put('foreman-wu', WU_ROLE, { ...wu, facing: PI / 2 - 0.3 }), king: c.put('rail-king', RAIL_KING, { ...king, facing: PI / 2 }) };
}

/** the talk with its pictures, and the band. He leaves with the Rail King and Foreman Wu: the next beat is the train */
export const plan = (gift: Gift, rooms: Rooms19): Beat => ({ game, fresh }) => {
  const { hero } = game; if (fresh || Math.hypot(hero.pos.x - PLAN.him.x, hero.pos.z - PLAN.him.z) > 6) game.put('start'); const { fei, wu, king } = atRail(game); gift.shows(game.chose('m13/gift'), true);
  const talk: Playing = chat(game, 'plan', { in: 'm19', who: { fei, 'foreman-wu': wu, 'rail-king': king } }), at = V(PLAN.gift.x, PLAN.band, PLAN.gift.z); let line: string | null = null, since = 0, free = false, off = -1;
  const over = (): void => { free = true; rooms.shows(-1); talk.stop(); /* (they go on ahead, to the train) */ wu.goes(2.4, 15.5, PI, 1.3); king.goes(2.2, 14.6, PI, 1.3); fei.looks = () => V(12, -9, 27); }, pull = (): void => { if (off >= 0) return; off = 0; gift.shows(game.chose('m13/gift'), false); game.sound('cloth', at); };
  const near = (): boolean => Math.hypot(hero.pos.x - at.x, hero.pos.z - at.z) < PLAN.near;
  const playing: Goes & { readonly todo: { text: string; at: Vec } | null } = {
    get hands() { return free && off < 0 ? 'walk' as const : 'none' as const; }, get to() { return free && off < 0 ? (hero.pos.x > -1 ? PLAN.round : at) : null; }, get todo() { return free && off < 0 ? { text: "Go to Shing's gift", at } : null; },
    use: () => (free && off < 0 && near() ? { at, word: 'Pull the band off', press: pull } : null), skip() { if (!free) talk.skip?.(); else { pull(); off = 9; } },
    tick(dt) { since += dt; if (game.line !== line) { line = game.line; since = 0; } if (!free) { rooms.shows(pictureAt(line, since)); if (talk.tick(dt) === 'done') over(); return 'on'; } if (off >= 0) off += dt; return off > 1.3 ? 'done' : 'on'; },
    draw(dt, k) { if (!free) talk.draw?.(dt, k); rooms.draw(dt); },
    lens(dt): Lens | null {
      if (free) return null; const p = pictureAt(line, since); if (p >= 0) return rooms.lens(p, since % PLAN.each, (q) => FRAMED.from(q));
      // (nobody says whose six streets they are: they look out over the rail)
      if (line === null) return shot(V(-0.6, 2.5, 25.9), V(3.4, 1.1, 22.6), 52); if (line === 'except' && since > 2.2) return shot(V(0.6, 2.3, 22.9), V(9, -2.2, 26), 50); return talk.lens?.(dt) ?? null;
    },
    stop() { talk.stop(); rooms.shows(-1); },
  };
  return playing;
};
