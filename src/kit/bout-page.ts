// The kit's rooms with a fight in them, to try by hand (pages/bout): the yard's stage, light and bodies.
//   ?room=hurts    which (src/kit/bouts/)      ?bot=well   a bot plays it; bot=<other> is one that must fail
//   ?still=1       nothing runs by itself: bout.go(seconds) steps it, for films      ?beside=x,y,z  look at him from there
//   ?tier=phone    as a phone has it           ?seed=2     the same fight again, or another one
//   ?menu=1        asks for the level first, and pauses: P, Escape, Start or the button
import { boutMenu } from './bout-menu';
import { Mesh, MeshStandardNodeMaterial, PlaneGeometry } from 'three/webgpu';
import { SpringCamera } from '../actors/camera';
import { AudioEngine, listenToPage, wantsSilence } from '../audio/engine';
import { fightCues } from '../audio/fight-cues';
import { feel } from '../combat/feel';
import { Framing } from '../combat/framing';
import { Kit } from '../combat/kit';
import { Input } from '../core/input';
import type { Foe } from '../foes/foe';
import { Crowd as Plain } from '../foes/plain/crowd';
import { HAS } from '../foes/plain/figure';
import { angDiff } from '../core/rng';
import { M } from '../metrics';
import { Moves } from '../moves/moves';
import { dress, MovesBody, register } from '../moves/page/body';
import { TickClock } from '../render/frames';
import { promptOn } from '../ui/prompt';
import { settings } from '../ui/settings';
import { keysIn, WALKS } from './keys';
import { touchControls } from '../ui/touch';
import { FoeBody, HeroBody } from '../yard/bodies';
import { Contact } from '../yard/contact';
import { SteelBlur } from '../yard/effects';
import { Stage } from '../yard/stage';
import { allBouts, open } from './bout';
import { Less } from './less';
import { LessBody } from './less-body';
import { Sounds } from './sounds';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T, q = new URLSearchParams(location.search);

async function boot(): Promise<void> {
  register();
  const list = await allBouts(), bout = list.find((b) => b.id === q.get('room')) ?? list[0], pick = $<HTMLSelectElement>('room'), phone = q.get('tier') === 'phone' || (q.get('tier') !== 'desktop' && matchMedia('(pointer: coarse)').matches);
  for (const b of list) pick.add(new Option(`${b.row}  ${b.name}`, b.id, false, b === bout));
  const go = (set: Record<string, string | null>) => { const to = new URL(location.href); for (const [k, v] of Object.entries(set)) if (v === null) to.searchParams.delete(k); else to.searchParams.set(k, v); location.href = to.href; };
  pick.onchange = () => go({ room: pick.value, bot: null }); $('again').onclick = () => location.reload();
  $('bot').textContent = q.get('bot') ? 'Play it yourself' : 'Watch the bot'; $('bot').onclick = () => go({ bot: q.get('bot') ? null : 'well' });
  $('keys').textContent = keysIn(`${WALKS}, click cuts. ${bout.keys}`, settings.keys);

  const stage = await Stage.make($<HTMLCanvasElement>('gl'), { gl: q.get('gl') === '1', shadow: phone ? 1024 : 2048 }), s = await open(bout, q.get('seed') ?? 1), { fight, hero, yard } = s;
  stage.build(yard.solids);
  // where he has to get to
  for (const b of yard.solids) if (b.tone === 'pass') { const m = new Mesh(new PlaneGeometry(b.hx * 2, b.hz * 2).rotateX(-Math.PI / 2), new MeshStandardNodeMaterial({ color: 0x3f9a5c, roughness: 0.8 })); m.position.set(b.x, b.y + b.hy + 0.004, b.z); m.receiveShadow = true; stage.scene.add(m); }
  const cam = new SpringCamera(s.place.phys), framing = new Framing(cam, fight), input = new Input(stage.canvas), kit = new Kit(fight), clock = new TickClock();
  cam.yaw = yard.facing + Math.PI; feel(fight, cam);
  const game = bout.begin(s); if (game.lookFrom !== undefined) cam.yaw = game.lookFrom; Object.assign(cam.shot, game.shot);
  const bot = q.get('bot') ? bout.bot(game, s, q.get('bot')!) : null, body = new HeroBody(fight, phone ? 'heroPhone' : 'hero'), people = new Map<Foe, FoeBody>(), blur = new SteelBlur(), contact = new Contact(fight);
  // the lessons' own poses, where the room has them; and the kinds with a mind of their own as the plain figures they have
  const moves = (game as { moves?: unknown }).moves, plain = new Plain(fight), GONE = { x: 0, y: -90, z: 0 };
  if (moves instanceof Moves) new MovesBody(body, moves);
  const less = (game as { less?: unknown }).less; if (less instanceof Less) new LessBody(body, less, stage.scene);
  stage.scene.add(body.body.group, blur.mesh, contact.group, plain.group);
  const audio = new AudioEngine(phone ? 'phone' : 'desktop'), sounds = new Sounds(audio, hero), view = bout.view?.(game, s, stage.scene); view?.wears?.(null, body.body);
  fightCues(fight, audio);
  if (!wantsSilence(q, navigator.webdriver)) listenToPage(audio, document, window); else audio.setMuted(true);
  const touch = touchControls(input, phone || q.get('touch') === '1'), prompt = promptOn(input);
  const menu = q.has('menu') ? await boutMenu(fight, input) : null;

  const was = { ...hero.pos }, feet = { ...hero.pos }, turned = { x: 0, y: 0 }, beside = q.get('beside')?.split(',').map(Number);
  let time = 0, shown = 0, sayT = 0, over = 0, headed = game.heading;
  const tick = (): void => {
    Object.assign(was, hero.pos); time += M.tick; input.update(time); input.rangedMode = false; fight.thumb = input.device !== 'desktop';
    if (game.ended) over += M.tick;
    if (over > 0.4) return; // (it stays as it ended)
    if (bot) { bot.think(); fight.tick(bot.hand, bot.look); } else fight.tick(input, cam);
    if (!game.ended) game.tick(bot ? bot.hand : input, bot?.look ?? cam);
  };
  const show = (dt: number, k: number): void => {
    const world = fight.slowed(dt), gone = fight.frozen ? 0 : world, aspect = stage.camera.aspect, to = { tilt: 0, boom: 1, rise: 0, side: 0, ...game.shot };
    for (const a of ['x', 'y', 'z'] as const) feet[a] = Math.abs(hero.pos[a] - was[a]) > 2 ? hero.pos[a] : was[a] + (hero.pos[a] - was[a]) * k;
    if (fight.fighting && !game.shot) framing.update(dt, feet, aspect); else for (const a of ['tilt', 'boom', 'rise', 'side'] as const) cam.shot[a] += (to[a] - cam.shot[a]) * (1 - Math.exp(-3 * dt));
    if (game.heading !== undefined && headed !== undefined) cam.ease(Math.atan2(Math.sin(game.heading - headed), Math.cos(game.heading - headed)));
    headed = game.heading;
    if (game.lookFrom !== undefined && !game.ended && (bot || cam.handsOff > 0.8)) cam.ease(angDiff(cam.yaw, game.lookFrom) * (1 - Math.exp(-2.2 * dt)));
    if (game.shot) fight.halfView = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * aspect) + 0.05; // (what Framing says elsewhere)
    cam.update(dt, feet, aspect, fight.fighting ? undefined : { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) }, input.move);
    body.draw(gone, feet);
    for (const f of fight.foes) { if (HAS(f.kind.id)) continue; let p = people.get(f); if (!p) { people.set(f, (p = dress(f, new FoeBody(f, phone ? 'npcPhone' : 'npc')))); stage.scene.add(p.body.group); view?.wears?.(f, p.body); } p.draw(fight.holds(f) ? 0 : world, feet, fight.fighter.act?.move.id ?? ''); }
    for (const [f, p] of people) if (!fight.foes.includes(f)) { stage.scene.remove(p.body.group); people.delete(f); }
    const c = stage.camera;
    plain.draw(world, GONE, c.position, !(game as { ears?: { dark: boolean } }).ears?.dark); // (their bars would give them away)
    if (beside) { c.position.set(feet.x + beside[0], feet.y + beside[1], feet.z + beside[2]); c.fov = 38; c.lookAt(feet.x, feet.y + 1, feet.z); } else { c.position.set(cam.eye.x, cam.eye.y, cam.eye.z); c.rotation.set(cam.look.pitch, cam.look.yaw, cam.roll, 'YXZ'); c.fov = cam.fov; c.near = cam.near; }
    c.updateProjectionMatrix(); c.updateMatrixWorld();
    const edge = body.edge(); blur.draw(gone, edge?.[0] ?? null, edge?.[1] ?? null); contact.update(world); view?.draw(world, feet, c); sounds.update(dt, cam.eye, cam.look);
    $('goal').textContent = game.ended === 'done' ? 'Done.' : game.ended === 'failed' ? 'Failed. Again starts it over.' : game.goal + (game.count ? `   ${game.count}` : '');
    if (game.said.length > shown) { shown = game.said.length; $('says').textContent = game.said[shown - 1]; sayT = 2.4; }
    sayT -= dt; $('says').style.opacity = sayT > 0 ? '1' : '0';
    prompt(game.ended ? null : game.offer);
    $('hp').style.width = `${(fight.fighter.hp / fight.fighter.maxHp) * 100}%`; $('breath').style.width = `${hero.stamina}%`;
    stage.follow(feet); stage.draw();
  };
  const resize = (): void => stage.size(innerWidth, innerHeight, Math.min(devicePixelRatio, phone ? 1.5 : 2)); addEventListener('resize', resize); resize();
  Object.assign(window, { bout: { ready: true, fight, hero, cam, game, bot, input, body, people, stage,
    /** runs it on by this many seconds and draws the last picture */
    async go(secs: number) { for (let i = 0, n = Math.max(1, Math.round(secs * 60)); i < n; i++) { tick(); if (i === n - 1) await new Promise(requestAnimationFrame); show(M.tick, 1); } return JSON.stringify({ st: hero.st, x: +hero.pos.x.toFixed(2), z: +hero.pos.z.toFixed(2), hp: fight.fighter.hp, ended: game.ended }); } } });
  $('wait').hidden = true;
  if (q.get('still') === '1') { show(M.tick, 1); return; }
  let last = 0;
  stage.renderer.setAnimationLoop((now: number) => {
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0; last = now;
    if (menu?.holds()) { input.consumeLook(turned); show(0, clock.between); return; }
    input.consumeLook(turned); cam.turn(turned.x, turned.y);
    for (let n = clock.advance(fight.pace(dt)); n > 0; n--) tick();
    show(dt, clock.between); touch(hero.hook !== null, kit.now());
  });
}
boot().catch((e: unknown) => { $('wait').textContent = `It could not start: ${e instanceof Error ? e.stack : String(e)}`; throw e; });
