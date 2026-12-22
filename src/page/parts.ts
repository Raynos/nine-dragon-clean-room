// Where a frame's time goes, part by part, all the time: two clock reads a part, about 0.002 ms a frame in all. The page shows
// it in its corner (?live=1) and tools read `window.__page.parts.read()`.
export const PARTS = ['cells', 'rooms', 'load', 'hero', 'physics', 'logic', 'camera', 'body', 'draw'] as const;
export type Part = (typeof PARTS)[number];
export interface Reading { frames: number; fps: number; /** ms: the middle frame, one in twenty, and the worst */ own: [number, number, number]; gap: [number, number, number]; draws: number; triangles: number; parts: Record<Part, [number, number, number]> }

const KEEP = 600;
export class Parts {
  private readonly now: Record<Part, number> = Object.fromEntries(PARTS.map((p) => [p, 0])) as Record<Part, number>;
  private readonly rows: { gap: number; own: number; draws: number; triangles: number; parts: number[] }[] = [];
  private at = 0; private started = 0; private last = 0;
  time<T>(part: Part, work: () => T): T { const t = performance.now(); try { return work(); } finally { this.now[part] += performance.now() - t; } }
  begin(now: number): void { this.started = performance.now(); this.at = this.last ? now - this.last : 0; this.last = now; }
  end(info: { drawCalls: number; triangles: number }): void {
    this.rows.push({ gap: this.at, own: performance.now() - this.started, draws: info.drawCalls, triangles: info.triangles, parts: PARTS.map((p) => this.now[p]) });
    for (const p of PARTS) this.now[p] = 0;
    if (this.rows.length > KEEP) this.rows.shift();
  }
  reset(): void { this.rows.length = 0; }
  read(): Reading {
    const r = this.rows.filter((x) => x.gap > 0), at = (v: number[]): [number, number, number] => { const s = [...v].sort((a, b) => a - b), q = (k: number) => +(s[Math.min(s.length - 1, Math.floor(s.length * k))] ?? 0).toFixed(3); return [q(0.5), q(0.95), q(1)]; };
    const gap = r.reduce((n, x) => n + x.gap, 0);
    return { frames: r.length, fps: gap ? +((1000 * r.length) / gap).toFixed(1) : 0, own: at(r.map((x) => x.own)), gap: at(r.map((x) => x.gap)), draws: at(r.map((x) => x.draws))[1], triangles: at(r.map((x) => x.triangles))[1], parts: Object.fromEntries(PARTS.map((p, i) => [p, at(r.map((x) => x.parts[i]))])) as Reading['parts'] };
  }
}
