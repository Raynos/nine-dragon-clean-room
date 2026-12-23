// The climbing page (pages/climb/): the grey yard, his real body, the falling camera and the marks. It moves by the same
// class as the tests.
//
//   ?at=drop250   start at a station (foot, half, roof, drop60, drop120, drop250, step24, step26)
//   ?bot=1        the bot climbs the tower       ?umbrella=0   before mission 3: the hook only      ?easy=1
//   ?hints=new    he has been told nothing yet      ?hints=0  no prompts
//   ?still=1      nothing runs by itself: climb.go(seconds) steps it, for films and tests
import * as THREE from 'three/webgpu';
import { SpringCamera } from '../actors/camera';
import type { Controls } from '../actors/mover';
import { AudioEngine, listenToPage, wantsSilence } from '../audio/engine';
import type { Vec } from '../core/hook';
import { Input } from '../core/input';
import { Physics } from '../core/physics';
import { Place } from '../core/place';
import { clamp, damp, lerp } from '../core/rng';
import { press } from '../core/sheet';
import { create, type Hero } from '../hero/hero';
import { HIM } from '../hero/him';
import { M } from '../metrics';
import { TickClock } from '../render/frames';
import { apart } from '../life/shelf';
import { HintBox } from '../play/hint-box';
import { Hints, toldOn } from '../play/hints';
import { settings } from '../ui/settings';
import { ALWAYS } from '../ui/thumbs';
import { touchControls } from '../ui/touch';
import { Back } from './back';
import { bodyState } from './body';
import { ClimbBot, CodePad } from './climb-bot';
import { climbHints } from './climb-hints';
import { Climber, type MoveEvent } from './climber';
import { FallCam } from './fall-cam';
import { Grey } from './grey';
import { Hud } from './hud';
import { hookPicture, Sight } from './sight';
import { buildClimbYard, type Yard } from './yard';

const q = new URLSearchParams(location.search), canvas = document.getElementById('gl') as HTMLCanvasElement;
const phone = q.get('tier') === 'phone' || (q.get('tier') !== 'desktop' && matchMedia('(pointer: coarse)').matches);

class ClimbPage {
  readonly input = new Input(canvas);
  readonly hud = new Hud();
  readonly clock = new TickClock();
  readonly grey = new Grey(phone ? 1024 : 2048);
  readonly camera = new THREE.PerspectiveCamera(52, 1, 0.1, 1500);
  readonly sight = new Sight(hookPicture());
  readonly audio = new AudioEngine(phone ? 'phone' : 'desktop');
  readonly renderer: THREE.WebGPURenderer;
  readonly cam: SpringCamera;
  readonly fall: FallCam;
  readonly back: Back;
  readonly hero: Climber;
  body!: Hero;
  bot: ClimbBot | null = null;
  /** a pad code holds (films, tests); null: the player's own */
  pad: CodePad | null = null;
  readonly events: MoveEvent[] = [];
  /** a second camera, to look him over: so far from him, and looking at his chest */
  beside: Vec | null = null;
  private readonly from: Vec; private readonly at: Vec;
  private readonly turn = { x: 0, y: 0 };
  private readonly marked: (typeof this.yard.geo.anchors)[number][] = [];
  private readonly moves: ReturnType<typeof climbHints>;
  readonly hints: Hints;
  private readonly hintBox = new HintBox();
  private turned = 0;
  private readonly touch: ReturnType<typeof touchControls>;
  private step = 0; private wind = 0; private time = 0; private aspect = 1;

  constructor(readonly yard: Yard, readonly place: Place, shelf: Awaited<ReturnType<typeof apart>>) {
    const start = yard.stations.find((s) => s.id === q.get('at')) ?? yard.stations[0];
    this.renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: q.get('gl') === '1' });
    const r = this.renderer; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    this.hero = new Climber(place, start.at, start.facing, yard.catches);
    this.hero.umbrella = q.get('umbrella') !== '0'; this.hero.easy = q.get('easy') === '1';
    this.back = new Back(this.hero, () => start);
    this.cam = new SpringCamera(place.phys); this.cam.yaw = start.facing + Math.PI;
    this.fall = new FallCam(this.hero, this.cam);
    this.from = { ...this.hero.pos }; this.at = { ...this.hero.pos };
    this.hero.onMove = (e) => this.heard(e);
    this.grey.build(yard.geo, yard.catches); this.grey.scene.add(this.sight.group);
    this.touch = touchControls(this.input, phone); this.input.device = phone ? 'touch' : 'desktop'; this.hud.hears(this.input);
    if (q.get('hints') === 'new') shelf?.removeItem('shown');
    this.moves = climbHints(this.hero, () => this.turned);
    this.hints = new Hints(q.get('hints') === '0' ? [] : this.moves.hints, toldOn(shelf));
    if (!wantsSilence(q, navigator.webdriver)) listenToPage(this.audio, document, window); else this.audio.setMuted(true);
    if (q.get('bot') === '1') { this.bot = new ClimbBot(this.hero); this.bot.onAgain = () => { this.back.placed(); Object.assign(this.from, this.hero.pos); }; }
    this.stations();
    addEventListener('resize', () => this.size());
    this.size();
  }
  async start(): Promise<void> {
    await this.renderer.init();
    this.body = create(HIM.params, HIM.seed, phone ? 'heroPhone' : 'hero');
    this.grey.scene.add(this.body.group);
    this.frame(M.tick);
    await this.renderer.compileAsync(this.grey.scene, this.camera);
  }

  private stations(): void {
    const box = document.createElement('div'); box.className = 'stations';
    // (on a phone they would lie over the picture: one button brings them)
    if (phone) { box.classList.add('shut'); const b = document.createElement('button'); b.className = 'places'; b.textContent = 'Places'; b.addEventListener('click', () => box.classList.toggle('shut')); box.append(b); box.addEventListener('click', (e) => { if (e.target !== b) box.classList.add('shut'); }); }
    const put = (text: string, go: () => void) => { const b = document.createElement('button'); b.textContent = text; b.addEventListener('click', () => { go(); b.blur(); this.input.lock(); }); box.append(b); return b; };
    for (const s of this.yard.stations) put(s.name, () => this.to(s.id));
    const mark = (b: HTMLButtonElement, on: boolean, name: string) => { b.classList.toggle('on', on); b.textContent = `${name}: ${on ? 'yes' : 'no'}`; };
    const u = put('', () => { this.hero.umbrella = !this.hero.umbrella; mark(u, this.hero.umbrella, 'Umbrella'); }); mark(u, this.hero.umbrella, 'Umbrella');
    const e = put('', () => { this.hero.easy = !this.hero.easy; mark(e, this.hero.easy, 'Easy'); }); mark(e, this.hero.easy, 'Easy');
    document.body.append(box);
  }
  to(id: string): void {
    const s = this.yard.stations.find((o) => o.id === id); if (!s) return;
    this.hero.catches.mend(); this.hero.vital.hp = this.hero.vital.max; this.hero.stamina = M.staminaMax;
    this.hero.teleport(s.at, s.facing); this.back.placed(); Object.assign(this.from, s.at);
    this.cam.yaw = s.facing + Math.PI; this.cam.pitch = -0.08; this.bot = null;
  }
  size(): void {
    const w = Number(q.get('w')) || innerWidth, h = Number(q.get('h')) || innerHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 2)); this.renderer.setSize(w, h, false);
    this.aspect = w / h; this.camera.aspect = this.aspect; this.camera.updateProjectionMatrix();
  }

  private heard(e: MoveEvent): void {
    this.events.push(e); this.hud.tell(e); this.moves.heard(e);
    const a = this.audio, cam = this.cam;
    switch (e.type) {
      case 'land': a.play(e.hurt || e.drop > 4 ? 'land_heavy' : 'land'); cam.shake(clamp(e.drop / 30, 0, 0.7)); break;
      case 'die': a.play('land_heavy'); cam.shake(1); break;
      case 'catch': a.play('land'); if (e.wrench) { a.play('hurt'); cam.shake(0.35); } break;
      case 'through': a.play('crackers'); cam.shake(0.5); break;
      case 'splash': a.play('land_heavy'); cam.shake(0.3); break;
      case 'airdash': a.play('dodge'); break;
      case 'wallrun': case 'leap': case 'over': a.play('jump'); break;
      case 'last': a.play('low_hp_beat'); break;
      default:
    }
  }

  /** one tick of the world */
  private tick(): void {
    const h = this.hero, pad: Controls = this.bot?.pad ?? this.pad ?? this.input;
    Object.assign(this.from, h.pos);
    this.bot?.think(this.cam);
    if (this.pad) this.pad.now += M.tick;
    const zip = h.zip;
    h.tick(pad, this.cam);
    if (h.zip && !zip) { this.audio.play('grapple_fire'); this.audio.play('grapple_hit', { delay: 0.12 }); this.audio.play('grapple_zip', { delay: 0.18, volume: 0.8 }); }
    this.back.tick(M.tick / h.pace);
    if (!this.bot) { this.moves.tick(); this.hints.tick(M.tick / h.pace); }
    // (put somewhere else: nothing to draw between there and here)
    if (Math.hypot(h.pos.x - this.from.x, h.pos.y - this.from.y, h.pos.z - this.from.z) > 3) Object.assign(this.from, h.pos);
    this.place.phys.step();
  }

  /** one drawn frame, `dt` seconds after the last on the player's clock */
  frame(dt: number, draw = true): void {
    const h = this.hero, cam = this.cam;
    this.time += dt;
    this.input.update(this.time);
    this.input.consumeLook(this.turn); cam.turn(this.turn.x, this.turn.y); this.turned += Math.abs(this.turn.x) + Math.abs(this.turn.y);
    const slow = h.pace;
    for (let n = this.clock.advance(dt * slow); n > 0; n--) this.tick();
    const k = this.clock.between, at = this.at;
    for (const a of ['x', 'y', 'z'] as const) at[a] = lerp(this.from[a], h.pos[a], k);
    this.fall.update(dt, this.aspect);
    const level = Math.hypot(h.vel.x, h.vel.z), free = h.grounded || h.st === 'wallrun' || h.st === 'glide';
    cam.update(dt, at, this.aspect, free ? { facing: h.facing, speed: level } : undefined, this.fall.steers(this.input.move)); this.fall.over();
    this.body?.update(dt * slow, bodyState(h, at, { wind: { x: 0.6, y: h.grounded ? 0 : -h.vel.y * 0.5, z: 0.3 } }));
    if (this.body) this.body.group.visible = cam.heroShown && !h.dead;
    // hook points near him; the one he would take is marked
    this.marked.length = 0; this.marked.push(...this.place.anchors.near(h.eye, h.hookReach + 9).slice(0, 12));
    if (h.hook && !this.marked.includes(h.hook)) this.marked[0] = h.hook;
    this.sight.update(dt, h, cam, this.aspect, this.hand(at), this.marked);
    this.grey.update(dt, h.catches); this.grey.follow(at);
    const on = this.input.device, say = (id: 'grapple' | 'jump'): string => press(id, on, settings.keys).caps[0];
    this.hud.update(dt, h, this.back.black, on === 'touch' ? null : { hook: say('grapple'), jump: say('jump') });
    // (the last moment has two buttons of its own, and a dead man needs none)
    const lit = this.hintBox.draw(h.last || h.dead ? null : this.hints.now, on, settings.keys);
    this.touch(!!h.hook, { shown: ALWAYS, lit: lit ? [lit] : [] });
    this.sounds(dt, level);
    const c = this.camera; c.position.set(cam.eye.x, cam.eye.y, cam.eye.z); c.rotation.set(cam.look.pitch, cam.look.yaw, cam.roll, 'YXZ');
    if (Math.abs(c.fov - cam.fov) > 0.01 || c.near !== cam.near) { c.fov = cam.fov; c.near = cam.near; c.updateProjectionMatrix(); }
    if (this.beside) { const b = this.beside; c.position.set(at.x + b.x, at.y + 1 + b.y, at.z + b.z); c.lookAt(at.x, at.y + 1.1, at.z); c.fov = 40; c.updateProjectionMatrix(); if (this.body) this.body.group.visible = true; }
    if (draw) this.renderer.render(this.grey.scene, c);
  }
  private hand(at: Vec): Vec {
    const h = this.hero, s = this.body?.sockets.hook; if (!s) return { x: at.x, y: at.y + 1.4, z: at.z };
    const v = s.getWorldPosition(new THREE.Vector3()); void h; return { x: v.x, y: v.y, z: v.z };
  }
  private sounds(dt: number, level: number): void {
    const h = this.hero, a = this.audio;
    // the wind rises with the fall, and hardest when it will kill him
    const want = h.dead ? 0 : 0.12 + (h.grounded ? 0 : clamp(h.drop / 40, 0, 0.65)) + (h.ending?.what === 'dead' && h.drop > 5 ? 0.2 : 0);
    this.wind = damp(this.wind, want, h.dead ? 30 : 4, dt);
    a.loop('wind', this.wind, 1 + this.wind * 0.6); a.loop('glide', h.st === 'glide' ? 0.5 : 0);
    if (h.grounded && h.st === 'move' && level > 1 || h.st === 'wallrun') { this.step -= level * dt * h.pace; if (this.step <= 0) { this.step = h.st === 'wallrun' ? 1.3 : lerp(1.1, 2.1, clamp(level / 9, 0, 1)); a.play('step_stone', { volume: h.st === 'wallrun' ? 0.9 : 0.5 }); } }
    a.update(dt);
  }
}

async function boot(): Promise<void> {
  const yard = buildClimbYard(), place = new Place(await Physics.create(), yard.geo), page = new ClimbPage(yard, place, await apart('climb'));
  await page.start();
  const w = window as unknown as { climb: unknown };
  const still = q.get('still') === '1';
  w.climb = {
    page, ready: true, ClimbBot, hero: page.hero, cam: page.cam, CodePad,
    /** steps it by this many seconds, 60 frames each, and draws the last (once a frame of the browser's: the bones are sent once in each) */
    async go(secs: number, fps = 60) { for (let i = 0, n = Math.max(1, Math.round(secs * fps)); i < n; i++) { const last = i === n - 1; if (last) await new Promise(requestAnimationFrame); page.frame(1 / fps, last); } const h = page.hero; return JSON.stringify({ st: h.st, x: +h.pos.x.toFixed(2), y: +h.pos.y.toFixed(2), z: +h.pos.z.toFixed(2), vy: +h.vel.y.toFixed(1), drop: +h.drop.toFixed(1), hp: +h.vital.hp.toFixed(0), last: h.last?.pace ?? 0, end: h.ending && [h.ending.what, h.ending.on, +h.ending.at.y.toFixed(1)], pitch: +(page.cam.look.pitch * 57.3).toFixed(0), arm: +page.cam.arm.toFixed(1) }); },
  };
  document.getElementById('wait')?.remove();
  if (still) return;
  let was = performance.now();
  page.renderer.setAnimationLoop((now: number) => { const dt = Math.min(0.1, Math.max(0, (now - was) / 1000)); was = now; page.frame(dt); });
}
boot().catch((e: unknown) => { const p = document.getElementById('wait'); if (p) p.textContent = String(e instanceof Error ? e.stack : e); });
