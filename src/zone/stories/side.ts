// A small game of the side stories (src/side/games: its rules, with numbers in story/games.json) played on real ground: a yard, a lane, a landing. The rules think in
// metres of their own, with him looking along -z as it begins; here they get a zero point and a direction, and the men, lamps, buttons, lines and sounds they speak of become real.
//
//   const yard = await Side.make(t, { game: 'night-round', at: { x: 12, y: 4, z: -80 }, turn: Math.PI / 2, wears: () => GUARD });   // in the story's `begin`
//   acts: { yard: () => yards.get(t)!.act() }                                                                                        // in the story
//
// What the rules call walls, cars, beams and jars is not built here: the story's place has them where its numbers say, and moves its own things in `shows`.
import * as THREE from 'three/webgpu';
import { color, float, length, positionLocal, smoothstep, uniform, varying } from 'three/tsl';
import './side.css';
import type { Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { angDiff, Rng } from '../../core/rng';
import type { Foe } from '../../foes/foe';
import { send } from '../../foes/kinds';
import type { HeroState } from '../../hero/state';
import { M } from '../../metrics';
import { Standing } from '../../one/standing';
import type { Game, Man, Show, World } from '../../side/game';
import { GAMES, make, type Part } from '../../side/kinds';
import { Sounds } from '../../side/sounds';
import { partsOf } from '../../yard/parts';
import type { Offer } from '../open';
import { GetsUp } from './gets-up';
import type { Act, Role, Tools } from './story';

export interface SideOf {
  /** its name in story/games.json, and which of its parts (the first) */ game: string; part?: number;
  /** numbers of this place's own, in place of those there */ data?: Readonly<Record<string, unknown>>;
  /** the rules' zero on this ground, and how far their way ahead (-z) is turned from the city's (rad, to the left) */ at: Vec; turn?: number;
  /** how somebody is dressed whom the rules bring along. Whoever is one of the story's own people keeps the body he has */ wears?(m: { id: string; dress: string }): Role;
  /** people in it whom the story draws itself (in `shows`): they are left alone here */ without?: readonly string[];
  /** a crowd of nameless people has bodies for so many only: those nearest to him */ most?: number;
  /** where the ground isn't level: how much higher than `at` it is there (x and z of the rules). For the rules it stays flat, and beams rise with it */ rises?(x: number, z: number): number;
  /** it begins when he is so near its beginning (m; 3), or by a button there */ near?: number; press?: string;
  /** so far from its beginning, and from everybody in it, he has left it, and it begins anew (m; 45) */ leaves?: number;
  /** puts one of the foes of a real fight there, awake or asleep: spread `as` into fight.spawn. `n`: which of all, `wave`: which time they come */ sends?(f: { kind: string; at: Vec; n: number; wave: number }, as: { den: string; committed: true }): Foe;
  /** a line's cue has just fallen (it is said by itself) */ cue?(name: string): void;
  /** he has just answered a choice with what he did, and the men still stand: `foes`. The story goes on when the game is over */ answers?(option: string, foes: readonly Foe[]): void;
  /** he has struck one of the men who only walk there. The rules know nothing of it */ struck?(id: string, side: Side): void;
  /** once a picture: all the rules show, in their own metres, for what the place itself moves (`side.world` turns it) */ shows?(show: Show, side: Side, dt: number): void;
  /** the men who fought stay when it is over: the story takes them (`side.foes`) */ keeps?: true;
  /** he sits, hangs or stands before a shelf in it, and only his hands are free */ pins?: { lens(): Lens; body(): HeroState; /** things to choose from, and where they are: a finger, the mouse or Tab and Enter */ picks?: Readonly<Record<string, { at: Vec; /** what it is, for whoever can't see it */ says: string }>> };
}

interface Body { s: Standing; dress: string; id: string | null; own: boolean; lamp: Lamp | null; lain: number }
const LOOSE = { reach: 2.2 }, RED = new THREE.Color(1, 0.12, 0.05), WARM = new THREE.Color(1, 0.72, 0.36);

/** what somebody with a lamp sees, as light on the floor before him; and the lamp in his hand */
export class Lamp {
  readonly group = new THREE.Group(); private readonly tone = uniform(WARM.clone()); private readonly fan: THREE.Mesh; private readonly glass: THREE.Mesh; private readonly hand = new THREE.Vector3();
  constructor(far: number, wide: number) {
    const lit = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), r = length(varying(positionLocal)).div(far);
    lit.name = 'Lamp on the floor'; lit.colorNode = this.tone; lit.opacityNode = float(1).sub(smoothstep(0.1, 1, r)).mul(0.34).add(float(1).sub(smoothstep(0, 0.03, r.sub(0.97).abs())).mul(0.16));
    this.fan = new THREE.Mesh(new THREE.CircleGeometry(far, 28, Math.PI / 2 - wide, wide * 2).rotateX(Math.PI / 2), lit); this.fan.renderOrder = 2;
    const glow = new THREE.MeshBasicNodeMaterial(); glow.name = 'Lamp in a hand'; glow.colorNode = color(this.tone as never).mul(5); this.glass = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.13, 10), glow); this.group.add(this.fan, this.glass);
  }
  draw(at: Vec, facing: number, sure: number, grip: THREE.Object3D): void { this.fan.position.set(at.x, at.y + 0.04, at.z); this.fan.rotation.y = facing; this.tone.value.copy(WARM).lerp(RED, sure); grip.updateWorldMatrix(true, false); grip.getWorldPosition(this.hand); this.glass.position.set(this.hand.x, this.hand.y - 0.17, this.hand.z); }
  stop(): void { this.group.removeFromParent(); for (const m of [this.fan, this.glass]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
}

/** a button over each thing on the shelf, as large as a finger */
class Picks {
  private readonly all: { id: string; /** (looked at anew each time: things are laid out again between two rounds) */ thing: { at: Vec; says: string }; el: HTMLButtonElement }[]; private readonly v = new THREE.Vector3();
  constructor(of: NonNullable<NonNullable<SideOf['pins']>['picks']>, pick: (id: string) => void) { this.all = Object.entries(of).map(([id, thing]) => { const el = document.createElement('button'); el.type = 'button'; el.className = 'side-pick'; el.onclick = () => pick(id); document.body.append(el); return { id, thing, el }; }); }
  draw(camera: THREE.PerspectiveCamera, game: Game): void {
    const there = game.table; for (const { id, thing: { at, says }, el } of this.all) { if (el.getAttribute('aria-label') !== says) el.setAttribute('aria-label', says); const on = !!there?.spots.some((s) => s.id === id), p = this.v.set(at.x, at.y, at.z).project(camera); el.hidden = !on || p.z > 1; el.style.left = `${(p.x + 1) * 50}%`; el.style.top = `${(1 - p.y) * 50}%`; el.setAttribute('aria-pressed', String(!!there?.taken.includes(id))); }
  }
  stop(): void { for (const { el } of this.all) el.remove(); }
}

export class Side {
  /** the rules, as they stand now */ game!: Game; /** those of a real fight in it */ foes: Foe[] = [];
  private readonly bodies: Body[] = []; private own: Sounds | null = null; private on = false; private told = false; private pressed = false; private was: Vec | null = null; private hits = 0; private wave = 0; private blow: unknown = null; private readonly part: Part; private readonly sin: number; private readonly cos: number;
  private constructor(private readonly t: Tools, readonly of: SideOf) { const e = GAMES[of.game], p = e?.parts[of.part ?? 0]; if (!p) throw new Error(`story/games.json has no game ${of.game} ${of.part ?? 0}`); this.part = { ...p, ...of.data }; this.sin = Math.sin(of.turn ?? 0); this.cos = Math.cos(of.turn ?? 0); this.anew(); }
  /** once, as the place opens: the bodies of all it brings along are made here */
  static async make(t: Tools, of: SideOf): Promise<Side> {
    const side = new Side(t, of); for (const m of side.nearest(side.game.show().men, side.game.start)) if (!t.cast.made(m.id) && !of.without?.includes(m.id)) await side.body(m); return side;
  }
  /** with `most`: the story's own people, and of the others those who are nearest */
  private nearest(men: readonly Man[], him: Vec): readonly Man[] {
    const { most } = this.of; if (most === undefined) return men; const own = men.filter((m) => this.t.cast.made(m.id)), far = (m: Man): number => Math.hypot(m.at.x - him.x, m.at.z - him.z);
    return [...own, ...men.filter((m) => !own.includes(m)).sort((a, b) => far(a) - far(b)).slice(0, most)];
  }
  private async body(m: Man): Promise<void> {
    const { wears } = this.of; if (!wears) throw new Error(`nobody says what ${m.id} wears in ${this.of.game}`); const role = wears(m), s = new Standing(this.t.props.group, role, { x: 0, z: 0, facing: 0 }, { parts: await partsOf(role), holds: true });
    s.body.group.visible = false; (this.t.o.game.light as { edge?: { on(o: unknown): void } }).edge?.on(s.body.group); await this.t.props.makes(s.body.group); this.bodies.push({ s, dress: m.dress, id: null, own: true, lamp: null, lain: 0 });
  }
  /** a point of the rules in the city, and back; and a direction */
  world(p: Vec): Vec { const { at } = this.of; return { x: at.x + p.x * this.cos + p.z * this.sin, y: at.y + p.y + (this.of.rises?.(p.x, p.z) ?? 0), z: at.z - p.x * this.sin + p.z * this.cos }; }
  local(p: Vec): Vec { const { at } = this.of, x = p.x - at.x, z = p.z - at.z, lx = x * this.cos - z * this.sin, lz = x * this.sin + z * this.cos; return { x: lx, y: p.y - at.y - (this.of.rises?.(lx, lz) ?? 0), z: lz }; }
  facing(f: number): number { return f + (this.of.turn ?? 0); }
  /** where it begins */
  get start(): Vec { return this.world(this.game.start); }
  private anew(): void { this.game = make(this.part, new Rng(Date.now() >>> 0)); this.on = this.told = false; this.was = null; this.wave = 0; const { fight } = this.t.o; for (const f of this.foes) if (f.alive) fight.remove(f); this.foes = []; }
  private hear(name: string, at?: Vec, loud = 1): void { const { game, audio } = this.t.o; if (!this.own) { const e = audio?.into('sfx'); if (!e) return; this.own = new Sounds(e.ctx, e.to); } this.own.play(name, at && this.world(at), loud, game.camera.position, game.cam.yaw); }

  // ---------------------------------------------------------------- the rules' side of it
  private get left(): Foe[] { return this.foes.filter((f) => f.alive && !f.yielded); }
  private says(name: string): void { this.t.cue(name); this.of.cue?.(name); }
  private ticks(dt: number): void {
    const { t, of, game } = this, { o } = t, { hero, fight } = o.game, { fighter } = fight, him = this.local(hero.pos), speed = this.was ? Math.hypot(hero.pos.x - this.was.x, hero.pos.z - this.was.z) / dt : 0, press = this.pressed, ask = game.asking; this.was = { ...hero.pos }; this.pressed = false;
    // (a held button has been held already when it says so: the street's own button counts the time)
    if (press && ask && (ask.how === 'hold' || ask.how === 'wind' || ask.how === 'both')) ask.help = 1e6;
    const foe = (id: number): Foe | undefined => this.foes.find((f) => f.id === id), turn = of.turn ?? 0;
    const w: World = {
      dt, him, speed: speed > M.topSpeed ? 0 : speed, hands: { held: () => press, hit: () => press }, cue: (n) => this.says(n), sound: (n, at, loud) => this.hear(n, at, loud),
      put: (at) => { o.game.put({ at: this.world(at), facing: hero.facing }); this.was = { ...hero.pos }; }, hurt: (share) => { fighter.hp = Math.max(1, fighter.hp - fighter.maxHp * share); },
      send: (all) => { for (const f of all) { const at = this.world(f.at), as = { den: t.quest.id, committed: true as const }; this.foes.push(of.sends?.({ kind: f.kind, at, n: this.foes.length, wave: this.wave }, as) ?? send(fight, f.kind, fighter.level, at, { ...as, facing: Math.atan2(hero.pos.x - at.x, hero.pos.z - at.z) })); this.foes[this.foes.length - 1].wake(); } this.wave++; },
      left: () => this.left.length, landed: () => { const n = this.hits; this.hits = 0; return n; }, chose: (m) => o.visit.quests.chose(t.quest.id, m),
      foes: () => this.left.map((f) => ({ id: f.id, at: this.local(f.pos), facing: f.facing - turn, open: ['stagger', 'broken', 'down', 'air'].includes(f.st), health: f.hp / f.maxHp })),
      brace: (id, health, least, quick) => { const f = foe(id); if (f) { f.change(f.kind.attacks, f.kind.speed * quick, Math.floor(f.maxHp * least)); f.hp = Math.max(f.hp, Math.round(f.maxHp * health)); } },
      reel: (id, secs) => { foe(id)?.reel(secs, true); }, drop: (id) => { foe(id)?.overboard(); }, drag: (k) => fight.slow(k, M.tick * 3),
    };
    game.tick(w); (hero as { wade?: number }).wade = game.pinned && !of.pins ? 0 : game.pace === Infinity ? 1 : Math.min(1, game.pace / M.runSpeed); hero.umbrella = !game.full;
    const p = game.pinned && !of.pins ? this.world(game.pinned) : null; if (p && Math.hypot(hero.pos.x - p.x, hero.pos.y - p.y, hero.pos.z - p.z) > 0.4) { o.game.put({ at: p, facing: hero.facing }); this.was = { ...hero.pos }; }
    this.strikes(); if (game.answer !== null && !this.told) { this.told = true; of.answers?.(game.answer, this.left); }
  }
  /** what he answered is kept, and the story goes on. (Not before the game is over: the choice ends the step, and with it all that stands there) */
  private ends(): void { const { t, game } = this, { quests } = t.o.visit, s = quests.step(t.quest.id); if (game.mark) quests.mark(t.quest.id, game.mark.id, game.mark.option); if (s && game.answer !== null) quests.heard({ [`${t.quest.id}.${s.id}`]: game.answer }); t.done(); }
  /** his blade meets one of the men who only walk there */
  private strikes(): void {
    const { struck } = this.of, { fight, hero } = this.t.o.game, a = fight.fighter.act; if (!struck || !a || a === this.blow || a.t < a.move.wind || a.t > a.move.wind + a.move.active + 0.05) return;
    for (const b of this.bodies) { if (!b.id || b.lain > 0) continue; const p = b.s.pos, d = Math.hypot(p.x - hero.pos.x, p.z - hero.pos.z); if (d < LOOSE.reach && Math.abs(p.y - hero.pos.y) < 1.5 && Math.abs(angDiff(hero.facing, Math.atan2(p.x - hero.pos.x, p.z - hero.pos.z))) < 1) { this.blow = a; struck(b.id, this); return; } }
  }

  // ---------------------------------------------------------------- what is seen of it
  /** his body: his own if he belongs to the story, the one he had, or one in the same clothes that nobody has now */
  private takes(m: Man, all: readonly Man[]): Body | null {
    const has = this.bodies.find((b) => b.id === m.id); if (has) return has; const { cast } = this.t;
    if (cast.made(m.id)) { cast.hide(m.id); const b: Body = { s: cast.get(m.id), dress: m.dress, id: m.id, own: false, lamp: null, lain: 0 }; this.bodies.push(b); return b; }
    const b = this.bodies.find((x) => x.own && x.dress === m.dress && (x.id === null || !all.some((y) => y.id === x.id))); if (b) { b.id = m.id; b.lain = 0; } return b ?? null;
  }
  private draws(dt: number): void {
    const show = this.game.show(), { cast, props } = this.t, seen = new Set<Body>();
    const men = this.nearest(show.men, this.on ? this.local(this.t.o.game.hero.pos) : this.game.start);
    for (const m of men) {
      if (this.of.without?.includes(m.id)) continue; const b = this.takes(m, men); if (!b) continue; seen.add(b); const { s } = b, p = this.world(m.at), y = m.at.y > 0.3 || this.of.rises ? p.y : cast.floor(p.x, p.z, s.body.group.visible ? s.pos.y : p.y), f = this.facing(m.facing), go = m.ahead ?? 0;
      s.put(p.x, p.z, s.facing + angDiff(s.facing, f) * Math.min(1, dt * 9)); s.pos.y = Math.abs(s.pos.y - y) > 1.2 ? y : s.pos.y + (y - s.pos.y) * Math.min(1, dt * 14); s.st.vel = { x: Math.sin(f) * go, y: 0, z: Math.cos(f) * go };
      const lies = (m.lie ?? 0) > 0.5; b.lain = lies ? b.lain + dt : 0; if (b.own) s.bears = m.bears ?? null; s.st.mode = lies ? 'down' : m.stance === 'sit' ? 'sit' : 'move'; s.st.down = lies ? { t: b.lain, up: Infinity, crumples: true } : null; s.body.group.visible = true; s.draw(dt);
      if (m.lamp?.far) { if (!b.lamp) props.group.add((b.lamp = new Lamp(m.lamp.far, m.lamp.wide)).group); b.lamp.group.visible = true; b.lamp.draw(s.pos, f, m.lamp.sure, s.body.sockets.gripR); } else if (b.lamp) b.lamp.group.visible = false;
    }
    for (const b of this.bodies) if (!seen.has(b)) this.rests(b); this.of.shows?.(show, this, dt);
  }
  private rests(b: Body): void { if (!b.id) return; b.s.body.group.visible = false; if (b.lamp) b.lamp.group.visible = false; b.id = null; if (!b.own) { b.s.st.mode = 'move'; b.s.st.down = null; } }
  /** its people go, and those of the story are its own again */
  private clears(): void { for (const b of this.bodies) { this.rests(b); if (!b.own) b.lamp?.stop(); } for (let i = this.bodies.length; i--; ) if (!this.bodies[i].own) this.bodies.splice(i, 1); const { hero } = this.t.o.game; (hero as { wade?: number }).wade = 1; hero.umbrella = true; }

  // ---------------------------------------------------------------- the step of the story
  private begins(): void { if (this.on) return; this.on = true; const scene = GAMES[this.of.game].scenes?.[0]; if (scene) this.t.scene(scene); }
  act(): Act {
    const { t, of } = this, { o } = t, { hero, fight } = o.game, near = of.near ?? 3, first: Offer = { id: `${of.game} begins`, at: this.start, reach: 2.2, word: of.press ?? '', press: () => (of.pins ? this.plays() : this.begins()) };
    let over = false, stands = true; const off = fight.on((e) => { if (e.type === 'hit') this.hits++; }) as unknown as (() => void) | void, now = new Map<unknown, Offer>(); this.anew();
    const ask = (): Offer[] => {
      const a = this.on && !of.pins && !this.game.over ? this.game.asking : null; if (!a) return []; let x = now.get(a); if (!x) { now.clear(); now.set(a, (x = { id: `${of.game} ask`, at: hero.pos, reach: 9, always: true, word: a.ask.say ?? 'Do it', ...(a.how === 'hold' || a.how === 'wind' || a.how === 'both' ? { hold: a.secs } : {}), press: () => { this.pressed = true; } })); } return [x];
    };
    return {
      tick: (dt) => {
        if (over || of.pins) return; if (hero.dead || fight.fighter.down) { stands = false; return; } if (!stands) { stands = true; this.anew(); return; }
        if (!this.on) { if (!of.press && o.near(this.start, near)) this.begins(); return; }
        const all = [this.game.start, ...this.game.show().men.map((m) => m.at)], me = this.local(hero.pos); if (all.every((p) => Math.hypot(p.x - me.x, p.z - me.z) > (of.leaves ?? 45))) { this.anew(); t.scene(null); return; }
        if (!this.game.over) this.ticks(dt); else if (t.quiet) { over = true; this.ends(); }
      },
      draw: (dt) => this.draws(dt), offers: () => (this.on ? ask() : of.press ? [first] : []),
      to: () => { const m = this.on ? this.game.show().mark : null; return m ? this.world(m) : this.on ? null : this.start; }, count: () => null,
      end: () => { off?.(); const keep = of.keeps && this.game.over ? this.foes : []; if (!keep.length) for (const f of this.foes) if (f.alive) fight.remove(f); this.clears(); },
    };
  }
  /** with his hands only: the lens is the story's, the button is there for a key and a finger, and he can always get up */
  private plays(): void {
    const { t, of } = this, { o } = t, { input, game } = o, pins = of.pins!, up = new GetsUp(input), picks = pins.picks ? new Picks(pins.picks, (id) => this.game.pick(id)) : null, armed = game.armed, him = { at: { ...game.hero.pos }, facing: game.hero.facing };
    this.anew(); let held = 0; const side = this, press = (): void => { this.pressed = true; };
    const p: Playing = {
      /* (or its own words would wait for its end, and its end for them) */ speaks: true, hands: 'none', lens: () => pins.lens(), body: () => pins.body(), use: () => { const a = side.game.asking; return a ? { at: game.hero.pos, word: a.ask.say ?? 'Do it', press } : null; },
      get prompt() { const a = side.game.asking; return a ? { press: 'interact' as const, text: a.ask.say ?? 'Do it', ...(a.how === 'hold' ? { hold: a.secs, far: Math.min(1, held / a.secs) } : {}) } : null; },
      tick(dt) { if (up.tick(dt)) return 'lost'; const a = side.game.asking; if (a?.how === 'hold') { held = game.hand.isHeld('interact') ? held + dt : 0; if (held >= a.secs) { held = 0; press(); } } side.ticks(dt); return side.game.over && t.quiet ? 'done' : 'on'; },
      draw: () => picks?.draw(game.camera, side.game), stop() { up.stop(); picks?.stop(); if (picks) { input.letGo(); input.blocked = false; if (input.device === 'desktop') input.lock(); } game.armed = armed; },
    };
    if (!o.plays(p, (how) => { this.on = false; t.scene(null); game.put(him); if (how === 'done') this.ends(); else this.anew(); })) { up.stop(); picks?.stop(); return; }
    // (things are chosen with the mouse itself: it is no lens then)
    if (picks) { input.letGo(); input.blocked = true; input.frees(); } game.armed = false; this.begins();
  }
  /** he leaves the place: in the story's `end` */
  stop(): void { const { fight } = this.t.o; for (const f of this.foes) if (f.alive) fight.remove(f); this.clears(); for (const b of this.bodies) { b.lamp?.stop(); b.s.stop(); } this.bodies.length = 0; }
}
