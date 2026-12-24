// A loop that ends only if what it is given is right. On 24 December 2026 the page stood still for 24 minutes in one that nobody has named: no error, no crash, a dead tab. So each such loop counts its
// turns, and past a number no real place comes near it stops, says its name once, and its caller goes on with nothing found.
//
//   let n = 0; while (more() && ++n <= MOST) work();
//   if (n > MOST) endless('the way over the gates', MOST);
const told = new Set<string>();
export function endless(name: string, most: number): void { if (told.has(name)) return; told.add(name); console.error(`a loop did not end and was stopped after ${most} turns: ${name}`); }
/** A place that can be reckoned with. Counting on by one from a place at infinity never comes to an end; whoever asks for one is named, once */
export function real(p: { x: number; y: number; z: number }, asks: string): boolean {
  const far = Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)); if (far < 1e6) return true;
  if (far >= 1e6 && !told.has(asks)) { told.add(asks); console.error(`a place outside the world was asked for (${p.x}, ${p.y}, ${p.z}): ${asks}`); } return false;
}
