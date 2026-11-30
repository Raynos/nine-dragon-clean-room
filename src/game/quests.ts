// Quest engine: availability, accept, progress from GameEvents, step advance, rewards, world directives.
// It owns state.quests / trackedQuest / bountiesDone; rewards are paid through the host.

import { questXp } from './balance';
import { itemCount, removeItem } from './state';
import type { Content, DungeonId, GameEvent, GameState, ObjectiveDef, QuestDef, QuestProgress, QuestStepDef, QuestView, Reward, RpgEvent, WorldDirective } from './types';

export interface QuestHost {
  content: Content;
  state(): GameState;
  emit(e: RpgEvent): void;
  /** pays a quest reward (xp, cash, items, weapon, ability) */
  grant(reward: Reward): void;
}

/** Where the compass points for a dungeon objective. */
export const DUNGEON_ENTRANCE: Record<DungeonId, string> = { fort: 'fort_breach', restaurant: 'gangway', pagoda: 'pagoda_roof' };

/** Required count of an objective. */
export function objectiveOf(o: ObjectiveDef): number {
  return o.type === 'kill' || o.type === 'collect' || o.type === 'traverse' ? Math.max(1, o.count) : 1;
}

/** How much this event advances this objective (collect is synced from the inventory instead). */
export function objectiveDelta(o: ObjectiveDef, e: GameEvent): number {
  switch (o.type) {
    case 'kill':
      return e.type === 'enemy_killed' &&
        (!o.typeId || o.typeId === e.spec.typeId) &&
        (!o.archetype || o.archetype === e.spec.archetype) &&
        (!o.place || o.place === e.place) &&
        (o.cityLevel === undefined || o.cityLevel === e.cityLevel)
        ? 1
        : 0;
    case 'boss':
      return e.type === 'enemy_killed' && e.spec.typeId === o.typeId ? 1 : 0;
    case 'talk':
      return e.type === 'npc_talked' && e.npc === o.npc ? 1 : 0;
    case 'reach':
      return e.type === 'place_entered' && e.place === o.place ? 1 : 0;
    case 'interact':
      return e.type === 'interacted' && e.target === o.target ? 1 : 0;
    case 'traverse':
      return e.type === 'traversed' && e.kind === o.kind ? Math.max(0, e.amount) : 0;
    case 'dungeon':
      return e.type === 'dungeon_cleared' && e.dungeon === o.dungeon ? 1 : 0;
    case 'level':
      return e.type === 'level_entered' && e.cityLevel === o.cityLevel ? 1 : 0;
    case 'collect':
      return 0;
  }
}

/** Flag key holding the city level the player is on (set by the facade on level_entered). */
export const CITY_LEVEL_FLAG = 'cityLevel';

export class QuestEngine {
  readonly byId = new Map<string, QuestDef>();
  private readonly mainIndex = new Map<string, number>();

  constructor(private readonly host: QuestHost) {
    for (const q of host.content.quests) this.byId.set(q.id, q);
    host.content.mainOrder.forEach((id, i) => this.mainIndex.set(id, i));
  }

  private get s(): GameState {
    return this.host.state();
  }

  def(id: string): QuestDef | undefined {
    return this.byId.get(id);
  }

  progress(id: string): QuestProgress | undefined {
    return this.s.quests[id];
  }

  isDone(id: string): boolean {
    return this.s.quests[id]?.state === 'done';
  }

  /** Requirements met and not yet taken (or a repeatable bounty back on the wall). */
  canOffer(q: QuestDef): boolean {
    const p = this.s.quests[q.id];
    if (p && p.state !== 'available') return false;
    if (q.minLevel !== undefined && this.s.level < q.minLevel) return false;
    if (q.requires && !q.requires.every((r) => this.isDone(r))) return false;
    const i = this.mainIndex.get(q.id);
    if (i !== undefined && i > 0 && !this.isDone(this.host.content.mainOrder[i - 1])) return false;
    return true;
  }

  /** Marks newly offerable quests available; giver-less main quests start on their own. */
  refresh(): void {
    for (const q of this.host.content.quests) {
      if (!this.canOffer(q)) continue;
      const p = this.s.quests[q.id];
      if (q.kind === 'main' && !q.giver) {
        this.start(q);
      } else if (!p) {
        this.s.quests[q.id] = { step: 0, counts: [], state: 'available' };
        this.host.emit({ type: 'quest_available', quest: q.id });
      }
    }
  }

  accept(id: string): boolean {
    const q = this.byId.get(id);
    if (!q || !this.canOffer(q)) return false;
    this.start(q);
    return true;
  }

  private start(q: QuestDef): void {
    if (q.steps.length === 0) return;
    this.s.quests[q.id] = { step: 0, counts: q.steps[0].objectives.map(() => 0), state: 'active' };
    const tracked = this.s.trackedQuest ? this.s.quests[this.s.trackedQuest] : undefined;
    if (q.kind === 'main' || !tracked || tracked.state !== 'active') this.s.trackedQuest = q.id;
    this.host.emit({ type: 'quest_started', quest: q.id });
    this.beginStep(q);
  }

  private beginStep(q: QuestDef): void {
    const p = this.s.quests[q.id];
    const step = q.steps[p.step];
    this.host.emit({ type: 'quest_step', quest: q.id, step: p.step });
    if (step.world) {
      this.host.emit({ type: 'world', directive: step.world, quest: q.id });
      if (step.world.banner) this.host.emit({ type: 'banner', text: step.world.banner, sub: q.name });
    }
    // objectives that may already be satisfied when the step opens
    const here = this.s.flags[CITY_LEVEL_FLAG];
    step.objectives.forEach((o, i) => {
      if (o.type === 'level' && here === o.cityLevel) p.counts[i] = 1;
    });
    this.syncCollect(q, false);
    this.checkStep(q);
  }

  /** Feeds a runtime event to every active quest. */
  handle(e: GameEvent): void {
    const active = Object.keys(this.s.quests).filter((id) => this.s.quests[id].state === 'active');
    for (const id of active) {
      const q = this.byId.get(id);
      const p = this.s.quests[id];
      if (!q || p.state !== 'active') continue;
      const step = q.steps[p.step];
      let changed = false;
      step.objectives.forEach((o, i) => {
        const of = objectiveOf(o);
        if (p.counts[i] >= of) return;
        const d = objectiveDelta(o, e);
        if (d <= 0) return;
        p.counts[i] = Math.min(of, p.counts[i] + d);
        changed = true;
        this.host.emit({ type: 'objective', quest: id, step: p.step, index: i, count: Math.floor(p.counts[i]), of });
      });
      if (changed) this.checkStep(q);
    }
    this.syncInventory();
  }

  /** How many more of `itemId` the active steps' collect objectives still need (0 = nobody wants it). */
  stillNeeded(itemId: string): number {
    let need = 0;
    for (const [id, p] of Object.entries(this.s.quests)) {
      const q = this.byId.get(id);
      if (!q || p.state !== 'active') continue;
      for (const o of q.steps[p.step].objectives) if (o.type === 'collect' && o.item === itemId) need += o.count;
    }
    return Math.max(0, need - itemCount(this.s, itemId));
  }

  /** Re-reads the inventory for every active collect objective. Call after any inventory change. */
  syncInventory(): void {
    for (const id of Object.keys(this.s.quests)) {
      const q = this.byId.get(id);
      if (q && this.s.quests[id].state === 'active') this.syncCollect(q, true);
    }
  }

  private syncCollect(q: QuestDef, check: boolean): void {
    const p = this.s.quests[q.id];
    const step = q.steps[p.step];
    let changed = false;
    step.objectives.forEach((o, i) => {
      if (o.type !== 'collect') return;
      const n = Math.min(objectiveOf(o), itemCount(this.s, o.item));
      if (n === p.counts[i]) return;
      p.counts[i] = n;
      changed = true;
      this.host.emit({ type: 'objective', quest: q.id, step: p.step, index: i, count: n, of: objectiveOf(o) });
    });
    if (changed && check) this.checkStep(q);
  }

  private checkStep(q: QuestDef): void {
    const p = this.s.quests[q.id];
    if (p.state !== 'active') return;
    const step = q.steps[p.step];
    if (!step.objectives.every((o, i) => p.counts[i] >= objectiveOf(o))) return;
    if (step.onComplete) this.host.emit({ type: 'dialogue', speaker: step.onComplete.speaker, lines: step.onComplete.lines });
    this.consumeQuestItems(step);
    if (p.step + 1 < q.steps.length) {
      p.step++;
      p.counts = q.steps[p.step].objectives.map(() => 0);
      this.beginStep(q);
    } else {
      this.complete(q);
    }
  }

  /** Quest-kind items handed in by a collect objective leave the inventory. */
  private consumeQuestItems(step: QuestStepDef): void {
    for (const o of step.objectives) {
      if (o.type !== 'collect') continue;
      const item = this.host.content.items.find((i) => i.id === o.item);
      if (item?.kind === 'quest') removeItem(this.s, o.item, Math.min(itemCount(this.s, o.item), o.count));
    }
  }

  rewardOf(q: QuestDef): Reward {
    return { ...q.reward, xp: q.reward.xp ?? questXp(q.level, q.kind) };
  }

  private complete(q: QuestDef): void {
    const s = this.s;
    s.quests[q.id] = { step: q.steps.length - 1, counts: [], state: 'done' };
    if (q.kind === 'bounty' && !s.bountiesDone.includes(q.id)) s.bountiesDone.push(q.id);
    const reward = this.rewardOf(q);
    this.host.emit({ type: 'quest_done', quest: q.id, reward });
    if (s.trackedQuest === q.id) s.trackedQuest = null;
    this.host.grant(reward);
    if (q.repeatable) {
      s.quests[q.id] = { step: 0, counts: [], state: 'available' };
      this.host.emit({ type: 'quest_available', quest: q.id });
    }
    this.refresh();
    if (!s.trackedQuest || s.quests[s.trackedQuest]?.state !== 'active') s.trackedQuest = this.firstActive();
  }

  private firstActive(): string | null {
    const ids = Object.keys(this.s.quests).filter((id) => this.s.quests[id].state === 'active');
    return ids.find((id) => this.byId.get(id)?.kind === 'main') ?? ids[0] ?? null;
  }

  // ---------------------------------------------------------------- views

  activeDirectives(): { quest: string; directive: WorldDirective }[] {
    const out: { quest: string; directive: WorldDirective }[] = [];
    for (const [id, p] of Object.entries(this.s.quests)) {
      const q = this.byId.get(id);
      const w = p.state === 'active' ? q?.steps[p.step]?.world : undefined;
      if (w) out.push({ quest: id, directive: w });
    }
    return out;
  }

  view(id: string): QuestView | null {
    const q = this.byId.get(id);
    const p = this.s.quests[id];
    if (!q || !p) return null;
    const stepIdx = Math.min(p.step, q.steps.length - 1);
    const step = q.steps[stepIdx];
    const done = p.state === 'done';
    const objectives = step.objectives.map((o, i) => {
      const of = objectiveOf(o);
      const count = done ? of : Math.floor(p.counts[i] ?? 0);
      return { text: o.text, count, of, done: count >= of };
    });
    return {
      id,
      kind: q.kind,
      name: q.name,
      level: q.level,
      state: p.state,
      stepIndex: stepIdx,
      stepCount: q.steps.length,
      stepTitle: p.state === 'available' ? q.summary : step.title,
      hint: step.hint,
      objectives,
      targets: p.state === 'active' ? this.targets(step, p.counts) : [],
    };
  }

  views(filter?: QuestProgress['state']): QuestView[] {
    const out: QuestView[] = [];
    for (const id of Object.keys(this.s.quests)) {
      const v = this.view(id);
      if (v && (!filter || v.state === filter)) out.push(v);
    }
    const rank = { main: 0, side: 1, bounty: 2 } as const;
    return out.sort((a, b) => rank[a.kind] - rank[b.kind] || a.level - b.level);
  }

  /** Place ids for the unfinished objectives of a step. */
  targets(step: QuestStepDef, counts: number[]): string[] {
    const c = this.host.content;
    const out = new Set<string>();
    const archOf = (typeId: string) => c.enemies.find((t) => t.id === typeId)?.archetype;
    const spawnPlace = (typeId?: string, archetype?: string, cityLevel?: number) => {
      const d = step.world?.spawn?.find((sp) => (!typeId || sp.typeId === typeId) && (!archetype || archOf(sp.typeId) === archetype));
      if (d) return d.place;
      if (!typeId && !archetype) return undefined;
      return c.spawns.find((z) => z.place !== 'streets' && (cityLevel === undefined || z.level === cityLevel) &&
        z.types.some((t) => (!typeId || t.typeId === typeId) && (!archetype || archOf(t.typeId) === archetype)))?.place;
    };
    /** a one-time chest still holding the item, else a spawn zone whose enemies drop it */
    const sourceOf = (item: string) => {
      const chest = c.interactables.find((x) => (x.collectible === item || x.loot?.some((l) => l.itemId === item)) && !this.s.flags[`used:${x.id}`]);
      if (chest) return chest.place;
      const drops = new Set(c.loot.filter((t) => t.rolls.some((r) => r.item === item)).map((t) => t.id));
      return c.spawns.find((z) => z.place !== 'streets' && z.types.some((t) => drops.has(c.enemies.find((e) => e.id === t.typeId)?.lootTable ?? '')))?.place;
    };
    step.objectives.forEach((o, i) => {
      if ((counts[i] ?? 0) >= objectiveOf(o)) return;
      let t: string | undefined;
      switch (o.type) {
        case 'reach': t = o.place; break;
        case 'talk': t = c.npcs.find((n) => n.id === o.npc)?.place; break;
        case 'interact': t = c.interactables.find((x) => x.id === o.target)?.place; break;
        case 'kill': t = o.place ?? spawnPlace(o.typeId, o.archetype, o.cityLevel); break;
        case 'boss': t = spawnPlace(o.typeId); break;
        case 'dungeon': t = DUNGEON_ENTRANCE[o.dungeon]; break;
        case 'collect': t = sourceOf(o.item); break;
        default: break;
      }
      if (t) out.add(t);
    });
    return [...out];
  }

  fromNpc(npcId: string): { available: QuestDef[]; active: QuestDef[] } {
    const available: QuestDef[] = [];
    const active: QuestDef[] = [];
    for (const q of this.host.content.quests) {
      const p = this.s.quests[q.id];
      if (!p) continue;
      if (p.state === 'available' && q.giver === npcId && this.canOffer(q)) available.push(q);
      if (p.state === 'active') {
        const talks = q.steps[p.step].objectives.some((o, i) => o.type === 'talk' && o.npc === npcId && (p.counts[i] ?? 0) < 1);
        if (q.giver === npcId || talks) active.push(q);
      }
    }
    return { available, active };
  }

  bountyBoard(): QuestView[] {
    return this.host.content.quests
      .filter((q) => q.kind === 'bounty' && (this.s.quests[q.id]?.state === 'active' || (this.s.quests[q.id]?.state === 'available' && this.canOffer(q))))
      .map((q) => this.view(q.id))
      .filter((v): v is QuestView => v !== null);
  }
}
