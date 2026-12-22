// Scenes in grey (pages/film/): each one played in a real small game, with its lens, cuts, time, sounds and buttons.
//   ?scene=c02|hook|answer   begins that one     ?press=1.2   in a film: the lit button is pressed so long after it lights
//   ?film=1&w=1280&h=720     nothing runs by itself: window.film.frame() goes on by a sixtieth of a second and draws it
import * as THREE from 'three/webgpu';
import { NEAR } from '../actors/camera';
import { Hand } from '../combat/bot';
import { phaseOf } from '../hero/anim/blows';
import { Input, type Action } from '../core/input';
import { Physics } from '../core/physics';
import { drawn } from '../core/rides';
import { tellProgress, type Foe } from '../foes/foe';
import { M } from '../metrics';
import { TickClock } from '../render/frames';
import type { Asking } from '../play/ask';
import { nextPicture } from '../render/step';
import { scenePage } from '../scene/page';
import type { ActorPose } from '../scene/score';
import type { P3 } from '../scene/data';
import { onSettings } from '../ui/settings';
import { touchControls } from '../ui/touch';
import { FilmGame } from './game';
import { BRACKET, filmGround, HIGH, LOW, ROOF } from './ground';
import { bed, sound } from './noise';
import { RealPerson } from './cast';
import { Person, type Kind } from './people';
import { Defeat } from './props';
import { meet as cross } from '../scene/clash';
import { SCENES } from './scenes';
import { PYLON } from './scenes/c02';

const q = new URLSearchParams(location.search), film = q.get('film') === '1', bare = film || q.has('bare');
const canvas = document.getElementById('gl') as HTMLCanvasElement, list = document.getElementById('list')!;
const KINDS: Record<string, Kind> = { hero: 'tao', zhen: 'zhen', ho: 'ho', first: 'guard', second: 'guard', club: 'guard' };

const grey = (hex: number, rough = 0.85) => new THREE.MeshStandardNodeMaterial({ color: hex, roughness: rough });
const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b; };

async function boot(): Promise<void> {
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: q.get('gl') === '1' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  await renderer.init();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.08, 900), sky = new THREE.Color(0x8f9aa6);
  scene.background = sky; scene.fog = new THREE.Fog(sky, 60, 420);
  scene.add(new THREE.HemisphereLight(0xdfe8f2, 0x5b554c, 1.5));
  const sun = new THREE.DirectionalLight(0xffe2bd, 3.2); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); sun.shadow.normalBias = 0.02; sun.shadow.bias = -0.0003;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 50 }); scene.add(sun, sun.target);

  const game = new FilmGame(await Physics.create()), { scenes, hero, fight, cam } = game;
  // the ground: blocks seventy metres down that tell the height and the speed, and nothing else
  const floor = grey(0x6d7278), wall = grey(0x7d8288), dark = grey(0x4c5157), pale = grey(0x9aa0a6), line = grey(0x24272b, 0.6);
  for (const s of filmGround().solids) { const b = box(s.hx * 2, s.hy * 2, s.hz * 2, s.tone === 'wall' ? wall : s.hx > 100 ? dark : floor, s.x, s.y, s.z); scene.add(b); }
  {
    const n = 900, blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), pale, n), m = new THREE.Matrix4();
    let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const x = (r() - 0.5) * 240, z = r() * 1500 - 60, h = 8 + r() * 44, near = Math.abs(x) < 16 || (Math.abs(x + 120) < 14 && z < 40); m.makeScale(10 + r() * 14, near ? 6 + r() * 12 : h, 10 + r() * 14); m.setPosition(x, LOW, z); blocks.setMatrixAt(i, m); }
    blocks.frustumCulled = false; scene.add(blocks);
  }
  const roof = new THREE.Group(), R = ROOF;
  roof.add(box(R.hx * 2, 0.22, R.hz * 2, floor, 0, -0.11, 0), box(R.hx * 2 - 0.3, 2.5, R.hz * 2 - 0.4, wall, 0, -1.47, 0), box(0.9, 0.12, 0.9, dark, -0.3, 0.06, -5.6));
  for (let i = -7; i <= 7; i++) { const seam = box(R.hx * 2, 0.012, 0.03, dark, 0, 0.004, i * 1.05); seam.castShadow = false; roof.add(seam); }
  for (const x of [-1, 1]) roof.add(box(0.07, 0.05, R.hz * 2, dark, x * (R.hx - 0.035), 0.025, 0));
  // (what hangs it from the cable: at the two ends, out of the way of everything)
  for (const z of [-7.4, 7.4]) roof.add(box(0.16, 6.4, 0.16, dark, -2.2, 3.2, z), box(2.3, 0.16, 0.16, dark, -1.1, 6.35, z));
  scene.add(roof);
  for (const x of [-0.05]) scene.add(box(0.07, 0.07, 2400, line, x, HIGH + 6.5, 1200));
  const pylons = new THREE.Group();
  for (let i = -3; i < 12; i++) { const z = i * 72; pylons.add(box(0.9, HIGH - LOW + 8, 0.9, dark, -4.3, (LOW - HIGH) / 2 + 3.4, z), box(6.9, 0.3, 0.9, dark, -0.95, PYLON.up - 0.15, z), box(4.6, 0.25, 0.4, dark, -2.1, 7, z)); }
  scene.add(pylons);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 24), grey(0xc08a3a, 0.4)); hook.position.set(BRACKET.x, BRACKET.y, BRACKET.z); scene.add(hook);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, 0.5, 0), line); rope.visible = false; scene.add(rope);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 20, 1, true).rotateZ(Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: 0xa8552e, roughness: 0.6, side: THREE.DoubleSide })); bucket.castShadow = true; scene.add(bucket); bucket.visible = false;

  // the people: his body is one, the rest come and go with who is there
  // (on the game's own bodies; ?clay=1: the plain stand-ins)
  const clay = q.get('clay') === '1', ready = new Map<string, RealPerson>();
  if (!clay) for (const [key, kind] of [['hero', 'tao'], ['zhen', 'zhen'], ['ho', 'ho']] as const) { const p = await RealPerson.make(kind); p.mesh.visible = false; scene.add(p.mesh); ready.set(key, p); }
  const people = new Map<string, Person | RealPerson>(), foes = new Map<Foe, Person>();
  const person = (key: string, kind: Kind) => { let p = people.get(key); if (!p) { people.set(key, (p = ready.get(key) ?? new Person(kind))); scene.add(p.mesh); } return p; };
  const tao = person('hero', 'tao');

  const input = new Input(canvas), hand = new Hand(), pad = film ? hand : input;
  const names: Record<string, [string, string]> = { attack: ['Attack', 'Click'], dodge: ['Dodge', 'Shift'], parry: ['Parry', 'F'], jump: ['Jump', 'Space'] };
  const layer = scenePage(scenes, () => [], { name: (b, touch) => names[b]?.[touch ? 0 : 1] ?? b, down: (b) => { input.set(b as Action, true); hand.press(b as Action); }, up: (b) => { input.set(b as Action, false); hand.release(b as Action); } });
  onSettings((s) => { scenes.shakes = s.shake; });
  const touch = bare && !q.has('touch') ? null : touchControls(input, matchMedia('(pointer: coarse)').matches || q.get('touch') === '1');
  if (bare) document.body.classList.add('bare');

  // sound: live, or written down for a film
  let ctx: AudioContext | null = null, out: AudioNode | null = null, beds: ReturnType<typeof bed> | null = null, clock = 0;
  const marks: { id: string; t: number; gain: number }[] = [], levels: [number, number][] = [];
  const wake = () => { if (ctx || film) return; ctx = new AudioContext(); const c = ctx.createDynamicsCompressor(); c.connect(ctx.destination); out = c; beds = bed(ctx, c, ctx.currentTime, 600); };
  addEventListener('pointerdown', wake); addEventListener('keydown', wake);
  game.onSound = (id, at?: P3) => {
    const d = at ? Math.hypot(at.x - camera.position.x, at.y - camera.position.y, at.z - camera.position.z) : 0, gain = 0.7 / (1 + d * 0.06);
    if (ctx && out) sound(ctx, out, id, ctx.currentTime, gain); else marks.push({ id, t: clock, gain });
  };

  let feet: P3 = { ...hero.pos }; const was: P3 = { ...hero.pos };
  // A scene starts out of the game, as it will in the real one: he stands on the riding roof for half a second, or he is on his
  // hook. The roof meets the pylon she waits on at the moment the scene needs it.
  let soon: { id: string; left: number } | null = null, time = 0;
  const meet = (id: string, after: number) => { if (id === 'c02') pylons.position.set(0, HIGH, game.rides.get(ROOF.id).cars[0].pose.z + PYLON.z + ROOF.speed * after); };
  const start = (id: string) => { if (!SCENES[id]) throw new Error(`no scene ${id}`); game.ready(id); stayed.clear(); meet(id, 0.5); soon = { id, left: 0.5 }; };
  const again = (id: string) => { meet(id, 0); return game.play(id, true); };
  const tick = () => {
    time += M.tick; input.update(time); hand.now = time;
    if (soon && (soon.left -= M.tick) <= 1e-9) { if (soon.id === 'hook') { game.waits = SCENES.hook; hand.tap('grapple'); } else game.play(soon.id); soon = null; }
    Object.assign(was, hero.pos);
    game.tick(film || game.waits ? hand : pad);
  };

  const strike = (a: { t: number; move: { id: string; wind: number; active: number; end: number }; late?: number } | null): ActorPose['strike'] => (a ? { clip: a.move.id === 'thrust' ? 'thrust' : a.move.id === 'back cut' || a.move.id === 'launch' ? 'back' : 'cut', u: phaseOf(a.t, a.move.wind, a.move.active, a.move.end, a.late as never) } : undefined);
  const plain = (pos: P3, facing: number, vel: P3, lookAt: P3 | null): ActorPose => ({ pos, facing, vel, lookAt, gaze: null, action: null, face: {}, line: null });
  const still = { x: 0, y: 0, z: 0 };
  const stayed = new Map<string, { a: ActorPose; on: P3 | null }>();
  let ms = 0, lately = -1, props: Defeat | null = null, lock = NaN;
  const show = (dt: number, k: number) => {
    const t0 = performance.now(), aspect = camera.aspect, world = dt * (scenes.main ? scenes.pace : 1);
    for (const a of ['x', 'y', 'z'] as const) feet[a] = Math.abs(hero.pos[a] - was[a]) > 2 ? hero.pos[a] : was[a] + (hero.pos[a] - was[a]) * k;
    const lens = game.view(dt, feet, aspect, k, input.move), acting = scenes.actors(k), seen = new Set<string>();
    const car = game.rides.get(ROOF.id).cars[0], c = drawn(car, k);
    roof.position.set(c.x, c.y, c.z); roof.rotation.set(0, c.yaw, (-game.nums.dip * Math.PI) / 180);
    const onRoof = Math.abs(feet.x) < 20, air = onRoof ? { x: 0.8, y: 0, z: -ROOF.speed * 1.2 } : { x: 0.7, y: 0, z: 0.5 };
    rope.visible = false; bucket.visible = false;
    const shot = scenes.staged(k)?.i ?? -1, fresh = shot >= 0 && shot !== lately; lately = shot;
    const lined = (from: THREE.Vector3, to: P3) => { const d = new THREE.Vector3(to.x, to.y, to.z).sub(from); rope.visible = true; rope.position.copy(from); rope.scale.set(1, d.length(), 1); rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
    // who was in it stays there afterwards, as they will for the talk that comes next; not those who fight now
if (scenes.main) {
      // (as the scene leaves them, not as a skip finds them)
      stayed.clear();
      if (!scenes.main.again) for (const [who, x] of Object.entries(scenes.main.data.cast)) {
        const a = who === 'hero' || x.role === 'foe' ? null : scenes.ends(who);
        if (a) stayed.set(who, { a, on: scenes.main.data.aboard ? { x: a.pos.x - car.pose.x, y: a.pos.y - car.pose.y, z: a.pos.z - car.pose.z } : null });
      }
    }
    else for (const [who, s] of stayed) acting.set(who, { ...s.a, vel: still, landed: undefined, talk: 0, pos: s.on ? { x: s.on.x + c.x, y: s.on.y + c.y, z: s.on.z + c.z } : s.a.pos });
    for (const [who, a] of acting) {
      if (who === 'bucket') { bucket.visible = true; bucket.position.set(a.pos.x, a.pos.y + 0.16, a.pos.z); bucket.rotation.z = -(a.pos.x - c.x) / 0.16; continue; }
      const kind = KINDS[who]; if (!kind || (who === 'hero' && a.own) || game.taken.has(who)) continue;
      const p = person(who, kind); seen.add(who); p.mesh.visible = true;
      if (who === 'ho') p.askew = game.nums.helmet;
      p.drawn = who !== 'zhen' || scenes.main?.data.id === 'c03'; p.show(a, world, air, fresh);
      if (a.air?.hook && a.air.how === 'haul') lined(p.blade.grip, a.air.hook);
    }
    const third = scenes.main?.data.id === 'c03';
    if (third && !clay) {
      if (!props) { props = new Defeat(ready.get('hero')!.body, ready.get('hero')!.head, ready.get('ho')!.body); scene.add(props.group); }
      const two = [ready.get('hero')!.body, ready.get('zhen')!.body] as const; if (acting.get('hero')?.strike?.clip === 'c3 push' && acting.get('zhen')?.strike?.clip === 'c3 holds') lock = cross(...two).gap;
      props.draw(scenes.main!.t, c, [game.nums.sign1, game.nums.sign2, game.nums.sign3]);
    } else if (props) { props.close(); props = null; }
    if (!seen.has('hero')) {
      const act = fight.fighter.act, a = plain(feet, hero.facing, hero.grounded ? { ...hero.vel, y: 0 } : hero.vel, fight.foes[0]?.pos ? { ...fight.foes[0].pos, y: fight.foes[0].pos.y + 1.5 } : null);
      a.strike = strike(act as never); if (fight.fighter.parrying > 0) a.strike = { clip: 'block', u: 1.5 };
      if (!hero.grounded) a.air = { how: hero.zip ? 'haul' : 'leap', t: 0, hook: null };
      tao.mesh.visible = lens.heroShown; tao.show(a, world, air); seen.add('hero');
      if (hero.zip) lined(tao.blade.grip, hero.zip.a);
    } else tao.mesh.visible = lens.heroShown || scenes.framed;
    for (const [who, p] of people) if (!seen.has(who)) p.mesh.visible = false;
    for (const f of fight.foes) {
      let p = foes.get(f); if (!p) { foes.set(f, (p = new Person('guard'))); scene.add(p.mesh); }
      const a = plain(f.pos, f.facing, { ...f.vel, y: 0 }, { ...feet, y: feet.y + 1.5 }), lying = f.st === 'down' || f.st === 'dead' || f.st === 'fallen';
      if (f.act) { const told = !f.act.tell.struck; a.strike = { clip: 'club', u: told ? Math.min(0.999, tellProgress(f.act.tell, fight.time)) : 1 + Math.min(1.99, Math.max(0, f.act.t) * 3) }; }
      a.held = { lean: lying ? { x: 78 * Math.sin(f.facing + Math.PI), z: 78 * Math.cos(f.facing + Math.PI) } : f.st === 'stagger' ? { x: -14 * Math.sin(f.facing), z: -14 * Math.cos(f.facing) } : still, crouch: 0.06, bend: 4, twist: 0, right: null, left: null, fistR: 1, fistL: 0, footR: null, footL: null };
      p.drawn = true; p.show(a, world, air);
    }
    for (const [f, p] of foes) if (!fight.foes.includes(f)) { scene.remove(p.mesh); p.mesh.geometry.dispose(); foes.delete(f); }
    camera.position.set(lens.eye.x, lens.eye.y, lens.eye.z); camera.rotation.set(lens.look.pitch, lens.look.yaw, lens.roll, 'YXZ'); camera.fov = lens.fov; camera.near = lens.near ?? NEAR; camera.updateProjectionMatrix();
    const at = scenes.staged(k)?.centre ?? feet;
    sun.target.position.set(at.x, at.y, at.z); sun.position.set(at.x - 9, at.y + 15, at.z + 8);
    layer.draw(dt);
    if (beds && ctx) { beds.drums.setTargetAtTime(0.5 * game.nums.drums, ctx.currentTime, 0.05); beds.wind.setTargetAtTime(0.1 * (0.4 + 0.6 * scenes.pace), ctx.currentTime, 0.05); }
    ms += (performance.now() - t0 - ms) * 0.05;
    renderer.render(scene, camera);
  };
  const size = (w: number, h: number, ratio: number) => { renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };

  const rows = () => {
    list.innerHTML = '';
    for (const [id, d] of Object.entries(SCENES)) { const b = document.createElement('button'); b.innerHTML = `<span>${d.title}</span><small>${scenes.wasSeen(id) ? 'Watch again' : 'Play'}</small>`; b.onclick = () => { b.blur(); if (scenes.wasSeen(id)) again(id); else start(id); }; list.append(b); }
    const p = document.createElement('p'); p.id = 'says'; list.append(p);
  };
  rows();
  /** in a film: what a thumb does with the button that is lit, until it is done */
  const thumb = (a: Asking) => {
    const { ask, how } = a;
    const b = ask.button as Action;
    if (how === 'click') hand.tap(b);
    else if (how === 'knock') { if (Math.round(clock * 60) % 14 === 0) hand.tap(b); }
    else if (how === 'squeeze') { if (!a.count || a.beat >= 1) hand.tap(b); }
    else { hand.press(b); if (ask.with && !ask.alone) hand.press(ask.with as Action); }
  };
  let turned = { x: 0, y: 0 }, said = '', known = 0;
  const go = new TickClock(), advance = (dt: number) => { for (let n = go.advance(game.pace(dt)); n > 0; n--) tick(); show(dt, go.between); };
  const api = {
    game, scenes, camera, people, foes, start, again, marks, levels, lock: () => lock, draws: () => renderer.info.render.drawCalls, ms: () => ms,
    press: Number(q.get('press') ?? 'NaN'),
    /** one sixtieth of a second, whole */
    frame(): number {
      const ask = scenes.asks;
      if (ask && !ask.a.done && ask.k * scenes.main!.asking!.p.wait >= api.press) thumb(ask.a);
      nextPicture(renderer); clock += 1 / 60; advance(1 / 60); levels.push([game.nums.drums, scenes.pace]); return clock;
    },
    /** what the page has over the picture, for a film of the picture alone */
    paint(x: CanvasRenderingContext2D): void {
      const { width: w, height: h } = x.canvas, u = Math.min(w, h) / 100, card = scenes.title, ask = scenes.asks;
      x.save();
      if (scenes.dark > 0) { x.fillStyle = `rgba(0,0,0,${scenes.dark})`; x.fillRect(0, 0, w, h); }
      if (card) { x.globalAlpha = card.k; x.fillStyle = '#f6f2e8'; x.font = `700 ${6.4 * u}px system-ui`; x.fillText(card.name, 6 * u, h * 0.84); x.font = `${2.6 * u}px system-ui`; if (card.note) x.fillText(card.note, 6 * u, h * 0.84 + 4.4 * u); x.globalAlpha = 1; }
      if (ask) {
        // (as src/play/button.ts and scene/page.ts have it on the page: the disc, how far he is, and under it how long it stays lit)
        const { a } = ask, words = [a.ask.say ?? names[a.ask.button]?.[0] ?? a.ask.button, ...(a.ask.with ? [names[a.ask.with]?.[0] ?? a.ask.with] : [])], cy = h * 0.85 - 78;
        x.textAlign = 'center'; x.textBaseline = 'middle';
        words.forEach((says, n) => {
          const cx = w / 2 + (n - (words.length - 1) / 2) * 132, r = 52 * (1 - 0.08 * (n ? a.down.second : a.down.first));
          x.shadowColor = '#ffcf8a'; x.shadowBlur = 38; x.strokeStyle = '#ffcf8a'; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, r + 1.5, 0, 7); x.stroke(); x.shadowBlur = 0;
          x.fillStyle = 'rgba(10,12,15,.78)'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
          x.lineWidth = 5; x.strokeStyle = 'rgba(246,242,232,.28)'; x.beginPath(); x.arc(cx, cy, r - 6, 0, 7); x.stroke();
          x.strokeStyle = '#ffcf8a'; x.beginPath(); x.arc(cx, cy, r - 6, -Math.PI / 2, (a.share * 2 - 0.5) * Math.PI); x.stroke();
          x.fillStyle = '#f6f2e8'; x.font = '700 17px system-ui'; x.fillText(says, cx, cy);
        });
        x.fillStyle = 'rgba(10,12,15,.6)'; x.fillRect(w / 2 - 48, cy + 84, 96, 4); x.fillStyle = '#f6f2e8'; x.fillRect(w / 2 - 48, cy + 84, 96 * (1 - ask.k), 4);
      }
      x.restore();
    },
    /** the sound of the film so far, as a wave file */
    async wave(): Promise<Blob> {
      const rate = 48000, off = new OfflineAudioContext(2, Math.ceil((clock + 0.5) * rate), rate), c = off.createDynamicsCompressor(); c.connect(off.destination);
      const b = bed(off, c, 0, clock + 0.5);
      levels.forEach(([d, p], i) => { if (i % 3) return; b.drums.linearRampToValueAtTime(0.5 * d, i / 60 + 1e-3); b.wind.linearRampToValueAtTime(0.1 * (0.4 + 0.6 * p), i / 60 + 1e-3); });
      for (const m of marks) sound(off, c, m.id, m.t, m.gain);
      const a = await off.startRendering(), n = a.length, v = new DataView(new ArrayBuffer(44 + n * 4)), text = (o: number, s: string) => [...s].forEach((x, i) => v.setUint8(o + i, x.charCodeAt(0)));
      text(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); text(36, 'data'); v.setUint32(40, n * 4, true);
      const [l, r] = [a.getChannelData(0), a.getChannelData(1)];
      for (let i = 0; i < n; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, l[i])) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, r[i])) * 32767, true); }
      return new Blob([v.buffer], { type: 'audio/wav' });
    },
  };
  (window as unknown as { film: typeof api }).film = api;
  if (film) size(Number(q.get('w') ?? 1280), Number(q.get('h') ?? 720), 1);
  else {
    const fit = () => size(innerWidth, innerHeight, Math.min(devicePixelRatio, 2));
    addEventListener('resize', fit); fit();
    let last = 0;
    renderer.setAnimationLoop((now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0; last = now;
      input.consumeLook(turned); if (!scenes.framed) cam.turn(turned.x, turned.y);
      advance(dt);
      touch?.(hero.hook !== null, { shown: ['jump', 'dodge', 'parry', 'grapple', 'attack'] });
      if (known !== scenes.save().seen.length) { known = scenes.save().seen.length; rows(); }
      const text = game.told.slice(-3).join(' · '); if (text !== said) { said = text; const p = document.getElementById('says'); if (p) p.textContent = text; }
    });
  }
  if (q.has('scene')) start(q.get('scene')!);
  document.body.dataset.ready = '1';
}
boot().catch((e: unknown) => { document.body.dataset.ready = 'error ' + String(e instanceof Error ? e.stack : e); console.error(e); });
