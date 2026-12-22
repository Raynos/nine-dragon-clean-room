// Five homes on one lane, and all four answers to walking into one (row R3). The clock says who is in; what they remember is in a save
// of this page's own.   ?show=out | tea | hide | fight | theft   shows one by itself     ?hour=3     ?new=1  nobody knows him yet
// Tools read window.__home.
import '../../src/talk/caption.css';
import * as THREE from 'three/webgpu';
import { NEAR, SpringCamera } from '../../src/actors/camera';
import { Mover } from '../../src/actors/mover';
import { wantsSilence } from '../../src/audio/engine';
import { HisSounds } from '../../src/audio/his-sounds';
import { fightCues } from '../../src/audio/fight-cues';
import { feel } from '../../src/combat/feel';
import { Fight } from '../../src/combat/fight';
import { Kit } from '../../src/combat/kit';
import { Framing } from '../../src/combat/framing';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Input, type Action } from '../../src/core/input';
import { Place } from '../../src/core/place';
import { press } from '../../src/core/sheet';
import { Things } from '../../src/crowd/things';
import { CrowdView } from '../../src/crowd/view';
import { out } from '../../src/enter/folk';
import { HOMES, G, owed, wary, type Answer } from '../../src/enter/homes';
import { House, type Happened, type Him } from '../../src/enter/house';
import type { Foe } from '../../src/foes/foe';
import { Chase, type Told } from '../../src/guards/chase';
import { giveBack, homeOf, watchOf } from '../../src/guards/door';
import { flat, type Runner } from '../../src/guards/guard';
import { Marks } from '../../src/guards/marks';
import { Street } from '../../src/guards/street';
import { GuardSounds } from '../../src/guards/sounds';
import { send } from '../../src/foes/kinds';
import { GridNav } from '../../src/foes/nav';
import { apart } from '../../src/life/shelf';
import { M } from '../../src/metrics';
import { pressPicture } from '../../src/play/button';
import type { Heard } from '../../src/play/ask';
import { handsOf } from '../../src/play/hands';
import { TickClock } from '../../src/render/frames';
import { Days } from '../../src/residents/day';
import { Residents } from '../../src/residents/residents';
import { Ways } from '../../src/residents/ways';
import { peopleOf } from '../../src/enter/homes';
import { settings } from '../../src/ui/settings';
import { touchControls } from '../../src/ui/touch';
import { FoeBody, HeroBody } from '../../src/yard/bodies';
import guardsPart from '../../src/zone/parts/guards';
import neighboursPart from '../../src/zone/parts/neighbours';
import timePart from '../../src/zone/parts/time';
import { Keeper } from '../../src/zone/keeper';
import { City, Visit } from '../../src/zone/visit';
import { openStage } from '../parts/stage';
import { build } from './draw';
import { before, ENDS, NET, PLACES, PLOTS, plotOf, roomAt, WIDE } from '../../tests/enter/lane';
import { GUARD_BOX, GUARD_POSTS } from '../../tests/enter/lane-ends';
import { Pilot, SHOWS } from './pilot';

const q = new URLSearchParams(location.search), $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T, coarse = matchMedia('(pointer: coarse)').matches || innerWidth < 720;
const show = SHOWS[q.get('show') ?? ''] ?? null, film = q.has('film');
document.body.classList.toggle('film', film);

async function open(): Promise<void> {
  // ---- the save and the clock (a show begins each time as if nobody knew him)
  const shelf = show ? null : await apart('home'), city = new City(shelf), visit = new Visit(city, shelf), keeper = new Keeper(visit), time = city.file.city.get(timePart), neighbours = visit.file.mine.get(neighboursPart), against = visit.file.mine.get(guardsPart), purse = visit.earner.person, { clock } = city;
  const forget = (): void => { for (const id of Object.keys(neighbours)) delete neighbours[id]; Object.assign(against, guardsPart.fresh()); purse.coins = 60; keeper.soon(); };
  if (visit.file.isNew || q.has('new')) forget();
  const hour = (h: number): void => { time.t += clock.until(h); };
  if (show) hour(show.hour); else if (q.has('hour')) hour(Number(q.get('hour'))); else if (visit.file.isNew) hour(20.5);

  const homes = Object.fromEntries(PLOTS.map((p) => [p.id, HOMES[p.id]])), days = new Days(new Ways(NET), PLACES);
  // the guards come round the lane's ends (row R4): on ground of their own, without the two unseen walls that keep him in the lane
  const watch = watchOf(() => chase), houses = PLOTS.map((p) => new House(p.id, { days, clock, neighbours, purse, frame: p.frame, sheet: p.small.sheet, watch })), byId = new Map(houses.map((h) => [h.id, h])), walkers = new Residents(days, clock, PLOTS.flatMap((p) => peopleOf(HOMES[p.id])));
  const built = build((id, x) => !byId.get(id)!.things.includes(x), homes, clock.hour()), stage = await openStage($<HTMLCanvasElement>('gl'), built.place, q);

  // (a room left out by its own bounding ball was seen once, for a moment, as somebody stood up: there are few pieces here, so all are drawn)
  stage.scene.traverse((o) => { if (o instanceof THREE.BatchedMesh) o.perObjectFrustumCulled = false; });

  const beat = await Physics.create(); beat.addStatic(built.open); beat.refreshQueries();
  const street = new Street(beat, new GridNav(beat, GUARD_BOX), { posts: GUARD_POSTS, home: homeOf(houses) }), chase = new Chase(street, { save: against, clock, purse, phone: coarse, ease: () => visit.ease }), marks = new Marks(chase); giveBack(chase, houses); document.body.append(marks.el);

  // ---- him, the fight he may get, and the lens
  const phys = await Physics.create(), start = before(plotOf(show?.home ?? 'umbrella mender')), spawn = { x: start.x + (show ? 0 : -1.6), y: 0, z: start.z };
  const place = new Place(phys, { solids: built.solids.map((b) => ({ ...b, tone: 'wall' as const })), anchors: [], updrafts: [], labels: [], spawn }), hero = new Mover(place, spawn);
  const fight = new Fight({ place, hero, level: show?.level ?? 3, seed: 5, nav: new GridNav(phys, { min: { x: ENDS[0], y: -1, z: 0 }, max: { x: ENDS[1], y: 3, z: 9.6 } }) }), cam = new SpringCamera(phys), framing = new Framing(cam, fight), kit = new Kit(fight), input = new Input($<HTMLCanvasElement>('gl')), ticks = new TickClock();
  hero.facing = start.facing; cam.yaw = start.facing + Math.PI; cam.pitch = -0.08; feel(fight, cam);
  const touch = touchControls(input, coarse), hands = handsOf(input), pilot = show ? new Pilot(show, byId.get(show.home)!, fight, { get yaw() { return cam.yaw; }, get pitch() { return cam.pitch; } }) : null;
  const his = HisSounds.open(hero, coarse ? 'phone' : 'desktop', q); fightCues(fight, his.audio); const whistle = new GuardSounds(); if (!wantsSilence(q, navigator.webdriver)) for (const e of ['pointerdown', 'keydown'] as const) addEventListener(e, () => whistle.wake());

  // ---- bodies
  const body = new HeroBody(fight), foes = new Map<Foe, FoeBody>(), crowd = new CrowdView(stage.scene, stage.camera, { bodies: coarse ? 8 : 12, things: new Things(), night: true }); stage.scene.add(body.body.group); await crowd.make();

  // ---- words and buttons
  const caption = document.createElement('div'), name = document.createElement('b'), words = document.createElement('p'); caption.className = 'caption'; caption.setAttribute('role', 'status'); caption.append(name, words); document.body.append(caption);
  const picture = pressPicture({ name: (b, glass) => press(b as Action, glass ? 'touch' : input.device === 'gamepad' ? 'gamepad' : 'desktop', settings.keys).caps.join(' '), down: (b) => input.set(b as Action, true), up: (b) => input.set(b as Action, false) }), heard: Heard[] = []; $('press').append(picture.el);
  const seen = new Set<Answer>(), FOUR: readonly [Answer, string][] = [['out', 'Sent out'], ['tea', 'Offered something'], ['hide', 'Hidden from'], ['fight', 'Fought']];
  const list = FOUR.map(([a, text]) => { const li = document.createElement('li'); li.textContent = text; $('four').append(li); return [a, li] as const; });
  const said: { at: number; text: string }[] = [], log: (Happened & { home: string; at: number })[] = []; let shooting = false, seconds = 0, fell = 0, black = 0, shows: { house: House; left: number } | null = null, own = 9;
  const put = (x: number, z: number, facing: number): void => { hero.teleport({ x, y: 0, z }, facing); cam.yaw = facing + Math.PI; cam.pitch = -0.08; cam.cut(); Object.assign(was, hero.pos); Object.assign(feet, hero.pos); };
  /** whoever stands up to fight keeps the body he sat in: asked now, while the crowd still has him */
  const roles = new WeakMap<Foe, NonNullable<ReturnType<CrowdView['roleOf']>>>(), rises = (f: { kind: string; at: Vec; facing: number; who: { id: string } }, level: number): void => { const role = crowd.roleOf(f.who.id), foe = send(fight, f.kind, level, f.at); if (role) roles.set(foe, role); foe.facing = f.facing; foe.wake(); };
  for (const h of houses) h.on((e) => {
    log.push({ ...e, home: h.id, at: seconds }); keeper.soon();
    // (the last home's goodbye does not lie over the next one's welcome)
    if (e.type === 'enters') for (const o of houses) if (o !== h) o.hush();
    if (e.type === 'says') said.push({ at: seconds, text: e.say.text });
    if (['answer', 'back', 'secret', 'took'].includes(e.type)) shows = { house: h, left: 2.6 };
    if (e.type === 'answer') { seen.add(e.answer); for (const [a, li] of list) li.classList.toggle('seen', seen.has(a)); }
    if (e.type === 'fight') for (const f of e.foes) rises(f, 3);
    if (e.type === 'drank') fight.fighter.hp = Math.min(fight.fighter.maxHp, fight.fighter.hp + fight.fighter.maxHp * e.heals);
    if (e.type === 'thrownOut') { dark(); const p = plotOf(h.id), b = before(p); setTimeout(() => put(b.x, WIDE / 2, b.facing), 140); }
  });
  let pinned: { x: number; y: number; z: number } | null = null; const hunted: (Told & { t: number })[] = [];
  chase.on((e) => {
    hunted.push({ ...e, t: seconds }); keeper.soon(); if (e.type === 'whistle') whistle.blow(e.why, e.at, cam.eye, cam.look.yaw); if (e.type === 'held') pinned = { ...hero.pos }; if (e.type === 'over') pinned = null;
    if (e.type === 'fight') for (const f of e.foes) rises(f, show?.level ?? 3);
  });
  const dark = (): void => { $('dark').classList.add('on'); black = 0.5; };
  const act = (text: string, run: () => void): void => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = () => { run(); $('acts').classList.remove('open'); $('more').setAttribute('aria-expanded', 'false'); b.blur(); keeper.soon(); }; $('acts').append(b); };
  /** another hour: he is out in the lane by then */
  const jump = (to: () => void): void => { dark(); setTimeout(() => { const r = roomAt(hero.pos); if (r) { const b = before(r); put(b.x, WIDE / 2, b.facing); } if (chase.phase === 'fight') chase.fought('fled', { ...hero.pos }); chase.settle(); if (fight.foes.length) fight.revive({ ...hero.pos }); for (const h of houses) h.lost(); to(); }, 140); };
  $('more').onclick = () => { const is = $('acts').classList.toggle('open'); $('more').setAttribute('aria-expanded', String(is)); };
  act('Evening: they are in', () => jump(() => hour(20.5))); act('Night: they sleep', () => jump(() => hour(3))); act('Midday: some are out', () => jump(() => hour(12.6)));
  act('Just before she is home', () => jump(() => { const p = plotOf('dentist'), b = before(p); hour(19.95); put(b.x, b.z, b.facing); }));
  act('A day later', () => jump(() => { time.t += 2880; })); act('Nobody knows me', () => jump(forget));

  // ---- the loop
  const feet = { ...hero.pos }, was = { ...hero.pos }, turned = { x: 0, y: 0 }, runner: Runner = { pos: hero.pos, vel: hero.vel, grounded: true, yaw: 0 }, him: Him = { pos: hero.pos, speed: 0, hands: pilot ? pilot.hands : hands, moves: false };
  const NONE = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
  const tick = (): void => {
    Object.assign(was, hero.pos); seconds += M.tick; input.update(seconds); input.rangedMode = false; fight.thumb = input.device === 'touch' && !pilot; if (!film || shooting) pilot?.think(); clock.tick(M.tick);
    const c = pilot ? pilot.hand : input, seat = houses.find((h) => h.seat), busy = houses.find((h) => h.asking); him.moves = Math.hypot(c.move.x, c.move.y) > 0.5 || (!!seat && c.isHeld('jump')); him.struck = !!fight.fighter.act; him.fights = fight.fighting || fight.fighter.down;
    // (a blow at a guard: from here on they are foes, and it is the fight's)
    if (fight.fighter.act && chase.phase !== 'fight' && chase.phase !== 'held') { const g = chase.guards.find((x) => flat(x.pos, hero.pos) < 1.9 && (x.pos.x - hero.pos.x) * Math.sin(hero.facing) + (x.pos.z - hero.pos.z) * Math.cos(hero.facing) > 0); if (g) chase.struck(g); }
    const a = busy?.asking ?? null, count = a?.count ?? 0;
    for (const h of houses) h.tick(M.tick, him); if (a && a.done) heard.push('done'); else if (a && a.count > count) heard.push('count');
    const now = houses.find((h) => h.seat); if (seat && !now) hero.teleport({ ...seat.rises }, hero.facing);
    if (now?.seat) { hero.teleport({ x: now.seat.at.x, y: 0, z: now.seat.at.z }, now.seat.facing); Object.assign(was, hero.pos); }
    fight.tick(now ? NONE : c, pilot ? pilot.eyes : cam); fight.fighter.drawn = 'melee'; him.speed = Math.hypot(hero.vel.x, hero.vel.z);
    if (pinned) hero.teleport(pinned, hero.facing); runner.pos = hero.pos; runner.vel = hero.vel; runner.yaw = cam.look.yaw; chase.tick(M.tick, runner);
    if (chase.phase === 'fight') { if (fight.fighter.down) { if ((fell += M.tick) > 1.8) { fell = 0; dark(); const at = { x: hero.pos.x, y: 0, z: roomAt(hero.pos) ? WIDE / 2 : hero.pos.z }, up = fight.foes.filter((f) => f.alive).slice(0, 2).map((f) => ({ pos: { ...f.pos, y: 0 }, facing: f.facing })); fight.revive(at); chase.fought('lost', at, up); } } else if (!fight.foes.some((f) => f.alive && !f.yielded)) chase.fought('won', { ...hero.pos }); }
    // (the fight is over when nobody stands, or when he does not)
    const den = houses.find((h) => h.fighting); if (den) { if (fight.fighter.down) { if ((fell += M.tick) > 1.8) { fell = 0; dark(); const b = before(plotOf(den.id)); fight.revive({ x: b.x, y: 0, z: WIDE / 2 }); den.lost(); put(b.x, WIDE / 2, b.facing); } } else if (!fight.foes.some((f) => f.alive && !f.yielded)) den.won(); }
    keeper.tick(M.tick);
  };
  /** Whoever answers him is in the picture for a moment, unless he looks about himself: the lens turns, and he does not */
  const look = (dt: number): void => {
    if (!shows || (shows.left -= dt) < 0 || own < 1 || fight.fighting || !shows.house.inside) return; const all = shows.house.folk.filter((f) => f.here && !f.away); if (!all.length) return;
    const f = all.reduce((a, b) => (Math.hypot(a.pos.x - feet.x, a.pos.z - feet.z) < Math.hypot(b.pos.x - feet.x, b.pos.z - feet.z) ? a : b)), to = Math.atan2(feet.x - f.pos.x, feet.z - f.pos.z), d = Math.atan2(Math.sin(to - cam.yaw), Math.cos(to - cam.yaw)), off = Math.abs(d) - 0.3;
    if (off > 0) cam.ease(Math.sign(d) * Math.min(off, off * 3 * dt + 0.15 * dt));
    const low = f.hidden || f.asleep || f.seat !== undefined ? -0.34 : -0.12; if (cam.pitch > low) cam.pitch += (low - cam.pitch) * Math.min(1, dt * 2.2);
  };
  let shownHour = -1; const spot = new THREE.Vector3(), project = (x: number, y: number, z: number): { x: number; y: number; ahead: boolean } => { spot.set(x, y, z).applyMatrix4(stage.camera.matrixWorldInverse); const ahead = spot.z < -0.1; spot.applyMatrix4(stage.camera.projectionMatrix); return { x: spot.x / 2 + 0.5, y: 0.5 - spot.y / 2, ahead }; };
  stage.each.push((dt) => {
    input.consumeLook(turned); cam.turn(turned.x, turned.y); own = turned.x || turned.y ? 0 : own + dt; look(dt); for (let n = ticks.advance(fight.pace(dt)); n > 0; n--) tick();
    for (const a of ['x', 'y', 'z'] as const) feet[a] = Math.abs(hero.pos[a] - was[a]) > 2 ? hero.pos[a] : was[a] + (hero.pos[a] - was[a]) * ticks.between;
    const c = stage.camera, sits = houses.find((h) => h.seat)?.seat ?? null, world = fight.slowed(dt); framing.update(dt, feet, c.aspect); cam.update(dt, feet, c.aspect, fight.fighting ? undefined : { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) }, (pilot ? pilot.hand : input).move);
    c.position.set(cam.eye.x, cam.eye.y, cam.eye.z); c.rotation.set(cam.look.pitch, cam.look.yaw, cam.roll, 'YXZ'); c.fov = cam.fov; c.near = film && show?.lens ? NEAR : cam.near; if (film && show?.lens) { const p = plotOf(show.home).frame, { eye, at } = show.lens, a = out(p, at[0], at[2], at[1]), e = out(p, eye[0], eye[2], eye[1]); c.position.set(e.x, e.y, e.z); c.lookAt(a.x, a.y, a.z); c.fov = 74; } c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    if (sits) { const { st } = body; st.pos.x = sits.at.x; st.pos.y = 0; st.pos.z = sits.at.z; st.facing = sits.facing; st.vel = { x: 0, y: 0, z: 0 }; st.grounded = true; st.mode = 'sit'; st.seat = sits.high; st.action = st.clip = st.blow = null; st.travelling = false; body.body.update(dt, st); } else body.draw(fight.frozen ? 0 : world, feet);
    body.body.group.visible = cam.heroShown;
    for (const f of fight.foes) { let p = foes.get(f); if (!p) { foes.set(f, (p = new FoeBody(f, undefined, roles.get(f)))); stage.scene.add(p.body.group); } p.draw(fight.holds(f) ? 0 : world, feet, fight.fighter.act?.move.id ?? ''); } for (const [f, p] of foes) if (!fight.foes.includes(f)) { stage.scene.remove(p.body.group); foes.delete(f); }
    // (whoever is in the lane goes by the clock; whoever is in a room is the house's)
    const out_ = walkers.tick(feet).filter((w) => !houses.some((h) => h.folk.some((f) => f.owner.id === w.who.id && (f.here || f.away)))), people = [...out_, ...houses.flatMap((h) => h.all), ...chase.guards]; for (const p of people) p.far = Math.hypot(p.pos.x - cam.eye.x, p.pos.z - cam.eye.z);
    crowd.draw(dt, seconds, c.position, people, (_x: number, _z: number, y: number) => y);
    marks.draw(project, feet); whistle.update(dt, chase, cam.eye, cam.look.yaw); his.update(dt, cam); const line = chase.line && ['held', 'fight'].includes(chase.phase) ? { who: chase.line.who, text: chase.line.text, voice: true } : houses.find((h) => h.line)?.line ?? (chase.line ? { who: chase.line.who, text: chase.line.text, voice: true } : null), near = houses.find((h) => h.inside) ?? houses.find((h) => Math.hypot(h.door.x - feet.x, h.door.z - feet.z) < 1.6) ?? null; caption.classList.toggle('on', !!line); if (line && words.textContent !== line.text) { words.textContent = line.text; name.textContent = line.who; caption.classList.toggle('deed', !line.voice); }
    const busy = houses.find((h) => h.asking); picture.draw(busy?.asking ?? null, heard.splice(0), input.device !== 'desktop'); set('about', busy?.about ?? ''); touch(hero.hook !== null, fight.fighting ? kit.now() : undefined);
    const h = clock.hour(), text = `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`; set('hour', text); set('purse', `${purse.coins} coins`); set('knows', near ? knows(near) : ''); if (Math.abs(h - shownHour) > 0.05) { shownHour = h; stage.hours.set(h); }
    const share = fight.fighter.hp / fight.fighter.maxHp; document.body.classList.toggle('hurt', share < 0.99); ($('hp').firstElementChild as HTMLElement).style.width = `${share * 100}%`;
    if (black > 0 && (black -= dt) <= 0) $('dark').classList.remove('on');
  });
  const set = (id: string, text: string): void => { const el = $(id); if (el.textContent !== text) el.textContent = text; };
  /** what one can know of a home from outside, and what they hold against him */
  const knows = (h: House): string => {
    const m = h.memory, debt = owed(m), lost = m.taken.filter((t) => !t.seen).length, guard = h.coming !== null ? ` A guard is here in ${Math.ceil(h.coming)} s.` : '';
    return `${h.home.name}.${debt ? ` They want ${m.taken.filter((t) => t.seen).map((t) => HOMES[h.id].owned.find((x) => x.id === t.id)?.name).join(' and ')} back, or ${debt * G.times} coins.` : lost ? ' Something of theirs is in your bag.' : wary(m, clock.now) ? ' They have not forgotten.' : m.cups ? ' You have sat here before.' : ''}${guard}${chase.known ? ' The guards know your face.' : ''}`;
  };

  /** films `n` frames of a sixtieth of a second each, however slow the machine: every second one goes to that address */
  const shoot = async (n: number, to: string): Promise<number> => {
    const { renderer } = stage, draw = renderer.getAnimationLoop() as unknown as () => void, real = performance.now.bind(performance); let t = real(), sent = 0; await renderer.setAnimationLoop(null); performance.now = () => t; shooting = true;
    try { for (let i = 0; i < n && !(pilot?.done && i > 120); i++) { t += 1000 / 60; draw(); if (i % 2) continue; const line = houses.find((h) => h.line)?.line ?? null, a = houses.find((h) => h.asking)?.asking ?? null, b = await new Promise<Blob | null>((done) => renderer.domElement.toBlob(done, 'image/jpeg', 0.93)); await fetch(`${to}?n=${sent++}&who=${encodeURIComponent(line?.voice ? line.who : '')}&text=${encodeURIComponent(line?.text ?? '')}&ask=${encodeURIComponent(a?.ask.say ?? '')}&about=${encodeURIComponent(houses.find((h) => h.asking)?.about ?? '')}&share=${(a?.share ?? 0).toFixed(2)}`, { method: 'POST', body: b, mode: 'no-cors' }); } } finally { performance.now = real; await renderer.setAnimationLoop(draw); }
    return sent;
  };
  await stage.settle(20); document.body.classList.add('ready');
  Object.assign(window, { __home: { stage, houses, byId, fight, cam, hero, clock, time, neighbours, purse, chase, street, hunted, against, log, said, pilot, crowd, built, put, hour, shoot, keeper, info: () => ({ ...stage.info(), built: built.triangles, seen: { ...crowd.seen } }) } });
}
open().catch((e: Error) => { $('wait').textContent = `This page could not start: ${e.message}`; console.error(e); });
