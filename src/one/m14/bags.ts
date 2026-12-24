// The ward again (missions/m11-m15.md, M14, part 7): the power is back, and nobody lets go of the rubber bags. A small boy's arms are shaking, so Tao takes over
// from him. Squeeze, wait. It is slow, it is easy, and he can't stop: a squeeze off the click does no harm and does not count. Then the talk, over the bed.
import * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { SERGEANT } from '../../foes/clips/crew';
import type { GangRole } from '../../hero/gang';
import type { HeroState } from '../../hero/state';
import { swell } from '../../kit/breath';
import { HUSH } from '../../kit/hush';
import { openWhiteWards } from '../../look/catalogue/white-wards';
import { Green } from '../../look/green/green';
import { M } from '../../metrics';
import { says } from '../cabin';
import { once } from '../m2/talks';
import { headed, Standing, shot } from '../standing';
import { ward } from './night';
import { PING } from './staged';
import { WARD } from './trail';
import { WHO } from './ring';

/** so many squeezes on the click, and then his hands go on by themselves; how near the click one has to be, before and after (s): twice as wide as in the silent ward, for nobody fails here */
export const BAGS = { many: 6, before: 0.32, after: 0.55, bed: 13 } as const;
/** Squeezes that count: once a click, near enough to it */
export class Squeeze {
  n = 0; /** 0 to 1, how far the bag is pressed */ pressed = 0; private had = false; private last = 0;
  get done(): boolean { return this.n >= BAGS.many; }
  /** `t`: s since the last click. True: that one counted */
  press(t: number): boolean { this.pressed = 1; if (this.had || (t > BAGS.after && t < HUSH.every - BAGS.before)) return false; this.had = true; this.n++; return true; }
  tick(t: number, dt: number): void { if (t > BAGS.after && t < HUSH.every - BAGS.before) this.had = false; this.last = t; this.pressed = Math.max(0, this.pressed - dt / 0.9); void this.last; }
}
const BED = WARD.beds[BAGS.bed], side = Math.sign(BED.x), HERE: Vec = { x: BED.x - side * 0.55, y: 0.05, z: BED.z + 0.82 }, FACE = Math.PI;
const BOY: GangRole = { seed: 1461, params: { sex: 0, age: 11, height: 1.36, build: -0.4, muscle: 0, skin: 0.42 }, outfit: { ...WHO.coughs.outfit, coat: { ...WHO.coughs.outfit.coat, col: [0.3, 0.16, 0.08], trim: [0.2, 0.1, 0.05] }, trousers: [0.09, 0.1, 0.13], hair: { col: [0.014, 0.012, 0.012], style: 'short' } } };
/** whoever has a bag in his hands: the bed, and on which side of it */
const HELP = [['officer', SERGEANT, 11], ['dentist', WHO.dentist, 12], ['pupil', WHO.pupil, 15], ['midwife', WHO.midwife, 10], ['coughs', WHO.coughs, 14]] as const;
export const crew = once((game: Game) => {
  const put = (role: GangRole, x: number, z: number, facing: number): Standing => { const s = new Standing(game.scene, role, { x, z, facing }); game.extras.add(s); return s; }, by = (i: number): readonly [number, number] => [WARD.beds[i].x - Math.sign(WARD.beds[i].x) * 0.5, WARD.beds[i].z + 0.8];
  const sister = put(WHO.sister, 0.35, BED.z + 0.5, Math.PI / 2), ping = put(PING, 0.3, BED.z - 1.15, Math.PI / 2); if (typeof document !== 'undefined') { void headed(ping.body, 'ping'); void headed(sister.body, 'ward-sister'); }
  return { sister, ping, boy: put(BOY, BED.x - side * 1.5, BED.z - 0.2, side * Math.PI / 2), help: HELP.map(([, role, i]) => put(role, ...by(i), FACE)) };
});
/** a black rubber bag for everybody who squeezes, and one for him */
export const rubber = once((game: Game) => {
  const all: THREE.Object3D[] = [], n = HELP.length + 1; for (let i = 0; i < n; i++) { const g = new THREE.Group(); game.scene.add(g); all.push(g); g.visible = false; }
  if (typeof document !== 'undefined') void openWhiteWards().then((props) => { for (const g of all) { const one = new Green(); one.at([0, 0, 0], 0, () => { props.put(one, 'hand-bag'); }); g.add(props.mesh(one)); } }).catch((e: unknown) => { console.warn('no bags:', e); }); return all;
});
export const bags: Beat = ({ game }) => {
  game.put({ at: HERE, facing: FACE }); const w = ward(game), c = crew(game), sacks = rubber(game), sq = new Squeeze(), { hero } = game; w.plays(null); w.lit = true; let talk: Playing | null = null, last = 'ward-sister', t = 0, was = 0; for (const s of [c.sister, c.ping, c.boy, ...c.help]) s.hide(false); for (const s of sacks) s.visible = true;
  const at = (p: Vec, facing: number, pressed: number): { left: Vec; right: Vec; mid: Vec } => { const s = Math.sin(facing), k = Math.cos(facing), y = p.y + 1.12 - 0.05 * pressed, m = { x: p.x + s * 0.4, y, z: p.z + k * 0.4 }, wide = 0.1 - 0.045 * pressed; return { mid: m, left: { x: m.x + k * wide, y, z: m.z - s * wide }, right: { x: m.x - k * wide, y, z: m.z + s * wide } }; };
  const old: Vec = { x: WARD.last.x, y: 0.2, z: WARD.last.z }, who = (id: string): Vec => (id === 'tao' ? hero.pos : id === 'ping' ? c.ping.pos : id === 'm14-old-woman' ? old : c.sister.pos); c.sister.speaks = () => says('m14/ward', game.line) === 'ward-sister'; c.ping.speaks = () => says('m14/ward', game.line) === 'ping'; c.sister.looks = c.boy.looks = () => hero.pos; c.ping.looks = () => (last === 'm14-old-woman' ? old : hero.pos);
  const hold = (o: THREE.Object3D, p: ReturnType<typeof at>, facing: number, k: number): void => { o.position.set(p.mid.x, p.mid.y - 0.05, p.mid.z); o.rotation.y = facing; o.scale.set(1, 1 - 0.35 * k, 1 - 0.3 * k); };
  return Object.assign({
    hands: 'none' as const, get prompt() { return talk || sq.done ? null : { press: 'interact' as const, text: 'Squeeze on the click' }; }, get count() { return talk ? null : `Squeeze, wait. ${sq.n} of ${BAGS.many}`; }, skip() { if (talk) talk.skip?.(); else sq.n = BAGS.many; },
    tick(dt: number): 'on' | 'done' | 'lost' { t = w.t; sq.tick(t, dt); if (!sq.done && game.hand.consume('interact')) { game.sound(sq.press(t) ? 'rustle' : 'step_stone', hero.pos); } if (t < was && !sq.done) game.sound('xp_tick', { x: 0, y: 1.4, z: hero.pos.z }); was = t; if (sq.done && !talk) { talk = game.talk('m14/ward'); } if (talk) { last = says('m14/ward', game.line) ?? last; if (t < BAGS.after && sq.pressed < 0.2) sq.pressed = 1; return talk.tick(dt); } return 'on'; },
    draw(dt: number, k: number) { talk?.draw?.(dt, k); const all = swell(w.t); hold(sacks[0], at(hero.pos, hero.facing, sq.pressed), hero.facing, sq.pressed); c.help.forEach((s, i) => { const p = at(s.pos, s.facing, all); s.st.contact = { weight: 1, left: { ...p.left, curl: 0.6 }, right: { ...p.right, curl: 0.6 } }; hold(sacks[i + 1], p, s.facing, all); }); },
    body(): HeroState { const p = hero.pos, h = at(p, hero.facing, sq.pressed); return { pos: { x: p.x, y: p.y - M.bodySkin, z: p.z }, facing: hero.facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false, action: null, clip: null, blow: null, lookAt: talk ? { ...who(last === 'tao' ? 'ward-sister' : last), y: 1.5 } : null, contact: { weight: 1, left: { ...h.left, curl: 0.6 }, right: { ...h.right, curl: 0.6 } } }; },
    lens(): Lens { const l = this.looks(); w.lights = talk ? { x: l.eye.x, y: l.eye.y + 0.25, z: l.eye.z } : null; return l; },
    looks(): Lens {
      if (!talk) return shot({ x: HERE.x - side * 1.9, y: 1.62, z: HERE.z + 1.25 }, { x: HERE.x + side * 0.2, y: 1.12, z: HERE.z - 0.7 }, 46, game.camera.aspect); const a = who(last);
      if (last === 'm14-old-woman') return shot({ x: old.x + 1.75, y: 1.7, z: old.z + 1.5 }, { x: old.x - 0.25, y: 1.12, z: old.z }, 40, game.camera.aspect); const b = last === 'tao' ? c.sister.pos : hero.pos, d = Math.max(0.8, Math.hypot(a.x - b.x, a.z - b.z)), x = (b.x - a.x) / d, z = (b.z - a.z) / d; return shot({ x: a.x + x * 1.55 + z * 0.6, y: 1.62, z: a.z + z * 1.55 - x * 0.6 }, { x: a.x, y: 1.42, z: a.z }, 42, game.camera.aspect);
    },
    stop() { talk?.stop(); w.lights = null; for (const s of [c.sister, c.ping, c.boy]) { s.speaks = null; s.looks = null; } for (const s of sacks) s.visible = false; },
  }, { fight: { squeeze: sq, /** s since the last click */ since: () => w.t } });
};
