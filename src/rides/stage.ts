// The page a station is played on (station.ts), with the real keys: the six rides' and the big doors'. Each says in its `Show` what is its own.
//   ?bot=1  somebody plays it    ?tier=phone    ?gl=1  WebGL2    ?mute=1  no sound    ?film=1&w=1280&h=720  nothing runs by itself: step()
// The picture is made in a level frame that goes along with whatever carries him (frame.ts).
import * as THREE from 'three/webgpu';
import { SpringCamera } from '../actors/camera';
import { AudioEngine, listenToPage, wantsSilence } from '../audio/engine';
import { feel } from '../combat/feel';
import { Framing } from '../combat/framing';
import { Kit } from '../combat/kit';
import type { FightControls } from '../combat/fighter';
import type { Vec } from '../core/hook';
import { Input, type Action } from '../core/input';
import { angDiff, clamp, damp } from '../core/rng';
import type { Foe } from '../foes/foe';
import type { HeroState } from '../hero/state';
import { M } from '../metrics';
import { MovesBody, register } from '../moves/page/body';
import { Asking } from '../play/ask';
import { pressPicture } from '../play/button';
import { HintBox } from '../play/hint-box';
import type { Hint } from '../play/hints';
import { TickClock } from '../render/frames';
import { onSettings, settings } from '../ui/settings';
import { touchControls } from '../ui/touch';
import { FoeBody, HeroBody } from '../yard/bodies';
import { Contact } from '../yard/contact';
import { SteelBlur } from '../yard/effects';
import { Along, Into } from './frame';
import { SUN } from './scenery';
import type { GroundView } from './ground-view';
import type { Run } from './station';
import { poseMatrix } from './train-view';

const q = new URLSearchParams(location.search), $ = <T extends HTMLElement>(s: string): T => document.querySelector<T>(s)!, film = q.get('film') === '1';
const phone = q.get('tier') === 'phone' || (q.get('tier') !== 'desktop' && matchMedia('(pointer: coarse)').matches);

/** how a rider who leaves the lens alone sees it: turned so far from the way he set out (rad), so steep, so far out. `follow`: from behind what carries him */
export interface Lens { turn: number; pitch: number; boom: number; follow?: boolean }
export interface Robot { hand: FightControls; readonly look: { yaw: number; pitch: number }; think(): void }
/** what a page can do for what happens in its run */
export interface Tools { play(name: Parameters<AudioEngine['play']>[0], volume: number, pitch?: number): void; loop(name: Parameters<AudioEngine['loop']>[0], volume: number, pitch?: number): void; shake(k: number): void; sparks(at: Vec, dx: number, dz: number, n: number, floor: number): void; time: number }
export interface Show<E extends { type: string }> {
  /** `window`'s name for it */ name: string;
  run: Run<string, E>; view: GroundView; bot: Robot | null; lens: Lens;
  /** what stands there when he is where it takes him */ there: string;
  /** what is asked of him: a wheel to wind */ asks?(): Asking | null;
  /** bent over something: how much, how far */ stoop?(): { weight: number; bow: number; lean: number } | null;
  hears?(e: E, t: Tools): void;
  /** once a picture, before the lens moves: where it goes instead (yaw it is drawn to, and how it is turned from there), and how much higher it stands */
  leads?(): { faces?: number; turn?: number; rise?: number; own?: boolean } | null;
  /** and after: what keeps it in a tunnel, and how it leans */
  keeps?(eye: Vec): number;
  each?(dt: number, t: Tools): void;
  /** a lens that stands still somewhere else and looks at a place: how it is seen from far off */
  from?: { eye: Vec; at: Vec; fov: number };
}

export async function stage<E extends { type: string }>(open: (o: { seed: string; guards: boolean; bot: boolean }, q: URLSearchParams) => Promise<Show<E>>): Promise<void> {
  register();
  const own = await open({ seed: q.get('seed') ?? 'six', guards: q.get('foes') === '1', bot: q.get('bot') === '1' }, q), { run, view, bot, lens: view_ } = own, { fight, hero } = run, { fighter } = fight;
  const canvas = $<HTMLCanvasElement>('#gl'), renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: q.get('gl') === '1' }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 1600);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; await renderer.init();
  const { air } = view, along = new Along(run.rides), sun = new THREE.DirectionalLight(air.sun, air.bright), hemi = new THREE.HemisphereLight(air.sky, air.ground, air.hemi), lamps = [0, 1, 2].map(() => new THREE.PointLight(0xffb062, 0, 20, 1.6)), rim = new THREE.DirectionalLight(0x8fb4ff, 0.35);
  sun.castShadow = air.bright > 0; sun.shadow.mapSize.setScalar(phone ? 1024 : 2048); sun.shadow.normalBias = 0.02; Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 80 }); scene.fog = new THREE.Fog(air.fog, air.near, air.far); scene.background = new THREE.Color(air.fog);
  view.group.matrixAutoUpdate = false; scene.add(view.group, sun, sun.target, hemi, rim, ...lamps);
  const cam = new SpringCamera(run.place.phys), framing = new Framing(cam, fight), input = new Input(canvas), kit = new Kit(fight), clock = new TickClock(), box = new HintBox(), contact = new Contact(fight), blur = new SteelBlur(), body = new HeroBody(fight), people = new Map<Foe, FoeBody>(), now = new Into();
  feel(fight, cam); onSettings((s) => { cam.shakes = s.shake; }); new MovesBody(body, run.moves); input.device = phone ? 'touch' : 'desktop'; scene.add(body.body.group, contact.group, blur.mesh);
  let faces = run.station.facing + Math.PI; cam.yaw = faces + (bot ? view_.turn : 0); cam.pitch = view_.pitch;
  run.onTurn = (by) => { cam.ease(by); faces += by; if (bot) bot.look.yaw += by; };

  // what lands is thrown up where it lands: in the frame
  const { bits } = contact, was_ = { sparks: bits.sparks.bind(bits), blood: bits.blood.bind(bits), dust: bits.dust.bind(bits) }, floorAt = (at: Vec, y: number): number => now.at({ x: at.x, y, z: at.z }).y;
  bits.sparks = (at, dx, dz, n, floor) => { const d = now.dir({ x: dx, y: 0, z: dz }); was_.sparks(now.at(at), d.x, d.z, n, floorAt(at, floor)); }; bits.blood = (at, dx, dz, n, floor) => { const d = now.dir({ x: dx, y: 0, z: dz }); was_.blood(now.at(at), d.x, d.z, n, floorAt(at, floor)); }; bits.dust = (at, ...rest) => was_.dust(now.at(at), ...rest);
  const inner = contact as unknown as { flash(at: Vec, k: number): void }, flash = inner.flash.bind(contact); inner.flash = (at, k) => flash(now.at(at), k * 0.4);
  const wind = { x: 0, y: 0, z: 0 }, p_ = (v: Vec | null | undefined): Vec | null => (v ? now.at(v) : null), hangs = (): (Vec & { over: number }) | null => { const h = hero as unknown as { lip: Vec | null; over: number }; return h.lip && (hero.st === 'hang' || hero.st === 'mantle') ? { ...now.at(h.lip), over: h.over ?? 0 } : null; };
  const turned = (st: HeroState, placed: boolean): HeroState => ({ ...st, pos: placed ? st.pos : now.at(st.pos), facing: st.facing - now.yaw, vel: now.dir(st.vel), lookAt: p_(st.lookAt), hookTarget: p_(st.hookTarget), lip: st.lip ? { ...now.at(st.lip), over: st.lip.over } : null, blow: st.blow ? { ...st.blow, from: st.blow.from - now.yaw } : null, wind });
  const draw = body.body.update.bind(body.body);
  body.body.update = (dt: number, st: HeroState) => { const to = turned(st, true); to.lip = hangs(); const low = own.stoop?.(); if (low) to.contact = low; draw(dt, to); };
  const dress = (f: Foe): FoeBody => { const b = new FoeBody(f), own = b.body.update.bind(b.body); b.body.update = (dt: number, st: HeroState) => own(dt, turned(st, false)); scene.add(b.body.group); return b; };

  const audio = wantsSilence(q, navigator.webdriver) ? null : new AudioEngine(phone ? 'phone' : 'desktop'), heard: [number, string][] = [];
  if (audio) { listenToPage(audio, document, window); onSettings((s) => audio.setVolumes({ master: s.master, sfx: s.sfx, music: s.music, ambience: s.ambience })); audio.setMood('tension'); }
  const play = (name: Parameters<AudioEngine['play']>[0], volume: number, pitch = 1): void => { heard.push([run.time, name]); audio?.play(name, { volume, pitch }); };
  const tools: Tools = { play, loop: (name, volume, pitch) => audio?.loop(name, volume, pitch), shake: (k) => cam.shake(k), sparks: (at, dx, dz, n, floor) => { const d = now.dir({ x: dx, y: 0, z: dz }); was_.sparks(now.at(at), d.x, d.z, n, floorAt(at, floor)); }, time: 0 };
  run.on((e) => { own.hears?.(e as E, tools); if (e.type === 'fell') play('wind_rush', 1.2, 0.7); if (e.type === 'up') { cam.yaw = (faces = run.station.facing + Math.PI) + view_.turn; if (bot) bot.look.yaw = faces; } });
  // (glass has no button for this but the one that comes up when there is something to press)
  const press = pressPicture({ name: (_, glass) => (glass ? 'Use' : 'E'), down: (b) => input.set(b as Action, true), up: (b) => input.set(b as Action, false) }); let asked: Asking | null = null; $('#ask').append(press.el);
  const hp = $('#bars .hp b'), breath = $('#bars .breath b'), dark = $('#black'), place = $('#place'); document.body.classList.toggle('film', film); const drawTouch = film || bot ? null : touchControls(input, phone);
  const size = (w: number, h: number, r: number): void => { renderer.setPixelRatio(r); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  if (film) size(Number(q.get('w')) || 1280, Number(q.get('h')) || 720, 1); else { const fit = (): void => size(innerWidth, innerHeight, Math.min(devicePixelRatio, phone ? 1.5 : 1.75)); addEventListener('resize', fit); fit(); }
  const was = { ...hero.pos }, wasIn = new Into(), here = { x: 0, y: 0, z: 0 }, feet = { ...hero.pos }, thumb = { x: 0, y: 0 }, inverse = new THREE.Matrix4(); let ticked = false, sway = 0;
  function tick(): void {
    Object.assign(was, hero.pos); wasIn.set(along.now); tools.time += M.tick; input.update(tools.time); input.rangedMode = false; fight.thumb = input.device !== 'desktop' && !bot;
    if (bot) { bot.think(); run.tick(bot.hand, bot.look); } else run.tick(input, cam); along.tick(); fighter.drawn = 'melee';
  }
  function show(dt: number, k: number): void {
    const world = fight.slowed(dt), his = fight.frozen ? 0 : world, mine = along.between(k), on = run.rides.carrying, v = on?.v ?? 0, fast = clamp(v / 18, 0, 1); now.set(along.now);
    const a = ticked ? wasIn.set(along.before).at(was) : now.at(hero.pos), b = now.at(hero.pos), far = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 2.5; for (const i of ['x', 'y', 'z'] as const) here[i] = far ? b[i] : a[i] + (b[i] - a[i]) * k;
    { const c = Math.cos(mine.yaw), s = Math.sin(mine.yaw); feet.x = mine.x + here.x * c + here.z * s; feet.y = mine.y + here.y; feet.z = mine.z - here.x * s + here.z * c; }
    const to = own.leads?.() ?? null; if (to?.faces !== undefined) faces = to.faces;
    if (bot || to?.own) { const pose = on && view_.follow ? on.cars[0].pose.yaw + Math.PI : faces + (to?.turn ?? (on ? view_.turn : view_.turn * 0.5)); if (bot || !input.pointerLocked) { cam.yaw += clamp(angDiff(cam.yaw, pose) * (1 - Math.exp(-2.4 * dt)), -3 * dt, 3 * dt); cam.pitch = damp(cam.pitch, view_.pitch, 2, dt); } }
    cam.riding = on !== null; cam.speedFov = damp(cam.speedFov, 9 * fast, 2, dt); framing.update(dt, feet, camera.aspect); if (on && !fight.fighting) cam.shot.boom = view_.boom; if (to?.rise !== undefined) cam.shot.rise = Math.min(cam.shot.rise, to.rise);
    cam.update(dt, feet, camera.aspect, undefined, input.move); inverse.copy(poseMatrix(mine)).invert(); view.group.matrix.copy(inverse); view.group.matrixWorldNeedsUpdate = true; view.update(world, k);
    const at = { ...cam.eye }, lean = own.keeps?.(at) ?? 0, eye = new Into().set(mine).at(at); sway = damp(sway, -lean * 0.45, 4, dt); const jolt = lean && v > 1 ? Math.sin(tools.time * 41) * 0.006 * fast * cam.shakes : 0;
    camera.position.set(eye.x, eye.y + jolt, eye.z); camera.rotation.set(cam.look.pitch, cam.look.yaw - mine.yaw, cam.roll + sway * Math.min(1, cam.shakes), 'YXZ'); camera.fov = cam.fov;
    if (own.from) { const into = new Into().set(mine), e = into.at(own.from.eye), a2 = into.at(own.from.at); camera.position.set(e.x, e.y, e.z); camera.lookAt(a2.x, a2.y, a2.z); camera.fov = own.from.fov; }
    camera.near = own.from || lean ? 0.1 : cam.near; camera.updateProjectionMatrix();
    const inFrame = new Into().set(mine), d = inFrame.dir({ x: SUN.x, y: SUN.y, z: SUN.z }); sun.target.position.set(here.x, here.y, here.z); sun.position.set(here.x + d.x * 40, here.y + d.y * 40, here.z + d.z * 40); rim.position.set(here.x - d.x * 9, here.y + 6, here.z - d.z * 9); rim.target.position.copy(sun.target.position);
    const near = view.near(feet, 3); lamps.forEach((l, i) => { const lamp = near[i]; if (!lamp) { l.intensity = 0; return; } l.position.copy(lamp.at).applyMatrix4(inverse); l.color.setHex(lamp.c); l.intensity = 34 * lamp.k; });
    own.each?.(world, tools);
    // the air he goes through: what he does himself is in the body already
    if (on?.aboard !== null && on) { const { prev, pose } = on.cars[on.aboard!], w = inFrame.dir({ x: (prev.x - pose.x) / M.tick, y: (prev.y - pose.y) / M.tick, z: (prev.z - pose.z) / M.tick }); for (const i of ['x', 'y', 'z'] as const) wind[i] = clamp(w[i] * 0.6, -12, 12); } else { wind.x = 0.4 * Math.sin(tools.time * 1.3); wind.y = wind.z = 0; }
    body.draw(his, here); const eyes = { ...hero.pos }; for (const f of fight.foes) { let p = people.get(f); if (!p) people.set(f, (p = dress(f))); p.draw(fight.holds(f) ? 0 : world, eyes, fighter.act?.move.id ?? ''); } for (const [f, p] of people) if (!fight.foes.includes(f)) { scene.remove(p.body.group); people.delete(f); }
    const e = body.edge(); blur.draw(his, e?.[0] ?? null, e?.[1] ?? null); contact.update(world);
    if (audio) { audio.loop('wind', 0.06 + 0.6 * fast, 0.8 + 0.4 * fast); audio.loop('monorail', on ? 0.12 + 0.3 * fast : 0, view_.follow ? 0.9 + 0.5 * fast : 0.45); audio.setListener(hero.eye, { x: -Math.sin(cam.look.yaw), y: 0, z: -Math.cos(cam.look.yaw) }); audio.update(dt); }
    const say = bot || hero.dead ? null : run.works.say(), glass = input.device === 'touch' && say?.way === 'interact'; const wheel = own.asks?.() ?? null; asked = glass ? asked ?? new Asking({ button: 'interact', how: 'click', say: say.say }).start() : null; press.draw(bot ? null : wheel ?? asked, [], input.device === 'touch'); const lit = box.draw(say && !glass ? ({ id: say.say, way: say.way, say: say.say } as unknown as Hint) : null, input.device, settings.keys), set = kit.now(); drawTouch?.(hero.hook !== null, lit ? { ...set, lit: [...set.lit ?? [], lit] } : set);
    hp.style.width = `${(fighter.hp / fighter.maxHp) * 100}%`; breath.style.width = `${hero.stamina}%`; dark.style.opacity = String(run.black); if (!film) place.textContent = run.there ? own.there : ''; renderer.render(scene, camera);
  }
  const step = (n = 1): void => { for (let i = 0; i < n; i++) { tick(); ticked = true; } show(n * M.tick, 1); }; let after = 0;
  show(M.tick, 1); await renderer.compileAsync(scene, camera);
  Object.assign(window, { [own.name]: { run, fight, cam, view, bot, renderer, scene, camera, step, heard, body, over: () => run.there && ++after > 90 } }); document.body.dataset.ready = '1'; $('#wait').remove(); if (film) return;
  let last = 0; renderer.setAnimationLoop((t: number) => { const dt = last ? Math.min((t - last) / 1000, 0.1) : 0; last = t; input.consumeLook(thumb); if (!bot) cam.turn(thumb.x, thumb.y); for (let n = clock.advance(fight.pace(dt * hero.pace)); n > 0; n--) { tick(); ticked = true; } show(dt, clock.between); });
}
export const shown = (p: Promise<void>): void => { p.catch((e: unknown) => { const text = String(e instanceof Error ? e.stack : e); document.body.dataset.ready = text; const w = document.getElementById('wait'); if (w) w.textContent = text; }); };
