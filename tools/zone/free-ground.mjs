// A map in letters of where he can stand, felt in the page with rays, for a walk (tools/walk.mjs):   import { freeGround } from '../zone/free-ground.mjs';
//   await freeGround(w, (a, b) => [x, y, z], [-10, 40], [0, 12], 1)      a goes down the lines, b across; y is the floor he comes from
// '.' free, on that floor (within .35 m); '#' something stands there; '0'..'9' another floor, so many metres higher; 'v' lower or none
export async function freeGround(w, at, [a0, a1], [b0, b1], step = 1) {
  const as = [], bs = []; for (let a = a0; a <= a1 + 1e-6; a += step) as.push(a); for (let b = b0; b <= b1 + 1e-6; b += step) bs.push(b);
  const rows = await w.p.evaluate((all) => {
    const { phys } = window.one.game.fight.place, R = 0.42;
    return all.map((row) => row.map(([x, y, z]) => {
      const down = phys.cast(x, y + 2.2, z, 0, -1, 0, 6), far = down?.toi ?? down?.d ?? down?.distance ?? down?.t; if (far === undefined) return 'v'; const floor = y + 2.2 - far;
      for (const h of [0.5, 1.2]) for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; if (phys.cast(x, floor + h, z, Math.cos(t), 0, Math.sin(t), R)) return '#'; }
      const d = floor - y; return Math.abs(d) < 0.35 ? '.' : d < 0 ? 'v' : String(Math.min(9, Math.round(d)));
    }).join(''));
  }, as.map((a) => bs.map((b) => at(a, b))));
  w.say(`   free ground, across from ${b0} to ${b1}, each ${step} m`); rows.forEach((r, i) => w.say(`   ${String(+as[i].toFixed(2)).padStart(6)} ${r}`)); return rows;
}
