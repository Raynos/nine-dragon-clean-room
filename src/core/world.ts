// The living layer over the built city: people to talk to, things to use, places that notice you,
// what quests ask the world to do, and the tracker that points the way.
import * as THREE from 'three';
import type { Game } from './game';
import type { Enemy } from '../actors/enemy';
import { Rig, type RigSpec } from '../actors/rig';
import { Animator, type AnimParams } from '../actors/anim';
import * as C from '../actors/clips';
import { GeoBuilder } from '../world/geo';
import { PLACE_BY_ID } from '../game/data/places';
import { floorY, LEVELS, WELLS, wellTouches, WATER_Y } from './constants';
import { G_ENEMY, G_WORLD } from './physics';
import type { InteractableDef, NpcDef, RpgEvent, WorldDirective } from '../game/types';
import { hasStair, stairAngle } from '../world/shaft';
import './world.css';

type V3 = { x: number; y: number; z: number };
const hx = (h: number): [number, number, number] => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const _s = { x: 0, y: 0 };

export const LOOKS: Record<NpcDef['look'], RigSpec> = {
  granny: { scale: 0.88, top: hx(0x6a3a5a), bottom: hx(0x2a2630), trim: hx(0xd0a850), robe: 'long', sleeves: 'wide', hat: 'bun', hair: hx(0xb8b8c0), skin: hx(0xd8b090) },
  elder: { scale: 0.95, top: hx(0x5a6470), bottom: hx(0x2c3038), trim: hx(0x9aa4b0), robe: 'long', sleeves: 'wide', hat: 'qing', hatColor: hx(0x1c2028), hair: hx(0xc8c8cc), beard: hx(0xd0d0d4), skin: hx(0xd0a888) },
  merchant: { top: hx(0x7a5a30), bottom: hx(0x30282a), trim: hx(0xc9a24e), robe: 'tunic', sleeves: 'wide', hat: 'cap', hatColor: hx(0x3a2a22), belly: 0.35, skin: hx(0xd8b090) },
  monk: { top: hx(0xb07828), bottom: hx(0x6a3a1c), trim: hx(0x8a2a1e), robe: 'long', sleeves: 'wide', hat: 'none', hair: hx(0x2a2420), skin: hx(0xc8a078) },
  priest: { top: hx(0x1a1c24), bottom: hx(0x14161c), trim: hx(0xd8c040), robe: 'long', sleeves: 'wide', hat: 'topknot', talisman: true, eyes: hx(0x2dffa8), glow: 0.8, skin: hx(0xc8b098) },
  smith: { top: hx(0x4a3028), bottom: hx(0x2a2422), trim: hx(0xc2402c), robe: 'vest', sleeves: 'bare', hat: 'none', bulk: 1.3, beard: hx(0x2a2420), skin: hx(0xb88860) },
  child: { scale: 0.66, headScale: 1.25, top: hx(0xc2402c), bottom: hx(0x2a3040), trim: hx(0xd0a850), robe: 'tunic', sleeves: 'tight', hat: 'bun', skin: hx(0xe0b890) },
  guard: { top: hx(0x2a3a4a), bottom: hx(0x1c2430), trim: hx(0xc2402c), robe: 'armor', armor: hx(0x4a5a6a), hat: 'helmet', hatColor: hx(0x3a4654), bulk: 1.15, skin: hx(0xc8a078) },
  dancer: { top: hx(0xb02a3a), bottom: hx(0x7a1c2a), trim: hx(0xe0b040), robe: 'long', sleeves: 'wide', hat: 'crown', hatColor: hx(0xe0b040), skin: hx(0xf0e0d8) },
  worker: { top: hx(0x3a4a5a), bottom: hx(0x24282e), trim: hx(0xe0a030), robe: 'jacket', sleeves: 'tight', hat: 'cap', hatColor: hx(0xe0a030), skin: hx(0xc89870) },
  noble: { scale: 1.02, top: hx(0xd0d8e0), bottom: hx(0x5a6a8a), trim: hx(0x8ab0e0), robe: 'long', sleeves: 'wide', hat: 'bun', skin: hx(0xe8d0c0) },
  ferryman: { top: hx(0x2a3238), bottom: hx(0x1c2226), trim: hx(0x4a5a5a), robe: 'long', sleeves: 'wide', hat: 'douli', hatColor: hx(0x6a6048), skin: hx(0xa89078) },
  doctor: { top: hx(0xc8ccd0), bottom: hx(0x3a4048), trim: hx(0x2a9a7a), robe: 'long', sleeves: 'tight', hat: 'qing', hatColor: hx(0x2a3038), skin: hx(0xd8b090) },
  hooded: { top: hx(0x24202c), bottom: hx(0x18161c), trim: hx(0x6a4a9a), robe: 'long', sleeves: 'wide', hat: 'hood', hatColor: hx(0x24202c), eyes: hx(0xb48cff), glow: 0.6, skin: hx(0xb0a098) },
};

class Npc {
  rig: Rig;
  anim: Animator;
  pos = new THREE.Vector3();
  facing = 0;
  home = 0;
  cap: ReturnType<Game['phys']['capsule']>;
  plate: HTMLElement;
  mark: HTMLElement;
  private p: AnimParams;
  private idleT = Math.random() * 6;
  talking = false;
  private stool?: THREE.Group;
  constructor(private game: Game, public def: NpcDef, at: V3, faceTo: V3) {
    this.rig = new Rig({ ...LOOKS[def.look] });
    this.rig.material.uniforms.uNear.value = 1.3;
    this.anim = new Animator(this.rig);
    this.pos.set(at.x, at.y, at.z);
    this.home = this.facing = Math.atan2(faceTo.x - at.x, faceTo.z - at.z);
    game.pipe.scene.add(this.rig.group);
    if (def.pose === 'sit') {
      const sc = this.rig.spec.scale ?? 1, b = new GeoBuilder(0);
      b.cyl('solid', 0, 0, 0, 0.2, 0.24, 0.4 * sc, 8, hx(0x4a2f2a), { params: [0.2, 0, 0, 0] });
      b.cyl('solid', 0, 0.4 * sc, 0, 0.27, 0.27, 0.06, 8, hx(0x8a2a1e));
      this.stool = b.build();
      this.stool.position.set(at.x, at.y, at.z);
      this.stool.traverse((o) => { (o as THREE.Mesh).frustumCulled = false; o.matrixAutoUpdate = true; });
      game.pipe.scene.add(this.stool);
    }
    this.cap = game.phys.capsule(at.x, at.y + 0.9, at.z, 0.5, 0.4, G_ENEMY, G_WORLD);
    this.p = { speed: 0, fwd: 0, side: 0, vy: 0, mode: def.pose === 'sit' ? 'sit' : 'ground', stance: 'unarmed', turn: 0, pitch: 0, vx: 0, vz: 0, facing: this.facing };
    this.rig.material.uniforms.uDissolve.value = 0;
    const el = document.createElement('div');
    el.className = 'np';
    el.innerHTML = `<i class="nm"></i><b>${def.name}</b><span class="zh">${def.zh}</span>${def.title ? `<em>${def.title}</em>` : ''}`;
    game.hud.layer.appendChild(el);
    this.plate = el;
    this.mark = el.firstChild as HTMLElement;
  }
  update(dt: number) {
    const g = this.game, pl = g.player.pos;
    const dx = pl.x - this.pos.x, dz = pl.z - this.pos.z, d = Math.hypot(dx, dz);
    // turn to whoever comes close; go back to work when they leave
    const want = d < 6 && this.def.pose !== 'sit' ? Math.atan2(dx, dz) : this.home;
    let da = want - this.facing; da = Math.atan2(Math.sin(da), Math.cos(da));
    this.facing += da * Math.min(1, dt * 5);
    this.rig.group.position.copy(this.pos);
    this.rig.group.rotation.y = this.facing;
    this.p.facing = this.facing;
    this.p.turn = da;
    this.idleT -= dt;
    if (this.talking) { if (!this.anim.playing) this.anim.play(C.N_TALK, { fadeIn: 0.2 }); }
    else if (this.idleT < 0 && !this.anim.playing) {
      this.idleT = 4 + Math.random() * 7;
      const pose = this.def.pose;
      if (pose === 'sweep' || pose === 'hammer') this.anim.play(C.N_SWEEP, { fadeIn: 0.25 });
      else if (pose === 'wave' || (d < 12 && d > 5 && Math.random() < 0.5)) this.anim.play(C.N_WAVE, { fadeIn: 0.25 });
      else if (pose === 'pray') this.anim.play(C.N_CROUCH, { fadeIn: 0.3 });
    }
    // only animate what can be seen
    if (d < 60) this.anim.update(dt, this.p);
    this.rig.group.visible = d < 90;
  }
  dispose() {
    this.game.pipe.scene.remove(this.rig.group);
    if (this.stool) this.game.pipe.scene.remove(this.stool);
    this.rig.dispose();
    this.game.phys.removeCapsule(this.cap);
    this.plate.remove();
  }
}

interface Thing {
  def: InteractableDef;
  pos: THREE.Vector3;
  group: THREE.Group;
  beacon: THREE.Object3D;
  state: 'ready' | 'locked' | 'used';
  spin: number;
}

const KIND_COLOR: Record<InteractableDef['kind'], number> = {
  seal: 0x2dffa8, dock: 0x2dffa8, lever: 0xff5a36, terminal: 0x22e0ff, door: 0xff5a36, chest: 0xffd060, cache: 0xffd060,
  scroll: 0xffd060, shrine: 0xdff2ff, bell: 0xdff2ff, board: 0xffa630,
};
const KIND_VERB: Record<InteractableDef['kind'], string> = {
  seal: 'Touch the seal', dock: 'Call the Dragon Line', lever: 'Pull', terminal: 'Use', door: 'Enter', chest: 'Open', cache: 'Search',
  scroll: 'Take', shrine: 'Pray', bell: 'Ring', board: 'Read',
};

function thingMesh(kind: InteractableDef['kind']): { group: THREE.Group; beacon: THREE.Object3D } {
  const g = new GeoBuilder(0);
  const col = hx(KIND_COLOR[kind]);
  const gold = hx(0xd0a850), wood = hx(0x4a2f2a), iron = hx(0x2a2e36), paper = hx(0xe0d8c4), red = hx(0xb5382a);
  if (kind === 'chest') {
    g.box('solid', 0, 0.28, 0, 0.95, 0.56, 0.62, wood, { grad: 0.3 });
    g.box('solid', 0, 0.62, 0, 0.99, 0.16, 0.66, red);
    for (const x of [-0.32, 0.32]) g.box('solid', x, 0.36, 0, 0.1, 0.74, 0.68, gold, { params: [0.25, 0, 0, 0] });
    g.box('solid', 0, 0.44, 0.33, 0.16, 0.2, 0.05, gold, { params: [0.6, 0, 0, 0] });
  } else if (kind === 'cache') {
    g.box('solid', 0, 0.2, 0, 0.6, 0.4, 0.45, hx(0x6a5a40), { rotY: 0.4, grad: 0.3 });
    g.box('solid', 0, 0.22, 0, 0.64, 0.08, 0.1, red, { rotY: 0.4 });
    g.box('solid', 0, 0.22, 0, 0.1, 0.08, 0.5, red, { rotY: 0.4 });
  } else if (kind === 'scroll') {
    g.cyl('solid', 0, 0.95, 0, 0.07, 0.07, 0.5, 8, paper, { params: [0.5, 0, 0, 0] });
    g.cyl('solid', 0, 0.9, 0, 0.09, 0.09, 0.06, 8, red);
    g.cyl('solid', 0, 1.44, 0, 0.09, 0.09, 0.06, 8, red);
  } else if (kind === 'lever') {
    g.box('solid', 0, 0.35, 0, 0.3, 0.7, 0.3, iron, { grad: 0.3 });
    g.beam('solid', [0, 0.6, 0], [0.22, 1.25, 0], 0.07, 0.07, gold, undefined, [0.3, 0, 0, 0]);
    g.ball('solid', 0.24, 1.3, 0, 0.1, 0.1, 0.1, red, { seg: 6, rings: 4 });
  } else if (kind === 'terminal') {
    g.box('solid', 0, 0.6, 0, 0.7, 1.2, 0.3, iron, { grad: 0.3 });
    g.box('neon', 0, 0.85, 0.16, 0.5, 0.36, 0.02, col, { params: [1.8, 0, 0, 0.7] });
  } else if (kind === 'seal') {
    g.ball('neon', 0, 0, 0, 0.36, 0.44, 0.36, col, { params: [1, 0, 0, 0], seg: 4, rings: 2 });
    g.cyl('solid', 0, -0.06, 0, 0.5, 0.5, 0.05, 8, gold, { caps: false, params: [0.4, 0, 0, 0] });
  }
  const group = g.build();
  // beacon: a thread of light and a turning diamond, so nothing worth finding hides in the dusk
  const b = new GeoBuilder(0);
  const top = kind === 'seal' ? 1.2 : kind === 'scroll' ? 2.0 : 1.7;
  b.ball('neon', 0, top, 0, 0.1, 0.17, 0.1, col, { params: [2.6, 0, 0, 0.3], seg: 4, rings: 2 });
  b.cyl('neon', 0, top + 0.3, 0, 0.012, 0.004, 1.6, 4, col, { params: [1.4, 0, 0, 0], caps: false });
  const beacon = b.build();
  group.add(beacon);
  group.traverse((o) => { (o as THREE.Mesh).frustumCulled = false; o.matrixAutoUpdate = true; });
  return { group, beacon };
}

interface Gate { id: string; pos: THREE.Vector3; rot: number; w: number; group: THREE.Group; body: ReturnType<Game['phys']['addStatic']> | null; open: boolean; }

export class World {
  npcs: Npc[] = [];
  things: Thing[] = [];
  gates: Gate[] = [];
  private level = 0;
  private inside = new Set<string>();
  private spawned = new Set<string>();
  private pending: { key: string; s: NonNullable<WorldDirective['spawn']>[number] }[] = [];
  private tick = 0;
  private near: { kind: 'npc'; npc: Npc } | { kind: 'thing'; thing: Thing } | { kind: 'use'; use: World['uses'][number] } | null = null;
  // tracker
  private trk: HTMLElement;
  private trkKey = '';
  private extra = '';
  /** a block shown under the quest in the tracker (happenings) */
  setExtra(html: string) { if (html !== this.extra) { this.extra = html; this.trkKey = '#'; } }
  private marks: HTMLElement[] = [];
  markPos: { p: THREE.Vector3; label: string; cls: string }[] = [];
  private lastSafe = new THREE.Vector3();
  /** set by other systems to add markers: boss, dungeon door... */
  extraMarks: { p: V3; label: string; cls?: string }[] = [];
  onInteract: ((id: string, def: InteractableDef, ok: boolean) => void)[] = [];
  /** other systems may claim a quest pack (the gang on the train roof) */
  /** a hook that takes a quest pack returns true, or the enemies it made so they are brought back if the level is wiped */
  spawnHooks: ((quest: string, s: NonNullable<WorldDirective['spawn']>[number]) => boolean | Enemy[])[] = [];
  /** quest packs in the world: who was spawned for which step */
  private packs = new Map<string, { s: NonNullable<WorldDirective['spawn']>[number]; mobs: Enemy[] }>();
  /** extra things to use in the world: rides, dungeon doors */
  uses: { test: () => boolean; prompt: () => string; use: () => void }[] = [];

  constructor(private game: Game) {
    const el = document.createElement('div');
    el.className = 'trk';
    game.hud.layer.appendChild(el);
    this.trk = el;
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); game.menus?.open('quests'); });
    game.onRpg.push((e) => this.onRpg(e));
    for (const d of game.rpg.activeDirectives()) this.directive(d.quest, d.directive, true);
    this.buildGates();
  }

  // ---------------------------------------------------------------- positions
  /** where a place is, in the world (any level) */
  placePos(id: string, out = new THREE.Vector3()): THREE.Vector3 | null {
    const b = this.game.build?.places.get(id);
    if (b) return out.set(b.x, b.y, b.z);
    const p = PLACE_BY_ID[id];
    if (!p) return null;
    return out.set(p.x, floorY(p.level) + (p.dy ?? 0), p.z);
  }
  placeLevel(id: string): number {
    return PLACE_BY_ID[id]?.level ?? (id.startsWith('dock_') ? Number(id.slice(5)) : this.game.level);
  }
  /** a spot near a place, dropped onto whatever is solid there */
  resolve(place: string, dx = 0, dz = 0, dy = 0): THREE.Vector3 | null {
    const p = this.placePos(place);
    if (!p) return null;
    p.x += dx; p.z += dz; p.y += dy;
    const hit = this.game.phys.cast(p.x, p.y + 1.7, p.z, 0, -1, 0, 9);
    if (hit) p.y = p.y + 1.7 - hit.t;
    return p;
  }

  // ---------------------------------------------------------------- level life
  private enter(level: number) {
    const g = this.game, rpg = g.rpg;
    this.level = level;
    for (const n of this.npcs) n.dispose();
    this.npcs.length = 0;
    for (const t of this.things) g.pipe.scene.remove(t.group);
    this.things.length = 0;
    this.inside.clear();
    for (const def of rpg.content.npcs) {
      if (this.placeLevel(def.place) !== level) continue;
      const at = this.resolve(def.place, def.dx ?? 0, def.dz ?? 0);
      const c = this.placePos(def.place);
      if (!at || !c) continue;
      if (Math.hypot(c.x - at.x, c.z - at.z) < 0.5) c.z += 3;
      this.npcs.push(new Npc(g, def, at, c));
    }
    const seals = new Map<number, V3>();
    for (const s of g.build?.spots ?? []) if (s.kind === 'seal') seals.set(s.data?.level ?? level, s);
    for (const def of rpg.content.interactables) {
      if (this.placeLevel(def.place) !== level) continue;
      let at: THREE.Vector3 | null;
      const m = /^seal_(\d)$/.exec(def.id);
      if (m && seals.has(Number(m[1]))) { const s = seals.get(Number(m[1]))!; at = new THREE.Vector3(s.x, s.y, s.z); }
      else at = this.resolve(def.place, def.dx ?? 0, def.dz ?? 0, def.dy ?? 0);
      if (!at) continue;
      const { group, beacon } = thingMesh(def.kind);
      group.position.copy(at);
      group.rotation.y = (at.x * 7 + at.z * 3) % 6.28;
      g.pipe.scene.add(group);
      this.things.push({ def, pos: at, group, beacon, state: 'ready', spin: Math.random() * 6 });
    }
    this.refreshThings();
    // quest packs that were waiting for this level
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const p = this.pending[i];
      if (this.placeLevel(p.s.place) === level) { this.pending.splice(i, 1); this.spawnPack(p.key, p.s); }
    }
  }

  private refreshThings() {
    const rpg = this.game.rpg;
    for (const t of this.things) {
      const d = t.def;
      const once = d.once ?? (d.kind === 'chest' || d.kind === 'cache' || !!d.collectible);
      const used = !!rpg.state.flags[`used:${d.id}`];
      t.state = once && used ? 'used' : d.locked && !rpg.isEnabled(d.id) ? 'locked' : 'ready';
      if (d.kind === 'dock' && !rpg.state.abilities.dragonLine) t.state = 'locked';
      t.beacon.visible = t.state === 'ready' && !(d.kind === 'dock' && rpg.state.docks.includes(this.level));
      // taken things are gone; an opened chest stays, dark
      if (t.state === 'used' && (d.kind === 'scroll' || d.kind === 'cache')) t.group.visible = false;
      if (d.kind === 'seal') t.group.scale.setScalar(used ? 1.25 : 0.8);
    }
    for (const gt of this.gates) this.setGate(gt, !!rpg.state.flags[`used:${gt.id}`] || !!rpg.state.flags[`open:${gt.id}`]);
  }

  // ---------------------------------------------------------------- gates (dungeon doors)
  private buildGates() {
    const g = this.game;
    for (const s of g.city.shafts.spots) {
      if (s.kind !== 'gate') continue;
      const b = new GeoBuilder(0);
      const w = s.data?.w ?? 3, red = hx(0x8a2a1e), gold = hx(0xd0a850);
      for (let i = 0; i <= 6; i++) b.box('solid', 0, 1.3, -w / 2 + (w * i) / 6, 0.12, 2.6, 0.12, red);
      for (const y of [0.4, 1.5, 2.5]) b.box('solid', 0, y, 0, 0.16, 0.14, w + 0.2, gold, { params: [0.3, 0, 0, 0] });
      b.ball('neon', 0.12, 1.5, 0, 0.16, 0.16, 0.16, hx(0xb48cff), { params: [2.6, 0, 0, 0.3], seg: 6, rings: 4 });
      const group = b.build();
      group.position.set(s.x, s.y, s.z);
      group.rotation.y = s.rot;
      group.traverse((o) => { (o as THREE.Mesh).frustumCulled = false; o.matrixAutoUpdate = true; });
      g.pipe.scene.add(group);
      this.gates.push({ id: s.data.id, pos: new THREE.Vector3(s.x, s.y, s.z), rot: s.rot, w, group, body: null, open: true });
    }
    for (const gt of this.gates) { gt.open = true; this.setGate(gt, false); }
  }
  private setGate(gt: Gate, open: boolean) {
    if (gt.open === open) return;
    gt.open = open;
    gt.group.visible = !open;
    const ph = this.game.phys;
    if (!open && !gt.body) gt.body = ph.addStatic([{ x: gt.pos.x, y: gt.pos.y + 1.5, z: gt.pos.z, hx: 0.2, hy: 1.5, hz: gt.w / 2, rotY: gt.rot }]);
    else if (open && gt.body) { ph.world.removeRigidBody(gt.body); gt.body = null; }
  }
  /** dungeon scripts open their inner gates through this */
  openGate(id: string) {
    this.game.rpg.state.flags[`open:${id}`] = true;
    this.refreshThings();
  }

  // ---------------------------------------------------------------- quests -> world
  private onRpg(e: RpgEvent) {
    const hud = this.game.hud;
    switch (e.type) {
      case 'world': this.directive(e.quest, e.directive, false); this.refreshThings(); break;
      case 'quest_started': { const q = this.quest(e.quest); if (q) { hud.banner(q.zh ?? '任務', q.name, q.kind === 'main' ? 'Main quest' : q.kind === 'bounty' ? 'Bounty' : 'Side quest'); this.game.sfx('quest_accept'); } this.trkKey = ''; break; }
      case 'quest_step': this.game.sfx('quest_step'); this.trkKey = ''; this.refreshThings(); break;
      case 'objective': this.trkKey = ''; break;
      case 'quest_done': {
        const q = this.quest(e.quest);
        hud.banner('成', q?.name ?? 'Quest', 'Complete');
        this.game.sfx('quest_done');
        this.game.fx.sparkle(this.game.player.pos, 0xffd27a, 40, 3);
        this.trkKey = '';
        this.refreshThings();
        break;
      }
      case 'quest_available': this.trkKey = ''; break;
      case 'ability': hud.toast(e.ability === 'grapple' ? 'Wrist grapple unlocked' : e.ability === 'glide' ? 'Umbrella glide unlocked: hold jump in the air, tap to fold' : 'The Dragon Line answers you', 0x2dffa8); this.refreshThings(); break;
      case 'weapon': { const w = this.game.rpg.content.weapons[e.weapon]; hud.banner(w.zh, w.name, e.tier > 1 ? `Tier ${e.tier}` : 'New weapon'); break; }
      case 'collectible': hud.toast(`${e.have} / ${e.of} collected`, 0xffd060); break;
      case 'loot': if (e.pos) this.game.fx.sparkle(e.pos as THREE.Vector3, 0xffd27a, 10, 1.2); break;
    }
  }
  private quest(id: string) {
    return this.game.rpg.content.quests.find((q) => q.id === id);
  }
  private directive(quest: string, d: WorldDirective, replay: boolean) {
    const key = `${quest}:${this.game.rpg.state.quests[quest]?.step ?? 0}`;
    if (d.banner && !replay) { const [zh, en] = d.banner.split(' · '); this.game.hud.banner(en ? zh : '', en ?? zh, ''); }
    (d.spawn ?? []).forEach((s, i) => {
      const k = `${key}:${i}`;
      if (this.spawned.has(k)) return;
      if (this.placeLevel(s.place) === this.game.level && this.game.build) this.spawnPack(k, s);
      else if (!this.pending.some((p) => p.key === k)) this.pending.push({ key: k, s });
    });
    if (d.happening) this.game.startHappening?.(d.happening);
  }
  private spawnPack(key: string, s: NonNullable<WorldDirective['spawn']>[number]) {
    const quest = key.split(':')[0];
    for (const h of this.spawnHooks) {
      const r = h(quest, s);
      if (!r) continue;
      this.spawned.add(key);
      if (Array.isArray(r)) this.packs.set(key, { s, mobs: r });
      return;
    }
    const at = this.resolve(s.place);
    if (!at) return;
    this.spawned.add(key);
    const pack = this.game.enemies.spawnPack(s.typeId, s.count, at.x, at.y, at.z, { level: s.level, elite: s.elite, place: s.place, radius: Math.min(10, (PLACE_BY_ID[s.place]?.r ?? 8) * 0.7) });
    for (const e of pack) e.relentless = true;
    this.packs.set(key, { s, mobs: pack });
  }
  /**
   * Changing level, dying and the Dragon Line all wipe the enemies. A quest pack that was wiped
   * rather than killed has to come back, or the step can never be finished.
   */
  private restorePacks() {
    const g = this.game, all = g.enemies.all;
    if (!g.build || g.warping || g.player.dead) return;
    for (const [key, p] of this.packs) {
      const [quest, step] = key.split(':');
      const q = g.rpg.state.quests[quest];
      if (!q || q.state !== 'active' || String(q.step ?? 0) !== step) { this.packs.delete(key); continue; }
      const lost = p.mobs.filter((e) => e.alive && !all.includes(e)).length;
      if (!lost || this.placeLevel(p.s.place) !== g.level || g.build.level !== g.level) continue;
      const kept = p.mobs.filter((e) => all.includes(e));
      this.packs.delete(key);
      this.spawned.delete(key);
      this.spawnPack(key, { ...p.s, count: lost });
      const now = this.packs.get(key);
      if (now) now.mobs.push(...kept);
    }
  }

  // ---------------------------------------------------------------- interaction
  private use(t: Thing) {
    const g = this.game, d = t.def, rpg = g.rpg;
    if (d.kind === 'dock') {
      if (!rpg.state.abilities.dragonLine) { g.hud.toast('The Dragon Line is asleep', 0xaab4c8); g.sfx('ui_deny'); return; }
      const first = !rpg.state.docks.includes(this.level);
      rpg.interact(d.id);
      if (first) { g.hud.toast(`${LEVELS[this.level - 1].name} dock attuned`, 0x2dffa8); g.fx.slam(t.pos, 4, 0x2dffa8); g.sfx('seal_relight'); }
      rpg.setCheckpoint(this.level, t.pos.x + 2, t.pos.y, t.pos.z + 2);
      g.menus?.open('travel');
      this.refreshThings();
      return;
    }
    const res = rpg.interact(d.id);
    for (const f of this.onInteract) f(d.id, d, res.ok);
    if (!res.ok) {
      g.sfx('ui_deny');
      g.hud.toast(res.reason === 'locked' ? (d.kind === 'door' ? 'Sealed. Not yet.' : 'Nothing happens. Not yet.') : res.reason === 'used' ? 'Empty' : '…', 0xaab4c8);
      return;
    }
    const p = t.pos, col = KIND_COLOR[d.kind];
    switch (d.kind) {
      case 'seal': g.sfx('seal_relight', p); g.fx.slam(p, 7, col); g.fx.sparkle(p, col, 60, 4); g.fx.light(p, col, 22, 1.6); g.cam.shake(0.4); g.slowmo(0.4, 0.5); break;
      case 'chest': case 'cache': g.sfx('chest_open', p); g.fx.sparkle(p, col, 26, 1.6); g.fx.light(p, col, 8, 0.5); break;
      case 'scroll': g.sfx('pickup', p); g.fx.sparkle(p, col, 16, 1.2); break;
      case 'lever': case 'terminal': g.sfx('lever', p); g.fx.clang(p, new THREE.Vector3(0, 1, 0), col); g.cam.shake(0.2); break;
      case 'bell': g.sfx('bell', p); g.fx.slam(p, 5, col); g.cam.shake(0.25); break;
      case 'shrine': g.sfx('heal', p); g.fx.sparkle(p, 0xffd27a, 24, 2); g.hud.toast('Rested. The way back is remembered.', 0xffd27a); rpg.setCheckpoint(this.level, g.player.pos.x, g.player.pos.y, g.player.pos.z); break;
      case 'board': g.menus?.open('board'); break;
      case 'door': g.sfx('door', p); break;
    }
    this.refreshThings();
  }

  // ---------------------------------------------------------------- frame
  update(dt: number, real: number) {
    const g = this.game, pl = g.player, hud = g.hud;
    if (!g.build) return;
    if (g.level !== this.level || g.build.level !== this.level) { if (g.build.level === g.level) this.enter(g.level); else return; }
    const dlg = g.dialogue?.active, menu = g.menus?.isOpen;

    // ---- people
    let best = 3.0;
    this.near = null;
    for (const n of this.npcs) {
      n.update(dt);
      const d = Math.hypot(n.pos.x - pl.pos.x, n.pos.z - pl.pos.z);
      if (d < best && Math.abs(n.pos.y - pl.pos.y) < 2.5) { best = d; this.near = { kind: 'npc', npc: n }; }
      // name plate
      const show = d < 16 && !menu && !dlg && hud.project({ x: n.pos.x, y: n.pos.y + 2.05 * (n.rig.spec.scale ?? 1), z: n.pos.z }, _s);
      n.plate.classList.toggle('on', !!show);
      if (show) n.plate.style.transform = `translate(${_s.x.toFixed(1)}px,${_s.y.toFixed(1)}px) translate(-50%,-100%)`;
    }
    // ---- things
    for (const t of this.things) {
      if (!t.group.visible) continue;
      t.spin += dt;
      t.beacon.rotation.y = t.spin * 1.6;
      t.beacon.position.y = Math.sin(t.spin * 2) * 0.06;
      if (t.def.kind === 'seal') { t.group.rotation.y = t.spin * 0.7; t.group.position.y = t.pos.y + Math.sin(t.spin * 1.3) * 0.08; }
      if (t.state === 'used') continue;
      const d = t.pos.distanceTo(pl.pos);
      if (d < best + 0.4 && !(t.state === 'locked' && t.def.kind !== 'door' && t.def.kind !== 'dock' && t.def.kind !== 'seal')) { best = d - 0.4; this.near = { kind: 'thing', thing: t }; }
    }
    if (!this.near) for (const u of this.uses) if (u.test()) { this.near = { kind: 'use', use: u }; break; }
    // ---- prompt + use
    const can = !dlg && !menu && !pl.dead && pl.st !== 'busy';
    const near = can ? this.near : null;
    hud.prompt = !near ? '' : near.kind === 'npc' ? `Talk · ${near.npc.def.name}` : near.kind === 'use' ? near.use.prompt() : near.thing.def.prompt || KIND_VERB[near.thing.def.kind];
    for (const n of this.npcs) n.talking = !!dlg && this.talkingTo === n;
    // conversation framing: step in past the Courier's shoulder and hold on the speaker
    if (dlg && this.talkingTo) {
      const n = this.talkingTo, sc = n.rig.spec.scale ?? 1, sit = n.def.pose === 'sit' ? 0.72 : 1;
      // always from the front: the speaker's own facing (seated folk do not turn)
      const dx = Math.sin(n.facing), dz = Math.cos(n.facing);
      const back = 3.1 * (0.6 + 0.4 * sc);
      const cine = this.cine;
      cine.pos.set(n.pos.x + dx * back - dz * 0.9, n.pos.y + 1.45 * sc * sit, n.pos.z + dz * back + dx * 0.9);
      cine.look.set(n.pos.x, n.pos.y + (g.cam.portrait ? 0.95 : 1.3) * sc * sit, n.pos.z);
      g.cam.cine = cine;
      // a soft lantern fill so faces read against the blue hour
      g.fx.hold({ x: n.pos.x + dx * 1.6 + dz * 0.8, y: n.pos.y + 1.9 * sc, z: n.pos.z + dz * 1.6 - dx * 0.8 }, 0xffdcb0, 6, 1.1);
      this.cineOn = true;
    } else if (this.cineOn) { this.cineOn = false; g.cam.cine = null; this.talkingTo = null; }
    if (near && g.input.consume('interact')) {
      if (near.kind === 'npc') { this.talkingTo = near.npc; pl.facing = Math.atan2(near.npc.pos.x - pl.pos.x, near.npc.pos.z - pl.pos.z); g.dialogue?.talk(near.npc.def.id); }
      else if (near.kind === 'use') near.use.use();
      else this.use(near.thing);
    }

    // ---- slower checks: places, markers, checkpoints
    this.tick -= real;
    if (this.tick <= 0) {
      this.tick = 0.25;
      this.places();
      this.restorePacks();
      this.questMarks();
      this.tracker();
      if (pl.grounded && !pl.dead && !pl.mount) this.lastSafe.copy(pl.pos);
    }
    // the black water of the Sump takes a bite and spits you back on the quay
    if (this.level === 1 && pl.pos.y < WATER_Y - 0.9 && !pl.dead && !g.warping) {
      const p = pl.pos;
      g.fx.slam({ x: p.x, y: WATER_Y, z: p.z }, 4, 0x9ad0e0);
      g.fx.sparkle({ x: p.x, y: WATER_Y + 0.3, z: p.z }, 0xbfe8ff, 50, 4);
      g.sfx('land_heavy', p);
      pl.teleport(this.lastSafe.x, this.lastSafe.y + 0.4, this.lastSafe.z);
      pl.hurt(g.rpg.stats().maxHp * 0.08, null, 0);
      hud.toast('黑水 · The black water bites', 0x9ad0e0);
    }
    this.drawMarks();
  }
  private talkingTo: Npc | null = null;
  private cine = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 36, k: 5 };
  cineOn = false;
  /** last place the Courier stood on solid ground (for the black water) */
  get safe(): THREE.Vector3 { return this.lastSafe; }

  private places() {
    const g = this.game, pl = g.player.pos;
    if (!g.build) return;
    for (const [id, p] of g.build.places) {
      const inR = Math.hypot(p.x - pl.x, p.z - pl.z) < p.r && Math.abs(p.y - pl.y) < 7;
      if (inR && !this.inside.has(id)) {
        this.inside.add(id);
        g.rpg.dispatch({ type: 'place_entered', place: id });
        const def = PLACE_BY_ID[id];
        if (def && def.r >= 6 && !g.rpg.state.flags[`seen:${id}`]) {
          g.rpg.state.flags[`seen:${id}`] = true;
          g.hud.banner(def.zh, def.name, 'Discovered');
          g.sfx('banner', undefined, 0.6);
        }
        if (id === 'square' || id.startsWith('dock_')) g.rpg.setCheckpoint(this.level, p.x, p.y, p.z + (id === 'square' ? 12 : 0));
      } else if (!inR && this.inside.has(id) && Math.hypot(p.x - pl.x, p.z - pl.z) > p.r + 4) this.inside.delete(id);
    }
  }

  /** nearest way up or down from here: a well stair, or failing that the Throat */
  private route(up: boolean, out: THREE.Vector3): string {
    const pl = this.game.player.pos, L = this.level;
    let bd = 1e9, name = 'the Throat';
    out.set(38, floorY(L), -38);
    for (const w of WELLS) {
      if (!hasStair(w) || !wellTouches(w, L) || !(up ? w.to > L : w.from < L)) continue;
      const a = up ? stairAngle(w, L) : stairAngle(w, L) - 8 / w.r;
      const x = w.x + Math.cos(a) * (w.r - 1.6), z = w.z + Math.sin(a) * (w.r - 1.6);
      const d = Math.hypot(x - pl.x, z - pl.z);
      if (d < bd) { bd = d; out.set(x, floorY(L), z); name = w.name; }
    }
    return name;
  }

  private questMarks() {
    const g = this.game, rpg = g.rpg;
    this.markPos.length = 0;
    const q = rpg.tracked();
    const tmp = new THREE.Vector3();
    if (q) {
      const seen = new Set<string>();
      for (const id of q.targets) {
        const lv = this.placeLevel(id);
        if (lv === this.level) {
          const p = this.placePos(id);
          if (p && !seen.has(id)) { seen.add(id); this.markPos.push({ p: p.clone().setY(p.y + 2.4), label: PLACE_BY_ID[id]?.name ?? '', cls: q.kind }); }
        } else {
          const up = lv > this.level, key = up ? '^' : 'v';
          if (seen.has(key)) continue;
          seen.add(key);
          const via = this.route(up, tmp);
          this.markPos.push({ p: tmp.clone().setY(tmp.y + 2.4), label: `${up ? '↑' : '↓'} ${LEVELS[lv - 1].name} · ${via}`, cls: q.kind + ' route' });
        }
      }
    }
    for (const m of this.extraMarks) this.markPos.push({ p: new THREE.Vector3(m.p.x, m.p.y + 2.4, m.p.z), label: m.label, cls: m.cls ?? 'main' });
    // NPC marks: someone has work for you, or is waiting for you
    for (const n of this.npcs) {
      const f = rpg.questsFromNpc(n.def.id);
      const waiting = !!q && q.targets.includes(n.def.place) && this.waitingFor(n.def.id);
      n.mark.textContent = waiting ? '?' : f.available.length ? '!' : '';
      n.mark.className = 'nm' + (waiting ? ' q' : '');
    }
  }
  private waitingFor(npc: string): boolean {
    const rpg = this.game.rpg;
    for (const v of rpg.questViews('active')) {
      const def = this.quest(v.id);
      const step = def?.steps[v.stepIndex];
      if (step?.objectives.some((o, i) => o.type === 'talk' && o.npc === npc && !v.objectives[i]?.done)) return true;
    }
    return false;
  }

  private tracker() {
    const q = this.game.rpg.tracked();
    const key = q ? `${q.id}|${q.stepIndex}|${q.objectives.map((o) => o.count).join(',')}` : '';
    if (key === this.trkKey) return;
    this.trkKey = key;
    if (!q) { this.trk.innerHTML = this.extra; this.trk.classList.toggle('on', !!this.extra); return; }
    const kind = q.kind === 'main' ? '主' : q.kind === 'bounty' ? '賞' : '支';
    this.trk.classList.add('on');
    this.trk.innerHTML = `<div class="tq ${q.kind}"><i>${kind}</i><b>${q.name}</b></div><div class="ts">${q.stepTitle}</div>` +
      q.objectives.map((o) => `<div class="to${o.done ? ' done' : ''}"><u></u><span>${o.text}${o.of > 1 ? ` <em>${o.count}/${o.of}</em>` : ''}</span></div>`).join('') +
      (q.hint ? `<div class="th">${q.hint}</div>` : '') + this.extra;
  }

  private drawMarks() {
    const g = this.game, hud = g.hud, pl = g.player.pos;
    const hide = g.menus?.isOpen || g.dialogue?.active;
    const W = window.innerWidth, H = window.innerHeight;
    while (this.marks.length < this.markPos.length) { const el = document.createElement('div'); el.className = 'wm'; el.innerHTML = '<i></i><span></span><em></em>'; hud.layer.appendChild(el); this.marks.push(el); }
    for (let i = 0; i < this.marks.length; i++) {
      const el = this.marks[i], m = this.markPos[i];
      if (!m || hide) { el.classList.remove('on'); continue; }
      const front = hud.project(m.p, _s);
      let x = _s.x, y = _s.y;
      const mx = 34, top = 96, bot = H * 0.56;
      let edge = false;
      if (!front) { x = W - x; y = bot; edge = true; }
      if (x < mx) { x = mx; edge = true; } else if (x > W - mx) { x = W - mx; edge = true; }
      if (y < top) { y = top; edge = true; } else if (y > bot) { y = bot; edge = true; }
      const d = Math.round(m.p.distanceTo(pl));
      el.className = `wm on ${m.cls}${edge ? ' edge' : ''}${d < 9 ? ' close' : ''}`;
      el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      (el.children[1] as HTMLElement).textContent = edge && !m.cls.includes('route') ? '' : m.label;
      (el.children[2] as HTMLElement).textContent = `${d} m`;
    }
  }
}
