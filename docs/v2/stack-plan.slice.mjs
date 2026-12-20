// The game and the checker share the authored geometry. Only the checked
// edge spans, grates and exterior mass need an offline bake.
import { SLICE as authored } from './stack-plan.model.mjs';
import geometry from './stack/geometry.json' with { type: 'json' };
export const SLICE = { ...authored, ...geometry };
