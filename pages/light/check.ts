// The proof of row L5: walk 200 m and look for pops in the light, and in nothing else. At every step the camera stands still
// while only the light goes on to where he will be next. Two pictures of the same view then differ by what the light did.
// (Comparing one frame of a walk with the next does not work: a post that passes the eye changes more than any pop.)
export interface Walk { steps: number; metres: number; /** the most a block changed in one step, of 255; the 1 in 10,000; and the 1 in 100 */ worst: number; high: number; usual: number; /** the worst steps: metres along, change, block */ list: [number, number, number][]; /** the worst step, before and after */ pair: HTMLCanvasElement }
export interface Walker {
  canvas: HTMLCanvasElement;
  /** put the camera so far along; let the light go to so far along; draw */
  stand(metres: number): void; shine(metres: number): void; draw(): void;
}

export async function walk(w: Walker, metres = 200, step = 0.1): Promise<Walk> {
  const W = 48, H = 30, small = document.createElement('canvas'); small.width = W; small.height = H; const ink = small.getContext('2d', { willReadFrequently: true })!; ink.imageSmoothingQuality = 'high';
  const see = (): Uint8ClampedArray => { w.draw(); ink.drawImage(w.canvas, 0, 0, W, H); return ink.getImageData(0, 0, W, H).data; }, all: [number, number, number][] = [], n = Math.round(metres / step);
  const was = document.createElement('canvas'), pair = document.createElement('canvas'); was.width = w.canvas.width; was.height = pair.height = w.canvas.height; pair.width = was.width * 2; let most = 0;
  let lit = 0; w.shine(0);
  for (let i = 0; i < n; i++) {
    // (what the worker sends arrives in the wait, so the wait lies between the two pictures and nowhere else)
    w.stand(i * step); const a = see(); was.getContext('2d')!.drawImage(w.canvas, 0, 0); await new Promise((r) => requestAnimationFrame(r)); w.shine((i + 1) * step); const b = see();
    let here = 0;
    for (let q = 0; q < W * H; q++) { lit += a[q * 4]; const d = Math.max(Math.abs(a[q * 4] - b[q * 4]), Math.abs(a[q * 4 + 1] - b[q * 4 + 1]), Math.abs(a[q * 4 + 2] - b[q * 4 + 2])); if (d > here) here = d; all.push([i * step, d, q]); }
    if (here > most) { most = here; const c = pair.getContext('2d')!; c.drawImage(was, 0, 0); c.drawImage(w.canvas, was.width, 0); }
    if (all.length > 400_000) { all.sort((x, y) => y[1] - x[1]); all.length = 200_000; }
  }
  if (lit < n * 100) throw new Error('the pictures are black: nothing was checked');
  all.sort((x, y) => y[1] - x[1]); const of = (k: number): number => all[Math.min(all.length - 1, Math.floor(n * W * H * k))][1];
  return { steps: n, metres, worst: all[0][1], high: of(1e-4), usual: of(1e-2), pair, list: all.slice(0, 10).map(([m, d, q]) => [+m.toFixed(1), d, q]) };
}

/**
 * Does the haze crawl or shimmer while he walks? Each spot is held against the mean of the frame before and the frame after:
 * what moves evenly cancels out, what flickers stays. Counted only inside `where` (x, y, wide, tall as shares of the picture).
 * In steps of 255: the usual spot, and the worst 1 in 100.
 */
export async function shimmer(w: { canvas: HTMLCanvasElement; step(i: number): void; draw(): void }, frames: number, where: readonly [number, number, number, number]): Promise<{ frames: number; usual: number; high: number; light: number; moved: number }> {
  const W = Math.min(240, Math.round(where[2] * w.canvas.width)), H = Math.min(135, Math.round(where[3] * w.canvas.height)), small = document.createElement('canvas'); small.width = W; small.height = H; const ink = small.getContext('2d', { willReadFrequently: true })!; ink.imageSmoothingEnabled = false;
  const [x, y] = where, { width, height } = w.canvas, count = new Uint32Array(1024), last: Float32Array[] = []; let light = 0, n = 0, first: Float32Array | null = null, moved = 0;
  for (let i = 0; i < frames; i++) {
    // real pixels, not averaged ones: averaging would hide the very thing
    w.step(i); w.draw(); ink.drawImage(w.canvas, Math.round(x * width), Math.round(y * height), W, H, 0, 0, W, H);
    const d = ink.getImageData(0, 0, W, H).data, now = new Float32Array(W * H); for (let q = 0; q < W * H; q++) now[q] = d[q * 4] * 0.3 + d[q * 4 + 1] * 0.55 + d[q * 4 + 2] * 0.15;
    if (i === 40) first = now; if (first) { moved = 0; for (let q = 0; q < W * H; q++) moved += Math.abs(now[q] - first[q]) / (W * H); }
    last.push(now); if (last.length > 3) last.shift();
    if (last.length === 3 && i > 40) for (let q = 0; q < W * H; q++) { const v = Math.abs(last[1][q] - (last[0][q] + last[2][q]) / 2); count[Math.min(1023, Math.round(v * 4))]++; light += last[1][q]; n++; }
    await new Promise((r) => requestAnimationFrame(r));
  }
  if (light / n < 20 || light / n > 235) throw new Error(`too dark or too white there to see a flicker (${Math.round(light / n)}): nothing was checked`);
  const of = (share: number): number => { let sum = 0; for (let k = 0; k < 1024; k++) { sum += count[k]; if (sum >= n * share) return k / 4; } return 255; };
  return { frames, usual: of(0.5), high: of(0.99), light: Math.round(light / n), moved: Math.round(moved * 10) / 10 };
}

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
/**
 * What the haze costs, all of it (the march and laying it over a full picture), in ms of the graphics chip. A whole frame is too
 * coarse a scale for tenths of a ms, so the haze alone is drawn `many` times in one go and waited for, beside a plain full-screen
 * fill; the difference in slope between few and many is one haze. Others can only add to it: the quickest of `tries` counts.
 */
export async function hazeCost(renderer: Any, fill: Any, kinds: Record<string, Any>, many = 40, tries = 12): Promise<Record<string, number>> {
  const queue = renderer.backend.device?.queue; if (!queue) throw new Error('WebGPU only: the chip cannot be waited for here');
  // (a pass within a pass is drawn once for each number of a frame: without a new number the march was drawn once and the join 48 times)
  const tick = (): void => renderer._nodes.nodeFrame.update();
  const go = async (pass: Any, n: number): Promise<number> => { let least = Infinity; for (let i = 0; i < tries; i++) { const t = performance.now(); for (let k = 0; k < n; k++) { tick(); pass.updateBefore({ renderer }); } await queue.onSubmittedWorkDone(); least = Math.min(least, performance.now() - t); } return least; };
  // (three gives a picture pass its shader only when another material reads it; these are read by none)
  const one = async (pass: Any): Promise<number> => { const m = pass._quadMesh.material; if (m.fragmentNode !== pass.node) { m.fragmentNode = pass.node; m.needsUpdate = true; } await go(pass, 4); const few = await go(pass, 8); return (await go(pass, 8 + many) - few) / many; };
  const plain = await one(fill), out: Record<string, number> = { plain };
  for (const [name, pass] of Object.entries(kinds)) out[name] = await one(pass) - plain;
  out['plain again'] = await one(fill);
  // the control: twice the steps must cost clearly more, or nothing was drawn
  const { half, whole, twice } = { half: out['16 steps'], whole: out['as it is, 32 steps'], twice: out['64 steps'] };
  if (!(twice > whole * 1.2 && whole > half)) throw new Error(`the steps do not show in the cost, so it was not measured: ${JSON.stringify(out)}`);
  return out;
}

/**
 * A district's switch, thrown while the page runs as it always does: ms from one picture to the next and ms of this thread for
 * each, from the moment it is thrown until the grids have been made again, and how bright the picture is before, after six
 * seconds and at the end.
 */
export async function cut(w: { canvas: HTMLCanvasElement; own: number[]; again(): void; turn(): void; seconds: number }): Promise<{ frames: number; gap: number[]; own: number[]; light: number[] }> {
  const small = document.createElement('canvas'); small.width = 96; small.height = 54; const ink = small.getContext('2d', { willReadFrequently: true })!;
  const bright = (): number => { w.again(); ink.drawImage(w.canvas, 0, 0, 96, 54); const d = ink.getImageData(0, 0, 96, 54).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15; return Math.round((sum / (d.length / 4)) * 10) / 10; };
  const run = (seconds: number): Promise<number[]> => new Promise((done) => { const all: number[] = [], from = performance.now(); let last = 0; const next = (now: number): void => { if (last) all.push(now - last); last = now; if (performance.now() - from < seconds * 1000) requestAnimationFrame(next); else done(all); }; requestAnimationFrame(next); });
  const light = [bright()]; await run(0.5); w.own.length = 0; w.turn(); const a = await run(w.seconds), one = [...w.own]; light.push(bright()); await run(0.3); w.own.length = 0; const b = await run(5); light.push(bright());
  const three = (l: number[]): number[] => { const s = [...l].sort((x, y) => x - y); return [0.5, 0.95, 1].map((q) => Math.round(s[Math.min(s.length - 1, Math.floor(s.length * q))] * 10) / 10); };
  return { frames: a.length + b.length, gap: three([...a, ...b]), own: three([...one, ...w.own]), light };
}
