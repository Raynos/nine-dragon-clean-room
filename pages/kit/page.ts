// The story kit's test rooms: one grey room for each thing the missions need, to try by hand.
//   ?room=carry    which (src/kit/rooms/)      ?bot=well   a bot plays it; bot=<other> is one that must fail
//   ?still=1       nothing runs by itself: kit.go(seconds) steps it, for films      ?beside=x,y,z  look at him from there
//   ?live=1        what a frame costs          ?tier=phone  as a phone has it
import { AudioEngine, listenToPage, wantsSilence } from '../../src/audio/engine';
import { Carrier } from '../../src/kit/carry';
import { LadenBody } from '../../src/kit/people';
import { allRooms, type Bot, type Game } from '../../src/kit/room';
import { saysClear } from '../../src/kit/says';
import { Sounds } from '../../src/kit/sounds';
import { M } from '../../src/metrics';
import { Page } from '../../src/page/engine';
import { PARTS } from '../../src/page/parts';
import { promptOn } from '../../src/ui/prompt';
import { settings } from '../../src/ui/settings';
import { keysIn, WALKS } from '../../src/kit/keys';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T, q = new URLSearchParams(location.search);

async function boot(): Promise<void> {
  const list = await allRooms(), room = list.find((r) => r.id === q.get('room')) ?? list[0], built = room.built();
  const pick = $<HTMLSelectElement>('room');
  for (const r of list) pick.add(new Option(`${r.row}  ${r.name}`, r.id, false, r === room));
  const go = (set: Record<string, string | null>) => { const to = new URL(location.href); for (const [k, v] of Object.entries(set)) if (v === null) to.searchParams.delete(k); else to.searchParams.set(k, v); location.href = to.href; };
  pick.onchange = () => go({ room: pick.value, bot: null });
  $('again').onclick = () => location.reload();
  const botButton = $('bot'); botButton.textContent = q.get('bot') ? 'Play it yourself' : 'Watch the bot'; botButton.onclick = () => go({ bot: q.get('bot') ? null : 'well' });
  $('keys').textContent = keysIn(`${WALKS}, {grapple} hook. ${room.keys}`, settings.keys);

  let bot: Bot | null = null, game!: Game;
  const page = await Page.open($<HTMLCanvasElement>('gl'), built, { query: q, mover: (place, at, facing) => new Carrier(place, at, facing, built.catches) });
  const hero = page.hero as Carrier, own = hero.tick.bind(hero);
  hero.tick = (c, look) => { if (bot) { bot.pad.now += M.tick; if (game.ended) { bot.pad.move.x = bot.pad.move.y = 0; for (const a of ['jump', 'dodge', 'interact', 'parry', 'attack'] as const) bot.pad.release(a); } else bot.think(look); } own(bot?.pad ?? c, look); };
  // (the page makes Ren Tao's own body; here the body also has people on it)
  page.drawing.scene.remove(page.body.group);
  const body = new LadenBody(page.tier.name === 'phone', room.legs); page.drawing.scene.add(body.group, body.waiting); Object.assign(page, { body });
  game = room.begin(page.place, hero);
  const view = room.view(game, hero, page), audio = new AudioEngine(page.tier.name === 'phone' ? 'phone' : 'desktop'), sounds = new Sounds(audio, hero);
  if (!wantsSilence(q, navigator.webdriver)) listenToPage(audio, document, window); else audio.setMuted(true);
  if (q.get('bot')) bot = room.bot(game, hero, q.get('bot')!);
  let shown = 0, sayT = 0, headed = game.heading;
  const prompt = promptOn(page.input); saysClear();
  page.ticks.push(() => { if (!game.ended) game.tick(bot?.pad ?? page.input, page.cam); });
  page.frames.push((dt, feet) => {
    const to = { tilt: 0, boom: 1, rise: 0, side: 0, ...game.shot }, k = 1 - Math.exp(-3 * dt);
    for (const a of ['tilt', 'boom', 'rise', 'side'] as const) page.cam.shot[a] += (to[a] - page.cam.shot[a]) * k;
    if (game.heading !== undefined && headed !== undefined) page.cam.ease(Math.atan2(Math.sin(game.heading - headed), Math.cos(game.heading - headed)));
    headed = game.heading;
    // under a beam the lens goes round him to have room (actors/camera.ts), and would stay there: left alone, it settles behind him again
    if (headed !== undefined && page.cam.handsOff > 0.8) { const d = headed + Math.PI - page.cam.yaw; page.cam.ease(Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-1.6 * dt))); }
    view.draw(dt, feet); sounds.update(dt, page.cam.eye, page.cam.look);
    $('black').style.opacity = String(page.back.black);
    $('goal').textContent = game.ended === 'done' ? 'Done.' : game.ended === 'failed' ? 'Failed. Again starts it over.' : game.goal + (game.count ? `   ${game.count}` : '');
    if (game.said.length > shown) { shown = game.said.length; $('says').textContent = game.said[shown - 1]; sayT = 2.4; }
    sayT -= dt; $('says').style.opacity = sayT > 0 ? '1' : '0';
    prompt(game.ended ? null : game.offer); page.thumbs = game.thumbs;
    $('hp').style.width = `${(hero.vital.hp / hero.vital.max) * 100}%`; $('breath').style.width = `${hero.stamina}%`;
  });
  const w = window as unknown as { kit: unknown }, beside = q.get('beside')?.split(',').map(Number);
  if (beside) page.frames.push((_dt, feet) => { const c = page.cam; c.eye.x = feet.x + beside[0]; c.eye.y = feet.y + beside[1]; c.eye.z = feet.z + beside[2]; const dx = -beside[0], dy = 1 - beside[1], dz = -beside[2]; c.look.yaw = Math.atan2(-dx, -dz); c.look.pitch = Math.atan2(dy, Math.hypot(dx, dz)); page.body.group.visible = true; });
  let now = 1000;
  w.kit = {
    page, hero, game, room, ready: true,
    /** runs it on by this many seconds, a sixtieth at a time, and draws the last */
    async go(secs: number) { for (let i = 0, n = Math.max(1, Math.round(secs * 60)); i < n; i++) {
        if (i === n - 1) await new Promise(requestAnimationFrame);
        page.frame(now += 1000 / 60);
        // (the ground is still coming in: that was no time at all)
        if (page.held) { i--; await new Promise((r) => setTimeout(r, 5)); } else if (i % 60 === 59) await new Promise((r) => setTimeout(r));
      } return JSON.stringify({ st: hero.st, x: +hero.pos.x.toFixed(2), y: +hero.pos.y.toFixed(2), z: +hero.pos.z.toFixed(2), breath: +hero.stamina.toFixed(0), hp: +hero.vital.hp.toFixed(0), how: hero.how, goal: game.goal, ended: game.ended, said: game.said.slice(-2) }); },
  };
  if (q.get('still') !== '1') page.run();
  const live = $('live'); live.hidden = q.get('live') !== '1';
  if (!live.hidden) setInterval(() => {
    const r = page.parts.read(), row = (n: string, v: readonly number[]) => `${n.padEnd(8)}${v.map((x) => x.toFixed(2).padStart(7)).join('')}`;
    live.textContent = [`${page.backend}, ${page.tier.name}, ${r.fps} frames a second`, `${r.draws} draws, ${Math.round(r.triangles / 1000)}k triangles`, `${'ms'.padEnd(8)}${['middle', '1 in 20', 'worst'].map((s) => s.padStart(7)).join('')}`, row('frame', r.own), ...PARTS.map((p) => row(p, r.parts[p]))].join('\n');
  }, 500);
  $('wait').hidden = true;
}
boot().catch((e: unknown) => { $('wait').textContent = `It could not start: ${e instanceof Error ? e.stack : String(e)}`; throw e; });
