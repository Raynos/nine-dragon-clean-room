// Validates the REAL content (src/game/data) against the engine: referential integrity and a
// simulated main-quest playthrough. Skips while the data modules are still being written.

import { describe, expect, it } from 'vitest';
import { MAX_LEVEL } from '../src/game/balance';
import { PLACES } from '../src/game/data/places';
import { DUNGEON_ENTRANCE } from '../src/game/quests';
import { Rpg } from '../src/game/rpg';
import { ownedWeapons } from '../src/game/state';
import type { Content, EnemyTypeDef, GameEvent, ObjectiveDef, QuestDef, Reward, WorldDirective } from '../src/game/types';
import { ORIGIN, seeded } from './fixtures';

const loaded: Content | null = await import('../src/game/content').then((m) => m.loadContent()).catch(() => null);
const contentAvailable = loaded !== null;

describe.skipIf(!contentAvailable)('real content', () => {
  if (!loaded) {
    it('needs every src/game/data module', () => {});
    return;
  }
  const c = loaded;
  const placeIds = new Set(PLACES.map((p) => p.id));
  const placeLevel = new Map(PLACES.map((p) => [p.id, p.level]));
  const ids = <T extends { id: string }>(xs: T[]) => new Set(xs.map((x) => x.id));
  const items = ids(c.items);
  const enemies = ids(c.enemies);
  const loot = ids(c.loot);
  const npcs = ids(c.npcs);
  const shops = ids(c.shops);
  const quests = ids(c.quests);
  const inter = ids(c.interactables);
  const haps = ids(c.happenings);

  /** Collects "<where>: <what>" for every broken reference. */
  const problems: string[] = [];
  const need = (ok: boolean, msg: string) => void (ok || problems.push(msg));

  const checkReward = (r: Reward, where: string) => {
    for (const it of r.items ?? []) need(items.has(it.id), `${where}: reward item ${it.id}`);
    if (r.weapon) need(r.weapon in c.weapons, `${where}: reward weapon ${r.weapon}`);
  };
  const checkObjective = (o: ObjectiveDef, where: string) => {
    switch (o.type) {
      case 'kill':
        if (o.typeId) need(enemies.has(o.typeId), `${where}: kill type ${o.typeId}`);
        if (o.archetype) need(c.enemies.some((e) => e.archetype === o.archetype), `${where}: kill archetype ${o.archetype}`);
        if (o.place) need(placeIds.has(o.place), `${where}: kill place ${o.place}`);
        if (o.cityLevel !== undefined) need(o.cityLevel >= 1 && o.cityLevel <= 9, `${where}: kill cityLevel ${o.cityLevel}`);
        break;
      case 'boss': need(enemies.has(o.typeId), `${where}: boss ${o.typeId}`); break;
      case 'talk': need(npcs.has(o.npc), `${where}: talk npc ${o.npc}`); break;
      case 'reach': need(placeIds.has(o.place), `${where}: reach place ${o.place}`); break;
      case 'interact': need(inter.has(o.target), `${where}: interact ${o.target}`); break;
      case 'collect': need(items.has(o.item), `${where}: collect item ${o.item}`); break;
      case 'level': need(o.cityLevel >= 1 && o.cityLevel <= 9, `${where}: level ${o.cityLevel}`); break;
      default: break;
    }
  };
  const checkDirective = (w: WorldDirective, where: string) => {
    for (const s of w.spawn ?? []) {
      need(enemies.has(s.typeId), `${where}: spawn type ${s.typeId}`);
      need(placeIds.has(s.place), `${where}: spawn place ${s.place}`);
    }
    for (const s of w.spawn ?? []) need(s.level === undefined || (s.level >= 1 && s.level <= MAX_LEVEL), `${where}: spawn level ${s.level}`);
    for (const e of w.enable ?? []) need(inter.has(e), `${where}: enable ${e}`);
    if (w.happening) need(haps.has(w.happening), `${where}: happening ${w.happening}`);
  };

  it('has unique ids everywhere', () => {
    for (const [name, xs] of [['items', c.items], ['enemies', c.enemies], ['loot', c.loot], ['npcs', c.npcs], ['shops', c.shops], ['quests', c.quests], ['interactables', c.interactables], ['happenings', c.happenings], ['spawns', c.spawns], ['sets', c.sets], ['places', PLACES]] as const) {
      const seen = new Set<string>();
      for (const x of xs) {
        need(!seen.has(x.id), `${name}: duplicate id ${x.id}`);
        seen.add(x.id);
      }
    }
    expect(problems.splice(0)).toEqual([]);
  });

  it('references only things that exist', () => {
    for (const e of c.enemies) {
      need(loot.has(e.lootTable), `enemy ${e.id}: loot table ${e.lootTable}`);
      need(e.minLevel >= 1 && e.minLevel <= e.maxLevel && e.maxLevel <= MAX_LEVEL, `enemy ${e.id}: band ${e.minLevel}-${e.maxLevel}`);
      if (e.rare) need(e.rare.chance >= 0 && e.rare.chance <= 1, `enemy ${e.id}: rare chance`);
    }
    for (const z of c.spawns) {
      need(z.place === 'streets' || placeIds.has(z.place), `spawn ${z.id}: place ${z.place}`);
      if (z.place !== 'streets') need(placeLevel.get(z.place) === z.level, `spawn ${z.id}: place ${z.place} is not on level ${z.level}`);
      for (const t of z.types) need(enemies.has(t.typeId), `spawn ${z.id}: type ${t.typeId}`);
    }
    for (const i of c.items) if (i.set) need(c.sets.some((s) => s.id === i.set), `item ${i.id}: set ${i.set}`);
    for (const s of c.sets) {
      for (const i of s.items) need(c.items.find((x) => x.id === i)?.kind === 'collectible', `set ${s.id}: collectible ${i}`);
      checkReward(s.reward, `set ${s.id}`);
    }
    for (const t of c.loot) for (const r of t.rolls) need(items.has(r.item), `loot ${t.id}: item ${r.item}`);
    for (const s of c.shops) for (const st of s.stock) need(items.has(st.item), `shop ${s.id}: item ${st.item}`);
    for (const n of c.npcs) {
      need(placeIds.has(n.place), `npc ${n.id}: place ${n.place}`);
      if (n.shop) need(shops.has(n.shop), `npc ${n.id}: shop ${n.shop}`);
      const nodes = new Set(n.dialogue.map((d) => d.id));
      need(n.dialogue.length > 0, `npc ${n.id}: no dialogue`);
      for (const d of n.dialogue) {
        for (const ch of d.choices ?? []) {
          if (ch.next) need(nodes.has(ch.next), `npc ${n.id}: node ${d.id} -> ${ch.next}`);
          const a = ch.action;
          if (a?.type === 'accept') need(quests.has(a.quest), `npc ${n.id}: accept ${a.quest}`);
          if (a?.type === 'shop') need(shops.has(a.shop), `npc ${n.id}: shop ${a.shop}`);
        }
      }
      for (const [q, node] of Object.entries(n.rootByQuest ?? {})) {
        need(quests.has(q), `npc ${n.id}: rootByQuest quest ${q}`);
        need(nodes.has(node), `npc ${n.id}: rootByQuest node ${node}`);
      }
    }
    for (const it of c.interactables) {
      need(placeIds.has(it.place), `interactable ${it.id}: place ${it.place}`);
      for (const l of it.loot ?? []) if (l.itemId) need(items.has(l.itemId), `interactable ${it.id}: loot ${l.itemId}`);
      if (it.collectible) need(items.has(it.collectible), `interactable ${it.id}: collectible ${it.collectible}`);
    }
    for (const h of c.happenings) {
      for (const s of h.spawn ?? []) need(enemies.has(s.typeId), `happening ${h.id}: spawn ${s.typeId}`);
      for (const l of h.levels) need(l >= 1 && l <= 9, `happening ${h.id}: level ${l}`);
      checkReward(h.reward, `happening ${h.id}`);
      if (h.goal) checkObjective(h.goal, `happening ${h.id}`);
    }
    for (const q of c.quests) {
      const where = `quest ${q.id}`;
      if (q.giver) need(npcs.has(q.giver), `${where}: giver ${q.giver}`);
      for (const r of q.requires ?? []) need(quests.has(r), `${where}: requires ${r}`);
      need(q.steps.length > 0, `${where}: no steps`);
      q.steps.forEach((s, i) => {
        need(s.objectives.length > 0, `${where} step ${i}: no objectives`);
        for (const o of s.objectives) checkObjective(o, `${where} step ${i}`);
        if (s.world) checkDirective(s.world, `${where} step ${i}`);
        if (s.onComplete && s.onComplete.speaker !== 'narrator') need(npcs.has(s.onComplete.speaker), `${where} step ${i}: speaker ${s.onComplete.speaker}`);
      });
      checkReward(q.reward, where);
    }
    for (const id of c.mainOrder) need(c.quests.find((q) => q.id === id)?.kind === 'main', `MAIN_QUEST_ORDER: ${id} is not a main quest`);
    for (const q of c.quests) if (q.kind === 'main') need(c.mainOrder.includes(q.id), `main quest ${q.id} missing from MAIN_QUEST_ORDER`);
    for (const m of c.upgradeMaterials) need(items.has(m), `upgrade material ${m}`);
    expect(problems.splice(0)).toEqual([]);
  });

  it('references from dialogue conditions, dungeons and docks exist', () => {
    // dialogue `if`: quest:/available:/done:<quest>, has:<item>, ability:<name>, level>=N, or a flag some choice sets
    const flagsSet = new Set(c.npcs.flatMap((n) => n.dialogue.flatMap((d) => (d.choices ?? []).flatMap((ch) => (ch.action?.type === 'flag' ? [ch.action.flag] : [])))));
    const abilities = ['grapple', 'glide', 'dragonLine'];
    const checkCond = (cond: string, where: string) => {
      const x = cond.replace(/^!/, '');
      if (/^level>=\d+$/.test(x)) return;
      const [k, v] = x.split(':', 2);
      if (v === undefined) return need(flagsSet.has(k), `${where}: condition flag ${k} is never set`);
      if (k === 'quest' || k === 'available' || k === 'done') return need(quests.has(v), `${where}: condition quest ${v}`);
      if (k === 'has') return need(items.has(v), `${where}: condition item ${v}`);
      if (k === 'ability') return need(abilities.includes(v), `${where}: condition ability ${v}`);
      need(false, `${where}: unknown condition ${cond}`);
    };
    for (const n of c.npcs) for (const d of n.dialogue) for (const ch of d.choices ?? []) if (ch.if) checkCond(ch.if, `npc ${n.id}.${d.id}`);
    for (const [d, place] of Object.entries(DUNGEON_ENTRANCE)) need(placeIds.has(place), `dungeon ${d}: entrance ${place}`);
    for (const q of c.quests) for (const s of q.steps) for (const o of s.objectives) {
      if (o.type === 'boss') need(!!c.enemies.find((e) => e.id === o.typeId)?.boss, `quest ${q.id}: ${o.typeId} is not a boss type`);
      if (o.type === 'kill' && o.place && o.cityLevel !== undefined) need(placeLevel.get(o.place) === o.cityLevel, `quest ${q.id}: kill place ${o.place} not on level ${o.cityLevel}`);
    }
    // one Dragon Line dock per level: a place on that level and an interactable of kind 'dock' on it
    for (let l = 1; l <= 9; l++) {
      need(placeLevel.get(`dock_${l}`) === l, `place dock_${l} on level ${l}`);
      need(c.interactables.find((i) => i.id === `dock_${l}`)?.kind === 'dock', `interactable dock_${l}`);
    }
    for (const i of c.interactables) if (i.kind === 'dock') need(!i.locked, `dock ${i.id} is gated by the dragonLine ability, not by locked`);
    expect(problems.splice(0)).toEqual([]);
  });

  it('makes every collected item obtainable', () => {
    const sources = new Set<string>();
    for (const t of c.loot) for (const r of t.rolls) sources.add(r.item);
    for (const s of c.shops) for (const st of s.stock) sources.add(st.item);
    for (const it of c.interactables) {
      for (const l of it.loot ?? []) if (l.itemId) sources.add(l.itemId);
      if (it.collectible) sources.add(it.collectible);
    }
    const rewards = [...c.quests.map((q) => q.reward), ...c.happenings.map((h) => h.reward), ...c.sets.map((s) => s.reward)];
    for (const r of rewards) for (const it of r.items ?? []) sources.add(it.id);
    for (const q of c.quests) for (const s of q.steps) for (const o of s.objectives) {
      if (o.type === 'collect') need(sources.has(o.item), `quest ${q.id}: ${o.item} has no source (loot, shop, chest or reward)`);
    }
    for (const m of c.upgradeMaterials) need(sources.has(m), `upgrade material ${m} has no source`);
    expect(problems.splice(0)).toEqual([]);
  });

  it('plays the main quest start to finish from synthetic events', () => {
    const rpg = new Rpg(c, null, seeded(9), { storage: null });
    const rng = seeded(11);
    const s = rpg.state;
    const byId = new Map(c.quests.map((q) => [q.id, q]));
    const bandOf = (level: number) => c.enemies.filter((e) => !e.elite && !e.boss && e.minLevel <= level && e.maxLevel >= level);
    const pickType = (o: { typeId?: string; archetype?: string }, level: number): EnemyTypeDef => {
      if (o.typeId) return c.enemies.find((e) => e.id === o.typeId)!;
      const all = o.archetype ? c.enemies.filter((e) => e.archetype === o.archetype) : bandOf(level);
      return all.find((e) => !e.elite && !e.boss && e.minLevel <= level && e.maxLevel >= level) ?? all.sort((a, b) => Math.abs(a.minLevel - level) - Math.abs(b.minLevel - level))[0];
    };
    const kill = (type: EnemyTypeDef, level: number, cityLevel: number, place?: string, elite?: boolean) => {
      const spec = rpg.rollEnemy(type.id, Math.max(type.minLevel, Math.min(type.maxLevel, level)), { elite });
      const e: GameEvent = { type: 'enemy_killed', spec, cityLevel, place, pos: ORIGIN, by: 'jian' };
      rpg.dispatch(e);
    };
    /** fights along the way: same-band trash the player cuts through between objectives */
    const INCIDENTAL_PER_STEP = 2;
    const DUNGEON_TRASH = 10;
    let incidental = 0;
    let questKills = 0;
    const stepCity = (q: QuestDef, step: number): number => {
      for (const o of q.steps[step].objectives) {
        const p = o.type === 'reach' ? o.place : o.type === 'kill' ? o.place : o.type === 'talk' ? c.npcs.find((n) => n.id === o.npc)?.place : o.type === 'interact' ? c.interactables.find((x) => x.id === o.target)?.place : undefined;
        if (p && placeLevel.has(p)) return placeLevel.get(p)!;
        if (o.type === 'level') return o.cityLevel;
        if (o.type === 'kill' && o.cityLevel) return o.cityLevel;
      }
      return 5;
    };
    const trace: string[] = [];
    const pacing: [string, number][] = [];

    for (const id of c.mainOrder) {
      const q = byId.get(id)!;
      if (s.quests[id]?.state !== 'active') {
        expect(rpg.acceptQuest(id), `accept ${id} at level ${s.level} (state ${s.quests[id]?.state ?? 'none'})`).toBe(true);
      }
      let guard = 0;
      while (s.quests[id]?.state === 'active') {
        expect(++guard, `${id} stuck`).toBeLessThan(q.steps.length + 2);
        const p = s.quests[id];
        const stepIdx = p.step;
        const step = q.steps[stepIdx];
        const city = stepCity(q, stepIdx);
        rpg.dispatch({ type: 'level_entered', cityLevel: city });
        if (s.quests[id].step !== stepIdx || s.quests[id].state !== 'active') continue;
        const trash = bandOf(Math.max(1, Math.min(18, q.level)));
        for (let k = 0; k < INCIDENTAL_PER_STEP && trash.length; k++, incidental++) kill(trash[Math.floor(rng() * trash.length)], q.level + Math.floor(rng() * 3) - 1, city);
        const spawnElite = new Map((step.world?.spawn ?? []).map((sp) => [sp.typeId, !!sp.elite]));
        step.objectives.forEach((o, i) => {
          if (s.quests[id].step !== stepIdx || s.quests[id].state !== 'active') return;
          const left = Math.max(0, Math.ceil((o.type === 'kill' || o.type === 'collect' || o.type === 'traverse' ? o.count : 1) - (s.quests[id].counts[i] ?? 0)));
          if (left === 0) return;
          switch (o.type) {
            case 'kill': {
              const t = pickType(o, q.level);
              expect(t, `${id}: no enemy for ${o.typeId ?? o.archetype}`).toBeDefined();
              for (let k = 0; k < left; k++, questKills++) kill(t, q.level, o.cityLevel ?? (o.place ? placeLevel.get(o.place)! : city), o.place, spawnElite.get(t.id));
              break;
            }
            case 'boss': kill(c.enemies.find((e) => e.id === o.typeId)!, q.level, city); questKills++; break;
            case 'talk': rpg.dispatch({ type: 'npc_talked', npc: o.npc }); break;
            case 'reach': rpg.dispatch({ type: 'place_entered', place: o.place }); break;
            case 'interact': {
              const r = rpg.interact(o.target);
              expect(r, `${id} step ${stepIdx}: interact ${o.target}`).toEqual({ ok: true });
              break;
            }
            case 'collect': rpg.dispatch({ type: 'item_collected', item: o.item, count: left }); break;
            case 'traverse': rpg.dispatch({ type: 'traversed', kind: o.kind, amount: left }); break;
            case 'dungeon':
              for (let k = 0; k < DUNGEON_TRASH && trash.length; k++, incidental++) kill(trash[Math.floor(rng() * trash.length)], q.level + 1, city);
              rpg.dispatch({ type: 'dungeon_cleared', dungeon: o.dungeon });
              break;
            case 'level': rpg.dispatch({ type: 'level_entered', cityLevel: o.cityLevel }); break;
          }
        });
      }
      expect(s.quests[id].state, `${id} done`).toBe('done');
      trace.push(`${id}(q${q.level})->L${s.level}`);
      // loose pacing guard: never far behind (walls) or far ahead (everything grey) of the story
      if (q.level < MAX_LEVEL) pacing.push([id, s.level - q.level]);
    }
    const offPace = pacing.filter(([, d]) => d < -3 || d > 5);
    expect(offPace, trace.join(' ')).toEqual([]);
    console.log(`main quest sim: level ${s.level}, kills ${s.kills} (quest ${questKills}, incidental ${incidental}), weapons ${ownedWeapons(s).join(',')}\n  ${trace.join(' ')}`);
    expect(s.level).toBeGreaterThanOrEqual(19);
    expect(s.abilities).toEqual({ grapple: true, glide: true, dragonLine: true });
    expect(ownedWeapons(s).length).toBeGreaterThanOrEqual(4);
  });
});
