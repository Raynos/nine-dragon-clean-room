// One fresh start in the built game. The six key controllers are the same ones used
// in the mission walks. None of the partial saves or positioning from those walks
// travels with them. Keep the local build separate, as in .github/workflows/walk.yml.
import { journey } from '../v3/journey.mjs';

export const brings = ['m1-keys', 'm2-keys', 'm3-keys', 'm4-hands', 'm5-keys', 'm6-keys']
  .map(name => 'tests/one/' + name + '.ts');
export const size = { width: 1440, height: 900 };
export const url = '';
export default [['Dragon Gate through One More Cut', 7200, async w => journey(w, brings)]];
