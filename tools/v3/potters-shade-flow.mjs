// Read the desktop "flow" trace after closing the browser. Keep the unrounded
// browser timestamps separate from simulation time and the cost of screenshots.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [source, file] = process.argv.slice(2);
if (!source) throw Error('Supply a desktop-flow directory and an optional new CSV filename.');
const { flight, errors, failure } = JSON.parse(readFileSync(join(source, 'trace.json')));
if (failure || errors.length || !flight?.length) throw Error(failure || 'No successful flight');
const air = flight.findIndex(f => f.stance === 'glide');
const land = flight.findIndex((f, i) => i > air && f.grounded);
if (air < 0 || land < 0) throw Error('Need a glide and a landing');
for (const [part, rows] of [['all', flight], ['glide', flight.slice(air, land)],
  ['contact', flight.slice(Math.max(land - 15, 0), land + 16)]]) {
  const times = rows.map(q => q.dt).filter(Number.isFinite).sort((a, b) => a - b);
  const rounded = x => Number(x.toFixed(3));
  const lost = rows.filter(q => !q.shown || q.veiled || q.visible !== 'visible').length;
  const arm = rounded(Math.min(...rows.map(q => q.arm)));
  const count = flag => rows.filter(q => q[flag]).length;
  const ms = [.5, .95, 1].map(p => rounded(times[Math.ceil(times.length * p) - 1]));
  console.log(part, { samples: rows.length, lost, arm, behind: count('behind'), touch: count('touch'),
    intersects: count('intersects'), ms, over100: times.filter(t => t > 100).length });
}
if (file) {
  const keys = ['time', 'dt', 'x', 'y', 'z', 'hp', 'stance', 'grounded', 'arm', 'shown', 'behind',
    'cramped', 'touch', 'intersects', 'veiled', 'visible', 'calls', 'triangles'];
  const rows = flight.map(q => [...keys.map(k => q[k]), ...q.eye]);
  const csv = [[...keys, 'eyeX', 'eyeY', 'eyeZ'], ...rows].map(row => row.join(',')).join('\n');
  writeFileSync(file, csv + '\n', { flag: 'wx' });
}
