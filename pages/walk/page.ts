// The walking page: pick a ground, walk it.
//   ?on=slopes     the ground (src/page/grounds/)   ?at=steep   where to start on it
//   ?live=1        what a frame costs, in the corner
//   ?to=top        shows the way to one of its starts, found again twice a second (grounds with a file in ways/)
//   ?far=all      every far cell, not only those on the list of what shows (grounds with a file in seen/)
//   ?file=/@fs/…   the planned city from its file (src/page/pieces.ts), on a development server only; its painted parts and its list of what shows lie beside it
//   ?gl=1          WebGL2    ?tier=phone   as a phone has it
import type * as THREE from 'three/webgpu';
import { BodySounds } from '../../src/audio/body-sounds';
import { AudioEngine, listenToPage, wantsSilence } from '../../src/audio/engine';
import { Seen } from '../../src/far/seen';
import { press } from '../../src/core/sheet';
import { Hud } from '../../src/move/hud';
import { Page } from '../../src/page/engine';
import { allGrounds } from '../../src/page/ground';
import { PARTS } from '../../src/page/parts';
import { Ways } from '../../src/ways/bundle';
import { settings } from '../../src/ui/settings';
import { showWay } from './way';

/** routes made beforehand by tools/ways.mjs, by the ground's id */
const WAYS = import.meta.glob<string>('./ways/*.ways', { query: '?url', import: 'default' });

/** what shows from where, made beforehand by tools/seen.mjs. ?far=all draws every far cell, to see what the list saves */
const SEEN = import.meta.glob<string>('./seen/*.seen', { query: '?url', import: 'default' });

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T, q = new URLSearchParams(location.search);
async function boot(): Promise<void> {
  const grounds = await allGrounds(); let waters: THREE.Mesh | null = null;
  // (a city's file on this machine, for whoever measures it: never in what is published)
  const city = import.meta.env.DEV ? q.get('file') : null;
  if (city) {
    const { cityOf } = await import('../../src/page/pieces'), { withDrawn } = await import('../../src/page/drawn'), { waterSheet, watersOf } = await import('../../src/page/water');
    grounds.push({ id: 'file', name: 'The city, from a file', load: true, make: async () => {
      const file = await (await fetch(city)).json(), drawn = await fetch(city.replace(/\.json$/, '-drawn.json'));
      // (without its painted parts he walks through roofs and off closed edges: the page says so)
      const has = drawn.ok && !!drawn.headers.get('content-type')?.includes('json'); if (!has) console.warn('the painted parts of this city are missing: no roofs, no rails');
      const wet = file.land.water ?? [], built = { ...cityOf(file), catches: { waters: watersOf(wet) } }; waters = waterSheet(wet);
      return has ? withDrawn(built, file, await drawn.json()) : built;
    } });
  }
  const ground = grounds.find((g) => g.id === (city ? 'file' : q.get('on'))) ?? grounds.find((g) => g.id === 'slopes')!, built = await ground.make();
  const file = WAYS[`./ways/${ground.id}.ways`], ways = file && new Ways(await (await fetch(await file())).arrayBuffer());
  const list = q.get('far') === 'all' ? undefined : city ? async () => city.replace(/\.json$/, '.seen') : SEEN[`./seen/${ground.id}.seen`], seen = list && new Seen(new Uint8Array(await (await fetch(await list())).arrayBuffer()));
  const page = await Page.open($<HTMLCanvasElement>('gl'), built, { query: q, ...(ways ? { ways } : {}), ...(seen ? { seen } : {}) });
  (window as unknown as { __page: Page }).__page = page; if (waters) page.drawing.scene.add(waters);
  const pick = $<HTMLSelectElement>('ground'), spot = $<HTMLSelectElement>('station');
  for (const g of grounds) pick.add(new Option(g.name, g.id, false, g === ground));
  for (const s of built.stations) spot.add(new Option(s.name, s.id, false, s.id === q.get('at')));
  const go = (): void => { const s = built.stations.find((x) => x.id === spot.value)!; page.go(s.at, s.facing); };
  pick.onchange = () => { const to = new URL(location.href); to.searchParams.set('on', pick.value); to.searchParams.delete('at'); location.href = to.href; };
  spot.onchange = () => { go(); spot.blur(); };
  page.ticks.push(() => { if (page.input.consume('reload')) go(); });
  if (ground.load) $('keys').textContent = `${city ? 'The city’s measured pieces, plain.' : 'A load test, not a place: its streets hang between the towers.'} ${$('keys').textContent}`;
  // what he sounds like: steps, landings, hook, umbrella
  const audio = new AudioEngine(page.tier.name), heard = new BodySounds(page.hero, audio);
  if (wantsSilence(q, navigator.webdriver)) audio.setMuted(true); else listenToPage(audio, document, window);
  page.frames.push((dt) => { const { eye, look } = page.cam; heard.update(dt); audio.setListener(eye, { x: -Math.sin(look.yaw), y: 0, z: -Math.cos(look.yaw) }); audio.update(dt); });
  // his health, the last moment before a deadly landing with its two buttons, and the black of a death (src/move/hud.ts)
  const hud = new Hud(), hears = page.hero.onMove; hud.hears(page.input); page.hero.onMove = (e) => { hears?.(e); hud.tell(e); };
  page.frames.push((dt) => { const on = page.input.device, say = (id: 'grapple' | 'jump'): string => press(id, on, settings.keys).caps[0]; hud.update(dt, page.hero, page.back.black, on === 'touch' ? null : { hook: say('grapple'), jump: say('jump') }); });
  const goal = built.stations.find((s) => s.id === q.get('to')); if (goal && ways) showWay(page, goal.at, ways);
  page.run();
  const live = $('live'); live.hidden = q.get('live') !== '1';
  if (!live.hidden) setInterval(() => {
    const r = page.parts.read(), row = (n: string, v: readonly number[]) => `${n.padEnd(8)}${v.map((x) => x.toFixed(2).padStart(7)).join('')}`;
    live.textContent = [`${page.backend}, ${page.tier.name}, ${r.fps} frames a second`, `${r.draws} draws, ${Math.round(r.triangles / 1000)}k triangles, ${page.stream.loaded} cells and ${page.far.counts.shown} far`, `${'ms'.padEnd(8)}${['middle', '1 in 20', 'worst'].map((s) => s.padStart(7)).join('')}`, row('frame', r.own), ...PARTS.map((p) => row(p, r.parts[p]))].join('\n');
  }, 500);
  // (not before there is something to see: the first picture waits for its shaders)
  await new Promise<void>((done) => { let n = 0; const look = (): void => { if (!page.held && ++n > 3) { page.frames.splice(page.frames.indexOf(look), 1); done(); } }; page.frames.push(look); });
  $('wait').hidden = true;
}
boot().catch((e: unknown) => { $('wait').textContent = `It could not start: ${e instanceof Error ? e.message : String(e)}`; throw e; });
