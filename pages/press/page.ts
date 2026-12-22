// Every kind of press the story asks for, one after the other. ?only=wind begins with that one
import { Input, type Action } from '../../src/core/input';
import { Asking, type Ask, type Heard } from '../../src/play/ask';
import { pressPicture } from '../../src/play/button';
import { handsOf } from '../../src/play/hands';
import { Wheel } from '../../src/play/wheel';
import { apart } from '../../src/life/shelf';
import { Keeper } from '../../src/zone/keeper';
import { City, Visit } from '../../src/zone/visit';

const NAMES: Record<string, [glass: string, keys: string]> = { interact: ['Use', 'E'], jump: ['Jump', 'Space'], attack: ['Cut', 'Left click'], grapple: ['Hook', 'Q'] };
const KINDS: readonly { id: string; name: string; says: string; done: string; ask: Ask; help?: number }[] = [
  { id: 'click', name: 'Click', says: 'Somebody is through the door. Click him in.', done: 'One in.', ask: { button: 'interact', say: 'Click' } },
  { id: 'knock', name: 'Knock', says: 'Knock three times, quickly.', done: 'Who is it?', ask: { button: 'interact', how: 'knock', say: 'Knock' } },
  { id: 'hold', name: 'Hold', says: 'Hold it for a second and a half. Let go, and it runs back.', done: 'It is decided.', ask: { button: 'interact', how: 'hold' } },
  { id: 'both', name: 'Hold two', says: 'Hold both at once.', done: 'Both are down.', ask: { button: 'interact', how: 'both', with: 'jump' } },
  { id: 'alone', name: 'One moves by itself', says: 'Hold your side of the lever.', done: 'The other side went down by itself, and it stays down.', ask: { button: 'interact', how: 'both', with: 'jump', alone: true } },
  { id: 'squeeze', name: 'Squeeze in time', says: 'Squeeze, wait. Squeeze when the ring closes. There is no hurry.', done: 'He breathes by himself.', ask: { button: 'interact', how: 'squeeze', say: 'Squeeze' } },
  { id: 'wind', name: 'Wind', says: 'Hold it and wind. Let go when you like: the ratchet keeps what you have won.', done: 'It is wound.', ask: { button: 'interact', how: 'wind', say: 'Wind' } },
  { id: 'two', name: 'Wind with help', says: 'Somebody has taken the other side of the crank. It goes twice as fast.', done: 'It is wound.', ask: { button: 'interact', how: 'wind', say: 'Wind' }, help: 2 },
  { id: 'wheel', name: 'Wind with both hands', says: 'The iron won\'t move for one hand.', done: 'The gate is open.', ask: { button: 'interact', how: 'wind', with: 'jump', secs: 4 } },
  { id: 'refuses', name: 'He won\'t', says: 'Press it. He hears you.', done: '', ask: { button: 'interact', say: 'Cut', refuses: true } },
];
const $ = (id: string): HTMLElement => document.getElementById(id)!, input = new Input(document.body), hands = handsOf(input);
const touch = matchMedia('(pointer: coarse)').matches;
$('about').textContent = touch ? 'A test ground. Press the round buttons.' : 'A test ground. Press the round buttons, or their keys: E, and Space for the second one.';

const picture = pressPicture({ name: (b, glass) => NAMES[b]?.[glass ? 0 : 1] ?? b, down: (b) => input.set(b as Action, true), up: (b) => input.set(b as Action, false) });
$('stand').append(picture.el);
let now = KINDS.find((k) => k.id === new URLSearchParams(location.search).get('only')) ?? KINDS[0], asking = new Asking(now.ask), wheel: Wheel | null = null, ticks = 0, told = '';
// (a wheel is held to a save of this page's own: wind half of it, open the page again, and it is half wound)
const shelf = await apart('press'), visit = new Visit(new City(shelf), shelf), keeper = new Keeper(visit);

function choose(k: (typeof KINDS)[number]): void {
  now = k; asking.stop(); told = k.says;
  wheel = k.ask.how === 'wind' ? new Wheel(visit.wheels, `press.${k.id}`, k.ask, () => keeper.soon()).start() : null;
  asking = wheel?.asking ?? new Asking(k.ask).start(); asking.help = k.help ?? 1;
  if (asking.count) told = `It is wound ${asking.count} teeth of ${asking.times}, as you left it. ${k.says}`;
  for (const b of $('list').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.id === k.id));
}
$('list').append(...KINDS.map((k) => { const b = document.createElement('button'); b.className = 'plain'; b.type = 'button'; b.dataset.id = k.id; b.textContent = k.name; b.onclick = () => { choose(k); b.blur(); }; return b; }));

// ---- the sound of it: one dry click for each thing that counts, a low one when he won't
let ctx: AudioContext | null = null;
function sound(high: number, secs: number): void {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = 'triangle'; o.frequency.setValueAtTime(high, t); o.frequency.exponentialRampToValueAtTime(high / 3, t + secs);
  g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + secs);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + secs);
}
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { ctx ??= new AudioContext(); void ctx.resume(); }, { capture: true });

let last = 0, over = 0;
function frame(t: number): void {
  over = Math.min(0.1, over + (last ? (t - last) / 1000 : 0)); last = t;
  const heard: Heard[] = [];
  for (; over >= 1 / 60; over -= 1 / 60) {
    input.update(++ticks / 60);
    const h = (wheel ?? asking).tick(hands);
    if (h) heard.push(h);
    // (here the step is over: the next time it is a new wheel)
    if (h === 'done' && wheel) delete visit.wheels[`press.${now.id}`];
    keeper.tick(1 / 60);
  }
  for (const h of heard) {
    if (h === 'refused') { sound(150, 0.12); told = `He heard you${asking.refused > 1 ? `, ${asking.refused} times` : ''}. He won't.`; } else if (h === 'done') { sound(1500, 0.09); told = now.done; } else if (h === 'soon') { sound(240, 0.06); told = 'Too soon. Let it fill.'; } else if (h === 'count') { sound(1900, 0.04); if (asking.how !== 'wind') told = `${asking.count} of ${asking.times}`; }
  }
  if ($('says').textContent !== told) $('says').textContent = told;
  picture.draw(asking, heard, touch);
  requestAnimationFrame(frame);
}
choose(now);
requestAnimationFrame(frame);
Object.assign(window, { press: { get asking() { return asking; } } });
