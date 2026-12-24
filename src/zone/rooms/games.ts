// Second and third things for his hands (hands.ts), for the kinds of rooms the city has most of: so that the third teahouse is not the first one over again.
// Which room has which: `game` in its line, or by its name (kinds.ts). Teahouse: a tray, three lids. Clinic: a lamp to hold, medicine to grind. Store: a false weight, crates on a hook. Den: a marked tile.
import type { Object3D } from 'three/webgpu';
import { clamp } from '../../core/rng';
import type { Shape, V3 } from '../../look/parts/shape';
import { BLACK, BRASS, CHINA, DARK, PAPER, RED_WOOD, STEEL, WOOD, between, bowl, dye, dyed, p, plain, turned } from '../../look/things/make';
import { STILL, type Hands, type Now } from './hands';

const near = (v: number, to: number, dt: number, k: number): number => v + (to - v) * (1 - Math.exp(-k * dt)), put = (o: Object3D, x: number, y: number, z: number): Object3D => { o.position.set(x, y, z); return o; };
/** the stick as steps: one when it goes over, another each 0.36 s while it stays there */
class Steps { private was = 0; private t = 0; by(v: number, dt: number): number { const d = v > 0.5 ? 1 : v < -0.5 ? -1 : 0; this.t = d === this.was ? this.t + dt : 0; const go = d !== 0 && (d !== this.was || this.t > 0.36); if (go) this.t = 0; this.was = d; return go ? d : 0; } }
const TEA = plain([0.3, 0.1, 0.015], { wet: 1 }), TABLE = p('wood-planks', [1.5, 1.2, 0.95], { grime: 0.4 });

// ---- twenty steps with a full tray: it wants to tip, and he leans against it
const PACES = 20, TIPS = 0.3;
export const tray: Hands = {
  from: [0, 0.34, 0.72], to: [0, 0.1, 0], fov: 38, half: 0.36, keys: 'Lean against it: keep the tray level', glass: 'Slide against the tilt: keep it level',
  parts: {
    tray: (s) => { s.box([-0.2, 0, -0.11], [0.2, 0.01, 0.11], RED_WOOD, { bevel: 0.004 }); for (const z of [-0.106, 0.106]) s.box([-0.2, 0.01, z - 0.005], [0.2, 0.026, z + 0.005], RED_WOOD, { bevel: 0.003 }); for (const x of [-0.195, 0.195]) s.box([x - 0.005, 0.01, -0.11], [x + 0.005, 0.04, 0.11], RED_WOOD, { bevel: 0.003 }); for (const [x, z] of [[-0.12, 0.02], [0, -0.03], [0.12, 0.02]] as const) bowl(s, [x, 0.01, z], 0.038, 0.045, CHINA, CHINA, 24); },
    ...Object.fromEntries([0, 1, 2].map((i) => [`tea ${i}`, (s: Shape): void => { turned(s, [0, 0, 0], [[0.034, 0], [0, 0.0006]], TEA, 24); }])),
    // (his own blue sleeves, and a thumb over each edge)
    hands: (s) => { const skin = dyed([0.3, 0.17, 0.1]), blue = dyed([0.025, 0.045, 0.11]); for (const x of [-1, 1]) { s.tube([[x * 0.205, -0.014, 0], [x * 0.215, -0.016, 0.045], [x * 0.222, -0.026, 0.085]], 0.0135, skin, 12, true); s.tube([[x * 0.206, 0.014, 0.022], [x * 0.216, 0.002, 0.045]], 0.0075, skin, 9, true); /* (on past the lens, so that nobody ever sees where they end) */ s.tube([[x * 0.22, -0.024, 0.075], [x * 0.238, -0.03, 0.2], [x * 0.262, -0.036, 0.34]], 0.024, blue, 14, true); s.tube([[x * 0.255, -0.036, 0.3], [x * 0.3, -0.05, 0.6], [x * 0.36, -0.12, 1], [x * 0.42, -0.22, 1.5]], 0.032, blue, 14, true); /* (a hand on each end: four fingers under it, the thumb over the rim) */ s.tube([[x * 0.212, -0.004, -0.018], [x * 0.22, -0.006, 0.03], [x * 0.222, -0.016, 0.07]], 0.019, skin, 14, true); for (let k = 0; k < 4; k++) s.tube([[x * 0.224, 0.004, -0.034 + k * 0.0165], [x * 0.216, -0.013, -0.036 + k * 0.0165], [x * 0.19, -0.013, -0.036 + k * 0.0165]], 0.0082, skin, 10, true); s.tube([[x * 0.222, 0.008, 0.036], [x * 0.214, 0.036, 0.018], [x * 0.196, 0.046, 0.004], [x * 0.185, 0.04, -0.002]], 0.0085, skin, 10, true); s.tube([[x * 0.2195, -0.023, 0.072], [x * 0.222, -0.027, 0.086]], 0.0255, dyed([0.3, 0.02, 0.02]), 14, true); } },
  },
  begins(r) {
    let a = 0.02 * (r() < 0.5 ? -1 : 1), v = 0, t = r() * 20, gone = 0, spilt = 0, wait = 0, still = 2.6;
    return {
      get done() { return gone >= PACES; }, get count() { return wait > 0 ? 'Spilt. She fills them again' : `Steps ${Math.floor(gone)} of ${PACES}`; }, word: null, get says() { return spilt ? '“The floor has had its cup. Now the guests.”' : '“Not a drop. You can start on the night shift.”'; },
      tick(dt, n) {
        /* (he takes the first step when his hand moves, or when he has read what to do) */ if (still > 0) { still = Math.abs(n.x) > 0.2 ? 0 : still - dt; return null; } t += dt; if (gone >= PACES) return null; if (wait > 0) { wait -= dt; a = near(a, 0, dt, 6); v = 0; return null; }
        /* (it stands on one hand and wants over; and every step gives it a push) */ v += (a * 5 + Math.sin(t * 1.9) * 0.22 + Math.sin(t * 3.7 + 1) * 0.16 - n.x * 1.9 - v * 1.4) * dt; a += v * dt; const was = Math.floor(gone); if (Math.abs(a) > TIPS) { spilt++; wait = 1.3; gone = Math.max(0, gone - 6); return 'splash'; }
        gone = Math.min(PACES, gone + dt * 1.7 * (Math.abs(a) < 0.17 ? 1 : 0.35)); return gone >= PACES ? 'coin' : Math.floor(gone) !== was && Math.floor(gone) % 4 === 0 ? 'step_wood' : null;
      },
      wise: (): Now => (gone < PACES ? { ...STILL, x: clamp(a * 7 + v * 2.4, -1, 1) } : STILL),
      shows(part) {
        const step = Math.sin(t * 5.4), up = 0.085 + (gone < PACES && wait <= 0 ? Math.abs(step) * 0.006 : 0), side = wait > 0 ? 0 : step * 0.008; put(part('tray'), side, up, 0).rotation.z = -a; put(part('hands'), side, up, 0).rotation.z = -a * 0.6;
        // (the tea stays level while the cup tips: that is how one sees it)
        for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.12, z = i === 1 ? -0.03 : 0.02, o = put(part(`tea ${i}`), side + x * Math.cos(a) + 0.042 * Math.sin(a), up - x * Math.sin(a) + 0.042 * Math.cos(a), z); o.rotation.z = -a * 0.35; o.visible = wait <= 0; }
      },
    };
  },
};

// ---- three cups upside down, a coin under one of them: she is quick
const GAP = 0.17;
export const lids: Hands = {
  from: [0, 0.42, 0.74], to: [0, 0.05, 0], fov: 38, half: 0.34, keys: 'Watch the cup with the coin', glass: 'Watch the cup with the coin',
  parts: {
    cloth: (s) => { s.box([-0.3, 0, -0.13], [0.3, 0.004, 0.15], dyed([0.05, 0.13, 0.1]), { bevel: 0.002 }); },
    coin: (s) => { turned(s, [0, 0, 0], [[0.022, 0], [0.022, 0.003], [0.017, 0.0034], [0, 0.0034]], BRASS, 24); },
    ...Object.fromEntries([0, 1, 2].map((i) => [`cup ${i}`, (s: Shape): void => { turned(s, [0, 0, 0], [[0.044, 0], [0.046, 0.004], [0.042, 0.03], [0.028, 0.052], [0.019, 0.054], [0.019, 0.062], [0, 0.061]], CHINA, 28); turned(s, [0, 0.022, 0], [[0.0445, 0], [0.0438, 0.004]], dyed([0.04, 0.1, 0.34], { wet: 0.4 }), 28); }])),
    mark: (s) => { s.tube([[-0.03, 0, 0], [0.03, 0, 0]], 0.0035, plain([1, 0.72, 0.3], { glow: 0.9 }), 8, true); },
  },
  begins(r) {
    /** where each cup stands (0 to 2), and the swaps of a turn */ const stands = [0, 1, 2]; let coin = Math.floor(r() * 3), turn = 0, k = 0, u = 0, t = 0, phase: 'show' | 'swap' | 'ask' | 'open' = 'show', at = 1, right = false, wrong = 0, moved = 0, pair: [number, number] = [0, 1], raised = 0; const steps = new Steps();
    const swaps = (): number => 3 + turn, quick = (): number => 0.62 - turn * 0.12, picks = (): void => { const a = Math.floor(r() * 3), b = (a + 1 + Math.floor(r() * 2)) % 3; pair = [a, b]; u = 0; }, under = (): number => stands.indexOf(at);
    return {
      get done() { return turn > 2; }, get count() { return phase === 'ask' ? 'Where is it?' : `Found ${Math.min(turn, 3)} of 3`; }, get word() { return phase === 'ask' ? 'Lift this one' : 'Watch'; }, get says() { return wrong ? '“Everybody watches my hands. Watch the cup.”' : '“Three of three. You have washed dishes with worse people than me.”'; },
      tick(dt, n) {
        t += dt; moved += dt; if (turn > 2) return null;
        if (phase === 'show') { raised = near(raised, t < 1.1 ? 1 : 0, dt, 9); if (t > 1.6) { phase = 'swap'; k = 0; picks(); } return null; }
        if (phase === 'swap') { u += dt / quick(); if (u < 1) return null; const [a, b] = pair, i = stands.indexOf(a), j = stands.indexOf(b); stands[i] = b; stands[j] = a; if (++k < swaps()) { picks(); return 'table_tap'; } phase = 'ask'; u = 0; moved = 0; return 'table_tap'; }
        if (phase === 'ask') { const d = steps.by(n.x, dt); if (d) { at = clamp(at + d, 0, 2); moved = 0; } if (!n.press) return null; right = under() === coin; phase = 'open'; t = 0; if (!right) wrong++; return right ? 'pickup' : 'rattle'; }
        raised = near(raised, t < 1 ? 1 : 0, dt, 9); if (t < 1.5) return null; if (right) turn++; if (turn > 2) return 'coin'; coin = Math.floor(r() * 3); phase = 'show'; t = 0; return null;
      },
      wise(): Now { if (phase !== 'ask' || moved < 0.15) return STILL; const to = stands[coin]!; return at === to ? { ...STILL, press: true, held: true } : { ...STILL, x: Math.sign(to - at) }; },
      shows(part) {
        const e = u * u * (3 - 2 * u), x = (i: number): [number, number] => { const s = stands[i]!, [a, b] = pair; if (phase !== 'swap' || (s !== a && s !== b)) return [(s - 1) * GAP, 0.01]; const to = s === a ? b : a; return [(s + (to - s) * e - 1) * GAP, 0.01 + Math.sin(e * Math.PI) * 0.07 * (s === a ? 1 : -1)]; };
        put(part('cloth'), 0, 0, 0); for (let i = 0; i < 3; i++) { const [cx, cz] = x(i), up = phase === 'show' ? i === coin : phase === 'open' && (i === coin || i === under()); put(part(`cup ${i}`), cx, 0.004 + (up ? raised * 0.075 : 0), cz - (up ? raised * 0.03 : 0)).rotation.x = up ? -raised * 0.5 : 0; }
        const [cx, cz] = x(coin); put(part('coin'), cx, 0.0045, cz); const m = put(part('mark'), (at - 1) * GAP, 0.007, 0.095); m.visible = phase === 'ask';
      },
    };
  },
};

// ---- she sews up a sleeve and the arm in it, by the lamp he holds: where it is dark she waits
const STITCHES = 14, along = (k: number): [number, number] => { const u = k / (STITCHES - 1); return [-0.17 + u * 0.34, 0.022 - u * 0.036 + Math.sin(u * 7) * 0.009]; };
export const lamp: Hands = {
  from: [0, 0.44, 0.52], to: [0, 0.03, 0], fov: 38, half: 0.3, keys: 'Hold the light where her needle is', glass: 'Slide: the light goes with her needle', back: true,
  parts: {
// (a bare arm on a sheet, its sleeve pushed up, the hand open; and on it the cut that she still has to close)
    cloth: (s) => {
      const skin = dyed([0.46, 0.27, 0.17], { grime: 0.15 }), sleeve = dyed([0.09, 0.13, 0.22]); s.box([-0.3, -0.01, -0.13], [0.36, 0, 0.13], dyed([0.42, 0.4, 0.34], { grime: 0.2 }), { bevel: 0.004 });
      // (from the elbow to the knuckles in many thin rings, so that it tapers; its upper side lies level, and the cut runs along it)
      const thick = (x: number): number => (x < 0.02 ? 0.043 - (x + 0.3) * 0.012 : x < 0.17 ? 0.0392 - (x - 0.02) * 0.092 : x < 0.205 ? 0.0254 + (x - 0.17) * 0.12 : 0.0296 - (x - 0.205) * 0.17), mid = (x: number): V3 => [x, 0.0415 - thick(x), 0.022 - ((x + 0.17) / 0.34) * 0.036];
      for (let x = -0.3; x < 0.238; x += 0.012) s.tube([mid(x), mid(x + 0.014)], thick(x), skin, 20, true); for (const z of [-0.013, 0.011]) s.tube([[0.18, 0.017, -0.017 + z * 0.5], [0.212, 0.018, -0.02 + z], [0.235, 0.017, -0.02 + z]], 0.0165, skin, 14, true);
      s.tube([[-0.3, 0.002, 0.034], [-0.25, 0.002, 0.031], [-0.215, 0.002, 0.028]], 0.052, sleeve, 20, true); s.tube([[-0.222, 0.002, 0.029], [-0.205, 0.002, 0.0275]], 0.057, sleeve, 20, true);
      for (const [z, long, up] of [[-0.052, 0.062, 0.012], [-0.034, 0.078, 0.017], [-0.016, 0.074, 0.017], [0.001, 0.054, 0.012]] as const) s.tube([[0.225, 0.014, z * 0.8 - 0.004], [0.225 + long * 0.55, 0.014 + up, z], [0.225 + long, 0.011, z * 1.12]], 0.0092, skin, 10, true); s.tube([[0.195, 0.014, 0.004], [0.225, 0.02, 0.026], [0.252, 0.014, 0.034]], 0.0102, skin, 10, true);
      for (let k = 0; k + 1 < STITCHES * 2; k++) { const [a, b] = along(k / 2), [c, d] = along((k + 1) / 2), w = 0.0012 + Math.sin(((k + 0.5) / (STITCHES * 2 - 1)) * Math.PI) * 0.0036; s.tube([[a, 0.0412 - w, b], [c, 0.0412 - w, d]], w + 0.0016, dyed([0.34, 0.075, 0.055], { wet: 0.2 }), 10, true); s.tube([[a, 0.0434 - w, b], [c, 0.0434 - w, d]], w, dyed([0.1, 0.002, 0.003], { wet: 0.9 }), 10, true); }
    },
    ...Object.fromEntries(Array.from({ length: STITCHES }, (_, i) => [`stitch ${i}`, (s: Shape): void => { s.tube([[-0.004, 0, -0.011], [0, 0.003, 0], [0.004, 0, 0.011]], 0.0019, plain([0.85, 0.8, 0.68]), 6, true); }])),
// (her hand holds it: she sits across from him, so her arm comes in over the far edge)
    needle: (s) => {
      const skin = dyed([0.5, 0.3, 0.2]), white = dyed([0.34, 0.42, 0.42]); s.tube([[0, 0, 0], [0.01, 0.022, -0.01], [0.028, 0.038, -0.03]], 0.0021, plain([0.72, 0.75, 0.8], { wet: 0.8 }), 8, true); s.tube([[0.028, 0.038, -0.03], [0.012, 0.012, -0.006], [-0.02, 0.0, 0.03]], 0.0009, plain([0.85, 0.8, 0.68]), 5);
      s.tube([[0.05, 0.064, -0.078], [0.058, 0.074, -0.108], [0.066, 0.086, -0.15]], 0.0185, skin, 16, true); s.tube([[0.066, 0.064, -0.082], [0.07, 0.074, -0.108]], 0.0165, skin, 14, true);
      s.tube([[0.047, 0.07, -0.072], [0.036, 0.07, -0.05], [0.0295, 0.046, -0.033]], 0.0078, skin, 10, true); s.tube([[0.044, 0.058, -0.092], [0.021, 0.056, -0.066], [0.024, 0.043, -0.037]], 0.0086, skin, 10, true);
      for (let k = 0; k < 3; k++) s.tube([[0.056 + k * 0.0135, 0.068 - k * 0.002, -0.07], [0.052 + k * 0.014, 0.06 - k * 0.002, -0.044], [0.05 + k * 0.013, 0.042, -0.05]], 0.0076, skin, 10, true);
      s.tube([[0.062, 0.08, -0.13], [0.078, 0.112, -0.215]], 0.0205, skin, 16, true); s.tube([[0.074, 0.105, -0.195], [0.1, 0.18, -0.4], [0.14, 0.36, -0.8], [0.16, 0.5, -1.1]], 0.036, white, 18, true); s.tube([[0.0735, 0.104, -0.192], [0.0775, 0.112, -0.214]], 0.0385, white, 18, true);
    },
    ring: (s) => { turned(s, [0, 0, 0], [[0.047, 0], [0.044, 0.0009], [0.04, 0]], plain([1, 0.76, 0.4], { glow: 0.55 }), 40); },
    lamp: (s) => { turned(s, [0, 0, 0], [[0.03, 0], [0.032, 0.006], [0.014, 0.03], [0.01, 0.034], [0, 0.035]], BRASS, 24); turned(s, [0, -0.004, 0], [[0, -0.012], [0.014, -0.006], [0.02, 0.004]], plain([1, 0.78, 0.42], { glow: 1 }), 18); s.tube([[0, 0.034, 0], [0.012, 0.05, 0.012], [0.04, 0.066, 0.04]], 0.004, DARK, 8, true); },
  },
  begins(r) {
    const seed = r() * 30; let n = 0, u = 0, x = 0.12, y = 0.07, vx = 0, vy = 0, t = 0, dark = 0;
    const off = (): number => { const [a, b] = along(Math.min(n, STITCHES - 1)); return Math.hypot(x - a, y - b); };
    return {
      get done() { return n >= STITCHES; }, get count() { return n < STITCHES && off() > 0.034 ? 'She waits for the light' : `Stitches ${n} of ${STITCHES}`; }, word: null, get says() { return dark > 5 ? '“Crooked. He will say it was a knife fight.”' : '“Steady. Most of them look away, and the lamp looks with them.”'; },
      tick(dt, q) {
        t += dt; if (n >= STITCHES) return null; vx = near(vx, q.x * 0.2 + Math.sin(t * 1.3 + seed) * 0.026, dt, 5); vy = near(vy, -q.y * 0.2 + Math.sin(t * 1.7 + seed * 2) * 0.024, dt, 5); x = clamp(x + vx * dt, -0.21, 0.21); y = clamp(y + vy * dt, -0.1, 0.1);
        if (off() > 0.034) { dark += dt; return null; } u += dt / 0.72; if (u < 1) return null; u = 0; n++; return n >= STITCHES ? 'coin' : n % 2 ? 'table_tap' : null;
      },
      wise(): Now { if (n >= STITCHES) return STILL; const [a, b] = along(n); return { ...STILL, x: clamp((a - x) * 22, -1, 1), y: clamp((y - b) * 22, -1, 1) }; },
      shows(part) {
        put(part('cloth'), 0, 0, 0); for (let i = 0; i < STITCHES; i++) { const [a, b] = along(i), o = put(part(`stitch ${i}`), a, 0.0445, b); o.visible = i < n; } const [a, b] = along(Math.min(n, STITCHES - 1)), dip = Math.sin(u * Math.PI);
        const pin = put(part('needle'), a, 0.05 + (1 - dip) * 0.014, b + dip * 0.004); pin.visible = n < STITCHES; pin.rotation.z = dip * 0.12; put(part('ring'), x, 0.047, y); put(part('lamp'), x, 0.125, y - 0.03);
      },
    };
  },
};

// ---- a mortar: round and round with the same weight, not fast
const TURNS = 9;
export const grinds: Hands = {
  from: [0, 0.42, 0.5], to: [0, 0.06, 0], fov: 38, half: 0.26, keys: 'Round and round: up, right, down, left', glass: 'Draw slow circles with your finger', back: true,
  parts: {
    bowl: (s) => { turned(s, [0, 0, 0], [[0.05, 0], [0.056, 0.008], [0.085, 0.03], [0.1, 0.07], [0.106, 0.074], [0.099, 0.077], [0.088, 0.07], [0.07, 0.034], [0, 0.026]], p('concrete-cast', [0.9, 0.92, 0.9], { grime: 0.2 }), 36); },
    rough: (s) => { for (let k = 0; k < 34; k++) { const a = k * 2.4, d = 0.052 * Math.sqrt(k / 34), c = dyed([[0.34, 0.2, 0.08], [0.2, 0.26, 0.1], [0.42, 0.3, 0.14]][k % 3] as [number, number, number]); s.tube([[Math.cos(a) * d - 0.006, 0, Math.sin(a) * d], [Math.cos(a) * d + 0.006, 0.004, Math.sin(a) * d + 0.004]], 0.0035, c, 5, true); } },
    fine: (s) => { turned(s, [0, 0, 0], [[0.062, 0], [0.05, 0.005], [0.02, 0.008], [0, 0.008]], dyed([0.36, 0.25, 0.1]), 28); },
    pestle: (s) => { s.tube([[0, 0, 0], [0, 0.02, 0], [0, 0.11, 0], [0, 0.15, 0]], 0.014, p('concrete-cast', [1, 1, 0.97], { grime: 0.15 }), 16, true); turned(s, [0, -0.012, 0], [[0, 0], [0.018, 0.005], [0.022, 0.018], [0.014, 0.034]], p('concrete-cast', [1, 1, 0.97], { grime: 0.15 }), 18); },
    paper: (s) => { s.box([0.14, 0, -0.05], [0.23, 0.0015, 0.05], PAPER); s.box([-0.24, 0, -0.06], [-0.15, 0.03, 0.03], WOOD, { bevel: 0.005 }); },
  },
  begins(r) {
    let a = r() * Math.PI * 2, v = 0, round = 0, late = 0, fast = 0;
    return {
      get done() { return round >= TURNS; }, get count() { return fast > 0 ? 'Slower: it jumps out' : `Rounds ${Math.min(TURNS, Math.floor(round))} of ${TURNS}`; }, word: null, get says() { return late > 2 ? '“Half of it is on the table. The table will be very healthy.”' : '“Fine as flour. It doesn’t help, but it goes down.”'; },
      tick(dt, n) {
        if (round >= TURNS) return null; fast = Math.max(0, fast - dt); const push = Math.hypot(n.x, n.y); if (push > 0.3) { /* the pestle runs after his hand: clockwise as he sees it */ const want = Math.atan2(n.x, n.y), d = Math.atan2(Math.sin(want - a), Math.cos(want - a)); v = near(v, clamp(d * 4.2, -2, 6.4), dt, 7); } else v = near(v, 0, dt, 5);
        a += v * dt; if (v > 5.7 && fast <= 0) { fast = 1.1; late++; v = 1; return 'rattle'; } if (fast > 0 || v < 0.4) return null; const was = Math.floor(round * 2); round += (v * dt) / (Math.PI * 2); return round >= TURNS ? 'coin' : Math.floor(round * 2) !== was ? 'plank' : null;
      },
      wise(): Now { if (round >= TURNS || fast > 0.05) return STILL; const lead = a + 1.15; return { ...STILL, x: Math.sin(lead), y: Math.cos(lead) }; },
      shows(part) {
        const u = Math.min(1, round / TURNS), x = Math.sin(a) * 0.044, z = -Math.cos(a) * 0.044; put(part('bowl'), 0, 0, 0); put(part('paper'), 0, 0, 0); const g = put(part('rough'), 0, 0.034, 0); g.scale.set(1, Math.max(0.05, 1 - u), 1); g.rotation.y = -a * 0.12; put(part('fine'), 0, 0.0285 + u * 0.006, 0).scale.set(0.5 + u * 0.5, 0.3 + u, 0.5 + u * 0.5);
        const o = put(part('pestle'), x, 0.05, z); o.rotation.z = -x * 6; o.rotation.x = z * 6;
      },
    };
  },
};

// ---- six weights with the same stamp, and one of them is hollow: against the true one the beam says which
const SET = 6;
export const falses: Hands = {
  from: [0, 0.34, 0.86], to: [0, 0.13, 0], fov: 38, half: 0.36, keys: 'One is hollow: watch the beam as you try them', glass: 'Slide along them: one is hollow',
  parts: {
    stand: (s) => { s.box([-0.08, 0, -0.1], [0.08, 0.016, -0.02], WOOD, { bevel: 0.005 }); turned(s, [0, 0.016, -0.06], [[0.02, 0], [0.008, 0.012], [0.007, 0.24], [0.012, 0.25], [0, 0.262]], BRASS, 18); s.box([-0.0015, 0.262, -0.058], [0.0015, 0.29, -0.056], plain([0.5, 0.04, 0.03])); },
    beam: (s) => { s.tube([[-0.15, 0, 0], [0, 0.008, 0], [0.15, 0, 0]], 0.0045, BRASS, 10, true); s.box([-0.0012, 0, 0.002], [0.0012, 0.05, 0.005], STEEL); },
    ...Object.fromEntries([0, 1].map((i) => [`pan ${i}`, (s: Shape): void => { for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + 0.5; s.tube([[0, 0, 0], [Math.cos(a) * 0.046, -0.12, Math.sin(a) * 0.046]], 0.001, STEEL, 4); } turned(s, [0, -0.13, 0], [[0, 0], [0.034, 0.002], [0.05, 0.012], [0.048, 0.013], [0.032, 0.005], [0, 0.004]], BRASS, 26); }])),
    ...Object.fromEntries(['true', ...Array.from({ length: SET }, (_, i) => `${i}`)].map((n) => [`weight ${n}`, (s: Shape): void => { const c = n === 'true' ? DARK : BRASS; turned(s, [0, 0, 0], [[0.017, 0], [0.018, 0.002], [0.018, 0.026], [0.015, 0.029], [0.005, 0.03], [0.005, 0.036], [0.009, 0.041], [0.006, 0.046], [0, 0.047]], c, 22); s.box([-0.007, 0.01, 0.0172], [0.007, 0.018, 0.0188], BLACK); }])),
  },
  begins(r) {
    let turn = 0, bad = Math.floor(r() * SET), at = 2, a = 0, v = 0, wrong = 0, moved = 0, rest = 0; const steps = new Steps(), off = (): number => [0.2, 0.13, 0.085][Math.min(turn, 2)]!, to = (): number => (at === bad ? -off() : 0);
    return {
      get done() { return turn > 2; }, get count() { return `Hollow ones ${Math.min(turn, 3)} of 3`; }, word: 'This one is hollow', get says() { return wrong > 1 ? '“You called honest weights liars. They get that a lot.”' : '“Three. I bought these from a priest.”'; },
      tick(dt, n) {
        moved += dt; if (turn > 2) return null; v += ((to() - a) * 46 - v * 4.2) * dt; a += v * dt; if (rest > 0) { rest -= dt; return null; } const d = steps.by(n.x, dt); if (d) { const q = clamp(at + d, 0, SET - 1); if (q !== at) { at = q; moved = 0; v += (r() - 0.5) * 1.5; return 'table_tap'; } }
        if (!n.press || moved < 0.25) return null; if (at !== bad) { wrong++; rest = 0.6; v += 0.6; return 'rattle'; } turn++; if (turn > 2) return 'coin'; const was = bad; while (bad === was) bad = Math.floor(r() * SET); rest = 0.4; moved = 0; return 'pickup';
      },
      wise(): Now { if (turn > 2 || rest > 0 || moved < 0.4) return STILL; return at === bad ? { ...STILL, press: true, held: true } : { ...STILL, x: Math.sign(bad - at) }; },
      shows(part) {
        const top = 0.262, c = Math.cos(a), s = Math.sin(a), z = -0.052; put(part('stand'), 0, 0, 0); put(part('beam'), 0, top, z).rotation.z = a; put(part('pan 0'), -0.15 * c, top - 0.15 * s, z); put(part('pan 1'), 0.15 * c, top + 0.15 * s, z);
        put(part('weight true'), -0.15 * c, top - 0.126 - 0.15 * s, z); for (let i = 0; i < SET; i++) { if (i === at && turn < 3) put(part(`weight ${i}`), 0.15 * c, top - 0.126 + 0.15 * s, z); else put(part(`weight ${i}`), (i - (SET - 1) / 2) * 0.066, 0, 0.09); }
      },
    };
  },
};

// ---- a crate swings on a hook: let go when it hangs over the others
const CRATES = 5, WIDE = 0.12, TALL = 0.07;
export const stacks: Hands = {
  /* (high enough that the crate swings under the button on a phone held across) */ from: [0.08, 0.43, 1.16], to: [0, 0.325, 0], fov: 38, half: 0.33, keys: 'Let the crate go over the others', glass: 'Let the crate go over the others',
  parts: {
    ground: (s) => { s.box([-0.12, 0, -0.08], [0.12, 0.016, 0.08], TABLE, { bevel: 0.004 }); },
    hook: (s) => { s.tube([[0, 0.02, 0], [0, 0.22, 0]], 0.0016, STEEL, 5); s.tube([[0, 0.022, 0], [0.01, 0.01, 0], [0, 0, 0], [-0.01, 0.008, 0]], 0.0028, DARK, 7, true); },
    ...Object.fromEntries(Array.from({ length: CRATES }, (_, i) => [`crate ${i}`, (s: Shape): void => {
      const c = p('wood-planks', [[2.9, 2.2, 1.45], [2.5, 2, 1.5], [3.1, 2.5, 1.7]][i % 3] as [number, number, number], { grime: 0.5 }), w = WIDE / 2, d = 0.045; s.box([-w + 0.004, 0.003, -d + 0.004], [w - 0.004, TALL - 0.003, d - 0.004], c); for (const y of [0, TALL / 2 - 0.007, TALL - 0.014]) s.box([-w, y, -d], [w, y + 0.014, d], c, { bevel: 0.002 }); for (const x of [-w, w - 0.012]) s.box([x, 0, d - 0.002], [x + 0.012, TALL, d + 0.003], c, { bevel: 0.002 });
      s.box([-0.02, 0.024, d], [0.02, 0.046, d + 0.0015], dye(PAPER, 0.8));
    }])),
  },
  begins(r) {
    /** where they lie */ const lies: number[] = [0]; let t = r() * 5, fall = 0, from = 0, miss = 0, drops = 0; const swing = (): number => Math.sin(t * (1.5 + lies.length * 0.17)) * 0.23, high = (): number => 0.016 + lies.length * TALL, top = 0.44;
    return {
      get done() { return lies.length >= CRATES; }, get count() { return miss > 0 ? 'That was glass' : `Crates ${lies.length} of ${CRATES}`; }, get word() { return fall > 0 || miss > 0 ? 'Wait' : 'Let go'; }, get says() { return drops ? '“Fragile, it says. I wrote that myself, it is fine.”' : '“You have done this at night before.”'; },
      tick(dt, n) {
        if (lies.length >= CRATES) return null; if (miss > 0) { miss -= dt; return null; }
        if (fall > 0) { fall += dt; const y = top - 4.9 * fall * fall; if (y > high()) return null; fall = 0; const off = from - lies.at(-1)!; if (Math.abs(off) > WIDE * 0.42) { miss = 1.1; drops++; if (lies.length > 1) lies.pop(); return 'rattle'; } lies.push(from); return lies.length >= CRATES ? 'coin' : 'thud'; }
        t += dt; if (n.press) { from = swing(); fall = 0.001; return 'plank'; } return null;
      },
      wise(): Now { return fall > 0 || miss > 0 || lies.length >= CRATES || t % 1 < 0.02 || Math.abs(swing() - lies.at(-1)!) > 0.012 ? STILL : { ...STILL, press: true, held: true }; },
      shows(part) {
        put(part('ground'), 0, 0, 0); const n = lies.length; for (let i = 0; i < CRATES; i++) { const o = part(`crate ${i}`); o.visible = i <= n && !(i === n && miss > 0); if (i < n) put(o, lies[i]!, 0.016 + i * TALL, 0); else if (i === n) put(o, fall > 0 ? from : swing(), fall > 0 ? Math.max(high(), top - 4.9 * fall * fall) : top, 0); }
        const h = put(part('hook'), fall > 0 ? from : swing(), top + TALL, 0); h.visible = n < CRATES;
      },
    };
  },
};

// ---- twelve tiles face down, and somebody has marked one
const COLS = 6, ROWS = 2, TILE = [0.052, 0.068] as const;
export const marked: Hands = {
  from: [0, 0.42, 0.42], to: [0, 0.02, 0], fov: 38, half: 0.26, keys: 'One of them is marked. Which?', glass: 'Slide to the tile that is marked',
  parts: {
    felt: (s) => { s.box([-0.22, 0, -0.12], [0.22, 0.004, 0.12], dyed([0.03, 0.14, 0.08]), { bevel: 0.002 }); },
    ...Object.fromEntries(Array.from({ length: COLS * ROWS }, (_, i) => [`tile ${i}`, (s: Shape): void => { const [w, d] = [TILE[0] / 2 - 0.003, TILE[1] / 2 - 0.003]; s.box([-w, 0, -d], [w, 0.012, d], plain([0.72, 0.68, 0.56], { wet: 0.4 }), { bevel: 0.003 }); s.box([-w, 0.012, -d], [w, 0.022, d], dyed([0.02, 0.2 + (i % 4) * 0.006, 0.13], { wet: 0.6 }), { bevel: 0.003 }); }])),
    // (three marks, each harder to see than the one before it)
    'mark 0': (s) => { s.box([-0.008, 0, -0.001], [0.008, 0.0006, 0.001], plain([0.75, 0.7, 0.55])); s.box([-0.001, 0, -0.008], [0.001, 0.0006, 0.008], plain([0.75, 0.7, 0.55])); },
    'mark 1': (s) => { s.box([-0.007, 0, -0.0008], [0.007, 0.0006, 0.0008], plain([0.5, 0.55, 0.42])); }, 'mark 2': (s) => { turned(s, [0, 0, 0], [[0.0024, 0], [0, 0.0006]], plain([0.4, 0.5, 0.38]), 10); },
    frame: (s) => { const [w, d] = [TILE[0] / 2 + 0.001, TILE[1] / 2 + 0.001], c = plain([1, 0.72, 0.3], { glow: 0.8 }); for (const k of [-1, 1]) { s.box([-w, 0, k * d - 0.0012], [w, 0.002, k * d + 0.0012], c); s.box([k * w - 0.0012, 0, -d], [k * w + 0.0012, 0.002, d], c); } },
  },
  begins(r) {
    const spot = (): number => Math.floor(r() * COLS * ROWS); let turn = 0, which = spot(), at = 0, wrong = 0, moved = 0, rest = 0.5, sx = between(r, -0.013, 0.013), sz = between(r, -0.018, 0.018); const steps = new Steps(), place = (i: number): [number, number] => [((i % COLS) - (COLS - 1) / 2) * 0.064, (Math.floor(i / COLS) - 0.5) * 0.09];
    return {
      get done() { return turn > 2; }, get count() { return rest > 0.6 ? 'Not that one' : `Marked ${Math.min(turn, 3)} of 3`; }, word: 'This one', get says() { return wrong > 2 ? '“They are all marked, if one looks long enough.”' : '“Say nothing. He has eleven more of them.”'; },
      tick(dt, n) {
        moved += dt; if (turn > 2) return null; if (rest > 0) { rest -= dt; return null; } const d = steps.by(n.x, dt); if (d) { /* (one row after the other, as one reads) */ at = (at + d + COLS * ROWS) % (COLS * ROWS); moved = 0; }
        if (!n.press || moved < 0.2) return null; if (at !== which) { wrong++; rest = 1.2; return 'rattle'; } turn++; if (turn > 2) return 'coin'; const was = which; while (which === was) which = spot(); sx = between(r, -0.013, 0.013); sz = between(r, -0.018, 0.018); rest = 0.5; return 'pickup';
      },
      wise(): Now { if (turn > 2 || rest > 0 || moved < 0.45) return STILL; if (at === which) return { ...STILL, press: true, held: true }; return { ...STILL, x: Math.sign(which - at) }; },
      shows(part) {
        put(part('felt'), 0, 0, 0); for (let i = 0; i < COLS * ROWS; i++) { const [x, z] = place(i); put(part(`tile ${i}`), x, 0.004, z); } const [mx, mz] = place(which), [x, z] = place(at); for (let k = 0; k < 3; k++) put(part(`mark ${k}`), mx + sx, 0.0262, mz + sz).visible = k === turn; put(part('frame'), x, 0.0255, z);
      },
    };
  },
};
