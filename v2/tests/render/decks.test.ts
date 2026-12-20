import { expect, it } from 'vitest';
import { Box3, Vector3 } from 'three/webgpu';
import { Build } from '../../src/places/build';
import { decks, underDeck } from '../../src/look/decks';

const fixture = (x: number, y = -4, z = 0) => new Box3(
  new Vector3(x - .5, y - 1, z - .5), new Vector3(x + .5, y + 1, z + .5));

it('only hides objects completely covered by a single slab, including on a camera cut', () => {
  const b = new Build(), eye = new Vector3(-7, 3, 0);
  b.plate('floor', [-14,14], 0, [-7,7], .4, [[[-2,2], [-3,3]]]);
  b.box('floor', [-14,14], [-.2,0], [-7,7], { ghost: true });
  b.box('slab', [-14,14], [-.2,0], [-7,7], { soft: true });
  b.box('metal', [-14,14], [-.2,0], [-7,7]);
  const cover = decks(b.parts);
  // The gate on the far side projects through the grate. On the near
  // side the top of a tall gate can stick out even if its foot is hidden.
  expect(underDeck(eye, fixture(-6), cover)).toBe(true);
  expect(underDeck(eye, fixture(7), cover)).toBe(false);
  expect(underDeck(eye, fixture(3), cover)).toBe(false);
  expect(underDeck(eye, fixture(-6, -.1), cover)).toBe(false);
  expect(underDeck(eye, fixture(-23), cover)).toBe(false);
  expect(underDeck(new Vector3(-7, -1, 0), fixture(-6), cover)).toBe(false);
  expect(underDeck(new Vector3(-7, .08, 0), fixture(-6), cover)).toBe(false);
  expect(underDeck(new Vector3(7, 3, 0), fixture(-6), cover)).toBe(false);
});
