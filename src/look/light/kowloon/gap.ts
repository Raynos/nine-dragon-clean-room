// Elevation of the local skyline along the survey's two axes, in
// both directions. The rows are logarithmic and the azimuths vary
// around the western islands, so measure the chord in world space.
export function gaps(xyz: Float32Array, around: number): Uint8Array {
  const count = xyz.length/3, angles = new Uint8Array(count*4);
  for (let i = 0; i < count; i++) {
    const x = xyz[3*i]!, y = xyz[3*i+1]!, z = xyz[3*i+2]!;
    if (!y) continue;
    const col = i % around;
    for (let dir = 0; dir < 4; dir++) {
      let high = 0;
      for (let step = 1; step <= 32; step *= 2) {
        const j = dir === 0 ? i - step*around : dir === 1 ? i + step*around :
          dir === 2 ? i-step+(col < step ? around : 0) : i+step-(col+step >= around ? around : 0);
        if (j < 0 || j >= count) break;
        const dy = xyz[3*j+1]! - y;
        if (dy <= 0) continue;
        const dx = xyz[3*j]! - x, dz = xyz[3*j+2]! - z;
        high = Math.max(high, dy*dy / (dx*dx + dz*dz + dy*dy));
      }
      // Sine of the highest angle. Squared, this is the fraction of
      // diffuse irradiance blocked above a horizontal patch.
      angles[4*i+dir] = Math.round(255*Math.sqrt(high));
    }
  }
  return angles;
}
