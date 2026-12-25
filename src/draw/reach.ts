// What stands near him, without asking all there is: things lie in squares of SIZE, and only the squares he can reach are looked at. For lists of the whole city, which no picture may walk through.
const SIZE = 32;
export interface Placed { at: { x: number; y: number; z: number } }
export class Reach<T extends Placed> {
  private readonly squares = new Map<string, T[]>(); size = 0;
  add(t: T): void { const k = `${Math.floor(t.at.x / SIZE)} ${Math.floor(t.at.z / SIZE)}`, l = this.squares.get(k); if (l) l.push(t); else this.squares.set(k, [t]); this.size++; }
  /** all that may lie within `far` m of there (some lie farther: ask each) */
  near({ x, z }: { x: number; z: number }, far: number, each: (t: T) => void): void {
    for (let i = Math.floor((x - far) / SIZE), n = Math.floor((x + far) / SIZE); i <= n; i++) for (let k = Math.floor((z - far) / SIZE), m = Math.floor((z + far) / SIZE); k <= m; k++) { const l = this.squares.get(`${i} ${k}`); if (l) for (const t of l) each(t); }
  }
  clear(): void { this.squares.clear(); this.size = 0; }
}
