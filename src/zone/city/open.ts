// The whole planned city as a place of the one game: its file is fetched and made into ground, its light and colours are those of
// pages/city, and in it stands the same hero with the same fight as in a mission (pages/one/game.ts).
import { looksThrough } from '../../hero/sight';
import { shut } from './cut';
import { Moving, airAt, blowing, rowsOf } from '../../moving/moving';
import { Behind } from '../../render/behind';
import { bytesOf } from '../../core/base64';
import * as THREE from 'three/webgpu';
import now from '../../../pages/city/now.json';
import { Day } from '../../../pages/city/day';
import { cityWalls, type NearLook } from '../../../pages/city/look';
import { OneGame } from '../../../pages/one/game';
import { awningSheets, clothMaterial, clothSheet, leafSheet } from '../../look/green/leaf-material';
import { aheadOf } from '../../look/ahead';
import { goodsSheets } from '../../look/green/goods';
import { rockSheets } from '../../look/green/cliff';
import type { Scenery, Screen } from '../../../pages/one/stage';
import type { Game, Host, OneLight, PlaceParts } from '../../../pages/one/types';
import { Seen } from '../../far/seen';
import { waterOf } from '../../page/city-file';
import { waterSheet } from '../../page/water';
import { TIERS } from '../../render/tier';
import { Ways } from '../../ways/bundle';
import { begins, beginsNext, begunAll, CARDS, away, laters, settle } from './district';
import { hollows } from './bodies';
import { RoofNear } from './roof-near';
import { lightAt, stairLamps } from './stair-lamps';
import { StairBodies } from './stair-bodies';
import { Pools } from './pools';
import { Shower } from './shower';
import { Thunder } from '../../audio/thunder';
import { WetClothes } from '../../look/light/wet-clothes';
import { StreetHour } from './street-hour';
import { Dress, districtShade } from './dress';
import { Soles } from '../../look/light/soles';
import { StepSpray } from '../../look/light/step-spray';
import { G_WORLD } from '../../core/physics';
import { underLamps } from '../../crowd/floor-shade';
import { cityPicture } from '../../look/transparent';
import { Contact } from '../../yard/contact';
import { closed, shuts } from './edge';
import { forgetsScene } from './forgets';
import { atOnce } from '../../draw/shade-turns';
import { walksSeen } from '../../draw/walks';
import { coversOf } from './covers';
import { edgesOf } from './edges';
import { FILES as railings } from './edges-files';
import { bodiesOf } from './bodies';
import { NOBODYS } from './side-rails';
import { firstAt, marksFor } from './marks';
import { smoothstep } from 'three/tsl';
import { OPEN } from '../../crowd/sky';
import { cityIs } from './now';
import { CityGround } from './stream';
import { waysFile } from './files';
import { districtsHere, districtsIn, takes } from './early';
import { heroParts } from '../../yard/parts';
import { landOf } from './land';

const rest = (): Promise<void> => new Promise((r) => setTimeout(r));
/** What the plain city is made of close by: src/look/near/slot.ts, once there is one, gets the scans and gives a NearLook (pages/city/look.ts) */
const CLOSE = import.meta.glob<(wear: Screen['wear']) => NearLook>('../../look/near/slot.ts', { eager: true, import: 'near' });

/** the walking floors of the open parts, felt beforehand for this very city. Without them nobody finds a way */
async function waysOf(city: string): Promise<Ways | null> {
  const url = waysFile(city), answer = url ? await fetch(url) : null; if (!answer?.ok || !answer.body) { console.warn(`no walking floors for the city ${city}`); return null; }
  return new Ways(await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}

/** what each step of the opening took (ms), for whoever measures */
export const TOOK: Record<string, number> = {};
/** the painted sheets every district wears, asked for with the city's file: each was asked for only when the first thing in it was made, one after the other */
const sheetsAhead = (): void => { for (const f of [leafSheet, clothSheet, awningSheets, goodsSheets, rockSheets]) void f().catch(() => undefined); /* (whoever needs it asks again, and hears of it) */ };
export async function openCity(host: Host, at = 'start'): Promise<OneGame> {
  const screen = host.screen as unknown as Screen, { renderer, camera } = screen, tier = TIERS[host.told.phone ? 'phone' : 'desktop']; let t = performance.now(); const took = (what: string): void => { const n = performance.now(); TOOK[what] = Math.round(n - t); t = n; };
  /** over in the city, though not in the save (`anew`) */ const over = new Set<string>(), done = (id: string): boolean => over.has(id) || (host.told.done?.(id) ?? false);
  /* (first the cards: the marks are made anew by it) */ settle(done); const { marks, mark } = marksFor(at, firstAt(at, host.told)), from = marks[mark]!.at; /* (on a phone once the city is unpacked) */ if (!host.told.phone) begins(from, { phone: false, done }); void heroParts(); sheetsAhead(); if (!host.told.phone) void begunAll().then(districtsHere);
  /* (1.2 MB that only whoever walks or fights needs: after the files the street is built of, and in before he himself is) */ const floors = districtsIn.then(() => waysOf(now.city)); floors.catch(() => undefined); /* (and then whoever comes in first after the cover) */ /* (not on a phone: there one is finished before the next begins) */ if (!host.told.phone) void Promise.all([floors, host.screen.wear.scans.all]).then(() => { beginsNext(from, { phone: host.told.phone, done }); }, () => undefined);
  const land = landOf(now.city), rails = edgesOf(now.city, railings), goesOn = host.told.phone ? Promise.resolve(null) : rowsOf(now.city), { file, built, roofs } = await takes(); took('file'); if (host.told.phone) { begins(from, { phone: true, done }); void begunAll().then(districtsHere); } hollows(built.geo.solids); await rest(); if (built.dropped.length) console.warn(`${built.dropped.length} pieces of the city are not in it`, built.dropped.slice(0, 5));
  const sky = new StreetHour(host.told.hour, new URLSearchParams(location.search).get('clock'));
  const day = new Day(file.light), clock = sky.now, seen = file.seen ? new Seen(bytesOf(file.seen)) : null;
  // The plain buildings have two baked suns. The sky, bay and district lamps share the clock.
  day.now = sky.plain;
  const climbs = stairLamps(file.city.pieces, CARDS.flatMap((c) => c.covers ?? [])), hung = climbs.map((l) => lightAt(l)); if (hung.length) day.pools = new Pools([{ lamps: hung }]);
  const ground = await CityGround.open(built, day.look(cityWalls(file.palette, day.shines, Object.values(CLOSE)[0]?.(screen.wear)),screen.wear.roofs), { renderer, camera, tier, seen, land: await land }), { scene } = ground.drawing; took('cells'); scene.add(waterSheet(waterOf(file)));
  ground.phys.addStatic(await rails); /* (railings on the city's own ground, where no district is: side-rails.ts) */ ground.phys.addStatic(await bodiesOf(NOBODYS)); /* (`air`: the page keeps its cover until the lamps are in. It asked for this and got nothing in the city: a place he came to for the first time stood there unlit for four seconds) */ /* (the dark under everybody's feet: without it he hung over the floor in every street. There was none in the city until 25 December 2026) */ const soles = new Soles({ camera, far: 12, ray: (x, y, z, _x, _y, _z, far) => ground.phys.below(x, y, z, far)?.t ?? far, inside: () => false }); day.dark?.clear(soles.shade.material); scene.add(soles.mesh);
  const light: OneLight & { air: { readonly came: boolean } } = { edge: { on: (body) => { soles.on(body); } }, dusk() {}, blackout() {}, back() {}, reset() {}, air: { get came() { return dress.air.came && dress.air.light.still; } } };
  let game: OneGame | null = null, added = 0, stopped = false;
  let thunder: Thunder | undefined;
  const quietSky = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let releaseAir: (() => void) | undefined;
  // (the flash of his steel stands there from the start: a lamp that comes in with him would have every shader written again)
  const flash = Contact.lamp(); scene.add(flash);
  // (its things glow as the hour has it, like the city's own windows)
  const dress = new Dress({ renderer, scene, camera, stands: built.geo.solids.filter((b) => !b.near), there: (b) => !ground.phys.absent(b), clock, wear: host.screen.wear, phone: host.told.phone, done, hides: (c, yes) => ground.hides(c, yes), hiding: (c, yes) => ground.hiding(c, yes), unready: (c) => ground.unready(c), veils: (boxes) => { const body = ground.phys.addVeils(boxes); return { dispose: () => ground.phys.world.removeRigidBody(body) }; }, solid: (boxes) => { const body = ground.phys.addStatic(boxes), by = `district ${++added}`; for (const b of boxes) { if (b.edge) continue; const { min, max, on, core } = shuts(b); if (max.y > min.y) ground.nav.close(min, max, by, on, core); } return { *removing() { ground.phys.removeBody(body); yield; yield* ground.nav.opening(by); } }; }, game: () => game as Game | null, cells: () => ground.drawing.triangles, covered: () => document.documentElement.dataset.shown !== 'yes' || document.body.classList.contains('loading') }, closed(CARDS, done));
  underLamps(scene, dress.air.light.near);
  dress.casts(day.shade);
  if (day.dark) cityPicture(scene, day.dark);
  dress.air.light.plain = day; OPEN.city = (p) => smoothstep(.02, .3, day.air(p).open);
  const anew = async (mission: string): Promise<void> => { if (done(mission)) return; over.add(mission); settle(done); for (const c of CARDS) if (laters(c).some((l) => l.mission === mission)) { if (c.gone?.length) ground.clears(`${c.id} after ${mission}`, c.gone); await rest(); await dress.remakes(c); } };
  // (in the districts' own material and light: private to dress.ts, and nobody else asks for them)
  /* (who draws some of its parts in place of the plain boxes: painted.ts) */ await ground.paints(file, shut(built.geo.solids), { scene, renderer, camera, phone: host.told.phone, wear: screen.wear, skin: dress['skin'], plain: ground.drawing.material, palette: file.palette, lit: (m) => dress['lit'](m) }); took('painted');
  const onRoofs = new RoofNear(dress['skin'], roofs, { phone: host.told.phone }); scene.add(onRoofs.group);
  const bodies = new StairBodies(scene, dress['skin'], climbs, host.told.phone); dress.beside = hung.map((l) => ({ ...l, circuit: 0 }));
  const shower = new Shower(scene, dress.air, day.dark, host.told.phone); void coversOf(now.city).then((b) => { if (b) dress.air.light.covers(b); });
  const clothes = new WetClothes(scene, shower);
  // A ride would leave a wet footprint suspended in mid air after it left.
  const trail = new StepSpray((x, y, z) => {
    const hit = ground.phys.cast(x, y + .12, z, 0, -1, 0, .2, G_WORLD);
    return hit && hit.ny > .92 ? y + .12 - hit.t : undefined;
  }, host.told.phone);
  day.dark?.clear(trail.mesh.material);
  scene.add(trail.mesh);
  /* (what flies, hangs and turns in the whole city: src/moving. Not on phones yet) */ const STATION = CARDS.find((c) => c.id === 'station-road')!, there = (id: string): boolean => typeof (dress.all.get(id) ?? 'none') !== 'string'; let moving: Moving | null = null; void goesOn.then((rows) => { if (rows && !stopped) moving = new Moving(scene, rows, { phone: host.told.phone, lit: (m) => { dress['lit'](m); }, air: (p) => airAt(dress.air.light, p), clear: (m) => { day.dark?.clear(m); } }); });
  /* (Before anything was ever shown: an empty picture, for the shaders of what lies over every picture. They need nothing of the street, and the page and the graphics chip have time while its files come in. With all the others they were asked for only when the street stood, 24 December 2026) */
  if (document.documentElement.dataset.shown !== 'yes') try { camera.position.set(from.x, from.y + 1.9, from.z); ground.drawing.light(from); screen.shaders.gate.as('over', () => { ground.drawing.draw(); }); } catch (e) { console.warn('no shaders before the street:', e); }
  /* (both at once: while the district waits for its files, the ground by him is made, without what that district covers: else those cells would be made twice) */ const own = dress.first(from); if (own) ground.hides(own, true); const near = ground.round(from); near.catch(() => undefined); await dress.round(from); took('dress');
  walksSeen(scene, (o) => { dress.greets(o); });
  let drawn = 0; const ahead = aheadOf(screen, scene, camera, () => day.dark?.scenePass, () => drawn), behind = new Behind(renderer, camera, () => day.dark?.scenePass);
  const view: Scenery = {
    flash, scene, light, dark: day.dark, ready: true, makes: ahead.makes, anew: () => { day.set(day.now); /* (and the shade of the districts' own sun: without it the evening sun shone through the houses, orange, for the first second) */ atOnce(dress.air.hours.sun); },
    draw(dt) {
      if (sky.tick(dt)) {
        dress.air.hours.set(sky.now, dress.air.storm.now);
        if (day.now !== sky.plain) day.set(sky.plain);
      }
      day.tide.value += dt;
      dress.air.storm.reduced = !!quietSky?.matches;
      thunder?.tick(dt, camera.position);
      trail.draw(camera.position, dt, day.dark?.ripples);
      if (game) shower.rim.follow(game.him, game.hero.vel);
      clothes.draw(dt, game?.hero.pos, dress.air.storm.now, shower.rim.radius > 0);
      shower.spray.brim.source = game?.inRain(clothes.hat, clothes.coat);
      dress.film = !!light.film; dress.draw(camera.position, dt);
      // Dress advances the storm. Give the horizon the same instant as the street.
      day.horizon.follow(dress.air.hours, dress.air.storm, dt, host.told.cityDate?.());
      onRoofs.draw(camera.position, dt); ground.painted?.draw(camera.position, dt); bodies.draw(camera.position); soles.frame(scene, camera.position); shower.draw(camera.position, dt); ground.far.look(camera.position); const feet = game?.feet ?? from; moving?.draw(camera, feet, dt, { wind: dress.air.storm.now.wind, blows: blowing(dress.air.storm.now), station: [away(camera.position, STATION.box), there(STATION.id), there('kitchen-line')], power: dress.air.power.here(camera.position) }); day.dressed = districtShade(feet, dress.all.values(), game); ground.drawing.light(feet); ground.drawing.draw(); behind.looks(); drawn++; screen.pictures++; },
    stop() { stopped = true; releaseAir?.(); if (game) game.sounds.onStep = undefined; trail.dispose(); moving?.dispose(); looksThrough(null); behind.dispose(); forgetsScene(renderer, scene); shower.dispose(); onRoofs.end(); bodies.end(); scene.remove(soles.mesh); soles.dispose(); dress.dispose(); /* (what is being made just now is made for its picture) */ ahead.shop.shuts(() => { day.dispose(); }); scene.traverse((o) => { ((o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined)?.dispose(); }); scene.clear(); ground.end(); cityIs(null); delete (window as { __city?: unknown }).__city; },
  };
  looksThrough(camera); const parts: PlaceParts = { ground: { solids: [], catches: built.catches }, solids: [], lamps: [], marks, states: { show: (name, how) => dress.show(name, how) }, box: { min: { x: -250, y: 0, z: -250 }, max: { x: 250, y: 500, z: 250 } } };
  await near; took('round'); void onRoofs.hangs(roofs, () => dress['thins']('cloth', async () => dress['wind'](clothMaterial(await clothSheet())))).catch((e: unknown) => { console.warn('no washing on the roofs:', e); });
  const ways = await floors; if (ways) await ground.guides(ways, from); took('ways'); dress.settled(); game = await OneGame.over('city', screen, view, parts, { place: ground.place, nav: ground.nav, ready: (p) => ground.ready(p), /* (nobody is ever set back for leaving a district: the whole cube is his. The owner, 23 December 2026) */ tick: (h) => ground.tick(h) }, host.drift, host.input, host.told, mark); took('hero');
  game.sounds.onStep = (contact) => { trail.take(contact); };
  shower.spray.hit = game.sounds.catchRain();
  thunder = new Thunder(game.sounds.audio);
  dress.air.storm.coast = true;
  dress.air.storm.thunder = thunder.strike;
  releaseAir = game.sounds.audio.acoustics((x, y, z, dx, dy, dz, d) => ground.phys.cast(x, y, z, dx, dy, dz, d));
  cityIs(ground, { where: (p) => dress.zoneAt(p), beside: (p) => dress.besides(p), round: (p) => { const own = dress.first(p); if (own && !dress.all.has(own.id)) ground.hides(own, true); return dress.round(p); }, stands: (id) => dress.stands(id), anew, phone: host.told.phone, weather: shower, power: (id, on, secs) => dress.power(id, on, secs), indoors: (lamps, sunless, air) => { dress.indoors.room = lamps; dress.indoors.sunless = sunless; dress.indoors.own = air; }, lends: (lamps) => { dress.lent.lamps = lamps; } }); Object.assign(window, { __city: { get moving() { return moving; }, ground, day, built, dress, behind, soles, took: TOOK } });
  return game;
}
