// Three of the full screens, and what the pause is for: who the Courier is by now, what they have, what has been, and
// the settings. The frame round them is ui/screen.ts; the map is its own.
import { expectedTier, heroHp, levelScale, tierMul } from '../combat/balance';
import { WEAPONS, type WeaponId } from '../combat/data';
import { keyName } from '../core/keys';
import type { Item, Quest } from '../quests/types';
import { ICONS, picture, type PictureId } from '../ui/icons';
import { addScreen, closeScreen } from '../ui/screen';
import { settings, settingsIn, type SettingsSheet } from '../ui/settings';
import type { Game } from './game';
import type { Pane } from './portrait';
import { EDGE, NEXT, TOP_LEVEL, type ProgressSave } from './progress';
import { LINING, POCKET } from './shop';
import { STORY, wages } from './story';
import './screens.css';

/** what the screens ask of the game beside its facts */
export interface Desk {
  /** show the Courier through this window in the page; null: the play camera again */
  stand(pane: (() => Pane) | null): void;
  /** turn them round by so much */
  turn(by: number): void;
  /** throws the kept game away; none in a test */
  again(): (() => void) | null;
}

const touch = (): boolean => document.body.classList.contains('touch');
const coins = (n: number): string => `${n} coin${n === 1 ? '' : 's'}`;

// ---------------------------------------------------------------- the character
const ARMS: Record<WeaponId, { what: string; keys: () => string; thumb: string }> = {
  jian: { what: 'Long and steady. The third cut is a thrust. A heavy strike breaks a guard.', keys: () => 'The left mouse button cuts, the right one strikes hard', thumb: 'Tap to cut, hold for a heavy strike' },
  crossbow: { what: `${WEAPONS.crossbow.mag} bolts from far away. Aim until it hums, and the bolt jumps from foe to foe.`, keys: () => `${keyName(settings.keys.holster)} takes it out`, thumb: 'The bow button takes it out' },
  butterfly: { what: 'Short and very fast. A heavy strike slips past a foe and cuts from behind.', keys: () => `${keyName(settings.keys.nextMelee)} changes blades`, thumb: 'The swap button changes blades' },
};
const ORDER: readonly WeaponId[] = ['jian', 'crossbow', 'butterfly'];
const tierOf = (p: ProgressSave): number => expectedTier(p.level) + p.edge * EDGE.tier;
/** what one plain blow of it takes off a foe, about */
const blow = (id: WeaponId, p: ProgressSave): number => Math.round(WEAPONS[id].base * tierMul(tierOf(p)) * levelScale(p.level));
/** what a level gives, in words */
export const gives = (level: number): string => {
  const arm = ORDER.find((id) => WEAPONS[id].unlock === level), health = level > 1 ? `+${heroHp(level) - heroHp(level - 1)} health, harder cuts` : '';
  return [arm ? `<b>${WEAPONS[arm].name}</b>` : '', health].filter(Boolean).join('<br>');
};

export function characterSheet(p: ProgressSave, drawn: WeaponId, thumbs: boolean): string {
  const need = NEXT[p.level - 1], share = need ? Math.round((100 * p.xp) / need) : 100;
  const levels = Array.from({ length: TOP_LEVEL }, (_, i) => i + 1).map((n) => `<li class="${n <= p.level ? 'got' : n === p.level + 1 ? 'next' : ''}"><i>${n}</i><span>${gives(n)}</span></li>`).join('');
  const arms = ORDER.map((id) => {
    const w = WEAPONS[id], got = w.unlock <= p.level;
    return `<li class="${got ? '' : 'later'}">${picture(id)}<div><h4>${w.name} <b lang="zh-Hant">${w.zh}</b></h4><p>${ARMS[id].what}</p><small>${got ? `${id === 'crossbow' ? 'A bolt' : 'A cut'} takes ${blow(id, p)}. ${thumbs ? ARMS[id].thumb : ARMS[id].keys()}.` : `Yours at level ${w.unlock}`}</small></div>${id === drawn ? '<em>In hand</em>' : ''}</li>`;
  }).join('');
  return `<section class="who"><div class="level"><b>Level ${p.level}</b><span>${need ? `${p.xp} of ${need} XP to level ${p.level + 1}` : 'The top, for now'}</span></div><div class="xp"><i style="width:${share}%"></i></div>
      <dl><div><dt>Health</dt><dd>${heroHp(p.level) + p.lining * LINING}</dd></div><div><dt>Blade</dt><dd>${p.edge ? `Edge ${p.edge}` : 'Plain'}</dd></div><div><dt>Coins</dt><dd>${p.coins}</dd></div></dl></section>
    <section><h3>Weapons</h3><ul class="arms">${arms}</ul></section>
    <section><h3>What each level gives</h3><ol class="ranks">${levels}</ol></section>`;
}

// ---------------------------------------------------------------- the bag
const CARRIED: Record<Item, readonly [PictureId, string, string]> = {
  crowbar: ['crowbar', 'Crowbar', 'Conductor Pang’s. Take it back to him.'],
  lantern: ['lantern', 'Yee’s lantern', 'Hang it up by the big goldfish.'],
  kitten: ['kitten', 'Kitten', 'Take it up to its mother.'],
  dumplings: ['dumplings', 'Nine dumplings', 'For Mr. Guo, up by the old well.'],
  shoes: ['shoes', 'One pair of shoes', 'The left for Bo, the right for Jun.'],
};
/** is Ma's parcel still to be given, and is the line she gave back still to be hung? */
const parcel = (g: Game): PictureId | null => {
  const { done, on } = g.log.save;
  if (!done.includes('the-plumb-line') && (on['the-plumb-line'] ?? 0) < 2) return 'parcel';
  return done.includes('the-plumb-line') && !done.includes('everyone-looks-up') && (on['everyone-looks-up'] ?? 0) < 4 ? 'line' : null;
};
export function bagSheet(g: Game): string {
  const p = g.progress.save, post = parcel(g);
  const slot = (pic: PictureId, name: string, what: string, count = ''): string => `<li>${picture(pic)}<div><h4>${name}${count ? ` <b>${count}</b>` : ''}</h4><p>${what}</p></div></li>`;
  const carried = [
    ...(post === 'parcel' ? [slot('parcel', 'A parcel', 'For Chief Engineer Ma. By hand.')] : post ? [slot('line', 'Ma’s plumb line', 'Hang it over the rim of the square.')] : []),
    ...g.log.save.carry.map((i) => slot(...CARRIED[i])),
  ], own = [
    p.edge ? slot('edge', 'Whetstone', `Your blade is keener: edge ${p.edge} of ${EDGE.price.length}.`) : '',
    p.lining ? slot('lining', 'Quilted lining', `Sewn into your coat: +${p.lining * LINING} health.`) : '',
    p.buns ? slot('bun', 'Hot bun', 'If you fall in a fight, it gets you up where you are.', `${p.buns} of ${POCKET}`) : '',
  ].filter(Boolean);
  return `<section class="purse">${picture('coins')}<div><b>${coins(p.coins)}</b><span>Auntie Seven sells things at her tea stall in Dragon Gate Square.</span></div></section>
    <section><h3>To deliver</h3>${carried.length ? `<ul class="things">${carried.join('')}</ul>` : '<p>Nothing. Both hands are free.</p>'}</section>
    <section><h3>Your own</h3>${own.length ? `<ul class="things">${own.join('')}</ul>` : '<p>Nothing yet but the coat, the hat and the hook.</p>'}</section>`;
}

// ---------------------------------------------------------------- the log
export function logSheet(g: Game): string {
  const { log } = g, first = log.tracked(), on = log.live().filter((l) => l.begun), done = log.save.done.flatMap((id) => log.quests.find((q) => q.id === id) ?? []);
  const won = (q: Quest): string => { const w = wages(q); return `<small>${w.xp} XP, ${coins(w.coins)}</small>`; };
  const was = (q: Quest): string => `<li><h4>${q.name}</h4><p>${STORY[q.id] ?? ''}</p>${won(q)}</li>`;
  const now = on.map(({ quest, step }) => {
    const here = quest.id === first?.quest.id, n = quest.steps.indexOf(step);
    return `<li class="${here ? 'on' : ''}"><h4>${quest.name}</h4><p>${here && g.words ? g.words : step.text}</p><div class="steps" role="img" aria-label="${n} of ${quest.steps.length} steps done">${quest.steps.map((_, i) => `<i class="${i < n ? 'done' : i === n ? 'now' : ''}"></i>`).join('')}</div>${won(quest)}${on.length < 2 ? '' : here ? '<em>Following</em>' : `<button data-quest="${quest.id}">Follow this</button>`}</li>`;
  }).join('');
  const main = done.filter((q) => q.main), sides = done.filter((q) => !q.main);
  return `<section class="now"><h3>Now</h3>${now ? `<ul>${now}</ul>` : '<p>The next street is being built. Walk where you like.</p>'}</section>
    <section class="been"><h3>The story so far</h3>${main.length ? `<ol>${main.map(was).join('')}</ol>` : '<p>You have come to Nine Dragon City with a parcel for Chief Engineer Ma. Someone here will know where her office is.</p>'}</section>
    ${sides.length ? `<section class="been sides"><h3>And on the way</h3><ul>${sides.map(was).join('')}</ul></section>` : ''}`;
}

// ---------------------------------------------------------------- into the frame
export function gameScreens(g: Game, desk: Desk): void {
  addScreen({
    id: 'character', name: 'Courier', zh: '信差', icon: ICONS.character, key: 'character',
    open(body) {
      body.innerHTML = `<div class="stand" aria-label="The Courier. Drag to turn them"></div><div class="facts">${characterSheet(g.progress.save, g.fight.fighter.weapon.id, touch())}</div>`;
      const stand = body.querySelector<HTMLElement>('.stand')!;
      let x: number | null = null;
      stand.addEventListener('pointerdown', (e) => { x = e.clientX; stand.setPointerCapture?.(e.pointerId); });
      stand.addEventListener('pointermove', (e) => { if (x !== null) { desk.turn((e.clientX - x) * 0.011); x = e.clientX; } });
      for (const end of ['pointerup', 'pointercancel'] as const) stand.addEventListener(end, () => { x = null; });
      desk.stand(() => stand.getBoundingClientRect());
    },
    close() { desk.stand(null); },
    press(e) { const by = e.code === 'ArrowLeft' ? -1 : e.code === 'ArrowRight' ? 1 : 0; if (by) desk.turn(by * 0.2); return !!by; },
  });
  addScreen({ id: 'bag', name: 'Bag', zh: '行囊', icon: ICONS.bag, key: 'bag', open(body) { body.innerHTML = bagSheet(g); } });
  addScreen({
    id: 'log', name: 'Log', zh: '日誌', icon: ICONS.log, key: 'log',
    open(body) {
      const draw = (): void => { body.innerHTML = logSheet(g); };
      draw();
      body.addEventListener('click', (e) => { const id = (e.target as HTMLElement).dataset.quest; if (id) { g.log.track(id); draw(); } });
    },
  });
  let sheet: SettingsSheet | null = null;
  addScreen({
    id: 'settings', name: 'Settings', zh: '設定', icon: ICONS.settings,
    open(body) {
      body.innerHTML = '<div class="game"><button data-do="out">Get me out of here</button><button data-do="again">Start again from the beginning</button><p role="status">Stuck in a corner? The first button puts you back on the street.</p></div><div></div>';
      sheet = settingsIn(body.lastElementChild as HTMLElement);
      const say = body.querySelector('.game p')!, again = body.querySelector<HTMLElement>('[data-do=again]')!;
      let sure = false;
      again.style.display = desk.again() ? '' : 'none';
      body.querySelector('[data-do=out]')!.addEventListener('click', () => { if (g.getOut()) closeScreen(); else say.textContent = 'Not in the middle of a fight. Wait a few seconds.'; });
      // (asked twice: it cannot be taken back)
      again.addEventListener('click', () => {
        if (sure) { desk.again()?.(); return; }
        sure = true; again.textContent = 'Yes, forget this game'; again.classList.add('sure'); say.textContent = 'This forgets your level, coins and quests.';
      });
    },
    close() { sheet = null; },
    press: (e) => sheet?.press(e) ?? false,
  });
}
