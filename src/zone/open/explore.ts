// Things to find: each lies on a mark of the place under a thin light, is opened once and never again, and counts. From a viewpoint he looks out over
// the street, and the hidden things round it are on his map from then on. Coins are his at once; a thing to wear falls before his feet.
import * as THREE from 'three/webgpu';
import { cameraPosition, float, positionWorld, smoothstep, time, uv, vec3 } from 'three/tsl';
import type { Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { Rng } from '../../core/rng';
import { FINDS, type FindsName } from '../../look/catalogue/finds';
import { layLuggage, type LuggageName } from '../../look/catalogue/luggage';
import type { Mark } from '../../mmo/state';
import { nameOf, type Hidden, type View } from '../finds';
import { Laid, awayOf } from '../laid';
import type { Offer, Part } from '../open';
import { errand, foePay, pocket } from '../pay';

/** the look out over the street: how long it takes (s), how far behind him and over his feet the lens is (m) */
const LOOK = { secs: 5, back: 3, up: 2.5, side: 0.7, fov: 55 } as const, BOX = 0.35;
const ease = (k: number): number => k * k * (3 - 2 * k);
const free = (): THREE.MeshBasicNodeMaterial => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });

/** seen from the street: how high the light over a viewpoint stands (m), how wide a glint is at hand, and at least of its distance */
const SEEN = { beam: 13, glint: 1, least: 0.025, /** from here on it fades, and there it is gone */ fades: 40, far: 60, over: 0.75 } as const;
/** how wide the glint over a find is, seen from so far away (m), and how much of its light is left */
export const glintAt = (d: number): { wide: number; light: number } => ({ wide: d < SEEN.far ? Math.max(SEEN.glint, d * SEEN.least) : 0, light: Math.min(1, Math.max(0, (SEEN.far - d) / (SEEN.far - SEEN.fades))) });
/** A ring on the floor and a thin shaft over each of them, a tall one over a viewpoint, so that it stands over the roofs, and a glint that twinkles and
 *  is seen across a street, but never outshines it. Three draws for all, and one matrix each a picture for the glints */
class Lights {
  readonly group = new THREE.Group(); private readonly ring: THREE.InstancedMesh; private readonly shaft: THREE.InstancedMesh; private readonly glint: THREE.InstancedMesh; private readonly m = new THREE.Matrix4(); private readonly on: boolean[]; private readonly v = new THREE.Vector3(); private readonly k = new THREE.Vector3(); private t = 0;
  constructor(private readonly at: readonly Vec[], private readonly tall: (i: number) => boolean) {
    /* (the haze is laid over the finished picture as thick as it is at the wall behind: light in front of that wall has to be the stronger the further off it is) */ const through = positionWorld.distance(cameraPosition).mul(1 / 9).pow(1.7).add(1).min(16), gold = vec3(1.25, 0.72, 0.26), a = free(), r = uv().sub(0.5).length().mul(2), b = free(), h = uv().y, x = uv().x.sub(0.5).abs().mul(2), beat = time.mul(2.2).sin().mul(0.14).add(0.86);
    a.colorNode = gold.mul(smoothstep(0.06, 0.02, r.sub(0.7).abs()).mul(0.7).add(smoothstep(1, 0, r).pow(2).mul(0.4))).mul(beat); b.colorNode = gold.mul(smoothstep(1, 0, x).pow(3)).mul(smoothstep(1, 0.1, h)).mul(smoothstep(0, 0.06, h)).mul(beat).mul(float(0.55)).mul(through);
    const c = free(), y = uv().y.sub(0.5).abs().mul(2), ray = (along: typeof x, across: typeof x) => smoothstep(1, 0, along).pow(2).mul(smoothstep(0.09, 0, across)); c.colorNode = vec3(1.9, 1.35, 0.7).mul(smoothstep(0.42, 0, r).pow(2.4).mul(1.3).add(ray(x, y)).add(ray(y, x))).mul(through).mul(float(SEEN.far).sub(positionWorld.distance(cameraPosition)).div(SEEN.far - SEEN.fades).clamp(0, 1));
    const wide = new THREE.PlaneGeometry(0.26, 1).translate(0, 0.5, 0); this.ring = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), a, at.length); this.shaft = new THREE.InstancedMesh(wide, b, at.length * 2); this.glint = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), c, at.length); this.on = at.map(() => true);
    for (const m of [this.ring, this.shaft, this.glint]) { m.renderOrder = 4; m.castShadow = m.receiveShadow = false; m.frustumCulled = false; this.group.add(m); } this.group.name = 'finds';
  }
  show(on: (i: number) => boolean): void {
    this.at.forEach((p, i) => { const k = (this.on[i] = on(i)) ? 1 : 0, tall = this.tall(i), high = tall ? SEEN.beam : 2.3, thick = tall ? 2.2 : 1; this.ring.setMatrixAt(i, this.m.makeScale(k, k, k).setPosition(p.x, p.y + 0.03, p.z)); for (const t of [0, 1]) this.shaft.setMatrixAt(i * 2 + t, this.m.makeRotationY(t * Math.PI / 2).scale(this.k.set(k * thick, k * high, k * thick)).setPosition(p.x, p.y, p.z)); });
    this.ring.instanceMatrix.needsUpdate = this.shaft.instanceMatrix.needsUpdate = true;
  }
  draw(dt: number, camera: THREE.Camera): void {
    this.t += dt; this.at.forEach((p, i) => {
      const y = p.y + (this.tall(i) ? 2.6 : SEEN.over), d = Math.hypot(p.x - camera.position.x, y - camera.position.y, p.z - camera.position.z), beat = 0.55 + 0.45 * Math.max(0, Math.sin(this.t * 2.3 + i * 1.7)) ** 3, near = Math.min(1, Math.max(0, (d - 1.5) / 2.5)), k = this.on[i] ? glintAt(d).wide * beat * near : 0;
      this.glint.setMatrixAt(i, this.m.compose(this.v.set(p.x, y, p.z), camera.quaternion, this.k.set(k, k, k)));
    }); this.glint.instanceMatrix.needsUpdate = true;
  }
  end(): void { this.group.removeFromParent(); for (const m of [this.ring, this.shaft, this.glint]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.dispose(); } }
}

/** the lens swings round behind him while he looks out */
function looks(v: View, at: Vec): Playing {
  let t = 0; const lens = (dt: number): Lens => {
    t = Math.min(LOOK.secs, t + dt); const k = ease(t / LOOK.secs), a = v.from + (v.to - v.from) * k, down = v.down ?? 0.1, x = Math.sin(a), z = Math.cos(a);
    const eye = { x: at.x - x * LOOK.back - z * LOOK.side, y: at.y + LOOK.up, z: at.z - z * LOOK.back + x * LOOK.side }; return { eye, look: { yaw: a + Math.PI, pitch: -down }, fov: LOOK.fov, hero: true };
  };
  let over = 0, out = false; return { hands: 'none', tick: (dt) => { over += dt; return out || over >= LOOK.secs ? 'done' : 'on'; }, stop() {}, skip() { out = true; }, lens };
}

export default {
  id: 'explore',
  async begin(o) {
    if (!o.ground.finds) return;
    const { place, game, visit, mmo, haul } = o, { views, hidden } = o.ground.finds, marks = game.marks as Readonly<Record<string, { at: Vec; facing: number } | undefined>>;
    const spot = (kind: 'view' | 'find', { id, on }: View | Hidden): { at: Vec; facing: number } => { const m = on ?? marks[`${kind} ${id}`]; if (!m) throw new Error(`${place} has no mark '${kind} ${id}'`); return m; };
    const { finds } = visit.won, has = (what: 'view' | 'find', id: string): boolean => finds.includes(nameOf(place, what, id)), rng = new Rng(`${place}/${finds.length}/${visit.gear.next}`);
    const all = hidden.map((h) => ({ h, ...spot('find', h) })), posts = views.map((v) => ({ v, ...spot('view', v) }));
    // (what is opened stands there still, without its light. A thing lies a hand's breadth beyond the mark, for that is where he stands)
    const ofFinds = (look: string): look is FindsName => look in FINDS, lies = all.map(({ h, at, facing }): Vec => { const d = ofFinds(h.look) ? awayOf(h.look, BOX) : BOX; return { x: at.x - Math.sin(facing) * d, y: at.y - 0.02, z: at.z - Math.cos(facing) * d }; });
    const [bags, laid] = await Promise.all([
      layLuggage(all.flatMap(({ h, facing }, i) => ofFinds(h.look) ? [] : [{ name: h.look as LuggageName, paint: h.paint, at: [lies[i]!.x, lies[i]!.y, lies[i]!.z] as const, turn: facing * 180 / Math.PI }])),
      Laid.of(o.fight.phys, all.flatMap(({ h, facing }, i) => ofFinds(h.look) ? [{ id: h.id, look: h.look, at: lies[i]!, facing }] : []), posts.map(({ v, at }) => ({ at, out: (v.from + v.to) / 2 })), (id) => has('find', id)).catch((e: unknown) => { console.warn(`${place} has no chests and telescopes:`, e); return null; }),
    ]), { mesh } = bags; if (bags.triangles) game.scene.add(mesh); if (laid) game.scene.add(laid.group);
    const lights = new Lights([...lies, ...posts.map((p) => p.at)], (i) => i >= all.length); game.scene.add(lights.group);
    // the street is his by now, and so is the umbrella
    game.hero.umbrella = true;

    const near = (a: Vec, b: Vec, r: number): boolean => Math.hypot(a.x - b.x, a.z - b.z) <= r;
    const count = (what: 'view' | 'find'): { have: number; of: number } => { const l = what === 'view' ? views : hidden; return { have: l.filter((x) => has(what, x.id)).length, of: l.length }; };
    /** he wears the lamp that shows them */ let lamp = false;
    const tells = (): void => {
      lamp = o.fight.fighter.hasPerk('sealed-lamp'); const open = posts.filter((p) => has('view', p.v.id));
      const pins: Mark[] = [
        ...posts.map(({ v, at }) => ({ id: `view ${v.id}`, kind: 'view' as const, at, name: v.name, done: has('view', v.id) })),
        ...all.filter((x) => !has('find', x.h.id) && (lamp || open.some((p) => near(p.at, x.at, p.v.shows)))).map((x) => ({ id: `find ${x.h.id}`, kind: 'loot' as const, at: x.at, name: 'Hidden thing', over: null })),
      ];
      mmo.pin('explore', pins);
      const area = { id: place, name: o.ground.name, levels: o.ground.levels, found: [{ word: 'Viewpoints', ...count('view') }, { word: 'Hidden things', ...count('find') }] }; /* (in a district its name stands, not the city's) */ if (o.inside || !mmo.area || mmo.area.id === place) mmo.area = area; mmo.areas = [...mmo.areas.filter((a) => a.id !== place), area];
      lights.show((i) => (i < all.length ? !has('find', all[i]!.h.id) : !has('view', posts[i - all.length]!.v.id)));
      o.offers([
        ...all.filter((x) => !has('find', x.h.id)).map((x): Offer => ({ id: `find ${x.h.id}`, at: x.at, reach: 1.5, word: 'Open', press: () => opens(x.h, x.at) })),
        ...posts.map(({ v, at }): Offer => ({ id: `view ${v.id}`, at, reach: 1.4, word: 'Look out', press: () => out(v, at) })),
      ]);
    };
    const keeps = (what: 'view' | 'find', id: string): boolean => { if (has(what, id)) return false; finds.push(nameOf(place, what, id)); o.soon(); return true; };
    const opens = (h: Hidden, at: Vec): void => {
      if (!keeps('find', h.id)) return; laid?.lays(); game.sound('chest_open', at); const level = haul.level, { holds } = h; mmo.note({ type: 'found', name: o.ground.name, word: 'Hidden thing', ...count('find') });
      const pay = { xp: errand('job', level).xp, coins: 'pockets' in holds ? pocket(foePay('common', level, level).coins * holds.pockets, rng) : 0 }; visit.earner.take(pay); haul.gives(pay, 'Hidden thing');
      if ('base' in holds) haul.finds({ id: visit.gear.next++, base: holds.base, grade: holds.grade, level }, at); tells();
    };
    const out = (v: View, at: Vec): void => {
      o.plays(looks(v, at), () => {
        if (!keeps('view', v.id)) return; const level = haul.level, pay = { xp: errand('job', level).xp, coins: 0 }; visit.earner.take(pay); mmo.note({ type: 'found', name: v.name, word: 'Viewpoint', ...count('view') }); haul.gives(pay, v.name); tells();
      });
    };
    tells();
    return { tick: (dt) => { laid?.tick(dt); if (lamp !== o.fight.fighter.hasPerk('sealed-lamp')) tells(); }, draw: (dt) => lights.draw(dt, game.camera), end() { lights.end(); laid?.end(); mesh.removeFromParent(); mesh.geometry.dispose(); mmo.pin('explore', []); if (mmo.area?.id === place) mmo.area = null; } };
  },
} satisfies Part;
