// The save envelope, the legacy nuke and the field checks (docs/SAVES.md). No Rapier here: the world
// side (stamps, open ground, unstuck) is in world-safety.test.ts.
import { describe, expect, it } from 'vitest';
import { createRpg, loadContent } from '../src/game/content';
import { Rpg, type WorldGuard } from '../src/game/rpg';
import {
  LEGACY_KEYS, SAVE_KEY, SAVE_VERSION, loadGame, nukeLegacySaves, parseSave, readSave, sanitize, saveGame, serialize,
} from '../src/game/save';
import { newGame } from '../src/game/state';
import type { Checkpoint } from '../src/game/types';
import { memoryStorage, seeded } from './fixtures';

const content = loadContent();
/** what build 928a0e7 (every shipped pin) wrote: raw checkpoint coordinates, no world stamp */
const V1_SAVE = JSON.stringify({ version: 1, savedAt: 1764500000000, state: { ...newGame(), version: 1, level: 6, cash: 420, checkpoint: { level: 4, x: 12.3, y: 120.1, z: -55 } } });

describe('save envelope', () => {
  it('round-trips progress with its world stamp under the new key', () => {
    const st = memoryStorage();
    const s = newGame();
    s.cash = 777;
    expect(saveGame(s, st, 'abc123')).toBe(true);
    expect(SAVE_KEY).toBe('nine-dragon-save-v2');
    const file = JSON.parse(st.data.get(SAVE_KEY)!);
    expect(file).toMatchObject({ v: SAVE_VERSION, world: 'abc123' });
    expect(typeof file.savedAt).toBe('number');
    const got = readSave(st, content);
    expect(got?.world).toBe('abc123');
    expect(got?.state.cash).toBe(777);
  });

  it('drops a pre-fix save (old key, no stamp) and removes its key; settings stay', () => {
    const st = memoryStorage();
    st.setItem('nine-dragon-save-v1', V1_SAVE);
    st.setItem('nds.settings', '{"sens":1.4}');
    expect(readSave(st, content)).toBeNull();
    expect(st.data.has('nine-dragon-save-v1')).toBe(false);
    expect(st.data.get('nds.settings')).toBe('{"sens":1.4}');
    // so the title has no Continue: a fresh Rpg from this storage is a new game
    const rpg = createRpg(undefined, seeded(1), { storage: st });
    expect(rpg.state.playSeconds).toBe(0);
    expect(rpg.state.level).toBe(1);
    expect(rpg.posWorld).toBeNull();
  });

  it('nukes only this room\'s keys (nine rooms share one origin)', () => {
    const st = memoryStorage();
    for (const k of LEGACY_KEYS) st.setItem(k, 'x');
    st.setItem('driftwood-save-v1', 'theirs');
    st.setItem(SAVE_KEY, serialize(newGame(), 's'));
    expect(nukeLegacySaves(st)).toEqual([...LEGACY_KEYS]);
    expect([...st.data.keys()].sort()).toEqual(['driftwood-save-v1', SAVE_KEY].sort());
  });

  it('drops a save of an older schema version, and an unreadable one, removing the key', () => {
    for (const raw of [
      JSON.stringify({ v: 1, world: 's', savedAt: 1, state: newGame() }),
      JSON.stringify({ version: 1, savedAt: 1, state: newGame() }),
      JSON.stringify({ v: SAVE_VERSION, world: 's', savedAt: 1, state: 'nope' }),
      '{not json',
    ]) {
      const st = memoryStorage();
      st.setItem(SAVE_KEY, raw);
      expect(readSave(st, content)).toBeNull();
      expect(st.data.has(SAVE_KEY)).toBe(false);
    }
  });

  it('leaves a NEWER build\'s save alone: not loaded, not removed, not written over, not cleared by New game', () => {
    const newer = JSON.stringify({ v: SAVE_VERSION + 1, world: 's', savedAt: 1, state: { ...newGame(), cash: 999 } });
    const st = memoryStorage();
    st.setItem(SAVE_KEY, newer);
    expect(readSave(st, content)).toBeNull();
    expect(st.data.get(SAVE_KEY)).toBe(newer);
    expect(saveGame(newGame(), st, 'w')).toBe(false);
    expect(st.data.get(SAVE_KEY)).toBe(newer);
    // the title offers no Continue (a fresh Rpg is a new game), and its autosave and New game leave it be
    const rpg = createRpg(undefined, seeded(1), { storage: st });
    expect(rpg.state.playSeconds).toBe(0);
    rpg.save();
    rpg.reset();
    expect(st.data.get(SAVE_KEY)).toBe(newer);
  });

  it('checks every field: finite numbers, known ids, enums, a real checkpoint', () => {
    const bad = {
      ...newGame(), level: 99, xp: Number.NaN, cash: -50, hp: 'x', melee: 'crossbow', ranged: 'jian',
      weapons: { jian: 9, crossbow: 1, laser: 3 },
      inventory: { ghost_item: 3, [content.items[0].id]: 2, [content.items[1].id]: -1 },
      quests: { gone_quest: { step: 0, counts: [], state: 'active' }, [content.quests[0].id]: { step: 0, counts: [], state: 'active' }, [content.quests[1].id]: { step: 0, counts: [], state: 'weird' } },
      trackedQuest: 'gone_quest', docks: [5, 12, 5, 'x', 3], flags: { a: true, b: 'str', c: 2 },
      abilities: { grapple: 'yes', glide: true }, checkpoint: { level: 12, x: 1, y: 2, z: 3 }, kills: Infinity,
    } as unknown as Parameters<typeof sanitize>[0];
    const s = sanitize(bad, content);
    expect(s.level).toBe(20);
    expect(s.xp).toBe(0);
    expect(s.cash).toBe(0);
    expect(Number.isFinite(s.hp)).toBe(true);
    expect(s.weapons.jian).toBe(5);
    expect('laser' in s.weapons).toBe(false);
    expect(s.melee).toBe('jian'); // crossbow is ranged
    expect(s.ranged).toBeNull(); // jian is melee
    expect(s.inventory).toEqual({ [content.items[0].id]: 2 });
    expect(Object.keys(s.quests)).toEqual([content.quests[0].id]);
    expect(s.quests[content.quests[0].id].counts).toHaveLength(content.quests[0].steps[0].objectives.length);
    expect(s.trackedQuest).toBeNull();
    expect(s.docks).toEqual([3, 5]);
    expect(s.flags).toEqual({ a: true, c: 2 });
    expect(s.abilities).toEqual({ grapple: false, glide: true, dragonLine: false });
    expect(s.checkpoint).toEqual(newGame().checkpoint); // level 12 does not exist: the start
    expect(s.kills).toBe(0);
  });

  it('a NaN or missing checkpoint coordinate falls back to the start, never reaches the game', () => {
    const raw = serialize({ ...newGame(), checkpoint: { level: 5, x: null, y: 'a', z: 3 } as unknown as Checkpoint }, 's');
    expect(parseSave(raw, content)?.state.checkpoint).toEqual(newGame().checkpoint);
  });

  it('a new game starts on the Square by id', () => {
    expect(newGame().checkpoint).toMatchObject({ level: 5, id: 'square' });
    expect(loadGame(null)).toBeNull();
  });
});

describe('the rpg layer with a world guard', () => {
  // a toy world: open ground is |x| < 10 on level 5; the stamp of level 5 is 'w5'
  const open = (cp: Checkpoint) => cp.level === 5 && Math.abs(cp.x) < 10;
  const guard: WorldGuard = { stamp: (lv) => (lv === 5 ? 'w5' : null), open: (cp) => (cp.level === 5 ? open(cp) : null), respawn: () => ({ level: 5, x: 0, y: 6, z: 104, id: 'square' }) };

  it('refuses a checkpoint that is not open ground, and stamps the one it takes', () => {
    const rpg = new Rpg(content, null, seeded(1), { storage: memoryStorage() });
    rpg.guard = guard;
    expect(rpg.setCheckpoint(5, 1, 6, 2)).toBe(true);
    expect(rpg.posWorld).toBe('w5');
    expect(rpg.setCheckpoint(5, 50, 6, 2)).toBe(false);
    expect(rpg.state.checkpoint).toEqual({ level: 5, x: 1, y: 6, z: 2 });
  });

  it('save() never writes a blocked spot: the last good one, else the respawn', () => {
    const st = memoryStorage();
    const rpg = new Rpg(content, null, seeded(1), { storage: st });
    rpg.guard = guard;
    rpg.setCheckpoint(5, 3, 6, 3);
    rpg.state.checkpoint = { level: 5, x: 40, y: 6, z: 3 }; // something wrote a buried spot behind the guard's back
    rpg.save();
    expect(readSave(st, content)).toMatchObject({ world: 'w5', state: { checkpoint: { level: 5, x: 3, y: 6, z: 3 } } });
    const rpg2 = new Rpg(content, null, seeded(1), { storage: st });
    rpg2.guard = guard;
    rpg2.state.checkpoint = { level: 5, x: 40, y: 6, z: 3 };
    rpg2.save();
    expect(readSave(st, content)?.state.checkpoint).toEqual({ level: 5, x: 0, y: 6, z: 104, id: 'square' });
  });

  it('loads the world stamp with the save, and forgets it on reset', () => {
    const st = memoryStorage();
    st.setItem(SAVE_KEY, serialize(newGame(), 'w5'));
    const rpg = createRpg(undefined, seeded(1), { storage: st });
    expect(rpg.posWorld).toBe('w5');
    rpg.reset();
    expect(rpg.posWorld).toBeNull();
    expect(st.data.has(SAVE_KEY)).toBe(false);
  });
});
