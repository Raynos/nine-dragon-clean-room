// The facade the 3D runtime talks to. It owns the GameState, turns GameEvents into progress
// and announces every change as an RpgEvent. Content is injected (see content.ts: createRpg()).

import * as B from './balance';
import { CITY_LEVEL_FLAG, QuestEngine } from './quests';
import { AutoSaver, clearSave, defaultStorage, saveGame, type SaveStorage } from './save';
import * as S from './state';
import type {
  Checkpoint, Content, DialogueAction, DialogueNode, EnemySpec, GameEvent, GameState, InteractableDef, ItemDef, LootDrop,
  PlayerStats, QuestDef, QuestView, Reward, RpgEvent, Vec3, WeaponId, WorldDirective,
} from './types';

type BuffStat = NonNullable<ItemDef['buff']>['stat'];
type CharmStat = NonNullable<ItemDef['charm']>['stat'];
export interface Buff { stat: BuffStat; mul: number; left: number; }

/** The Dragon Line dock attuned for free when the ability is granted (Taiping Ward, where the Courier lives). */
export const HOME_DOCK = 5;

export interface RpgOptions {
  /** where save() writes; defaults to localStorage when present, null disables saving */
  storage?: SaveStorage | null;
  /** seconds between throttled autosaves */
  autosaveSec?: number;
  /** the world stamp the saved checkpoint belongs to (save.ts readSave) */
  savedWorld?: string | null;
}

/**
 * The runtime's view of the built world, so the rpg layer can keep its checkpoint honest without
 * importing Rapier (src/core/game.ts installs it; headless tests run without one).
 */
export interface WorldGuard {
  /** the world stamp of a city level, or null while it is not built */
  stamp(level: number): string | null;
  /** is this spot open ground? null when its level is not built (cannot tell) */
  open(cp: Checkpoint): boolean | null;
  /** the designed respawn for a city level, resolved in the current world */
  respawn(level: number): Checkpoint;
}

export class Rpg {
  state: GameState;
  readonly content: Content;
  readonly quests: QuestEngine;
  private readonly rng: () => number;
  private readonly listeners = new Set<(e: RpgEvent) => void>();
  private buffList: Buff[] = [];
  private readonly storage: SaveStorage | null;
  private readonly autosave: AutoSaver;
  private readonly items = new Map<string, ItemDef>();
  private readonly interactables = new Map<string, InteractableDef>();
  private readonly placeLevel = new Map<string, number>();
  /** quest-kind items some collect objective asks for (these drop from kills only while wanted) */
  private readonly questCollected = new Set<string>();

  /** set by the runtime once the world is built (null in headless tests) */
  guard: WorldGuard | null = null;
  /** the world stamp state.checkpoint was checked in (written as the save's `world`) */
  posWorld: string | null;
  /** the last checkpoint that passed the guard, for a save that finds the current one blocked */
  private lastGood: Checkpoint | null = null;

  constructor(content: Content, saved?: GameState | null, rng: () => number = Math.random, opts: RpgOptions = {}) {
    this.content = content;
    this.posWorld = saved ? opts.savedWorld ?? null : null;
    this.rng = rng;
    this.storage = opts.storage === undefined ? defaultStorage() : opts.storage;
    this.autosave = new AutoSaver(() => this.save(), opts.autosaveSec ?? 20);
    for (const i of content.items) this.items.set(i.id, i);
    for (const i of content.interactables) this.interactables.set(i.id, i);
    for (const p of content.places) this.placeLevel.set(p.id, p.level);
    for (const q of content.quests) for (const st of q.steps) for (const o of st.objectives) {
      if (o.type === 'collect' && this.items.get(o.item)?.kind === 'quest') this.questCollected.add(o.item);
    }
    this.state = saved ?? S.newGame();
    this.quests = new QuestEngine({ content, state: () => this.state, emit: (e) => this.emit(e), grant: (r) => this.grant(r) });
    this.state.hp = Math.min(this.state.hp, this.stats().maxHp);
    // events from here fire before anyone subscribes; the runtime reads activeDirectives() after on()
    this.quests.refresh();
  }

  // ---------------------------------------------------------------- events

  on(fn: (e: RpgEvent) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(e: RpgEvent): void {
    if (e.type === 'world') for (const id of e.directive.enable ?? []) S.setFlag(this.state, `enabled:${id}`);
    for (const fn of this.listeners) fn(e);
  }

  dispatch(e: GameEvent): void {
    const s = this.state;
    switch (e.type) {
      case 'tick':
        s.playSeconds += e.dt;
        this.tickBuffs(e.dt);
        this.autosave.tick(e.dt);
        return;
      case 'enemy_killed':
        this.onKill(e.spec, e.pos);
        break;
      case 'level_entered':
        S.setFlag(s, CITY_LEVEL_FLAG, e.cityLevel);
        break;
      case 'item_collected':
        this.giveItem(e.item, e.count);
        break;
      case 'dungeon_cleared':
        S.setFlag(s, `dungeon:${e.dungeon}`);
        this.autosave.request(true);
        break;
      case 'happening_cleared': {
        const h = this.content.happenings.find((x) => x.id === e.id);
        S.setFlag(s, `happening:${e.id}`, ((s.flags[`happening:${e.id}`] as number) || 0) + 1);
        if (h) this.grant(h.reward);
        break;
      }
      case 'player_died':
        S.setFlag(s, 'deaths', ((s.flags.deaths as number) || 0) + 1);
        break;
      default:
        break;
    }
    this.quests.handle(e);
  }

  private onKill(spec: EnemySpec, pos: Vec3): void {
    this.state.kills++;
    this.gainXp(Math.round(spec.xp * B.xpLevelMul(spec.level, this.state.level)));
    const table = this.content.loot.find((t) => t.id === spec.lootTable);
    if (table) this.applyDrops(this.questDropsOnly(B.rollLoot(table, spec.level, this.rng, { elite: spec.elite, boss: spec.boss, rare: spec.rare })), pos);
    this.autosave.request();
  }

  /**
   * Quest items that a collect objective asks for drop from kills only while an active quest still
   * needs them, and no more than it needs (no bag full of purses before anyone asked for one).
   */
  private questDropsOnly(drops: LootDrop[]): LootDrop[] {
    const out: LootDrop[] = [];
    for (const d of drops) {
      if (!d.itemId || !this.questCollected.has(d.itemId)) { out.push(d); continue; }
      const n = Math.min(d.count, this.quests.stillNeeded(d.itemId));
      if (n > 0) out.push({ ...d, count: n });
    }
    return out;
  }

  private gainXp(amount: number): void {
    const s = this.state;
    if (amount <= 0 || s.level >= B.MAX_LEVEL) return;
    const levels = S.addXp(s, amount);
    this.emit({ type: 'xp', amount, total: s.xp, toNext: B.xpToNext(s.level) });
    for (const level of levels) {
      const stats = this.stats();
      s.hp = stats.maxHp;
      this.emit({ type: 'level_up', level, stats });
    }
    if (levels.length) {
      this.quests.refresh();
      this.autosave.request(true);
    }
  }

  private addCash(amount: number): void {
    const d = S.addCash(this.state, amount);
    if (d !== 0) this.emit({ type: 'cash', amount: d, total: this.state.cash });
  }

  private giveItem(id: string, count: number): void {
    if (count === 0) return;
    const total = S.addItem(this.state, id, count);
    this.emit({ type: 'item', item: id, count, total });
    const def = this.items.get(id);
    if (count > 0 && def?.kind === 'collectible') this.collect(id);
    this.quests.syncInventory();
  }

  private collect(id: string): void {
    if (!S.addCollectible(this.state, id)) return;
    const set = this.content.sets.find((x) => x.items.includes(id)) ?? this.content.sets.find((x) => x.id === this.items.get(id)?.set);
    if (!set) return;
    const have = set.items.filter((i) => this.state.collectibles.includes(i)).length;
    this.emit({ type: 'collectible', item: id, set: set.id, have, of: set.items.length });
    if (have === set.items.length) {
      this.emit({ type: 'banner', text: set.name, sub: 'Collection complete' });
      this.grant(set.reward);
    }
  }

  private applyDrops(drops: LootDrop[], pos?: Vec3): void {
    if (!drops.length) return;
    this.emit({ type: 'loot', drops, pos });
    for (const d of drops) {
      if (d.cash) this.addCash(d.cash * Math.max(1, d.count));
      if (d.itemId) this.giveItem(d.itemId, d.count);
    }
  }

  /** Pays out a reward. Weapons arrive at the tier the curve expects for the player's level. */
  private grant(r: Reward): void {
    const s = this.state;
    if (r.xp) this.gainXp(r.xp);
    if (r.cash) this.addCash(r.cash);
    for (const it of r.items ?? []) this.giveItem(it.id, it.count);
    if (r.weapon) {
      const tier = S.giveWeapon(s, r.weapon, B.grantTier(s.level));
      if (this.content.weapons[r.weapon].kind === 'ranged' && !s.ranged) s.ranged = r.weapon;
      this.emit({ type: 'weapon', weapon: r.weapon, tier });
    }
    if (r.ability && !s.abilities[r.ability]) {
      s.abilities[r.ability] = true;
      this.emit({ type: 'ability', ability: r.ability });
      if (r.ability === 'dragonLine') this.unlockDock(HOME_DOCK);
    }
    this.autosave.request(true);
  }

  // ---------------------------------------------------------------- combat

  /** Summed value of a charm stat over the equipped charms (lifesteal, glide, grapple are runtime-side). */
  charmValue(stat: CharmStat): number {
    let v = 0;
    for (const id of this.state.charms) {
      const c = this.items.get(id)?.charm;
      if (c && c.stat === stat) v += c.value;
    }
    return v;
  }

  stats(): PlayerStats {
    const charms: B.StatBonuses['charms'] = {};
    for (const st of ['damage', 'defense', 'crit', 'hp'] as const) charms[st] = this.charmValue(st);
    const buffs: B.StatBonuses['buffs'] = {};
    for (const b of this.buffList) buffs[b.stat] = (buffs[b.stat] ?? 1) * b.mul;
    return B.playerStats(this.state.level, { charms, buffs });
  }

  xpToNext(): number {
    return B.xpToNext(this.state.level);
  }

  rollEnemy(typeId: string, level?: number, opts?: { elite?: boolean; forceRare?: boolean }): EnemySpec {
    const type = this.content.enemies.find((t) => t.id === typeId);
    if (!type) throw new Error(`rollEnemy: unknown enemy type '${typeId}'`);
    return B.rollEnemy(type, level, this.rng, opts);
  }

  playerHit(weapon: WeaponId, moveMul: number, target: EnemySpec, opts: { backstab?: boolean; airborne?: boolean; charged?: boolean } = {}): { amount: number; crit: boolean } {
    return B.playerHit({
      state: this.state,
      stats: this.stats(),
      weapon: this.content.weapons[weapon],
      tier: Math.max(1, this.state.weapons[weapon]),
      moveMul,
      target,
      rng: this.rng,
      ...opts,
    });
  }

  enemyHit(spec: EnemySpec, mul = 1): number {
    return B.enemyHit(spec, mul, this.stats(), this.state.level);
  }

  damagePlayer(amount: number): { hp: number; dead: boolean } {
    const s = this.state;
    s.hp = Math.max(0, s.hp - Math.max(0, amount));
    return { hp: s.hp, dead: s.hp <= 0 };
  }

  healPlayer(amount: number): number {
    const s = this.state;
    s.hp = Math.min(this.stats().maxHp, s.hp + Math.max(0, amount));
    return s.hp;
  }

  /** Full hp, 5% cash lost, buffs cleared. The runtime moves the player to state.checkpoint. */
  respawn(): void {
    this.buffList = [];
    this.addCash(-B.deathPenalty(this.state.cash));
    this.state.hp = this.stats().maxHp;
  }

  /**
   * Sets the respawn / load spot. With a guard installed, a spot that is not open ground is refused
   * (returns false; the previous checkpoint stays) and an accepted one carries its level's world stamp.
   * `id` names a designed spot (a place) so a later build can resolve it again.
   */
  setCheckpoint(level: number, x: number, y: number, z: number, id?: string): boolean {
    const cp: Checkpoint = id ? { level, x, y, z, id } : { level, x, y, z };
    if (this.guard && this.guard.open(cp) === false) return false;
    this.state.checkpoint = cp;
    this.posWorld = this.guard?.stamp(level) ?? null;
    if (this.guard) this.lastGood = { ...cp };
    return true;
  }

  // ---------------------------------------------------------------- quests

  questViews(filter?: 'active' | 'available' | 'done'): QuestView[] {
    return this.quests.views(filter);
  }

  tracked(): QuestView | null {
    const id = this.state.trackedQuest;
    if (id && this.state.quests[id]?.state === 'active') return this.quests.view(id);
    const active = this.quests.views('active');
    return active.find((v) => v.kind === 'main') ?? active[0] ?? null;
  }

  track(id: string | null): void {
    if (id === null || this.state.quests[id]?.state === 'active') this.state.trackedQuest = id;
  }

  acceptQuest(id: string): boolean {
    const ok = this.quests.accept(id);
    if (ok) this.autosave.request(true);
    return ok;
  }

  questsFromNpc(npcId: string): { available: QuestDef[]; active: QuestDef[] } {
    return this.quests.fromNpc(npcId);
  }

  bountyBoard(): QuestView[] {
    return this.quests.bountyBoard();
  }

  activeDirectives(): { quest: string; directive: WorldDirective }[] {
    return this.quests.activeDirectives();
  }

  /**
   * Dialogue / choice conditions: `flag`, `!cond`, `quest:<id>` (active), `available:<id>`,
   * `done:<id>`, `has:<item>`, `level>=N`, `ability:<name>`.
   */
  check(cond: string): boolean {
    const s = this.state;
    if (cond.startsWith('!')) return !this.check(cond.slice(1));
    const m = /^level>=(\d+)$/.exec(cond);
    if (m) return s.level >= Number(m[1]);
    const [k, v] = cond.split(':', 2);
    if (v !== undefined) {
      if (k === 'quest') return s.quests[v]?.state === 'active';
      if (k === 'available') return s.quests[v]?.state === 'available';
      if (k === 'done') return s.quests[v]?.state === 'done';
      if (k === 'has') return S.itemCount(s, v) > 0;
      if (k === 'ability') return !!s.abilities[v as keyof GameState['abilities']];
    }
    return !!s.flags[cond];
  }

  /**
   * The node a conversation starts on: the node of the first quest in `rootByQuest` that is active or
   * available, else the first node. When that root belongs to one quest while the npc still has another
   * quest on offer (a side quest while the main quest has the root), a choice leading to the other
   * quest's node is appended, so the offer is never hidden behind the main quest.
   */
  dialogueRoot(npcId: string): DialogueNode | null {
    const npc = this.content.npcs.find((n) => n.id === npcId);
    if (!npc) return null;
    const live = Object.entries(npc.rootByQuest ?? {}).filter(([qid, nodeId]) => {
      const st = this.state.quests[qid]?.state;
      return (st === 'active' || st === 'available') && npc.dialogue.some((d) => d.id === nodeId);
    });
    if (!live.length) return npc.dialogue[0] ? this.filterChoices(npc.dialogue[0]) : null;
    const [, rootId] = live[0];
    const root = this.filterChoices(npc.dialogue.find((d) => d.id === rootId)!);
    const extra: NonNullable<DialogueNode['choices']> = [];
    for (const [qid, nodeId] of live.slice(1)) {
      const q = this.quests.def(qid);
      if (nodeId === rootId || this.state.quests[qid]?.state !== 'available' || !q || extra.some((c) => c.next === nodeId)) continue;
      extra.push({ text: `About "${q.name}"...`, next: nodeId });
    }
    if (!extra.length) return root;
    // after the quest's own choices, before a closing "Goodbye."
    const choices = [...(root.choices ?? [])];
    const bye = choices.length && choices[choices.length - 1].text === 'Goodbye.' ? 1 : 0;
    choices.splice(choices.length - bye, 0, ...extra);
    return { ...root, choices };
  }

  /** A dialogue node by id, with choices whose `if` fails removed. */
  dialogueNode(npcId: string, nodeId: string): DialogueNode | null {
    const node = this.content.npcs.find((n) => n.id === npcId)?.dialogue.find((d) => d.id === nodeId);
    return node ? this.filterChoices(node) : null;
  }

  private filterChoices(node: DialogueNode): DialogueNode {
    if (!node.choices) return node;
    return { ...node, choices: node.choices.filter((c) => !c.if || this.check(c.if)) };
  }

  /** State side of a dialogue choice. 'shop' / 'upgrade' / 'travel' only open runtime UI. */
  doDialogueAction(_npcId: string, a: DialogueAction): void {
    switch (a.type) {
      case 'accept': this.acceptQuest(a.quest); break;
      case 'flag': S.setFlag(this.state, a.flag); this.quests.refresh(); break;
      case 'heal': this.state.hp = this.stats().maxHp; break;
      default: break;
    }
  }

  // ---------------------------------------------------------------- economy

  shop(id: string): { item: ItemDef; price: number; affordable: boolean }[] {
    const shop = this.content.shops.find((x) => x.id === id);
    if (!shop) return [];
    const out: { item: ItemDef; price: number; affordable: boolean }[] = [];
    for (const st of shop.stock) {
      const item = this.items.get(st.item);
      if (!item || (st.minLevel ?? 0) > this.state.level) continue;
      out.push({ item, price: st.price, affordable: this.state.cash >= st.price });
    }
    return out;
  }

  buy(shopId: string, itemId: string): boolean {
    const entry = this.shop(shopId).find((x) => x.item.id === itemId);
    if (!entry || !entry.affordable) return false;
    this.addCash(-entry.price);
    this.giveItem(itemId, 1);
    this.autosave.request();
    return true;
  }

  /** Sells at the item's value. Quest items and collectibles cannot be sold. Returns cash earned. */
  sell(itemId: string, count = 1): number {
    const item = this.items.get(itemId);
    if (!item || item.kind === 'quest' || item.kind === 'collectible') return 0;
    const n = Math.min(count, S.itemCount(this.state, itemId));
    if (n <= 0) return 0;
    this.giveItem(itemId, -n);
    if (S.itemCount(this.state, itemId) === 0) S.setCharm(this.state, itemId, false);
    const earned = item.value * n;
    this.addCash(earned);
    this.autosave.request();
    return earned;
  }

  useItem(itemId: string): boolean {
    const item = this.items.get(itemId);
    if (!item || item.kind !== 'consumable' || S.itemCount(this.state, itemId) <= 0) return false;
    if (item.heal) this.healPlayer(item.heal * this.stats().maxHp);
    if (item.buff) {
      const { stat, mul, sec } = item.buff;
      this.buffList = this.buffList.filter((b) => b.stat !== stat);
      this.buffList.push({ stat, mul, left: sec });
    }
    this.giveItem(itemId, -1);
    return true;
  }

  equipCharm(itemId: string, on: boolean): boolean {
    if (this.items.get(itemId)?.kind !== 'charm') return false;
    const ok = S.setCharm(this.state, itemId, on);
    this.state.hp = Math.min(this.state.hp, this.stats().maxHp);
    return ok;
  }

  upgradeCost(w: WeaponId): { cash: number; materials: { id: string; count: number }[] } | null {
    return B.upgradeCost(this.state.weapons[w], this.content.upgradeMaterials);
  }

  upgradeWeapon(w: WeaponId): boolean {
    const cost = this.upgradeCost(w);
    const s = this.state;
    if (!cost || s.cash < cost.cash || !cost.materials.every((m) => S.itemCount(s, m.id) >= m.count)) return false;
    this.addCash(-cost.cash);
    for (const m of cost.materials) this.giveItem(m.id, -m.count);
    s.weapons[w]++;
    this.emit({ type: 'weapon', weapon: w, tier: s.weapons[w] });
    this.autosave.request(true);
    return true;
  }

  equip(w: WeaponId): void {
    if (this.state.weapons[w] <= 0) return;
    if (this.content.weapons[w].kind === 'melee') this.state.melee = w;
    else this.state.ranged = w;
  }

  // ---------------------------------------------------------------- world

  unlockDock(cityLevel: number): void {
    if (S.unlockDock(this.state, cityLevel)) {
      this.emit({ type: 'banner', text: 'Dragon Line dock', sub: `Level ${cityLevel} unlocked` });
      this.autosave.request(true);
    }
  }

  /** Enabled by a quest directive (now or earlier) or by a flag `enabled:<id>`. */
  isEnabled(targetId: string): boolean {
    return !!this.state.flags[`enabled:${targetId}`];
  }

  private isOnce(it: InteractableDef): boolean {
    return it.once ?? (it.kind === 'chest' || it.kind === 'cache' || !!it.collectible);
  }

  /**
   * Whether interact(id) would succeed right now, without doing it (for prompts):
   * 'unknown', 'used' (one-shot, already used), or 'locked' (waiting for a quest directive;
   * docks wait for the dragonLine ability instead).
   */
  canInteract(targetId: string): { ok: boolean; reason?: 'unknown' | 'used' | 'locked' } {
    const it = this.interactables.get(targetId);
    if (!it) return { ok: false, reason: 'unknown' };
    if (this.isOnce(it) && this.state.flags[`used:${targetId}`]) return { ok: false, reason: 'used' };
    if (it.locked && !this.isEnabled(targetId)) return { ok: false, reason: 'locked' };
    if (it.kind === 'dock' && !this.state.abilities.dragonLine) return { ok: false, reason: 'locked' };
    return { ok: true };
  }

  /**
   * Use a world object: checks locks / one-shot use, pays loot and collectibles, attunes docks,
   * heals at shrines, then counts as an 'interacted' event. Call this instead of dispatching 'interacted'.
   * Docks: refused ('locked') until the dragonLine ability is owned; using one attunes its level
   * (unlockDock) and the runtime then opens the travel map.
   */
  interact(targetId: string): { ok: boolean; reason?: string } {
    const check = this.canInteract(targetId);
    if (!check.ok) return check;
    const it = this.interactables.get(targetId)!;
    if (this.isOnce(it)) S.setFlag(this.state, `used:${targetId}`);
    if (it.loot) this.applyDrops(it.loot);
    if (it.collectible) this.giveItem(it.collectible, 1);
    if (it.kind === 'dock') {
      const lv = this.placeLevel.get(it.place);
      if (lv !== undefined) this.unlockDock(lv);
    }
    if (it.kind === 'shrine') this.state.hp = this.stats().maxHp;
    this.quests.handle({ type: 'interacted', target: targetId });
    this.autosave.request();
    return { ok: true };
  }

  buffs(): { stat: string; mul: number; left: number }[] {
    return this.buffList.map((b) => ({ ...b }));
  }

  private tickBuffs(dt: number): void {
    if (!this.buffList.length) return;
    for (const b of this.buffList) b.left -= dt;
    this.buffList = this.buffList.filter((b) => b.left > 0);
  }

  /** Writes the save. Never a checkpoint the guard says is blocked: the last good one, else the level's respawn. */
  save(): void {
    const g = this.guard;
    if (g && g.open(this.state.checkpoint) === false) {
      const cp = this.lastGood && g.open(this.lastGood) !== false ? this.lastGood : g.respawn(this.state.checkpoint.level);
      this.state.checkpoint = { ...cp };
      this.posWorld = g.stamp(cp.level);
    }
    if (saveGame(this.state, this.storage, this.posWorld)) this.emit({ type: 'saved' });
  }

  /** New game: wipes the save and starts over (the first main quest auto-starts). */
  reset(): void {
    clearSave(this.storage);
    this.state = S.newGame();
    this.posWorld = null;
    this.lastGood = null;
    this.buffList = [];
    this.quests.refresh();
  }
}
