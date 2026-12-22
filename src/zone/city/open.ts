// The whole planned city as a place of the one game: its file is fetched and made into ground, its light and colours are those of
// pages/city, and in it stands the same hero with the same fight as in a mission (pages/one/game.ts).
import * as THREE from 'three/webgpu';
import now from '../../../pages/city/now.json';
import places from '../../../pages/city/places.json';
import { Day } from '../../../pages/city/day';
import { cityWalls } from '../../../pages/city/look';
import { OneGame } from '../../../pages/one/game';
import type { Scenery, Screen } from '../../../pages/one/stage';
import type { Game, Host, OneLight, PlaceParts } from '../../../pages/one/types';
import { Seen } from '../../far/seen';
import { builtCity, fetchCity, waterOf } from '../../page/city-file';
import { waterSheet } from '../../page/water';
import { M } from '../../metrics';
import { TIERS } from '../../render/tier';
import { Ways } from '../../ways/bundle';
import { CARDS, settle } from './district';
import { nearest } from './marks';
import { Dress } from './dress';
import { Edge, closed, shuts } from './edge';
import { MARKS } from './marks';
import { cityIs } from './now';
import { CityGround } from './stream';
import { undress } from './undress';

/** Where the city's file lies: on the site beside this script's own folder, so that it is found from the main address as well. On a development server
 *  in .vite/films (`gh release download films -p '<file>' -D .vite/films`, once), or in the folder of this machine that `?from=` names */
const HERE = import.meta.url, folder = (): string => (import.meta.env.DEV ? new URLSearchParams(location.search).get('from') || new URL('../../../.vite/films', HERE).href : new URL('../films', HERE).href);
const says = (text: string): void => { const e = document.getElementById('wait'); if (e && document.body.classList.contains('loading')) e.textContent = text; };
const rest = (): Promise<void> => new Promise((r) => setTimeout(r));

/** the walking floors of the open parts, felt beforehand for this very city (tools/zone/ways.mjs). Without them nobody finds a way */
const WAYS = import.meta.glob<string>('./ways/*.ways', { query: '?url', import: 'default', eager: true });
async function waysOf(city: string): Promise<Ways | null> {
  // (one pack, cut into files of at most 1.9 MB: <city>.ways, then <city>.1.ways and so on)
  const urls = [WAYS[`./ways/${city}.ways`]]; for (let n = 1; WAYS[`./ways/${city}.${n}.ways`]; n++) urls.push(WAYS[`./ways/${city}.${n}.ways`]);
  const answers = await Promise.all(urls.map((url) => (url ? fetch(url) : null))); if (!answers.every((a) => a?.ok)) { console.warn(`no walking floors for the city ${city}`); return null; }
  return new Ways(await new Blob(await Promise.all(answers.map((a) => a!.arrayBuffer()))).arrayBuffer());
}

/** what each step of the opening took (ms), for whoever measures */
export const TOOK: Record<string, number> = {};
export async function openCity(host: Host, at = 'start'): Promise<OneGame> {
  const screen = host.screen as unknown as Screen, { renderer, camera } = screen, tier = TIERS[host.told.phone ? 'phone' : 'desktop']; let t = performance.now(); const took = (what: string): void => { const n = performance.now(); TOOK[what] = Math.round(n - t); t = n; };
  const floors = waysOf(now.city), file = await fetchCity(now, folder(), (k) => says(`Loading the city: ${Math.min(99, Math.round(100 * k))}%`)); took('file'); settle((id) => host.told.done?.(id) ?? false); undress(file); says('Building the city'); await rest();
  const built = builtCity(file, places); took('pieces'); await rest(); if (built.dropped.length) console.warn(`${built.dropped.length} pieces of the city are not in it`, built.dropped.slice(0, 5));
  const day = new Day(file.light), clock = Number(new URLSearchParams(location.search).get('clock') ?? 18.64), seen = file.seen ? new Seen(Uint8Array.from(atob(file.seen), (c) => c.charCodeAt(0))) : null;
  // (the plain city knows two hours, its evening and noon; the districts' lamps and sky know every one: `?clock=12`)
  if (clock > 8 && clock < 16) day.now = 'noon';
  const ground = await CityGround.open(built, day.look(cityWalls(file.palette, day.lit)), { renderer, camera, tier, seen, ways: await floors }), { scene } = ground.drawing; took('cells'); scene.add(waterSheet(waterOf(file)));
  const light: OneLight = { dusk() {}, blackout() {}, back() {}, reset() {} };
  let game: OneGame | null = null, added = 0; const done = (id: string): boolean => host.told.done?.(id) ?? false;
  // (its things glow as the hour has it, like the city's own windows)
  const dress = new Dress({ renderer, scene, camera, stands: built.geo.solids.filter((b) => !b.near), clock, wear: host.screen.wear, phone: host.told.phone, done, hides: (c, yes) => ground.hides(c, yes), veils: (boxes) => { const body = ground.phys.addVeils(boxes); return { dispose: () => ground.phys.world.removeRigidBody(body) }; }, solid: (boxes) => { const body = ground.phys.addStatic(boxes), by = `district ${++added}`; for (const b of boxes) { const { min, max } = shuts(b); if (max.y > min.y) ground.nav.close(min, max, by); } return { remove: () => { ground.phys.world.removeRigidBody(body); ground.nav.open(by); } }; }, game: () => game as Game | null, cells: () => ground.drawing.triangles }, closed(CARDS, done)), edge = new Edge(CARDS, nearest);
  await dress.round(MARKS[at].at); took('dress');
  const view: Scenery = {
    scene, light, ready: true, makes: () => Promise.resolve(), anew: () => { day.set(day.now); },
    draw(dt) { dress.draw(camera.position, dt); ground.far.look(camera.position); ground.drawing.light(game?.feet ?? MARKS[at].at); ground.drawing.draw(); screen.pictures++; },
    stop() { dress.dispose(); day.dispose(); scene.traverse((o) => { ((o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined)?.dispose(); }); scene.clear(); ground.end(); cityIs(null); delete (window as { __city?: unknown }).__city; },
  };
  const parts: PlaceParts = { ground: { solids: [], catches: built.catches }, solids: [], lamps: [], marks: MARKS, box: { min: { x: -250, y: 0, z: -250 }, max: { x: 250, y: 500, z: 250 } } };
  await ground.round(MARKS[at].at); took('round');
  dress.settled(); game = await OneGame.over('city', screen, view, parts, { place: ground.place, nav: ground.nav, ready: (p) => ground.ready(p), tick: (h) => { const back = edge.tick(h, M.tick); if (back) game?.put(back); return ground.tick(h); } }, host.drift, host.input, host.told, at); took('hero');
  cityIs(ground, (p) => dress.zoneAt(p), (p) => dress.round(p)); Object.assign(window, { __city: { ground, day, built, dress, took: TOOK } });
  return game;
}
