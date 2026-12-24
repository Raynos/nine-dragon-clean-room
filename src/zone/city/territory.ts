// On whose ground is he? The boxes of the 24 districts are data (src/districts/ground.ts); here is what asks them.
import type { Vec } from '../../core/hook';
import { TERRITORY } from '../../districts/ground';
import { CARDS, whose, type Box, type Card } from './district';

const holds = ({ min, max }: Box, { x, y, z }: Vec): boolean => x >= min.x && x < max.x && y >= min.y && y < max.y && z >= min.z && z < max.z;
/** the district on whose ground that is, by its folder; null: open air over the gorge, or rock that is nobody's */
export const groundOf = (p: Vec): string | null => Object.keys(TERRITORY).find((id) => TERRITORY[id]!.some((b) => holds(b, p))) ?? null;
/** The district he is in, for its name: the dressed part he stands in, and between two of them the district whose ground it is. */
export function named(p: Vec, was: string | null, all: readonly Card[] = CARDS): Card | null {
  const card = whose(p, was, all); if (card) return card; const id = groundOf(p); return id === null ? null : all.find((c) => c.id === id) ?? null;
}
