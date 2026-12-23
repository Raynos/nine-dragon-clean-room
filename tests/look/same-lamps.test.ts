import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { SameLamps, type LampChange } from '../../src/look/light/same-lamps';

const ROOT = resolve(import.meta.dirname, '../..');
/** Every lamp the game makes, by file. A new one makes this test fail, so that whoever adds it reads the rule in src/look/light/same-lamps.ts: it is in the scene before the place's
 *  first picture, with intensity 0, and is never added, removed or made invisible later. Only when that is so, it goes into this list. `late`: comes in later, still to be mended */
const LAMPS: Readonly<Record<string, number | { late: number }>> = {
  'src/drains/flame.ts': 1,
  'src/drains/page.ts': 4,
  'src/dungeons/wash-house/lanterns.ts': 1, // four, one for each quarter of the room: there from the first picture, dark until somebody sets a lantern down
  'src/dungeons/drains/air.ts': 1, // one for each of two gangs, at a man's belt: dark from the first picture until he comes
  'src/dungeons/drains/water.ts': 1, // red, before the water comes: dark from the first picture
  'src/faces/light.ts': 2,
  'src/film/first-frame.ts': 1,
  'src/film/main.ts': 2,
  'src/foes/plain/page.ts': 3,
  'src/kit/apart-view.ts': 1,
  'src/kit/bouts/heap.ts': 1,
  'src/kit/box-view.ts': 1,
  'src/kit/hush-view.ts': 1,
  'src/kit/stand-view.ts': 1,
  'src/life/stage.ts': 2,
  'src/look/lamps.ts': 1,
  'src/look/light/hour-light.ts': 1,
  'src/look/light/one.ts': 1,
  'src/look/stand/light.ts': 4,
  'src/move/grey.ts': 2,
  'src/one/m10/gate.ts': 1, // dark: from the first picture
  'src/one/m10/lo-view.ts': 1,
  'src/one/m11/drains.ts': 1, // dark: from the first picture
  'src/one/m12/captain.ts': 1,
  'src/one/m14/night.ts': 2,
  'src/one/m14/ring.ts': 2,
  'src/one/m14/staged.ts': 1,
  'src/one/m16/beach.ts': 2, // the lamp of that room and what it throws everywhere: burning from the first picture, and only turned down
  'src/one/m17/ballroom.ts': 1, // two, a warm and a cool one that go with the couple: dark from the first picture, made with the place
  'src/one/m18/eye.ts': 1, // the watcher's: dark from the first picture, made with the place
  'src/one/m19/hall.ts': 1, // the dials': dark from the first picture, made with the place
  'src/one/m2/places.ts': 1,
  'src/one/m2/screens.ts': 1,
  'src/one/m2/talks.ts': 1,
  'src/one/m2/train.ts': 5,
  'src/one/m5-places.ts': 3,
  'src/one/m6/fall.ts': 4, // dark, all in one call when the place is built; the climax at the table only changes their strength
  'src/one/m6/roof.ts': 1,
  'src/one/m8/lane.ts': 1,
  'src/one/m8/yard.ts': 2,
  'src/one/m9/candles.ts': 1,
  'src/one/m9/ride.ts': 1,
  'src/one/m9/room.ts': 1,
  'src/page/draw.ts': 2,
  'src/rides/cable-look.ts': 2,
  'src/rides/page.ts': 5,
  'src/rides/six-page.ts': 4,
  'src/rides/six-view.ts': 4,
  'src/rides/stage.ts': 4,
  'src/rides/train-view.ts': 1,
  'src/screens/one.ts': 1,
  'src/side/draw.ts': 1,
  'src/yard/contact.ts': 1,
  'src/yard/stage.ts': 3,
};
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(dir, f.name)) : f.name.endsWith('.ts') ? [join(dir, f.name)] : []));

it('says so when a lamp comes, goes or is hidden after the first picture, and nothing when one is only turned up', () => {
  const said: LampChange[] = [], same = new SameLamps((c) => said.push(c)), a = new THREE.PointLight(), b = new THREE.PointLight(); a.name = 'a'; b.name = 'b';
  same.look([a]); a.intensity = 5; same.look([a]); expect(said).toEqual([]);
  same.look([a, b]); same.look([a, b]); same.look([b]); expect(said).toEqual([{ came: ['b'], went: [] }, { came: [], went: ['a'] }]);
});
it('knows every lamp of the game', () => {
  const found = Object.fromEntries(files(join(ROOT, 'src')).map((f) => [relative(ROOT, f), readFileSync(f, 'utf8').match(/new THREE\.(?:Point|Spot|Directional|Hemisphere|Ambient|RectArea)Light\(/g)?.length ?? 0] as const).filter(([, n]) => n));
  expect(found).toEqual(Object.fromEntries(Object.entries(LAMPS).map(([f, n]) => [f, typeof n === 'number' ? n : n.late])));
});
