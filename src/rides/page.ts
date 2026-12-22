// The train's page (pages/train/): a fight on the roof at 21 m/s, played with the real keys.
//   ?ride=down   the same train with no power, downhill in the dark      ?bot=1    somebody plays it
//   ?from=640    begins so far along the line (m)                        ?foes=0   nobody else on it
//   ?lv=4        his level      ?tier=phone      ?gl=1  WebGL2           ?mute=1   no sound
//   ?film=1&w=1280&h=720   nothing runs by itself: train.step() goes on a sixtieth of a second and draws it
//
// The picture is made in the frame of his car (train.ts, Frame): the train and everybody on it stand still there, and the world
// goes by. So cloth, blood and sparks need not know that they are doing 21 m/s, and nothing shakes that should stand.
import * as THREE from 'three/webgpu';
import { SpringCamera } from '../actors/camera';
import { AudioEngine, listenToPage, wantsSilence } from '../audio/engine';
import { feel } from '../combat/feel';
import { Framing } from '../combat/framing';
import { Kit } from '../combat/kit';
import type { Vec } from '../core/hook';
import { Input } from '../core/input';
import { drawn } from '../core/rides';
import { angDiff, clamp, damp } from '../core/rng';
import type { Foe } from '../foes/foe';
import type { HeroState } from '../hero/state';
import { M } from '../metrics';
import { MovesBody, register } from '../moves/page/body';
import { HintBox } from '../play/hint-box';
import type { Hint } from '../play/hints';
import { TickClock } from '../render/frames';
import { onSettings, settings } from '../ui/settings';
import { touchControls } from '../ui/touch';
import { FoeBody, HeroBody } from '../yard/bodies';
import { Contact } from '../yard/contact';
import { SteelBlur } from '../yard/effects';
import { Into } from './frame';
import { KING, kingOf } from './king';
import { about } from './line';
import { BRAKE, Rider, Run } from './run';
import { AIR, Scenery, SUN, type Air } from './scenery';
import { alongAt, CAR, carAt, CARS } from './train';
import { BrakeSparks, poseMatrix, TrainView } from './train-view';

const q = new URLSearchParams(location.search), $ = <T extends HTMLElement>(s: string): T => document.querySelector<T>(s)!;
const canvas = $<HTMLCanvasElement>('#gl'), film = q.get('film') === '1', phone = q.get('tier') === 'phone' || (q.get('tier') !== 'desktop' && matchMedia('(pointer: coarse)').matches);
const down = q.get('ride') === 'down';

/** the lens on the roof: no steeper than this (rad), no higher than this over his shoulder (m), so far out, and to one side so that whoever he fights shows past him */
const LENS = { steep: -0.2, rise: 0.25, boom: 1.12, side: 0.35, /** and over his soles as a beam goes by (m) */ under: 0.78 } as const;
async function boot(): Promise<void> {
  register();
  const run = await Run.open({ line: { crossings: down ? 1 : 3, power: !down }, against: q.get('foes') === '0' ? null : down ? 'gang' : 'blade', level: Number(q.get('lv')) || 4, from: Number(q.get('from')) || 0, seed: q.get('seed') ?? 'six-ten' });
  const { fight, ride, passing, frame, course, brake } = run, { fighter } = fight, hero = run.hero;
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: q.get('gl') === '1' }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 1600);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  await renderer.init();
  const view = new Scenery(course), train = new TrainView(), sparks = new BrakeSparks(), sun = new THREE.DirectionalLight(0xffffff, 0), hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1), fog = new THREE.Fog(0x000000, 10, 100);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 1024 : 2048); sun.shadow.normalBias = 0.02; Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 60 });
  const lamps = [0, 1, 2].map(() => new THREE.PointLight(0xffb062, 0, 22, 1.7)), rim = new THREE.DirectionalLight(0x8fb4ff, 0.5); scene.fog = fog;
  view.group.matrixAutoUpdate = false; scene.add(view.group, train.group, sparks.group, sun, sun.target, hemi, rim, rim.target, ...lamps);

  const cam = new SpringCamera(run.place.phys), framing = new Framing(cam, fight), input = new Input(canvas), kit = new Kit(fight), clock = new TickClock(), box = new HintBox(), contact = new Contact(fight), blur = new SteelBlur();
  const body = new HeroBody(fight), people = new Map<Foe, FoeBody>(), now = new Into(), mid = new Into(); feel(fight, cam); cam.riding = true; onSettings((s) => { cam.shakes = s.shake; });
  new MovesBody(body, run.moves); input.device = phone ? 'touch' : 'desktop';
  scene.add(body.body.group, contact.group, blur.mesh);
  const rider = q.get('bot') === '1' ? new Rider(run, undefined, q.get('seed') ?? 'rider') : null; cam.yaw = ride.cars[CARS - 1].pose.yaw + Math.PI; cam.pitch = -0.16;
  run.onTurn = (by) => { cam.ease(by); if (rider) rider.look.yaw += by; };

  // what lands is thrown up where it lands: in the frame
  const { bits } = contact, was_ = { sparks: bits.sparks.bind(bits), blood: bits.blood.bind(bits), dust: bits.dust.bind(bits) };
  bits.sparks = (at, dx, dz, n, floor) => { const d = now.dir({ x: dx, y: 0, z: dz }), p = now.at(at); was_.sparks(p, d.x, d.z - 0.5, n, now.at({ x: at.x, y: floor, z: at.z }).y); };
  bits.blood = (at, dx, dz, n, floor) => { const d = now.dir({ x: dx, y: 0, z: dz }), p = now.at(at); was_.blood(p, d.x, d.z - 0.25, n, now.at({ x: at.x, y: floor, z: at.z }).y); };
  bits.dust = () => {}; // (no dust lies on a roof that does 21 m/s)
  const inner = contact as unknown as { flash(at: Vec, k: number): void }, flash = inner.flash.bind(contact); inner.flash = (at, k) => flash(now.at(at), k * 0.3);

  /** a body's state in the frame; `placed`: its place is there already */
  const wind = { x: 0, y: 0, z: 0 };
  const turned = (st: HeroState, placed: boolean): HeroState => {
    const p = (v: Vec | null | undefined): Vec | null => (v ? now.at(v) : null);
    return { ...st, pos: placed ? st.pos : now.at(st.pos), facing: st.facing - now.yaw, vel: now.dir(st.vel), lookAt: p(st.lookAt), hookTarget: p(st.hookTarget), lip: st.lip ? { ...now.at(st.lip), over: st.lip.over } : null, blow: st.blow ? { ...st.blow, from: st.blow.from - now.yaw } : null, wind };
  };
  const heroIn = body.body, heroDraw = heroIn.update.bind(heroIn), slid = { x: 0, z: 0 }; let ducked = 0;
  heroIn.update = (dt: number, st: HeroState) => {
    const to = turned(st, true), { duck } = passing;
    to.lip = hero.st === 'hang' || hero.st === 'mantle' ? hangs() : null;
    // under the beam: down on one hip as in the slide, and up again
    ducked = duck.run ? Math.min(2, ducked + dt * (ducked < 1 ? 9 : 0.8)) : ducked > 0 ? (ducked < 2 ? 2 : ducked + dt * 5.5) : 0; if (ducked > 2.99) ducked = 0;
    if (ducked > 0 && !passing.slide.run && !fighter.act && !fighter.down && hero.grounded) {
      to.action = null; to.clip = { name: 'slide' as never, u: ducked };
      if (duck.run) for (const f of [heroIn.anim.feet.L, heroIn.anim.feet.R]) { f.x += to.pos.x - slid.x; f.z += to.pos.z - slid.z; f.fx += to.pos.x - slid.x; f.fz += to.pos.z - slid.z; }
    } else ducked = duck.run ? ducked : 0;
    slid.x = to.pos.x; slid.z = to.pos.z; heroDraw(dt, to);
  };
  const hangs = (): (Vec & { over: number }) | null => { const h = hero as unknown as { lip: Vec | null; over: number }; return h.lip ? { ...now.at(h.lip), over: h.over ?? 0 } : null; };

  // the Rail King's blade: three metres of rail. It drags where it will come from
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1, 0.13).translate(0, 0.5, 0), new THREE.MeshStandardNodeMaterial({ color: 0x8c9196, roughness: 0.34, metalness: 0.85 })), edge = new THREE.Vector3(), tip = new THREE.Vector3(), hand = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), LONG = 3; rail.castShadow = true; rail.visible = false; scene.add(rail); let drag = 1, scrape = 0;
  function dress(f: Foe): FoeBody {
    const b = new FoeBody(f), own = b.body.update.bind(b.body), king = kingOf(f);
    b.body.update = (dt: number, st: HeroState) => {
      const to = turned(st, false), bow = king && !f.yielded ? king.look.k ?? 0 : 0;
      if (king) to.carry = 'blade';
      // (they duck as the beam comes, all of them: he a second before it. That is how it is known)
      const low = king ? bow : f.alive && f.grounded && (passing.due(f.pos)?.t ?? 9) < 0.45 ? 1 : 0; dips.set(f, damp(dips.get(f) ?? 0, low, 12, dt));
      const k = dips.get(f)!; if (k > 0.02 && !f.yielded) to.contact = { weight: k, bow: 1.15 * k, lean: 0.6 };
      if (f.yielded) { to.mode = 'down'; to.down = { t: f.stT, up: Infinity, knee: true }; to.action = null; }
      own(dt, to);
    };
    scene.add(b.body.group); return b;
  }
  const dips = new Map<Foe, number>();
  function blade(dt: number): void {
    const f = run.king, b = f && people.get(f), k = kingOf(f); rail.visible = !!b; if (!f || !b || !k) return;
    const p = now.at(f.pos), yaw = f.facing - now.yaw, s = Math.sin(yaw), c = Math.cos(yaw), swing = !!f.act, grip = b.body.sockets.gripR; grip.updateWorldMatrix(true, false); hand.setFromMatrixPosition(grip.matrixWorld);
    drag = damp(drag, swing || f.yielded ? 0 : 1, swing ? 14 : 5, dt);
    // where it lies: behind him, out on its side, its end on the roof
    const l = carAt(ride, f.pos), out = k.side * 1.25, back = -1.9, wx = p.x + c * out + s * back, wz = p.z - s * out + c * back, sideX = clamp(wx, -CAR.hx + 0.1, CAR.hx - 0.1);
    let to: THREE.Vector3;
    if (swing) {
      // flat and all the way across at the height of a waist: wound up on its side, and through him at the moment it lands
      const act = f.act!, left = act.tell.strikeAt - fight.time, wide = act.tell.struck ? clamp(1 + act.t / 0.16, 1, 2.1) : left < 0.12 ? 1 - left / 0.12 : 0, own = act.tell.struck ? -k.side : k.side, first = act.tell.struck ? own : k.side;
      const a = yaw + first * (act.tell.struck ? 2.1 - 2.05 * wide : 2.1 * (1 - wide)); to = edge.set(Math.sin(a), left > 0.12 && !act.tell.struck ? 0.12 : -0.08, Math.cos(a)).normalize();
    } else to = edge.set(sideX - hand.x, p.y + 0.03 - hand.y, wz - hand.z).normalize();
    tip.lerp(to, 1 - Math.exp(-(swing ? 40 : 14) * dt)).normalize(); rail.position.copy(hand).addScaledVector(tip, -0.35); rail.quaternion.setFromUnitVectors(UP, tip); rail.scale.set(1, LONG, 1); rail.updateMatrixWorld();
    if (drag > 0.6 && !f.yielded && f.awake && (scrape += dt * 45) > 1) { scrape = 0; const far = (hand.y - p.y) / Math.max(0.05, -tip.y), len = Math.min(LONG - 0.35, far); sparks.scrape(hand.x + tip.x * len, p.y + 0.05, hand.z + tip.z * len, Math.sign(wx - p.x) || 1); }
    void l;
  }

  // ---------------------------------------------------------------- sound
  const audio = wantsSilence(q, navigator.webdriver) ? null : new AudioEngine(phone ? 'phone' : 'desktop');
  if (audio) { listenToPage(audio, document, window); onSettings((s) => audio.setVolumes({ master: s.master, sfx: s.sfx, music: s.music, ambience: s.ambience })); audio.setMood(down ? 'tension' : 'combat'); }
  const play = (id: Parameters<AudioEngine['play']>[0], volume: number, pitch = 1): void => { heard.push([run.time, id, volume, pitch]); audio?.play(id, { volume, pitch }); }, heard: [number, string, number, number][] = [];
  passing.on((e) => {
    if (e.type === 'beam') { play('wind_rush', 1.3, 1.25); play('monorail_pass', 0.5, 1.6); cam.shake(0.16); }
    if (e.type === 'struck') play('hit_metal', 1.4, 0.5); if (e.type === 'thrown') play('wind_rush', 1.2, 0.8); if (e.type === 'back') play('land', 1);
  });
  run.on((e) => { if (e.type === 'squeal') play('squeal', 1.5, 0.8); if (e.type === 'stretch') play('wind_rush', 1.5, e.to.sort === 'rock' ? 0.5 : 0.7); if (e.type === 'up') { (cam as { cut?: () => void }).cut?.(); cam.yaw = ride.cars[CARS - 1].pose.yaw + Math.PI; cam.pitch = -0.16; } });
  fight.on((e) => { switch (e.type) {
    case 'swing': play('jian_swing', 0.8, e.heavy ? 0.85 : 1); break; case 'hit': play(e.hit.blocked ? 'block' : e.hit.heavy ? 'jian_heavy' : 'jian_hit', 0.9); break;
    case 'parry': play('parry', 1); break; case 'clang': play('block', 0.9, 0.7); break; case 'hurt': play('guandao_hit', 1); break; case 'kill': play('enemy_die', 0.8); break;
  } });

  // ---------------------------------------------------------------- the picture
  const day: Air = down ? AIR.night : AIR.before, want = (): Air => { const at = run.stretch; return at.sort === 'rock' ? (down && at.id !== 'the gate' ? AIR.black : AIR.rock) : down ? AIR.night : [day, AIR.gold, AIR.full][(at.crossing ?? 1) - 1]; };
  if (down) train.power.value = 0;
  view.update(0, run.at, want(), 0);
  const hp = $('#bars .hp b'), breath = $('#bars .breath b'), foe = $('#foe'), foeName = $('#foe span'), foeHp = $('#foe b'), dark = $('#black'), place = $('#place');
  document.body.classList.toggle('film', film); const drawTouch = film || rider ? null : touchControls(input, phone);
  const told = { duck: 0, off: 0 };
  const hint = (): Hint | null => {
    if (rider || hero.dead || fighter.down) return null;
    if (passing.slip && !hero.grounded && hero.st !== 'zip' && hero.st !== 'hang') return { id: 'back', way: 'grapple', say: 'back to the train' } as Hint;
    const due = passing.due(hero.pos); if (told.duck < 4 && due && due.t < 1.3 && due.t > 0.1 && !passing.duck.run) return { id: 'beam', way: 'dodge', say: 'get down' } as Hint;
    return null;
  };
  passing.on((e) => { if (e.type === 'ducked') told.duck++; });
  const size = (w: number, h: number, r: number): void => { renderer.setPixelRatio(r); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  if (film) size(Number(q.get('w')) || 1280, Number(q.get('h')) || 720, 1); else { const fit = (): void => size(innerWidth, innerHeight, Math.min(devicePixelRatio, phone ? 1.5 : 1.75)); addEventListener('resize', fit); fit(); }

  const was = { ...hero.pos }, feet = { ...hero.pos }, here = { x: 0, y: 0, z: 0 }, thumb = { x: 0, y: 0 }, inverse = new THREE.Matrix4(), cars = ride.cars.map(() => new THREE.Matrix4()), sunAt = new THREE.Vector3(); let time = 0, roll = 0, rattle = 0, dip = 0;
  const wasIn = new Into();
  function tick(): void {
    Object.assign(was, hero.pos); wasIn.set(frame.now); time += M.tick; input.update(time); input.rangedMode = false; fight.thumb = input.device !== 'desktop' && !rider;
    if (rider) { rider.think(); run.tick(rider.hand, rider.look); } else run.tick(input, cam);
    fighter.drawn = 'melee';
  }
  let ticked = false;
  function show(dt: number, k: number): void {
    const world = fight.slowed(dt), own = fight.frozen ? 0 : world, aspect = camera.aspect, mine = frame.between(k); now.set(frame.now); mid.set(mine);
    const a = ticked ? wasIn.set(frame.before).at(was) : now.at(hero.pos), b = now.at(hero.pos), far = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 2.5;
    for (const i of ['x', 'y', 'z'] as const) { here[i] = far ? b[i] : a[i] + (b[i] - a[i]) * k; }
    // (and that place in the world, for the lens, which goes through the world)
    { const c = Math.cos(mine.yaw), s = Math.sin(mine.yaw); feet.x = mine.x + here.x * c + here.z * s; feet.y = mine.y + here.y; feet.z = mine.z - here.x * s + here.z * c; }
    const s = run.at, v = ride.v, fast = clamp(v / 21, 0, 1), lean = course.bank(s), rock = about(course, s).stretch.sort === 'rock';
    // (a rider's own thumb: only to find an iron, and to look ahead when there is nobody left. The rest is the fight's own camera, as for somebody who leaves it alone)
    if (rider) { const off = !!passing.slip, alone = !fight.fighting && !off, to = alone ? mine.yaw + Math.PI : rider.look.yaw, k2 = off ? 7 : alone ? 1.2 : 0; cam.yaw += clamp(angDiff(cam.yaw, to) * (1 - Math.exp(-k2 * dt)), -4 * dt, 4 * dt); cam.pitch = damp(cam.pitch, off ? clamp(rider.look.pitch, -0.5, 0.5) : -0.15, 4, dt); }
    cam.riding = true; cam.speedFov = damp(cam.speedFov, 7 * fast + (passing.slip ? 5 : 0), 2, dt); framing.update(dt, feet, aspect);
    // (level with what is coming: on a roof this narrow the fight would be looked at from over his hat, and there would be no beam in the picture until it was there)
    { const { shot } = cam, most = LENS.steep - cam.pitch; if (!passing.slip) { shot.tilt = Math.max(shot.tilt, Math.min(0, most)); shot.rise = Math.min(shot.rise, LENS.rise); shot.boom = Math.max(shot.boom, LENS.boom); if (aspect >= 1) shot.side = LENS.side * clamp((cam.arm - 1.4) / 2.2, 0, 1); } }
    // the rails under it all: small and quick, and none of it turns the picture
    rattle += dt * v; const jolt = Math.max(0, 1 - ((rattle % 11) / 11) * 9) * fast;
    cam.update(dt, feet, aspect, undefined, input.move);
    inverse.copy(poseMatrix(mine)).invert(); view.group.matrix.copy(inverse); view.group.matrixWorldNeedsUpdate = true;
    ride.cars.forEach((c, i) => { const p = drawn(c, k); cars[i].copy(inverse).multiply(poseMatrix({ ...p, rot: c.pose.rot })); }); train.draw(cars);
    const eye = mid.at(cam.eye); roll = damp(roll, -lean * 0.3 * Math.cos(cam.look.yaw - mine.yaw - Math.PI), 2.5, dt); const shakes = cam.shakes * 0.006 * jolt;
    // the lens goes under every beam too: down in time, and up behind it
    { const own = alongAt(ride, carAt(ride, cam.eye).i, carAt(ride, cam.eye).l.z); let k2 = 0; if (!passing.slip) for (const b of course.beams) { const t = (b.s - own) / Math.max(4, v); if (t > -0.3 && t < 0.42) k2 = Math.max(k2, t > 0 ? 1 - (t / 0.42) ** 2 : 1 - (t / 0.3) ** 2); }
      dip = damp(dip, k2, 16, dt); const over = eye.y - (here.y + LENS.under); if (over > 0) eye.y -= over * Math.min(1, dip * 1.1); }
    camera.position.set(eye.x, eye.y + shakes, eye.z); camera.rotation.set(cam.look.pitch + dip * 0.16, cam.look.yaw - mine.yaw, cam.roll + roll * Math.min(1, cam.shakes), 'YXZ'); camera.fov = cam.fov; camera.updateProjectionMatrix();

    // light: the sky as it is there, a sun that turns against the train, and in the rock the lamps that go by
    const air = want(); view.update(dt, s, air, rock ? 0.35 : 0.9); const w = view.air;
    hemi.color.setHex(w.sky); hemi.groundColor.setHex(w.ground); hemi.intensity = w.hemi; fog.color.setHex(w.fog); fog.near = w.near; fog.far = w.far; sun.color.setHex(w.sun); sun.intensity = w.bright; rim.intensity = down ? 0.55 : 0.25 + 0.4 * w.hemi * (rock ? 0.5 : 1);
    sunAt.set(SUN.x, SUN.y, SUN.z); const d = mid.dir(sunAt); sun.target.position.set(here.x, here.y, here.z); sun.position.set(here.x + d.x * 30, here.y + d.y * 30, here.z + d.z * 30); rim.target.position.copy(sun.target.position); rim.position.set(here.x - d.x * 9, here.y + 6, here.z - d.z * 9);
    const near = view.near(s, 3); lamps.forEach((l, i) => { const lamp = near[i]; if (!lamp) { l.intensity = 0; return; } l.position.copy(lamp.at).applyMatrix4(inverse); l.intensity = 40 * lamp.k * clamp(1.5 - Math.hypot(l.position.x - here.x, l.position.z - here.z) / 16, 0, 1); });
    for (const x of view.shut(s, dt)) { void x; play('door', 0.9, 0.8 + 0.3 * Math.random()); }
    sparks.update(world, brake.glow, cars[carAt(ride, hero.pos).i], v);

    wind.z = -clamp(v * 0.62, 0, 13) * (rock ? 0.8 : 1); wind.x = Math.sin(time * 1.7) * 1.4 * fast; wind.y = 0.6 * fast;
    body.draw(own, here);
    const eyes = { ...hero.pos };
    for (const f of fight.foes) { let p = people.get(f); if (!p) people.set(f, (p = dress(f))); p.draw(fight.holds(f) ? 0 : world, eyes, fighter.act?.move.id ?? ''); }
    for (const [f, p] of people) if (!fight.foes.includes(f)) { scene.remove(p.body.group); people.delete(f); }
    blade(world);
    const e = body.edge(); blur.draw(own, e?.[0] ?? null, e?.[1] ?? null); contact.update(world);

    if (audio) { audio.loop('wind', (0.12 + 0.5 * fast) * (rock ? 0.7 : 1), 0.8 + 0.45 * fast); audio.loop('monorail', (rock ? 0.75 : 0.42) * fast, 0.62 + 0.4 * fast); audio.setListener(hero.eye, { x: -Math.sin(cam.look.yaw), y: 0, z: -Math.cos(cam.look.yaw) }); audio.update(dt); }
    const lit = box.draw(hint(), input.device, settings.keys), set = kit.now(); drawTouch?.(hero.hook !== null, lit ? { ...set, lit: [...set.lit ?? [], lit] } : set);
    hp.style.width = `${(fighter.hp / fighter.maxHp) * 100}%`; breath.style.width = `${hero.stamina}%`; dark.style.opacity = String(run.black);
    const king = run.king; foe.style.visibility = king && king.alive && !king.yielded ? '' : 'hidden'; if (king) { foeName.textContent = king.kind.name; foeHp.style.width = `${(king.hp / king.maxHp) * 100}%`; }
    if (!film) place.textContent = run.arrived ? (down ? 'The gate. It stands on its mark.' : 'The end of the line, 6:40.') : '';
    renderer.render(scene, camera);
  }
  const step = (n = 1): void => { for (let i = 0; i < n; i++) { tick(); ticked = true; } show(n * M.tick, 1); };
  show(M.tick, 1); await renderer.compileAsync(scene, camera);
  Object.assign(window, { train: { run, fight, cam, view, rider, renderer, scene, camera, step, heard, sparks, show, alongAt, body, people, BRAKE, KING } }); document.body.dataset.ready = '1'; $('#wait').remove();
  if (film) return;
  let last = 0;
  renderer.setAnimationLoop((t: number) => {
    const dt = last ? Math.min((t - last) / 1000, 0.1) : 0; last = t; input.consumeLook(thumb); if (!rider) cam.turn(thumb.x, thumb.y);
    for (let n = clock.advance(fight.pace(dt * hero.pace)); n > 0; n--) { tick(); ticked = true; }
    show(dt, clock.between);
  });
}
boot().catch((e: unknown) => { const text = String(e instanceof Error ? e.stack : e); document.body.dataset.ready = text; const p = document.getElementById('wait'); if (p) p.textContent = text; });
