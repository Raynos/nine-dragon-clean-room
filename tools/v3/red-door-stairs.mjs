// Walk from the slit to the barred landing before the break. After it,
// cross the street on 124 between the old stair and the one down to 64.
// Both the player replay and the packed city walk use these same turns.
export function stairs(below) {
  const points = [];
  const add = (x, y, z, view) => points.push({ x, y, z, view });
  add(134.18, 192.05, 14.9, 'slit');
  add(133, 192.05, 20.5, 'gate');
  add(134.5, 192, 21.5, 'first');
  for (let n = 0; n < 12; n++) {
    const high = 192 - (n + .5) * 17 / 3, low = 192 - (n + 1) * 17 / 3;
    add(141.5, high, 18.5);
    add(142, high, 21, n === 0 ? 'landing' : undefined);
    add(137, low, 23.5, n === 2 ? 'street' : undefined);
    if (n === 5) {
      add(134.5, 158, 21.25, 'door');
      if (!below) return points;
    }
    if (n < 11) add(137, low, 21);
  }
  add(130.5, 124, 31);
  add(123.5, 124, 37.5, 'middle');
  add(125.6, 124, 39.25);
  for (let n = 0; n < 9; n++) {
    const high = 124 - (n + .5) * 20 / 3, low = 124 - (n + 1) * 20 / 3;
    add(131.53, high, 35.52);
    add(132, high, 37.58);
    add(127.45, low, 41.13);
    if (n < 8) add(125.85, low, 39.31);
  }
  add(126, 64, 41, 'foot');
  add(115.5, 64, 34.5);
  add(105.5, 64, 26.5);
  add(96.5, 64, 21.5);
  add(94.23, 64.02, 25.53, 'trunk');
  return points;
}
