import { CardTable, type Hand } from '../../src/life/cards';
import { GAMES, House, type No } from '../../src/life/house';
import { DISHES, eat, helped, priceOf } from '../../src/life/meal';
import { Race, type RaceData } from '../../src/life/race';
import mealPart from '../../src/zone/parts/meal';
import nightPart from '../../src/zone/parts/night';
import racesPart from '../../src/zone/parts/races';
import { browser } from '../../src/zone/saves';
import { City, Visit } from '../../src/zone/visit';
import { Keeper } from '../../src/zone/keeper';

const store = browser();
// (what the browser lost when it was killed is put back first)
await store?.caughtUp();
const shelf = store && { getItem: (k: string) => store.getItem(`life-test.${k}`), setItem: (k: string, v: string) => store.setItem(`life-test.${k}`, v), removeItem: (k: string) => store.removeItem(`life-test.${k}`) };
const city = new City(shelf), visit = new Visit(city, shelf), keeper = new Keeper(visit), him = visit.earner.person;
if (visit.file.isNew) { him.level = 6; him.coins = 1000; }
const night = visit.file.hero.get(nightPart), meal = visit.file.hero.get(mealPart), races = visit.file.hero.get(racesPart);
const house = new House(night, visit.earner, city.clock), cards = new CardTable(house, { bluffs: 0.5, shows: 0.8, alsoTrue: 0.1 });

const $ = <T extends Element = HTMLElement>(id: string): T => document.getElementById(id) as unknown as T;
const button = (text: string, act: () => void): HTMLButtonElement => { const b = document.createElement('button'); b.textContent = text; b.onclick = () => { act(); keeper.soon(); }; return b; };
const stake = (): number => Number($<HTMLInputElement>('stake').value);
const NO: Record<No, string> = {
  short: 'Come back with more in your purse.', 'lost enough': 'That is enough for tonight, says the house. Come back tomorrow.',
  'won enough': 'The house has no more to lose tonight.', 'too much': 'The house does not take that stake.', 'a hand is open': 'Finish the hand of cards first.',
};
const came = (n: number): string => (n > 0 ? `You win ${n}.` : n < 0 ? `You lose ${-n}.` : 'Nobody wins.');

const says: Record<string, (t: never) => string> = { dice: (t: number[]) => `${t.join(', ')}: ${t.reduce((a, b) => a + b)}.`, beads: (t: { heap: number; left: number }) => `${t.heap} beads, and ${t.left} left.` };
for (const [id, tell] of Object.entries(says)) {
  const g = GAMES.get(id)!;
  $(id).append(...g.picks.map((p) => button(p.replaceAll('-', ' '), () => { const r = house.bet(g, p, stake()); $(`${id}-says`).textContent = typeof r === 'string' ? NO[r] : `${tell(r.thrown as never)} ${came(r.net)}`; })));
}

const face = (h: Hand): string => [...h].sort((a, b) => b % 13 - a % 13).map((c) => { const s = Math.floor(c / 13); return `<span class="${s === 1 || s === 2 ? 'red' : ''}">${['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'][c % 13]}${'♠♥♦♣'[s]}</span>`; }).join(' ');
function sit(): void {
  const d = cards.dealt;
  $('mine').innerHTML = d ? face(d.mine) : '';
  if (d) $('cards-says').textContent = d.raise ? `She raises by ${cards.stake}.${d.habit ? ' She taps her cup.' : ''}` : 'She lets it stand.';
  const end = (how: 'fold' | 'stay') => () => { const was = cards.dealt!, net = cards.end(how); sit(); $('cards-says').innerHTML = how === 'fold' ? came(net) : `She had ${face(was.theirs)}. ${came(net)}`; };
  $('cards').replaceChildren(...(d ? [button(d.raise ? 'Meet it' : 'Turn the cards', end('stay')), button('Fold', end('fold'))] : [button('Deal', () => { const no = cards.sit(stake()); if (no) $('cards-says').textContent = NO[no]; else sit(); })]));
}
sit();

const ROOFS: RaceData = { id: 'test-roofs', name: 'Roofs', kind: 'roof', gates: [5, 45, 85, 125].map((x) => ({ at: { x, y: 0, z: 0 }, r: 2 })), legs: [{ gap: 0, slip: 0 }, { gap: 0, slip: 0 }, { gap: 0, slip: 0 }], rival: { who: 'the other', at: [5, 10, 15] } };
let race: Race | null = null, x = 5, running = false;
$('go').onclick = () => { race = new Race(ROOFS, races, visit.earner, city.clock); x = 5; $('race-says').textContent = ''; };
$('run').onpointerdown = () => { running = true; };
addEventListener('pointerup', () => { running = false; });

$('food').append(...Object.entries(DISHES).map(([id, d]) => button(`${d.name}, ${priceOf(id, him.level)}`, () => { if (!eat(id, meal, visit.earner)) $('food-says').textContent = 'Not enough coins.'; })));
const WORDS = { health: 'health', breath: 'breath', hits: 'hard hits', found: 'things found' } as const;

let last = performance.now();
function frame(now: number): void {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  city.tick(dt); him.played += dt;
  if (race && !race.over) {
    if (running) x += 8.6 * dt;
    race.tick(dt, { x, y: 0, z: 0 });
    const o = race.over as Race['over'];
    if (o) { $('race-says').textContent = `${o.won ? 'You are first' : 'The other one is first'}, in ${o.time.toFixed(1)} s.${o.best ? ' Your best yet.' : ''}${o.coins ? ` ${o.coins} coins.` : ''}`; keeper.soon(); }
  }
  $<SVGElement>('race').innerHTML = `${ROOFS.gates.map((g) => `<path d="M${g.at.x} 2V10" stroke="#5d6873" stroke-width=".4"/>`).join('')}<circle cx="${race ? race.rival().x : 5}" cy="4" r="1.6" fill="#a9a499"/><circle cx="${x}" cy="8" r="1.6" fill="#ff5a3c"/>`;
  const no = house.no(), h = city.clock.hour();
  $('purse').textContent = `${him.coins} coins. ${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}. ${no ? NO[no] : `He came with ${night.came}, and may stake up to ${house.most()}.`}`;
  const help = Object.entries(helped(meal, him.played)).filter(([, v]) => v > 0).map(([k, v]) => `${Math.round(v * 100)}% more ${WORDS[k as keyof typeof WORDS]}`);
  if (help.length) $('food-says').textContent = `${DISHES[meal.dish!].name}: ${help.join(', ')}, for ${Math.ceil((meal.until - him.played) / 60)} minutes.`;
  keeper.tick(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
