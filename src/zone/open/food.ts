// The food stall: a cook at his counter, dishes for a few coins, and he eats there, standing, as one does. It mends him, and what it gives lasts for
// minutes of play, stands on the screen, and is still his when the page opens again.
import * as THREE from 'three/webgpu';
import type { Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { Rng } from '../../core/rng';
import { MEAL, Serving } from '../shops/serving';
import { Broth } from '../shops/broth';
import { Pastry } from '../shops/pastry';
import { porcelain } from '../shops/porcelain';
import { Vapour } from '../shops/vapour';
import { feed } from '../../life/fed';
import { G_PLATFORM, G_VEIL, G_WORLD } from '../../core/physics';

import { shot } from '../../one/standing';
import { serves } from '../aside/aside';
import type { Part, Zone } from '../open';
import { buffs, lucky, mealOf, stall } from '../shops/food';
import { HEAD, NOODLE_MAN } from '../shops/noodle-man';
import { counter, faces, ours, plain, type Counter, type Keeper } from '../shops/stand';

const mat = (color: number, roughness = 0.6): THREE.Material => new THREE.MeshStandardNodeMaterial({ color, roughness });
const FILLED: Readonly<Record<string, number>> = { 'beef-noodles': 0x8a5526, 'wonton-soup': 0xc99b52, 'rice-porridge': 0xe9e2d0, 'herbal-tea': 0x4a2412, 'roast-goose-rice': 0x9a4a1c, 'fish-balls': 0xe09a20, 'clay-pot-rice': 0x6b4a2a, 'stinky-tofu': 0xb08038, 'snake-soup': 0x8f6a2c };
/** what he has in his hand: a bowl with something in it, a bun, a stick of dough. In metres, for a hand of somebody 1.75 m tall */
function food(id: string, broth?: Broth, pastry?: Pastry): THREE.Group {
  const g = new THREE.Group(), put = (geo: THREE.BufferGeometry, m: THREE.Material, y = 0): void => { const mesh = new THREE.Mesh(geo, m); mesh.position.y = y; mesh.castShadow = true; g.add(mesh); };
  if (pastry) {
    const baked = new THREE.MeshStandardNodeMaterial({ vertexColors:true, roughness:id==='steamed-buns' ? .89 : .57 });
    put(pastry,baked);
    return g;
  }
  if (broth) put(porcelain(),new THREE.MeshStandardNodeMaterial({vertexColors:true,roughness:.235}));
  else put(new THREE.LatheGeometry([[0.028, 0], [0.03, 0.008], [0.05, 0.022], [0.066, 0.05], [0.07, 0.066], [0.066, 0.066], [0.05, 0.034], [0, 0.026]].map(([x, y]) => new THREE.Vector2(x, y)), 28), mat(0xe8ecea, 0.25));
  if (broth) {
    const cup = new THREE.Mesh(broth, mat(FILLED[id]!, .19));
    cup.name = 'broth';
    g.add(cup);
  } else put(new THREE.CylinderGeometry(0.06, 0.055, 0.004, 24), mat(FILLED[id] ?? 0xc99b52, 0.35), 0.054);
  return g;
}

/** the cook's tray: a bowl on it for whoever comes, chopsticks beside it */
function tray(): THREE.Group {
  const g = new THREE.Group(), bowl = food('beef-noodles'), wood = mat(0x7a4524, 0.6), put = (x: number, y: number, z: number, w: number, h: number, d: number): void => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood); m.position.set(x, y, z); m.castShadow = true; g.add(m); };
  put(0, 0.01, 0.06, 0.44, 0.012, 0.28); for (const a of [-1, 1]) { put(a * 0.22, 0.025, 0.06, 0.012, 0.035, 0.28); put(0, 0.025, 0.06 + a * 0.14, 0.44, 0.035, 0.012); } for (const a of [0, 0.014]) put(0.14 + a, 0.022, 0.06, 0.006, 0.006, 0.22);
  bowl.name = 'bowl'; bowl.position.set(-0.03, 0.016, 0.06); bowl.scale.setScalar(1.1); g.add(bowl); return g;
}

const COOK: Keeper = { id: 'cook', name: 'Food stall', word: 'Eat', head: HEAD, speaks: 'noodles', reach: 2.9, tray, role: NOODLE_MAN };
const NOODLES: Keeper = { ...COOK, id: 'noodles', name: 'Noodles', tray: undefined };
const TEA: Keeper = { id: 'tea', name: 'Tea', word: 'Eat', head: 'fishmonger', speaks: 'tea', reach: 2.9, role: { seed: 1373, params: { height: 1.58, build: 0.45, muscle: 0.1, sex: 1, age: 62, skin: 0.4 }, outfit: plain([0.06, 0.13, 0.13], { apron: { col: [0.36, 0.33, 0.27], edge: [0.05, 0.16, 0.15] } }) } };
/** whose stomach it is: one of these parts looks after it, however many places of the city have a stall (each begins its own) */
const FED = new WeakSet<object>();
interface Stall { id: string; name: string; dishes: readonly string[]; /** he stands on the mark itself */ keeper?: Keeper; /** who serves where the place has a counter and nobody behind it (Ground.keepers) */ ours?: Keeper; /** whose voice it is, where the place has its own cook */ cook?: string }
const STALLS: readonly Stall[] = [
  { id: COOK.id, name: COOK.name, keeper: COOK, dishes: ['beef-noodles', 'wonton-soup', 'steamed-buns', 'rice-porridge', 'fried-dough'] },
  { id: 'noodles', name: 'Noodle counter', dishes: ['beef-noodles', 'wonton-soup', 'steamed-buns', 'fried-dough'], ours: NOODLES },
  { id: 'tea', name: 'Tea cart', dishes: ['herbal-tea', 'egg-tart'], ours: TEA },
  // the five kitchens of the Night Market, each with one dish that nobody else cooks (src/night/loud.ts). Who serves there is one of the market's own people
  { id: 'goose', cook: 'goose', name: 'Roast goose', dishes: ['roast-goose-rice'] }, { id: 'fish-balls', cook: 'fish-balls', name: 'Curry fish balls', dishes: ['fish-balls'] }, { id: 'clay-pots', cook: 'clay-pots', name: 'Clay pot rice', dishes: ['clay-pot-rice'] }, { id: 'tofu', cook: 'tofu', name: 'Stinky tofu', dishes: ['stinky-tofu'] }, { id: 'snake-soup', cook: 'snake-soup', name: 'Snake soup', dishes: ['snake-soup'] },
];
/** Where the lens may stand while he eats: so far to his left (or, below nought, to his right) and behind him (m). The first is the one we like: nothing
 *  hangs before the cook, and the bowl shows. The others are for a counter in a corner, where a wall would fill half the picture:
 *  the last two look back at him over the counter, with the street behind him */
const EYES = [[1.9, 0.9], [1.45, 1.55], [-1.9, 0.9], [-1.45, 1.55], [1.5, -1.4], [-1.5, -1.4]] as const;
/** over the breadth of its picture (radians): how far it sees at the least and at the most (m) */
const SEES = { near: 2.2, far: 14, turns: [-0.5, -0.25, 0, 0.25, 0.5] } as const;
type Cast = (from: Vec, dir: Vec, max: number) => number | null;
/** which of these eyes: the first that has a free view, or else the one that sees most. Never one behind a wall, if there is another */
export function eyeOf(cast: Cast, eyes: readonly Vec[], him: Vec): { n: number; free: boolean } {
  const all = eyes.map((e) => {
    const d = { x: him.x - e.x, y: him.y - e.y, z: him.z - e.z }, l = Math.hypot(d.x, d.y, d.z) || 1, yaw = Math.atan2(d.x, d.z);
    // (from him to the eye: a ray that begins inside a wall says nothing)
    if (cast(him, { x: -d.x / l, y: -d.y / l, z: -d.z / l }, l) !== null) return { free: false, sum: 0 };
    const far = SEES.turns.map((a) => cast(e, { x: Math.sin(yaw + a), y: 0, z: Math.cos(yaw + a) }, SEES.far) ?? SEES.far); return { free: Math.min(...far) > SEES.near, sum: far.reduce((a, b) => a + b, 0) };
  }), free = all.findIndex((a) => a.free);
  return { n: free >= 0 ? free : all.reduce((best, a, n) => (a.sum > all[best].sum ? n : best), 0), free: free >= 0 };
}

/** Sight along a serving ledge, outside the glass and on his sword
 * side. From behind him his shoulder can hide the entire meal. */
export function alongShelf(cast: Cast, from: Counter, p: Vec, yaw: number): Vec | undefined {
  if (!from.shelf || from.lens) return;
  const { at, facing }=from.shelf, s=Math.sin(facing), c=Math.cos(facing);
  const gap=(at.x-p.x)*s+(at.z-p.z)*c;
  if (gap<.235 || gap>.88 || Math.cos(yaw-facing)<.68) return;
  const d=gap-.126;
  const eye={ x:p.x-c*1.56+d*s, y:p.y+1.565, z:p.z+s*1.56+d*c };
  for (const [to,up] of [[0,1.56],[d,1.1],[d,1.53]]) {
    const x=eye.x-p.x-s*to, y=eye.y-p.y-up, z=eye.z-p.z-c*to, r=Math.hypot(x,y,z);
    if (cast({x:p.x+s*to,y:p.y+up,z:p.z+c*to},{x:x/r,y:y/r,z:z/r},r+.09)!==null) return;
  }
  return eye;
}

export function eats(o: Zone, id: string, from: Counter): Playing {
  const cook = from.by, given = from.stand?.tray?.getObjectByName('bowl');
  const broth = ['herbal-tea','wonton-soup','beef-noodles','rice-porridge','snake-soup'].includes(id) ? new Broth() : undefined;
  const pastry = ['egg-tart','steamed-buns','fried-dough'].includes(id) ? new Pastry(id) : undefined;
  const { game } = o, p = { ...game.hero.pos }, facing = Math.atan2(cook.x - p.x, cook.z - p.z), thing = food(id,broth,pastry), { him } = game;
  // A borrowed camera can refuse this meal. Sample the sword and
  // shoulders only once the player actually gives us a body frame.
  let meal: Serving | undefined;
  let vapour: Vapour | undefined;
  let t = 0;
  const side = { x: Math.cos(facing), z: -Math.sin(facing) }, mid = (k: number): Vec => ({ x: p.x + (cook.x - p.x) * k, y: p.y + 1.32, z: p.z + (cook.z - p.z) * k });
  const eye = ([to, back]: readonly [number, number], m: Vec): Vec => ({ x: m.x + to * side.x - Math.sin(facing) * back, y: p.y + 1.6, z: m.z + to * side.z - Math.cos(facing) * back });
  const cast: Cast = (f,d,max) => o.fight.place.phys.cast(f.x, f.y, f.z, d.x, d.y, d.z, max, G_WORLD | G_PLATFORM | G_VEIL)?.t ?? null;
  const profile = alongShelf(cast,from,p,facing);
  const sees = profile || from.lens ? null : eyeOf(cast,EYES.map(e=>eye(e,mid(.12))),mid(0));
  const sound = (id: string, at: Vec): void => game.sound(id,at);
  const carries = {
    draw(): void {
      meal?.carry(sound);
      if (thing.visible && broth) vapour?.step(t,thing,broth);
      if (given) given.visible = !thing.visible;
    },
    stop(): void { thing.removeFromParent(); },
  };
  thing.name = 'held dish'; thing.scale.setScalar(him.body.s); thing.visible = false; game.scene.add(thing); game.light.edge?.on(thing); game.extras.add(carries);
  return {
    hands: 'none', skip() { t = MEAL; }, tick(dt) { t += dt; if (t < MEAL) return 'on'; const { fighter } = game.fight; if (fighter.alive) fighter.hp = fighter.maxHp; return 'done'; },
    stop() { if (given) given.visible = true; game.extras.delete(carries); thing.removeFromParent(); thing.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); },
    body() {
      meal ??= new Serving(him,p,cook,thing,broth,from.shelf,pastry);
      if (broth && !vapour) {
        vapour=new Vapour();
        thing.add(vapour.mesh);
      }
      return meal.body(t);
    },
    // (upright on a phone there is only room for him; and in a corner the wall is what one would see beside him)
    lens() {
      const a=game.camera.aspect;
      if (profile) return shot(profile,{...mid(.12),y:p.y+1.37},40,a);
      const m = mid(a < 1 || !(from.lens || sees?.free) ? .12 : .35);
      const at = from.lens ? { ...from.lens, y:p.y+1.6 } : eye(EYES[sees!.n],m);
      return shot(at,m,40,a);
    },
  };
}

/** the counter as one has it at its other end: he turns towards who serves, and eats what is handed to him there */
export function atEnd(c: Counter): Counter[] {
  const { end, by } = c; if (!end) return []; const x = by.x - end.x, z = by.z - end.z, l = Math.hypot(x, z) || 1, k = Math.min(1, 1.2 / l); return [{ id: c.id, at: end, reach: c.reach, by: { x: end.x + x * k, y: end.y, z: end.z + z * k }, stand: null }];
}
export default {
  id: 'food', beside: true,
  begin(o) {
    const { visit, mmo, fight, haul } = o, meal = mealOf(visit), rng = new Rng(`food/${visit.earner.person.played}`), here = STALLS.flatMap((s) => { const c = counter(o, s.id, s.keeper ?? ours(o, s.id, s.ours)); return c ? [{ s, c }] : []; }); let ate: { id: string; c: Counter } | null = null, wait = 0;
    const his = !FED.has(fight); let over = false, deaf: (() => void) | null = null;
    if (his) { FED.add(fight); deaf = fight.on((e) => { if (over || e.type !== 'kill' || !e.credited) return; const i = lucky(rng, visit, e.foe.level, haul.level); if (i) haul.finds(i, { ...e.foe.pos }); }); }
    const opens = ({ s, c }: (typeof here)[number]): void => {
      const who = here.find((h) => h.s === s)?.c.stand?.k.speaks ?? s.cook ?? c.by;
      faces(o, c.by);
      serves(o, s.id, 'hello', who);
      mmo.shop = stall({ id: s.id, name: s.name, word: 'Helps for 10 to 15 minutes, and fills your health' }, s.dishes, visit, (id) => {
        ate = { id, c };
        mmo.shop = null;
        serves(o, s.id, 'thanks', who, id);
        o.soon();
      });
    };
    o.marks(here.map(({ s, c }) => ({ id: s.id, kind: 'food', at: c.at, name: s.name }))); o.offers(here.flatMap((h) => [{ id: h.s.id, at: h.c.at, reach: h.c.reach, word: COOK.word, press: () => opens(h) }, ...atEnd(h.c).map((c) => ({ id: `${h.s.id}-end`, at: c.at, reach: 1.3, word: COOK.word, press: () => opens({ s: h.s, c }) }))]));
    return {
      tick(dt) {
        for (const { c } of here) c.stand?.tick(dt); const { played } = visit.earner.person; if (his) { feed(fight.fighter, meal, played); if ((wait -= dt) <= 0) { wait = 0.25; mmo.buff('meal', buffs(meal, played)); } }
        if (ate && o.plays(eats(o, ate.id, ate.c))) ate = null;
      },
      draw(dt) { for (const { c } of here) c.stand?.draw(dt); }, end() { for (const { c } of here) c.stand?.end(); over = true; deaf?.(); if (his) { FED.delete(fight); mmo.buff('meal', []); } },
    };
  },
} satisfies Part;
