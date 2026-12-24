// The pump pit: bad air lies in it like water in a bath, and fourteen men in masks sit on the only good air there is. He drops in on one breath, hooks out,
// breathes, and drops in again; or he takes the mask off a man's face. The rules of the breath are the kit's (src/kit/air.ts).
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Playing } from '../../../pages/one/types';
import type { FightControls } from '../../combat/fighter';
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { Mind, OwnKind } from '../../foes/mind';
import { Air } from '../../kit/air';
import type { Nav } from '../../foes/nav';
import { closedOf } from '../../drains/closed';
import { M } from '../../metrics';
import { Doorway } from '../m3/where';
import { flat, once, shot } from '../m2/talks';
import { Standing } from '../standing';
import { carried } from './flame';
import { SERGEANT } from './people';
import { among, queued, voice } from './queue';
import { BATH, FANS, LID, RIVER, riverAir, V } from './river';
import { nearestOf, stillMen } from '../../zone/stories/beats';

export const PIT = { /** so many men, so many at him at once */ men: 14, most: 5, /** both hands under the hatch for so long (s) */ lifts: 2.5, near: 1.7, /** the top of the steps: whoever has no mask runs there */ out: V(5.2, 0, -14.5) } as const;
const { hatch } = RIVER;

/** The rules alone, for the page and for the tests. Nobody follows him up to the good air: they were told to wait here */
export class PitFight {
  readonly air: Air; readonly up: Foe[] = []; sent = 0; lifted = 0; private readonly run: Foe[] = []; private readonly hatch: Vec;
  /** `door`: whose metres the pit is told in; the fight itself is the city's. `nav`: the ways on its floor, which the city doesn't know */
  constructor(readonly fight: Fight, readonly level: number, private readonly door = new Doorway(), private readonly nav?: Nav) { this.hatch = door.to(hatch.x, hatch.y, hatch.z); this.air = new Air(fight, { bad: (m) => door.from(m).y < BATH, out: door.to(PIT.out.x, PIT.out.y, PIT.out.z) }); for (let i = 0; i < PIT.most; i++) this.next(); }
  private stays(kind: OwnKind, i: number): OwnKind {
    return { ...kind, mind: (f, b) => {
      const own = kind.mind(f, b), mine = Object.create(own) as Mind, a = i * 2.4, r = 1.7 + (i % 3) * 0.5, { hatch } = this, to = V(hatch.x + Math.sin(a) * r, hatch.y, hatch.z + Math.cos(a) * r);
      mine.fight = () => { if (this.air.bad || (f as { runs?: boolean }).runs) return own.fight?.() ?? false; b.face(this.fight.hero.pos, 5); if (flat(f.pos, to) > 0.4) b.go(to, f.kind.speed * 0.6); return true; }; return mine;
    } };
  }
  private next(): void { const { hatch, nav } = this, i = this.sent++, a = i * 2.4, f = this.fight.spawn('cleaver_boy', this.level, V(hatch.x + Math.sin(a) * 2, hatch.y, hatch.z + Math.cos(a) * 2), { own: this.stays(this.air.masks(i % 4 === 1 ? OWN.shield : OWN.baton), i), facing: 0, committed: true, ...(nav ? { nav } : {}) }); f.wake(); this.up.push(f); this.run.push(f); }
  /** nobody sits on it any more */ get free(): boolean { return this.sent === PIT.men && !this.up.length; }
  get left(): number { return PIT.men - this.sent + this.up.length; }
  private get at(): boolean { const p = this.fight.hero.pos, { hatch } = this; return this.free && flat(p, hatch) < PIT.near && Math.abs(p.y - hatch.y) < 1; }
  get prompt(): Playing['prompt'] { return this.air.face ? { text: 'Take his mask', press: 'interact' } : this.at ? { text: 'Lift the hatch', press: 'interact', hold: PIT.lifts, far: this.lifted } : null; }
  /** true: the hatch is open */
  tick(c: Pick<FightControls, 'consume' | 'isHeld'>): boolean {
    this.air.tick(); if (this.air.face && c.consume('interact')) this.air.takes();
    for (let i = this.up.length - 1; i >= 0; i--) { const f = this.up[i]; if (!f.alive || f.gone || f.yielded) this.up.splice(i, 1); } while (this.sent < PIT.men && this.up.length < PIT.most) this.next();
    this.lifted = this.at && c.isHeld('interact') ? this.lifted + M.tick / PIT.lifts : Math.max(0, this.lifted - M.tick); return this.lifted >= 1;
  }
  stop(): void { for (const f of this.run) if (!f.gone) this.fight.remove(f); this.run.length = this.up.length = 0; }
}

/** what is seen of the bad air: two thin yellow sheets of it, a mask on every face, and the edges that close */
class Bath implements Extra {
  private readonly group = new THREE.Group(); private readonly masks: THREE.InstancedMesh; private readonly edges: HTMLElement; private beat = 0; private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly at = new THREE.Vector3(); private readonly sheets: THREE.Mesh[] = []; fight: PitFight | null = null; private readonly UP = new THREE.Vector3(0, 1, 0); private readonly ONE = new THREE.Vector3(1, 1, 1); private readonly door: Doorway;
  constructor(private readonly game: Game) {
    this.door = closedOf(game).door;     this.masks = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 14, 10).scale(1, 1.05, 0.95), new THREE.MeshStandardNodeMaterial({ color: 0x14161a, roughness: 0.55 }), 16); this.masks.count = 0; this.masks.frustumCulled = false; this.group.add(this.masks); const { pit } = RIVER;
    for (const [y, o] of [[BATH, 0.13], [-1.5, 0.1], [-2.2, 0.08]] as const) { const s = new THREE.Mesh(new THREE.PlaneGeometry(2 * pit.hx, pit.z1 - pit.z0).rotateX(-Math.PI / 2), new THREE.MeshBasicNodeMaterial({ color: 0x5d5520, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide })); s.position.set(0, y, (pit.z0 + pit.z1) / 2); this.sheets.push(s); this.group.add(s); }
    this.edges = document.createElement('div'); this.edges.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 52%,transparent 18%,rgba(3,4,6,.72) 52%,#020304 82%)'; document.body.append(this.edges); game.scene.add(this.group);
  }
  /** warm air has blown it out */ clears(): void { for (const s of this.sheets) s.visible = false; }
  draw(dt: number): void {
    const { fight, game, m, q, at, UP, ONE } = this; let n = 0; if (!fight) { this.masks.count = 0; this.edges.style.opacity = '0'; return; } const { air } = fight, h = game.hero;
    const puts = (p: Vec, y: number, facing: number, out: number): void => { q.setFromAxisAngle(UP, facing); this.masks.setMatrixAt(n++, m.compose(at.set(p.x + Math.sin(facing) * out, p.y + y, p.z + Math.cos(facing) * out), q, ONE)); };
    for (const f of fight.up as (Foe & { masked?: boolean })[]) if (f.masked && f.alive && n < 15) puts(this.door.from(f.pos), f.st === 'down' ? 0.25 : f.kind.height * 0.905, f.facing - this.door.out, 0.085); if (air.mask > 0) puts(h.pos, 1.55, h.facing, 0.1);
    this.masks.count = n; this.masks.instanceMatrix.needsUpdate = true; this.beat += dt * (1 + air.want * 1.1); if (this.beat % 1 < dt * 2.2 && air.want > 0.45) game.sound('low_hp_beat', h.pos);
    this.edges.style.opacity = String(Math.min(1, Math.max(air.dark, 0.32 * Math.max(0, air.want - 0.7) / 0.3) * (0.92 + 0.08 * Math.cos(this.beat * Math.PI * 2))));
  }
  sleeps(yes: boolean): void { if (yes) this.edges.style.opacity = '0'; }
  stop(): void { this.edges.remove(); this.game.scene.remove(this.group); }
}
const bath = once((game: Game) => { const b = new Bath(game); game.extras.add(b); return b; });
/** the sergeant, with his mask on or his face bare; and what the warm air sets going */
const sergeant = once((game: Game) => { const s = new Standing(game.scene, SERGEANT, { ...V(0, hatch.y, hatch.z + 0.3), facing: 0 }); game.extras.add(s); game.light.edge?.on(s.body.group); return s; });
const blows = once((game: Game) => {
  const fans = game.scene.getObjectByName(FANS)!, lid = game.scene.getObjectByName(LID)!; let on = false, k = 0, open = 0; const e: Extra = { draw(dt) { if (on) k = Math.min(1, k + dt * 0.4); for (const [i, f] of fans.children.entries()) f.rotation.z += dt * k * (7 + (i % 4) * 2.2); lid.rotation.x = -open * 1.75; }, stop() {} }; game.extras.add(e);
  return { /** how far the lid stands open */ lifts(v: number): void { open = v; }, starts(): void { on = true; open = 1; bath(game).clears(); bath(game).fight = null; const c = carried(game); c.air = new (c.air.constructor as typeof import('../../drains/air').Air)(riverAir(true)); } };
});
/** all of the pit's people and pictures, made before he sees it */
export const pitted = (game: Game): void => { sergeant(game); bath(game); blows(game); };
/** he hangs the lamp on the wall over the pit, or takes it with him again */
const hangs = (game: Game, on: boolean): void => { carried(game).down = on ? { ...RIVER.hook } : null; };

/** From the rim: the drains are sealed */
export const sealed: Beat = ({ game, fresh }) => {
  if (fresh) game.put('rim'); pitted(game); hangs(game, true); const s = sergeant(game), { hero } = game; s.hide(false); s.put(0, hatch.z + 0.3, 0); queued(game).stands();
  return among(game, 'sealed', { 'm11-sergeant': voice(s, 1.6) }, { first: 'm11-sergeant', lens: (l) => (l === 'pumps' ? shot(V(hero.pos.x - 0.7, 1.35, hero.pos.z - 2), V(hero.pos.x, 1.5, hero.pos.z), 42) : shot(V(1.5, -1.1, -18.6), V(0, -1.6, hatch.z + 0.3), 44)) });
};
export const pit: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('rim'); pitted(game); hangs(game, true); sergeant(game).hide(true); const place = closedOf(game), { pit: P } = RIVER, f = new PitFight(game.fight, game.fight.fighter.level, place.door, place.ways(V(-RIVER.ledge, P.floor - 0.6, RIVER.back), V(RIVER.ledge, 1.6, P.z1 + 3))), b = bath(game), air = blows(game); b.fight = f; let open = false, t = 0; const next = nearestOf(() => f.up, () => game.hero.pos, (p) => place.door.from(p));
  const playing: Playing = {
    hands: 'all', get prompt() { return open ? null : f.prompt; }, get to() { return f.free ? hatch : next(); }, get still() { return stillMen(f.left, PIT.men, 'Beat the guards on the hatch', 'Beat the last guard on the hatch'); }, get count() { return f.free ? null : `${f.left} left`; }, skip() { f.stop(); f.sent = PIT.men; open = true; air.starts(); t = 9; },
    tick(dt) { if (open) return (t += dt) > 1.6 ? 'done' : 'on'; if (game.fight.fighter.down || !game.fight.fighter.alive) return 'lost'; if (f.tick(game.hand)) { open = true; air.starts(); game.sound('door', hatch); game.sound('flame_burst', hatch); } return 'on'; },
    draw() { if (!open) air.lifts(f.lifted * 0.5); }, stop() { f.stop(); b.fight = null; if (!open) air.lifts(0); },
  } as Playing;
  return Object.defineProperty(playing, 'fight', { value: f });
};
/** Six stay, and are written down behind the baby; and he goes down ahead of them all */
export const six: Beat = ({ game, fresh }) => {
  if (fresh) game.put('hatch'); pitted(game); blows(game).starts(); hangs(game, false); carried(game).lamp.light(); const s = sergeant(game), q = queued(game), { au } = q, home = { ...au.pos }; s.hide(false); s.put(1.7, -21.2, -2.2); au.pos.y = hatch.y; au.put(-1.7, -20.9, 2.2); q.stands(); if (!fresh) game.put('hatch');
  const talk = among(game, 'six', { 'm11-sergeant': voice(s, 1.6), 'mrs-au': q.talk['mrs-au'] }, { first: 'm11-sergeant' }); let told = false, down = false;
  return {
    get hands() { return told ? 'walk' as const : 'none' as const; }, get count() { return told ? '198' : null; }, get to() { return told ? hatch : null; }, use: () => (told && flat(game.hero.pos, hatch) < 2 ? { at: V(hatch.x, hatch.y + 0.2, hatch.z), word: 'Climb down', press() { down = true; } } : null),
    lens: (dt) => (told ? null : talk.lens!(dt)), draw: (dt, k) => { if (!told) talk.draw?.(dt, k); }, skip() { if (told) down = true; else talk.skip?.(); }, tick(dt) { if (!told && talk.tick(dt) !== 'on') told = true; return down ? 'done' : 'on'; },
    stop() { talk.stop(); au.pos.y = 0; au.put(home.x, home.z, 0); },
  } as Playing;
};
