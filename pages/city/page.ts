// The whole planned city, in plain colours, to walk through: the newest one the join has made, from the file named in now.json (tools/city-page.mjs).
//   ?at=bottom     where to start (places.json)   ?live=1   what a frame costs, in the corner (or the key T)
//   ?hour=noon     by noon, not by evening
//   ?without=shade,glow,sun     leaves out the shade in corners, the glow, the sun's shadows: what each costs
//   ?far=all       every far cell, not only those on the list of what shows     ?gl=1  WebGL2    ?tier=phone   as a phone has it
//   ?from=/@fs/…   on a development server: the folder the city's file lies in
// Nothing falls here: the page has no storm and no blows. Whoever drops into nothing stands again where he last stood (src/move/back.ts).
import { Seen } from '../../src/far/seen';
import { press } from '../../src/core/sheet';
import { Hud } from '../../src/move/hud';
import { withDrawn, type DrawnFile } from '../../src/page/drawn';
import { Page } from '../../src/page/engine';
import { PARTS } from '../../src/page/parts';
import { cityOf, type CityFile } from '../../src/page/pieces';
import { waterSheet, watersOf } from '../../src/page/water';
import { settings } from '../../src/ui/settings';
import { Day } from './day';
import type { CityLightFile } from './hours';
import { cityWalls } from './look';
import { FloorMap } from './map';
import now from './now.json';
import places from './places.json';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T, q = new URLSearchParams(location.search), wait = $('wait');
interface Packed { city: CityFile; drawn: DrawnFile; seen: string | null; /** its colours, 0xrrggbb, each the root of the light it gives back */ palette?: number[]; light?: CityLightFile }

/** The file, unpacked. It says how far it is, for whoever waits on a slow line */
async function fetched(): Promise<Packed> {
  const name = now.file.split('/').pop()!, from = (import.meta.env.DEV && q.get('from')) || '../films', answer = await fetch(`${from}/${name}`);
  if (!answer.ok || !answer.body) throw new Error(`the city's file answered ${answer.status}`);
  let got = 0; const count = new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({ transform(part, on) { got += part.length; wait.textContent = `Loading the city: ${Math.min(99, Math.round((100 * got) / now.bytes))}%`; on.enqueue(part); } });
  // (a server may have unpacked it on the way: then it starts with a brace, not with the two bytes of gzip)
  const [peek, all] = answer.body.pipeThrough(count).tee(), first = (await peek.getReader().read()).value, packed = first?.[0] === 0x1f && first[1] === 0x8b;
  return await new Response(packed ? all.pipeThrough(new DecompressionStream('gzip')) : all).json() as Packed;
}

async function boot(): Promise<void> {
  const file = await fetched(); wait.textContent = 'Building the city'; await new Promise((r) => setTimeout(r));
  file.city.spots = places.map(({ id, name, at: [x, y, z], facing }) => ({ id, name, at: { x, y: y + 0.05, z }, facing: (facing * Math.PI) / 180 }));
  const wet = (file.city.land as { water?: Parameters<typeof waterSheet>[0] }).water ?? [], built = withDrawn({ ...cityOf(file.city), catches: { waters: watersOf(wet) } }, file.city, file.drawn);
  if (built.dropped.length) console.warn(`${built.dropped.length} pieces are not in it`, built.dropped.slice(0, 5));
  const seen = file.seen && q.get('far') !== 'all' ? new Seen(Uint8Array.from(atob(file.seen), (c) => c.charCodeAt(0))) : null;
  const day = new Day(file.light, new Set(q.get('without')?.split(','))); if (q.get('hour') === 'noon') day.now = 'noon';
  const page = await Page.open($<HTMLCanvasElement>('gl'), built, { query: q, sounds: true, antialias: false, look: day.look(cityWalls(file.palette, day.lit)), ...(seen ? { seen } : {}) }); page.drawing.scene.add(waterSheet(wet));
  Object.assign(window, { __page: page, __day: day });

  const pick = $<HTMLSelectElement>('place'); for (const s of built.stations) pick.add(new Option(s.name, s.id, false, s.id === q.get('at')));
  const go = (): void => { const s = built.stations.find((x) => x.id === pick.value)!; page.go(s.at, s.facing); page.cam.pitch = places.find((x) => x.id === s.id)!.pitch; };
  pick.onchange = () => { go(); pick.blur(); }; page.ticks.push(() => { if (page.input.consume('reload')) go(); });
  const hour = $<HTMLSelectElement>('hour'); hour.value = day.now; hour.onchange = () => { day.set(hour.value as Day['now']); hour.blur(); };
  const hud = new Hud(), hears = page.hero.onMove; hud.hears(page.input); page.hero.onMove = (e) => { hears?.(e); hud.tell(e); };
  page.frames.push((dt) => { const on = page.input.device, say = (id: 'grapple' | 'jump'): string => press(id, on, settings.keys).caps[0]; hud.update(dt, page.hero, page.back.black, on === 'touch' ? null : { hook: say('grapple'), jump: say('jump') }); });
  const map = new FloorMap($<HTMLCanvasElement>('map'), built.geo.solids, built.land); page.frames.push((dt, feet) => map.draw(dt, feet, page.cam.look.yaw));
  go(); page.run();
  const live = $('live'), speed = $('speed'); live.hidden = q.get('live') !== '1'; addEventListener('keydown', (e) => { if (e.code === 'KeyT' && !e.repeat) live.hidden = !live.hidden; });
  setInterval(() => {
    const r = page.parts.read(), row = (n: string, v: readonly number[]) => `${n.padEnd(8)}${v.map((x) => x.toFixed(2).padStart(8)).join('')}`;
    speed.textContent = `${Math.round(r.fps)} pictures a second`; if (live.hidden) return;
    live.textContent = [`city ${now.city}, ${page.backend}, ${page.tier.name}, ${r.fps} frames a second`, `${r.draws} draws, ${Math.round(r.triangles / 1000)}k triangles, ${page.stream.loaded} cells and ${page.far.counts.shown} far`, `${'ms'.padEnd(8)}${['middle', '1 in 20', 'worst'].map((x) => x.padStart(8)).join('')}`, row('frame', r.own), ...PARTS.map((p) => row(p, r.parts[p]))].join('\n');
  }, 500);
  // (it says that it loads until twenty brisk pictures have come one after the other, and for 6 s at the most)
  await new Promise<void>((done) => { let n = 0, last = 0; const from = performance.now(), look = (): void => { const t = performance.now(), brisk = t - last < 200; last = t; n = page.held || !brisk ? 0 : n + 1; if (n >= 20 || (t - from > 6000 && !page.held)) { page.frames.splice(page.frames.indexOf(look), 1); done(); } }; page.frames.push(look); });
  wait.hidden = true;
}
boot().catch((e: unknown) => { wait.textContent = `It could not start: ${e instanceof Error ? e.message : String(e)}`; throw e; });
