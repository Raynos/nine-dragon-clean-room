// Mission 3 as in the-door.mjs, with Red Door's travel post already where it is to go, out of the way from the swallow walk to the stop (tests/zone/in-the-way.test.ts, KNOWN). Goes with that commit.
import * as door from './the-door.mjs';
export const { save, url, brings } = door;
export const reads = [['src/districts/red-door/chart.json', '  "up": [-162, -19],', '  "post": {"stop": [2, 1.7]},\n  "up": [-162, -19],']];
export default door.default;
