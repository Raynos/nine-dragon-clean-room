// The small goods of the open rooms are a shape of their own, `near` of a district's look: from FAR on there is none of them, and what is left of a room is its walls and its large furniture.
import type { Matrix4 } from 'three/webgpu';
import type { Many } from '../../../look/far/hand-over';
import { Shape } from '../../../look/parts/shape';

/** m from the lens: here none of them is left. The first one goes at 0.62 of it */
export const FAR = 20;
/** for whoever puts them in order and thins them: a piece that reaches farther than `size` from its middle stays */
export const NEAR: Many = { from: 24, size: 0.6, until: FAR, /* (a tin, a cup, a fruit) */ tiny: { size: 0.09, until: 14 } };
/** m: the squares they are cut into. One is drawn by the way to its edge: in the walls' 32 m, 24 of them full of shops, three squares were 237,000 triangles where the rooms within 20 m had 86,000 (counted 25 December 2026) */
export const SQUARE = 16;
/** Draws into `near`, at the place where `s` is drawing. What it lights, writes and pastes goes to `s`, whose lists are read. (The place is a copy: `at` turns it where it lies, and whoever shared it drew on in the wrong place) */
export const besides = (s: Shape, near: Shape): Shape => { const { m, lamps, panes, boards, bills } = s as unknown as { m: Matrix4; lamps: unknown; panes: unknown; boards: unknown; bills: unknown }; return Object.assign(Object.create(Shape.prototype) as Shape, near, { m: m.clone(), stack: [], lamps, panes, boards, bills }); };
