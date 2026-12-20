// Versioned save / load (docs/SAVES.md). The only place in src/game that touches localStorage, and only
// when it exists.
//
// The file is an envelope: { v, world, savedAt, state }. `v` is the progress schema (STATE_VERSION):
// a save of an older version is dropped (its key removed), never half-loaded; a newer build's save is
// left alone (never read, removed or written over); add a migration here
// before bumping it if old progress should survive. `world` is the stamp of the level the checkpoint
// stands on (src/core/world-stamp.ts), written by the runtime: when it no longer matches the world
// just built, the progress loads but the position is thrown away (src/core/game.ts placeFromSave).

import { MAX_LEVEL, MAX_TIER } from './balance';
import { MAX_CHARMS, newGame, STATE_VERSION } from './state';
import type { Checkpoint, Content, GameState, QuestProgress, WeaponId } from './types';

export const SAVE_KEY = 'nine-dragon-save-v2';
export const SAVE_VERSION = STATE_VERSION;
/**
 * Keys an older build wrote that hold progress or positions. Removed on every boot before anything
 * reads a save, so a pre-fix save (raw checkpoint coordinates, no world stamp) never comes back.
 * 'nds.settings' (sensitivity, audio, graphics) is a pure preference and stays.
 */
export const LEGACY_KEYS = ['nine-dragon-save-v1'] as const;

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

export interface SaveFile {
  v: number;
  /** stamp of the world the checkpoint was checked in; null = unknown (the position is not trusted) */
  world: string | null;
  savedAt: number;
  state: GameState;
}

/** What a save gives back: the progress, and the world stamp its position belongs to. */
export interface Loaded { state: GameState; world: string | null }

export function serialize(state: GameState, world: string | null = null): string {
  const file: SaveFile = { v: SAVE_VERSION, world, savedAt: Date.now(), state: { ...state, version: SAVE_VERSION } };
  return JSON.stringify(file);
}

/** Parses a save string; null for anything unreadable, of another version, or without a progress object. */
export function parseSave(raw: string | null, content?: Content): Loaded | null {
  if (!raw) return null;
  let file: unknown;
  try {
    file = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!file || typeof file !== 'object' || Array.isArray(file)) return null;
  const f = file as Partial<SaveFile>;
  if (typeof f.v !== 'number' || !f.state || typeof f.state !== 'object' || Array.isArray(f.state)) return null;
  const state = migrate(f.v, f.state as Partial<GameState>, content);
  if (!state) return null;
  return { state, world: typeof f.world === 'string' ? f.world : null };
}

export function deserialize(raw: string | null, content?: Content): GameState | null {
  return parseSave(raw, content)?.state ?? null;
}

/**
 * Brings a save of `version` to the current schema, or null to drop it. No migrations exist: the one
 * schema before this (v1, key 'nine-dragon-save-v1') kept raw checkpoint coordinates with no world
 * stamp and is nuked, not migrated. Missing fields take their new-game defaults; every field is checked.
 */
export function migrate(version: number, s: Partial<GameState>, content?: Content): GameState | null {
  if (version !== SAVE_VERSION) return null;
  return sanitize(s, content);
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const num = (v: unknown, d: number, min = -Infinity, max = Infinity) => (isNum(v) ? Math.min(max, Math.max(min, v)) : d);
const int = (v: unknown, d: number, min = -Infinity, max = Infinity) => (isNum(v) ? Math.round(Math.min(max, Math.max(min, v))) : d);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const uniq = <T>(a: T[]) => [...new Set(a)];

/**
 * Every field of a loaded state, checked: finite numbers in range, known enums, and (when the content
 * is given) only quest / item / weapon ids that still exist. What fails a check takes its new-game
 * value or is dropped; nothing malformed reaches the game.
 */
export function sanitize(src: Partial<GameState>, content?: Content): GameState {
  const base = newGame();
  const s = obj(src);
  const items = content ? new Set(content.items.map((i) => i.id)) : null;
  const quests = content ? new Map(content.quests.map((q) => [q.id, q])) : null;
  const knownItem = (id: string) => !items || items.has(id);

  const weapons = { ...base.weapons };
  const sw = obj(s.weapons);
  for (const w of Object.keys(weapons) as WeaponId[]) weapons[w] = int(sw[w], weapons[w], 0, MAX_TIER);
  weapons.jian = Math.max(1, weapons.jian);
  const kind = (w: WeaponId) => content?.weapons[w]?.kind;
  const owned = (v: unknown): v is WeaponId => typeof v === 'string' && v in weapons && weapons[v as WeaponId] > 0;
  const melee = owned(s.melee) && (!content || kind(s.melee) === 'melee') ? s.melee : base.melee;
  const ranged = owned(s.ranged) && (!content || kind(s.ranged) === 'ranged') ? s.ranged : null;

  const inventory: Record<string, number> = {};
  for (const [id, n] of Object.entries(obj(s.inventory))) if (knownItem(id) && isNum(n) && n >= 1) inventory[id] = Math.round(n);

  const qs: Record<string, QuestProgress> = {};
  for (const [id, raw] of Object.entries(obj(s.quests))) {
    const q = obj(raw);
    const def = quests?.get(id);
    if (quests && !def) continue;
    if (q.state !== 'available' && q.state !== 'active' && q.state !== 'done') continue;
    const step = int(q.step, -1, 0);
    if (step < 0 || (def && step >= def.steps.length && q.state !== 'done')) continue;
    const st = def ? Math.min(step, def.steps.length - 1) : step;
    const rc = Array.isArray(q.counts) ? q.counts : [];
    // an active step keeps one counter per objective (a short array would read as NaN progress)
    const counts = def && q.state === 'active' ? def.steps[st].objectives.map((_, i) => num(rc[i], 0, 0)) : rc.map((c) => num(c, 0, 0));
    qs[id] = { step: st, counts, state: q.state };
  }

  const flags: Record<string, boolean | number> = {};
  for (const [k, v] of Object.entries(obj(s.flags))) if (typeof v === 'boolean' || isNum(v)) flags[k] = v;

  const ab = obj(s.abilities);
  const level = int(s.level, base.level, 1, MAX_LEVEL);
  const tracked = typeof s.trackedQuest === 'string' && (!quests || quests.has(s.trackedQuest)) ? s.trackedQuest : null;
  return {
    version: SAVE_VERSION,
    level,
    xp: int(s.xp, 0, 0),
    hp: num(s.hp, base.hp, 1),
    cash: int(s.cash, base.cash, 0),
    weapons,
    melee,
    ranged,
    inventory,
    charms: uniq(strs(s.charms)).filter((id) => knownItem(id) && (inventory[id] ?? 0) > 0).slice(0, MAX_CHARMS),
    quests: qs,
    trackedQuest: tracked,
    flags,
    docks: uniq((Array.isArray(s.docks) ? s.docks : base.docks).filter((d): d is number => Number.isInteger(d) && d >= 1 && d <= 9)).sort((a, b) => a - b),
    collectibles: uniq(strs(s.collectibles)).filter(knownItem),
    bountiesDone: uniq(strs(s.bountiesDone)).filter((id) => !quests || quests.has(id)),
    abilities: { grapple: ab.grapple === true, glide: ab.glide === true, dragonLine: ab.dragonLine === true },
    checkpoint: checkpointOf(s.checkpoint) ?? base.checkpoint,
    playSeconds: num(s.playSeconds, 0, 0),
    kills: int(s.kills, 0, 0),
  };
}

/** A checkpoint with a city level 1..9 and finite coordinates, or null. */
export function checkpointOf(v: unknown): Checkpoint | null {
  const c = obj(v);
  if (!Number.isInteger(c.level) || (c.level as number) < 1 || (c.level as number) > 9) return null;
  if (!isNum(c.x) || !isNum(c.y) || !isNum(c.z)) return null;
  const out: Checkpoint = { level: c.level as number, x: c.x, y: c.y, z: c.z };
  if (typeof c.id === 'string' && /^[a-z0-9_]{1,40}$/.test(c.id)) out.id = c.id;
  return out;
}

/** Removes every legacy key this room wrote (LEGACY_KEYS). Returns the keys that were there. */
export function nukeLegacySaves(storage: SaveStorage | null = defaultStorage()): string[] {
  const gone: string[] = [];
  if (!storage) return gone;
  for (const k of LEGACY_KEYS) {
    try {
      if (storage.getItem(k) !== null) gone.push(k);
      storage.removeItem(k);
    } catch {
      /* storage refused: nothing to remove */
    }
  }
  return gone;
}

/**
 * The save's version when a NEWER build wrote it (an older build of this game, cached on a phone or a
 * shared origin, must never delete or overwrite a newer one), else null.
 */
export function newerSaveVersion(storage: SaveStorage | null = defaultStorage()): number | null {
  try {
    const raw = storage?.getItem(SAVE_KEY);
    if (!raw) return null;
    const v = (JSON.parse(raw) as { v?: unknown } | null)?.v;
    return typeof v === 'number' && Number.isFinite(v) && v > SAVE_VERSION ? v : null;
  } catch {
    return null;
  }
}

/** Writes the save; false when storage is missing or full, or a newer build's save is there (left alone). */
export function saveGame(state: GameState, storage: SaveStorage | null = defaultStorage(), world: string | null = null): boolean {
  if (!storage) return false;
  if (newerSaveVersion(storage) !== null) return false;
  try {
    storage.setItem(SAVE_KEY, serialize(state, world));
    return true;
  } catch {
    return false; // quota
  }
}

/**
 * The save, if there is a good one. Legacy keys are removed first; a save that cannot be read (bad
 * JSON, an OLDER version, no progress) is removed too, so "Continue" never offers a dead save. A NEWER
 * version's save is left alone: not loaded (null), not removed.
 */
export function readSave(storage: SaveStorage | null = defaultStorage(), content?: Content): Loaded | null {
  if (!storage) return null;
  nukeLegacySaves(storage);
  try {
    const raw = storage.getItem(SAVE_KEY);
    // a newer build's save: not ours to read, nor to remove
    if (newerSaveVersion(storage) !== null) return null;
    const got = parseSave(raw, content);
    if (raw !== null && !got) storage.removeItem(SAVE_KEY);
    return got;
  } catch {
    return null;
  }
}

export function loadGame(storage: SaveStorage | null = defaultStorage(), content?: Content): GameState | null {
  return readSave(storage, content)?.state ?? null;
}

export function clearSave(storage: SaveStorage | null = defaultStorage()): void {
  try {
    if (newerSaveVersion(storage) !== null) return; // a newer build's save stays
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
