// The lessons' page (pages/moves/): each boss does his move to you, then you have it, and the next thing in your way asks for it.
//   ?lesson=stop        begins there            ?part=boss|next|zhen     and at that part of it
//   ?bot=1              somebody else has the buttons
//   ?only=1             that lesson and no other    ?cam=side   looked at from the side
//   ?strip=slide,inch   a clip as a strip of pictures (yard/strip.ts)
//   ?film=1&w=1280&h=720   nothing runs by itself: window.moves.step(ticks) goes on so many ticks and draws once
import * as THREE from 'three/webgpu';
import { SpringCamera } from '../../actors/camera';
import { Mover } from '../../actors/mover';
import { feel } from '../../combat/feel';
import { Fight } from '../../combat/fight';
import { Framing } from '../../combat/framing';
import { Kit } from '../../combat/kit';
import { Input } from '../../core/input';
import { Physics } from '../../core/physics';
import { Place } from '../../core/place';
import type { Foe } from '../../foes/foe';
import { GridNav } from '../../foes/nav';
import { M } from '../../metrics';
import { HintBox } from '../../play/hint-box';
import { Hints } from '../../play/hints';
import { TickClock } from '../../render/frames';
import { settings } from '../../ui/settings';
import { touchControls } from '../../ui/touch';
import { FoeBody, HeroBody } from '../../yard/bodies';
import { AudioEngine, listenToPage, wantsSilence } from '../../audio/engine';
import { fightCues } from '../../audio/fight-cues';
import { press } from '../../core/sheet';
import { Contact } from '../../yard/contact';
import { Glint } from './glint';
import { SteelBlur } from '../../yard/effects';
import { Stage } from '../../yard/stage';
import { strip } from '../../yard/strip';
import movesPart from '../../zone/parts/moves';
import { drags, moveHints } from '../hints';
import { heavier } from '../weight';
import { words } from '../words';
import { Moves } from '../moves';
import { BOOK, School } from '../school';
import { dress, MovesBody, register } from './body';
import { BOUNDS, COURSE, Course, FORMS, OPEN, PARTS, STRIP, type Part } from './course';
import { lineOf, STANDS } from './lines';
import { Pupil } from './pupil';
import { Side } from './side';
import { wave } from './wave';

const q = new URLSearchParams(location.search), on = (k: string): boolean => q.get(k) === '1', $ = <T extends HTMLElement>(s: string): T => document.querySelector<T>(s)!;
const canvas = $<HTMLCanvasElement>('#gl'), page = window as unknown as { moves: Record<string, unknown> };

async function play(stage: Stage): Promise<Record<string, unknown>> {
  const phys = await Physics.create(), spawn = { x: 0, y: M.bodySkin, z: 4 }, place = new Place(phys, { solids: COURSE, anchors: [], updrafts: [], labels: [], spawn });
  const hero = new Mover(place, spawn), fight = new Fight({ place, hero, nav: new GridNav(phys, BOUNDS), level: 6, seed: q.get('seed') ?? 'lessons' });
  const only = on('only'), every = [...OPEN, ...FORMS], first = Math.max(0, every.indexOf(q.get('lesson') ?? '')), lessons = only ? [every[first]] : every;
  const named = (id: string) => (BOOK.lessons.find((l) => l.id === id) ?? BOOK.forms.find((f) => f.id === id))!;
  const school = new School(movesPart.fresh()), m = fight.moves = new Moves(fight, school), course = new Course(fight, m, school, lessons), bot = on('bot') ? new Pupil(course) : null;
  const cam = new SpringCamera(phys), framing = new Framing(cam, fight), beside = new Side(cam, fight), input = new Input(canvas), kit = new Kit(fight), hints = new Hints(moveHints(m, () => ({ on: input.device, keys: settings.keys })), school), dragged = drags(fight, hints), box = new HintBox();
  let time = 0;
  const body = new HeroBody(fight), people = new Map<Foe, FoeBody>(), blur = new SteelBlur(), contact = new Contact(fight), glint = new Glint(m, body.body.sockets.gripR);
  new MovesBody(body, m); feel(fight, cam);
  const audio = new AudioEngine(matchMedia('(pointer: coarse)').matches ? 'phone' : 'desktop'), heard: [number, string, unknown][] = [];
  // (a film has no ears: it is told what was played and when, and the sound is laid under it afterwards)
  const ears = on('film') ? { play: (id: string, o?: unknown) => { heard.push([time, id, o ?? null]); } } : audio;
  fightCues(fight, ears); heavier(m, ears);
  if (on('film') || wantsSilence(q, navigator.webdriver)) audio.setMuted(true); else listenToPage(audio, document, window);
  stage.build(COURSE);
  // the strip: brass between two yellow lines, and a hum of light over it while there is somebody to keep off it
  const live = new THREE.Mesh(new THREE.BoxGeometry(STRIP.hx * 2, 0.012, STRIP.hz * 2), new THREE.MeshStandardNodeMaterial({ color: 0xb98a1c, roughness: 0.35, metalness: 0.7, emissive: 0x6a4a08 })); live.position.set(STRIP.x, 0.006, STRIP.z);
  stage.scene.add(body.body.group, blur.mesh, contact.group, live);
  const lamps = stage.scene.children.filter((o): o is THREE.Light => o instanceof THREE.Light).map((l) => ({ l, full: l.intensity })), sky = (stage.scene.background as THREE.Color).clone();
  let night = 0, name = 0, black = 0, card = 0, hush = 0;
  const said = $('#card'), title = $('#name'), buttons = new Map<string, HTMLButtonElement>(), list = $('#lessons');
  const start = (id: string, part: Part): void => { const at = lessons.indexOf(id as never); for (const l of BOOK.lessons) school.wear(l.id, null); for (let i = 0; i < at; i++) if (OPEN.includes(lessons[i])) course.learn(lessons[i]); if (part !== 'boss') course.learn(id); course.go(at, part); cam.yaw = 0; cam.pitch = -0.16; beside.placed(); };
  const all = Object.assign(document.createElement('button'), { className: 'all', textContent: 'Lessons' });
  all.onclick = () => list.classList.toggle('shut'); list.append(all); list.classList.toggle('shut', innerWidth < 900 || innerHeight < 500);
  for (const id of lessons) { const l = named(id), b = Object.assign(document.createElement('button'), { textContent: `${l.from}: ${l.name}` }); b.onclick = () => { start(id, 'boss'); if (innerWidth < 900) list.classList.add('shut'); canvas.focus(); }; list.append(b); buttons.set(id, b); }
  /** what is in his way and what to do about it, with the key he has for it */
  const say = (): void => {
    const l = lineOf(course.lesson); card = l && course.part !== 'boss' ? STANDS : 0; hush = 0;
    if (card) spell();
  };
  let spelt = '';
  /** the same line, for what he plays on now */
  const spell = (): void => {
    const l = lineOf(course.lesson)!, on = input.device; spelt = on;
    said.replaceChildren(...l.ways.flatMap((w) => { const p = press(w, on, settings.keys); return [...(p.hold ? ['Hold '] : []), ...p.caps.map((c) => Object.assign(document.createElement('kbd'), { textContent: c }))]; }), Object.assign(document.createElement('span'), { textContent: words(course.part === 'next' ? l.next : l.zhen, on, settings.keys) }));
  };
  let last: { foe: Foe | null; t: number } | null = null;
  m.on((e) => { if (e.type === 'did' && (e.id === 'relay' || e.id === 'swerve' || e.id === 'half-step')) last = { foe: e.foe, t: time }; });
  // his line goes as soon as he begins the move: then there is something better to look at. If nothing came of it, it is back soon
  m.on((e) => { if (e.type === 'did' && e.id === course.lesson) hush = time + 2.5; });
  // the first time that it lands: the name of it stands over him, and time takes a breath
  m.on((e) => {
    if (e.type !== 'lands' || e.id !== course.lesson && !(e.id === 'stop' && course.lesson === 'listen')) return;
    card = 0;
    if (e.first) { title.textContent = named(e.id).name; name = 1.8; fight.slow(0.4, 0.45); }
  });
  course.on((e) => {
    if (e.type === 'learned') { title.textContent = named(e.lesson).name; name = 2.2; }
    if (e.type === 'part' || e.type === 'again') { black = 1; last = null; beside.placed(); for (const [id, b] of buttons) b.classList.toggle('on', id === course.lesson); say(); }
    if (e.type === 'over') setTimeout(() => start(lessons[0], 'boss'), 1500);
  });
  start(lessons[only ? 0 : first], (PARTS as readonly string[]).includes(q.get('part') ?? '') ? q.get('part') as Part : 'boss');
  const film = on('film'), touch = film || bot ? null : touchControls(input, matchMedia('(pointer: coarse)').matches || on('touch'));
  document.body.classList.toggle('film', film);
  const tick = (): void => {
    time += M.tick; input.update(time); input.rangedMode = false; fight.thumb = input.device === 'touch' && !bot;
    if (bot) { bot.think(); fight.tick(bot.hand, bot.look); } else fight.tick(input, cam);
    fight.fighter.drawn = 'melee';
    course.tick(); hints.tick(M.tick); dragged();
  };
  const was = { ...hero.pos }, feet = { ...hero.pos }, turned = { x: 0, y: 0 }, side = q.get('cam') === 'side', mid = { x: 0, z: 0 };
  const hp = $('#bars .hp b'), breath = $('#bars .breath b'), foe = $('#foe'), foeName = $('#foe span'), foeHp = $('#foe b'), dark = $('#black');
  const show = (dt: number, k: number): void => {
    const world = fight.slowed(dt), own = fight.frozen ? 0 : world, aspect = stage.camera.aspect;
    for (const a of ['x', 'y', 'z'] as const) feet[a] = Math.abs(hero.pos[a] - was[a]) > 2 ? hero.pos[a] : was[a] + (hero.pos[a] - was[a]) * k;
    // (whom it was meant for, if he went across to somebody else; and while he steps round somebody, and a little after, it goes round with him)
    const lately = last && time - last.t < 1.6 ? last : null, across = course.lesson === 'relay' && course.part === 'next' ? course.them[1] : null, whom = across?.open ? across : lately?.foe?.open ? lately.foe : course.foe;
    const by = beside.update(dt, feet, aspect, whom?.alive ? whom : null, m.arts.some((a) => a.busy), { crowd: course.part === 'next' && fight.foes.length > 1 && course.lesson !== 'toss', round: !!lately && time - lately.t < 0.7 || m.arts.some((a) => a.busy && (a.id === 'swerve' || a.id === 'half-step')) });
    if (!by) framing.update(dt, feet, aspect);
    cam.update(dt, by ? beside.at : feet, aspect, fight.fighting ? undefined : { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) }, input.move);
    body.draw(own, feet);
    for (const f of fight.foes) { let p = people.get(f); if (!p) { people.set(f, (p = dress(f, new FoeBody(f)))); stage.scene.add(p.body.group); } p.draw(fight.holds(f) ? 0 : world, feet, fight.fighter.act?.move.id ?? ''); }
    for (const [f, p] of people) if (!fight.foes.includes(f)) { stage.scene.remove(p.body.group); people.delete(f); }
    night += ((course.dark ? 1 : 0) - night) * (1 - Math.exp(-4 * dt));
    for (const { l, full } of lamps) l.intensity = full * (1 - 0.86 * night);
    (stage.scene.background as THREE.Color).copy(sky).multiplyScalar(1 - 0.85 * night); (stage.scene.fog as THREE.Fog).color.copy(stage.scene.background as THREE.Color);
    const c = stage.camera;
    if (side) {
      const f = course.foe?.pos ?? feet, k2 = black > 0.9 ? 1 : 1 - Math.exp(-4 * dt);
      mid.x += ((feet.x + f.x) / 2 - mid.x) * k2; mid.z += ((feet.z + f.z) / 2 - mid.z) * k2;
      c.position.set(mid.x - (course.part === 'next' && course.lesson !== 'stop' ? 0.1 : 6.6), course.part === 'next' && course.lesson !== 'stop' ? 7.5 : 1.35, mid.z + 0.01); c.fov = 32; c.lookAt(mid.x, 0.95, mid.z);
    } else { c.position.set(cam.eye.x, cam.eye.y, cam.eye.z); c.rotation.set(cam.look.pitch, cam.look.yaw, cam.roll, 'YXZ'); c.fov = cam.fov; }
    c.updateProjectionMatrix();
    const edge = body.edge(); blur.draw(own, edge?.[0] ?? null, edge?.[1] ?? null); contact.update(world); glint.draw(own);
    box.draw(hints.now, input.device, settings.keys);
    card -= dt; if (card > 0 && spelt !== input.device) spell(); said.classList.toggle('on', card > 0 && time > hush);
    audio.setListener(c.position, new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion)); audio.update(dt);
    name -= dt; title.classList.toggle('on', name > 0); black = Math.max(0, black - dt * 3); dark.style.opacity = String(black);
    const f = fight.fighter; hp.style.width = `${(f.hp / f.maxHp) * 100}%`; breath.style.width = `${hero.stamina}%`;
    foe.style.visibility = course.foe?.alive ? '' : 'hidden'; foeName.textContent = course.foe?.kind.name ?? ''; foeHp.style.width = `${course.left * 100}%`;
    stage.follow(feet); stage.draw();
  };
  const step = (n = 1): void => { for (let i = 0; i < n; i++) { Object.assign(was, hero.pos); tick(); } show(n * M.tick, 1); };
  if (film) { stage.size(Number(q.get('w') ?? 1280), Number(q.get('h') ?? 720), 1); step(); }
  else {
    const resize = (): void => stage.size(innerWidth, innerHeight, Math.min(devicePixelRatio, 2)); addEventListener('resize', resize); resize();
    const clock = new TickClock(); let last = 0;
    stage.renderer.setAnimationLoop((now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0; last = now;
      input.consumeLook(turned); if (!bot) cam.turn(turned.x, turned.y);
      for (let n = clock.advance(fight.pace(dt)); n > 0; n--) { Object.assign(was, hero.pos); tick(); }
      show(dt, clock.between); touch?.(hero.hook !== null, kit.now());
    });
  }
  return { heard, wave, framing, fight, hero, moves: m, course, school, step, body, cam, start, renderer: stage.renderer };
}
page.moves = { done: false };
(async () => {
  register();
  const stage = await Stage.make(canvas, { gl: on('gl') });
  if (!q.has('strip')) { Object.assign(page.moves, await play(stage)); return; }
  stage.build([{ x: 0, y: -0.5, z: 0, hx: 40, hy: 0.5, hz: 40 }]); canvas.style.display = 'none'; for (const id of ['#bars', '#foe', '#lessons']) $(id).hidden = true;
  await strip(stage, q, document.body);
})().then(() => { page.moves.done = true; }, (e: unknown) => { page.moves.done = 'error ' + String(e instanceof Error ? e.stack : e); });
