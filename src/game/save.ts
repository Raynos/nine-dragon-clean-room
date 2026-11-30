// Versioned save / load. The only place in src/game that touches localStorage, and only when it exists.

import { newGame, STATE_VERSION } from './state';
import type { GameState } from './types';

export const SAVE_KEY = 'nine-dragon-save-v1';

/** The subset of Storage we use, so tests can pass a Map-backed fake. */
export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function defaultStorage(): SaveStorage | null {
  try {
    const ls = (globalThis as { localStorage?: SaveStorage }).localStorage;
    return ls ?? null;
  } catch {
    return null; // Safari private mode / sandboxed iframes can throw on access
  }
}

interface SaveFile {
  version: number;
  savedAt: number;
  state: GameState;
}

export function serialize(state: GameState): string {
  const file: SaveFile = { version: STATE_VERSION, savedAt: Date.now(), state };
  return JSON.stringify(file);
}

/** Parses a save string; returns null for anything unreadable. */
export function deserialize(raw: string | null): GameState | null {
  if (!raw) return null;
  let file: unknown;
  try {
    file = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!file || typeof file !== 'object') return null;
  const f = file as Partial<SaveFile>;
  if (typeof f.version !== 'number' || !f.state || typeof f.state !== 'object') return null;
  return migrate(f.version, f.state as Partial<GameState>);
}

/**
 * Brings an old save up to the current version. Fields missing from the save take their
 * new-game defaults, so adding a field never breaks old saves.
 */
export function migrate(version: number, s: Partial<GameState>): GameState | null {
  if (version > STATE_VERSION) return null;
  // version 1 is the first; future: if (version < 2) { ...transform... }
  const base = newGame();
  return {
    ...base,
    ...s,
    weapons: { ...base.weapons, ...(s.weapons ?? {}) },
    abilities: { ...base.abilities, ...(s.abilities ?? {}) },
    checkpoint: { ...base.checkpoint, ...(s.checkpoint ?? {}) },
    inventory: { ...(s.inventory ?? {}) },
    quests: { ...(s.quests ?? {}) },
    flags: { ...(s.flags ?? {}) },
    charms: [...(s.charms ?? [])],
    docks: [...(s.docks ?? base.docks)],
    collectibles: [...(s.collectibles ?? [])],
    bountiesDone: [...(s.bountiesDone ?? [])],
    version: STATE_VERSION,
  };
}

export function saveGame(state: GameState, storage: SaveStorage | null = defaultStorage()): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SAVE_KEY, serialize(state));
    return true;
  } catch {
    return false; // quota
  }
}

export function loadGame(storage: SaveStorage | null = defaultStorage()): GameState | null {
  if (!storage) return null;
  try {
    return deserialize(storage.getItem(SAVE_KEY));
  } catch {
    return null;
  }
}

export function clearSave(storage: SaveStorage | null = defaultStorage()): void {
  try {
    storage?.removeItem(SAVE_KEY);
  } catch {
    /* nothing to clear */
  }
}

/**
 * Autosave throttle: `request()` marks the game dirty, `tick(dt)` saves when dirty and at least
 * `minInterval` seconds passed since the last save; `urgent` requests save on the next tick.
 */
export class AutoSaver {
  private since = Infinity;
  private dirty = false;
  private urgent = false;
  constructor(private readonly save: () => void, private readonly minInterval = 20) {}

  request(urgent = false): void {
    this.dirty = true;
    if (urgent) this.urgent = true;
  }

  /** Returns true when it saved. */
  tick(dt: number): boolean {
    this.since += dt;
    if (!this.dirty || (!this.urgent && this.since < this.minInterval)) return false;
    this.flush();
    return true;
  }

  flush(): void {
    this.save();
    this.dirty = false;
    this.urgent = false;
    this.since = 0;
  }
}
