import { story } from '../../src/zone/book';
import { optionsOf, type Quest } from '../../src/zone/quest';
import { browser } from '../../src/zone/saves';
import line from './line.json';
import { PLACES, Yard } from './yard';

const LINE = line as unknown as Quest, sides = story().quests.filter((q) => q.kind === 'side'), SIDE = sides[0];
const slot = new URLSearchParams(location.search).get('hero') === '2' ? '2' : '1';
// (what the browser lost when it was killed is put back first)
await browser()?.caughtUp();
/** saves of this page alone: the game's own are left be */
const shelf = (() => { const s = browser(); return s && { getItem: (k: string) => s.getItem(`zone-test.${k}`), setItem: (k: string, v: string) => s.setItem(`zone-test.${k}`, v), removeItem: (k: string) => s.removeItem(`zone-test.${k}`) }; })();
// (a story of the middle of the game opens here at once, so that both its endings can be seen)
const yard = new Yard(shelf, [LINE, ...sides.map((q) => ({ ...q, opens: undefined }))], slot), { visit } = yard, { quests } = visit;

const $ = <T extends Element = HTMLElement>(id: string): T => document.getElementById(id) as unknown as T;
const button = (text: string, act: () => void): HTMLButtonElement => { const b = document.createElement('button'); b.textContent = text; b.className = 'now'; b.onclick = act; return b; };
let walk = 0, auto = false, acted = '';
const hold = (id: string, by: number): void => { const b = $(id); b.onpointerdown = () => { walk = by; auto = false; }; };
hold('left', -1); hold('right', 1);
addEventListener('pointerup', () => { walk = 0; }); addEventListener('blur', () => { walk = 0; });
const KEYS: Record<string, number> = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
addEventListener('keydown', (e) => { if (e.code in KEYS) { walk = KEYS[e.code]; auto = false; } });
addEventListener('keyup', (e) => { if (KEYS[e.code] === walk) walk = 0; });
$('auto').onclick = () => { auto = !auto; };
$('shut').onclick = () => location.reload();
$('fresh').onclick = () => { yard.keeper.stop(); visit.file.forget(); location.reload(); };
// (four of them. The city keeps who is down, so half a camp is half a camp after the page was closed)
$('camp').onclick = () => {
  const { city } = visit, down = city.thinned('test-stair').down.length;
  if (city.campBack('test-stair')) return;
  city.thin('test-stair', down);
  if (down + 1 >= 4) visit.beatCamp('test-stair');
  yard.keeper.soon();
};
for (const n of ['1', '2']) { const b = button(`Hero ${n}`, () => { location.search = `?hero=${n}`; }); b.className = n === slot ? 'now' : ''; $('heroes').append(b); }

/** what he can press for a step, if anything */
function presses(q: Quest, at: boolean): HTMLButtonElement[] {
  const s = quests.step(q.id);
  if (!s || !at) return [];
  if (s.goal.do === 'choose') return optionsOf(s).map((o) => button(o.text, () => { quests.choose(q.id, s.id, o.id); }));
  return ['talk', 'use', 'play'].includes(s.goal.do) ? [button((s.goal.verb as string) ?? 'Listen to the end', () => { quests.did(q.id, s.id); })] : [];
}
function show(id: string, key: string, list: () => HTMLElement[]): void { const box = $(id); if (box.dataset.key !== key) { box.dataset.key = key; box.replaceChildren(...list()); } }

function draw(): void {
  const c = yard.car, step = quests.step(LINE.id), g = step?.goal;
  const things = visit.streets.places().filter((p) => p in PLACES).flatMap((p) => visit.streets.at(p).map((t, i) => ({ t, x: PLACES[p].x - 9 + i * 18, y: PLACES[p].y })));
  $<SVGElement>('view').innerHTML = `<path d="M-8 0H6L30 -6V14H-8Z M130 -26H184V14H130Z" fill="#2b333b"/><path d="M30 -18L130 -38" stroke="#5d6873" stroke-width=".5"/>
    <g transform="translate(${c.x} ${-c.y})"><rect x="-3.4" y="-6" width="6.8" height="6.4" rx="1" fill="${yard.fighting ? '#8c3b32' : '#49545f'}"/><path d="M0 -6V-12" stroke="#5d6873" stroke-width=".5"/></g>
    ${things.map((t) => `<circle class="thing" cx="${t.x}" cy="${-t.y - 1.5}" r="1.5"/><text x="${t.x}" y="${-t.y - 5}">${t.t.replaceAll('-', ' ')}</text>`).join('')}
    <circle cx="${yard.pos.x}" cy="${-yard.pos.y - 2}" r="2" fill="#ff5a3c"/>`;
  const near = !g?.at || Math.abs(PLACES[g.at as string].x - yard.pos.x) < 4;
  $('goal').textContent = step ? `${step.text}${yard.fighting ? `. ${yard.foes} left` : ''}` : 'The mission is over.';
  const key = `${step?.id}/${near}`;
  show('acts', key, () => presses(LINE, near));
  const p = visit.earner.person;
  $('his').textContent = `Hero ${slot}: level ${p.level}, ${p.xp} experience, ${p.coins} coins. In his hands: ${quests.save.carry.join(', ') || 'nothing'}. Saved: ${yard.keeper.last}.`;
  $('auto').className = auto ? 'now' : '';
  const back = visit.city.campBack('test-stair'), h = visit.city.clock.hour();
  $('city').textContent = `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}, day ${visit.city.clock.day() + 1}. The camp on the stair ${back ? `is empty for ${Math.ceil(back)} seconds more` : `has ${4 - visit.city.thinned('test-stair').down.length} of its four there`}. This hero ${visit.won.camps.includes('test-stair') ? 'has' : 'has not'} beaten it.`;
  if (!SIDE) return;
  const at = quests.step(SIDE.id);
  $('side-name').textContent = SIDE.name;
  $('side').textContent = at ? at.text : quests.done(SIDE.id) ? 'Over. The street stays as he left it.' : 'Not begun.';
  show('side-acts', `${at?.id}/${quests.done(SIDE.id)}`, () => (at ? ['talk', 'use', 'play', 'choose'].includes(at.goal.do) ? presses(SIDE, true) : [button('Do it', () => { acted = at.id; })] : quests.done(SIDE.id) ? [] : [button('Begin', () => { quests.start(SIDE.id); })]));
  $('side-street').textContent = (SIDE.street ?? []).map((s) => `${s.at.replaceAll('-', ' ')}: ${visit.streets.at(s.at).join(', ').replaceAll('-', ' ')}`).join('. ');
}

// (the side story has no ground here: a press stands in for being there)
const facts = yard.facts.bind(yard);
yard.facts = (dt) => { const f = facts(dt), g = quests.step(SIDE?.id ?? '')?.goal, mine = !!acted && quests.step(SIDE.id)?.id === acted; return { ...f, near: (p, r, dy) => (mine && p === g?.at) || f.near(p, r, dy), beaten: (x) => (mine && x === g?.foes) || f.beaten(x) }; };

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (auto) yard.auto(dt, ''); else yard.tick(dt, walk);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
