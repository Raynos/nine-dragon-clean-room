import { MARKS } from '../places/stack/counters';
import type { Vec } from '../core/hook';
import type { Game } from '../game/game';
import { SLOTS, type Slot } from '../game/items';
import type { WareId } from '../game/shop';
import { world, type District } from '../ground/atlas';
import { vec } from '../ground/city';
import type { P3 } from '../places/build';
import type { PersonId } from '../quests/people';
import type { LineRef } from '../quests/types';
import type { ChapterSeller } from './economy';
import { districtAt } from './connections';

interface Vendor {
  district: District;
  who: PersonId | null;
  name: string;
  wares: readonly WareId[];
  work: readonly Slot[];
  greeting?: LineRef;
  counter?: P3;
}

export const VENDORS: Record<ChapterSeller, Vendor> = {
  seven: { district: 'square', who: 'seven', name: 'Auntie Seven’s tea hatch', wares: ['bun'], work: SLOTS },
  smith: { district: 'square', who: null, name: 'Square workshop', wares: ['edge'], work: SLOTS },
  pang: { district: 'station', who: 'pang', name: 'Pang’s railway surplus', counter: MARKS.pang, wares: [], work: ['bow'], greeting: 'pang.counter' },
  ho: { district: 'market', who: 'ho', name: 'Mr. Ho’s cord and canvas', counter: MARKS.ho, wares: ['bun'], work: ['blade', 'module'], greeting: 'ho.counter' },
  fei: { district: 'steps', who: 'fei', name: 'Fei’s cobbler bench', counter: MARKS.fei, wares: [], work: ['boots'], greeting: 'fei.counter' },
  fong: { district: 'ward', who: 'fong', name: 'Dr. Fong’s supply cupboard', counter: MARKS.fong, wares: ['lining'], work: ['coat'], greeting: 'fong.counter' },
  chow: { district: 'vein', who: 'chow', name: 'Chow’s salvage rack', counter: MARKS.chow, wares: [], work: ['bow', 'module'], greeting: 'chow.counter' },
};

export function districtShop(g: Game, id: ChapterSeller, live = g.log.live()): { id: ChapterSeller; name: string; at: Vec } | null {
  const { district, who, name, counter } = VENDORS[id];
  if (!g.connections?.isOpen(district)) return null;
  if (!who) return { id, name, at: g.at('dragon-gate-square:square-shop') };
  if (live.some(({ quest, step, begun }) => step.goal.do === 'talk' && step.goal.to === who && (quest.main || begun))) return null;
  if (id === 'seven') {
    const ask = g.log.step('price-on-your-arm')?.goal;
    if (g.wants(who) || ask?.do === 'use' && ask.at === 'dragon-gate-square:seven') return null;
  }
  const seller = g.folk.of(who);
  if (seller.walking || districtAt(seller.pos) !== district) return null;
  const at = counter ? vec(world(counter)) : seller.pos;
  return Math.hypot(at.x - seller.pos.x, at.y - seller.pos.y, at.z - seller.pos.z) > 10 ? null : { id, name, at };
}

export function districtShops(g: Game): { id: ChapterSeller; name: string; at: Vec }[] {
  const live = g.log.live();
  return (Object.keys(VENDORS) as ChapterSeller[]).flatMap((id) => districtShop(g, id, live) ?? []);
}
