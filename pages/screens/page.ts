// The test page for the city's screens (row R7): one picture on thirty screens, in step, each lighting its street.
// ?spot=wall picks a camera, ?without=screens,mirror,haze leaves things out, ?still hides the words, ?picture=desk stands still.
import * as THREE from 'three/webgpu';
import { Scans, SCANS } from '../../src/look/scans/scans';
import { dirtPictures, scanMaterial, weather } from '../../src/look/scans/material';
import { paneMaterial, paneMesh, roomPictures } from '../../src/look/parts/panes';
import { billMaterial, billMesh, boardAtlas, boardMaterial, boardMesh } from '../../src/look/parts/boards';
import { darkPicture } from '../../src/look/dark';
import { CityAir } from '../../src/look/light/air';
import { Card, Channel, Live } from '../../src/screens/channel';
import { burn } from '../../src/screens/lamps';
import { FILMS } from '../../src/screens/on';
import { Screens, glassPictures } from '../../src/screens/screens';
import { Show } from '../../src/screens/show';
import { Speakers } from '../../src/screens/speakers';
import { CIRCUIT, SCREENS, corner, type Spot } from './corner';
import deskUrl from '../../src/screens/art/desk.webp?url';
import liftUrl from '../../src/screens/art/lift.webp?url';
import closeUrl from '../../src/screens/art/close.webp?url';

const ask = new URLSearchParams(location.search), without = new Set((ask.get('without') ?? '').split(',')), has = (what: string): boolean => !without.has(what);
const $ = <T extends HTMLElement>(id: string): T => document.querySelector<T>(id)!, say = $('#say'), canvas = $<HTMLCanvasElement>('#gl'), caption = $('#caption'), buttons = $('#buttons');
if (ask.has('still')) document.body.classList.add('still');

async function open(): Promise<void> {
  const phone = ask.has('phone'), renderer = new THREE.WebGPURenderer({ canvas, antialias: false, trackTimestamp: ask.has('time') });
  renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; await renderer.init();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.08, 600), ground = corner(), { shape, spots } = ground, now = weather();
  const [scans, dirt, rooms, atlas, glass] = await Promise.all([Scans.load(renderer, SCANS.map((s) => s.id), phone), dirtPictures(), roomPictures(), boardAtlas(shape.boards), glassPictures()]);
  const air = new CityAir(renderer, scene, { solids: ground.solids, lamps: has('screens') ? ground.sources : ground.sources.slice(0, ground.first), districts: ground.districts, clock: Number(ask.get('hour') ?? 20), weather: (ask.get('weather') ?? 'rain') as 'rain', phone, without, floor: () => 0 }), { light, power, mirror, haze } = air;
  Object.assign(now, air.weather());
  const add = (g: THREE.BufferGeometry, m: THREE.Material, shade = false): THREE.Mesh => { const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.castShadow = mesh.receiveShadow = shade; scene.add(mesh); return mesh; };
  add(shape.build(), scanMaterial(scans, dirt, now), true); add(ground.street.build(), scanMaterial(scans, dirt, now, mirror ? { mirror: mirror.read } : {}), true); add(paneMesh(shape.panes), paneMaterial(rooms, dirt.noise, now));
  if (shape.boards.length) add(boardMesh(shape.boards, atlas), boardMaterial(atlas, dirt.noise, now)); if (shape.bills.length) add(billMesh(shape.bills), await billMaterial(dirt.noise, now));

  // the screens: one picture, one mesh, one voice
  const channel = new Channel(), screens = new Screens(channel.picture, SCREENS, { ...glass, air: (p: unknown) => light.grids.air(p as never).light }), show = new Show(), films = Object.values(FILMS); if (has('screens')) scene.add(screens.mesh);
  const still = async (url: string): Promise<Card> => { const t = await new THREE.TextureLoader().loadAsync(url); t.colorSpace = THREE.SRGBColorSpace; return new Card(t); }, pictures = { desk: deskUrl, lift: liftUrl, close: closeUrl };
  const wanted = ask.get('picture') as keyof typeof pictures | null;
  if (wanted || !films.length) channel.put(await still(pictures[wanted ?? 'desk'])); else { channel.put(show); show.play(films); }
  let live: Live | null = null; const eye2 = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 300); eye2.position.set(4.2, 4.4, -30); eye2.lookAt(-4, 1.4, -4);
  const dark = darkPicture(renderer, scene, camera, { phone, haze: haze?.apply }); air.dress(dark);

  const size = (): void => { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Number(ask.get('ratio') ?? Math.min(devicePixelRatio, 1.5))); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }; size(); addEventListener('resize', size);
  const aim = (s: Spot): void => { camera.fov = s.fov ?? 60; camera.position.set(...s.eye as [number, number, number]); camera.rotation.set(s.pitch * Math.PI / 180, s.yaw * Math.PI / 180, 0, 'YXZ'); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); }; aim(spots[ask.get('spot') ?? 'corner']);
  let speakers: Speakers | null = null, last = performance.now(), frames = 0, step = null as ((dt: number) => void) | null; const own: number[] = [];
  const mine = (dt: number): void => { channel.tick(renderer); screens.tick(dt); burn(screens, ground.beams, channel.light, ground.first, (l, r, g, b) => light.near.tint(l, r, g, b)); if (speakers && frames % 6 === 0) speakers.follow(camera); };
  const loop = (): void => {
    const t = performance.now(), dt = Math.min(0.05, (t - last) / 1000); last = t; step?.(dt); if (has('screens')) mine(dt);
    air.follow(camera, dt); dark.render(); frames++; own.push(performance.now() - t); if (own.length > 600) own.shift();
  };
  renderer.setAnimationLoop(loop);
  const settle = async (n: number): Promise<void> => { const to = frames + n; while (frames < to) await new Promise((r) => setTimeout(r, 15)); }, ready = async (): Promise<void> => { while (!air.ready) await settle(2); await settle(60); };

  const turn = (id: string, circuit: number, on: boolean): void => { screens.turn(id, on); power.now[circuit] = on ? 1 : 0; light.again(); };
  const press = (label: string, act: (b: HTMLButtonElement) => void): void => { const b = document.createElement('button'); b.textContent = label; b.onclick = () => act(b); buttons.append(b); };
  press('Sound on', (b) => { if (speakers) return; const ctx = new AudioContext(); speakers = new Speakers(ctx, SCREENS, (i) => screens.level(i)); show.hear(ctx, speakers.in); b.textContent = 'Sound is on'; });
  press('Wall off', (b) => { const on = !screens.isOn('wall'); turn('wall', CIRCUIT.wall, on); b.textContent = on ? 'Wall off' : 'Wall on'; });
  press('Cracked set off', (b) => { const on = !screens.isOn('cracked'); turn('cracked', CIRCUIT.cracked, on); b.textContent = on ? 'Cracked set off' : 'Cracked set on'; });
  press('Street power off', (b) => { const off = power.of('street') > 0.5; power.turn('street', !off, 2); b.textContent = off ? 'Street power on' : 'Street power off'; });
  press('Live street camera', (b) => { if (live) { live = null; channel.put(show); b.textContent = 'Live street camera'; } else { channel.put(live = new Live(scene, eye2, 1 / 12, [screens.mesh])); b.textContent = 'Back to the show'; } });
  show.said = (line) => { caption.textContent = LINES.get(line.line) ?? ''; clearTimeout(quiet); quiet = window.setTimeout(() => { caption.textContent = ''; }, (line.lasts + 0.6) * 1000); }; let quiet = 0;

  /** ms a frame when ten are drawn in a row and waited for, the quickest of `n` tries: others share the chip and can only add to it */
  const again = (): void => { (renderer as unknown as { _nodes: { nodeFrame: { update(): void } } })._nodes.nodeFrame.update(); dark.render(); };
  const batch = async (n = 40, each?: () => void): Promise<number[]> => { const all: number[] = [], done = (): Promise<unknown> => (renderer.backend as unknown as { device: { queue: { onSubmittedWorkDone(): Promise<void> } } }).device.queue.onSubmittedWorkDone(); await ready(); renderer.setAnimationLoop(null); await done(); for (let i = 0; i < n; i++) { const t = performance.now(); for (let k = 0; k < 10; k++) { each?.(); again(); } await done(); all.push((performance.now() - t) / 10); } all.sort((x, y) => x - y); renderer.setAnimationLoop(loop); return [all[0], all[Math.floor(n / 10)], all[n >> 1]].map((v) => +v.toFixed(2)); };
  Object.assign(window, { THREE, __screens: { renderer, scene, camera, dark, air, light, power, channel, screens, show, films, ground, turn, settle, ready, own, batch, still, pictures, step: (f: typeof step) => { step = f; }, speakers: () => speakers, info: () => ({ draws: renderer.info.render.drawCalls, triangles: shape.triangles, screens: SCREENS.length, glass: (screens.mesh.geometry.index!.count) / 3, lamps: light.lamps.length, mine: ground.beams.length, dropped: light.near.dropped, drawn: channel.drawn, light: [...channel.light].map((v) => +v.toFixed(3)) }) },
    __camera: { spots: Object.keys(spots), hold: async (s: Spot) => { aim(s); await ready(); }, go: async (name: string) => { aim(spots[name]); await ready(); } } });
  say.innerHTML = `${SCREENS.length} screens, one picture. ${Object.keys(spots).map((k) => `<a href="?spot=${k}">${k}</a>`).join('')}`;
  await ready(); document.body.dataset.ready = 'yes';
}
import { LINES as BOOK } from '../../src/talk/book';
import { isSaid } from '../../src/talk/lines';
/** what is said, by the name of its line */
const LINES: ReadonlyMap<string, string> = new Map(Object.values(BOOK).flatMap((q) => q.scenes.flatMap((c) => c.lines.filter(isSaid).map((l) => [`${q.quest}/${c.id}.${l.id}`, l.text] as const))));
open().catch((e: Error) => { say.textContent = `This page could not start: ${e.message}`; console.error(e); });
