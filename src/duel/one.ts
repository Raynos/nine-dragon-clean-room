// A fight against Zhen as a piece a page can start, end and begin again (M1 step 7: the roof of a cable car; pages/duel/: a grey
// room). It brings her, her body and what her sword leaves on the wet floor. The page brings the ground, the lens and his body, and hears what
// happens: the words, the violin and the scene after it are the page's.
//
//   const one = new OneOnOne(fight, 'first', ground, tells);   she stands there, and waits for his first swing
//   after every fight.tick():    one.tick()
//   every picture:               framing.duel = one.on; framing.update(...); cam.update(dt, framing.hangs(feet, dt), ...);
//                                one.draw(dt, between)          (`between`: how far this picture is from the last tick to the next, 0..1)
//   await one.ready()            her finished head is on
//   one.again()                  from the beginning, where she stood          one.end()   she and all of hers are gone
import * as THREE from 'three/webgpu';
import type { Fight } from '../combat/fight';
import { fallWay } from '../combat/hurt';
import type { Vec } from '../core/hook';
import { toCar } from '../core/rides';
import { angDiff } from '../core/rng';
import type { Foe } from '../foes/foe';
import type { Nav } from '../foes/nav';
import type { Hero } from '../hero/hero';
import { M } from '../metrics';
import type { Deck } from '../move/deck';
import { SteelBlur } from '../yard/effects';
import { ZhenBody } from './body';
import { Opened } from './opened';
import { WAYS, zhenOneHand, type DuelEvent, type OneHand, type WayId } from './zhen';

/** what the page hears: all that zhen.ts says, and that her first cut when she means it has opened his sleeve */
export type OneEvent = DuelEvent | { type: 'opens' };

/** what she fights on. On something that moves, all of it is asked for again at every tick */
export interface Ground {
  /** where she stands at first, and which way she looks (a yaw) */
  start(): { at: Vec; facing: number };
  /** the way to the edge at his back (a yaw), from where he stands: a blow of hers he does not turn drives him that way. None: straight back from her */
  edge?(him: Vec, her: Vec): number;
  /** how much floor there is from here to the edge (m) */
  spare?(at: Vec): number;
  /** the middle of it */
  middle?(): { x: number; z: number };
  /** how her feet find their way: the floor of what moves */
  nav?: Nav;
  /** what is wet: the rings lie on it, and ride with it; and how high its floor is in its own frame (m) */
  floor: THREE.Object3D; y: number;
  /** the floor is water that knows of rings itself (rides/ripples.ts: x, z, how wide, how high): then none is drawn */
  water?: readonly { value: THREE.Vector4 }[];
}
/** a car's roof as such a ground: she stands `z` metres along it, and looks at the other end of it */
export function roofOf(deck: Deck, floor: THREE.Object3D, z: number): Ground {
  return {
    start: () => ({ at: deck.point(0, z), facing: deck.pose.yaw + (z > 0 ? Math.PI : 0) }), nav: deck, floor, y: deck.y,
    middle: () => deck.point(0, 0),
    spare: (at) => { const p = toCar(deck.pose, { ...at }); return Math.min(deck.hx - Math.abs(p.x), deck.hz - Math.abs(p.z)); },
    edge: (him, her) => {
      const p = toCar(deck.pose, him), q = toCar(deck.pose, her), dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz) || 1;
      // (the nearest of the four that is not behind her)
      const sides = [[1, 0, deck.hx - p.x], [-1, 0, deck.hx + p.x], [0, 1, deck.hz - p.z], [0, -1, deck.hz + p.z]] as const;
      const best = sides.filter(([a, b]) => (a * dx + b * dz) / d > -0.2).sort((a, b) => a[2] - b[2])[0];
      return deck.pose.yaw + Math.atan2(best[0], best[1]);
    },
  };
}

/** a blow he does not turn drives him so far (m), in so long (s): a step; and with no room for that, half of it */
const DRIVES = 0.75, IN = 0.28;
/** so near the edge (m) he has nowhere left to go: she steps back so far (m), and gives him so long (s), half of it when she means it */
const NEAR_EDGE = 0.9, BACK = 2, ROOM = 2.4;
/** and she leaves him so much floor to stand on (m, from his middle to the edge) */
const RIM = 0.3;

/** they have fought in one place for so long (s): with the end of her phrase, or as he goes down, she goes somewhere else. Another place is so far off (m), or so much of a turn round him (rad): a step back and in again is none; round him she keeps so far from him, on the way and at its end (m); and this is how long she takes at most (s) */
const STAYS = 7, ELSEWHERE = 3, TURNED = 1.1, ROUND = { beside: 1.5, ends: 2.3 } as const, WALKS = 3.6;
/** and so much roof beside her all the way round, on the side where he does not hide her (m) */
const OPEN_WAY = 0.6;

/** the water her point rests in: a ring runs out from it as it lifts, for a player to see at the edge of his eye */
class Rings {
  private readonly live: { mesh: THREE.Mesh; t: number }[] = []; private readonly shape = new THREE.RingGeometry(0.93, 1, 64).rotateX(-Math.PI / 2);
  private readonly at = new THREE.Vector3();
  constructor(private readonly on: THREE.Object3D, private readonly y: number, private readonly water?: readonly { value: THREE.Vector4 }[]) {}
  add(at: THREE.Vector3): void {
    const mesh = new THREE.Mesh(this.shape, new THREE.MeshBasicMaterial({ color: 0xcfe2ff, transparent: true, depthWrite: false, fog: false }));
    this.on.worldToLocal(mesh.position.copy(at)).y = this.y + 0.012; mesh.scale.setScalar(0.1); mesh.visible = !this.water; this.on.add(mesh); this.live.push({ mesh, t: 0 });
  }
  update(dt: number): void {
    for (const r of [...this.live]) { r.t += dt / 0.7; r.mesh.scale.setScalar(0.1 + 2.3 * (1 - (1 - r.t) ** 2)); (r.mesh.material as THREE.MeshBasicMaterial).opacity = 0.55 * Math.max(0, 1 - r.t); if (r.t >= 1) this.drop(r); }
    // (the last three. As a wave it runs out as far as the drawn one, and lies down on the way)
    this.water?.forEach((w, i) => { const r = this.live[this.live.length - 1 - i]; if (!r) { w.value.w = 0; return; } r.mesh.getWorldPosition(this.at); w.value.set(this.at.x, this.at.z, r.mesh.scale.x, 1 - r.t); });
  }
  private drop(r: { mesh: THREE.Mesh }): void { r.mesh.removeFromParent(); (r.mesh.material as THREE.Material).dispose(); this.live.splice(this.live.findIndex((x) => x.mesh === r.mesh), 1); }
  clear(): void { for (const r of [...this.live]) this.drop(r); this.water?.forEach((w) => { w.value.w = 0; }); }
}

export class OneOnOne {
  /** all that is drawn of her; the page puts it in its scene */
  readonly group = new THREE.Group();
  foe!: Foe; her!: OneHand; body!: ZhenBody;
  /** it goes on: she is there, and it is not over */
  get on(): boolean { return !!this.foe && !this.foe.gone && this.her.phase !== 'over'; }
  get over(): boolean { return !!this.her && this.her.phase === 'over'; }
  private readonly deaf: () => void;
  private opened: Opened | null = null;
  private readonly rings: Rings; private readonly blur = new SteelBlur();
  private readonly was: Vec = { x: 0, y: 0, z: 0 }; private readonly now: Vec = { x: 0, y: 0, z: 0 }; private readonly at: Vec = { x: 0, y: 0, z: 0 };
  private readonly near = new THREE.Vector3(); private readonly far = new THREE.Vector3();
  constructor(readonly fight: Fight, readonly id: WayId, readonly ground: Ground, private readonly tells: (e: OneEvent) => void = () => {}, /** his body, for the sleeve */ private readonly his?: Hero, /** hers, if she has been seen before; it stays whoever's it is */ private readonly hers?: Hero) {
    this.rings = new Rings(ground.floor, ground.y, ground.water);
    ground.floor.add(this.blur.mesh);
    this.deaf = fight.on((e) => { if (e.type !== 'hurt' || e.tell.foe !== this.foe) return; this.drives(); if (e.how === 'down' || this.falls(e.tell.at)) this.room(); if (this.her.earnest && !this.opened) { this.opened = new Opened(this.body.body, this.his); this.tells({ type: 'opens' }); } });
    this.again();
  }
  /** her finished head, before she is seen; without it she fights as well */
  async ready(): Promise<void> { if (!this.hers) await this.body.wears(); }
  /** from the beginning, where she stood */
  again(): void {
    this.gone();
    const { at, facing } = this.ground.start(), { fight, id } = this;
    const foe = fight.spawn('cleaver_boy', fight.fighter.level, at, { own: zhenOneHand(WAYS[id], (e) => { if (this.foe === foe) this.hears(e); }), facing, nav: this.ground.nav });
    this.foe = foe; this.her = foe.mind as OneHand; foe.wake(); Object.assign(this.was, foe.pos); Object.assign(this.now, foe.pos);
    if (this.body) this.body.begins(this.her); else { this.body = new ZhenBody(this.her, this.hers); this.group.add(this.body.body.group); }
    this.draw(0);
  }
  end(): void { this.deaf(); this.gone(); this.blur.mesh.removeFromParent(); this.group.removeFromParent(); this.group.clear(); }
  private gone(): void {
    if (!this.foe) return;
    if (this.fight.foes.includes(this.foe)) this.fight.remove(this.foe);
    this.rings.clear(); this.opened?.close(); this.opened = null; this.phrases = 0; this.here.t = 0; this.turns = 0;
  }
  private hears(e: DuelEvent): void {
    if (e.type === 'lifts' && this.body) { this.body.point(this.near); this.rings.add(this.near); }
    this.tells(e);
  }
  /** one step nearer the edge. (Never over it: `step` looks for floor. And in place of the shove a blow gives) */
  private drives(): void {
    const { fight, foe, ground } = this, him = fight.hero.pos, back = Math.atan2(him.x - foe.pos.x, him.z - foe.pos.z), to = ground.edge?.(him, foe.pos) ?? back;
    // (half the way she struck, half to the edge: he is driven, and not dragged off to the side)
    const off = angDiff(back, to), away = off > 0 ? -1 : 1, edge: number[] = [];
    // (and once he stands at the edge: along it and a little in from it, first the way the middle is; and then the way he has to turn least)
    if ((ground.spare?.(him) ?? 9) < NEAR_EDGE && ground.middle) { const m = ground.middle(), s = Math.sin(to + Math.PI / 2) * (m.x - him.x) + Math.cos(to + Math.PI / 2) * (m.z - him.z) >= 0 ? 1 : -1; edge.push(to + s * 2, to - s * 2); }
    for (const yaw of [...edge, back + off * 0.6, ...[0.5, 1, 1.5].flatMap((a) => [back + a * away, back - a * away])]) for (const far of [DRIVES, DRIVES / 2]) {
      const left = ground.spare?.({ x: him.x + Math.sin(yaw) * far, y: him.y, z: him.z + Math.cos(yaw) * far }) ?? 1;
      if (left >= Math.min(RIM, ground.spare?.(him) ?? 1) && fight.fighter.step(yaw, far, IN)) return;
    }
  }
  /** He has no more to lose, and she takes no more: every further blow puts him down, and she waits till he is up */
  private falls(from: Vec): boolean {
    const { fighter, hero } = this.fight; if (fighter.hp > Math.ceil(fighter.maxHp * WAYS[this.id].least) || !hero.grounded) return false;
    this.fell++; if (!fighter.floored) { fighter.act = null; fighter.floored = { t: 0, way: fallWay(hero.facing, hero.pos.x - from.x, hero.pos.z - from.z) }; } return true;
  }
  /** so often he went down with nothing more to lose */
  fell = 0;
  private leans = 0;
  /** He stands with his middle outside the edge, on the corner of it: that is no place to stand. He may run or dash over it, and falls; but who stops there catches himself and steps in */
  private catches(): void {
    const { fight, foe, ground } = this, h = fight.hero, s = ground.spare?.(h.pos) ?? 9;
    if (s > 0.02 || !h.grounded || h.dodging >= 0) { this.leans = 0; return; }
    if ((this.leans += M.tick) < 0.25 || !ground.edge) return;
    this.leans = -0.35; if (fight.fighter.step(ground.edge(h.pos, foe.pos) + Math.PI, 0.35 - s, 0.25)) return;
    // (at the tip of a corner there is no floor straight in from the edge: to the middle, then)
    const m = ground.middle?.(); if (m) fight.fighter.step(Math.atan2(m.x - h.pos.x, m.z - h.pos.z), 0.6, 0.3);
  }
  /** Who stands before her stands to her: while he neither runs nor strikes his body comes round, and never waits for her point with his back */
  private minds(): void {
    const { hero, fighter } = this.fight, p = this.foe.pos; if (hero.st !== 'move' || !hero.grounded || fighter.act || fighter.floored || Math.hypot(hero.vel.x, hero.vel.z) > 0.6) return;
    const d = angDiff(hero.facing, Math.atan2(p.x - hero.pos.x, p.z - hero.pos.z)), most = 9 * M.tick; hero.facing += Math.abs(d) < most ? d : Math.sign(d) * most;
  }
  private phrases = 0;
  /** He has had enough of that place, on the floor or at the edge as she finishes a phrase, whether he turned it or not: she goes two metres back toward the middle and lets him come */
  private room(): void {
    if (this.her.walking || (this.here.t > STAYS && this.elsewhere())) return; // (round him, as he lies there)
    const { fight, foe, ground, her } = this, him = fight.hero.pos, p = foe.pos;
    const d = Math.hypot(p.x - him.x, p.z - him.z) || 1, to = ground.middle?.() ?? p, m = Math.hypot(to.x - him.x, to.z - him.z) || 1;
    let x = (p.x - him.x) / d, z = (p.z - him.z) / d; const cx = (to.x - him.x) / m, cz = (to.z - him.z) / m;
    // (the way to the middle, unless that is through him)
    if (ground.middle && cx * x + cz * z > -0.2 && m > 0.5) { x += cx; z += cz; const l = Math.hypot(x, z) || 1; x /= l; z /= l; }
    her.gives({ x: him.x + x * (d + BACK), z: him.z + z * (d + BACK) }, her.earnest ? ROOM / 2 : ROOM);
  }
  /** right after the fight's own tick */
  tick(): void { Object.assign(this.was, this.now); Object.assign(this.now, this.foe.pos);
    this.catches();
    this.minds();
    const { here, fight } = this, h = fight.hero.pos, p = this.foe.pos, x = (h.x + p.x) / 2, z = (h.z + p.z) / 2, way = Math.atan2(p.x - h.x, p.z - h.z);
    if (Math.hypot(x - here.x, z - here.z) > ELSEWHERE || Math.abs(angDiff(here.way, way)) > TURNED) { here.x = x; here.z = z; here.way = way; here.t = 0; } else here.t += M.tick;
    if (this.her.phrases === this.phrases) return; this.phrases = this.her.phrases;
    if (here.t > STAYS && this.elsewhere()) return;
    if ((this.ground.spare?.(h) ?? 9) < NEAR_EDGE) this.room();
  }
  private readonly here = { x: 0, z: 0, way: 0, t: 0 }; private turns = 0;
  /** By turns: round him, as far as there is roof; or straight back from him, and he comes to her. False: there is no room for either */
  private elsewhere(): boolean {
    const { fight, foe, ground, her } = this, h = fight.hero.pos, p = foe.pos, now = Math.atan2(p.x - h.x, p.z - h.z), d = Math.hypot(p.x - h.x, p.z - h.z);
    const at = (turn: number, far: number) => ({ x: h.x + Math.sin(now + turn) * far, z: h.z + Math.cos(now + turn) * far }), free = (q: { x: number; z: number }) => ground.spare?.({ ...q, y: h.y }) ?? 9;
    let round: { x: number; z: number }[] | null = null, room = 0;
    const goes = (n: number, s: number): { way: { x: number; z: number }[]; least: number; stops: number } => { const way = Array.from({ length: n }, (_, i) => at(s * (i + 1) * (Math.PI / 6), i === n - 1 ? ROUND.ends : ROUND.beside)); return { way, least: Math.min(...way.map(free)), stops: free(way[n - 1]) }; };
    // (first the way on which she does not cross the line from the lens through him: it stands on her open side, and he would hide her there. He comes after her at a run, so only where there is roof enough beside it)
    for (let n = 6; n >= 4 && !round; n--) { const { way, least, stops } = goes(n, -1); if (least > OPEN_WAY && stops > NEAR_EDGE) round = way; }
    for (let n = 6; n >= 2 && !round; n--) for (const s of [1, -1]) {
      const { way, least, stops } = goes(n, s);
      // (he comes after her: where she stops there has to be roof for two)
      if (least > Math.max(0.35, room) && stops > NEAR_EDGE) { round = way; room = least; }
    }
    const far = at(0, d + 3), back = free(far) > NEAR_EDGE, way = round && (this.turns % 2 === 0 || !back) ? round : back ? [far] : null;
    if (!way) return false;
    her.walks(way, WALKS); this.turns++; if (way === round) this.here.t = 0; return true;
  }
  /** `dt`: the time that went by for whoever plays (s); `world`: for the fight */
  draw(dt: number, between = 1, world = this.fight.slowed(dt)): void {
    const { fight, foe, body, was, now, at, near, far } = this, held = fight.holds(foe), him = fight.hero.pos;
    const jumps = Math.hypot(now.x - was.x, now.z - was.z) > 2;
    for (const a of ['x', 'y', 'z'] as const) at[a] = jumps ? now[a] : was[a] + (now[a] - was[a]) * between;
    body.draw(held ? 0 : world, him, at);
    const a = foe.act, live = a && (a.tell.struck ? a.t < 0.12 : a.tell.strikeAt - fight.time < 0.1);
    if (live) { const g = body.body.sockets.gripR; g.updateWorldMatrix(true, false); this.ground.floor.worldToLocal(near.set(0, 0.42, 0).applyMatrix4(g.matrixWorld)); this.ground.floor.worldToLocal(far.set(0, 0.825, 0).applyMatrix4(g.matrixWorld)); }
    this.blur.draw(held ? 0 : world, live ? near : null, live ? far : null);
    this.rings.update(world);
  }
}
