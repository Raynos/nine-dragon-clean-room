// The test page of the shows (row K18): every scene of the story that has a line on a screen, played on thirty of them, and the
// street that answers him at goodnight. ?show=m5/nine picks one, ?t=9.5 stands still at a second of it, ?spot= picks a camera.
import * as THREE from 'three/webgpu';
import { Card, Channel, snow } from '../../src/screens/channel';
import { bedtime, replies, Street } from '../../src/screens/answer';
import { burn } from '../../src/screens/lamps';
import { FILMS, MADE } from '../../src/screens/on';
import { Screens, glassPictures } from '../../src/screens/screens';
import { Show } from '../../src/screens/show';
import { filmAt, lineAt, pictureAt, showsOf, type Picture } from '../../src/screens/shows';
import { Speakers, heardFrom } from '../../src/screens/speakers';
import { LINES } from '../../src/talk/book';
import { SCREENS, corner } from '../screens/corner';
import { button, openStage, type Spot } from '../screens/stage';
import deskUrl from '../../src/screens/art/desk.webp?url';
import liftUrl from '../../src/screens/art/lift.webp?url';
import closeUrl from '../../src/screens/art/close.webp?url';
import cardUrl from '../../src/screens/art/card.webp?url';

const $ = <T extends HTMLElement>(id: string): T => document.querySelector<T>(id)!, say = $('#say'), canvas = $<HTMLCanvasElement>('#gl'), caption = $('#caption'), buttons = $('#buttons'), ask = new URLSearchParams(location.search);
if (ask.has('still')) document.body.classList.add('still');

async function open(): Promise<void> {
  const ground = corner(), [stage, glass] = await Promise.all([openStage(canvas, ground), glassPictures()]), { renderer, scene, camera, air } = stage, { light } = air;
  // a film's own time counts, where a line has one
  const timing = new Map(Object.values(FILMS).flatMap((f) => f.says.map((s) => [s.line, { film: f.id, at: s.at, lasts: s.lasts }] as const))), shows = showsOf(LINES, (id) => timing.get(id)), it = shows.find((s) => s.id === (ask.get('show') ?? 'm5/nine')) ?? shows[0];
  const load = async (url: string): Promise<Card> => { const t = await new THREE.TextureLoader().loadAsync(url); t.colorSpace = THREE.SRGBColorSpace; return new Card(t); }, [desk, lift, close, card] = await Promise.all([deskUrl, liftUrl, closeUrl, cardUrl].map(load)), cards: Record<NonNullable<Picture>, Card> = { desk, lift, close, card }, nobody = snow();
  const channel = new Channel(), screens = new Screens(channel.picture, SCREENS, { ...glass, air: (p: unknown) => light.grids.air(p as never).light }), beds = stage.panes ? bedtime(stage.panes) : { night: { value: 0 } }; scene.add(screens.mesh);
  const homes = ground.shape.panes.filter((p) => p.lit > 0).map((p) => p.at), at = SCREENS.map((s) => s.at), player = new Show(); player.again = false;
  let t = Number(ask.get('t') ?? 0), stop = ask.has('t'), on: unknown = null, words = '', answered = false, ctx: AudioContext | null = null, speakers: Speakers | null = null, street: Street | null = null, frames = 0;
  // whoever films sets the film's own time himself, frame by frame
  let held = stop, seen = false; // the street is looked at lit, before any of it goes dark
  const reach = it.answer?.reach ?? 0, all = (): ReturnType<typeof replies> => (it.answer ? replies(homes, at, camera.position.toArray(), it.answer) : []);
  const put = (what: Card | Show): void => { if (what !== on) { on = what; channel.put(what); } };
  stage.each.push((dt) => {
    if (!stop) t += dt; if (t > it.secs + 14) { t = 0; answered = false; }
    // a film for the line, if there is one, and else its picture
    const now = lineAt(it, t), on2 = filmAt(it, t), film = on2 && on2.at < FILMS[on2.id].secs - 0.05 ? FILMS[on2.id] : null;
    if (film && on2) { if (!held && (player.film !== film || Math.abs(player.time - on2.at) > 0.4)) player.play([film], 0, on2.at); put(player); } else { const p = pictureAt(it, t); put(p ? cards[p] : nobody); }
    const text = now ? (now.han ? `<span lang="zh-Hant">${now.han}</span><br>${now.text}` : now.text) : ''; if (text !== words) caption.innerHTML = words = text;
    if (it.goodnight !== null && t >= it.goodnight && !answered) { answered = true; const m = camera.matrixWorld.elements; street?.say(all(), camera.position.toArray(), [m[0], m[1], m[2]]); }
    // and then to bed: the first windows two seconds after they have said it, the last ones ten later
    beds.night.value = it.answer && seen ? Math.max(0, Math.min(0.86, (t - it.answer.line.at - 2) / 12)) : 0;
    stage.out(beds.night.value > 0);
    screens.cutting = on === player; channel.tick(renderer); screens.tick(dt); burn(screens, ground.beams, channel.light, ground.first, (l, r, g, b) => light.near.tint(l, r, g, b)); if (speakers && frames++ % 6 === 0) speakers.follow(camera);
  });
  button(buttons, 'Sound on', () => { if (ctx) return; ctx = new AudioContext(); speakers = new Speakers(ctx, SCREENS, (i) => screens.level(i)); player.hear(ctx, speakers.in); street = new Street(ctx); void street.load(); t = 0; answered = false; return 'Sound is on'; });
  button(buttons, 'From the start', () => { t = 0; answered = false; stop = held = false; });
  Object.assign(window, { THREE, __stage: stage, __screens: { stage, channel, screens, shows, show: it, replies: all, at: (to: number) => { t = to; answered = false; }, stop: (is: boolean) => { stop = held = is; }, player, filmAt: (to: number) => filmAt(it, to), FILMS, heardAt: () => heardFrom(SCREENS, camera.position, (i) => screens.level(i)), info: () => ({ show: it.id, t, says: it.says.length, answers: all().length, reach, draws: renderer.info.render.drawCalls, night: beds.night.value }) }, __camera: { spots: Object.keys(ground.spots), hold: async (s: Spot) => { stage.aim(s); await stage.ready(); }, go: async (name: string) => { stage.aim(ground.spots[name]); await stage.ready(); } } });
  say.innerHTML = (Object.keys(FILMS).length ? `${MADE} ` : '') + shows.map((s) => `<a href="?show=${s.id}&spot=${ask.get('spot') ?? 'corner'}">${s.id}${s.answer ? ' (answered)' : ''}</a>`).join(''); await stage.ready(); seen = true; await stage.settle(20); document.body.dataset.ready = 'yes';
}
open().catch((e: Error) => { say.textContent = `This page could not start: ${e.message}`; console.error(e); });
