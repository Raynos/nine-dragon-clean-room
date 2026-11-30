// Referential integrity of the authored content in src/game/data.
import { describe, expect, it } from 'vitest';
import { ENEMY_TYPES } from '../src/game/data/enemies';
import { HAPPENINGS } from '../src/game/data/happenings';
import { INTERACTABLES } from '../src/game/data/interactables';
import { COLLECTIBLE_SETS, ITEMS } from '../src/game/data/items';
import { LOOT_TABLES } from '../src/game/data/loot';
import { NPCS } from '../src/game/data/npcs';
import { PLACE_BY_ID } from '../src/game/data/places';
import { MAIN_QUEST_ORDER, QUESTS } from '../src/game/data/quests';
import { SHOPS } from '../src/game/data/shops';
import { SPAWN_ZONES } from '../src/game/data/spawns';
import type { ObjectiveDef, Reward, WorldDirective } from '../src/game/types';

const WEAPON_IDS = ['jian', 'guandao', 'ropedart', 'crossbow', 'firework', 'thunder'];
const ids = <T extends { id: string }>(xs: T[]) => new Set(xs.map((x) => x.id));
const dupes = (xs: { id: string }[]) => xs.map((x) => x.id).filter((id, i, a) => a.indexOf(id) !== i);

const enemyIds = ids(ENEMY_TYPES);
const itemIds = ids(ITEMS);
const lootIds = ids(LOOT_TABLES);
const npcIds = ids(NPCS);
const shopIds = ids(SHOPS);
const interactIds = ids(INTERACTABLES);
const questIds = ids(QUESTS);
const happeningIds = ids(HAPPENINGS);
const placeOk = (p: string) => p in PLACE_BY_ID;

function checkObjective(o: ObjectiveDef, where: string): string[] {
  const errs: string[] = [];
  const bad = (what: string) => errs.push(`${where}: ${what}`);
  switch (o.type) {
    case 'kill':
      if (o.typeId && !enemyIds.has(o.typeId)) bad(`unknown enemy ${o.typeId}`);
      if (o.place && !placeOk(o.place)) bad(`unknown place ${o.place}`);
      if (o.cityLevel !== undefined && (o.cityLevel < 1 || o.cityLevel > 9)) bad(`bad cityLevel ${o.cityLevel}`);
      if (o.place && o.cityLevel !== undefined && PLACE_BY_ID[o.place].level !== o.cityLevel) bad('place/cityLevel mismatch');
      if (o.count < 1) bad('count < 1');
      break;
    case 'talk': if (!npcIds.has(o.npc)) bad(`unknown npc ${o.npc}`); break;
    case 'reach': if (!placeOk(o.place)) bad(`unknown place ${o.place}`); break;
    case 'interact': if (!interactIds.has(o.target)) bad(`unknown interactable ${o.target}`); break;
    case 'collect': if (!itemIds.has(o.item)) bad(`unknown item ${o.item}`); break;
    case 'boss': {
      const e = ENEMY_TYPES.find((t) => t.id === o.typeId);
      if (!e) bad(`unknown boss ${o.typeId}`);
      else if (!e.boss) bad(`${o.typeId} is not a boss`);
      break;
    }
    case 'level': if (o.cityLevel < 1 || o.cityLevel > 9) bad(`bad cityLevel ${o.cityLevel}`); break;
    default: break;
  }
  if (!o.text) bad('objective without text');
  return errs;
}

function checkReward(r: Reward, where: string): string[] {
  const errs: string[] = [];
  for (const it of r.items ?? []) if (!itemIds.has(it.id)) errs.push(`${where}: reward item ${it.id}`);
  if (r.weapon && !WEAPON_IDS.includes(r.weapon)) errs.push(`${where}: reward weapon ${r.weapon}`);
  return errs;
}

function checkDirective(w: WorldDirective, where: string): string[] {
  const errs: string[] = [];
  for (const s of w.spawn ?? []) {
    if (!enemyIds.has(s.typeId)) errs.push(`${where}: spawn enemy ${s.typeId}`);
    if (!placeOk(s.place)) errs.push(`${where}: spawn place ${s.place}`);
  }
  for (const e of w.enable ?? []) if (!interactIds.has(e)) errs.push(`${where}: enable ${e}`);
  if (w.happening && !happeningIds.has(w.happening)) errs.push(`${where}: happening ${w.happening}`);
  return errs;
}

const speakerOk = (s: string) => s === 'narrator' || npcIds.has(s);

describe('content data', () => {
  it('has unique ids in every table', () => {
    for (const t of [ENEMY_TYPES, ITEMS, LOOT_TABLES, NPCS, SHOPS, INTERACTABLES, QUESTS, HAPPENINGS, SPAWN_ZONES, COLLECTIBLE_SETS]) {
      expect(dupes(t)).toEqual([]);
    }
  });

  it('enemies reference loot tables and have sane stats', () => {
    for (const e of ENEMY_TYPES) {
      expect(lootIds.has(e.lootTable), `${e.id} loot ${e.lootTable}`).toBe(true);
      expect(e.minLevel).toBeLessThanOrEqual(e.maxLevel);
      if (!e.boss) {
        expect(e.rare, `${e.id} rare`).toBeDefined();
        expect(e.rare!.chance).toBeGreaterThanOrEqual(0.04);
        expect(e.rare!.chance).toBeLessThanOrEqual(0.08);
        expect(e.rare!.tint).toMatch(/^#[0-9a-f]{6}$/i);
      }
    }
    for (const id of ['drowned_general', 'madam_xu', 'abbot_of_wires', 'dragon_of_nine_coils']) {
      expect(ENEMY_TYPES.find((e) => e.id === id)?.boss, id).toBe(true);
    }
  });

  it('loot tables, shops and chests reference real items', () => {
    for (const t of LOOT_TABLES) for (const r of t.rolls) expect(itemIds.has(r.item), `${t.id}: ${r.item}`).toBe(true);
    for (const s of SHOPS) for (const st of s.stock) expect(itemIds.has(st.item), `${s.id}: ${st.item}`).toBe(true);
    for (const i of INTERACTABLES) for (const l of i.loot ?? []) if (l.itemId) expect(itemIds.has(l.itemId), `${i.id}: ${l.itemId}`).toBe(true);
  });

  it('has the four upgrade materials', () => {
    for (const id of ['mat_scrap', 'mat_neon_tube', 'mat_jade_chip', 'mat_dragon_scale']) expect(itemIds.has(id), id).toBe(true);
  });

  it('spawn zones use real places and enemy types, and cover every level', () => {
    for (const z of SPAWN_ZONES) {
      if (z.place !== 'streets') {
        expect(placeOk(z.place), `${z.id}: ${z.place}`).toBe(true);
        expect(PLACE_BY_ID[z.place].level, `${z.id} level`).toBe(z.level);
      }
      for (const t of z.types) expect(enemyIds.has(t.typeId), `${z.id}: ${t.typeId}`).toBe(true);
    }
    for (let l = 1; l <= 9; l++) {
      expect(SPAWN_ZONES.some((z) => z.level === l && z.place === 'streets'), `streets L${l}`).toBe(true);
    }
  });

  it('keeps Taiping Ward peaceful around the square', () => {
    const l5 = SPAWN_ZONES.filter((z) => z.level === 5);
    for (const z of l5) expect(['rat_alley', 'sweeper_yard', 'streets']).toContain(z.place);
    for (const z of l5) for (const t of z.types) expect(ENEMY_TYPES.find((e) => e.id === t.typeId)!.maxLevel).toBeLessThanOrEqual(3);
  });

  it('npcs stand at real places, with valid dialogue', () => {
    for (const n of NPCS) {
      expect(placeOk(n.place), `${n.id}: ${n.place}`).toBe(true);
      // near their place: within 16 m, or inside the place's own radius for big ones (the square)
      expect(Math.hypot(n.dx ?? 0, n.dz ?? 0), `${n.id} offset`).toBeLessThanOrEqual(Math.max(16, PLACE_BY_ID[n.place].r + 2));
      expect(n.dialogue.length).toBeGreaterThan(0);
      if (n.shop) expect(shopIds.has(n.shop), `${n.id} shop`).toBe(true);
      const nodes = new Set(n.dialogue.map((d) => d.id));
      expect(nodes.size, `${n.id} node ids unique`).toBe(n.dialogue.length);
      expect(n.dialogue[0].lines.length, `${n.id} root lines`).toBeGreaterThanOrEqual(1);
      for (const d of n.dialogue) {
        for (const c of d.choices ?? []) {
          if (c.next) expect(nodes.has(c.next), `${n.id}.${d.id} -> ${c.next}`).toBe(true);
          if (c.action?.type === 'accept') expect(questIds.has(c.action.quest), `${n.id} accept ${c.action.quest}`).toBe(true);
          if (c.action?.type === 'shop') expect(shopIds.has(c.action.shop), `${n.id} shop ${c.action.shop}`).toBe(true);
        }
      }
      for (const [q, node] of Object.entries(n.rootByQuest ?? {})) {
        expect(questIds.has(q), `${n.id} rootByQuest ${q}`).toBe(true);
        expect(nodes.has(node), `${n.id} rootByQuest node ${node}`).toBe(true);
      }
    }
  });

  it('quests reference real things', () => {
    const errs: string[] = [];
    for (const q of QUESTS) {
      if (q.giver && !npcIds.has(q.giver)) errs.push(`${q.id}: giver ${q.giver}`);
      for (const r of q.requires ?? []) if (!questIds.has(r)) errs.push(`${q.id}: requires ${r}`);
      errs.push(...checkReward(q.reward, q.id));
      q.steps.forEach((s, i) => {
        const where = `${q.id}#${i}`;
        if (s.objectives.length < 1 || s.objectives.length > 3) errs.push(`${where}: ${s.objectives.length} objectives`);
        for (const o of s.objectives) errs.push(...checkObjective(o, where));
        if (s.world) errs.push(...checkDirective(s.world, where));
        if (s.onComplete && !speakerOk(s.onComplete.speaker)) errs.push(`${where}: speaker ${s.onComplete.speaker}`);
      });
    }
    expect(errs).toEqual([]);
  });

  it('side quest givers offer their quest in dialogue', () => {
    for (const q of QUESTS.filter((x) => x.kind === 'side')) {
      expect(q.giver, q.id).toBeDefined();
      const npc = NPCS.find((n) => n.id === q.giver)!;
      const offers = npc.dialogue.some((d) => d.choices?.some((c) => c.action?.type === 'accept' && c.action.quest === q.id));
      expect(offers, `${q.giver} offers ${q.id}`).toBe(true);
      expect(npc.rootByQuest?.[q.id], `${q.giver} rootByQuest ${q.id}`).toBeDefined();
    }
  });

  it('main quest order covers every main quest, with requires pointing backwards', () => {
    const main = QUESTS.filter((q) => q.kind === 'main');
    expect(main.length).toBeGreaterThanOrEqual(16);
    expect(main.length).toBeLessThanOrEqual(22);
    expect([...MAIN_QUEST_ORDER].sort()).toEqual(main.map((q) => q.id).sort());
    MAIN_QUEST_ORDER.forEach((id, i) => {
      const q = main.find((m) => m.id === id)!;
      expect(q.steps.length, `${id} steps`).toBeGreaterThanOrEqual(2);
      expect(q.steps.length, `${id} steps`).toBeLessThanOrEqual(5);
      for (const r of q.requires ?? []) expect(MAIN_QUEST_ORDER.indexOf(r), `${id} requires ${r}`).toBeLessThan(i);
      if (i > 0) expect(q.requires, `${id} requires`).toContain(MAIN_QUEST_ORDER[i - 1]);
    });
    const last = main.find((q) => q.id === MAIN_QUEST_ORDER[MAIN_QUEST_ORDER.length - 1])!;
    const lastStep = last.steps[last.steps.length - 1];
    expect(lastStep.objectives[lastStep.objectives.length - 1]).toMatchObject({ type: 'boss', typeId: 'dragon_of_nine_coils' });
  });

  it('main quest visits all nine levels, three dungeons, and hands out every gift', () => {
    const main = MAIN_QUEST_ORDER.map((id) => QUESTS.find((q) => q.id === id)!);
    const objs = main.flatMap((q) => q.steps.flatMap((s) => s.objectives));
    const dungeons = new Set(objs.flatMap((o) => (o.type === 'dungeon' ? [o.dungeon] : [])));
    expect([...dungeons].sort()).toEqual(['fort', 'pagoda', 'restaurant']);
    const seals = new Set(objs.flatMap((o) => (o.type === 'interact' && o.target.startsWith('seal_') ? [o.target] : [])));
    expect(seals.size).toBe(9);
    const weapons = main.flatMap((q) => (q.reward.weapon ? [q.reward.weapon] : []));
    expect(weapons.sort()).toEqual(['crossbow', 'firework', 'guandao', 'ropedart', 'thunder']);
    const abilities = main.flatMap((q) => (q.reward.ability ? [q.reward.ability] : []));
    expect(abilities.sort()).toEqual(['dragonLine', 'glide', 'grapple']);
    const kinds = objs.flatMap((o) => (o.type === 'traverse' ? [o.kind] : []));
    expect(kinds.indexOf('freefall')).toBeGreaterThanOrEqual(0);
    expect(kinds.indexOf('glide')).toBeGreaterThan(kinds.indexOf('freefall'));
  });

  it('every city level has >= 3 npcs and >= 2 side quests', () => {
    const levelOfNpc = (id: string) => PLACE_BY_ID[NPCS.find((n) => n.id === id)!.place].level;
    for (let l = 1; l <= 9; l++) {
      expect(NPCS.filter((n) => PLACE_BY_ID[n.place].level === l).length, `npcs L${l}`).toBeGreaterThanOrEqual(3);
      expect(QUESTS.filter((q) => q.kind === 'side' && levelOfNpc(q.giver!) === l).length, `side L${l}`).toBeGreaterThanOrEqual(2);
    }
  });

  it('collectible sets have 5 items, each with exactly one interactable', () => {
    expect(COLLECTIBLE_SETS.length).toBe(9);
    for (const s of COLLECTIBLE_SETS) {
      expect(s.items.length, s.id).toBe(5);
      errsEmpty(checkReward(s.reward, s.id));
      for (const it of s.items) {
        const item = ITEMS.find((i) => i.id === it);
        expect(item?.set, `${it} set`).toBe(s.id);
        expect(INTERACTABLES.filter((i) => i.collectible === it).length, `${it} interactables`).toBe(1);
      }
    }
    for (const i of ITEMS.filter((x) => x.kind === 'collectible')) {
      expect(COLLECTIBLE_SETS.some((s) => s.items.includes(i.id)), `${i.id} in a set`).toBe(true);
    }
    // each set lives on one level
    for (const s of COLLECTIBLE_SETS) {
      const levels = new Set(s.items.map((it) => PLACE_BY_ID[INTERACTABLES.find((i) => i.collectible === it)!.place].level));
      expect(levels.size, `${s.id} levels`).toBe(1);
    }
  });

  it('interactables sit at real places; seals, doors, docks and board are where they belong', () => {
    for (const i of INTERACTABLES) {
      expect(placeOk(i.place), `${i.id}: ${i.place}`).toBe(true);
      if (i.collectible) expect(itemIds.has(i.collectible), `${i.id}: ${i.collectible}`).toBe(true);
      if (i.kind === 'dock') expect(i.place, i.id).toBe(i.id);
    }
    const at = (id: string) => INTERACTABLES.find((i) => i.id === id);
    for (let l = 1; l <= 9; l++) {
      const s = at(`seal_${l}`);
      expect(s?.kind, `seal_${l}`).toBe('seal');
      expect(s?.locked, `seal_${l} locked`).toBe(true);
      expect(PLACE_BY_ID[s!.place].level, `seal_${l} level`).toBe(l);
    }
    expect(at('seal_5')?.place).toBe('heart_pavilion');
    expect(at('bounty_board')).toMatchObject({ kind: 'board', place: 'bounty_wall' });
    expect(at('door_fort')).toMatchObject({ kind: 'door', place: 'fort_breach' });
    expect(at('door_restaurant')).toMatchObject({ kind: 'door', place: 'gangway' });
    expect(at('door_pagoda')).toMatchObject({ kind: 'door', place: 'pagoda_roof' });
  });

  it('every locked interactable is unlocked by some quest step', () => {
    const enabled = new Set(QUESTS.flatMap((q) => q.steps.flatMap((s) => s.world?.enable ?? [])));
    for (const i of INTERACTABLES.filter((x) => x.locked)) expect(enabled.has(i.id), `${i.id} never enabled`).toBe(true);
  });

  it('every collect objective has a source (loot, chest or reward)', () => {
    const sources = new Set<string>([
      ...LOOT_TABLES.flatMap((t) => t.rolls.map((r) => r.item)),
      ...INTERACTABLES.flatMap((i) => (i.loot ?? []).flatMap((l) => (l.itemId ? [l.itemId] : []))),
      ...SHOPS.flatMap((s) => s.stock.map((x) => x.item)),
    ]);
    for (const q of QUESTS) for (const s of q.steps) for (const o of s.objectives) {
      if (o.type === 'collect') expect(sources.has(o.item), `${q.id}: ${o.item}`).toBe(true);
    }
  });

  it('bounties span the bands and include level-20 endgame', () => {
    const b = QUESTS.filter((q) => q.kind === 'bounty');
    expect(b.length).toBeGreaterThanOrEqual(12);
    expect(b.every((q) => !q.giver)).toBe(true);
    expect(b.filter((q) => q.level === 20).length).toBeGreaterThanOrEqual(3);
    for (const [lo, hi] of [[1, 3], [4, 6], [7, 9], [10, 12], [13, 15], [16, 18]]) {
      expect(b.some((q) => q.level >= lo && q.level <= hi), `bounty ${lo}-${hi}`).toBe(true);
    }
  });

  it('happenings reference real enemies and valid levels', () => {
    for (const h of HAPPENINGS) {
      for (const s of h.spawn ?? []) expect(enemyIds.has(s.typeId), `${h.id}: ${s.typeId}`).toBe(true);
      for (const l of h.levels) expect(l >= 1 && l <= 9).toBe(true);
      errsEmpty(checkReward(h.reward, h.id));
      if (h.goal) errsEmpty(checkObjective(h.goal, h.id));
    }
  });
});

function errsEmpty(errs: string[]) {
  expect(errs).toEqual([]);
}
