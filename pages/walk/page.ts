// The walking page: pick a ground, walk it.
//   ?on=slopes     the ground (src/page/grounds/)   ?at=steep   where to start on it
//   ?live=1        what a frame costs, in the corner
//   ?to=top        shows the way to one of its starts, found again twice a second (grounds with a file in ways/)
//   ?gl=1          WebGL2    ?tier=phone   as a phone has it
import { Page } from '../../src/page/engine';
import { allGrounds } from '../../src/page/ground';
import { PARTS } from '../../src/page/parts';
import { Ways } from '../../src/ways/bundle';
import { showWay } from './way';

/** routes made beforehand by tools/ways.mjs, by the ground's id */
const WAYS = import.meta.glob<string>('./ways/*.ways', { query: '?url', import: 'default' });

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T, q = new URLSearchParams(location.search);
async function boot(): Promise<void> {
  const grounds = await allGrounds(), ground = grounds.find((g) => g.id === q.get('on')) ?? grounds.find((g) => g.id === 'slopes')!, built = await ground.make();
  const file = WAYS[`./ways/${ground.id}.ways`], ways = file && new Ways(await (await fetch(await file())).arrayBuffer());
  const page = await Page.open($<HTMLCanvasElement>('gl'), built, { query: q, ...(ways ? { ways } : {}) });
  (window as unknown as { __page: Page }).__page = page;
  const pick = $<HTMLSelectElement>('ground'), spot = $<HTMLSelectElement>('station');
  for (const g of grounds) pick.add(new Option(g.name, g.id, false, g === ground));
  for (const s of built.stations) spot.add(new Option(s.name, s.id, false, s.id === q.get('at')));
  const go = (): void => { const s = built.stations.find((x) => x.id === spot.value)!; page.go(s.at, s.facing); };
  pick.onchange = () => { const to = new URL(location.href); to.searchParams.set('on', pick.value); to.searchParams.delete('at'); location.href = to.href; };
  spot.onchange = () => { go(); spot.blur(); };
  page.ticks.push(() => { if (page.input.consume('reload')) go(); });
  const black = $('black'); page.frames.push(() => { black.style.opacity = String(page.back.black); });
  const goal = built.stations.find((s) => s.id === q.get('to')); if (goal && ways) showWay(page, goal.at, ways);
  page.run();
  const live = $('live'); live.hidden = q.get('live') !== '1';
  if (!live.hidden) setInterval(() => {
    const r = page.parts.read(), row = (n: string, v: readonly number[]) => `${n.padEnd(8)}${v.map((x) => x.toFixed(2).padStart(7)).join('')}`;
    live.textContent = [`${page.backend}, ${page.tier.name}, ${r.fps} frames a second`, `${r.draws} draws, ${Math.round(r.triangles / 1000)}k triangles, ${page.stream.loaded} cells`, `${'ms'.padEnd(8)}${['middle', '1 in 20', 'worst'].map((s) => s.padStart(7)).join('')}`, row('frame', r.own), ...PARTS.map((p) => row(p, r.parts[p]))].join('\n');
  }, 500);
  // (not before there is something to see: the first picture waits for its shaders)
  await new Promise<void>((done) => { page.frames.push(() => { if (!page.held && page.parts.read().frames > 2) done(); }); });
  $('wait').hidden = true;
}
boot().catch((e: unknown) => { $('wait').textContent = `It could not start: ${e instanceof Error ? e.message : String(e)}`; throw e; });
