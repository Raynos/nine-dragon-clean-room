// GameState construction and small mutating helpers. No events here; the Rpg facade announces changes.

import { SPAWN, START_LEVEL } from '../core/constants';
import { MAX_LEVEL, MAX_TIER, playerStats, xpToNext } from './balance';
import type { GameState, WeaponId } from './types';

/** The progress schema. Bump it with any change to GameState's shape, and migrate or drop (src/game/save.ts). */
export const STATE_VERSION = 2;
export const MAX_CHARMS = 3;
export const START_CASH = 50;

export function newGame(): GameState {
  return {
    version: STATE_VERSION,
    level: 1,
    xp: 0,
    hp: playerStats(1).maxHp,
    cash: START_CASH,
    weapons: { jian: 1, guandao: 0, ropedart: 0, crossbow: 0, firework: 0, thunder: 0 },
    melee: 'jian',
    ranged: null,
    inventory: {},
    charms: [],
    quests: {},
    trackedQuest: null,
    flags: {},
    // docks are attuned by use once the dragonLine ability is owned; the home dock comes with the ability
    docks: [],
    collectibles: [],
    bountiesDone: [],
    abilities: { grapple: false, glide: false, dragonLine: false },
    checkpoint: { level: START_LEVEL, x: SPAWN.x, y: SPAWN.y, z: SPAWN.z, id: 'square' },
    playSeconds: 0,
    kills: 0,
  };
}

/** Adds xp, levelling up as many times as it covers. Returns the levels reached (in order). */
export function addXp(s: GameState, amount: number): number[] {
  const reached: number[] = [];
  if (s.level >= MAX_LEVEL) return reached;
  s.xp += Math.max(0, Math.round(amount));
  while (s.level < MAX_LEVEL && s.xp >= xpToNext(s.level)) {
    s.xp -= xpToNext(s.level);
    s.level++;
    reached.push(s.level);
  }
  if (s.level >= MAX_LEVEL) s.xp = 0;
  return reached;
}

/** Adds (or with a negative amount, removes) cash; never below 0. Returns the applied delta. */
export function addCash(s: GameState, amount: number): number {
  const before = s.cash;
  s.cash = Math.max(0, s.cash + Math.round(amount));
  return s.cash - before;
}

export function itemCount(s: GameState, id: string): number {
  return s.inventory[id] ?? 0;
}

/** Returns the new total. */
export function addItem(s: GameState, id: string, count = 1): number {
  const n = itemCount(s, id) + count;
  if (n <= 0) delete s.inventory[id];
  else s.inventory[id] = n;
  return Math.max(0, n);
}

/** Removes up to `count`; returns false (and removes nothing) when there are not enough. */
export function removeItem(s: GameState, id: string, count = 1): boolean {
  if (itemCount(s, id) < count) return false;
  addItem(s, id, -count);
  return true;
}

/** Gives a weapon at `tier` unless it is already owned at that tier or higher. Returns the tier held. */
export function giveWeapon(s: GameState, w: WeaponId, tier = 1): number {
  s.weapons[w] = Math.min(MAX_TIER, Math.max(s.weapons[w], tier));
  return s.weapons[w];
}

export function ownedWeapons(s: GameState): WeaponId[] {
  return (Object.keys(s.weapons) as WeaponId[]).filter((w) => s.weapons[w] > 0);
}

/** Equips or removes a charm. Fails when equipping a 4th or an unowned one. */
export function setCharm(s: GameState, id: string, on: boolean): boolean {
  const has = s.charms.includes(id);
  if (!on) {
    if (has) s.charms = s.charms.filter((c) => c !== id);
    return has;
  }
  if (has) return true;
  if (s.charms.length >= MAX_CHARMS || itemCount(s, id) <= 0) return false;
  s.charms.push(id);
  return true;
}

export function setFlag(s: GameState, flag: string, value: boolean | number = true): void {
  s.flags[flag] = value;
}

export function flag(s: GameState, f: string): boolean | number | undefined {
  return s.flags[f];
}

/** Returns true when newly unlocked. */
export function unlockDock(s: GameState, level: number): boolean {
  if (s.docks.includes(level)) return false;
  s.docks.push(level);
  s.docks.sort((a, b) => a - b);
  return true;
}

/** Returns true when newly found. */
export function addCollectible(s: GameState, id: string): boolean {
  if (s.collectibles.includes(id)) return false;
  s.collectibles.push(id);
  return true;
}
