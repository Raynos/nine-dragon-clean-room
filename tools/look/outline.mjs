// Signed distance at the supersampled resolution of one pose. Each
// texel measures to the edge of the figure, positive inside. In-between
// frames can then move a cuff instead of dissolving it into the room.
export function outline(tone, width, radius) {
  const d = new Float32Array(tone.length).fill(radius);
  const visit = (i, j, cost) => {
    const next = !!tone[i] === !!tone[j] ? d[j] + cost : cost * .5;
    if (next < d[i]) d[i] = next;
  };
  // The two directions reach both sides of a diagonal edge. Each row
  // has its own ends, even when the pose reaches the edge of the crop.
  for (const sign of [1,-1]) {
    const dy = width * sign;
    for (let i = sign === 1 ? 0 : tone.length-1; i >= 0 && i < tone.length; i += sign) {
      const x = i%width, above = i - dy;
      if (x !== (sign === 1 ? 0 : width-1)) visit(i,i-sign,1);
      if (above < 0 || above >= tone.length) continue;
      visit(i,above,1);
      if (x > 0) visit(i,above-1,Math.SQRT2);
      if (x < width-1) visit(i,above+1,Math.SQRT2);
    }
  }
  const field = new Uint8Array(tone.length);
  for (let i = 0; i < d.length; i++) {
    const outside = Math.round(127.5 * (1 - d[i] / radius));
    field[i] = tone[i] ? 255 - outside : outside;
  }
  return field;
}
