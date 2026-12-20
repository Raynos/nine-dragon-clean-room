// Removable equipment for the city's specialists. A base body can be lent to a
// different trade without another skeleton, material, or permanent extra draw.
import type { BufferGeometry } from 'three/webgpu';
import type { Wardrobe } from './garments';
import { chopperGeo, hold, type GangKind } from './gang';
import { MAT } from './geo';
import {
  Forge,
  type Finish,
  type Pt,
  IRON,
  INK,
  LEAD,
  STEEL,
  SILVER,
  BRASS,
  GOLD,
  RED,
  WINE,
  HIDE,
  BONE,
  JADE,
  INDIGO,
  ICE,
  CORAL,
  LIME,
} from './raider';
import type { VariantId } from '../foes/variants';

const sides = [-1, 1];

/** Slatted transit barricade and painted folding stair guard.
 * The grip is vertical, the shield sits a hand's length beyond the knuckles. */
function barricade(p: Forge, stair: boolean) {
  const color = stair ? JADE : LEAD,
    trim = stair ? BONE : GOLD;
  const w = stair ? 0.276 : 0.31,
    h = stair ? 0.39 : 0.5;
  p.grip('L');
  p.rod([0, -0.126, 0], [0, 0.126, 0], 0.019, HIDE, 6, MAT.leather);
  for (const sign of sides) p.box([0, 0.102 * sign, 0.061], 0.041, 0.034, 0.122, STEEL);
  p.warn(0.44);
  p.plate(
    [
      [-h, w * 0.63, 0.018, 0, 0.141],
      [-h + 0.11, w, 0.026, 0, 0.141],
      [0.195, w, 0.026, 0, 0.141],
      [0.225, w - 0.024, 0.017, 0, 0.141],
    ],
    color
  );
  for (const s of sides) {
    p.plate(
      [
        [-h + 0.045, 0.02, 0.027, s * (w * 0.7), 0.139],
        [-h + 0.11, 0.023, 0.034, s * (w - 0.016), 0.139],
        [0.22, 0.023, 0.036, s * (w - 0.016), 0.139],
        [h - 0.05, 0.023, 0.031, s * (w - 0.049), 0.139],
      ],
      IRON
    );
    p.plate(
      [
        [0.18, 0.063, 0.027, s * (w - 0.081), 0.141],
        [h - 0.045, 0.053, 0.023, s * (w - 0.079), 0.141],
      ],
      color
    );
    for (const y of [-h + 0.166, 0.135, h - 0.089]) p.rod([s * (w - 0.076), y, 0.158], [s * (w - 0.076), y, 0.184], 0.012, SILVER, 5);
  }
  p.box([0, h - 0.045, 0.14], (w - 0.036) * 2, 0.085, 0.058, IRON);
  p.box([0, h - 0.051, 0.172], (w - 0.045) * 2, 0.024, 0.009, trim);
  for (const y of [0.03, -0.065]) for (const s of sides) p.rod([0, y - 0.076, 0.173], [s * 0.161, y + 0.03, 0.173], 0.021, trim, 4);
  p.box([0, 0.184, 0.173], (w - 0.024) * 2, 0.017, 0.013, STEEL);
  p.warn(1);
  for (const s of sides) p.box([s * (w - 0.043), -0.062, 0.179], 0.014, 0.286, 0.011, stair ? ICE : CORAL, MAT.glow);
  if (!stair) {
    for (const s of sides) p.box([s * 0.19, -0.325, 0.172], 0.087, 0.063, 0.019, BRASS);
    for (let i = -1; i < 2; i++) p.rod([i * 0.068 - 0.026, -0.38, 0.177], [i * 0.068 + 0.026, -0.261, 0.177], 0.02, IRON, 4);
  }
}

function sniper(p: Forge) {
  p.grip('R');
  p.rod([0, 0.59, -0.016], [0, 1.077, -0.016], 0.018, LEAD, 8);
  p.rod([0, 0.588, -0.016], [0, 0.817, -0.016], 0.035, IRON, 8);
  for (let i = 0; i < 5; i++) p.rod([0, 0.66 + i * 0.03, -0.016], [0, 0.671 + i * 0.03, -0.016], 0.039, i === 4 ? RED : STEEL, 6);
  p.rod([0, 1.003, -0.016], [0, 1.152, -0.016], 0.038, INK, 8);
  p.rod([0, 1.145, -0.016], [0, 1.158, -0.016], 0.036, SILVER, 8);
  p.rod([0, 1.146, -0.016], [0, 1.161, -0.016], 0.022, INK, 7);
  for (const y of [0.046, 0.264]) p.box([0, y, -0.096], 0.043, 0.04, 0.097, STEEL);
  p.rod([0, -0.084, -0.144], [0, 0.302, -0.144], 0.033, INK, 8);
  p.rod([0, 0.228, -0.144], [0, 0.323, -0.144], 0.038, LEAD, 8, MAT.metal, 0.058);
  p.rod([0, 0.318, -0.144], [0, 0.355, -0.144], 0.059, IRON, 8);
  p.rod([0, 0.352, -0.144], [0, 0.358, -0.144], 0.044, CORAL, 8, MAT.glow);
  p.box([0.043, 0.6, -0.025], 0.027, 0.099, 0.048, RED);
}

/** Mercury cooling jacket. The gunner's off hand still rests on the bare fore-end. */
function rupture(p: Forge) {
  p.grip('R');
  for (const x of [-0.042, 0.042]) {
    p.rod([x, 0.39, -0.025], [x, 0.726, -0.025], 0.047, INDIGO, 7);
    p.rod([x, 0.45, -0.025], [x, 0.693, -0.025], 0.048, STEEL, 7);
    p.box([x * 1.98, 0.572, -0.024], 0.014, 0.17, 0.014, ICE, MAT.glow);
  }
  p.rod([0, 0.699, -0.016], [0, 0.755, -0.016], 0.101, IRON, 8);
  p.rod([0, 0.75, -0.016], [0, 0.77, -0.016], 0.083, ICE, 7, MAT.glow);
  p.rod([0, 0.759, -0.016], [0, 0.788, -0.016], 0.069, INK, 7);
  p.on('chest');
  for (const x of [-0.108, 0.108]) {
    p.rod([x, -0.202, -0.181], [x, 0.282, -0.181], 0.094, STEEL, 8);
    for (const y of [-0.12, 0.16, 0.268]) p.rod([x, y, -0.181], [x, y + 0.032, -0.181], 0.102, INDIGO, 8);
    p.rod([x, 0.29, -0.181], [x, 0.332, -0.181], 0.054, ICE, 8, MAT.glow);
  }
}

function charge(p: Forge, at: Pt, size: number) {
  const [x, y, z] = at;
  p.rod([x, y - 0.069 * size, z], [x, y + 0.059 * size, z], 0.044 * size, JADE, 7);
  p.rod([x, y - 0.035 * size, z], [x, y + 0.015 * size, z], 0.046 * size, CORAL, 7);
  p.rod([x, y + 0.052 * size, z], [x, y + 0.085 * size, z], 0.021 * size, STEEL, 6);
  p.box([x + 0.027 * size, y + 0.066 * size, z], 0.063 * size, 0.014 * size, 0.023 * size, IRON);
}
function grenadier(p: Forge) {
  p.on('chest');
  p.rod([-0.195, -0.243, 0.085], [0.195, 0.206, 0.118], 0.061, INK, 5, MAT.leather);
  for (const [x, y] of [
    [-0.112, -0.123],
    [-0.02, -0.022],
    [0.072, 0.08],
    [0.16, 0.178],
  ])
    charge(p, [x, y, 0.161], 1);
  p.on('armL');
  p.plate(
    [
      [-0.069, 0.091, 0.109, 0.038, 0],
      [0.023, 0.119, 0.116, 0.018, 0],
      [0.101, 0.079, 0.089, -0.018, 0],
    ],
    IRON
  );
  p.box([0.033, 0.029, 0.118], 0.193, 0.062, 0.015, GOLD);
}

function poleman(p: Forge, pressure: boolean) {
  const enamel = pressure ? RED : JADE,
    trim = pressure ? SILVER : GOLD;
  p.forearm('L');
  p.collar(0.135, 0.211, 0.106, IRON);
  for (const y of [0.042, 0.145, 0.233]) p.collar(y, 0.035, 0.117, trim);
  for (let i = 0; i < 6; i++) {
    const x = Math.sin((i * Math.PI) / 3) * 0.102,
      z = Math.cos((i * Math.PI) / 3) * 0.102;
    p.rod([x, 0.052, z], [x, 0.221, z], 0.025, enamel, 5);
  }
  p.on('armL');
  p.plate(
    [
      [-0.119, 0.101, 0.121, 0.094, 0],
      [0.042, 0.162, 0.154, 0.062, 0],
      [0.111, 0.102, 0.106, 0, 0],
    ],
    enamel
  );
  p.rod([0.067, 0.022, 0.137], [0.067, 0.022, 0.16], 0.084, trim, 8);
  p.rod([0.067, 0.022, 0.16], [0.067, 0.022, 0.166], 0.055, IRON, 6);
  if (pressure) {
    p.on('chest');
    p.rod([0, -0.214, -0.234], [0, 0.267, -0.234], 0.164, IRON, 8);
    for (const y of [-0.172, 0.202]) p.rod([0, y, -0.234], [0, y + 0.042, -0.234], 0.177, RED, 8);
    for (const x of [-0.173, 0.173]) {
      p.rod([x, -0.1, -0.226], [x, 0.305, -0.226], 0.057, BRASS, 6);
      p.rod([x, 0.298, -0.226], [x, 0.414, -0.226], 0.071, LEAD, 6);
      p.rod([x, 0.409, -0.226], [x, 0.441, -0.226], 0.06, CORAL, 6, MAT.glow);
    }
  } else {
    p.on('chest');
    p.rod([-0.206, 0.19, 0.122], [0.218, -0.172, 0.119], 0.059, HIDE, 5, MAT.leather);
    for (let i = 0; i < 5; i++) p.box([-0.136 + i * 0.064, 0.136 - i * 0.054, 0.172], 0.045, 0.067, 0.022, BRASS);
  }
}

/** Gilt lamellae on the butcher's apron, charcoal and alum on Han's shutters. */
function butcher(w: Wardrobe, p: Forge, han: boolean) {
  const enamel = han ? WINE : HIDE,
    edge = han ? STEEL : BRASS;
  hold(w, chopperGeo(han ? 1.75 : 1.42));
  p.on('armR');
  for (let i = 0; i < 3; i++) {
    const x = -0.039 - i * 0.044,
      y = 0.053 - i * 0.073,
      r = 0.14 - i * 0.011;
    p.shell(
      [
        [y - 0.058, r, 0.112, x],
        [y + 0.013, r + 0.012, 0.143, x],
        [y + 0.064, r - 0.048, 0.08, x + 0.018],
      ],
      i === 1 ? LEAD : IRON
    );
    p.rod([x - r + 0.01, y - 0.036, 0.069], [x + 0.067, y - 0.036, 0.129], 0.013, edge, 5);
  }
  p.on('chest');
  p.plate(
    [
      [-0.282, 0.159, 0.023, 0, 0.115],
      [-0.018, 0.189, 0.024, 0, 0.149],
      [0.093, 0.12, 0.02, 0, 0.143],
    ],
    enamel,
    MAT.leather
  );
  for (const s of sides) p.rod([s * 0.186, 0.209, 0.101], [s * 0.074, -0.048, 0.168], 0.032, IRON, 4, MAT.leather);
  for (let i = 0; i < 3; i++) {
    const y = -0.062 - i * 0.073;
    p.box([0, y, 0.171 - i * 0.012], 0.289, 0.06, 0.016, edge);
    for (const x of [-0.098, 0.098]) p.rod([x, y, 0.175 - i * 0.012], [x, y, 0.194 - i * 0.012], 0.013, BRASS, 5);
  }
  if (han) {
    p.grip('R');
    for (const x of [-0.011, 0.011]) {
      p.rod([x, 0.139, -0.026], [x, 0.631, -0.026], 0.014, IRON, 5);
      for (const y of [0.191, 0.592]) p.rod([0, y, -0.022], [x * 1.93, y, -0.022], 0.017, BRASS, 5);
    }
  } else {
    p.forearm('R');
    for (const y of [0.06, 0.137, 0.214]) p.collar(y, 0.062, 0.093, BRASS, MAT.metal, 6);
    p.on('hips');
    p.plate(
      [
        [-0.32, 0.217, 0.011, 0, 0.15],
        [-0.149, 0.184, 0.022, 0, 0.146],
        [0.034, 0.154, 0.031, 0, 0.109],
      ],
      HIDE,
      MAT.leather
    );
  }
}

function porter(p: Forge, night: boolean) {
  p.on('chest');
  p.rod([0.182, 0.194, 0.083], [-0.179, -0.218, 0.096], 0.049, HIDE, 4, MAT.leather);
  p.on('hips');
  p.box([0.175, -0.064, 0.11], 0.187, 0.214, 0.11, HIDE, MAT.leather);
  p.box([0.175, -0.032, 0.159], 0.199, 0.105, 0.037, night ? INDIGO : WINE, MAT.leather);
  p.box([0.175, -0.06, 0.186], 0.044, 0.048, 0.022, BRASS);
  if (night) {
    p.on('head');
    p.collar(0.092, 0.069, 0.113, INDIGO, MAT.wool, 10);
    p.box([0, 0.072, 0.109], 0.179, 0.013, 0.115, IRON, MAT.leather);
    p.rod([0, 0.097, 0.095], [0, 0.097, 0.136], 0.041, BRASS, 8);
    p.rod([0, 0.097, 0.136], [0, 0.097, 0.15], 0.03, BONE, 7, MAT.glow);
  } else {
    p.forearm('L');
    for (const [y, r] of [
      [0.04, 0.068],
      [0.109, 0.061],
      [0.177, 0.055],
      [0.228, 0.049],
    ])
      p.collar(y, 0.051, r, BRASS);
  }
}

function threaded(p: Forge, glass: boolean) {
  const paint = glass ? JADE : RED,
    light = glass ? ICE : GOLD;
  p.on('chest');
  for (const s of sides) {
    const a: Pt = [s * 0.155, 0.084, -0.11],
      b: Pt = [s * 0.324, glass ? 0.303 : 0.421, -0.223];
    p.rod(a, b, 0.024, BRASS, 5);
    p.rod([s * 0.208, 0.126, -0.15], b, 0.078, paint, 5, MAT.cloth, 0.021);
    p.rod(b, [b[0] + s * 0.053, b[1] + 0.049, b[2]], 0.031, light, 5, glass ? MAT.glow : MAT.metal);
  }
  p.on('hips');
  for (const y of [-0.02, 0.012, 0.044]) p.rod([0.077, y, 0.119], [0.276, y, 0.119], 0.086, paint, 7);
  p.rod([0.156, 0.018, 0.127], [0.175, -0.296, 0.205], 0.042, paint, 5, MAT.cloth, 0.009);
  p.forearm('L');
  for (const y of [0.131, 0.188, 0.241]) p.collar(y, 0.041, 0.076, light);
}

function chapel(p: Forge, kind: 'bell_runner' | 'masked_orderly' | 'pale_sister') {
  const orderly = kind === 'masked_orderly',
    bell = kind === 'bell_runner';
  const col = bell ? WINE : orderly ? JADE : INDIGO;
  p.on('chest');
  for (const s of sides) p.rod([s * 0.166, 0.194, 0.092], [-s * 0.115, -0.186, 0.132], 0.052, col, 4, MAT.cloth);
  if (bell) {
    for (const s of sides) {
      p.on(s > 0 ? 'armL' : 'armR');
      p.rod([s * 0.017, 0.01, 0], [s * 0.113, -0.102, 0.018], 0.048, BRASS, 7, MAT.metal, 0.11);
      p.rod([s * 0.099, -0.08, 0.01], [s * 0.12, -0.109, 0.019], 0.123, GOLD, 7);
    }
    p.on('hips');
    p.rod([0.149, 0, 0.101], [0.223, -0.246, 0.153], 0.056, BRASS, 8, MAT.metal, 0.132);
  } else if (orderly) {
    p.plate(
      [
        [-0.301, 0.16, 0.027, 0, 0.122],
        [0, 0.174, 0.022, 0, 0.133],
        [0.085, 0.125, 0.013, 0, 0.14],
      ],
      JADE,
      MAT.cloth
    );
    p.box([0, 0.011, 0.167], 0.157, 0.047, 0.01, BONE);
    p.box([0, 0.011, 0.17], 0.047, 0.146, 0.01, BONE);
    p.on('head');
    for (const x of [-0.098, 0.098]) p.rod([x, -0.012, 0.091], [x, -0.012, 0.158], 0.044, STEEL, 7);
  } else {
    p.on('head');
    p.collar(0.087, 0.051, 0.106, BONE, MAT.cloth, 10);
    for (const s of sides) {
      p.plate(
        [
          [-0.193, 0.035, 0.038, 0.133 * s, -0.107],
          [-0.019, 0.042, 0.074, 0.105 * s, -0.063],
          [0.11, 0.023, 0.039, 0.081 * s, -0.019],
        ],
        BONE,
        MAT.cloth
      );
      p.rod([s * 0.106, 0.041, 0.022], [s * 0.152, 0.137, 0.012], 0.017, GOLD, 5);
    }
  }
}

function sun(p: Forge) {
  p.on('chest');
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const x = s * (0.314 - i * 0.056),
        y = 0.178 + i * 0.093;
      p.rod([s * 0.13, 0.068, -0.126], [x, y, -0.197], 0.057, IRON, 4, MAT.metal, 0.026);
      p.rod([s * 0.175, 0.111, -0.115], [x, y, -0.18], 0.012, LIME, 4, MAT.glow);
    }
  }
  p.grip('R');
  p.rod([0, 0.097, 0.037], [0, 0.58, 0.027], 0.016, LIME, 4, MAT.glow, 0.004);
}

// The gunner on the high post carries his vanes folded. At the steam
// crossing a fan opens behind each shoulder. Lower vanes and the illuminated
// hinges are exposed when he commits to the duel along the pipe.
function vanes(p: Forge, lower: boolean, finish: Finish) {
  p.on('chest');
  for (const side of sides) {
    const x = side;
    for (let i = 0; i < 2; i++) {
      const f = lower ? i + 2 : i;
      const rear = -0.356 - f * 0.029;
      const end = 0.317 - f * 0.13;
      const tip = 0.701 - 0.03 * f;
      const base: Pt = [x * 0.174, 0.158 - f * 0.026, -0.191];
      const top: Pt = [x * tip, end, rear];
      const bottom: Pt = [x * (tip - 0.123), end - 0.097, rear + 0.029];
      // Hinged vanes have a rolled spar on the upper edge and a folded
      // feather bevel along the trailing edge. Each tip is independent.
      p.rod(base, top, 0.052, IRON, 5, MAT.metal, 0.013);
      p.rod([base[0], base[1] - 0.041, base[2] - 0.013], bottom, 0.081, f % 2 === 0 ? INDIGO : LEAD, 4, MAT.metal, 0.024);
      p.rod(bottom, top, 0.026, STEEL, 4, MAT.metal, 0.009);
      p.rod([base[0], base[1] + 0.036, base[2] + 0.031], top, 0.008, finish, 4, MAT.glow, 0.004);
    }
    if (lower) {
      const a: Pt = [x * 0.159, 0.126, -0.153],
        b: Pt = [x * 0.275, 0.067, -0.243];
      p.rod(a, b, 0.107, LEAD, 8);
      p.rod([b[0] - 0.042 * x, b[1] + 0.019, b[2] + 0.031], b, 0.112, finish, 7, MAT.glow);
      p.rod(b, [x * 0.352, 0.048, -0.283], 0.09, IRON, 8, MAT.metal, 0.062);
    }
  }
}

type Fitting = VariantId | 'han' | 'han_unbound' | 'throwing' | 'crossing' | 'pipe';
/**
 * A pool member only needs the vertices for its own few trades. The common
 * indices never move. Select one short tail when a body is lent, as a boss
 * changes phase, or for the brief time a grenade is actually in the hand.
 */
export class AdversaryKit {
  private start = 0;
  private pieces = new Map<Fitting, Uint16Array>();
  private selected: Fitting | null | undefined;
  private mesh: BufferGeometry | null = null;
  constructor(private readonly kind: GangKind) {}
  prepare(w: Wardrobe) {
    const g = w.gear,
      p = new Forge(w, 'chest');
    this.start = g.idx.length;
    const save = (id: Fitting, extend = false) => {
      this.pieces.set(id, new Uint16Array(extend ? g.idx.slice(this.start) : g.idx.splice(this.start)));
    };
    switch (this.kind) {
      case 'neon_hawk': {
        const trim = [...w.out.faceplate!.glow, 1];
        vanes(p, false, trim);
        save('crossing', true);
        vanes(p, true, trim);
        save('pipe');
        break;
      }
      case 'cleaver_boy':
        porter(p, false);
        save('collector');
        porter(p, true);
        save('night_porter');
        break;
      case 'red_pole':
        butcher(w, p, true);
        save('han_unbound', true);
        p.on('head');
        p.collar(0.099, 0.029, 0.098, WINE, MAT.cloth, 12);
        p.rod([-0.053, 0.097, -0.072], [-0.184, 0.036, -0.169], 0.02, RED, 4, MAT.cloth, 0.008);
        save('han');
        poleman(p, false);
        save('toll_collector');
        poleman(p, true);
        save('pressure_chief');
        butcher(w, p, false);
        save('brass_butcher');
        break;
      case 'visor_blade':
        barricade(p, false);
        save('rail_captain');
        barricade(p, true);
        save('stair_marshal');
        sun(p);
        save('dimming_sun');
        break;
      case 'visor_gunner':
        sniper(p);
        save('sniper');
        rupture(p);
        save('blue_rupture');
        grenadier(p);
        save('grenadier', true);
        charge(p.grip('L'), [0, 0.021, 0], 0.89);
        save('throwing');
        break;
      case 'painted_knife':
        chapel(p, 'bell_runner');
        save('bell_runner');
        chapel(p, 'pale_sister');
        save('pale_sister');
        break;
      case 'lantern_smoker':
        chapel(p, 'masked_orderly');
        save('masked_orderly');
        break;
      case 'rope_dart':
        threaded(p, true);
        save('glass_eel');
        threaded(p, false);
        save('red_thread');
        break;
    }
    let longest: Uint16Array | null = null;
    for (const part of this.pieces.values()) if (!longest || part.length > longest.length) longest = part;
    if (longest) g.idx.push(...longest);
  }
  attach(geometry: BufferGeometry) {
    if (this.pieces.size) {
      this.mesh = geometry;
      this.wear(null);
    }
  }
  wear(id: Fitting | null) {
    const g = this.mesh;
    if (!g || id === this.selected) return;
    this.selected = id;
    const part = id ? this.pieces.get(id) : undefined;
    if (part) {
      const index = g.index!;
      index.array.set(part, this.start);
      index.clearUpdateRanges();
      index.addUpdateRange(this.start, part.length);
      index.needsUpdate = true;
    }
    g.setDrawRange(0, this.start + (part?.length ?? 0));
  }
}
