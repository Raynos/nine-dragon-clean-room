// Reads what export.py wrote: the planned city's triangles for the check, and the names of things for the person who reads the
// report. The check is given `shapes` and `open` and nothing else.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Made, Shapes } from '../shapes.ts';
import type { Finding, Report, Weak } from '../stand.ts';

const TOOLS = resolve(import.meta.dirname, '../../../docs/research/v2-for-real/big/tools');
/** rock the plan's own collapse test was given, and the pieces it holds up where no land is drawn */
export interface Lean { pieces: { id: string; own: string; at: [number, number, number]; claims: number; real: number; say: string }[]; blocks: number; empty: number; kinds: Record<string, number>; emptyKinds: Record<string, number>; emptyNames: string[]; looked: number; notes: string[] }
export interface Planned {
  name: string; shapes: Shapes;
  /** where he starts, the lowest street and the four ways out. One that lies in the rock is left out, and `told` says so */
  open: [number, number, number][]; told: string[];
  /** the rooms cut in the rock */
  caves: number[][];
  /** what the pieces of a finding are called, the largest first, and whose most of them are */
  names: (r: Report, f: Finding | Weak) => string[]; owner: (r: Report, f: Finding | Weak) => string;
  lean: Lean | null;
}

/** `what`: city, upper, under, or a folder with a city already built in it. Some 30 MB are written into `into` */
export function planned(what: string, into: string): Planned {
  const python = join(TOOLS, 'collapse/venv/bin/python'); if (!existsSync(python)) throw new Error(`the planning tools have no Python here: run ${join(TOOLS, 'setup.sh')} first`);
  const said = execFileSync(python, [join(import.meta.dirname, 'export.py'), what, into], { encoding: 'utf8', env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1', OMP_NUM_THREADS: '2', VECLIB_MAXIMUM_THREADS: '2' }, maxBuffer: 1 << 26 }).trim();
  const p = read(into); return { ...p, told: [said, ...p.told] };
}
export function read(from: string): Planned {
  const raw = (f: string): ArrayBuffer => { const b = readFileSync(join(from, f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
  const plan = JSON.parse(readFileSync(join(from, 'plan.json'), 'utf8')) as { version: string; land: number; none: number; caves: number[][]; open: { name: string; at: [number, number, number]; buried: boolean }[]; names: string[]; own: string[]; made: (Made | null)[] };
  const shapes = { tri: new Float32Array(raw('tri.bin')), land: plan.land }, row = new Int32Array(raw('row.bin')), told = plan.open.filter((o) => o.buried).map((o) => `${o.name} lies against the rock at ${o.at.map((v) => v.toFixed(0)).join(', ')}: not used as a start`);
  if (plan.none) told.push(`${plan.none} pieces have no size: left out`);
  const made = (t: number): Made | undefined => plan.made[row[t - plan.land]] ?? undefined;
  let from_: Int32Array | null = null, of: unknown = null;
  /** the plan's pieces a finding is made of, the largest first */
  const rows = (r: Report, f: Finding | Weak): number[] => {
    if (of !== r) { of = r; const a = new Int32Array(r.pieces.n).fill(-1); r.pieces.of.forEach((p, t) => { if (p >= 0 && a[p] < 0) a[p] = row[t - plan.land]; }); from_ = a; }
    return [...new Set([...f.pieces].sort((a, b) => r.pieces.skin[b] - r.pieces.skin[a]).map((p) => from_![p]))];
  };
  const names = (r: Report, f: Finding | Weak): string[] => rows(r, f).slice(0, 5).map((i) => plan.names[i]);
  const owner = (r: Report, f: Finding | Weak): string => { const n = new Map<string, number>(); for (const i of rows(r, f)) n.set(plan.own[i], (n.get(plan.own[i]) ?? 0) + 1); return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''; };
  const lean = existsSync(join(from, 'lean.json')) ? (JSON.parse(readFileSync(join(from, 'lean.json'), 'utf8')) as Lean) : null;
  return { name: plan.version, shapes: { ...shapes, made }, open: plan.open.filter((o) => !o.buried).map((o) => o.at), told, caves: plan.caves, names, owner, lean };
}
/** every finding with its names, for whoever has to mend it */
export function listed(r: Report, p: Planned): { own: string; why: string; at: number[]; size: number; pieces: number; say: string; names: string[] }[] {
  return r.findings.map((f) => ({ own: p.owner(r, f), why: f.why, at: f.at.map((v) => +v.toFixed(1)), size: +f.size.toFixed(1), pieces: f.pieces.length, say: f.say, names: p.names(r, f) }));
}
/** every deck too thin by what it is made of, the same way */
export function thinDecks(r: Report, p: Planned): object[] {
  const n = (v: number): number => +v.toFixed(2);
  return r.weak.map((w) => ({ own: p.owner(r, w), of: w.of, guessed: w.guessed, at: w.at.map(n), thick: n(w.thick), need: n(w.need), over: n(w.over), load: Math.round(w.load), names: p.names(r, w) }));
}
export const keep = (file: string, what: unknown): void => writeFileSync(file, JSON.stringify(what, null, 1));
