// The city's own room sheets, and which of them pass. They live in rooms/city/<district>.ts, each file with one export, `sheets`,
// and lie in the plan that src/plan/city.ts gives (`city()`: B4d writes it). Test sheets stay in tests/. Until a district draws its
// first room both are missing, and the list is empty.
import { forGame } from '../compile';
import type { Plan } from '../plan';
import { checkRooms, type RoomFault } from './check';
import type { Sheet } from './sheet';

const files = import.meta.glob<Sheet[]>('./city/*.ts', { eager: true, import: 'sheets' }), plans = import.meta.glob<() => Plan>('../city.ts', { eager: true, import: 'city' });
export const citySheets = (): Sheet[] => Object.keys(files).sort().flatMap((f) => files[f]);

/** every fault of these sheets, on paper and walked. `walk` false: paper only */
export async function faultsOf(plan: Plan, sheets: readonly Sheet[], walk = true): Promise<RoomFault[]> {
  if (!sheets.length) return []; const g = forGame(plan), r = checkRooms(plan, g, sheets); if (!walk) return r.faults;
  const bad = new Set(r.faults.map((f) => f.sheet)), { walkRooms } = await import('./walk'); // (what fails on paper is not walked by itself, but its neighbours lead through it)
  return [...r.faults, ...(await walkRooms(plan, g, r.laid)).faults.filter((f) => !bad.has(f.sheet))];
}
/** the names of the city's rooms that have no fault. A district's share may only name these */
export async function passing(): Promise<readonly string[]> {
  const all = citySheets(); if (!all.length) return []; const city = Object.values(plans)[0]; if (!city) return []; // (rooms in no building pass nothing)
  const bad = new Set((await faultsOf(city(), all)).map((f) => f.sheet)); return all.map((s) => s.id).filter((id) => !bad.has(id));
}
