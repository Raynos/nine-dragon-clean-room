// C8 (`film` in index.ts): outside, under the night shutter. He is out with a child at each side, Kang has the steel on his back, and she takes at its edge
// what the bar cannot. Three clicks, his line, and the bar goes. Then from across the canyon the block falls (across.ts), and it is quiet, and black.
import type { Matrix4 } from 'three/webgpu';
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { Shape } from '../../look/parts/shape';
import { across, AHEAD, type Across } from './across';
import type { Residents } from '../residents';
import type { Standing } from '../standing';
import { Cast } from './cast';
import type { HeroState } from '../../hero/state';
import { painted } from '../../look/terrace/furnish';
import { made } from './homes';
import { COUNT } from './more';
import { seat } from './where';

/** the shutter in the theatre's own frame (src/kit/rooms/seats.ts): the floor before it, and where it hangs. `knees`: how far it is open while he runs up to it */
export const STEEL = { y: 28 * Math.sin(0.21), z: -28 * Math.cos(0.21) - 4.2, half: 3.8, knees: 1.1, back: 1.66, tall: 2.3 } as const;
/** how far it is open now (m) */
export const shutter = { open: STEEL.knees as number, /** how strong the lamp is that stands outside, on the lens' side, while they hold it (inner.ts): without it all of them were black on dark red. It has to be near the lens: the room counts no lamp further than 11 m from it */ glow: 0 };
/** the steel and the iron bar under it: both go with `shutter.open` */
export function steel(): { shape: Shape; at(t: number, m: Matrix4): void }[] {
  const s = new Shape(), bar = new Shape(), { half, tall, y, z } = STEEL;
  for (let i = 0; i < 12; i++) { const h = i * (tall / 12); s.box([-half, h, i % 2 ? -0.05 : -0.09], [half, h + tall / 12, 0.05], { scan: 'metal-sheet', grime: 0.75, tint: i % 2 ? [0.55, 0.6, 0.62] : [0.7, 0.74, 0.76] }); }
  s.box([-half, -0.02, -0.12], [half, 0.09, 0.1], { scan: 'metal-sheet', grime: 0.9, tint: [0.4, 0.42, 0.44] }); bar.box([-0.03, 0, -0.03], [0.03, 1, 0.03], { scan: 'metal-sheet', grime: 0.8, tint: [0.5, 0.36, 0.28] });
  return [{ shape: s, at: (_, m) => { m.makeTranslation(0, y + shutter.open, z); } }, { shape: bar, at: (_, m) => { const k = shutter.open; if (k < 0.6) m.makeRotationZ(1.5).setPosition(2.6, y + 0.03, z - 0.5); else m.makeScale(1, k, 1).setPosition(2.9, y, z); } }];
}

const kids = new WeakMap<Game, Promise<Residents | null>>();
/** Lok and his sister as bodies that stand by themselves. Asked for while he is still running, so that they are there in time */
export const children = (game: Game): Promise<Residents | null> => { let k = kids.get(game); if (!k) kids.set(game, (k = made(game, ['boy', 'sister']).then(({ all }) => all).catch((e: unknown) => { console.warn('the children do not come:', e); return null; }))); return k; };

/** a palm that pushes up, its fingers under the steel (they stand on both sides of it) */
const UP = { fingers: [0, 0.35, -0.94], back: [0, -0.94, -0.35] } as const;
/** when what is seen or heard (s; the bar holds a little longer, 5 s at the most, until the picture across the canyon can be drawn, whose sound begins with its first crack): his line, he turns round, the bar goes, the cut, the block, black, the end. `quiet`: how long the block and its dust are seen. Where that picture has not come, it is black from the cut on, for `short` */
const AT = { line: 2.6, turns: 5.4, goes: 7.5, cut: 8.3, falls: 8.6, quiet: 11.5, short: 3.7 } as const;
const shot = (eye: Vec, at: Vec, fov: number): Lens => ({ eye, look: { yaw: Math.atan2(eye.x - at.x, eye.z - at.z), pitch: Math.atan2(at.y - eye.y, Math.hypot(at.x - eye.x, at.z - eye.z)) }, fov });
/** before the bright theatre the bodies' cold edge was a blue line round all of them. The light sets how bright it is in every picture (look/light/one.ts), so here so much of it is kept, until what this gives back is called */
const paler = (game: Game, share: number): (() => void) => {
  const level = (game.light.edge as { level?: { value: number } } | undefined)?.level; if (!level) return () => undefined; let full = level.value;
  Object.defineProperty(level, 'value', { configurable: true, enumerable: true, get: () => full * share, set: (v: number) => { full = v; } });
  return () => { Object.defineProperty(level, 'value', { configurable: true, enumerable: true, writable: true, value: full }); };
};
export const c8: Beat = ({ game }) => {
  const at = (x: number, out: number, up = 0.03): Vec => ({ x, y: STEEL.y + up, z: STEEL.z - out }), him = at(1.4, 2.7), was = game.armed; let t = 0, n = 0, over = false, folk: Residents | null = null, gone = false, kang: Standing | null = null, her: HeroState | null = null, far: Across | null = null, held = 0;
  const done = new Set<string>(), once = (what: string, from: number, f: () => void): void => { if (t >= from && !done.has(what)) { done.add(what); f(); } };
  game.hero.empty(); game.armed = false; game.put({ at: him, facing: Math.PI }); shutter.open = STEEL.back; shutter.glow = 16; void children(game).then((r) => { if (!gone) folk = r; });
  let hush: (() => void) | null = null; if (painted()) void across(game).then((a) => { if (gone) a?.stop(); else if (t < AT.cut - AHEAD) { far = a; void a?.readies(); } else { a?.stop(); console.warn('the block falls behind the black: its picture came too late'); } });
  const dark = (): number => AT.cut + (far ? AT.quiet : 0), full = painted() ? paler(game, 0.2) : null;
  return {
    hands: 'none', get count() { return String(COUNT.all - COUNT.short + n); }, get black() { return t > dark() ? true as const : undefined; }, skip() { over = true; },
    tick(dt) {
      if (over) return 'done'; if (far && !far.ready && t + dt >= AT.goes && held < 5) held += dt; else t += dt; if (n < COUNT.short && t > 0.5 + 0.7 * n) { n++; game.sound('table_tap'); }
      once('line', AT.line, () => { hush = game.says('m6/kang.late'); }); once('turns', AT.turns, () => { game.hero.facing = -0.35; });
      once('goes', AT.goes, () => { game.sound('lever', at(0, 0)); }); once('cracks', AT.cut - AHEAD, () => { if (far?.ready) { far.begin(); game.sound('house-falls'); } else { far?.stop(); far = null; } }); far?.tick(dt); once('falls', AT.falls, () => { if (!far) game.sound('block_fall'); });
      // (it gives an inch at a time before it goes)
      shutter.open = t < AT.goes ? STEEL.back - 0.035 * Math.floor(t / 1.3) + 0.006 * Math.sin(t * 41) : Math.max(0, STEEL.back - 0.18 - 9 * (t - AT.goes) ** 2);
      return t > dark() + (far ? 0.7 : AT.short) ? 'done' : 'on';
    },
    draw(dt) {
      if (far && t >= AT.cut) { far.cut(); far.draw(dt); return; } far?.draw(dt);
      if (!kang) { kang = Cast.of(game).take('kang', done, { ...at(-0.1, -0.3), facing: Math.PI }); const k = kang; k.st.load = { how: 'back', heavy: 1, tired: 0.8, brace: 1 }; k.looks = () => game.hero.pos; k.speaks = () => t > AT.line && t < AT.turns; }
      // (bent under it, both hands flat against the steel; with the bar it is out of his hands)
      const edge = shutter.open - 0.03, goes = t > AT.goes; kang.st.contact = goes ? undefined : { weight: 1, left: { ...at(-0.55, 0, edge), palm: UP }, right: { ...at(0.35, 0, edge), palm: UP }, lean: 0.3 }; kang.tick(dt); kang.draw(dt);
      // she has the edge in her right hand; when it comes down she lets go and stands back
      if (game.zhen) {
        if (!her) { game.scene.add(game.zhen.group); her = { pos: at(-1.75, 0.5), facing: 0.25, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false, tied: true }; }
        const back = goes ? Math.min(0.45, 1.8 * (t - AT.goes)) : 0; her.pos.z = STEEL.z - 0.5 - back; her.vel.z = back > 0 && back < 0.45 ? -1.8 : 0; her.lookAt = goes ? at(-0.1, 0, 0.9) : at(-0.1, -0.3, 1.35); her.contact = goes ? undefined : { weight: 1, right: { ...at(-2.05, 0.02, edge), palm: UP }, lean: 0.25 }; game.zhen.update(dt, her);
      }
      if (folk) { const back = t > AT.turns ? 0 : Math.PI; folk.put('boy', at(0.75, 3.1), back); folk.put('sister', at(2.15, 3), back); folk.tick(dt); folk.draw(dt); }
    },
    // (an upright picture is opened so far that all three at the steel are in it)
    lens: () => { if (far?.shown) { /* (the city's own metres: everything else here is told in the theatre's) */ const l = far.lens(), { door } = seat(game); return { ...l, eye: door.from(l.eye), look: { ...l.look, yaw: l.look.yaw - door.out } }; } const wide = game.camera.aspect < 1 ? 1.62 : 1; return t < AT.turns ? shot(at(-2.5, 5.9, 0.7), at(wide > 1 ? -0.45 : 0.2, 0.6, 1.12), 40 * wide) : shot(at(2.9, 5.6, 1.75), at(-0.2, 0, 1.05), 38 * wide); },
    stop() { gone = true; full?.(); hush?.(); far?.stop(); game.armed = was; shutter.open = STEEL.knees; shutter.glow = 0; Cast.of(game).give('kang', done); her && game.zhen?.group.removeFromParent(); folk?.away('boy'); folk?.away('sister'); folk?.draw(0); },
  } satisfies Playing;
};
