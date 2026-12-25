// Mission 19, step 3, the market as it is seen (rules: blades.ts): the same hall in which he fell in mission 1 (pages/one/market.ts), whole again. Four of the ten fight, six
// stand before her, and walk backwards past her into the hall when four are down. A fishmonger stands before his new tank with his arms out. She is having her
// tea at the back, and gets up when he has finished: talk C.
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { GANG, type GangRole } from '../../hero/gang';
import { Smash } from '../../kit/smash';
import { HALL as PLAN } from '../../kit/wreck-hall';
import { among } from '../among';
import { marketCrowd, type Market } from '../crowds';
import { FONG } from '../folk';
import { flat } from '../m2/talks';
import { stays } from './stays';
import { PUBLIC } from '../m4/folk';
import type { Doorway } from '../m3/where';
import type { Goes } from '../plain';
import { headed, Standing } from '../standing';
import { BLADES, Blades, type Breaks } from './blades';
import { LEVEL } from './hall';
import { nearestOf, stillMen, type Waits } from '../../zone/stories/beats';

const PI = Math.PI, V = (x: number, y: number, z: number): Vec => ({ x, y, z });
export const SEATS = {
  /** she sits here behind her small table, at the end of the way between the two blocks of shops */ fong: V(4.9, 0, 12.35), table: V(4.9, 0, 11.75), /** he stands so far before her to talk */ talks: 2.4,
  /** the fishmonger, before his tank */ fish: V(3.6, 0, 6.5), tank: { id: 'tank', at: V(3.6, 0, 7.25), hx: 0.9, hz: 0.38 } satisfies Breaks,
  /** where her blades come from, two and two: the way she sits in, and the west */ comes: [V(5.5, 0, 6.2), V(-3.9, 0, 3.6)], /** the six behind them, and how fast they go back (m/s), as far as (z) */ six: [[3.5, 9.4], [4.9, 9.2], [5.9, 9.5], [3.8, 10.5], [5.3, 10.4], [6, 10.8]] as const, back: 1.15, gone: 14.6,
} as const;
/** he walks backwards, his face to whom he leaves */
class Backs extends Standing { back = 0; override tick(dt: number): void { super.tick(dt); if (this.back && this.pos.z < SEATS.gone) { const side = this.pos.x < SEATS.fong.x ? 3.5 : 6; this.pos.x += Math.sign(side - this.pos.x) * Math.min(0.5 * dt, Math.abs(side - this.pos.x)); this.pos.z += this.back * dt; this.st.vel = { x: 0, y: 0, z: this.back }; } } }

/** her tea: a round table with a cloth, a stool, the pot and the cup */
export function tea(): THREE.Object3D {
  const g = new THREE.Group(), m = (color: number, roughness = 0.8): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color, roughness }), put = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number): void => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); };
  const cloth = m(0x8c2f28), wood = m(0x4a2f1c, 0.6), china = m(0xd9d6c8, 0.25), t = SEATS.table, f = SEATS.fong; put(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 32), cloth, t.x, 0.73, t.z); put(new THREE.CylinderGeometry(0.42, 0.46, 0.2, 32, 1, true), Object.assign(m(0x7a2822), { side: THREE.DoubleSide }), t.x, 0.64, t.z); put(new THREE.CylinderGeometry(0.04, 0.05, 0.6, 14), wood, t.x, 0.3, t.z); put(new THREE.CylinderGeometry(0.2, 0.24, 0.03, 20), wood, t.x, 0.015, t.z);
  put(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 24), wood, f.x, 0.44, f.z); for (let i = 0; i < 4; i++) put(new THREE.CylinderGeometry(0.016, 0.02, 0.42, 8), wood, f.x + Math.cos(i * PI / 2 + 0.8) * 0.14, 0.21, f.z + Math.sin(i * PI / 2 + 0.8) * 0.14);
  put(new THREE.SphereGeometry(0.085, 20, 14), china, t.x + 0.16, 0.82, t.z - 0.08); put(new THREE.CylinderGeometry(0.012, 0.018, 0.11, 8).rotateZ(-0.9), china, t.x + 0.27, 0.84, t.z - 0.08); put(new THREE.SphereGeometry(0.016, 10, 8), china, t.x + 0.16, 0.915, t.z - 0.08); put(new THREE.CylinderGeometry(0.038, 0.026, 0.055, 18), china, t.x - 0.1, 0.772, t.z + 0.16); return g;
}

/** where the market lies in the city, by the game of the place. Not there: at zero, on a page of its own */
export const marketIn = new WeakMap<object, Doorway>();
/** who is in it for all three parts of the mission that are played here */
class Folk implements Extra {
  readonly fong: Standing; readonly fish: Standing; readonly six: Backs[]; readonly smash = new Smash(); crowd: Market | null = null;
  constructor(private readonly game: Game) {
    const { scene } = game; this.fong = new Standing(scene, FONG, { ...SEATS.fong, facing: PI }); this.fong.st.mode = 'sit'; this.fong.st.seat = 0.46; this.fish = new Standing(scene, PUBLIC[2]!, { ...SEATS.fish, facing: PI }); this.fish.looks = () => game.hero.pos;
    const roles = GANG.cleaver_boy as readonly GangRole[]; this.six = SEATS.six.map(([x, z], i) => { const r = roles[i % roles.length]!, s = new Backs(scene, { ...r, seed: r.seed + 7 * i }, { x, z, facing: PI }, { holds: true }); s.looks = () => game.hero.pos; return s; });
    for (const s of [this.fong, this.fish, ...this.six]) game.light.edge?.on(s.body.group); void headed(this.fong.body, 'mrs-fong'); scene.add(this.smash.group); game.extras.add(this);
  }
  get all(): Standing[] { return [this.fong, this.fish, ...this.six]; }
  /** arms out to both sides, the palms back against the glass */
  private guards(): void { const { x, z } = this.fish.pos; this.fish.st.contact = { weight: 1, left: { x: x - 0.72, y: 1.22, z: z + 0.16, palm: { fingers: [-1, 0, 0.1], back: [0.1, 0, -1] }, curl: 0.05 }, right: { x: x + 0.72, y: 1.22, z: z + 0.16, palm: { fingers: [1, 0, 0.1], back: [-0.1, 0, -1] }, curl: 0.05 } }; }
  /** as the fight begins */
  begins(): void { this.fong.put(SEATS.fong.x, SEATS.fong.z, PI); this.fong.st.mode = 'sit'; this.fong.looks = null; this.six.forEach((s, i) => { const [x, z] = SEATS.six[i]!; s.back = 0; s.put(x, z, PI); s.hide(false); }); this.guards(); this.smash.clear(); }
  /** as it is when it is over */
  over(): void { for (const s of this.six) { s.back = 0; s.hide(true); } this.fish.st.contact = undefined; }
  tick(dt: number): void { for (const s of this.all) s.tick(dt); for (const s of this.six) if (s.back && s.pos.z >= SEATS.gone) { s.back = 0; s.hide(true); } }
  draw(dt: number): void { for (const s of this.all) s.draw(dt); this.smash.draw(dt); }
  stop(): void { for (const s of this.all) s.stop(); this.smash.clear(); this.game.scene.remove(this.smash.group); if (this.crowd) { this.game.extras.delete(this.crowd); this.crowd.stop(); } }
}
export const folkOf = stays((game: Game) => new Folk(game));
/** the market's people, less the few who would stand where her six do */
export async function peopled(game: Game): Promise<void> { const f = folkOf(game); if (f.crowd) return; const crowd = await marketCrowd(game); /* (sent away while they were being made) */ if (!folkOf.has(game) || folkOf(game) !== f) { crowd.stop(); return; } f.crowd = crowd; for (const p of f.crowd.people) if (p.pos.x > 2.6 && p.pos.x < 6.4 && p.pos.z > 6.9) p.pos.y = -40; game.extras.add(f.crowd); }
/** the tank is whole at the end: he gives Tao a nod, and that is all */
const nods = (game: Game): void => { const { fish } = folkOf(game); fish.st.action = { name: 'nod', t: 0 } as never; };

/** Four of the ten */
export const blades: Beat = ({ game, fresh, tries }) => {
  const folk = folkOf(game), { fight } = game; if (fresh || tries) game.put('start'); folk.begins(); for (let i = 0; i < PLAN.stalls.length; i++) game.show(`stall ${i + 1}`, 'whole'); for (const r of PLAN.roofs) game.show(`roof ${r.id}`, 'up'); game.show('tank', 'whole'); game.show('grille', 'up');
  const rules = new Blades(fight, { things: [...PLAN.stalls.map((q) => ({ id: q.id, at: q.at, hx: q.hx, hz: q.hz })), SEATS.tank], comes: SEATS.comes, level: LEVEL, door: marketIn.get(game) }); let end = -1, nod = -1;
  rules.on((e) => {
    if (e.type === 'breaks') { const i = rules.things.indexOf(e.thing); game.show(e.thing.id === 'tank' ? 'tank' : `stall ${i + 1}`, 'broken'); game.sound('stall', e.thing.at); if (e.thing.id === 'tank') { folk.fish.st.contact = undefined; game.sound('water_runs', e.thing.at); } else folk.smash.wood(e.thing.at, { x: e.dx, z: e.dz }, e.thing.hx, e.thing.hz, 0, i === 5 ? 'fish' : i === 4 ? 'greens' : undefined); }
    if (e.type === 'leave') { end = 0; for (const s of folk.six) s.back = SEATS.back; }
  });
  const next = nearestOf(() => rules.up, () => game.hero.pos, (p) => marketIn.get(game)?.from(p) ?? p), playing: Goes & Pick<Waits, 'still'> = {
    get hands() { return 'all' as const; }, get count() { return rules.state === 'on' ? `Down ${rules.downed} of 4` : null; }, get still() { return rules.state === 'on' ? stillMen(BLADES.fight - rules.downed, BLADES.fight, 'Beat the hired blades', 'Beat the last hired blade') : null; }, get to() { return end < 0 ? next() : V(SEATS.fong.x, 1.2, SEATS.fong.z - SEATS.talks); }, skip() { if (rules.state === 'on') for (const f of rules.up) fight.remove(f); },
    tick(dt) {
      if (end < 0) { rules.tick(dt); return rules.state === 'lost' ? 'lost' : 'on'; } end += dt;
      if (nod < 0 && end > 1.2 && flat(game.hero.pos, SEATS.fish) < 4) { nod = 0; folk.fish.st.contact = undefined; if (rules.whole('tank')) nods(game); }
      return end > 1 && flat(game.hero.pos, SEATS.fong) < SEATS.talks + 0.3 ? 'done' : 'on';
    },
    stop() { rules.stop(); },
  };
  return Object.assign(playing, { rules });
};
/** Talk C. She finishes her tea first, and gets up. Then she goes into her hall */
export const before: Beat = ({ game, fresh }) => {
  const folk = folkOf(game), { fong } = folk; if (fresh) { folk.begins(); game.put('tea'); } folk.over(); let t = 0, talk: Playing | null = null, went = -1;
  const drinks = (): void => { const k = Math.min(1, Math.max(0, Math.sin(Math.min(PI, Math.max(0, t - 0.3) * 1.5)))), at = SEATS.table; fong.st.contact = { weight: Math.min(1, t * 3), right: { x: at.x - 0.1, y: 0.8 + 0.42 * k, z: at.z + 0.18 + 0.22 * k, curl: 0.6 } }; };
  return {
    get hands() { return 'none' as const; }, skip() { if (talk) talk.skip?.(); else t = 9; if (went >= 0) went = 9; }, draw: (dt, k) => talk?.draw?.(dt, k),
    tick(dt) {
      t += dt; if (!talk) { fong.st.mode = 'sit'; drinks(); if (t < 2.6) return 'on'; fong.st.contact = undefined; fong.st.mode = 'move'; talk = among(game, 'm19/before', { fong }, 'fong'); }
      if (went < 0) { if (talk.tick(dt) !== 'done') return 'on'; went = 0; talk.stop(); fong.looks = null; fong.goes(SEATS.fong.x + 0.6, SEATS.gone, 0, 1.2); } went += dt; return went > 1.6 ? 'done' : 'on';
    },
    lens(dt) {
      const f = fong.pos, h = game.hero.pos; if (talk && went < 0) return talk.lens?.(dt) ?? null; const eye = went >= 0 ? V(h.x - 0.75, 1.7, h.z - 1.5) : V(f.x + 1.15, 1.35, f.z - 1.75), at = went >= 0 ? V(f.x, 1.2, f.z) : V(f.x, 1.05, f.z - 0.1);
      return { eye, look: { yaw: Math.atan2(eye.x - at.x, eye.z - at.z), pitch: Math.atan2(at.y - eye.y, Math.hypot(at.x - eye.x, at.z - eye.z)) }, fov: 42 };
    },
    stop() { talk?.stop(); fong.st.contact = undefined; },
  };
};
