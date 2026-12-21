// Four of the full screens, and what the pause is for: who the Courier is by now, what they have, what they can do, what
// has been, and the settings. The frame round them is ui/screen.ts; the map is its own.
import { callBack, calls, readCall, unread, unreadCount } from '../chapter/calls';
import type { District } from '../ground/atlas';
import { callSheet } from './call-sheet';
import { SKILLS } from '../combat/skills';
import { heroHp } from '../combat/balance';
import { RULES, WEAPONS, WEAPON_ORDER, weaponAt, weaponLevel, type WeaponId } from '../combat/data';
import { keyName } from '../core/keys';
import type { Item, Quest } from '../quests/types';
import { deed, ICONS, picture, type DeedId, type PictureId } from '../ui/icons';
import { addScreen, closeScreen, openScreen } from '../ui/screen';
import { settings, settingsIn, type SettingsSheet } from '../ui/settings';
import { skillsOf, type Skilled } from './desk-hud';
import type { Game } from './game';
import { actions, bagFilters, byId, card, claimSheet, gridSheet, slotsSheet, sorted, type Filter } from './bag';
import { bestiarySheet } from './bestiary-sheet';
import type { Pane } from './portrait';
import { newGear, perkOf, ROOM, slotOf, titleOf, type Gear } from './items';
import { EDGE, NEXT, TOP_LEVEL, type ProgressSave } from './progress';
import { LINING, POCKET } from './shop';
import { STORY } from './story';
import { replay, retell, streetLog } from '../chapter/ledger';
import { earnings, followWork, jobEntry, onTheWay } from './errands';
import { blow, totals } from './loadout';
import './screens.css';
import './outfit.css';
import { bookSheet, leaf, masthead } from './delivery-book';
import { openFinds } from './find-book';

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
const meleeKey = () => `${keyName(settings.keys.nextMelee)} changes melee weapons`;
const rangedKey = () => `${keyName(settings.keys.nextRanged)} changes ranged weapons`;
const ARMS: Record<WeaponId, { icon: PictureId; what: string; keys: () => string; thumb: string }> = {
  jian: { icon: 'jian', what: 'Long and steady. The third cut is a thrust. A heavy strike breaks a guard.', keys: () => 'The left mouse button cuts, the right one strikes hard', thumb: 'Tap to cut, hold for a heavy strike' },
  crossbow: { icon: 'crossbow', what: `${WEAPONS.crossbow.mag} bolts from far away. Aim until it hums, and the bolt jumps from foe to foe.`, keys: () => `${keyName(settings.keys.holster)} takes it out`, thumb: 'The bow button takes it out' },
  butterfly: { icon: 'butterfly', what: 'Short and very fast. A heavy strike slips past a foe and cuts from behind.', keys: meleeKey, thumb: 'The swap button changes blades' },
  guandao: { icon: 'rail-jian', what: 'Thrust from beyond sword reach. A heavy sweep scatters foes if there is room to swing.', keys: meleeKey, thumb: 'Tap Swap with a blade drawn' },
  firework: { icon: 'crossbow', what: 'Lob a shell into a group. Aim until the shell charges for a wider blast.', keys: rangedKey, thumb: 'Tap Swap ranged with a ranged weapon drawn' },
  'rail-rifle': { icon: 'visor-bow', what: 'Pick off distant targets. A charged shot can hit two foes in line.', keys: rangedKey, thumb: 'Tap Swap ranged with a ranged weapon drawn' },
};
/** what a level gives, in words */
export const gives = (level: number, stack = false): string => {
  const arm = weaponAt(level, stack), health = level > 1 ? `+${heroHp(level) - heroHp(level - 1)} health, harder cuts` : '';
  const skill = Object.values(SKILLS).find((x) => x.level === level);
  return [skill?.name, arm ? `<b>${WEAPONS[arm].name}</b>` : '', health].filter(Boolean).join('<br>');
};

export function characterSheet(p: ProgressSave, drawn: WeaponId, thumbs: boolean, gear: Gear = newGear(), stack = false): string {
  const need = NEXT[p.level - 1], share = need ? Math.round((100 * p.xp) / need) : 100;
  const levels = Array.from({ length: TOP_LEVEL }, (_, i) => i + 1).map((n) => `<li class="${n <= p.level ? 'got' : n === p.level + 1 ? 'next' : ''}"><i>${n}</i><span>${gives(n, stack)}</span></li>`).join('');
  const arms = WEAPON_ORDER.filter((id) => Number.isFinite(weaponLevel(id, stack))).map((id) => {
    const w = WEAPONS[id], unlock = weaponLevel(id, stack), got = unlock <= p.level, a = ARMS[id];
    const hit = w.kind === 'ranged' ? id === 'crossbow' ? 'A bolt' : 'A shot' : 'A cut';
    return `<li class="${got ? '' : 'later'}">${picture(a.icon)}<div><h4>${w.name} <b lang="zh-Hant">${w.zh}</b></h4><p>${a.what}</p><small>${got ? `${hit} takes ${blow(id, p, gear)}. ${thumbs ? a.thumb : a.keys()}.` : `Yours at level ${unlock}`}</small></div>${id === drawn ? '<em>In hand</em>' : ''}</li>`;
  }).join('');
  const t = totals(p,gear);
  const perks = Object.values(gear.worn).filter(item=>item&&perkOf(item)).map(item=>
    `<li><b>${titleOf(item)}</b> · ${perkOf(item)}</li>`).join('');
  const standing = need ? `${p.xp} of ${need} XP to level ${p.level+1}` :
    p.bankedXp ? `Level cap &nbsp;·&nbsp; ${p.bankedXp} XP banked` : 'Level cap';
  return `<section class="who">
      <div class="record">Nine Dragon Couriers <span lang="zh-Hant">信差</span></div>
      <div class="level"><b>Level ${p.level}</b><span>${standing}</span></div><div class="xp"><i style="width:${share}%"></i></div>
      <dl><div><dt>Max health</dt><dd>${t.health}</dd></div><div><dt>Vibro-jian</dt><dd>${t.blade}</dd></div><div><dt>Crossbow</dt><dd>${t.bow}</dd></div>
        <div><dt>Critical chance</dt><dd>${t.critical}%</dd></div><div><dt>Stamina / hit</dt><dd>${t.breath}</dd></div><div><dt>Coins</dt><dd>${p.coins}</dd></div></dl>
      ${perks?`<ul class="wear-perks">${perks}</ul>`:''}
    </section>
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
const stand = () => `<div class="stand" aria-label="The Courier. Drag to turn them"><span class="turn-hint" aria-hidden="true">↔ &nbsp; Drag to turn</span></div>`;
function delivery(g: Game): [string,string] {
  const { log } = g;
  if (log.flag('order-broadcast') || log.isDone('forty-thousand')) return ['Ma’s order', 'Broadcast from the last train. The city heard every word.'];
  if (log.flag('order-copied')) return ['Copy of Ma’s order', 'Ling made a copy. Get it to the train transmitter.'];
  if (log.flag('ma-confessed')) return ['The open case', 'Ma opened the cuff. Keep the order safe while Ling copies it.'];
  if (log.flag('shot')) return ['The case', 'Locked to your pulse. It burns the contents if your heart stops.'];
  return ['The case', 'Hand delivery to Qiao. Get a signature.'];
}
export function bagSheet(g: Game, picked: number | null = null, confirming = false, filter: Filter = 'all'): string {
  const p = g.progress.save, { gear } = g.save, post = parcel(g), on = byId(gear, picked);
  const slot = (pic: PictureId, name: string, what: string, count = ''): string => `<li>${picture(pic)}<div><h4>${name}${count ? ` <b>${count}</b>` : ''}</h4><p>${what}</p></div></li>`;
  const carried = [
    ...(g.chapter ? [slot('parcel', ...delivery(g))]
      : post === 'parcel' ? [slot('parcel', 'A parcel', 'For Chief Engineer Ma. By hand.')] : post ? [slot('line', 'Ma’s plumb line', 'Hang it over the rim of the square.')] : []),
    ...g.log.save.carry.map((i) => slot(...CARRIED[i])),
  ], own = [
    p.edge ? slot('edge', 'Whetstone', `Your blade is keener: edge ${p.edge} of ${EDGE.price.length}.`) : '',
    p.lining ? slot('lining', 'Quilted lining', `Sewn into your coat: +${p.lining * LINING} health.`) : '',
    p.buns ? slot('bun', 'Hot bun', 'If you fall in a fight, it gets you up where you are.', `${p.buns} of ${POCKET}`) : '',
  ].filter(Boolean);
  const weapon = g.fight.fighter.weapon.id;
  const items = gear.bag.length ? bagFilters(filter) + gridSheet(gear,p.level,picked,filter,p,weapon)
    : '<p class="empty">Your bag is empty. Check a workshop or pick up gear after a fight.</p>';
  const details = on ? card(on, gear, p.level, actions(on,gear,confirming), p, weapon) :
    '<div class="no-pick"><b>Equipment</b><p>Select a piece of gear to see how it changes your stats.</p></div>';
  return `${stand()}${slotsSheet(gear,p.level,picked)}
    <div class="pack">
      <div class="purse"><span>${picture('coins')}<b>${coins(p.coins)}</b></span><span>${picture('parts')}<b>${gear.parts} parts</b></span></div>
      <div class="capacity"><b>Bag</b><span>${gear.bag.length} / ${ROOM}</span></div>
      ${claimSheet(gear,p.level,picked,p,weapon)}${items}
      ${carried.length ? `<section><h3>${g.chapter ? 'Delivery record' : 'To deliver'}</h3><ul class="things">${carried.join('')}</ul></section>` : ''}${own.length ? `<section><h3>Your own</h3><ul class="things">${own.join('')}</ul></section>` : ''}</div>
    <div class="side">${details}</div>`;
}

// ---------------------------------------------------------------- what they can do
interface Can { pic: DeedId; name: string; level: number; what: string; keys: () => string; thumb: string }
const key = (d: keyof typeof settings.keys) => (): string => keyName(settings.keys[d]);
const times = (n: number): string => `${Math.round((n - 1) * 100)}%`;
const CAN: readonly Can[] = [
  { pic: 'cut', name: 'Cut', level: 1, what: 'Three in a row, and the third is the hardest.', keys: () => 'Left mouse', thumb: 'Tap the red button' },
  { pic: 'heavy', name: 'Heavy strike', level: 1, what: 'Slow, and it breaks a guard.', keys: () => 'Right mouse', thumb: 'Hold the red button' },
  { pic: 'chase', name: 'Launch', level: 1, what: 'Hold a jian cut to lift an unarmoured foe. Cut to chase, then cut again to slam.', keys: () => 'Hold left mouse or press forward and right mouse', thumb: 'Hold Cut, release and tap twice' },
  { pic: 'parry', name: 'Parry', level: 1, what: 'Turn a normal blow aside just before contact. Cut to counter. Dodge a heavy attack.', keys: key('parry'), thumb: 'Tap Parry just before contact' },
  { pic: 'throw', name: 'Throw', level: 1, what: 'Hook a staggered foe up close and steer the throw into a wall. A broken foe can also be finished with Cut.', keys: key('grapple'), thumb: 'Steer and tap Throw' },
  { pic: 'dodge', name: 'Dodge', level: 1, what: `Go just before a blow lands: you get your breath back, and your next cut is ${times(RULES.slipMul)} harder.`, keys: key('dodge'), thumb: 'The running figure' },
  { pic: 'jump', name: 'Jump', level: 1, what: 'Press again in the air for a second jump, and hold to glide.', keys: key('jump'), thumb: 'The arrows up' },
  { pic: 'grapple', name: 'Hook', level: 1, what: 'Up to a hook in the wall, or it pulls a foe to you. A heavy one stays, and you go to him.', keys: key('grapple'), thumb: 'The hook, when it is lit' },
  { pic: 'blade', name: 'Drop strike', level: 1, what: 'Cut as you fall on somebody. The further you fall, the harder it lands.', keys: () => 'Left mouse, in the air', thumb: 'The red button, in the air' },
  { pic: 'bow', name: WEAPONS.crossbow.name, level: WEAPONS.crossbow.unlock, what: 'Aim until it hums, and the bolt jumps from foe to foe.', keys: key('holster'), thumb: 'The bow' },
  { pic: 'swap', name: WEAPONS.butterfly.name, level: WEAPONS.butterfly.unlock, what: 'A heavy strike slips past a foe and cuts from behind.', keys: key('nextMelee'), thumb: 'The two arrows' },
];
export function skillsSheet(level: number, skilled: Skilled, thumbs: boolean, stack = false): string {
  const row = (pic: DeedId, name: string, what: string, how: string, later: number): string => `<li class="${later ? 'later' : ''}"><span class="tile">${deed(pic)}</span><div><h4>${name}</h4><p>${what}</p><small>${later ? `Yours at level ${later}` : how}</small></div></li>`;
  const won = [...(skilled.skills ?? []), ...(skilled.ultimate ? [skilled.ultimate] : [])], pics = new Map(skillsOf(skilled).map((s) => [s.id, s.icon]));
  const own = won.map((s) => row(pics.get(s.id)!, s.name, s.what ?? '', thumbs ? 'Hold the weapon button and slide to this technique' : keyName((settings.keys as Record<string, string>)[s.deed] ?? ''), (s.level ?? 1) > level ? s.level! : 0)).join('');
  const basics = CAN.map((c) => {
    const unlock = c.name === WEAPONS.butterfly.name ? weaponLevel('butterfly', stack) : c.level;
    return row(c.pic, c.name, c.what, thumbs ? c.thumb : c.keys(), unlock > level ? unlock : 0);
  }).join('');
  return `${own ? `<section><h3>Skills</h3><ul class="can">${own}</ul></section>` : ''}<section><h3>What you can do</h3><ul class="can">${basics}</ul></section>`;
}

// ---------------------------------------------------------------- the log
export function logSheet(g: Game): string {
  const { log } = g, first = log.tracked(), on = log.live().filter((l) => l.begun), done = log.save.done.flatMap((id) => log.quests.find((q) => q.id === id) ?? []);
  const won = (q: Quest): string => earnings(g,q);
  const following = g.chapter && !!g.directions.work;
  const pinned = g.chapter && !!g.directions.active;
  const was = (q: Quest): string => `<li><h4>${q.name}</h4><p>${g.chapter ? retell(g.chapter, q.id) : STORY[q.id] ?? ''}</p>${won(q)}</li>`;
  if (g.chapter && first) on.sort((a,b) => Number(b.quest === first.quest) - Number(a.quest === first.quest));
  const now = on.map(({ quest, step }) => {
    const here = quest.id === first?.quest.id && !following, n = quest.steps.indexOf(step);
    const action = here && !pinned ? '<em>Following</em>' : first?.quest.alone && !here ? '<em>After the last train</em>'
      : `<button data-quest="${quest.id}">${here ? 'Resume quest' : 'Follow this'}</button>`;
    const label = g.chapter ? `<span class="issue">${quest.main ? 'Story' : 'Side quest'} · Level ${quest.level} · ${n + 1} / ${quest.steps.length}</span>` : '';

    return `<li class="${here ? 'on' : ''}">${label}<h4>${quest.name}</h4><p>${here && g.words ? g.words : step.text}</p><div class="steps" role="img" aria-label="${n} of ${quest.steps.length} steps done">${quest.steps.map((_, i) => `<i class="${i < n ? 'done' : i === n ? 'now' : ''}"></i>`).join('')}</div>${won(quest)}${g.chapter || on.length > 1 ? action : ''}</li>`;
  }).join('');
  const main = done.filter((q) => q.main), sides = done.filter((q) => !q.main);
  if (g.chapter) {
    const c = g.chapter, tomorrow = log.flag('day-off'), free = log.isDone('forty-thousand');
    const list = following ? jobEntry(g) + now : now + jobEntry(g);
    const idle = free
      ? '<p>The last train has gone. The six streets are still open. Pick up a job at a work board or follow a trail from your map.</p>'
      : '<p>The streets are open. Follow a marker on your map to pick up the thread.</p>';
    return `<div class="ledger-split"><div>${masthead(c)}${onTheWay(g)}
      <section class="now"><h3>${free && !list ? 'After the last train' : 'On the street'}</h3>${list ? `<ul>${list}</ul>` : idle}</section>
      <section class="been"><h3>The story so far</h3>${main.length ? `<ol>${main.map(was).reverse().join('')}</ol>` : log.flag('shot')
        ? '<p>The case is locked to your wrist. Get out of the noodle house.</p>'
        : '<p>You and Shan have a case for Qiao. He’s waiting at a table in the noodle house.</p>'}</section>
      ${sides.length ? `<section class="been sides"><h3>And on the way</h3><ul>${sides.map(was).reverse().join('')}</ul></section>` : ''}</div>
      <aside><button class="pocket-book" data-journal="book" aria-label="Open the delivery book">${leaf(c)}<span>${tomorrow ? 'Tomorrow’s page' : 'Today’s delivery'} &nbsp; ↗</span></button>${streetLog(c)}</aside></div>`;
  }
  return `<section class="now"><h3>Now</h3>${now ? `<ul>${now}</ul>` : '<p>The next street is being built. Walk where you like.</p>'}</section>
    <section class="been"><h3>The story so far</h3>${main.length ? `<ol>${main.map(was).join('')}</ol>` : '<p>You have come to Nine Dragon City with a parcel for Chief Engineer Ma. Someone here will know where her office is.</p>'}</section>
    ${sides.length ? `<section class="been sides"><h3>And on the way</h3><ul>${sides.map(was).join('')}</ul></section>` : ''}`;
}

// ---------------------------------------------------------------- into the frame
export function gameScreens(g: Game, desk: Desk): void {
  /** the thing the bag's card is about */
  let look: number | null = null;
  /** the Courier stands in the middle of the page, and a finger or the mouse turns them round */
  const standing = (body: HTMLElement): void => {
    const stand = body.querySelector<HTMLElement>('.stand')!;
    let x: number | null = null;
    stand.addEventListener('pointerdown', (e) => { x = e.clientX; stand.setPointerCapture?.(e.pointerId); });
    stand.addEventListener('pointermove', (e) => { if (x !== null) { desk.turn((e.clientX - x) * 0.011); x = e.clientX; } });
    for (const end of ['pointerup', 'pointercancel'] as const) stand.addEventListener(end, () => { x = null; });
    desk.stand(() => stand.getBoundingClientRect());
  };
  const turned = (e: KeyboardEvent): boolean => { const by = e.code === 'ArrowLeft' ? -1 : e.code === 'ArrowRight' ? 1 : 0; if (by) desk.turn(by * 0.2); return !!by; };
  addScreen({
    id: 'character', name: 'Courier', zh: '信差', icon: ICONS.character, key: 'character',
    open(body) {
      body.classList.add('world');
      const fighter = g.fight.fighter;
      body.innerHTML = `${stand()}${slotsSheet(g.save.gear, g.progress.save.level)}<div class="facts">${characterSheet(g.progress.save, fighter.weapon.id, touch(), g.save.gear, fighter.stackKit)}</div>`;
      body.querySelector('.slots')!.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-thing]'); if (b) { look = Number(b.dataset.thing); openScreen('bag'); } });
      standing(body);
    },
    close() { desk.stand(null); },
    press: turned,
  });
  addScreen({
    id: 'bag', name: 'Bag', zh: '行囊', icon: ICONS.bag, key: 'bag',
    open(body) {
      body.classList.add('world');
      const { gear } = g.save;
      let confirming = false;
      let filter: Filter = 'all', tapped: number|null = null;
      const first = (): number | null => gear.claimBox.find(i=>filter==='all'||filter===slotOf(i))?.id
        ?? sorted(gear,g.progress.save.level).find(i=>filter==='all'||filter===slotOf(i))?.id
        ?? (filter==='all' ? Object.values(gear.worn)[0]?.id : gear.worn[filter]?.id) ?? null;
      if (!byId(gear,look)) look=first();
      const draw = (): void => {
        const top = body.querySelector('.pack')?.scrollTop ?? 0;
        body.innerHTML = bagSheet(g,look,confirming,filter);
        body.querySelector('.pack')!.scrollTop=top;
        standing(body);
      };
      const wear = (id: number): void => { if (g.wear(id)) draw(); };
      draw();
      // (a second tap on the same thing puts it on, as in every other bag there is)
      body.addEventListener('click', (e) => {
        const t = (e.target as Element).closest<HTMLElement>('button');
        if (t?.dataset.filter) {
          filter = t.dataset.filter as Filter;
          tapped = null;
          confirming = false;
          look = first();
          draw();
          if (!touch()) body.querySelector<HTMLElement>('[data-filter][aria-pressed="true"]')?.focus({preventScroll:true});
          return;
        }
        if (look !== null && t?.dataset.do) {
          tapped = null;
          if (t.dataset.do === 'ask-recycle') { confirming = true; draw(); return; }
          const selected = look;
          if (t.dataset.do === 'recycle' && confirming && g.recycle(selected)) look = first();
          confirming = false;
          if (t.dataset.do === 'claim') g.claim(selected);
          if (t.dataset.do === 'wear') wear(selected);
          else draw();
          return;
        }
        if (!t?.dataset.thing) return;
        confirming = false;
        const id = Number(t.dataset.thing);
        if (tapped === id && id === look && gear.bag.some(i => i.id === id)) { tapped=null; wear(id); return; }
        if (t.closest('.slots, .claims') && filter!=='all' && slotOf(byId(gear,id)!)!==filter) filter='all';
        tapped = id; look = id; draw();
        if (!touch()) body.querySelector<HTMLElement>(`[data-thing="${id}"]`)?.focus();
      });
    },
    close() { look = null; desk.stand(null); },
    press: turned,
  });
  addScreen({
    id: 'log', name: 'Log', zh: '日誌', icon: ICONS.log, key: 'log',
    open(body, start) {
      let page = start ?? 'log', caller: District | undefined, foe: string | null = null;
      const draw = (): void => {
        const listY = body.querySelector('.foe-index')?.scrollTop ?? 0;
        if (page === 'calls' && g.chapter) {
          caller ??= calls(g).find(d => unread(g,d)) ?? calls(g)[0];
          if (caller) readCall(g,caller);
        }
        const count = g.chapter && unreadCount(g);
        const tab = (id: string, name: string) => `<button data-journal="${id}" aria-pressed="${page === id}">${name}</button>`;
        const finds = g.chapter && g.chapter.finds.collected > 0;
        const tabs = g.bestiary || g.chapter
          ? `<div class="journal-nav" role="group" aria-label="Journal pages">${tab('log','Log')}${g.chapter ? tab('book', finds ? '<span>Delivery </span>book' : 'Delivery book') : ''}${g.chapter ? tab('calls','Radio' + (count ? ' · ' + count : '')) : ''}${finds ? tab('finds','Finds') : ''}${g.bestiary ? tab('bestiary','Bestiary') : ''}</div>` : '';
        const content = page === 'calls' && caller ? callSheet(g,caller)
          : page === 'bestiary' && g.bestiary ? bestiarySheet(g.bestiary.entries, foe)
          : page === 'finds' && finds ? '<section class="find-book" aria-label="Found objects"></section>'
          : page === 'book' && g.chapter ? bookSheet(g.chapter) : logSheet(g);
        body.innerHTML = g.chapter ? `<div class="ledger">${tabs}${content}</div>` : tabs + content;
        const book = body.querySelector<HTMLElement>('.find-book');
        if (book) openFinds(book, g.log.save.flags);
        const list = body.querySelector('.foe-index');
        if (list) list.scrollTop = listY;
        const station = body.querySelector<HTMLElement>('.callers [aria-pressed=true]');
        if (station) {
          const band = station.parentElement!;
          band.scrollLeft = station.offsetLeft + (station.offsetWidth - band.clientWidth) / 2;
          band.scrollTop = station.offsetTop + (station.offsetHeight - band.clientHeight) / 2;
        }
      };
      draw();
      body.addEventListener('click', (e) => {
        const button = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
        if (!button) return;
        const { quest, tape, journal, enemy, answer } = button.dataset;
        if (button.dataset.caller) {
          caller = button.dataset.caller as District;
          draw();
          body.scrollTop = 0;
          if (!touch()) body.querySelector<HTMLButtonElement>('.callers [aria-pressed=true]')?.focus();
        }
        if (caller && (answer === 'radio' || answer === 'board' || answer === 'listen')) {
          closeScreen();
          callBack(g,caller,answer === 'listen' ? undefined : answer);
          return;
        }
        if (journal) {
          page = journal;
          draw();
          body.scrollTop = 0;
          if (!touch()) body.querySelector<HTMLButtonElement>(`[data-journal="${journal}"]`)?.focus();
        }
        if (enemy) {
          foe = enemy;
          draw();
          if (!touch()) body.querySelector<HTMLButtonElement>(`.foe-index [data-enemy="${enemy}"]`)?.focus({ preventScroll: true });
        }
        const refreshTask = () => {
          draw();
          body.scrollTop = 0;
          if (!touch()) {
            const active = body.querySelector<HTMLElement>('.now li.on');
            if (active) { active.tabIndex = -1; active.focus({ preventScroll:true }); }
          }
        };
        if (button.dataset.work) {
          if (button.dataset.work === 'clear') g.directions.follow(null);
          else followWork(g, button.dataset.work === 'follow');
          refreshTask();
        }
        if (quest) {
          if (g.chapter?.contracts.tracked) followWork(g,false);
          g.directions.follow(null);
          g.log.track(quest);
          refreshTask();
        }
        if (tape && g.chapter) { closeScreen(); replay(g.chapter, tape); }
      });
    },
  });
  addScreen({ id: 'skills', name: 'Skills', zh: '武功', icon: ICONS.skills, open(body) { const f = g.fight.fighter; body.innerHTML = skillsSheet(g.progress.save.level, f, touch(), f.stackKit); } });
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
