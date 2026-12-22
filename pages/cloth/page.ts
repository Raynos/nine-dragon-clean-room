// The test page of the projector (row K19). ?scene=cloth: a fight in the light behind a sheet, its shadows twenty metres tall.
// ?scene=sky: an old film on a painted sky, which nobody could see until the lamp that is its sun went down.
// ?spot= picks a camera, ?without=people,shaft,cloth leaves things out, ?t=4.6 stands still at a moment, ?still hides the words.
import * as THREE from 'three/webgpu';
import { attribute, normalWorld, positionWorld as here, vec3 } from 'three/tsl';
import { Beam, cloth, shaft, shadowOf } from '../../src/screens/beam';
import { Card, Channel } from '../../src/screens/channel';
import { burn } from '../../src/screens/lamps';
import { FILMS } from '../../src/screens/on';
import { Screens, glassPictures } from '../../src/screens/screens';
import { Show } from '../../src/screens/show';
import { Person } from '../../src/film/people';
import { button, openStage, type Loop, type Spot } from '../screens/stage';
import { LOOP, SHOUTS, poseAt } from './fight';
import { AS_SCREEN, BOARDS, LENS, THROW, sitters, yard } from './ground';
import { openSky } from './sky';
import closeUrl from '../../src/screens/art/close.webp?url';

const $ = <T extends HTMLElement>(id: string): T => document.querySelector<T>(id)!, say = $('#say'), canvas = $<HTMLCanvasElement>('#gl'), caption = $('#caption'), buttons = $('#buttons'), ask = new URLSearchParams(location.search);
if (ask.has('still')) document.body.classList.add('still');
const links = (scene: string, spots: Record<string, Spot>): string => `${Object.keys(spots).map((k) => `<a href="?scene=${scene}&spot=${k}">${k}</a>`).join('')}<a href="?scene=${scene === 'cloth' ? 'sky">the painted sky' : 'cloth">the cloth'}</a>`;
const show = (stage: Loop, spots: Record<string, Spot>, more: object): void => { Object.assign(window, { THREE, __stage: stage, __cloth: { ...more, stage }, __camera: { spots: Object.keys(spots), hold: async (s: Spot) => { stage.aim(s); await stage.ready(); }, go: async (name: string) => { stage.aim(spots[name]); await stage.ready(); } } }); };

async function openCloth(): Promise<void> {
  const ground = yard(), [stage, glass] = await Promise.all([openStage(canvas, ground, { weather: 'dry' }), glassPictures()]), { renderer, scene, air, dark, has } = stage, { light } = air;
  const channel = new Channel(), player = new Show(), film = FILMS.close;
  if (film && !ask.has('picture')) { channel.put(player); player.play([film]); } else { const t = await new THREE.TextureLoader().loadAsync(closeUrl); t.colorSpace = THREE.SRGBColorSpace; channel.put(new Card(t)); }
  const beam = new Beam(channel.picture, THROW), sheet = cloth(beam), rays = shaft(beam);
  if (has('cloth')) scene.add(sheet); if (has('shaft')) { scene.add(rays); dark.clear(rays.material as THREE.Material); }
  scene.add(sitters(ground.seats));
  const men = { tao: new Person('tao'), right: new Person('guard'), left: new Person('guard') }, all = Object.values(men);
  for (const p of all) { // the light of the film lies on whoever stands in it
    const m = p.mesh.material as THREE.MeshStandardNodeMaterial, way = vec3(...LENS as [number, number, number]).sub(here).normalize(); m.emissiveNode = (attribute('color', 'vec3') as unknown as ReturnType<typeof vec3>).mul(beam.light(here, 0) as never).mul(normalWorld.dot(way).max(0)).mul(1 / Math.PI) as never; if (has('people')) scene.add(p.mesh); }
  beam.people = has('people') ? all.map((p) => p.mesh) : [];
  // (the yard's lamps burn with the cloth as they do with a screen)
  const as = new Screens(channel.picture, [AS_SCREEN], glass); let t = Number(ask.get('t') ?? 0), stop = ask.has('t'), told = -1, quiet = 0; const wind = { x: 0.7, y: 0, z: 0.5 };
  const place = (dt: number): void => { for (const k of ['tao', 'right', 'left'] as const) { const p = poseAt(k, t, [LENS[0], BOARDS, LENS[2]]); men[k].mesh.visible = Math.abs(p.pos.x) < 3; men[k].show(p, dt, wind); /* (out of the light he waits out of sight for the loop to need him) */ } };
  stage.each.push((dt) => {
    const was = t % LOOP; if (!stop) t += dt; const now = t % LOOP; place(stop ? 0 : dt); if (now < was) told = -1;
    // a little blood on the glass, from the first cut on
    beam.stain.value = Math.max(0, Math.min(1, (now - 2.98) / 0.1)) * Math.min(1, (LOOP - now) / 0.4);
    SHOUTS.forEach(([at, zh, en], i) => { if (i > told && now >= at && now < at + 1) { told = i; caption.innerHTML = `<span lang="zh-Hant">${zh}</span><br>${en}`; clearTimeout(quiet); quiet = window.setTimeout(() => { caption.textContent = ''; }, 1700); } });
    channel.tick(renderer); beam.tick(renderer, stop ? 0 : dt); as.tick(dt); burn(as, ground.beams, channel.light, ground.first, (l, r, g, b) => { const on = beam.power.value as number; light.near.tint(l, r * on, g * on, b * on); });
  });
  button(buttons, 'Stand still', () => { stop = !stop; return stop ? 'Go on' : 'Stand still'; }); button(buttons, 'Lamp out', () => { beam.power.value = (beam.power.value as number) > 0 ? 0 : 1; return (beam.power.value as number) > 0 ? 'Lamp out' : 'Lamp on'; });
  show(stage, ground.spots, { beam, channel, men, at: (to: number) => { t = to; }, stop: (on: boolean) => { stop = on; }, info: () => ({ draws: renderer.info.render.drawCalls, triangles: ground.shape.triangles, inBeam: beam.draws, seats: ground.seats.length, tao: +shadowOf(1.9, 2.5, 28).toFixed(1), drawn: channel.drawn }) });
  say.innerHTML = `A man 2.5 m from the lens is ${shadowOf(1.9, 2.5, 28).toFixed(0)} m tall on the cloth, hat and all. ${links('cloth', ground.spots)}`; await stage.ready(); document.body.dataset.ready = 'yes';
}
(ask.get('scene') === 'sky' ? openSky({ canvas, ask, say, buttons, links, show }) : openCloth()).catch((e: Error) => { say.textContent = `This page could not start: ${e.message}`; console.error(e); });
