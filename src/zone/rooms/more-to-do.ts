// More for his hands in the rooms (hands.ts; the first ones are in things-to-do.ts): noodles to pull, a seam to sew, a radio to tune, a bag to hit.
import type { Object3D } from 'three/webgpu';
import { clamp } from '../../core/rng';
import type { Shape, V3 } from '../../look/parts/shape';
import { BLACK, BRASS, DARK, PAPER, RED_WOOD, STEEL, WOOD, between, dyed, p, plain, turned } from '../../look/things/make';
import { STILL, type Hands, type Now } from './hands';

const near = (v: number, to: number, dt: number, k: number): number => v + (to - v) * (1 - Math.exp(-k * dt)), put = (o: Object3D, x: number, y: number, z: number): Object3D => { o.position.set(x, y, z); return o; };
/** a number from 0 to 1 of its own for each k */
const odd = (k: number): number => { const v = Math.sin(k * 12.9898) * 43758.5453; return v - Math.floor(v); };

// ---- noodles: one lump, pulled and folded, and each time there are twice as many
const FOLDS = 6;
export const pulls: Hands = {
  from: [0, 0.4, 0.62], to: [0, 0.1, 0], fov: 38, half: 0.42, keys: 'Pull: left, right, left, and not too fast', glass: 'Slide left and right, and not too fast',
  parts: {
    board: (s) => { s.box([-0.36, 0, -0.16], [0.36, 0.022, 0.16], p('wood-planks', [2.1, 1.8, 1.45], { grime: 0.2 }), { bevel: 0.006 }); turned(s, [0, 0.0222, 0.02], [[0.15, 0], [0.12, 0.0006], [0, 0.0008]], plain([0.6, 0.57, 0.5]), 28); },
    ...Object.fromEntries(Array.from({ length: FOLDS + 1 }, (_, n) => [`dough ${n}`, (s: Shape): void => {
      const many = Math.min(20, 2 ** n), r = (0.027 / Math.sqrt(many)) * (n ? 1.15 : 1), c = plain([0.66, 0.56, 0.36], { wet: 0.35 });
      for (let k = 0; k < many; k++) {
        const a = k * 2.4, out = many > 1 ? 0.034 * Math.sqrt((k + 0.5) / many) : 0;
        s.tube(Array.from({ length: 11 }, (_x, i): V3 => { const u = (i / 10) * 2 - 1, sag = 1 - u * u; return [u, Math.sin(a) * out * (0.5 + sag * 0.5) - sag * (0.028 + 0.02 * odd(k + n * 31)), Math.cos(a) * out * (0.6 + sag * 0.9)]; }), r, c, many > 8 ? 5 : 9, true);
      }
    }])),
  },
  begins() {
    let n = 0, wide = 0.14, last = 0, rest = 1, torn = 0, up = 0, was = 0;
    return {
      get done() { return n >= FOLDS && up >= 1; }, get count() { return `${2 ** n} string${n ? 's' : ''} of 64`; }, word: null,
      get says() { return torn > 1 ? '“Short ones are for soup. Everything is for soup.”' : '“Sixty-four. My father stopped there too, and called it a style.”'; },
      tick(dt, k) {
        rest += dt; if (n >= FOLDS) { up = Math.min(1, up + dt / 0.9); wide = near(wide, 0.3, dt, 6); return null; } wide = near(wide, 0.13, dt, 1.6);
        const d = k.x > 0.5 ? 1 : k.x < -0.5 ? -1 : 0, over = d !== 0 && d !== was; was = d; if (!over || d === last) return null; last = d;
        if (rest < 0.32) { torn++; rest = 0; if (n > 0) n--; return 'rattle'; } rest = 0; n++; wide = 0.31; return n >= FOLDS ? 'coin' : 'slap';
      },
      wise: (): Now => (n < FOLDS && rest > 0.62 ? { ...STILL, x: last > 0 ? -1 : 1 } : { ...STILL, x: last }),
      shows(part, t) { put(part('board'), 0, 0, 0); for (let k = 0; k <= FOLDS; k++) { const o = put(part(`dough ${k}`), 0, 0.12 + up * 0.03 + (wide > 0.2 ? Math.sin(t * 9) * 0.004 : 0), 0.02); o.visible = k === n; o.scale.set(wide, 1, 1); } },
    };
  },
};

// ---- a seam: the cloth runs under the needle while he holds, and he keeps the chalk line there
const SEAM = 1.5, PIECE = 0.06, PIECES = 30, chalk = (z: number): number => Math.sin(z * 5.2) * 0.035 + Math.sin(z * 11.3 + 1) * 0.011;
export const stitches: Hands = {
  from: [0, 0.3, 0.36], to: [0, 0.03, 0.01], fov: 38, half: 0.21, keys: 'Hold, and keep the line under the needle', glass: 'Hold, and keep the line in place', holds: true,
  parts: {
    machine: (s) => {
      const b = plain([0.02, 0.02, 0.024], { wet: 0.8 }); s.box([-0.2, 0, -0.1], [0.2, 0.012, 0.09], WOOD, { bevel: 0.004 }); s.box([-0.04, 0.012, -0.03], [0.04, 0.0135, 0.03], STEEL);
      s.box([0.12, 0.012, -0.075], [0.18, 0.15, -0.015], b, { bevel: 0.012 }); s.box([-0.045, 0.13, -0.07], [0.18, 0.18, -0.02], b, { bevel: 0.014 }); s.box([-0.03, 0.085, -0.066], [0.03, 0.14, -0.024], b, { bevel: 0.01 }); s.tube([[0.18, 0.155, -0.045], [0.196, 0.155, -0.045]], 0.036, BRASS, 24, true); s.box([0.02, 0.15, -0.0195], [0.1, 0.162, -0.0185], BRASS);
    },
    needle: (s) => { s.tube([[0, 0, 0], [0, 0.07, 0]], 0.0016, STEEL, 6); s.box([-0.012, 0.012, -0.012], [0.012, 0.016, 0.012], STEEL); },
    /* (in short pieces: only those that lie on the table are seen) */ ...Object.fromEntries(Array.from({ length: PIECES }, (_, i) => [`cloth ${i}`, (s: Shape): void => {
      const z0 = i * PIECE; s.box([-0.1, 0, 0], [0.1, 0.004, PIECE], dyed([0.07, 0.12, 0.26], { wet: 0.05 }), { skip: 'zZ' });
      for (let z = 0.004; z < PIECE - 0.012; z += 0.02) { const x = chalk(z0 + z), far = chalk(z0 + z + 0.012); s.quad([far - 0.0022, 0.0046, z + 0.012], [far + 0.0022, 0.0046, z + 0.012], [x + 0.0022, 0.0046, z], [x - 0.0022, 0.0046, z], plain([0.72, 0.7, 0.62])); }
    }])),
  },
  begins() {
    let z = 0, x = -chalk(0), vx = 0, off = 0, n = 0;
    return {
      get done() { return z >= SEAM; }, get count() { return `Seam ${Math.round(Math.min(1, z / SEAM) * 100)} of 100`; }, word: 'Sew', get far() { return Math.min(1, z / SEAM); },
      get says() { const m = off / Math.max(1, n); return m < 0.007 ? '“Straight. Now I must find something else to say about you.”' : m < 0.018 ? '“It will hold. Nobody looks at the inside of a sleeve.”' : '“We will call it a fold. Folds cost more.”'; },
      tick(dt, k) {
        const was = z; vx = near(vx, k.held ? k.x * 0.17 : 0, dt, 9); x = clamp(x + vx * dt, -0.07, 0.07); if (!k.held || z >= SEAM) return null;
        z = Math.min(SEAM, z + dt * 0.105); off += Math.abs(x + chalk(z)); n++; return z >= SEAM ? 'coin' : Math.floor(was * 14) < Math.floor(z * 14) ? 'click' : null;
      },
      wise: (): Now => (z < SEAM ? { ...STILL, held: true, x: clamp(-(x + chalk(z + 0.02)) * 40, -1, 1) } : STILL),
      /* (it comes from him, and goes away behind the needle) */ shows(part, t) { put(part('machine'), 0, 0, 0); put(part('needle'), 0, 0.022 + (z > 0 && z < SEAM ? Math.abs(Math.sin(t * 22)) * 0.012 : 0), 0); for (let i = 0; i < PIECES; i++) { const at = i * PIECE - z, o = put(part(`cloth ${i}`), x, 0.0142, at); o.visible = at > -0.42 && at < 0.2; } },
    };
  },
};

// ---- a radio: three voices in the hiss, and a green eye that closes on each
export const tunes: Hands = {
  from: [0, 0.3, 0.6], to: [0, 0.14, 0], fov: 38, half: 0.28, keys: 'Turn until the green eye closes, and wait', glass: 'Slide till the green eye closes, wait',
  parts: {
    set: (s) => {
      s.box([-0.2, 0, -0.09], [0.2, 0.25, 0.07], RED_WOOD, { bevel: 0.012 }); s.box([-0.18, 0.145, 0.07], [0.18, 0.225, 0.074], plain([0.5, 0.36, 0.13], { glow: 0.25 })); for (let i = 0; i <= 16; i++) s.box([-0.16 + i * 0.02 - 0.0008, 0.155, 0.074], [-0.16 + i * 0.02 + 0.0008, i % 4 ? 0.166 : 0.176, 0.0748], BLACK);
      for (let i = 0; i < 9; i++) s.box([-0.17, 0.03 + i * 0.0105, 0.07], [0.02, 0.0345 + i * 0.0105, 0.0745], dyed([0.26, 0.17, 0.08])); s.tube([[0.055, 0.115, 0.066], [0.055, 0.115, 0.076]], 0.021, BLACK, 24, true);
    },
    needle: (s) => { s.box([-0.0014, 0, 0], [0.0014, 0.066, 0.003], plain([0.75, 0.05, 0.03], { glow: 0.3 })); },
    knob: (s) => { s.tube([[0, 0, 0], [0, 0, 0.026]], 0.034, BLACK, 28, true); s.box([-0.002, 0.012, 0.026], [0.002, 0.031, 0.0275], PAPER); s.tube([[0, 0, 0.026], [0, 0, 0.0275]], 0.012, BRASS, 20, true); },
    eye: (s) => { const g = plain([0.1, 1, 0.35], { glow: 0.95 }); for (const k of [-1, 1]) s.quad([-0.018 * k, 0.009 * k, 0], [-0.0005 * k, 0.0003 * k, 0], [0.0005 * k, 0.0003 * k, 0], [0.018 * k, 0.009 * k, 0], g); },
  },
  begins(r) {
    const all = [between(r, 0.12, 0.3), between(r, 0.42, 0.6), between(r, 0.72, 0.92)]; if (r() < 0.5) all.reverse(); let i = 0, at = 0.5, v = 0, still = 0, beat = 0; const off = (): number => (i > 2 ? 0 : Math.abs(at - all[i]!));
    return {
      get done() { return i > 2; }, get count() { return `Voices ${Math.min(i, 3)} of 3`; }, word: null, says: '“That one is the weather. That one is the horses. And that one asks every night whether anybody is there.”',
      tick(dt, n) { v = near(v, n.x * 0.24, dt, 10); at = clamp(at + v * dt, 0, 1); const d = off(); still = d < 0.02 ? still + dt : 0; if (i < 3 && still > 0.9) { i++; still = 0; return i > 2 ? 'coin' : 'box_has'; } beat += dt; if (beat > 0.28 + d * 1.6) { beat = 0; return 'click'; } return null; },
      wise: (): Now => (i < 3 ? { ...STILL, x: clamp((all[i]! - at) * 12, -1, 1) } : STILL),
      shows(part, t) { put(part('set'), 0, 0, 0); put(part('needle'), -0.16 + at * 0.32, 0.15, 0.0755); put(part('knob'), 0.13, 0.075, 0.07).rotation.z = -(at - 0.5) * 9; const d = off(); put(part('eye'), 0.055, 0.115, 0.0765).scale.set(1, clamp(0.08 + d * 9 + Math.sin(t * 23) * 0.05 * Math.min(1, d * 20), 0.05, 2), 1); },
    };
  },
};

// ---- the bag: it swings away and comes back, and he hits it when it does
const HITS = 8, BEAT = 1.15;
export const boxes: Hands = {
  from: [0.35, -0.3, 1.6], to: [0, -0.44, 0], fov: 46, half: 0.55, keys: 'Hit the bag each time it comes back', glass: 'Hit the bag each time it comes back',
  parts: {
    bag: (s) => {
      const c = dyed([0.2, 0.06, 0.035], { wet: 0.3 }), seam = dyed([0.09, 0.03, 0.02]); turned(s, [0, -0.95, 0], [[0, 0], [0.13, 0.008], [0.155, 0.04], [0.16, 0.4], [0.15, 0.66], [0.12, 0.7], [0, 0.705]], c, 24); for (const y of [-0.78, -0.42]) turned(s, [0, y, 0], [[0.1615, 0], [0.1625, 0.02], [0.16, 0.04]], seam, 24);
      for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.4; s.tube([[Math.cos(a) * 0.11, -0.25, Math.sin(a) * 0.11], [0, -0.05, 0]], 0.006, STEEL, 5); } s.tube([[0, -0.05, 0], [0, 0.02, 0]], 0.008, STEEL, 5);
    },
    hook: (s) => { s.box([-0.04, 0, -0.04], [0.04, 0.06, 0.04], DARK, { bevel: 0.006 }); s.tube([[0, 0.05, 0], [0, 0.42, 0]], 0.02, DARK, 8, true); },
    mark: (s) => { turned(s, [0, 0, 0], [[0.05, 0], [0.048, 0.002], [0.038, 0.002], [0.036, 0]], plain([1, 0.62, 0.2], { glow: 0.7 }), 28); },
  },
  begins() {
    let t = 0, n = 0, miss = 0, amp = 0.16, last = -1, hit = 9; const phase = (): number => (t % BEAT) / BEAT, back = (): number => Math.min(phase(), 1 - phase()), round = (): number => Math.floor(t / BEAT + 0.5);
    return {
      get done() { return n >= HITS; }, get count() { return `Blows ${n} of ${HITS}`; }, word: 'Hit', get says() { return miss > 3 ? '“You hit where it was. Hit where it is going to be sorry.”' : '“Good. It has never hit back, do not get used to that.”'; },
      tick(dt, k) {
        t += dt; hit += dt; amp = near(amp, 0.16, dt, 0.5); if (!k.press || n >= HITS) return null; if (back() >= 0.17 || round() === last) { miss++; return 'swish'; }
        last = round(); n++; amp = 0.42; hit = 0; return n >= HITS ? 'coin' : 'hit_armor';
      },
      wise: (): Now => (back() < 0.06 && round() !== last && t > 0.5 && n < HITS ? { ...STILL, press: true, held: true } : STILL),
      /* (at the start of each beat it hangs nearest to him) */ shows(part) {
        put(part('hook'), 0, 0.02, 0); put(part('bag'), 0, 0, 0).rotation.set(-Math.cos(phase() * Math.PI * 2) * amp * 0.5 + (hit < 0.2 ? 0.1 : 0), 0, Math.sin(t * 1.3) * 0.02); const m = put(part('mark'), 0, -0.55, 0.26); m.rotation.x = Math.PI / 2; m.visible = back() < 0.17;
      },
    };
  },
};

// ---- three sticks of incense, one after the other to the flame, with a steady hand
const FLAME = [0.13, 0.2] as const;
export const sticks: Hands = {
  from: [0, 0.32, 0.62], to: [0.01, 0.15, 0], fov: 38, half: 0.27, keys: 'Hold the tip in the flame until it glows', glass: 'Slide the tip into the flame, and wait', back: true,
  parts: {
    bowl: (s) => { turned(s, [-0.12, 0, 0], [[0.03, 0], [0.036, 0.012], [0.07, 0.03], [0.078, 0.075], [0.084, 0.08], [0.076, 0.08], [0.07, 0.07], [0, 0.071]], BRASS, 28); turned(s, [-0.12, 0.0715, 0], [[0.069, 0], [0, 0.004]], dyed([0.3, 0.28, 0.25]), 24); },
    candle: (s) => { const [x, y] = FLAME; turned(s, [x, 0, 0], [[0.04, 0], [0.038, 0.006], [0.012, 0.012], [0.012, 0.03], [0.03, 0.036], [0, 0.037]], BRASS, 24); s.tube([[x, 0.036, 0], [x, y - 0.03, 0]], 0.014, dyed([0.42, 0.03, 0.02], { wet: 0.5 }), 14, true); s.tube([[x, y - 0.032, 0], [x, y - 0.018, 0]], 0.0012, BLACK, 5); },
    flame: (s) => { turned(s, [0, -0.02, 0], [[0, 0], [0.006, 0.008], [0.0075, 0.016], [0.004, 0.032], [0, 0.046]], plain([1, 0.7, 0.28], { glow: 1 }), 14); },
    ...Object.fromEntries([0, 1, 2].flatMap((i): [string, (s: Shape) => void][] => [[`stick ${i}`, (s) => { s.tube([[0, 0, 0], [0, -0.06, 0.012], [0, -0.13, 0.03]], 0.0034, dyed([0.62, 0.42, 0.2]), 7, true); s.tube([[0, -0.13, 0.03], [0, -0.17, 0.041]], 0.002, dyed([0.6, 0.06, 0.03]), 6, true); }], [`tip ${i}`, (s) => { s.tube([[0, 0.001, 0], [0, -0.007, 0.0014]], 0.0044, plain([1, 0.25, 0.05], { glow: 1 }), 8, true); }]])),
  },
  begins(r) {
    let i = 0, x = 0, y = 0.28, vx = 0, vy = 0, warm = 0, goes = 0, t = 0; const seed = r() * 9, shake = (): [number, number] => [Math.sin(t * 2.3 + seed) * 0.007, Math.sin(t * 3.1 + seed * 2) * 0.005], off = (): number => { const [a, b] = shake(); return Math.hypot(x + a - FLAME[0], y + b - FLAME[1]); };
    const home = (k: number): [number, number] => [-0.12 + (k - 1) * 0.026, 0.21 - Math.abs(k - 1) * 0.008];
    return {
      get done() { return i > 2; }, get count() { return `Sticks ${Math.min(i, 3)} of 3`; }, word: null, says: '“One for them, one for you, one for whoever is listening.”',
      tick(dt, n) {
        t += dt; if (i > 2) return null; if (goes > 0) { goes += dt / 0.8; if (goes < 1) return null; goes = 0; warm = 0; x = 0; y = 0.28; vx = vy = 0; i++; return i > 2 ? 'coin' : 'plank'; }
        vx = near(vx, n.x * 0.2, dt, 7); vy = near(vy, n.y * 0.2, dt, 7); x = clamp(x + vx * dt, -0.2, 0.22); y = clamp(y + vy * dt, 0.17, 0.32); warm = off() < 0.017 ? warm + dt : Math.max(0, warm - dt * 0.5); if (warm > 1) { goes = 0.001; return 'flame_burst'; } return null;
      },
      wise: (): Now => (i > 2 || goes > 0 ? STILL : { ...STILL, x: clamp((FLAME[0] - x) * 14, -1, 1), y: clamp((FLAME[1] - y) * 14, -1, 1) }),
      shows(part, now) {
        put(part('bowl'), 0, 0, 0); put(part('candle'), 0, 0, 0); put(part('flame'), FLAME[0], FLAME[1], 0).scale.set(1, 1 + Math.sin(now * 11) * 0.08 + Math.sin(now * 17.3) * 0.05, 1);
        for (let k = 0; k < 3; k++) { const [hx, hy] = home(k), [sx, sy] = shake(), u = k < i ? 1 : k === i ? Math.min(1, goes) : 0, a = k === i ? x + sx : 0, b = k === i ? y + sy : 0.2, lit = k < i || (k === i && (goes > 0 || warm > 0.35)), px = k <= i ? a + (hx - a) * u : 0.22, py = k <= i ? b + (hy - b) * u : 0.17, st = put(part(`stick ${k}`), px, py, 0.01), tip = put(part(`tip ${k}`), px, py, 0.01); st.visible = k <= i; tip.visible = lit && k <= i; }
      },
    };
  },
};

// ---- a pigeon that eats only from a slow hand: he keeps the seed under its beak
const PECKS = 5;
export const feeds: Hands = {
  from: [0, 0.3, 0.72], to: [0, 0.11, 0], fov: 40, half: 0.36, keys: 'Keep the seed under its beak, and be slow', glass: 'Slide slowly: the seed under its beak',
  parts: {
    shelf: (s) => { s.box([-0.34, -0.02, -0.16], [0.34, 0, 0.16], p('wood-planks', [1.4, 1.2, 1], { grime: 0.6 }), { bevel: 0.006 }); for (let k = 0; k < 40; k++) s.tube([[odd(k) * 0.62 - 0.31, 0.002, odd(k + 50) * 0.28 - 0.14], [odd(k) * 0.62 - 0.305, 0.0035, odd(k + 50) * 0.28 - 0.137]], 0.0028, dyed([0.5, 0.36, 0.12]), 5, true); },
    bird: (s) => {
      const c = dyed([0.26, 0.28, 0.33]), neck = dyed([0.05, 0.2, 0.15], { wet: 0.6 }), leg = dyed([0.5, 0.12, 0.08]); for (const x of [-0.018, 0.018]) s.tube([[x, 0, 0.004], [x, 0.045, -0.004]], 0.0035, leg, 6);
      s.tube([[0, 0.075, -0.075], [0, 0.082, -0.03], [0, 0.088, 0.02], [0, 0.096, 0.045]], 0.045, c, 18, true); turned(s, [0, 0.055, -0.01], [[0, -0.02], [0.044, -0.004], [0.055, 0.025], [0.046, 0.058], [0, 0.074]], c, 20); s.box([-0.026, 0.07, -0.17], [0.026, 0.082, -0.06], dyed([0.12, 0.13, 0.16]), { bevel: 0.005 });
      for (const x of [-1, 1]) s.box([x * 0.05 - 0.006, 0.055, -0.11], [x * 0.05 + 0.006, 0.105, 0.025], dyed([0.17, 0.18, 0.22]), { bevel: 0.006 }); s.tube([[0, 0.1, 0.035], [0, 0.128, 0.05]], 0.03, neck, 16, true);
    },
    head: (s) => { turned(s, [0, -0.02, 0], [[0, 0], [0.022, 0.006], [0.026, 0.02], [0.018, 0.036], [0, 0.042]], dyed([0.2, 0.22, 0.27]), 16); s.tube([[0, 0.002, 0.02], [0, -0.005, 0.043]], 0.0045, dyed([0.42, 0.34, 0.26]), 8, true); for (const x of [-1, 1]) s.box([x * 0.0245 - 0.002, 0.002, 0.004], [x * 0.0245 + 0.002, 0.009, 0.011], plain([0.9, 0.32, 0.05], { wet: 1 })); },
    scoop: (s) => { turned(s, [0, 0, 0], [[0.03, 0], [0.036, 0.004], [0.042, 0.018], [0.039, 0.018], [0.033, 0.008], [0, 0.0085]], WOOD, 24); s.tube([[0, 0.01, 0.038], [0, 0.03, 0.15]], 0.008, WOOD, 10, true); for (let k = 0; k < 26; k++) { const a = k * 2.4, d = 0.027 * Math.sqrt(k / 26); s.tube([[Math.cos(a) * d, 0.011, Math.sin(a) * d], [Math.cos(a) * d + 0.004, 0.0125, Math.sin(a) * d]], 0.003, dyed([0.56, 0.4, 0.14]), 5, true); } },
  },
  begins(r) {
    const seed = r() * 9; let t = 0, /* (out of its reach: it doesn't come to a hand that does nothing) */ x = 0.27, v = 0, near2 = 0, n = 0, peck = 0, scared = 0, last = Infinity; const bird = (): number => Math.sin(t * 0.47 + seed) * 0.16 + Math.sin(t * 0.9 + seed * 2) * 0.05;
    return {
      get done() { return n >= PECKS; }, get count() { return scared > 0 ? 'Too fast. She waits' : `Seeds ${n} of ${PECKS}`; }, word: null, says: '“She has never done that with me. I bring her every day.”',
      tick(dt, k) {
        t += dt * (scared > 0 ? 0.2 : 1); v = near(v, k.x * 0.34, dt, 6); x = clamp(x + v * dt, -0.27, 0.27); peck = Math.max(0, peck - dt / 0.45); if (scared > 0) { scared -= dt; return null; }
        const d = Math.abs(x - bird()); if (d < 0.1 && Math.abs(v) > 0.26) { scared = 1.3; near2 = 0; return 'wings'; } near2 = d < 0.045 ? near2 + dt : 0; if (near2 > 1.1 && n < PECKS) { near2 = 0.2; n++; peck = 1; return n >= PECKS ? 'coin' : 'table_tap'; } return null;
      },
      wise: (): Now => (n < PECKS ? { ...STILL, x: clamp((bird() - x) * 9, -0.62, 0.62) } : STILL),
      shows(part, now) {
        // She dips while the scoop is steady, touches the grain on the
        // sound tick and rises again even after the fifth tick ends play.
        const b = bird(), up = scared > 0 ? Math.abs(Math.sin(scared * 9)) * 0.03 : 0;
        const reach = clamp((near2-.87)/.23,0,1);
        if(n>=PECKS) last=Math.min(last,now);
        const height = n>=PECKS ? Math.max(0,1-(now-last)/.34) : Math.max(peck,reach);
        const bow = height*height*(3-2*height);
        put(part('shelf'), 0, 0, 0);
        put(part('bird'), b, up, -0.045).rotation.x = bow * 0.35;
        put(part('head'), b + Math.sin(now * 1.7) * 0.004, 0.148 + up - bow * 0.085, 0.014 + bow * 0.045).rotation.x = bow * 0.8;
        put(part('scoop'), x, 0.012, 0.055);
      },
    };
  },
};
