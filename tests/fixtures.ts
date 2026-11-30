// Small inline content for engine tests; independent of src/game/data (except weapons, which the engine owns).

import { WEAPONS } from '../src/game/data/weapons';
import { Rpg } from '../src/game/rpg';
import type { SaveStorage } from '../src/game/save';
import type { Content, EnemySpec, GameEvent, GameState, ItemDef } from '../src/game/types';

const item = (id: string, kind: ItemDef['kind'], value: number, extra: Partial<ItemDef> = {}): ItemDef => ({ id, name: id, kind, desc: id, value, rarity: 0, ...extra });

export function fixtureContent(): Content {
  return {
    weapons: WEAPONS,
    enemies: [
      { id: 'rat', archetype: 'thug', name: 'Rat Gang Thug', zh: '鼠', minLevel: 1, maxLevel: 3, hpMul: 1, dmgMul: 1, poise: 0.1, xpMul: 1, lootTable: 'rat', rare: { name: 'King Rat', zh: '鼠王', hpMul: 2, dmgMul: 1.3, tint: '#ff3355', chance: 0.05 } },
      { id: 'sweeper', archetype: 'sweeper', name: 'Sweeper', zh: '掃', minLevel: 2, maxLevel: 3, hpMul: 0.8, dmgMul: 1, poise: 0.3, xpMul: 1, lootTable: 'rat' },
      { id: 'brute', archetype: 'triad_brute', name: 'Red Pole', zh: '紅棍', minLevel: 5, maxLevel: 6, hpMul: 4, dmgMul: 1.4, poise: 0.5, xpMul: 4, lootTable: 'rat', elite: true },
      { id: 'general', archetype: 'boss_general', name: 'Drowned General', zh: '將', minLevel: 15, maxLevel: 15, hpMul: 25, dmgMul: 1.6, poise: 1, xpMul: 15, lootTable: 'rat', boss: true },
    ],
    spawns: [
      { id: 'rats', level: 5, place: 'rat_alley', radius: 10, types: [{ typeId: 'rat', weight: 1 }], count: 5, respawnSec: 30 },
      { id: 'sweeps', level: 5, place: 'sweeper_yard', radius: 10, types: [{ typeId: 'sweeper', weight: 1 }], count: 5, respawnSec: 30 },
    ],
    items: [
      item('tonic', 'consumable', 10, { heal: 0.5 }),
      item('balm', 'consumable', 20, { buff: { stat: 'damage', mul: 1.5, sec: 10 } }),
      item('ledger', 'quest', 0),
      item('scrap', 'material', 3),
      item('part1', 'weapon_part', 10), item('part2', 'weapon_part', 20, { rarity: 1 }),
      item('part3', 'weapon_part', 30, { rarity: 2 }), item('part4', 'weapon_part', 40, { rarity: 3 }),
      item('coin1', 'collectible', 0, { set: 'coins' }), item('coin2', 'collectible', 0, { set: 'coins' }),
      item('c_dmg', 'charm', 100, { charm: { stat: 'damage', value: 0.1 } }),
      item('c_hp', 'charm', 100, { charm: { stat: 'hp', value: 0.2 } }),
      item('c_def', 'charm', 100, { charm: { stat: 'defense', value: 0.2 } }),
      item('c_crit', 'charm', 100, { charm: { stat: 'crit', value: 0.1 } }),
    ],
    sets: [{ id: 'coins', name: 'Lucky Coins', zh: '錢', items: ['coin1', 'coin2'], reward: { cash: 100 } }],
    loot: [{ id: 'rat', cash: [2, 6], rolls: [{ item: 'scrap', chance: 0.5 }] }],
    quests: [
      {
        id: 'm1', kind: 'main', name: 'First Steps', level: 1, summary: 'Start.',
        steps: [
          { title: 'Meet Granny', objectives: [{ type: 'talk', npc: 'granny', text: 'Talk to Granny' }] },
          {
            title: 'Rats', objectives: [{ type: 'kill', typeId: 'rat', cityLevel: 5, count: 3, text: 'Kill rats' }],
            world: { spawn: [{ typeId: 'rat', place: 'rat_alley', count: 3 }], banner: 'The rats come' },
            onComplete: { speaker: 'granny', lines: ['Well done.'] },
          },
        ],
        reward: { xp: 100, cash: 20, weapon: 'crossbow' },
      },
      {
        id: 'm2', kind: 'main', name: 'The Seal', level: 2, giver: 'granny', summary: 'Open the seal.',
        steps: [
          { title: 'Go', objectives: [{ type: 'reach', place: 'shrine', text: 'Reach the shrine' }] },
          { title: 'Seal', objectives: [{ type: 'interact', target: 'seal', text: 'Break the seal' }], world: { enable: ['seal'] } },
        ],
        reward: { ability: 'grapple' },
      },
      {
        id: 'm3', kind: 'main', name: 'Deep', level: 3, summary: 'All the rest.',
        steps: [
          { title: 'Ledgers', objectives: [{ type: 'collect', item: 'ledger', count: 2, text: 'Find ledgers' }, { type: 'traverse', kind: 'glide', count: 100, text: 'Glide 100 m' }] },
          { title: 'Fort', objectives: [{ type: 'dungeon', dungeon: 'fort', text: 'Clear the fort' }, { type: 'boss', typeId: 'general', text: 'Kill the general' }] },
          { title: 'Down', objectives: [{ type: 'level', cityLevel: 1, text: 'Go to the sump' }] },
        ],
        reward: { items: [{ id: 'tonic', count: 2 }] },
      },
      {
        id: 's1', kind: 'side', name: 'Late', level: 4, giver: 'granny', minLevel: 4, summary: 'Side.',
        steps: [{ title: 'Sweep', objectives: [{ type: 'kill', archetype: 'sweeper', place: 'sweeper_yard', count: 2, text: 'Sweep' }] }],
        reward: { cash: 10 },
      },
      {
        id: 'b1', kind: 'bounty', name: 'Sweeper Bounty', level: 2, summary: 'Bounty.', repeatable: true,
        steps: [{ title: 'Hunt', objectives: [{ type: 'kill', typeId: 'sweeper', count: 1, text: 'Kill a sweeper' }] }],
        reward: { cash: 30 },
      },
    ],
    mainOrder: ['m1', 'm2', 'm3'],
    npcs: [
      {
        id: 'granny', name: 'Granny Mei', zh: '梅婆', place: 'teahouse', look: 'granny',
        dialogue: [
          { id: 'root', lines: ['Tea?'], choices: [{ text: 'Shop', action: { type: 'shop', shop: 'tea' } }, { text: 'Secret', if: 'knows', next: 'secret' }] },
          { id: 'm2', lines: ['The seal...'], choices: [{ text: 'I will go', action: { type: 'accept', quest: 'm2' } }] },
          { id: 'secret', lines: ['Shh.'] },
        ],
        rootByQuest: { m2: 'm2' },
      },
    ],
    shops: [{ id: 'tea', name: 'Tea', stock: [{ item: 'tonic', price: 10 }, { item: 'c_dmg', price: 100, minLevel: 5 }] }],
    interactables: [
      { id: 'seal', kind: 'seal', place: 'shrine', prompt: 'Break', locked: true },
      { id: 'chest', kind: 'chest', place: 'square', prompt: 'Open', loot: [{ cash: 50, count: 1 }, { itemId: 'tonic', count: 1 }] },
      { id: 'coinspot', kind: 'scroll', place: 'square', prompt: 'Take', collectible: 'coin1' },
      { id: 'dock4', kind: 'dock', place: 'dock_4', prompt: 'Dock' },
    ],
    happenings: [{ id: 'blackout', name: 'Blackout', zh: '停電', levels: [5], desc: '', durationSec: 60, effect: 'blackout', reward: { cash: 40 } }],
    places: [{ id: 'square', level: 5 }, { id: 'shrine', level: 5 }, { id: 'dock_4', level: 4 }, { id: 'rat_alley', level: 5 }, { id: 'sweeper_yard', level: 5 }, { id: 'teahouse', level: 5 }],
    upgradeMaterials: ['part1', 'part2', 'part3', 'part4'],
  };
}

/** Deterministic rng (mulberry32). */
export function seeded(seed = 1): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function memoryStorage(): SaveStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v), removeItem: (k) => void data.delete(k) };
}

export function makeRpg(saved?: GameState | null, content = fixtureContent()): Rpg {
  return new Rpg(content, saved, seeded(7), { storage: memoryStorage() });
}

export const ORIGIN = { x: 0, y: 0, z: 0 };

export function killEvent(spec: EnemySpec, cityLevel: number, place?: string): GameEvent {
  return { type: 'enemy_killed', spec, cityLevel, place, pos: ORIGIN, by: 'jian' };
}
