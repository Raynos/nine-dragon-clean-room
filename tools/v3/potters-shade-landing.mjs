// Run this against the live controller and against the packed-city walk.
// The centre ray alone misses the aerial's raised stone foot on its west edge.
export function landedOn(phys, hero) {
  const { x, y, z } = hero.pos, { radius } = hero.cap;
  if (!hero.grounded || hero.dead || Math.hypot(x + 2.98, z + 142.9) > 5) return;
  const down = phys.sweepBall(radius, x, y + radius + .1, z, 0, -1, 0, .45);
  // Three centimetres of controller skin, including on a rounded step.
  if (Math.abs(down - .13) > .027) return;
  const floor = phys.below(x, y + .3, z, .6);
  if (floor) {
    const top = y + .3 - floor.t;
    for (const level of [64.2, 66.97])
      if (Math.abs(top - level) < .002 && Math.abs(y - level - .03) < .027) return level;
  }
  // Existing roof aerial 856. Clamp the sole to the rotated .70 m square,
  // confirm the stone is still there and check the actual contact distance.
  const angle = 352 * Math.PI / 180, c = Math.cos(angle), s = Math.sin(angle);
  const u = Math.max(0, Math.abs((x + 2.4) * c - (z + 143.3) * s) - .35);
  const v = Math.max(0, Math.abs((x + 2.4) * s + (z + 143.3) * c) - .35);
  const rise = y + radius - 67.17;
  if (rise <= 0 || Math.abs(Math.hypot(u, v, rise) - radius - .03) > .027) return;
  const stone = phys.below(-2.6, 67.32, -143.3, .25);
  if (stone && Math.abs(stone.t - .15) < .002) return 67.17;
}
