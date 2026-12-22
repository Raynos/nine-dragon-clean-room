import { EASE, type EaseId } from '../../combat/ease';
import { bag, type Part } from '../saves';

/** how hard they come at him: this hero's own, and he may change it at any time (menu/pages/ease.ts) */
export interface Level { level: EaseId }
const part: Part<Level> = {
  id: 'ease', of: 'hero', fresh: () => ({ level: 'normal' }),
  read: (raw) => { const { level } = bag(raw); return { level: typeof level === 'string' && Object.hasOwn(EASE, level) ? level as EaseId : 'normal' }; },
};
export default part;
