// Full-screen menus: Bag, Quests, Map / Dragon Line, Shop, Smith, Bounty board, Pause / Settings.
// One ink overlay with a tab strip (bottom in portrait, a rail in landscape, a framed window on desktop).
// Screens are rebuilt as HTML strings on open and after RpgEvents, never per frame; clicks are delegated.
import './menus.css';
import type { Game } from '../core/game';
import { LEVELS } from '../core/constants';
import { levelScale, MAX_TIER, tierMul } from '../game/balance';
import { PLACE_BY_ID } from '../game/data/places';
import { MAX_CHARMS } from '../game/state';
import { WEAPON_ORDER } from '../game/data/weapons';
import type { ItemDef, QuestDef, QuestView, WeaponId } from '../game/types';
import { ICON } from './hud';
import {
  CONTROLS_DESKTOP, CONTROLS_TOUCH, esc, fmtNum, fmtTime, itemEffect, KIND_LABEL, mapRows, maxAffordable, RARITY, rewardParts, statLabel, trim,
} from './ui-logic';

export type MenuKind = 'pause' | 'bag' | 'quests' | 'map' | 'shop' | 'smith' | 'travel' | 'board' | 'settings';
type Screen = 'bag' | 'quests' | 'map' | 'shop' | 'smith' | 'board' | 'settings';

/** The settings shape the menus read and write (game.settings). */
export interface MenuSettings { sens: number; invertY: boolean; music: number; sfx: number; quality: 'auto' | 'high' | 'low'; gyro: boolean }
/** Game plus the hooks the menus use that may not exist yet. */
type Host = Game & { settings?: MenuSettings; applySettings?: () => void; travel?: (cityLevel: number) => void };

// ---------------------------------------------------------------- shared input block

const holds = new WeakMap<object, Set<string>>();
/**
 * Menus and dialogue each hold the UI block under their own key; input stays blocked and the Courier
 * busy while any key is held, so a menu opened from dialogue keeps the block after dialogue lets go.
 */
export function uiHold(game: Game, key: string, on: boolean): void {
  let s = holds.get(game);
  if (!s) holds.set(game, (s = new Set()));
  const was = s.size > 0;
  if (on) s.add(key);
  else s.delete(key);
  const now = s.size > 0;
  if (was === now) return;
  game.input.blocked = now;
  game.player?.setBusy(now);
  if (now && document.pointerLockElement) document.exitPointerLock?.();
}

// ---------------------------------------------------------------- icons

const I: Record<string, string> = {
  bag: '<path d="M8.5 7.5 C8.5 4 15.5 4 15.5 7.5"/><path d="M5 8 H19 L17.8 20 H6.2 Z"/><path d="M9.5 12 H14.5"/>',
  quests: '<path d="M7 3.5 H17 V20.5 H7 Z"/><path d="M4.5 3.5 H19.5 M4.5 20.5 H19.5 M10 8.5 H14 M10 12 H14 M10 15.5 H12.5"/>',
  map: '<path d="M12 3 L21 7.5 L12 12 L3 7.5 Z"/><path d="M3 12 L12 16.5 L21 12 M3 16.5 L12 21 L21 16.5"/>',
  settings: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5 V5.5 M12 18.5 V21.5 M2.5 12 H5.5 M18.5 12 H21.5 M5.3 5.3 L7.4 7.4 M16.6 16.6 L18.7 18.7 M5.3 18.7 L7.4 16.6 M16.6 7.4 L18.7 5.3"/>',
  shop: '<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9.5 H14.5 V14.5 H9.5 Z"/>',
  smith: '<path d="M3.5 9 H15 L20.5 6.5 V10.5 C18.5 11.5 17 12.5 16 14 H8 C8 12 6 10.5 3.5 10.5 Z"/><path d="M9 14 L8 19 H16 L15 14 M6.5 19 H17.5"/>',
  board: '<path d="M5 5 H19 V19.5 H5 Z"/><path d="M8.5 9 H15.5 M8.5 12.5 H15.5 M8.5 16 H12.5"/><circle cx="12" cy="5" r="1.4"/>',
  x: '<path d="M6 6 L18 18 M18 6 L6 18"/>',
  down: '<path d="M6 9 L12 15 L18 9"/>',
  arrow: '<path d="M4.5 12 H19 M13.5 6.5 L19 12 L13.5 17.5"/>',
  menu: '<path d="M4 7 H20 M4 12 H20 M4 17 H14"/>',
};
const svg = (name: string, src: Record<string, string> = I) => `<svg viewBox="0 0 24 24" aria-hidden="true">${src[name] ?? ''}</svg>`;
const COIN = '<svg class="coin" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.6" fill="currentColor" stroke="none"/><rect x="6" y="6" width="4" height="4" fill="#0a0d18" stroke="none"/><circle cx="8" cy="8" r="5" fill="none" stroke="#0a0d18" stroke-width="0.6" opacity="0.5"/></svg>';
const cash = (n: number, poor = false) => `<span class="cash${poor ? ' no' : ''}">${COIN}${fmtNum(n)}<small>文</small></span>`;

const HEAD: Record<Screen, [seal: string, zh: string, en: string]> = {
  bag: ['囊', '行囊', 'Bag'],
  quests: ['任', '任務', 'Quests'],
  map: ['輿', '輿圖', 'Map'],
  settings: ['設', '設定', 'Settings'],
  shop: ['商', '商店', 'Shop'],
  smith: ['鐵', '鐵匠', 'Smith'],
  board: ['賞', '懸賞', 'Bounties'],
};
const KIND_GROUP: { kind: QuestView['kind']; zh: string; en: string; seal: string; cls: string }[] = [
  { kind: 'main', zh: '主線', en: 'Main', seal: '主', cls: '' },
  { kind: 'side', zh: '支線', en: 'Side', seal: '支', cls: 'jade' },
  { kind: 'bounty', zh: '懸賞', en: 'Bounties', seal: '賞', cls: 'gold' },
];
const FILTERS: { id: string; zh: string; en: string; kinds: ItemDef['kind'][] }[] = [
  { id: 'all', zh: '全', en: 'All', kinds: [] },
  { id: 'food', zh: '食藥', en: 'Food', kinds: ['consumable'] },
  { id: 'charm', zh: '護符', en: 'Charms', kinds: ['charm'] },
  { id: 'mat', zh: '材料', en: 'Materials', kinds: ['material', 'weapon_part'] },
  { id: 'quest', zh: '要物', en: 'Quest', kinds: ['quest'] },
  { id: 'curio', zh: '珍藏', en: 'Curios', kinds: ['collectible'] },
];
const KIND_ORDER: ItemDef['kind'][] = ['consumable', 'charm', 'material', 'weapon_part', 'quest', 'collectible'];
const SELL_ORDER: ItemDef['kind'][] = ['material', 'weapon_part', 'consumable', 'charm'];
const DEFAULT_SETTINGS: MenuSettings = { sens: 1, invertY: false, music: 0.8, sfx: 1, quality: 'auto', gyro: false };

export class Menus {
  private game: Host;
  private root: HTMLElement;
  private head: HTMLElement;
  private tabsEl: HTMLElement;
  private body: HTMLElement;
  private sheet: HTMLElement;
  private noteEl: HTMLElement;
  private modal: HTMLElement;
  private fab: HTMLElement;
  private items = new Map<string, ItemDef>();
  private quests = new Map<string, QuestDef>();
  private opened = false;
  private screen: Screen = 'bag';
  private ctx: Screen | null = null;
  private shopId = '';
  private shopMode: 'buy' | 'sell' = 'buy';
  private pause = false;
  private travelFocus = false;
  private filter = 'all';
  private sel: string | null = null;
  private qty = 1;
  private doneOpen = false;
  private dirty = false;
  private lastScreen: Screen = 'bag';
  private noteT = 0;
  private buffT = 0;
  private buffCount = 0;
  private modalOk: (() => void) | null = null;
  private ignoreMenuUntil = -1;
  private fallback: MenuSettings = { ...DEFAULT_SETTINGS };
  /** set by Dialogue: while it is showing, it owns the menu / advance keys */
  dialogue: { readonly active: boolean } | null = null;
  /** called after every close (Dialogue resumes a conversation from here) */
  readonly onClose: (() => void)[] = [];

  get isOpen(): boolean {
    return this.opened;
  }

  constructor(game: Game) {
    this.game = game as Host;
    for (const it of game.rpg.content.items) this.items.set(it.id, it);
    for (const q of game.rpg.content.quests) this.quests.set(q.id, q);
    const layer = game.hud.layer;

    this.fab = document.createElement('button');
    this.fab.className = 'mn-fab';
    this.fab.setAttribute('aria-label', 'Menu');
    this.fab.innerHTML = svg('menu');
    this.fab.addEventListener('click', (e) => { e.stopPropagation(); this.open(this.lastScreen); });
    this.fab.addEventListener('pointerdown', (e) => e.stopPropagation());
    layer.appendChild(this.fab);

    const root = document.createElement('div');
    root.className = 'mn';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.innerHTML = `
      <div class="mn-in">
        <header class="mn-head"></header>
        <nav class="mn-tabs" role="tablist"></nav>
        <div class="mn-main"><div class="mn-body scroll"></div><aside class="mn-sheet scroll"></aside></div>
      </div>
      <div class="mn-note"></div>
      <div class="mn-modal"><div class="mn-card"></div></div>`;
    layer.appendChild(root);
    this.root = root;
    const q = (s: string) => root.querySelector(s) as HTMLElement;
    this.head = q('.mn-head'); this.tabsEl = q('.mn-tabs'); this.body = q('.mn-body'); this.sheet = q('.mn-sheet');
    this.noteEl = q('.mn-note'); this.modal = q('.mn-modal');

    root.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      if (t === this.modal) { this.closeModal(); return; }
      const el = t.closest('[data-a]') as HTMLElement | null;
      if (!el || !root.contains(el) || (el as HTMLButtonElement).disabled) return;
      this.act(el.dataset.a!, el.dataset.v ?? '');
    });
    root.addEventListener('input', (e) => {
      const el = e.target as HTMLInputElement;
      if (el.dataset.s) this.slide(el);
    });
    // the HUD's touch layer must not see touches that start on the menu
    root.addEventListener('pointerdown', (e) => e.stopPropagation());
    window.addEventListener('keydown', (e) => this.key(e));
    game.rpg.on((e) => { if (e.type !== 'saved') this.dirty = true; });
    // desktop: losing pointer lock mid-play (Esc) pauses, like every shooter
    document.addEventListener('pointerlockchange', () => {
      const g = this.game;
      if (document.pointerLockElement || this.opened || g.input.blocked || !g.ready || this.dialogue?.active) return;
      if (g.input.device !== 'desktop') return;
      this.open('pause');
      this.ignoreMenuUntil = g.input.now + 0.35;
    });
  }

  // ---------------------------------------------------------------- open / close

  open(kind: MenuKind, arg?: string): void {
    const screen: Screen = kind === 'pause' ? 'settings' : kind === 'travel' ? 'map' : kind;
    this.pause = kind === 'pause';
    this.travelFocus = kind === 'travel';
    if (screen === 'shop' || screen === 'smith' || screen === 'board') {
      this.ctx = screen;
      if (screen === 'shop') { this.shopId = arg ?? this.shopId; this.shopMode = 'buy'; }
    } else if (!this.opened) this.ctx = null;
    this.screen = screen;
    if (!this.ctx) this.lastScreen = screen;
    this.sel = null;
    this.qty = 1;
    this.showSheet(false);
    this.closeModal(false);
    if (!this.opened) {
      this.opened = true;
      uiHold(this.game, 'menu', true);
      this.root.classList.add('on');
      this.game.sfx('ui_open');
    } else this.game.sfx('ui_tap');
    this.render(true);
  }

  close(): void {
    if (!this.opened) return;
    this.opened = false;
    this.root.classList.remove('on', 'sheet-on');
    this.showSheet(false);
    this.closeModal(false);
    this.sel = null;
    this.ctx = null;
    this.pause = false;
    uiHold(this.game, 'menu', false);
    this.game.sfx('ui_close');
    for (const f of this.onClose) f();
  }

  update(dt: number): void {
    const g = this.game, inp = g.input;
    if (this.noteT > 0) { this.noteT -= dt; if (this.noteT <= 0) this.noteEl.classList.remove('on'); }
    if (this.dialogue?.active && !this.opened) return;
    if (!g.ready) return;
    if (inp.consumeUi('menu') && inp.now >= this.ignoreMenuUntil) {
      if (this.modalOk) this.closeModal();
      else if (this.sel !== null) this.unselect();
      else if (this.opened) this.close();
      else { this.open('pause'); this.focusFirst(); }
    }
    for (const s of ['bag', 'quests', 'map'] as const) {
      if (!inp.consumeUi(s)) continue;
      if (this.opened && this.screen === s) this.close();
      else { this.open(s); this.focusFirst(); }
    }
    if (!this.opened) return;
    if (this.dirty) this.render(false);
    // buff timers tick in place while the bag is open
    if (this.screen === 'bag') {
      this.buffT -= dt;
      if (this.buffT <= 0) {
        this.buffT = 0.5;
        const buffs = g.rpg.buffs();
        if (buffs.length !== this.buffCount) this.render(false);
        else this.body.querySelectorAll<HTMLElement>('.buff em').forEach((el, i) => { if (buffs[i]) el.textContent = `${Math.ceil(buffs[i].left)}s`; });
      }
    }
  }

  // ---------------------------------------------------------------- rendering

  private get rpg() {
    return this.game.rpg;
  }
  private item(id: string): ItemDef | undefined {
    return this.items.get(id);
  }
  private itemName = (id: string) => this.items.get(id)?.name ?? id;
  private settings(): MenuSettings {
    return this.game.settings ?? this.fallback;
  }

  private render(reset: boolean): void {
    this.dirty = false;
    const top = this.body.scrollTop;
    this.renderHead();
    this.renderTabs();
    let html = '';
    switch (this.screen) {
      case 'bag': html = this.bagHtml(); break;
      case 'quests': html = this.questsHtml(); break;
      case 'map': html = this.mapHtml(); break;
      case 'shop': html = this.shopHtml(); break;
      case 'smith': html = this.smithHtml(); break;
      case 'board': html = this.boardHtml(); break;
      case 'settings': html = this.settingsHtml(); break;
    }
    this.body.classList.remove('anim');
    if (reset) { void this.body.offsetWidth; this.body.classList.add('anim'); }
    this.body.innerHTML = html;
    this.body.scrollTop = reset ? 0 : top;
    if (this.sel !== null) {
      if (this.sheetHtml()) this.renderSheet();
      else this.unselect(false);
    }
    if (reset && this.screen === 'map') {
      const here = this.body.querySelector('.lvl.here') as HTMLElement | null;
      if (here) {
        const r = here.getBoundingClientRect(), b = this.body.getBoundingClientRect();
        this.body.scrollTop += r.top - b.top - (b.height - r.height) / 2;
      }
    }
  }

  private renderHead(): void {
    const [seal, zh, en] = HEAD[this.screen];
    const g = this.game, st = this.rpg.state;
    let sub = '';
    switch (this.screen) {
      case 'bag': sub = `Courier · 信使 · Level ${st.level}`; break;
      case 'quests': { const n = this.rpg.questViews('active').length; sub = `${n} active`; break; }
      case 'map': { const L = LEVELS[g.level - 1]; sub = this.travelFocus ? 'Dragon Line · 龍脈 · choose a dock' : L ? `${L.zh} ${L.name} · Level ${g.level} of 9` : ''; break; }
      case 'settings': sub = this.pause ? 'Paused · 暫停' : 'Options and controls'; break;
      case 'shop': sub = this.rpg.content.shops.find((s) => s.id === this.shopId)?.name ?? 'Closed'; break;
      case 'smith': sub = 'Weapon upgrades'; break;
      case 'board': sub = 'Bounty Wall · Nine Dragon Square'; break;
    }
    this.head.innerHTML = `
      <span class="seal">${seal}</span>
      <div class="mn-title"><div class="t"><span class="zh">${zh}</span><b>${en}</b></div><div class="s">${esc(sub)}</div></div>
      ${cash(st.cash)}
      <button class="mn-x" data-a="close" aria-label="Close">${svg('x')}</button>`;
  }

  private renderTabs(): void {
    const list: Screen[] = [];
    if (this.ctx) list.push(this.ctx);
    list.push('bag', 'quests', 'map', 'settings');
    this.tabsEl.innerHTML = list.map((s) => {
      const [, zh, en] = HEAD[s];
      const on = s === this.screen;
      return `<button class="mn-tab${on ? ' on' : ''}${s === this.ctx ? ' ctx' : ''}" role="tab" aria-selected="${on}" data-a="tab" data-v="${s}">${svg(s)}<span class="zh">${zh}</span><small>${en}</small></button>`;
    }).join('');
  }

  // ---- bag

  private bagHtml(): string {
    const rpg = this.rpg, st = rpg.state, stats = rpg.stats();
    const toNext = rpg.xpToNext();
    const xpk = toNext > 0 ? Math.min(1, st.xp / toNext) : 1;
    let h = `<div class="stats">
      <div><b>${st.level}</b><span>Level</span></div>
      <div><b>${Math.ceil(Math.max(0, st.hp))}<small style="font-size:11px;opacity:.6">/${stats.maxHp}</small></b><span>HP</span></div>
      <div><b>×${trim(stats.damageMul)}</b><span>Damage</span></div>
      <div><b>${Math.round(stats.defense * 100)}%</b><span>Defense</span></div>
      <div><b>${Math.round(stats.critChance * 100)}%</b><span>Crit</span></div>
    </div>
    <div class="xpbar"><i style="transform:scaleX(${xpk})"></i></div>
    <div class="xpline"><span>XP ${fmtNum(st.xp)} / ${toNext > 0 ? fmtNum(toNext) : 'max'}</span><span>${fmtTime(st.playSeconds)} on the road</span></div>`;

    const buffs = rpg.buffs();
    this.buffCount = buffs.length;
    if (buffs.length) {
      h += `<div class="sh"><span class="zh">增益</span><b>Active effects</b></div><div class="buffs">${buffs.map((b) => `<span class="buff">${esc(statLabel(b.stat))} ×${trim(b.mul)}<em>${Math.ceil(b.left)}s</em></span>`).join('')}</div>`;
    }

    // items
    const inv = Object.entries(st.inventory).filter(([id, n]) => n > 0 && this.items.has(id)).map(([id, n]) => ({ it: this.items.get(id)!, n }));
    inv.sort((a, b) => KIND_ORDER.indexOf(a.it.kind) - KIND_ORDER.indexOf(b.it.kind) || b.it.rarity - a.it.rarity || a.it.name.localeCompare(b.it.name));
    const present = FILTERS.filter((f) => f.id === 'all' || inv.some((x) => f.kinds.includes(x.it.kind)));
    if (!present.some((f) => f.id === this.filter)) this.filter = 'all';
    const fdef = FILTERS.find((f) => f.id === this.filter)!;
    const shown = fdef.id === 'all' ? inv : inv.filter((x) => fdef.kinds.includes(x.it.kind));
    h += `<div class="sh"><span class="zh">行囊</span><b>Items</b><em>${inv.length} kinds</em></div>`;
    if (present.length > 2) h += `<div class="filters">${present.map((f) => `<button class="b sm${f.id === this.filter ? ' on' : ''}" data-a="filter" data-v="${f.id}"><span class="zh">${f.zh}</span>${f.en}</button>`).join('')}</div>`;
    h += shown.length
      ? `<div class="grid">${shown.map(({ it, n }) => this.cellHtml(it, n)).join('')}</div>`
      : '<div class="empty">Empty pockets. The Stack provides, eventually.</div>';

    // charms
    h += `<div class="sh"><span class="zh">護符</span><b>Charms</b><em>${st.charms.length} / ${MAX_CHARMS}</em></div><div class="charms">`;
    for (let i = 0; i < MAX_CHARMS; i++) {
      const id = st.charms[i], it = id ? this.item(id) : undefined;
      h += it
        ? `<button class="cslot f" style="--rc:${RARITY[it.rarity].color}" data-a="sel" data-v="${esc(it.id)}"><b>${esc(it.name)}</b><span>${esc(itemEffect(it))}</span></button>`
        : '<div class="cslot">Empty slot</div>';
    }
    h += '</div>';

    // weapons
    h += `<div class="sh"><span class="zh">兵器</span><b>Weapons</b></div><div class="weps">`;
    for (const kind of ['melee', 'ranged'] as const) {
      for (const w of WEAPON_ORDER) {
        const d = rpg.content.weapons[w];
        if (d.kind === kind) h += this.weaponRow(w);
      }
    }
    return h + '</div>';
  }

  private cellHtml(it: ItemDef, n: number): string {
    const worn = it.kind === 'charm' && this.rpg.state.charms.includes(it.id);
    return `<button class="it${this.sel === it.id ? ' sel' : ''}" style="--rc:${RARITY[it.rarity].color}" data-zh="${esc(it.zh ?? '')}" data-a="sel" data-v="${esc(it.id)}">
      ${worn ? '<i class="eqd" title="Worn"></i>' : ''}<span class="n">${esc(it.name)}</span>${it.zh ? `<span class="zz">${esc(it.zh)}</span>` : ''}<span class="c"><small>×</small>${n}</span></button>`;
  }

  private pips(tier: number, next = false): string {
    let s = '<span class="pips">';
    for (let i = 1; i <= MAX_TIER; i++) s += `<i class="${i <= tier ? 'f' : next && i === tier + 1 ? 'nx' : ''}"></i>`;
    return s + '</span>';
  }

  private weaponDamage(w: WeaponId, tier: number): number {
    const st = this.rpg.state;
    return Math.round(this.rpg.content.weapons[w].baseDamage * levelScale(st.level) * tierMul(Math.max(1, tier)) * this.rpg.stats().damageMul);
  }

  private weaponRow(w: WeaponId, smith = false): string {
    const st = this.rpg.state, d = this.rpg.content.weapons[w], tier = st.weapons[w] ?? 0;
    const owned = tier > 0;
    const eq = owned && (d.kind === 'melee' ? st.melee === w : st.ranged === w);
    const detail = owned
      ? `${this.pips(tier, smith && tier < MAX_TIER)}<span>${d.kind === 'melee' ? 'Melee' : 'Ranged'} · DMG ${this.weaponDamage(w, tier)}${d.magSize ? ` · ${d.magSize} rds` : ''}</span>`
      : `<span>Main story · around Lv ${d.unlockLevel}</span>`;
    let act = '';
    if (!smith) {
      if (eq) act = `<span class="badge">已備 Equipped</span>`;
      else if (owned) act = `<button class="b sm" data-a="equip" data-v="${w}">Equip</button>`;
      else act = '<span class="badge dim">Locked</span>';
    } else if (eq) act = '<span class="badge">已備</span>';
    return `<div class="wrow ${d.kind}${eq ? ' eq' : ''}${owned ? '' : ' lock'}"><div class="wz">${esc(d.zh.slice(-1))}</div>
      <div class="wn"><b>${esc(d.name)} <span class="zh" style="font-size:12px;color:var(--dim)">${esc(d.zh)}</span></b><span>${detail}</span></div>${act}</div>`;
  }

  // ---- detail sheet (bag item / shop entry)

  private sheetHtml(): string {
    const id = this.sel;
    const it = id ? this.item(id) : undefined;
    if (!it) return '';
    const st = this.rpg.state;
    const have = st.inventory[it.id] ?? 0;
    const r = RARITY[it.rarity], k = KIND_LABEL[it.kind];
    const fx = itemEffect(it);
    let meta = `<span class="badge"><span class="zh">${k.zh}</span>${k.name}</span><span class="badge" style="color:${r.color};border-color:${r.color}66"><span class="zh">${r.zh}</span>${r.name}</span>`;
    let act = '';
    if (this.screen === 'bag') {
      if (have <= 0) return '';
      meta += `<span class="chip">Owned ×${have}</span>`;
      if (it.value > 0 && it.kind !== 'quest' && it.kind !== 'collectible') meta += `<span class="chip">Worth ${fmtNum(it.value)} 文</span>`;
      if (it.kind === 'consumable') act = `<button class="b pri" data-a="use" data-v="${esc(it.id)}">Use · 用</button>`;
      if (it.kind === 'charm') {
        const worn = st.charms.includes(it.id);
        const full = !worn && st.charms.length >= MAX_CHARMS;
        act = worn ? `<button class="b on" data-a="charm" data-v="${esc(it.id)}">Unequip · 卸</button>`
          : `<button class="b pri" data-a="charm" data-v="${esc(it.id)}"${full ? ' disabled' : ''}>Equip · 佩</button>${full ? '<div class="lab" style="width:100%;text-align:center">All three charm slots are worn</div>' : ''}`;
      }
    } else if (this.screen === 'shop') {
      const buy = this.shopMode === 'buy';
      const entry = buy ? this.rpg.shop(this.shopId).find((e) => e.item.id === it.id) : undefined;
      if (buy && !entry) return '';
      if (!buy && have <= 0) return '';
      const price = buy ? entry!.price : it.value;
      const max = buy ? Math.max(1, maxAffordable(st.cash, price)) : have;
      this.qty = Math.max(1, Math.min(this.qty, max));
      const total = price * this.qty;
      const poor = buy && total > st.cash;
      meta += `<span class="chip">Owned ×${have}</span>`;
      act = `<div class="qty">
          <button class="b" data-a="qty" data-v="-1" aria-label="Fewer"${this.qty <= 1 ? ' disabled' : ''}>−</button>
          <output>${this.qty}</output>
          <button class="b" data-a="qty" data-v="1" aria-label="More"${this.qty >= max ? ' disabled' : ''}>+</button>
          <button class="b sm ghost" data-a="qty" data-v="max"${this.qty >= max ? ' disabled' : ''}>Max</button>
          ${cash(total, poor)}
        </div>
        <div class="sd-act"><button class="b pri" data-a="${buy ? 'buy' : 'sell'}" data-v="${esc(it.id)}"${poor ? ' disabled' : ''}>${buy ? 'Buy · 買' : 'Sell · 賣'}${this.qty > 1 ? ` ×${this.qty}` : ''}</button></div>`;
      return this.sheetFrame(it, meta, fx, act, false);
    }
    return this.sheetFrame(it, meta, fx, act, true);
  }

  private sheetFrame(it: ItemDef, meta: string, fx: string, act: string, wrapAct: boolean): string {
    const r = RARITY[it.rarity];
    return `<div class="sd-top"><div style="min-width:0"><div class="sd-name" style="color:${r.color}">${esc(it.name)}</div>${it.zh ? `<div class="sd-zh">${esc(it.zh)}</div>` : ''}</div>
        <button class="mn-x" data-a="unsel" aria-label="Close details">${svg('x')}</button></div>
      <div class="sd-meta">${meta}</div>
      <div class="sd-desc">${esc(it.desc)}</div>
      ${fx ? `<div class="sd-fx">${esc(fx)}</div>` : ''}
      ${wrapAct ? (act ? `<div class="sd-act">${act}</div>` : '') : act}`;
  }

  private renderSheet(): void {
    const html = this.sheetHtml();
    if (!html) { this.unselect(false); return; }
    this.sheet.innerHTML = html;
    this.showSheet(true);
  }
  private showSheet(on: boolean): void {
    this.sheet.classList.toggle('on', on);
    this.root.classList.toggle('sheet-on', on);
  }
  private unselect(sound = true): void {
    if (this.sel === null) return;
    this.sel = null;
    this.qty = 1;
    this.showSheet(false);
    this.body.querySelectorAll('.sel').forEach((el) => el.classList.remove('sel'));
    if (sound) this.game.sfx('ui_tap');
  }

  // ---- quests

  private questsHtml(): string {
    const rpg = this.rpg;
    const views = rpg.questViews();
    const trackedId = rpg.tracked()?.id ?? null;
    const active = views.filter((v) => v.state === 'active');
    const avail = views.filter((v) => v.state === 'available' && v.kind !== 'bounty');
    const done = views.filter((v) => v.state === 'done');
    const boardN = rpg.bountyBoard().filter((v) => v.state === 'available').length;
    let h = '';
    if (!active.length && !avail.length) h += '<div class="empty">No work. Ask around Taiping Ward, or read the Bounty Wall.</div>';
    for (const g of KIND_GROUP) {
      const act = active.filter((v) => v.kind === g.kind);
      const av = avail.filter((v) => v.kind === g.kind);
      if (!act.length && !av.length && !(g.kind === 'bounty' && boardN)) continue;
      h += `<div class="sh"><span class="seal sm ${g.cls}">${g.seal}</span><span class="zh">${g.zh}</span><b>${g.en}</b><em>${act.length} active</em></div>`;
      for (const v of act) h += this.questCard(v, v.id === trackedId);
      for (const v of av) h += this.availCard(v);
      if (g.kind === 'bounty' && boardN) h += `<div class="lab" style="padding:4px 2px 0">${boardN} notice${boardN > 1 ? 's' : ''} on the Bounty Wall · Nine Dragon Square</div>`;
    }
    if (done.length) {
      h += `<button class="fold${this.doneOpen ? ' open' : ''}" data-a="done" aria-expanded="${this.doneOpen}"><span class="zh">已完成</span><b>Completed · ${done.length}</b>${svg('down')}</button>`;
      if (this.doneOpen) h += `<div class="donel">${done.map((v) => { const d = this.quests.get(v.id); return `<div><span>${esc(v.name)}</span>${d?.zh ? `<span class="zh">${esc(d.zh)}</span>` : ''}<span>${v.kind}</span></div>`; }).join('')}</div>`;
    }
    return h;
  }

  private placeNames(ids: string[]): string {
    const names = [...new Set(ids.map((id) => { const p = PLACE_BY_ID[id]; return p ? `${p.name} · L${p.level}` : ''; }).filter(Boolean))];
    return names.slice(0, 3).join(', ');
  }

  private questCard(v: QuestView, tracked: boolean): string {
    const def = this.quests.get(v.id);
    const rw = def ? rewardParts(def.reward, this.itemName, this.rpg.content.weapons) : [];
    const where = this.placeNames(v.targets);
    return `<div class="q ${v.kind}${tracked ? ' tr' : ''}">
      <div class="qh"><div class="qn"><b>${esc(v.name)}</b>${def?.zh ? `<span class="zh">${esc(def.zh)}</span>` : ''}</div><span class="chip">Lv ${v.level}</span></div>
      <div class="qstep">Step ${v.stepIndex + 1} / ${v.stepCount} <span>· ${esc(v.stepTitle)}</span></div>
      ${v.hint ? `<div class="qhint">${esc(v.hint)}</div>` : ''}
      <ul class="objs">${v.objectives.map((o) => `<li class="${o.done ? 'ok' : ''}">${esc(o.text)}${o.of > 1 ? `<em>${o.count} / ${o.of}</em>` : ''}</li>`).join('')}</ul>
      ${where ? `<div class="qhint" style="font-style:normal">→ ${esc(where)}</div>` : ''}
      <div class="qf"><div class="rw">${rw.length ? `Reward <b>${esc(rw.join(' · '))}</b>` : ''}</div>
        <button class="b sm${tracked ? ' on' : ''}" data-a="track" data-v="${esc(v.id)}" aria-pressed="${tracked}">${tracked ? '◆ Tracking' : 'Track'}</button></div>
    </div>`;
  }

  private availCard(v: QuestView): string {
    const def = this.quests.get(v.id);
    const npc = def?.giver ? this.rpg.content.npcs.find((n) => n.id === def.giver) : undefined;
    const p = npc ? PLACE_BY_ID[npc.place] : undefined;
    return `<div class="q ${v.kind} av">
      <div class="qh"><div class="qn"><b>${esc(v.name)}</b>${def?.zh ? `<span class="zh">${esc(def.zh)}</span>` : ''}</div><span class="chip">Lv ${v.level}</span></div>
      <div class="qstep">Available${npc ? ` <span>· ask ${esc(npc.name)}${p ? `, ${esc(p.name)} · L${p.level}` : ''}</span>` : ''}</div>
      ${def ? `<div class="qsum">${esc(def.summary)}</div>` : ''}
    </div>`;
  }

  // ---- map / dragon line

  private mapHtml(): string {
    const g = this.game, st = this.rpg.state;
    const tracked = this.rpg.tracked();
    const line = st.abilities.dragonLine;
    const pl = new Map(this.rpg.content.places.map((p) => [p.id, p.level]));
    const rows = mapRows(g.level, st.docks, line, tracked?.targets ?? [], (id) => pl.get(id));
    let h = line
      ? `<div class="mapnote live"><span class="seal sm jade">龍</span><span>The Dragon Line hums. Tap a lit dock to ride it.</span></div>`
      : `<div class="mapnote"><span class="seal sm">龍</span><span>The Dragon Line sleeps. The main story will wake it.</span></div>`;
    if (tracked) h += `<div class="lab" style="margin:-4px 0 12px 2px">Tracking · <span style="color:#ffb19c">${esc(tracked.name)}</span></div>`;
    h += `<div class="stack${line ? ' live' : ''}${this.travelFocus ? ' focus' : ''}">`;
    for (const r of rows) {
      const L = LEVELS[r.level - 1];
      const tag = r.canTravel ? 'button' : 'div';
      const cls = `lvl${r.dock ? ' dock' : ''}${r.here ? ' here' : ''}${r.canTravel ? ' go' : ''}`;
      let right = '';
      if (r.here) right += '<span class="badge jade">此處 Here</span>';
      if (r.canTravel) right += `<span class="tv">${svg('arrow')}Travel</span>`;
      else if (r.dock && !line) right += '<span class="lab">Dock found · line asleep</span>';
      else if (!r.dock) right += '<span class="lab">Find the Dragon Line dock</span>';
      else if (r.here) right += '<span class="lab">Dock</span>';
      const marks = [...new Set(r.targets.map((t) => PLACE_BY_ID[t]?.name ?? t))].map((n) => `<span class="qm"><span class="seal sm">任</span>${esc(n)}</span>`).join('');
      h += `<${tag} class="${cls}"${r.canTravel ? ` data-a="dock" data-v="${r.level}"` : ''}>
        <span class="num">L${r.level}</span>
        <div class="ln"><div class="lt"><span class="zh">${L.zh}</span><b>${esc(L.name)}</b></div>
          <div class="ls"><span class="chip">Lv ${L.band[0]}–${L.band[1]}</span>${marks}</div>
          <div class="bl">${esc(L.blurb)}</div></div>
        <div class="la">${right}</div></${tag}>`;
    }
    return h + '</div>';
  }

  // ---- shop

  private shopHtml(): string {
    const rpg = this.rpg, st = rpg.state;
    const buy = this.shopMode === 'buy';
    let h = `<div class="seg" role="tablist">
      <button class="${buy ? 'on' : ''}" data-a="shopmode" data-v="buy" role="tab" aria-selected="${buy}"><span class="zh">買</span>Buy</button>
      <button class="${buy ? '' : 'on'}" data-a="shopmode" data-v="sell" role="tab" aria-selected="${!buy}"><span class="zh">賣</span>Sell</button></div>`;
    if (buy) {
      const stock = rpg.shop(this.shopId);
      if (!stock.length) return h + '<div class="empty">The shutters are down.</div>';
      for (const { item: it, price, affordable } of stock) {
        const have = st.inventory[it.id] ?? 0;
        const fx = itemEffect(it) || KIND_LABEL[it.kind].name;
        h += `<div class="row${affordable ? '' : ' poor'}${this.sel === it.id ? ' sel' : ''}" style="--rc:${RARITY[it.rarity].color}" data-a="sel" data-v="${esc(it.id)}" tabindex="0">
          <div class="rn"><b>${esc(it.name)}</b><span>${it.zh ? `<span class="zh">${esc(it.zh)}</span>` : ''}${esc(fx)}${have ? ` · own ${have}` : ''}</span></div>
          <div class="ra">${cash(price, !affordable)}<button class="b sm pri" data-a="buy1" data-v="${esc(it.id)}"${affordable ? '' : ' disabled'}>Buy</button></div></div>`;
      }
      return h;
    }
    const sellable = Object.entries(st.inventory)
      .map(([id, n]) => ({ it: this.items.get(id), n }))
      .filter((x): x is { it: ItemDef; n: number } => !!x.it && x.n > 0 && x.it.kind !== 'quest' && x.it.kind !== 'collectible' && x.it.value > 0)
      .sort((a, b) => SELL_ORDER.indexOf(a.it.kind) - SELL_ORDER.indexOf(b.it.kind) || b.it.value - a.it.value);
    if (!sellable.length) return h + '<div class="empty">Nothing Mr. Ho would pretend to want.</div>';
    for (const { it, n } of sellable) {
      const worn = st.charms.includes(it.id);
      h += `<div class="row${this.sel === it.id ? ' sel' : ''}" style="--rc:${RARITY[it.rarity].color}" data-a="sel" data-v="${esc(it.id)}" tabindex="0">
        <div class="rn"><b>${esc(it.name)} <span style="color:var(--paper);font-weight:400">×${n}</span></b><span>${it.zh ? `<span class="zh">${esc(it.zh)}</span>` : ''}${esc(KIND_LABEL[it.kind].name)}${worn ? ' · worn' : ''}</span></div>
        <div class="ra">${cash(it.value)}<button class="b sm" data-a="sell1" data-v="${esc(it.id)}">Sell</button></div></div>`;
    }
    return h;
  }

  // ---- smith

  private smithHtml(): string {
    const rpg = this.rpg, st = rpg.state;
    const owned = WEAPON_ORDER.filter((w) => (st.weapons[w] ?? 0) > 0);
    if (!owned.length) return '<div class="empty">Nothing to temper.</div>';
    let h = '';
    for (const w of owned) {
      const tier = st.weapons[w];
      const cost = rpg.upgradeCost(w);
      h += `<div class="smith">${this.weaponRow(w, true)}`;
      if (!cost) {
        h += `<div class="master"><span class="zh">極品</span>Masterwork · Tier ${tier}</div></div>`;
        continue;
      }
      const mats = cost.materials.map((m) => ({ ...m, have: st.inventory[m.id] ?? 0 }));
      const ok = st.cash >= cost.cash && mats.every((m) => m.have >= m.count);
      h += `<div class="dmgline">Tier <b>${tier}</b> → <b class="up">${tier + 1}</b> · Damage <b>${this.weaponDamage(w, tier)}</b> → <b class="up">${this.weaponDamage(w, tier + 1)}</b></div>
        <div class="cost">
          <div><span>Copper cash</span><span class="hv${st.cash >= cost.cash ? '' : ' no'}">${fmtNum(st.cash)} / ${fmtNum(cost.cash)}</span></div>
          ${mats.map((m) => { const it = this.item(m.id); return `<div><span style="color:${it ? RARITY[it.rarity].color : 'inherit'}">${esc(it?.name ?? m.id)}${it?.zh ? ` <span class="zh" style="font-size:12px;color:var(--dim)">${esc(it.zh)}</span>` : ''}</span><span class="hv${m.have >= m.count ? '' : ' no'}">${m.have} / ${m.count}</span></div>`; }).join('')}
        </div>
        <button class="b pri wide" data-a="up" data-v="${w}"${ok ? '' : ' disabled'}>Temper to tier ${tier + 1} · 鍛</button></div>`;
    }
    return h;
  }

  // ---- bounty board

  private boardHtml(): string {
    const list = this.rpg.bountyBoard();
    if (!list.length) return '<div class="empty">The wall is bare. Clerk Wong is stamping something else.</div>';
    const rot = [-0.7, 0.5, -0.3, 0.8, -0.5];
    let h = '<div class="notices">';
    list.forEach((v, i) => {
      const def = this.quests.get(v.id);
      const rw = def ? rewardParts(def.reward, this.itemName, this.rpg.content.weapons) : [];
      const act = v.state === 'active';
      h += `<div class="notice${act ? ' act' : ''}" style="--rot:${rot[i % rot.length]}deg">
        <span class="seal">賞</span>
        <h4>${def?.zh ? `<span class="zh">${esc(def.zh)}</span>` : ''}${esc(v.name)}</h4>
        <div class="lab" style="margin-top:6px">Recommended Lv ${v.level}${def?.repeatable ? ' · Repeatable' : ''}</div>
        ${def ? `<p>${esc(def.summary)}</p>` : ''}
        ${act ? `<ul class="objs">${v.objectives.map((o) => `<li class="${o.done ? 'ok' : ''}">${esc(o.text)}${o.of > 1 ? `<em>${o.count} / ${o.of}</em>` : ''}</li>`).join('')}</ul>` : ''}
        ${rw.length ? `<div class="rw">Reward <b>${esc(rw.join(' · '))}</b></div>` : ''}
        ${act ? '<span class="stamp">已接</span>' : `<div class="qf"><button class="b pri wide" data-a="accept" data-v="${esc(v.id)}">Take the notice · 接</button></div>`}
      </div>`;
    });
    return h + '</div>';
  }

  // ---- settings / pause

  private settingsHtml(): string {
    const s = this.settings(), st = this.rpg.state;
    const touch = this.game.hud.layout.startsWith('touch');
    const slider = (key: 'sens' | 'music' | 'sfx', en: string, zh: string, min: number, max: number, step: number) => {
      const v = s[key];
      return `<div class="srow col"><div style="display:flex;align-items:baseline"><span class="sl">${en} <span class="zh">${zh}</span></span><span class="sv" data-sv="${key}">${this.fmtSetting(key, v)}</span></div>
        <input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-s="${key}" aria-label="${en}" style="--p:${((v - min) / (max - min)) * 100}%"></div>`;
    };
    const toggle = (key: 'invertY' | 'gyro', en: string, zh: string, note: string) =>
      `<button class="srow" data-a="toggle" data-v="${key}" style="width:100%;text-align:left"><span class="sl" style="display:block">${en} <span class="zh">${zh}</span><small>${note}</small></span>
        <span class="sw-wrap"><span class="sw" role="switch" aria-checked="${s[key]}"></span></span></button>`;
    let h = `<div class="resume"><button class="b pri" data-a="resume">${svg('arrow')}Resume · 繼續</button></div>
      <div class="sh"><span class="zh">操作</span><b>Controls</b></div>
      <div class="set">${slider('sens', 'Look sensitivity', '靈敏', 0.3, 2, 0.05)}
        ${toggle('invertY', 'Invert Y', '反轉', 'Push up to look down')}
        ${touch ? toggle('gyro', 'Gyro aim', '陀螺', 'Tilt the phone to fine-aim ranged weapons') : ''}</div>
      <div class="sh"><span class="zh">聲音</span><b>Audio</b></div>
      <div class="set">${slider('music', 'Music', '樂', 0, 1, 0.05)}${slider('sfx', 'Effects', '聲', 0, 1, 0.05)}</div>
      <div class="sh"><span class="zh">畫質</span><b>Graphics</b></div>
      <div class="seg">${(['auto', 'high', 'low'] as const).map((q) => `<button class="${s.quality === q ? 'on' : ''}" data-a="quality" data-v="${q}" aria-pressed="${s.quality === q}"><span class="zh">${q === 'auto' ? '自動' : q === 'high' ? '高' : '低'}</span>${q}</button>`).join('')}</div>
      <div class="sh"><span class="zh">${touch ? '手勢' : '按鍵'}</span><b>${touch ? 'Touch controls' : 'Keys'}</b></div>`;
    if (touch) {
      h += `<div class="ctl" style="grid-template-columns:1fr">${CONTROLS_TOUCH.map(([ic, label, desc]) => `<div><span class="tico"><i>${ic ? svg(ic, ICON) : svg('arrow')}</i>${esc(label)}</span><span class="ic" style="padding-top:0;margin-top:-4px;padding-left:42px">${esc(desc)}</span></div>`).join('')}</div>`;
    } else {
      h += `<div class="ctl">${CONTROLS_DESKTOP.map(([k, d]) => `<div><kbd>${k.split(' / ').map((x) => `<span>${esc(x)}</span>`).join('&nbsp;/&nbsp;')}</kbd><span class="ic">${esc(d)}</span></div>`).join('')}</div>`;
    }
    h += `<div class="sh"><span class="zh">行程</span><b>Journey</b></div>
      <div class="gstats"><div><b>${fmtTime(st.playSeconds)}</b><span>Played</span></div><div><b>${fmtNum(st.kills)}</b><span>Defeated</span></div><div><b>${st.collectibles.length}</b><span>Curios</span></div></div>
      <div class="btnrow"><button class="b" data-a="unstuck" title="Caught in a wall or a corner? Back to open ground. Twice: back to your checkpoint.">Unstuck · 脫困</button><button class="b" data-a="save">Save now · 存</button><button class="b danger" data-a="reset">Reset save · 重來</button></div>`;
    return h;
  }

  private fmtSetting(key: string, v: number): string {
    return key === 'sens' ? `×${v.toFixed(2)}` : `${Math.round(v * 100)}%`;
  }

  private slide(el: HTMLInputElement): void {
    const key = el.dataset.s as 'sens' | 'music' | 'sfx';
    const v = Number(el.value);
    const s = this.settings();
    s[key] = v;
    const min = Number(el.min), max = Number(el.max);
    el.style.setProperty('--p', `${((v - min) / (max - min)) * 100}%`);
    const lab = this.body.querySelector(`[data-sv="${key}"]`);
    if (lab) lab.textContent = this.fmtSetting(key, v);
    this.apply();
  }

  private apply(): void {
    const g = this.game;
    if (g.applySettings) g.applySettings();
    else g.input.invertY = this.settings().invertY;
  }

  // ---------------------------------------------------------------- actions

  private act(a: string, v: string): void {
    const g = this.game, rpg = this.rpg;
    switch (a) {
      case 'close': this.close(); break;
      case 'resume':
        this.close();
        if (g.input.device === 'desktop') {
          try { const p = (document.getElementById('gl') as HTMLCanvasElement | null)?.requestPointerLock?.() as unknown; if (p instanceof Promise) p.catch(() => {}); } catch { /* lock refused right after Esc: a click will take it */ }
        }
        break;
      case 'tab': this.switchTab(v as Screen); break;
      case 'filter': this.filter = v; g.sfx('ui_tap'); this.render(false); break;
      case 'sel':
        if (this.sel === v) { this.unselect(); break; }
        this.sel = v; this.qty = 1;
        g.sfx('ui_tap');
        this.body.querySelectorAll('.sel').forEach((el) => el.classList.remove('sel'));
        this.body.querySelectorAll(`[data-a="sel"][data-v="${CSS.escape(v)}"]`).forEach((el) => el.classList.add('sel'));
        this.renderSheet();
        break;
      case 'unsel': this.unselect(); break;
      case 'use': {
        const it = this.item(v);
        if (rpg.useItem(v)) { g.sfx(it?.heal ? 'heal' : 'ui_confirm'); this.note(`Used · ${it?.name ?? v}`, '#bff5e3'); }
        else { g.sfx('ui_deny'); }
        this.dirty = true;
        break;
      }
      case 'charm': {
        const worn = rpg.state.charms.includes(v);
        if (!worn && rpg.state.charms.length >= MAX_CHARMS) { g.sfx('ui_deny'); this.note('All three charm slots are worn', '#ff9a80'); break; }
        if (rpg.equipCharm(v, !worn)) { g.sfx('ui_confirm'); this.note(`${worn ? 'Removed' : 'Wearing'} · ${this.itemName(v)}`); }
        else g.sfx('ui_deny');
        this.dirty = true;
        break;
      }
      case 'equip': {
        rpg.equip(v as WeaponId);
        const d = rpg.content.weapons[v as WeaponId];
        g.sfx('ui_confirm');
        if (d) this.note(`${d.zh} · ${d.name}`);
        this.dirty = true;
        break;
      }
      case 'track': {
        const cur = rpg.tracked()?.id;
        rpg.track(cur === v ? null : v);
        g.sfx('ui_confirm');
        this.dirty = true;
        break;
      }
      case 'done': this.doneOpen = !this.doneOpen; g.sfx('ui_tap'); this.render(false); break;
      case 'shopmode':
        if (this.shopMode !== v) { this.shopMode = v as 'buy' | 'sell'; this.unselect(false); g.sfx('ui_tap'); this.render(true); }
        break;
      case 'qty': {
        const it = this.sel ? this.item(this.sel) : undefined;
        if (!it) break;
        if (v === 'max') this.qty = 999;
        else this.qty += Number(v);
        g.sfx('ui_tap');
        this.renderSheet();
        break;
      }
      case 'buy1': this.buy(v, 1); break;
      case 'buy': this.buy(v, this.qty); break;
      case 'sell1': this.sell(v, 1); break;
      case 'sell': this.sell(v, this.qty); break;
      case 'up': {
        const d = rpg.content.weapons[v as WeaponId];
        if (rpg.upgradeWeapon(v as WeaponId)) { g.sfx('ui_confirm'); g.sfx('cash', undefined, 0.6); this.note(`${d?.name ?? v} · tier ${rpg.state.weapons[v as WeaponId]}`, '#ffe19a'); }
        else { g.sfx('ui_deny'); this.note('Old Tie shakes his head', '#ff9a80'); }
        this.dirty = true;
        break;
      }
      case 'accept': {
        const def = this.quests.get(v);
        if (rpg.acceptQuest(v)) { g.sfx('quest_accept'); this.note(`Accepted · ${def?.name ?? v}`, '#ffe19a'); }
        else g.sfx('ui_deny');
        this.dirty = true;
        break;
      }
      case 'dock': this.askTravel(Number(v)); break;
      case 'toggle': {
        const s = this.settings();
        const k = v as 'invertY' | 'gyro';
        s[k] = !s[k];
        g.sfx('ui_tap');
        this.apply();
        const sw = this.body.querySelector(`[data-a="toggle"][data-v="${k}"] .sw`);
        sw?.setAttribute('aria-checked', String(s[k]));
        break;
      }
      case 'quality': this.settings().quality = v as MenuSettings['quality']; g.sfx('ui_tap'); this.apply(); this.render(false); break;
      case 'save': rpg.save(); g.sfx('ui_confirm'); this.note('Saved · 已存'); break;
      case 'unstuck': {
        const r = g.unstuck.press();
        if (r === 'riding') { g.sfx('ui_deny'); this.note('Not while riding', '#ff9a80'); break; }
        g.sfx('ui_confirm');
        this.close();
        g.hud.toast(r === 'respawn' ? '脫困 · Back to your checkpoint' : '脫困 · Back on solid ground', 0xaad4ff);
        break;
      }
      case 'reset':
        this.confirm('重', 'Start over?', '重來', 'Your Courier, quests, cash and gear are wiped. The Stack forgets you.', 'Reset save', true, () => {
          rpg.reset();
          location.reload();
        });
        break;
      case 'modal-ok': { const f = this.modalOk; this.closeModal(false); f?.(); break; }
      case 'modal-cancel': this.closeModal(); break;
    }
  }

  private switchTab(s: Screen): void {
    if (s === this.screen) return;
    this.screen = s;
    if (s !== 'map') this.travelFocus = false;
    if (s !== 'settings') this.pause = false;
    if (s !== this.ctx) this.lastScreen = s;
    this.unselect(false);
    this.game.sfx('ui_tap');
    this.render(true);
  }

  private buy(id: string, n: number): void {
    const rpg = this.rpg, g = this.game;
    let got = 0;
    for (let i = 0; i < n; i++) { if (!rpg.buy(this.shopId, id)) break; got++; }
    if (got) { g.sfx('cash'); this.note(`Bought · ${this.itemName(id)}${got > 1 ? ` ×${got}` : ''}`, '#ffe19a'); }
    else { g.sfx('ui_deny'); this.note('Not enough copper', '#ff9a80'); }
    this.qty = 1;
    this.dirty = true;
  }

  private sell(id: string, n: number): void {
    const earned = this.rpg.sell(id, n);
    if (earned > 0) { this.game.sfx('cash'); this.note(`Sold · +${fmtNum(earned)} 文`, '#ffe19a'); }
    else { this.game.sfx('ui_deny'); this.note('Mr. Ho will not take that', '#ff9a80'); }
    this.qty = 1;
    this.dirty = true;
  }

  private askTravel(level: number): void {
    const L = LEVELS[level - 1];
    if (!L) return;
    this.game.sfx('ui_tap');
    this.confirm('龍', 'Ride the Dragon Line?', '龍脈', `To ${L.zh} ${L.name}, level ${level}. Enemies there are level ${L.band[0]}–${L.band[1]}.`, 'Travel', false, () => {
      const g = this.game;
      if (!g.travel) { g.sfx('ui_deny'); this.note('The line is silent', '#ff9a80'); return; }
      g.sfx('ui_confirm');
      this.close();
      g.travel(level);
    });
  }

  // ---------------------------------------------------------------- modal, notice, keyboard

  private confirm(seal: string, title: string, zh: string, text: string, ok: string, danger: boolean, cb: () => void): void {
    (this.modal.firstElementChild as HTMLElement).innerHTML = `<span class="seal">${seal}</span>
      <h3><span class="zh">${zh}</span>${esc(title)}</h3><p>${esc(text)}</p>
      <div class="row2"><button class="b ghost" data-a="modal-cancel">Cancel</button><button class="b ${danger ? 'danger' : 'pri'}" data-a="modal-ok">${esc(ok)}</button></div>`;
    this.modalOk = cb;
    this.modal.classList.add('on');
    (this.modal.querySelector('[data-a="modal-cancel"]') as HTMLElement | null)?.focus({ preventScroll: true });
  }

  private closeModal(sound = true): void {
    if (!this.modalOk && !this.modal.classList.contains('on')) return;
    this.modalOk = null;
    this.modal.classList.remove('on');
    if (sound) this.game.sfx('ui_close');
  }

  private note(text: string, color = '#f3dca2'): void {
    this.noteEl.textContent = text;
    this.noteEl.style.color = color;
    this.noteEl.classList.remove('on');
    void this.noteEl.offsetWidth;
    this.noteEl.classList.add('on');
    this.noteT = 1.6;
  }

  private focusables(): HTMLElement[] {
    const scope = this.modalOk ? this.modal : this.root;
    const sel = this.modalOk ? '[data-a]' : '.mn-body [data-a], .mn-body input, .mn-sheet.on [data-a]';
    return [...scope.querySelectorAll<HTMLElement>(sel)].filter((el) => !(el as HTMLButtonElement).disabled && el.offsetParent !== null);
  }

  private focusFirst(): void {
    if (!this.opened || this.game.input.device === 'touch') return;
    this.focusables()[0]?.focus({ preventScroll: true });
  }

  private key(e: KeyboardEvent): void {
    if (!this.opened) return;
    const t = e.target as HTMLElement;
    const inRange = t instanceof HTMLInputElement && t.type === 'range';
    if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && !inRange && !this.modalOk) {
      e.preventDefault();
      const tabs = [...this.tabsEl.querySelectorAll<HTMLElement>('[data-v]')].map((el) => el.dataset.v as Screen);
      const i = tabs.indexOf(this.screen);
      const n = tabs[(i + (e.code === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      if (n) this.switchTab(n);
      return;
    }
    if (e.code === 'ArrowDown' || e.code === 'ArrowUp') {
      e.preventDefault();
      const list = this.focusables();
      if (!list.length) return;
      const i = list.indexOf(document.activeElement as HTMLElement);
      const n = i < 0 ? 0 : (i + (e.code === 'ArrowDown' ? 1 : list.length - 1)) % list.length;
      list[n].focus();
      list[n].scrollIntoView({ block: 'nearest' });
      return;
    }
    if ((e.code === 'Enter' || e.code === 'NumpadEnter') && t.dataset?.a && t.tagName !== 'BUTTON') {
      e.preventDefault();
      t.click();
    }
  }
}
