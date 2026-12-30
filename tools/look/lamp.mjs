// Depth is measured towards the viewer in units of the pixel pitch.
// Two shaded bulbs behind the figure, a stronger one to the right.
// Sample a cone on either side. A raised forearm can stop the light
// on the coat, even if its own edge catches the light.
export function lamp(depth, tone, width, metre) {
  const height = depth.length / width;
  const fan = (x,y) => [.008,.018,.041,.095].map(r =>
    [Math.round(x*metre*r),Math.round(y*metre*r),1/(r*metre)]);
  const right = [fan(1,.22),fan(.83,.55),fan(.86,-.23)];
  const left = [fan(-1,.1),fan(-.81,.49),fan(-.89,-.36)];
  const open = (rays,x,y,z) => {
    let total = 0;
    for (const ray of rays) {
      let clear = 1;
      for (const [u,v,k] of ray) {
        if (x+u < 0 || x+u >= width || y+v < 0 || y+v >= height) break;
        const fall = (z - depth[(y+v)*width+x+u])*k;
        clear = Math.min(clear, (fall - .28) * .72);
        if (clear <= 0) break;
      }
      total += Math.max(0,clear);
    }
    return total / rays.length;
  };
  for (let at = 0; at < depth.length; at++) {
    const z = depth[at];
    if (!Number.isFinite(z)) continue;
    const x = at%width, y = Math.floor(at/width);
    const hot = open(right,x,y,z), cool = open(left,x,y,z);
    tone[at] = Math.min(255, Math.round(255 * Math.hypot(tone[at]/255, .98*hot, .66*cool)));
  }
}
