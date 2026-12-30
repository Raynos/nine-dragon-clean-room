// What there is for his hands in the city's rooms (hands.ts): each is one small thing, over in half a minute, and no two are done the same way.
// Each piece is drawn round its own middle in metres; `shows` puts it where it stands. Rules and pictures of one thing stand together.
import type { Object3D } from 'three/webgpu';
import { clamp } from '../../core/rng';
import type { Shape, V3 } from '../../look/parts/shape';
import { BARE, BLACK, BRASS, CHINA, DARK, PAPER, RED_WOOD, STEEL, WOOD, between, bowl, can, dye, dyed, p, plain, turned, type RGB } from '../../look/things/make';
import { hood } from './safelight';
import { gripEdge, printGlove } from './print-glove';
import { STILL, type Hands, type Now } from './hands';
import { endless } from '../../core/ends';

const near = (v: number, to: number, dt: number, k: number): number => v + (to - v) * (1 - Math.exp(-k * dt)), put = (o: Object3D, x: number, y: number, z: number): Object3D => { o.position.set(x, y, z); return o; };
/** the stick as steps: one when it goes over, and another each `again` seconds while it stays there */
class Steps { private was = 0; private t = 0; constructor(private readonly again = 0.32) {} by(v: number, dt: number): number { const d = v > 0.5 ? 1 : v < -0.5 ? -1 : 0; this.t = d === this.was ? this.t + dt : 0; const steps = d !== 0 && (d !== this.was || this.t > this.again); if (steps) this.t = 0; this.was = d; return steps ? d : 0; } }

// ---- a steelyard: the weight goes out along the beam until it lies level
const LONG = 0.34, HIGH = 0.4;
export const weighs: Hands = {
  from: [0.14, 0.42, 1.22], to: [0.09, 0.28, 0], fov: 36, half: 0.4, keys: 'Move the weight until the beam lies level', glass: 'Slide a finger to move the weight',
  parts: {
    stand: (s) => { s.box([-0.12, 0, -0.08], [0.12, 0.025, 0.08], WOOD, { bevel: 0.006 }); turned(s, [0, 0.025, 0], [[0.03, 0], [0.028, 0.02], [0.012, 0.04], [0.011, 0.36], [0.02, 0.375], [0.012, 0.4], [0, 0.402]], BRASS, 20); s.box([-0.014, 0.35, 0.012], [0.014, 0.44, 0.016], BRASS); /* (level is where the needle meets this) */ s.box([-0.002, 0.44, 0.0165], [0.002, 0.475, 0.0175], plain([0.5, 0.04, 0.03])); },
    beam: (s) => { s.tube([[-0.1, 0, 0.022], [LONG + 0.03, 0, 0.022]], 0.006, BRASS, 12, true); for (let i = 0; i <= 10; i++) s.box([0.04 + i * 0.03 - 0.0008, 0.004, 0.024], [0.04 + i * 0.03 + 0.0008, i % 5 ? 0.01 : 0.016, 0.028], BLACK); s.box([-0.0015, 0, 0.02], [0.0015, 0.07, 0.024], STEEL); s.tube([[-0.095, 0, 0.022], [-0.095, -0.02, 0.022]], 0.002, STEEL, 6); },
    pan: (s) => { for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + 0.5; s.tube([[0, 0, 0], [Math.cos(a) * 0.075, -0.17, Math.sin(a) * 0.075]], 0.0015, STEEL, 4); } turned(s, [0, -0.185, 0], [[0, 0], [0.05, 0.002], [0.08, 0.018], [0.079, 0.02], [0.05, 0.005], [0, 0.003]], BRASS, 28); },
    weight: (s) => { s.tube([[0, 0.008, 0], [0, -0.03, 0]], 0.002, STEEL, 6); turned(s, [0, -0.085, 0], [[0, 0], [0.02, 0.002], [0.024, 0.02], [0.018, 0.045], [0.006, 0.055], [0, 0.056]], DARK, 20); },
    ...Object.fromEntries([[0.05, 0.05, 0.06], [0.075, 0.045, 0.055], [0.055, 0.075, 0.05]].map(([w, h, d], i) => [`parcel ${i}`, (s: Shape): void => { s.box([-w! / 2, 0, -d! / 2], [w! / 2, h!, d! / 2], dye(PAPER, [1.1, 0.85, 0.8][i]!), { bevel: 0.006 }); s.box([-0.002, 0, -d! / 2 - 0.001], [0.002, h! + 0.001, d! / 2 + 0.001], plain([0.4, 0.05, 0.04])); s.box([-w! / 2 - 0.001, 0, -0.002], [w! / 2 + 0.001, h! + 0.001, 0.002], plain([0.4, 0.05, 0.04])); }])),
  },
  begins(r) {
    const want = [between(r, 0.3, 0.5), between(r, 0.65, 0.92), between(r, 0.12, 0.28)]; let i = 0, at = 0, a = 0.3, v = 0, level = 0;
    return {
      get done() { return i > 2; }, get count() { return `Parcels ${Math.min(i, 3)} of 3`; }, word: null,
      tick(dt, n) {
        at = clamp(at + n.x * 0.42 * dt, 0, 1); const to = clamp((want[Math.min(i, 2)]! - at) * 1.7, -0.32, 0.32); v += ((to - a) * 34 - v * 5) * dt; a += v * dt;
        level = Math.abs(a) < 0.03 && Math.abs(v) < 0.12 ? level + dt : 0; if (level > 0.9 && i < 3) { i++; level = 0; if (i < 3) return 'pickup'; return 'coin'; } return null;
      },
      wise: (): Now => ({ ...STILL, x: clamp((want[Math.min(i, 2)]! - at) * 7, -1, 1) }),
      shows(part) {
        const c = Math.cos(a), s = Math.sin(a), out = 0.04 + at * (LONG - 0.04); put(part('stand'), 0, 0, 0); put(part('beam'), 0, HIGH, 0).rotation.z = a; put(part('weight'), out * c, HIGH + out * s, 0.022); put(part('pan'), -0.095 * c, HIGH - 0.02 - 0.095 * s, 0.022);
        for (let k = 0; k < 3; k++) { const on = k === Math.min(i, 2) && i < 3; if (on) put(part(`parcel ${k}`), -0.095 * c, HIGH - 0.2 - 0.095 * s, 0.022); else put(part(`parcel ${k}`), (k < i ? 0.27 : -0.3) + k * 0.075, 0, -0.03 + k * 0.03); }
      },
    };
  },
};

// ---- tea: a full cup, and not a drop beside it
const CUP = 0.05, LOW = 0.72, FULL = 0.95, TEA = plain([0.3, 0.1, 0.015], { wet: 1 });
export const pours: Hands = {
  from: [0.02, 0.38, 0.6], to: [0, 0.12, 0], fov: 40, half: 0.27, keys: 'Fill each cup up to the red line', glass: 'Hold to pour, up to the red line', holds: true,
  parts: {
    tray: (s) => { s.box([-0.24, 0, -0.1], [0.24, 0.014, 0.1], RED_WOOD, { bevel: 0.005 }); for (const z of [-0.1, 0.092]) s.box([-0.24, 0.014, z], [0.24, 0.026, z + 0.008], RED_WOOD, { bevel: 0.003 }); for (const x of [-0.24, 0.232]) s.box([x, 0.014, -0.1], [x + 0.008, 0.026, 0.1], RED_WOOD, { bevel: 0.003 }); for (const x of [-0.14, 0, 0.14]) { turned(s, [x, 0.014, 0], [[0.018, 0], [0.02, 0.006], [0.034, 0.03], [0.04, CUP + 0.008], [0.038, CUP + 0.008], [0.031, 0.03], [0.016, 0.01], [0, 0.009]], CHINA, 28); turned(s, [x, 0.014, 0], [[0.0352, 0.0415], [0.0358, 0.0435]], plain([0.55, 0.03, 0.02]), 28); } },
    pot: (s) => { const clay = dyed([0.2, 0.07, 0.035], { wet: 0.4 }); turned(s, [0.02, -0.035, 0], [[0.03, 0], [0.045, 0.01], [0.055, 0.03], [0.048, 0.055], [0.03, 0.066], [0.026, 0.07], [0.008, 0.078], [0.009, 0.088], [0, 0.09]], clay, 28); s.tube([[-0.025, -0.012, 0], [-0.05, 0.004, 0], [-0.066, 0.03, 0]], 0.0075, clay, 12, true); s.tube(Array.from({ length: 9 }, (_, i) => { const a = -1.2 + i / 8 * 2.4; return [0.068 + Math.cos(a) * 0.026, Math.sin(a) * 0.026, 0] as V3; }), 0.005, clay, 10); },
    stream: (s) => { s.tube([[0, 0, 0], [0, -1, 0]], 0.0028, TEA, 8); },
    ...Object.fromEntries([0, 1, 2].map((i) => [`tea ${i}`, (s: Shape): void => { turned(s, [0, 0, 0], [[1, 0], [0, 0.0001]], TEA, 28); }])),
    spilt: (s) => { turned(s, [0, 0, 0], [[0.055, 0], [0.05, 0.0015], [0, 0.0016]], TEA, 24); },
  },
  begins() {
    let i = 0, tilt = 0, spilt = 0, x = -0.14; const full = [0, 0, 0], at = (k: number): number => -0.14 + k * 0.14;
    return {
      get done() { return i > 2; }, get count() { return `Cups ${Math.min(i, 3)} of 3`; }, word: 'Pour', get far() { return full[Math.min(i, 2)]!; }, get says() { return spilt ? (spilt > 2 ? '“The tray has had more than you.”' : '“Good. The tray was thirsty too.”') : '“Not a drop beside it. You may come again.”'; },
      tick(dt, n) {
        if (i > 2) return null; const was = tilt; x = near(x, at(i), dt, 7); tilt = clamp(tilt + (n.held ? 2.6 : -3.4) * dt, 0, 1); const level = full[i]!; if (tilt > 0.55 && Math.abs(x - at(i)) < 0.03) full[i] = level + 0.34 * dt;
        if (full[i]! > 1.06) { full[i] = 0; spilt++; return 'splash'; } if (!n.held && tilt < 0.2 && full[i]! >= LOW && full[i]! <= FULL + 0.11) { i++; return i > 2 ? 'coin' : 'lid'; } return was <= 0.55 && tilt > 0.55 ? 'splash' : null;
      },
      wise: (): Now => ({ ...STILL, held: i < 3 && full[i]! < LOW + 0.04 }),
      shows(part, t) {
        put(part('tray'), 0, 0, 0); put(part('pot'), x + 0.075, 0.17 + tilt * 0.012, 0).rotation.z = tilt * 0.62; const runs = tilt > 0.55 && i < 3, st = put(part('stream'), x + 0.012, 0.175, 0); st.visible = runs; const top = 0.024 + full[Math.min(i, 2)]! * 0.038; st.scale.set(1 + Math.sin(t * 31) * 0.12, 0.175 - top, 1);
        full.forEach((f, k) => { const o = put(part(`tea ${k}`), at(k), 0.024 + Math.min(1, f) * 0.038, 0), wide = 0.017 + Math.min(1, f) * 0.02; o.visible = f > 0.02; o.scale.set(wide, 1, wide); }); const sp = put(part('spilt'), at(Math.min(i, 2)), 0.0145, 0.02); sp.visible = spilt > 0;
      },
    };
  },
};

// ---- a chest of drawers without a name on any of them: somebody says which
const COLS = 6, ROWS = 4, CW = 0.16, CH = 0.13, NTH = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'], cell = (c: number, r: number): [number, number] => [(c - (COLS - 1) / 2) * CW, (ROWS - 1 - r) * CH + CH / 2 + 0.03];
const front = (s: Shape, x: number, y: number, z: number, d: number): void => { s.box([x - CW / 2 + 0.005, y - CH / 2 + 0.005, z - d], [x + CW / 2 - 0.005, y + CH / 2 - 0.005, z], WOOD, { bevel: 0.006 }); turned(s, [x, y - 0.012, z + 0.012], [[0, -0.012], [0.009, -0.008], [0.012, 0], [0.009, 0.008], [0, 0.012]], BRASS, 16); s.box([x - 0.03, y + 0.014, z], [x + 0.03, y + 0.036, z + 0.002], dye(PAPER, 0.8)); };
export const drawers: Hands = {
  from: [0.1, 0.62, 1.3], to: [0, 0.37, 0], fov: 38, half: 0.55, keys: 'Find the drawer she names, and open it', glass: 'Slide to the drawer she names',
  parts: {
    chest: (s) => { const w = COLS * CW / 2 + 0.03, h = ROWS * CH + 0.06; s.box([-w, 0, -0.3], [w, h, -0.03], RED_WOOD, { bevel: 0.008 }); s.box([-w - 0.015, h, -0.31], [w + 0.015, h + 0.025, 0.02], RED_WOOD, { bevel: 0.006 }); for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) { const [x, y] = cell(c, r); front(s, x, y, 0, 0.03); } },
    drawer: (s) => { front(s, 0, 0, 0.004, 0.012); for (const x of [-1, 1]) s.box([x * (CW / 2 - 0.012) - 0.004, -CH / 2 + 0.012, -0.2], [x * (CW / 2 - 0.012) + 0.004, CH / 2 - 0.02, -0.008], BARE); s.box([-CW / 2 + 0.01, -CH / 2 + 0.01, -0.2], [CW / 2 - 0.01, -CH / 2 + 0.018, -0.008], BARE); s.quad([-CW / 2 + 0.008, CH / 2 - 0.03, -0.012], [CW / 2 - 0.008, CH / 2 - 0.03, -0.012], [CW / 2 - 0.008, CH / 2 - 0.03, -0.2], [-CW / 2 + 0.008, CH / 2 - 0.03, -0.2], dyed([0.16, 0.12, 0.05], { grime: 0.9 })); },
  },
  begins(r) {
    const all: [number, number][] = []; let n = 0; while (all.length < 3 && ++n <= 5000) { const q: [number, number] = [Math.floor(r() * COLS), Math.floor(r() * ROWS)], last = all.at(-1); if (!last || Math.abs(last[0] - q[0]) + Math.abs(last[1] - q[1]) > 2) all.push(q); } if (n > 5000) { endless('three drawers far apart', 5000); all.push([0, 0], [COLS - 1, ROWS - 1], [1, 0]); }
    let i = 0, c = 0, row = 0, out = 0.02, open = 0, wrong = 0; const sx = new Steps(), sy = new Steps(9), said = (): string => { const [a, b] = all[Math.min(i, 2)]!; return `${NTH[b]} row from the top, ${NTH[a]!.toLowerCase()} from the left`; };
    return {
      get done() { return i > 2 && open <= 0; }, get count() { return i > 2 ? 'All three' : said(); }, word: 'Open', get says() { return wrong ? '“That was the one for coughs. No harm done.”' : '“You listen. Most people only look.”'; },
      tick(dt, n) {
        if (open > 0) { open -= dt; out = near(out, open > 0.35 ? 0.16 : 0.02, dt, 9); return null; } if (i > 2) return null; const dx = sx.by(n.x, dt), dy = sy.by(n.y, dt); if (dx || dy) { c = clamp(c + dx, 0, COLS - 1); row = clamp(row - dy, 0, ROWS - 1); out = 0; return 'click'; } out = near(out, 0.02, dt, 14);
        if (!n.press) return null; const [a, b] = all[i]!; if (a !== c || b !== row) { wrong++; out = 0.06; return 'rattle'; } i++; open = 1.1; return i > 2 ? 'coin' : 'pickup';
      },
      /* (a step at a time, and the stick let go between two) */ wise(): Now { const [a, b] = all[Math.min(i, 2)]!; if (open > 0) return STILL; if (a === c && b === row) return { ...STILL, press: true, held: true }; if (out < 0.012) return STILL; return a !== c ? { ...STILL, x: Math.sign(a - c) } : { ...STILL, y: Math.sign(row - b) }; },
      shows(part) { put(part('chest'), 0, 0, 0); const [x, y] = cell(c, row); put(part('drawer'), x, y, out); },
    };
  },
};

// ---- a picture in its bath, under red light: rock it, and take it out in time
const SHEET = [0.2, 0.14] as const, STEPS = 9;
/** the picture as it stands after so much of the bath: a street with towers, and three who stand before a door */
function picture(s: Shape, k: number): void {
  const [w, h] = SHEET, dark = Math.max(0, k - 0.78) / 0.22, tone = (v: number): RGB => { const g = (1 + (v - 1) * Math.min(1, k / 0.7)) * (1 - dark * 0.93) * 0.62; return [g, g, g * 0.95]; }, box = (x0: number, z0: number, x1: number, z1: number, v: number, y: number): void => { s.quad([x0 * w - w / 2, y, h / 2 - z0 * h], [x1 * w - w / 2, y, h / 2 - z0 * h], [x1 * w - w / 2, y, h / 2 - z1 * h], [x0 * w - w / 2, y, h / 2 - z1 * h], plain(tone(v), { wet: 0.6 })); };
  box(-0.04, -0.05, 1.04, 1.05, 1, 0); box(0, 0, 1, 0.3, 0.55, 0.0004); for (let i = 0; i < 6; i++) box(0, 0.3 + i * 0.1167, 1, 0.3 + (i + 1) * 0.1167, 0.72 + i * 0.045, 0.0004);
  for (const [x0, x1, top, v] of [[0, 0.16, 0.92, 0.2], [0.18, 0.3, 0.7, 0.3], [0.7, 0.82, 0.78, 0.28], [0.84, 1, 0.96, 0.16]] as const) { box(x0, 0.22, x1, top, v, 0.0008); for (let i = 0; i < 12; i++) { const x = x0 + 0.02 + (i % 3) * (x1 - x0 - 0.03) / 3, z = 0.3 + Math.floor(i / 3) * 0.13; if (z < top - 0.06 && (i * 5 + Math.round(top * 50)) % 4) box(x, z, x + 0.022, z + 0.05, 0.9, 0.0012); } }
  box(0.36, 0.14, 0.64, 0.74, 0.42, 0.0008); box(0.43, 0.14, 0.57, 0.56, 0.12, 0.0012); box(0.4, 0.6, 0.6, 0.68, 0.85, 0.0012);
  for (const [x, tall, v] of [[0.41, 0.36, 0.06], [0.5, 0.26, 0.75], [0.59, 0.4, 0.1]] as const) { box(x - 0.032, 0.1, x + 0.032, 0.1 + tall * 0.75, v, 0.0016); box(x - 0.02, 0.1 + tall * 0.77, x + 0.02, 0.1 + tall, 0.82, 0.0016); }
}
export const bath: Hands = {
  from: [0, 0.42, 0.3], to: [0, 0, 0], fov: 36, half: 0.17, keys: 'Rock the tray: left, right', glass: 'Rock the tray with a finger',
  parts: {
    hood,
    tray: (s) => { const w = 0.15, d = 0.115, e = plain([0.5, 0.48, 0.42], { wet: 0.7 }); s.box([-w, 0, -d], [w, 0.006, d], e); for (const [x0, z0, x1, z1] of [[-w, -d, w, -d + 0.008], [-w, d - 0.008, w, d], [-w, -d, -w + 0.008, d], [w - 0.008, -d, w, d]] as const) s.box([x0, 0, z0], [x1, 0.036, z1], e, { bevel: 0.003 }); },
    ...Object.fromEntries(Array.from({ length: STEPS }, (_, i) => [`print ${i}`, (s: Shape): void => { picture(s, i / (STEPS - 1)); }])),
    glove: printGlove,
    tongs: (s) => {
      // The rubber jaws bear on opposite faces of the paper. The bent
      // handles have to rise clear of the near lip even at full tilt.
      const pad = plain([.026,.025,.021], { wet: .75 });
      s.box([-.007,.0022,.062], [.007,.0054,.079], pad, { bevel: .001 });
      s.box([-.007,-.0032,.062], [.007,0,.079], pad, { bevel: .001 });
      const strip = [[-.004,-.0017],[.004,-.0017],[.004,.0017],[-.004,.0017]] as const;
      for (const a of [-1,1]) s.sweep(strip, [
        [0,.0011 + a*.0036,.067], [0,.0011 + a*.0036,.076],
        [0,.036 + a*.005,.089], [0,.079 + a*.006,.136], [0,.114 + a*.002,.17],
      ], BARE, { ends: true });
      const pinch = [[-.004,-.003],[.004,-.003],[.0056,-.0014],[.0056,.0014],
        [.004,.003],[-.004,.003],[-.0056,.0014],[-.0056,-.0014]] as const;
      for (const a of [-1,1]) {
        const mid = .079 + a*.006, slope = (.035 - a*.004)/.034;
        s.sweep(pinch, [[0,mid+.005*slope,.141],[0,mid+.028*slope,.164]],pad,{ends:true});
        for (let i = 0; i < 5; i++) {
          const z = .142 + i*.0047, y = mid + slope*(z-.136) + a*.004;
          s.tube([[-.004,y,z],[.004,y,z]],.00055,dye(pad,1.25),6);
        }
      }
      s.box([-.006,.108,.165], [.006,.119,.176], BRASS, { bevel: .002 });
      s.tube([[-.007,.114,.171],[.007,.114,.171]], .0019, STEEL, 8, true);
    },
  },
  begins(r) {
    let k = 0, lean = 0, was = 0, rock = 0, up = 0, t = 0; const slow = between(r, 0.85, 1.15);
    let resting = false;
    const print = {
      tray: undefined as Object3D | undefined, paper: null as Object3D | null,
      glove: undefined as Object3D | undefined, tongs: undefined as Object3D | undefined,
      get lift() { return resting ? 0 : up * up * (3 - 2 * up); },
      get exposure() { return k; },
      rest() { resting = true; }, tall: false,
    };
    return {
      print, get done() { return up >= 1; }, count: null, word: 'Take it out',
      get says() { return k < 0.5 ? '“Too soon. They look like steam.” She hangs it up all the same.' : k > 0.82 ? '“Too long. That is a photograph of the night.”' : '“There they are. Three of them, and the door was still blue.”'; },
      tick(dt, n) { t += dt; if (up > 0) { up = Math.min(1, up + dt / 0.8); return null; } lean = near(lean, n.x, dt, 8); rock = near(rock, Math.min(1, Math.abs(lean - was) / Math.max(dt, 1e-3) / 2.2), dt, 3); was = lean; k = Math.min(1, k + dt * (0.012 + 0.085 * rock) * slow); if (n.press) { up = 0.01; return 'splash'; } return null; },
      wise: (): Now => (k > 0.68 ? { ...STILL, press: true, held: true } : { ...STILL, x: Math.sign(Math.sin(t * 5)) }),
      get pullBack() { return .18 * print.lift; },
      shows(part, now) {
        const lift = print.lift, roll = lean * (1 - lift);
        put(part('hood'), 0, 0, 0);
        print.tray = put(part('tray'), 0, 0, 0);
        print.tray.rotation.z = -roll * .09;
        const on = Math.min(STEPS - 1, Math.round(k * (STEPS - 1)));
        for (let i = 0; i < STEPS; i++) {
          const o = part(`print ${i}`);
          o.visible = i === on;
          if (!o.visible) continue;
          print.paper = o;
          // Raise it clear of the lip before drawing it towards his chest.
          put(o, -roll * .012, .012 + lift * .17, .125 * lift ** 2.7);
          o.rotation.set(lift * .75, Math.sin(now * .9) * .01, -roll * .09);
          print.tall = false;
          const tongs = print.tongs = part('tongs');
          const glove = print.glove = part('glove');
          glove.visible = t > 0 && !resting;
          gripEdge(o,tongs,glove,.061,.065);
        }
      },
    };
  },
};

// ---- crickets: only one of them sings, and its cage trembles
const CAGES = 5, apart = 0.17;
export const crickets: Hands = {
  from: [0, 0.4, 0.95], to: [0, 0.1, 0], fov: 38, half: 0.43, keys: 'Which one is singing?', glass: 'Slide to the one that sings',
  parts: Object.fromEntries(Array.from({ length: CAGES }, (_, i) => [`cage ${i}`, (s: Shape): void => {
    const c = dyed([[0.34, 0.24, 0.1], [0.28, 0.2, 0.09], [0.38, 0.29, 0.13], [0.24, 0.16, 0.07], [0.33, 0.22, 0.1]][i] as unknown as RGB, { wet: 0.2 }), w = 0.05, h = 0.1 + (i * 7 % 3) * 0.018; can(s, [0, 0, 0], w + 0.004, 0.01, c, 24); can(s, [0, h, 0], w + 0.004, 0.008, c, 24); for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, x = Math.cos(a) * w, z = Math.sin(a) * w; s.tube([[x, 0.01, z], [x * 1.08, h * 0.5, z * 1.08], [x, h, z]], 0.0018, c, 6); } s.tube(Array.from({ length: 9 }, (_, k) => { const a = k / 8 * Math.PI; return [Math.cos(a) * 0.02, h + 0.008 + Math.sin(a) * 0.03, 0] as V3; }), 0.002, BRASS, 6);
    s.tube([[-0.014, 0.017, 0.01], [0.004, 0.019, 0.006], [0.012, 0.018, 0.004]], 0.0055, plain([0.05, 0.03, 0.012], { wet: 0.7 }), 10, true); for (const k of [-1, 1]) { s.tube([[-0.004, 0.017, 0.006], [-0.012, 0.03, 0.006 + k * 0.012], [-0.022, 0.011, 0.006 + k * 0.016]], 0.0011, BLACK, 5); s.tube([[0.013, 0.02, 0.004], [0.03, 0.034, 0.004 + k * 0.01]], 0.0005, BLACK, 4); }
  }])),
  begins(r) {
    const order: number[] = []; let n = 0; while (order.length < 3 && ++n <= 5000) { const q = Math.floor(r() * CAGES); if (q !== order.at(-1)) order.push(q); } if (n > 5000) { endless('three cages one after another', 5000); order.push(0, 1, 2); } let i = 0, at = 2, quiet = 0.8, song = 0, wrong = 0, moved = 0; const steps = new Steps(0.4);
    return {
      get done() { return i > 2; }, get count() { return quiet > 0.9 ? 'They have all stopped' : `Found ${Math.min(i, 3)} of 3`; }, word: 'This one', get says() { return wrong ? '“They stop when one is unsure. So do I.”' : '“Good ears. Mine went with the looms.”'; },
      tick(dt, n) {
        moved += dt; if (i > 2) return null; const d = steps.by(n.x, dt); if (d) { at = clamp(at + d, 0, CAGES - 1); moved = 0; } if (n.press && quiet <= 0) { if (at === order[i]) { i++; quiet = 0.8; song = 0; return i > 2 ? 'coin' : 'pickup'; } wrong++; quiet = 2.2; song = 0; return 'rattle'; }
        if (quiet > 0) { quiet -= dt; return null; } const was = song; song = (song + dt) % 0.95; return was === 0 || song < was ? 'cricket' : null;
      },
      wise(): Now { const to = order[Math.min(i, 2)]!; if (quiet > 0 || moved < 0.12) return STILL; return at === to ? { ...STILL, press: true, held: true } : { ...STILL, x: Math.sign(to - at) }; },
      shows(part, t) { for (let k = 0; k < CAGES; k++) { const sings = i < 3 && k === order[i] && quiet <= 0 && song > 0 && song < 0.55, o = put(part(`cage ${k}`), (k - (CAGES - 1) / 2) * apart, (k === at ? 0.03 : 0) + (sings ? Math.abs(Math.sin(t * 60)) * 0.0022 : 0), k === at ? 0.05 : 0); o.rotation.z = sings ? Math.sin(t * 74) * (0.028 - i * 0.006) : 0; } },
    };
  },
};

// ---- shadows on a cloth: her bird flies, and his keeps across from it
const SW = 0.62, SH = 0.42, black = plain([0.006, 0.005, 0.005]), WITH = 9;
const flat = (s: Shape, z: number, ...line: readonly (readonly [number, number])[]): void => { for (let i = 1; i + 1 < line.length; i++) { const [a, b, c] = [line[0]!, line[i]!, line[i + 1]!]; s.quad([a[0], a[1], z], [b[0], b[1], z], [c[0], c[1], z], [c[0], c[1], z], black); } };
/** a bird cut from hide, looking to `d`: neck, body, and the wing as a piece of its own */
const bird = (d: number) => (s: Shape): void => { const q = (x: number, y: number): readonly [number, number] => [x * d, y], l = (...a: (readonly [number, number])[]): void => { flat(s, 0, ...(d > 0 ? a : a.reverse())); }; l(q(-0.075, -0.004), q(-0.02, -0.03), q(0.035, -0.012), q(0.04, 0.012), q(-0.01, 0.016)); l(q(0.028, -0.008), q(0.044, -0.002), q(0.068, 0.062), q(0.058, 0.064), q(0.03, 0.014)); l(q(0.054, 0.058), q(0.07, 0.056), q(0.1, 0.06), q(0.074, 0.074), q(0.058, 0.072)); l(q(-0.012, -0.024), q(-0.006, -0.024), q(-0.016, -0.085), q(-0.02, -0.085)); l(q(0.004, -0.022), q(0.01, -0.02), q(0.012, -0.085), q(0.008, -0.085)); for (let i = 0; i < 4; i++) l(q(-0.06, -0.006 + i * 0.004), q(-0.05, 0.004 + i * 0.003), q(-0.11, 0.016 + i * 0.012), q(-0.115, 0.01 + i * 0.012)); };
const wing = (d: number) => (s: Shape): void => { for (let i = 0; i < 6; i++) { const a = 1.0 + i * 0.2, b = a + 0.13, r = 0.092 - i * 0.005, l: [number, number][] = [[0.012 * d, 0], [Math.cos(a) * r * d, Math.sin(a) * r], [Math.cos(b) * r * 0.96 * d, Math.sin(b) * r * 0.96]]; flat(s, 0, ...(d > 0 ? l : l.reverse())); } };
export const shadows: Hands = {
  from: [0.02, 0.36, 1.05], to: [0, 0.3, 0], fov: 40, half: 0.64, keys: 'Keep your bird across from hers', glass: 'Slide: keep across from her bird', back: true,
  parts: {
    screen: (s) => { const N = 14, id: number[] = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, v = j / N * 2 - 1, k = 0.1 + 0.9 * Math.exp(-(u * u * 1.1 + (v + 0.15) ** 2 * 1.2)), weave = 1 - (i + j) % 2 * 0.03; id.push(s.point([u * SW, 0.3 + v * SH / 1.45, 0], [0, 0, 1], u, v, plain([1 * k * weave, 0.62 * k * weave, 0.26 * k * weave], { glow: 0.34 }))); } for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; s.tri(id[a]!, id[a + 1]!, id[a + N + 2]!); s.tri(id[a]!, id[a + N + 2]!, id[a + N + 1]!); } const y0 = 0.3 - SH / 1.45, y1 = 0.3 + SH / 1.45; for (const y of [y0 - 0.03, y1]) s.box([-SW - 0.03, y, -0.02], [SW + 0.03, y + 0.03, 0.025], RED_WOOD, { bevel: 0.006 }); for (const x of [-SW - 0.03, SW]) s.box([x, y0, -0.02], [x + 0.03, y1, 0.025], RED_WOOD, { bevel: 0.006 }); for (let i = 0; i < 5; i++) { const x = -0.5 + i * 0.25; flat(s, 0.002, [x - 0.12, y0], [x + 0.13, y0], [x + 0.05, y0 + 0.03 + i % 2 * 0.025], [x - 0.04, y0 + 0.035]); } },
    hers: bird(1), 'her wing': wing(1), his: bird(-1), 'his wing': wing(-1),
  },
  begins(r) {
    const seed = r() * 9, hers = (t: number): [number, number] => [-0.3 + Math.sin(t * 0.55 + seed) * 0.17, 0.32 + Math.sin(t * 0.83 + seed * 2) * 0.13]; let t = 0, x = 0.42, y = 0.2, vx = 0, vy = 0, by = 0, on = false;
    return {
      get done() { return by >= WITH; }, get count() { return on || by >= WITH ? `Together ${Math.min(WITH, Math.floor(by))} of ${WITH}` : 'Across from her, as high as she is'; }, word: null, says: '“Yours is a goose. Mine is a crane. On the cloth nobody knows.”',
      tick(dt, n) { t += dt; vx = near(vx, n.x * 0.42, dt, 7); vy = near(vy, n.y * 0.36, dt, 7); x = clamp(x + vx * dt, 0.06, 0.52); y = clamp(y + vy * dt, 0.1, 0.52); const [hx, hy] = hers(t); on = Math.hypot(-hx - x, hy - y) < 0.075; const was = by; if (on) by += dt; return was < WITH && by >= WITH ? 'coin' : null; },
      wise(): Now { const [hx, hy] = hers(t + 0.12); return { ...STILL, x: clamp((-hx - x) * 9, -1, 1), y: clamp((hy - y) * 9, -1, 1) }; },
      shows(part, now) { put(part('screen'), 0, 0, 0); const [hx, hy] = hers(t), beat = Math.sin(now * 5) * 0.5; put(part('hers'), hx, hy, 0.006); put(part('her wing'), hx, hy, 0.007).rotation.z = beat; put(part('his'), x, y, 0.006).rotation.z = vx * 0.25; put(part('his wing'), x, y, 0.007).rotation.z = -Math.sin(now * (on ? 5 : 7) + (on ? 0 : 1.7)) * 0.5; },
    };
  },
};

// ---- a wooden mould for cakes: she knocks it out, left and right, and he does it after her
export const knocks: Hands = {
  from: [0.02, 0.5, 0.62], to: [0, 0.05, 0], fov: 38, half: 0.32, keys: 'Watch her knock, then do the same: left, right', glass: 'Watch, then slide as she did',
  parts: {
    board: (s) => { s.box([-0.3, 0, -0.15], [0.3, 0.02, 0.15], p('wood-planks', [2.1, 1.8, 1.45], { grime: 0.2 }), { bevel: 0.006 }); turned(s, [0, 0.0202, 0.01], [[0.15, 0], [0.11, 0.0006], [0, 0.0008]], plain([0.6, 0.57, 0.5]), 28); },
    mould: (s) => { s.box([-0.045, 0, -0.05], [0.045, 0.035, 0.05], WOOD, { bevel: 0.01 }); s.tube([[0, 0.018, 0.05], [0, 0.018, 0.12], [0, 0.02, 0.19]], 0.013, WOOD, 16, true); turned(s, [0, 0.0352, 0], [[0.034, 0], [0.033, -0.003], [0, -0.004]], plain([0.4, 0.26, 0.09]), 28); },
    ...Object.fromEntries([0, 1, 2].map((i) => [`cake ${i}`, (s: Shape): void => { const c = plain([0.62, 0.38, 0.12], { wet: 0.25 }); turned(s, [0, 0, 0], [[0.03, 0], [0.034, 0.004], [0.034, 0.018], [0.031, 0.022], [0, 0.0225]], c, 28); for (let k = 0; k < 8 + i * 2; k++) { const a = k / (8 + i * 2) * Math.PI * 2; s.box([Math.cos(a) * 0.022 - 0.003, 0.022, Math.sin(a) * 0.022 - 0.003], [Math.cos(a) * 0.022 + 0.003, 0.0255, Math.sin(a) * 0.022 + 0.003], c, { bevel: 0.001 }); } turned(s, [0, 0.0222, 0], [[0.011, 0], [0.009, 0.004], [0, 0.0045]], c, 18); }])),
    dish: (s) => { bowl(s, [0, 0, 0], 0.05, 0.03, CHINA, CHINA, 28); },
  },
  begins(r) {
    const line = [3, 4, 5].map((n) => Array.from({ length: n }, () => (r() < 0.5 ? -1 : 1))); let i = 0, k = 0, t = -0.5, his = false, lean = 0, out = 0, slips = 0, rest = 0; const steps = new Steps(9), GAP = 0.62;
    return {
      get done() { return i > 2 && out <= 0; }, get count() { return i > 2 ? 'Cakes 3 of 3' : his ? `Your turn: ${k} of ${line[i]!.length}` : 'Watch her'; }, word: null, get says() { return slips > 1 ? '“They taste the same crooked.”' : '“You have knocked before. Take the broken one, it is yours.”'; },
      tick(dt, n) {
        lean = near(lean, 0, dt, 9); if (out > 0) { out -= dt; return null; } if (i > 2) return null; const l = line[i]!, d = steps.by(n.x, dt); t += dt; rest += dt;
        if (!his) { if (t >= k * GAP + GAP) { lean = l[k]!; k++; if (k === l.length) { his = true; k = 0; rest = 0; } return 'plank'; } return null; }
        if (!d || rest < 0.25) return null; rest = 0; lean = d; if (d !== l[k]) { slips++; his = false; k = 0; t = -0.7; return 'rattle'; } if (++k < l.length) return 'plank'; i++; k = 0; t = -0.9; his = false; out = 0.9; return i > 2 ? 'coin' : 'thud';
      },
      wise: (): Now => (his && out <= 0 && rest > 0.3 && Math.abs(lean) < 0.3 ? { ...STILL, x: line[Math.min(i, 2)]![k]! } : STILL),
      shows(part) { put(part('board'), 0, 0, 0); const turn = out > 0 ? Math.sin(Math.min(1, (0.9 - out) / 0.45) * Math.PI) : 0; put(part('mould'), lean * 0.07 * (1 - Math.abs(lean) * 0.3), 0.022 + turn * 0.07, 0.03).rotation.z = -lean * 0.85 + turn * 2.6; for (let c = 0; c < 3; c++) { const o = put(part(`cake ${c}`), -0.21 + (c % 3) * 0.075, 0.0205, -0.095); o.visible = c < i; } put(part('dish'), 0.22, 0.02, -0.08); },
    };
  },
};

// ---- three dice under a cup: big or small, and whoever holds the cup shakes
const DIE = 0.011, PIPS: readonly (readonly (readonly [number, number])[])[] = [[[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
/** how it lies with that many up */ const UP: readonly (readonly [number, number])[] = [[0, 0], [-Math.PI / 2, 0], [0, Math.PI / 2], [0, -Math.PI / 2], [Math.PI / 2, 0], [Math.PI, 0]];
function die(s: Shape): void {
  const D = DIE, w = plain([0.68, 0.66, 0.58], { wet: 0.8 }), e = D + 0.0006, q = 0.0018, a = D * 0.52; s.box([-D, -D, -D], [D, D, D], w, { bevel: 0.0025 });
  const face = (n: number, at: (u: number, v: number) => V3): void => { const paint = plain(n === 0 || n === 3 ? [0.55, 0.03, 0.02] : [0.02, 0.02, 0.022]), r = n ? q : q * 1.7; for (const [u, v] of PIPS[n]!) { const c = at(u * a, v * a), k = c.map((x) => (Math.abs(x) > D ? 0.0002 : r)); s.box([c[0] - k[0]!, c[1] - k[1]!, c[2] - k[2]!], [c[0] + k[0]!, c[1] + k[1]!, c[2] + k[2]!], paint); } };
  face(0, (u, v) => [u, e, v]); face(5, (u, v) => [u, -e, v]); face(1, (u, v) => [u, v, e]); face(4, (u, v) => [u, v, -e]); face(2, (u, v) => [e, u, v]); face(3, (u, v) => [-e, u, v]);
}
export const throws: Hands = {
  from: [0, 0.4, 0.4], to: [0, 0.03, 0.01], fov: 38, half: 0.24, keys: 'Left small, right big. Hold to shake, let go', glass: 'Slide to small or big. Hold, let go', holds: true,
  parts: {
    mat: (s) => { s.box([-0.22, 0, -0.13], [0.22, 0.006, 0.13], dyed([0.05, 0.16, 0.09]), { bevel: 0.003 }); for (const [x, c] of [[-0.15, [0.08, 0.12, 0.3]], [0.15, [0.42, 0.05, 0.03]]] as const) { s.box([x - 0.055, 0.006, 0.02], [x + 0.055, 0.0075, 0.11], plain(c)); /* (one short stroke for small, three long ones for big) */ if (x < 0) s.box([x - 0.012, 0.0075, 0.06], [x + 0.012, 0.0082, 0.068], PAPER); else for (let i = 0; i < 3; i++) s.box([x - 0.035, 0.0075, 0.045 + i * 0.018], [x + 0.035, 0.0082, 0.053 + i * 0.018], PAPER); } },
    cup: (s) => { turned(s, [0, 0, 0], [[0.052, 0], [0.05, 0.01], [0.042, 0.085], [0.036, 0.09], [0, 0.091]], dyed([0.2, 0.07, 0.035], { wet: 0.5 }), 28); turned(s, [0, 0, 0], [[0.0525, 0.012], [0.0515, 0.018]], BRASS, 28); },
    chip: (s) => { for (let i = 0; i < 3; i++) turned(s, [0.0015 * (i % 2), i * 0.005, 0], [[0.016, 0], [0.016, 0.0042], [0, 0.0043]], i % 2 ? CHINA : BRASS, 24); },
    'die 0': die, 'die 1': die, 'die 2': die,
  },
  begins(r) {
    let i = 0, call = 1, x = 0.15, shake = 0, open = 0, wins = 0, last = ''; let dice3 = [0, 0, 0].map(() => Math.floor(r() * 6)); const turns = [0.4, 1.9, 2.8];
    return {
      get done() { return i > 2 && open <= 0; }, get count() { return open > 0 ? last : `Throw ${Math.min(i + 1, 3)} of 3: ${call < 0 ? 'small, 10 or less' : 'big, 11 or more'}`; }, get word() { return open > 0 ? null : 'Shake'; }, get far() { return Math.min(1, shake / 0.9); },
      get says() { return wins > 2 ? '“Three. Turn out your sleeves.” There is nothing in them.' : wins ? `“${wins === 1 ? 'One' : 'Two'} of three. Come back when you are poorer.”` : '“Nothing. The cup likes you, or it would have let you win once.”'; },
      tick(dt, n) {
        x = near(x, call * 0.15, dt, 9); if (open > 0) { open -= dt; return null; } if (i > 2) return null; if (n.x < -0.4) call = -1; else if (n.x > 0.4) call = 1;
        if (n.held) { const was = shake; shake += dt; return Math.floor(was * 6) < Math.floor(shake * 6) ? 'rattle' : null; } if (shake < 0.6) { shake = 0; return null; }
        shake = 0; dice3 = dice3.map(() => Math.floor(r() * 6)); const sum = dice3.reduce((a, b) => a + b + 1, 0), won = sum > 10 === call > 0; if (won) wins++; last = `${sum}: ${won ? 'yours' : 'the house'}`; i++; open = 1.7; return won ? 'coin' : 'thud';
      },
      wise: (): Now => ({ ...STILL, held: open <= 0 && i < 3 && shake < 0.95 }),
      shows(part, t) {
        put(part('mat'), 0, 0, 0); put(part('chip'), x, 0.0082, 0.092); const on = shake > 0, c = put(part('cup'), on ? Math.sin(t * 34) * 0.02 : open > 0 ? -0.13 : 0, on ? 0.012 + Math.abs(Math.sin(t * 27)) * 0.012 : 0.006, open > 0 ? -0.07 : -0.045); c.rotation.z = on ? Math.sin(t * 31) * 0.12 : 0;
        dice3.forEach((v, k) => { const d = put(part(`die ${k}`), (k - 1) * 0.036 - 0.002, 0.006 + DIE, -0.045 + (k % 2) * 0.024); d.rotation.order = 'YXZ'; d.rotation.set(UP[v]![0], turns[k]!, UP[v]![1]); d.visible = open > 0 || i > 2; });
      },
    };
  },
};
