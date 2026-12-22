// The page of the six rides (pages/rides/), with the real keys.
//   ?ride=cloud | lift | sledge | wheel | cable | weight      ?bot=1  somebody rides it      ?foes=1  two men on the lift
//   ?tier=phone    ?gl=1  WebGL2    ?mute=1  no sound          ?film=1&w=1280&h=720  nothing runs by itself: six.step()
// The picture is made in a level frame that goes along with whatever carries him (frame.ts).
import * as THREE from 'three/webgpu';
import { SpringCamera } from '../actors/camera';
import { AudioEngine, listenToPage, wantsSilence } from '../audio/engine';
import { feel } from '../combat/feel';
import { Framing } from '../combat/framing';
import { Kit } from '../combat/kit';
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
import { Six, SIX, Sledge, SLEDGE, type SixId } from './six';
import { SixBot } from './six-bot';
import { SixView } from './six-view';
import { poseMatrix } from './train-view';

const q = new URLSearchParams(location.search), $ = <T extends HTMLElement>(s: string): T => document.querySelector<T>(s)!, film = q.get('film') === '1';
const phone = q.get('tier') === 'phone' || (q.get('tier') !== 'desktop' && matchMedia('(pointer: coarse)').matches), id: SixId = SIX.find((x) => x === q.get('ride')) ?? 'cloud';
/** how a rider who leaves the lens alone sees it: turned so far from the way he set out (rad), so steep, so far out */
const VIEW: Record<SixId, { turn: number; pitch: number; boom: number; follow?: boolean }> = { cloud: { turn: 0.35, pitch: -0.24, boom: 1.05 }, lift: { turn: 0.75, pitch: -0.2, boom: 1.45 }, sledge: { turn: 0, pitch: -0.2, boom: 0.72, follow: true }, wheel: { turn: 1.05, pitch: -0.12, boom: 1.5 }, cable: { turn: 0.22, pitch: -0.12, boom: 1.25 }, weight: { turn: 1.25, pitch: 0.05, boom: 1.15 } };
const THERE: Record<SixId, string> = { cloud: 'The stage.', lift: 'The top.', sledge: 'The last street.', wheel: 'The water gate.', cable: 'The steel door.', weight: 'Floor thirty-one.' };

async function boot(): Promise<void> {
  register();
  const run = await Six.open(id, { guards: q.get('foes') === '1', seed: q.get('seed') ?? 'six' }), { fight, hero } = run, { fighter } = fight, view_ = VIEW[id], sledge = run.works instanceof Sledge ? run.works : null;
  const canvas = $<HTMLCanvasElement>('#gl'), renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: q.get('gl') === '1' }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 1600);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; await renderer.init();
  const view = new SixView(run), { air } = view, along = new Along(run.rides), sun = new THREE.DirectionalLight(air.sun, air.bright), hemi = new THREE.HemisphereLight(air.sky, air.ground, air.hemi), lamps = [0, 1, 2].map(() => new THREE.PointLight(0xffb062, 0, 20, 1.6)), rim = new THREE.DirectionalLight(0x8fb4ff, 0.35);
  sun.castShadow = air.bright > 0; sun.shadow.mapSize.setScalar(phone ? 1024 : 2048); sun.shadow.normalBias = 0.02; Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 80 }); scene.fog = new THREE.Fog(air.fog, air.near, air.far); scene.background = new THREE.Color(air.fog);
  view.group.matrixAutoUpdate = false; scene.add(view.group, sun, sun.target, hemi, rim, ...lamps);
  const cam = new SpringCamera(run.place.phys), framing = new Framing(cam, fight), input = new Input(canvas), kit = new Kit(fight), clock = new TickClock(), box = new HintBox(), contact = new Contact(fight), blur = new SteelBlur(), body = new HeroBody(fight), people = new Map<Foe, FoeBody>(), now = new Into();
  feel(fight, cam); onSettings((s) => { cam.shakes = s.shake; }); new MovesBody(body, run.moves); input.device = phone ? 'touch' : 'desktop'; scene.add(body.body.group, contact.group, blur.mesh);
  const bot = q.get('bot') === '1' ? new SixBot(run, false, q.get('seed') ?? 'six') : null; let faces = run.station.facing + Math.PI; cam.yaw = faces + (bot ? view_.turn : 0); cam.pitch = view_.pitch;
  run.onTurn = (by) => { cam.ease(by); faces += by; if (bot) bot.look.yaw += by; };

  // what lands is thrown up where it lands: in the frame
  const { bits } = contact, was_ = { sparks: bits.sparks.bind(bits), blood: bits.blood.bind(bits), dust: bits.dust.bind(bits) }, floorAt = (at: Vec, y: number): number => now.at({ x: at.x, y, z: at.z }).y;
  bits.sparks = (at, dx, dz, n, floor) => { const d = now.dir({ x: dx, y: 0, z: dz }); was_.sparks(now.at(at), d.x, d.z, n, floorAt(at, floor)); }; bits.blood = (at, dx, dz, n, floor) => { const d = now.dir({ x: dx, y: 0, z: dz }); was_.blood(now.at(at), d.x, d.z, n, floorAt(at, floor)); }; bits.dust = (at, ...rest) => was_.dust(now.at(at), ...rest);
  const inner = contact as unknown as { flash(at: Vec, k: number): void }, flash = inner.flash.bind(contact); inner.flash = (at, k) => flash(now.at(at), k * 0.4);
  const wind = { x: 0, y: 0, z: 0 }, p_ = (v: Vec | null | undefined): Vec | null => (v ? now.at(v) : null), hangs = (): (Vec & { over: number }) | null => { const h = hero as unknown as { lip: Vec | null; over: number }; return h.lip && (hero.st === 'hang' || hero.st === 'mantle') ? { ...now.at(h.lip), over: h.over ?? 0 } : null; };
  const turned = (st: HeroState, placed: boolean): HeroState => ({ ...st, pos: placed ? st.pos : now.at(st.pos), facing: st.facing - now.yaw, vel: now.dir(st.vel), lookAt: p_(st.lookAt), hookTarget: p_(st.hookTarget), lip: st.lip ? { ...now.at(st.lip), over: st.lip.over } : null, blow: st.blow ? { ...st.blow, from: st.blow.from - now.yaw } : null, wind });
  const draw = body.body.update.bind(body.body);
  body.body.update = (dt: number, st: HeroState) => { const to = turned(st, true); to.lip = hangs(); const low = sledge?.low ?? 0; if (low > 0.02) to.contact = { weight: low, bow: 1.2 * low, lean: 0.7 }; draw(dt, to); };
  const dress = (f: Foe): FoeBody => { const b = new FoeBody(f), own = b.body.update.bind(b.body); b.body.update = (dt: number, st: HeroState) => own(dt, turned(st, false)); scene.add(b.body.group); return b; };

  // sparks off the sledge's runners under the brake, and when it scrapes
  const strike = (n: number): void => { if (!sledge) return; const { pose } = sledge.ride.cars[0], s = Math.sin(pose.yaw), c = Math.cos(pose.yaw); for (const e of [-0.42, 0.42]) was_.sparks(now.at({ x: pose.x + c * e - s * 0.9, y: pose.y - 0.15, z: pose.z - s * e - c * 0.9 }), -Math.sin(pose.yaw - now.yaw), -Math.cos(pose.yaw - now.yaw), n, now.at(pose).y - 0.4); }; let rubs = 0;

  const audio = wantsSilence(q, navigator.webdriver) ? null : new AudioEngine(phone ? 'phone' : 'desktop'), heard: [number, string][] = [];
  if (audio) { listenToPage(audio, document, window); onSettings((s) => audio.setVolumes({ master: s.master, sfx: s.sfx, music: s.music, ambience: s.ambience })); audio.setMood('tension'); }
  const play = (name: Parameters<AudioEngine['play']>[0], volume: number, pitch = 1): void => { heard.push([run.time, name]); audio?.play(name, { volume, pitch }); };
  run.on((e) => { switch (e.type) {
    case 'brake': if (e.on) play('squeal', 0.8, 0.7); else if (!sledge?.off || sledge.ride.s < SLEDGE.start + 1) play('door', 1, 0.6); break;
    case 'root': play(e.clean ? 'wind_rush' : 'hit_metal', 1, e.clean ? 1.3 : 0.5); if (!e.clean) cam.shake(0.5); break; case 'gap': play(e.clean ? 'land' : 'hit_metal', 1.1, 0.7); cam.shake(e.clean ? 0.2 : 0.6); break; case 'bend': if (!e.clean) { play('hit_metal', 1, 0.7); cam.shake(0.45); strike(14); } break;
    case 'bridge': play('door', 0.6, 1.8); break; case 'grab': play('block', 0.8, 0.8); break; case 'fell': play('wind_rush', 1.2, 0.7); break; case 'up': cam.yaw = (faces = run.station.facing + Math.PI) + view_.turn; if (bot) bot.look.yaw = faces; break; default:
  } });

  // (glass has no button for this but the one that comes up when there is something to press)
  const press = pressPicture({ name: () => 'Use', down: (b) => input.set(b as Action, true), up: (b) => input.set(b as Action, false) }); let asked: Asking | null = null; $('#ask').append(press.el);
  const hp = $('#bars .hp b'), breath = $('#bars .breath b'), dark = $('#black'), place = $('#place'); document.body.classList.toggle('film', film); const drawTouch = film || bot ? null : touchControls(input, phone);
  const size = (w: number, h: number, r: number): void => { renderer.setPixelRatio(r); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  if (film) size(Number(q.get('w')) || 1280, Number(q.get('h')) || 720, 1); else { const fit = (): void => size(innerWidth, innerHeight, Math.min(devicePixelRatio, phone ? 1.5 : 1.75)); addEventListener('resize', fit); fit(); }
  const was = { ...hero.pos }, wasIn = new Into(), here = { x: 0, y: 0, z: 0 }, feet = { ...hero.pos }, thumb = { x: 0, y: 0 }, inverse = new THREE.Matrix4(); let time = 0, ticked = false, sway = 0;
  function tick(): void {
    Object.assign(was, hero.pos); wasIn.set(along.now); time += M.tick; input.update(time); input.rangedMode = false; fight.thumb = input.device !== 'desktop' && !bot;
    if (bot) { bot.think(); run.tick(bot.hand, bot.look); } else run.tick(input, cam); along.tick(); fighter.drawn = 'melee';
  }
  function show(dt: number, k: number): void {
    const world = fight.slowed(dt), own = fight.frozen ? 0 : world, mine = along.between(k), on = run.rides.carrying, v = on?.v ?? 0, fast = clamp(v / 18, 0, 1); now.set(along.now);
    const a = ticked ? wasIn.set(along.before).at(was) : now.at(hero.pos), b = now.at(hero.pos), far = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 2.5; for (const i of ['x', 'y', 'z'] as const) here[i] = far ? b[i] : a[i] + (b[i] - a[i]) * k;
    { const c = Math.cos(mine.yaw), s = Math.sin(mine.yaw); feet.x = mine.x + here.x * c + here.z * s; feet.y = mine.y + here.y; feet.z = mine.z - here.x * s + here.z * c; }
    if (id === 'wheel' && hero.pos.y > 20 && !on) faces = Math.PI;
    if (bot || sledge?.ride.at === null) { const top = id === 'wheel' && hero.pos.y > 17, turn = top ? 2.9 : view_.turn, pose = on && view_.follow ? on.cars[0].pose.yaw + Math.PI : faces + (on ? turn : top ? 0.3 : view_.turn * 0.5); if (bot || !input.pointerLocked) { cam.yaw += clamp(angDiff(cam.yaw, pose) * (1 - Math.exp(-2.4 * dt)), -3 * dt, 3 * dt); cam.pitch = damp(cam.pitch, view_.pitch, 2, dt); } }
    cam.riding = on !== null; cam.speedFov = damp(cam.speedFov, 9 * fast, 2, dt); framing.update(dt, feet, camera.aspect); if (on && !fight.fighting) cam.shot.boom = view_.boom; if (sledge && sledge.ride.at === null) { cam.shot.rise = Math.min(cam.shot.rise, 0.05 - 0.7 * sledge.low); }
    cam.update(dt, feet, camera.aspect, undefined, input.move); inverse.copy(poseMatrix(mine)).invert(); view.group.matrix.copy(inverse); view.group.matrixWorldNeedsUpdate = true; view.update(world, k);
    // (the rock is not in the physics overhead: down there the lens keeps to the middle of the tunnel, wherever it bends)
    const at = { ...cam.eye }; if (sledge && sledge.ride.at === null && on) { const { track } = sledge.ride, c = on.cars[0].pose, back = clamp(-((at.x - c.x) * Math.sin(c.yaw) + (at.z - c.z) * Math.cos(c.yaw)), 0, 6), t = track.at(Math.max(0, sledge.ride.s - back)), side = clamp((at.x - t.x) * t.dz - (at.z - t.z) * t.dx, -0.9, 0.9), l = Math.hypot(t.dx, t.dz); at.x = t.x + (t.dz / l) * side; at.z = t.z - (t.dx / l) * side; at.y = clamp(at.y, t.y + 0.5, t.y + 2.1); }
    const eye = new Into().set(mine).at(at), lean = sledge?.ride.at === null ? sledge.ride.spec.bank!(sledge.ride.s) : 0; sway = damp(sway, -lean * 0.45, 4, dt); const jolt = sledge && v > 1 ? Math.sin(time * 41) * 0.006 * fast * cam.shakes : 0;
    camera.position.set(eye.x, eye.y + jolt, eye.z); camera.rotation.set(cam.look.pitch, cam.look.yaw - mine.yaw, cam.roll + sway * Math.min(1, cam.shakes), 'YXZ'); camera.fov = cam.fov; camera.near = sledge?.ride.at === null ? 0.1 : cam.near; camera.updateProjectionMatrix();
    const inFrame = new Into().set(mine), d = inFrame.dir({ x: SUN.x, y: SUN.y, z: SUN.z }); sun.target.position.set(here.x, here.y, here.z); sun.position.set(here.x + d.x * 40, here.y + d.y * 40, here.z + d.z * 40); rim.position.set(here.x - d.x * 9, here.y + 6, here.z - d.z * 9); rim.target.position.copy(sun.target.position);
    const near = view.near(feet, 3); lamps.forEach((l, i) => { const lamp = near[i]; if (!lamp) { l.intensity = 0; return; } l.position.copy(lamp.at).applyMatrix4(inverse); l.color.setHex(lamp.c); l.intensity = 34 * lamp.k; });
    if (sledge?.braking && (rubs += dt * 60) > 3) { rubs = 0; strike(3); }
    // the air he goes through: what he does himself is in the body already
    if (on?.aboard !== null && on) { const { prev, pose } = on.cars[on.aboard!], w = inFrame.dir({ x: (prev.x - pose.x) / M.tick, y: (prev.y - pose.y) / M.tick, z: (prev.z - pose.z) / M.tick }); for (const i of ['x', 'y', 'z'] as const) wind[i] = clamp(w[i] * 0.6, -12, 12); } else { wind.x = 0.4 * Math.sin(time * 1.3); wind.y = wind.z = 0; }
    body.draw(own, here); const eyes = { ...hero.pos }; for (const f of fight.foes) { let p = people.get(f); if (!p) people.set(f, (p = dress(f))); p.draw(fight.holds(f) ? 0 : world, eyes, fighter.act?.move.id ?? ''); } for (const [f, p] of people) if (!fight.foes.includes(f)) { scene.remove(p.body.group); people.delete(f); }
    const e = body.edge(); blur.draw(own, e?.[0] ?? null, e?.[1] ?? null); contact.update(world);
    if (audio) { audio.loop('wind', 0.06 + 0.6 * fast, 0.8 + 0.4 * fast); audio.loop('monorail', on ? 0.12 + 0.3 * fast : 0, id === 'sledge' ? 0.9 + 0.5 * fast : 0.45); audio.setListener(hero.eye, { x: -Math.sin(cam.look.yaw), y: 0, z: -Math.cos(cam.look.yaw) }); audio.update(dt); }
    const say = bot || hero.dead ? null : run.works.say(), glass = input.device === 'touch' && say?.way === 'interact'; asked = glass ? asked ?? new Asking({ button: 'interact', how: 'click', say: say.say }).start() : null; press.draw(asked, [], true); const lit = box.draw(say && !glass ? ({ id: say.say, way: say.way, say: say.say } as unknown as Hint) : null, input.device, settings.keys), set = kit.now(); drawTouch?.(hero.hook !== null, lit ? { ...set, lit: [...set.lit ?? [], lit] } : set);
    hp.style.width = `${(fighter.hp / fighter.maxHp) * 100}%`; breath.style.width = `${hero.stamina}%`; dark.style.opacity = String(run.black); if (!film) place.textContent = run.there ? THERE[id] : ''; renderer.render(scene, camera);
  }
  const step = (n = 1): void => { for (let i = 0; i < n; i++) { tick(); ticked = true; } show(n * M.tick, 1); }; let after = 0;
  show(M.tick, 1); await renderer.compileAsync(scene, camera);
  Object.assign(window, { six: { run, fight, cam, view, bot, renderer, scene, camera, step, heard, body, over: () => run.there && ++after > 90 } }); document.body.dataset.ready = '1'; $('#wait').remove(); if (film) return;
  let last = 0; renderer.setAnimationLoop((t: number) => { const dt = last ? Math.min((t - last) / 1000, 0.1) : 0; last = t; input.consumeLook(thumb); if (!bot) cam.turn(thumb.x, thumb.y); for (let n = clock.advance(fight.pace(dt * hero.pace)); n > 0; n--) { tick(); ticked = true; } show(dt, clock.between); });
}
boot().catch((e: unknown) => { const text = String(e instanceof Error ? e.stack : e); document.body.dataset.ready = text; const p = document.getElementById('wait'); if (p) p.textContent = text; });
