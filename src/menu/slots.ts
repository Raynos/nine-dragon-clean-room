// The three places to keep a hero. All three live in the same city; each has his own story in it (zone/saves.ts).
import { PARTS } from '../zone/all-parts';
import type { EaseId } from '../combat/ease';
import easePart from '../zone/parts/ease';
import personPart from '../zone/parts/person';
import storyPart from '../zone/parts/story';
import { story } from '../zone/book';
import { Quests } from '../zone/quests';
import { HeroFile, type Shelf } from '../zone/saves';

export const SLOTS = ['1', '2', '3'] as const;
const LAST = 'nine-dragon.both-hands.slot';

export interface SlotView { slot: string; empty: boolean; /** a later build wrote it */ shut: boolean; level: number; played: number; coins: number; quest: string | null; ease: EaseId }
export function peek(shelf: Shelf | null, slot: string): SlotView {
  const file = new HeroFile(shelf, slot, PARTS), p = file.hero.get(personPart);
  return { slot, empty: file.isNew && !file.shut, shut: file.shut, level: p.level, played: p.played, coins: p.coins, quest: new Quests(story(), file.mine.get(storyPart)).tracked()?.quest.name ?? null, ease: file.hero.get(easePart).level };
}
export const slots = (shelf: Shelf | null): SlotView[] => SLOTS.map((s) => peek(shelf, s));
export const forget = (shelf: Shelf | null, slot: string): void => new HeroFile(shelf, slot, PARTS).forget();

/** the one he played last, if it is still there */
export function lastSlot(shelf: Shelf | null, all = slots(shelf)): SlotView | null {
  let last: string | null = null;
  try { last = shelf?.getItem(LAST) ?? null; } catch { /* then the first there is */ }
  const kept = all.filter((s) => !s.empty && !s.shut);
  return kept.find((s) => s.slot === last) ?? kept[0] ?? null;
}
export function playing(shelf: Shelf | null, slot: string): void { try { shelf?.setItem(LAST, slot); } catch { /* then the first there is */ } }

export function howLong(secs: number): string {
  const min = Math.floor(secs / 60), h = Math.floor(min / 60);
  return h ? `${h} h ${min % 60} min` : `${min} min`;
}
