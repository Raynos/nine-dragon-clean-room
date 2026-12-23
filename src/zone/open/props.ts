// Balsa or oak, on Goodnight Bridge: the round is the district's own (src/districts/goodnight-bridge/sort-play.ts) and is fetched only there.
import type { Part } from '../open';

export default { id: 'props', async begin(o) { return o.ground.id === 'goodnight-bridge' ? (await import('../../districts/goodnight-bridge/sort-play')).sorting(o) : undefined; } } satisfies Part;
