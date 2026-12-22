// Can he tell what he hears with his eyes shut (row S8)? Ten sounds out of all there are, no two of a kind, and the count at the end.
import { takes } from '../../src/sound/book';
import { FLOORS, Sounds } from '../../src/sound/play';

const $ = (id: string): HTMLElement => document.getElementById(id)!;
let ctx: AudioContext | null = null, sounds: Sounds | null = null, now: AudioBufferSourceNode[] = [], turn = 0;
/** the sound may only start at a press */
function sound(): Sounds { ctx ??= new AudioContext({ latencyHint: 'interactive' }); void ctx.resume(); return (sounds ??= new Sounds(ctx, ctx.destination)); }

/** its name, and what is played: name and seconds from the start */
type Kind = readonly [name: string, plays: readonly (readonly [string, number])[]];
const walk = (floor: string): Kind['1'] => [0, 0.52, 1.05, 1.56, 2.1].map((t) => [`step-${floor}`, t] as const);
const KINDS: readonly Kind[] = ([
  ...FLOORS.map((f) => [{ stone: 'Steps on stone', wood: 'Steps on wood', metal: 'Steps on metal', tile: 'Steps on tiles', water: 'Steps in water', dirt: 'Steps on gravel' }[f], walk(f)] as const),
  ['A hard landing', [['land-stone', 0]]],
  ['The hook', [['hook-throw', 0], ['hook-bite', 0.45], ['hook-reel', 0.62]]],
  ['An umbrella opens', [['umbrella-open', 0]]],
  ['Gliding on the wind', [['umbrella-glide', 0]]],
  ['A train goes by', [['train-pass', 0]]],
  ['Riding in a train', [['train-inside', 0]]],
  ['A lift', [['lift-run', 0], ['lift-stop', 5]]],
  ['A wooden door', [['door-wood', 0]]],
  ['A shutter', [['door-shutter', 0]]],
  ['A steel door', [['door-steel', 0]]],
  ['A menu', [['menu-move', 0], ['menu-move', 0.3], ['menu-move', 0.6], ['menu-pick', 1.1]]],
  ['A wall falls', [['wall-crack', 0], ['wall-fall', 0.9]]],
  ['A tower falls', [['tower-fall', 0]]],
] as Kind[]).filter(([, plays]) => plays.every(([n]) => takes('effects', n).length));

function hush(): void { turn++; for (const s of now) try { s.stop(); } catch { /* it had not begun */ } now = []; }
async function hear([, plays]: Kind): Promise<void> {
  hush();
  const mine = turn, s = sound();
  await s.ready(...new Set(plays.map(([n]) => n)));
  if (mine !== turn) return;
  for (const [n, wait] of plays) { const source = await s.play(n, { wait: wait + 0.05 }); if (source) { if (mine === turn) now.push(source); else source.stop(); } }
}
function button(text: string, press: (b: HTMLButtonElement) => void): HTMLButtonElement { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = () => press(b); return b; }

const ROUNDS = 10, play = $('play') as HTMLButtonElement, names = $('names'), told = $('told'), count = $('count');
let order: Kind[] = [], at = -1, right = 0, asked = false;
const missed: string[] = [];
function next(): void {
  if (++at >= Math.min(ROUNDS, order.length)) { play.textContent = 'Again'; at = -1; names.hidden = true; count.textContent = ''; told.textContent = `${right} of ${Math.min(ROUNDS, order.length)}.${missed.length ? ` Missed: ${missed.join('; ')}.` : ' Every one.'}`; return; }
  asked = true; play.textContent = 'Hear it again'; count.textContent = `${at + 1} of ${Math.min(ROUNDS, order.length)}`;
  void hear(order[at]);
}
play.onclick = () => {
  if (at >= 0) { void hear(order[at]); return; }
  order = [...KINDS]; for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  right = 0; missed.length = 0; told.textContent = ''; names.hidden = false; next();
};
for (const kind of KINDS) {
  names.append(button(kind[0], () => {
    if (!asked) return;
    asked = false; const it = order[at][0];
    if (it === kind[0]) { right++; told.textContent = 'Right.'; } else { missed.push(`${it} (you said ${kind[0].toLowerCase()})`); told.textContent = `It was: ${it.toLowerCase()}.`; }
    setTimeout(next, 900);
  }));
}
const all = document.createElement('div'); all.className = 'row'; all.append(...KINDS.map((k) => button(k[0], () => void hear(k)))); $('all').append(all);
Object.assign(window, { __ears: { kinds: KINDS.map(([n]) => n) } });
