// The test page for the city's screens (row R7): one picture on thirty screens, in step, each lighting its street.
// ?spot=wall picks a camera, ?without=screens,mirror,haze leaves things out, ?still hides the words, ?picture=desk stands still.
import * as THREE from 'three/webgpu';
import { Card, Channel, Live } from '../../src/screens/channel';
import { burn } from '../../src/screens/lamps';
import { FILMS, MADE } from '../../src/screens/on';
import { Screens, glassPictures } from '../../src/screens/screens';
import { Show } from '../../src/screens/show';
import { Speakers, heardFrom } from '../../src/screens/speakers';
import { CAST } from '../../src/hero/cast';
import { create } from '../../src/hero/hero';
import { idleState } from '../../src/hero/state';
import { CIRCUIT, SCREENS, corner } from './corner';
import { button, openStage, type Spot } from './stage';
import deskUrl from '../../src/screens/art/desk.webp?url';
import liftUrl from '../../src/screens/art/lift.webp?url';
import closeUrl from '../../src/screens/art/close.webp?url';

const $ = <T extends HTMLElement>(id: string): T => document.querySelector<T>(id)!, say = $('#say'), canvas = $<HTMLCanvasElement>('#gl'), caption = $('#caption'), buttons = $('#buttons');
if (new URLSearchParams(location.search).has('still')) document.body.classList.add('still');

async function open(): Promise<void> {
  const ground = corner(), { shape, spots } = ground, [stage, glass] = await Promise.all([openStage(canvas, ground), glassPictures()]), { renderer, scene, camera, air, dark, has, ask, aim } = stage, { light, power } = air;

  // the screens: one picture, one mesh, one voice
  const channel = new Channel(), screens = new Screens(channel.picture, SCREENS, { ...glass, air: (p: unknown) => light.grids.air(p as never).light }), show = new Show(), films = Object.values(FILMS); if (has('screens')) scene.add(screens.mesh);
  const still = async (url: string): Promise<Card> => { const t = await new THREE.TextureLoader().loadAsync(url); t.colorSpace = THREE.SRGBColorSpace; return new Card(t); }, pictures = { desk: deskUrl, lift: liftUrl, close: closeUrl };
  const wanted = ask.get('picture') as keyof typeof pictures | null;
  if (wanted || !films.length) channel.put(await still(pictures[wanted ?? 'desk'])); else { channel.put(show); show.play(films); }
  const watch = (): Live => (live = new Live(scene, eye2, 1 / 12, [screens.mesh])); let live: Live | null = null; // the live camera hangs over the counter and looks at whoever orders: Siu Ling, in her yellow jacket
  const eye2 = new THREE.PerspectiveCamera(17, 16 / 9, 0.1, 300); eye2.position.set(-4.5, 1.75, -4.2); eye2.lookAt(-2.4, 1.24, -5.4); const role = CAST.girl, siuLing = create(role.params, role.seed, 'npc', { outfit: role.outfit }), stands = idleState(); Object.assign(stands.pos, { x: -2.4, z: -5.4 }); stands.facing = Math.atan2(-2.1, 1.2); stands.lookAt = eye2.position; if (has('people')) { scene.add(siuLing.group); stage.each.push((dt) => siuLing.update(dt, stands)); }

  let speakers: Speakers | null = null, frames = 0;
  if (has('screens')) stage.each.push((dt) => { screens.cutting = !live && !wanted && !!show.film; channel.tick(renderer); screens.tick(dt); burn(screens, ground.beams, channel.light, ground.first, (l, r, g, b) => light.near.tint(l, r, g, b)); if (speakers && frames++ % 6 === 0) speakers.follow(camera); });

  const turn = (id: string, circuit: number, on: boolean): void => { screens.turn(id, on); power.now[circuit] = on ? 1 : 0; light.again(); stage.out(!on); };
  button(buttons, 'Sound on', () => { if (speakers) return; const ctx = new AudioContext(); speakers = new Speakers(ctx, SCREENS, (i) => screens.level(i)); show.hear(ctx, speakers.in); return 'Sound is on'; });
  button(buttons, 'Wall off', () => { const on = !screens.isOn('wall'); turn('wall', CIRCUIT.wall, on); return on ? 'Wall off' : 'Wall on'; });
  button(buttons, 'Cracked set off', () => { const on = !screens.isOn('cracked'); turn('cracked', CIRCUIT.cracked, on); return on ? 'Cracked set off' : 'Cracked set on'; });
  button(buttons, 'Street power off', () => { const off = power.of('street') > 0.5; power.turn('street', !off, 2); stage.out(off); return off ? 'Street power on' : 'Street power off'; });
  button(buttons, 'Live street camera', () => { if (live) { live = null; channel.put(show); return 'Live street camera'; } channel.put(watch()); return 'Back to the show'; });
  show.said = (line) => { caption.textContent = LINES.get(line.line) ?? ''; clearTimeout(quiet); quiet = window.setTimeout(() => { caption.textContent = ''; }, (line.lasts + 0.6) * 1000); }; let quiet = 0;

  Object.assign(window, { THREE, __stage: stage, __screens: { ...stage, stage, channel, screens, show, films, eye2, siuLing, stands, live: () => live, ground, turn, still, pictures, light, power, speakers: () => speakers, heardAt: () => heardFrom(SCREENS, camera.position, (i) => screens.level(i)), info: () => ({ draws: renderer.info.render.drawCalls, triangles: shape.triangles, screens: SCREENS.length, glass: (screens.mesh.geometry.index!.count) / 3, lamps: light.lamps.length, mine: ground.beams.length, dropped: light.near.dropped, drawn: channel.drawn, light: [...channel.light].map((v) => +v.toFixed(3)) }) },
    __camera: { spots: Object.keys(spots), hold: async (s: Spot) => { aim(s); await stage.ready(); }, go: async (name: string) => { aim(spots[name]); await stage.ready(); } } });
  say.innerHTML = `${SCREENS.length} screens, one picture. ${films.length ? `${MADE} ` : ''}${Object.keys(spots).map((k) => `<a href="?spot=${k}">${k}</a>`).join('')}`;
  if (ask.has('live')) channel.put(watch()); await stage.ready(); document.body.dataset.ready = 'yes';
}
import { LINES as BOOK } from '../../src/talk/book';
import { isSaid } from '../../src/talk/lines';
/** what is said, by the name of its line */
const LINES: ReadonlyMap<string, string> = new Map(Object.values(BOOK).flatMap((q) => q.scenes.flatMap((c) => c.lines.filter(isSaid).map((l) => [`${q.quest}/${c.id}.${l.id}`, l.text] as const))));
/** ?look: the one screen on the look street, as its owner will hang it */
async function look(): Promise<void> { const { openStand } = await import('../../src/look/stand/open'), { oneOnTheLook } = await import('../../src/screens/on-the-look'), q = new URLSearchParams(location.search); q.set('place', 'gorge'); await openStand(canvas, q, async (stand) => { if (q.has('bare')) return; const one = await oneOnTheLook(stand, true); Object.assign(window, { __one: one }); }); Object.assign(window, { __screens: { info: () => ({ ...(window as unknown as { __stand: { info(): object } }).__stand.info(), one: (window as unknown as { __one?: { cost: object } }).__one?.cost }) } }); }
(new URLSearchParams(location.search).has('look') ? look() : open()).catch((e: Error) => { say.textContent = `This page could not start: ${e.message}`; console.error(e); });
