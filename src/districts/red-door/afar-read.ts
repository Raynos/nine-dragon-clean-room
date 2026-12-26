// What the theatre's two walls that look over the gorge have near by, as numbers. Only for tools/zone/theatre-afar.mjs and its test: nothing in the game asks for it.
import { Block } from '../../look/kit/block';
import { FOOT, HUNG, wallOf } from './afar-where';
import { shapes } from './shapes';

const cm = (n: number): number => Math.round(n * 100);
/** panes: wall, along, over the terrace, wide, tall (cm), how lit (0 to 99), its colour (0 to 255 each); hung: which of HUNG, wall, along, over the terrace (cm) */
export function read(): { panes: number[][]; hung: number[][] } {
  const own = Block.prototype.hang, hung: number[][] = [], add = (kind: number, at: readonly number[], turn: number): void => { const w = wallOf(at, turn); if (kind >= 0 && w) hung.push([kind, w.wall, cm(w.along), cm(at[1]! - FOOT)]); };
  Block.prototype.hang = function (this: Block, ...a: Parameters<typeof own>) { add((HUNG as readonly string[]).indexOf(a[0]), a[1], a[2]); return own.apply(this, a); } as typeof own;
  try {
    const { look } = shapes({ phone: false, done: () => false } as unknown as Parameters<typeof shapes>[0]), panes: number[][] = [];
    for (const s of Object.values(look!.shapes)) for (const p of s.panes) { const w = wallOf(p.at, Math.atan2(-p.right[2], p.right[0]) * 180 / Math.PI); if (w && p.wide > .5 && p.tall > .5) panes.push([w.wall, cm(w.along), cm(p.at[1] - FOOT), cm(p.wide), cm(p.tall), Math.round(p.lit * 99), ...(p.colour ?? [1, .7, .4]).map((c) => Math.round(Math.min(1, c) * 255))]); }
    return { panes, hung };
  } finally { Block.prototype.hang = own; }
}
