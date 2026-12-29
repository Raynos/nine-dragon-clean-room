import type { Lane } from '../lanes';
import { prepare } from './eel';

export default {
  name:'Drowned Market',stops:{screen:prepare.at},
  // The original bank contract still owns the eel and its wage.
  work:[],
  scene:()=>import('./scene'),
} satisfies Lane;
