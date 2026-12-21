// The identifying pieces stay on the same actor in a conversation, a fight
// and a body on the ground. The exchangeable tools live in adversary.ts.
import { MAT } from './geo';
import type { Wardrobe } from './garments';
import { Forge, type Finish, type Pt, IRON, INK, LEAD, STEEL, SILVER, BRASS, GOLD, RED, WINE, HIDE, BONE, JADE, INDIGO, ICE, CORAL } from './raider';

const signs = [-1, 1];

function disk(p: Forge, pos: Pt, r: number, coat: Finish, centre: Finish) {
  const [x, y, z] = pos;
  p.rod([x, y, z - 0.016], [x, y, z], r, coat, 8);
  p.rod([x, y, z], [x, y, z + 0.005], r * 0.71, centre, 6);
  p.box([x, y, z + 0.007], r * 0.35, r * 0.35, 0.009, coat);
}

// Red sash over an old leather belt. Loose brass studs, a square-holed
// coin at the collar, dark bands and the pull of the wrap at the wrist.
function carp(w: Wardrobe, p: Forge) {
  const chief = !!w.out.chrome,
    runner = !!w.out.band;
  if (chief) {
    p.forearm('R').collar(0.196, 0.043, 0.071, IRON);
    p.collar(0.229, 0.014, 0.059, BRASS);
    p.on('head');
    p.rod([-0.071, -0.008, 0.026], [-0.093, -0.013, 0.029], 0.012, GOLD, 6);
    return;
  }
  p.on('hips');
  p.box([0, 0.014, 0.133], 0.27, 0.067, 0.02, HIDE, MAT.leather);
  p.box([0, 0.021, 0.155], 0.071, 0.056, 0.018, BRASS);
  p.box([0.005, 0.024, 0.164], 0.044, 0.032, 0.01, IRON);
  for (const s of signs) {
    p.box([s * 0.102, 0.014, 0.146], 0.017, 0.077, 0.012, BRASS);
    p.forearm(s > 0 ? 'L' : 'R');
    for (const y of [0.162, 0.213]) p.collar(y, 0.018, runner ? 0.046 : 0.054, HIDE, MAT.leather);
    p.collar(0.18, 0.012, runner ? 0.045 : 0.053, GOLD, runner ? MAT.cloth : MAT.metal);
    p.on('hips');
  }
  p.on('chest');
  if (runner) {
    p.rod([-0.157, 0.197, 0.089], [0.154, -0.194, 0.102], 0.033, IRON, 4, MAT.leather);
    p.rod([-0.082, 0.129, 0.119], [0.034, -0.076, 0.13], 0.009, GOLD, 4);
    p.box([0.034, -0.065, 0.137], 0.044, 0.071, 0.043, BRASS);
    p.box([0.03, -0.048, 0.159], 0.03, 0.016, 0.01, IRON);
    p.box([-0.035, 0.064, -0.154], 0.324, 0.254, 0.103, OX, MAT.leather);
    p.box([-0.035, 0.112, -0.213], 0.328, 0.135, 0.036, HIDE, MAT.leather);
  } else {
    disk(p, [0.087, 0.077, 0.144], 0.039, GOLD, WINE);
    // Multiple toggles interrupt the bright diagonal binding.
    for (let i = 0; i < 3; i++) {
      const y = 0.017 - i * 0.054,
        x = 0.04 - i * 0.028;
      p.rod([x - 0.053, y, 0.121], [x + 0.022, y, 0.139], 0.009, INK, 5, MAT.cloth);
      p.rod([x + 0.014, y - 0.012, 0.143], [x + 0.014, y + 0.012, 0.143], 0.007, BRASS, 5);
    }
    if (w.out.cap) {
      p.on('head');
      p.box([0, 0.093, 0.091], 0.121, 0.033, 0.023, IRON, MAT.leather);
      disk(p, [0, 0.095, 0.112], 0.023, BRASS, RED);
    } else {
      p.on('armR');
      p.plate(
        [
          [-0.079, 0.073, 0.092, -0.043],
          [0.02, 0.099, 0.109, -0.024],
          [0.072, 0.068, 0.06],
        ],
        OX,
        MAT.leather
      );
      p.rod([-0.105, 0.002, 0.073], [0.026, 0.016, 0.1], 0.011, BRASS, 4);
    }
  }
}
const OX = [0.165, 0.041, 0.014, 1];

function visor(w: Wardrobe, p: Forge) {
  const leader = !!w.out.fins,
    rifle = w.out.held === 'smg',
    white = !!w.out.hood;
  const steel = leader ? STEEL : white ? SILVER : LEAD;
  p.on('head');
  for (const sign of signs) {
    const x = sign * 0.079;
    p.rod([x * 0.95, 0.033, -0.016], [x * 1.28, 0.033, -0.016], 0.041, IRON, 8);
    p.rod([x * 1.26, 0.033, -0.016], [x * 1.35, 0.033, -0.016], 0.03, steel, 6);
    if (leader) {
      p.rod([x * 0.91, 0.026, 0.061], [x * 0.32, -0.019, 0.129], 0.019, LEAD, 4);
      p.rod([x * 0.32, -0.019, 0.13], [0, -0.049, 0.124], 0.012, STEEL, 4);
      p.rod([x * 0.09, 0.142, 0.081], [x * 0.48, 0.098, 0.111], 0.009, steel, 4);
    } else {
      p.rod([x, 0.064, 0.059], [x * 0.61, 0.067, 0.095], 0.009, STEEL, 4);
      p.rod([x * 0.61, 0.067, 0.095], [0, 0.071, 0.11], 0.008, IRON, 4);
      p.box([x * 0.68, 0.041, 0.092], 0.014, 0.034, 0.014, INK);
    }
  }
  if (leader) {
    // A narrow hooked nose and the three slotted vents of a beak.
    p.plate(
      [
        [-0.06, 0.003, 0.003, 0, 0.126],
        [-0.027, 0.018, 0.021, 0, 0.131],
        [0.016, 0.024, 0.024, 0, 0.119],
        [0.047, 0.009, 0.01, 0, 0.112],
      ],
      LEAD
    );
    for (let i = 0; i < 3; i++) p.box([0, -0.01 - i * 0.013, 0.153], 0.031 - i * 0.004, 0.004, 0.009, INK);
  }
  if (leader) {
    // The hood turns under the lip of the helmet while the breastplate
    // stays on the rib cage. Keep both clear of the chin when he nods.
    p.on('neck');
    p.rod([0, -.052, 0], [0, .087, 0], .101, INK, 14, MAT.cloth, .084);
    p.rod([0, .008, 0], [0, .022, 0], .101, LEAD, 14, MAT.metal, .099);
  }
  p.on('chest');
  // The straps follow the torso while the articulated caps turn with the arms.
  const z = leader || rifle ? 0.172 : 0.136;
  for (const sign of signs) {
    p.rod([sign * 0.137, 0.201, 0.075], [sign * 0.115, -0.047, z - 0.036], 0.04, INK, 4, MAT.leather);
    if (!leader) {
      p.box([sign * 0.126, 0.124, z - 0.037], 0.067, 0.053, 0.036, steel);
      p.box([sign * 0.126, 0.123, z - 0.016], 0.037, 0.027, 0.014, INK);
    }
    p.on(sign > 0 ? 'armL' : 'armR');
    p.shell([
      [-.082, .091, .099, sign * .044],
      [-.063, .108, .114, sign * .044],
      [.012, .112, .119, sign * .035],
      [.071, .084, .09, sign * .022],
      [.096, .045, .051, sign * .01],
    ], leader ? IRON : steel);
    if (leader) {
      p.shell([[-.069,.104,.111,sign*.044],[-.055,.112,.118,sign*.044]], LEAD);
      p.rod([sign*.145,-.027,0], [sign*.155,-.027,0], .026, BRASS, 8);
      p.rod([sign*.155,-.027,0], [sign*.16,-.027,0], .015, INK, 6);
    } else {
      p.rod([sign * .087, -.025, .11], [sign * .021, .013, .119], .008, STEEL, 4);
    }
    p.forearm(sign > 0 ? 'L' : 'R');
    p.collar(0.21, 0.034, 0.066, IRON);
    p.collar(0.184, 0.017, 0.07, steel);
    p.on('chest');
  }
  if (leader) {
    // A single swept keel with folded wings, echoing the crest on the visor.
    const edge = [...w.out.faceplate!.glow, 1];
    p.plate([[-.076,.009,.009,0,.142],[.071,.067,.028,0,.167],[.165,.016,.012,0,.142]], IRON);
    for (const s of signs) {
      p.plate([[-.042,.006,.012,s*.028,.153],[.096,.068,.022,s*.077,.158],
        [.163,.051,.018,s*.106,.129],[.196,.009,.008,s*.139,.102]], LEAD);
      p.rod([s*.013,.051,.194], [s*.144,.162,.148], .015, INK, 5, MAT.metal, .01);
      p.rod([s*.013,.052,.206], [s*.144,.163,.156], .004, edge, 5, MAT.glow, .002);
      p.rod([s*.04,.011,.178], [s*.136,.098,.18], .007, IRON, 5, MAT.metal, .004);
    }
    p.plate([[-.015,.002,.003,0,.171],[.075,.019,.011,0,.198],[.131,.004,.006,0,.174]], BRASS);
  } else for (let i = 0; i < 3; i++) {
    const y = 0.081 - i * 0.064;
    p.plate(
      [
        [y - 0.046, 0.073, 0.019, 0, z - 0.019],
        [y - 0.024, 0.111, 0.021, 0, z - 0.012],
        [y + 0.02, 0.107, 0.016, 0, z - 0.013],
      ],
      i === 1 ? IRON : steel
    );
    p.box([0, y - 0.012, z + 0.009], 0.093, 0.008, 0.007, INK);
  }
  if (leader) {
    p.on('hips');
    for (const s of signs) {
      p.box([s * 0.134, 0.007, 0.127], 0.098, 0.134, 0.082, LEAD);
      p.box([s * 0.134, 0.041, 0.161], 0.104, 0.058, 0.029, INK);
      p.box([s * 0.134, 0.043, 0.179], 0.047, 0.011, 0.009, [...w.out.faceplate!.glow, 1], MAT.glow);
    }
    p.on('chest');
    for (const s of signs) {
      p.rod([s * 0.124, 0.059, -0.104], [s * 0.202, 0.206, -0.18], 0.099, IRON, 7);
      p.rod([s * .204, .16, -.16], [s * .313, .205, -.234], .062, INK, 8, MAT.metal, .038);
      p.rod([s * .282, .192, -.213], [s * .299, .199, -.225], .049, LEAD, 8, MAT.metal, .046);
    }
  }
}

function opera(w: Wardrobe, p: Forge) {
  const general = !!w.out.flags;
  const colour = general ? BRASS : w.out.coil ? JADE : BONE;
  p.on('chest');
  disk(p, [0, 0.088, 0.156], general ? 0.064 : 0.041, colour, INK);
  for (const s of signs) {
    p.on('chest');
    p.rod([s * 0.021, 0.11, 0.148], [s * 0.145, 0.188, 0.084], 0.012, colour, 6);
    p.on(s > 0 ? 'armL' : 'armR');
    p.plate(
      [
        [-0.051, 0.08, 0.094, s * 0.043, 0],
        [0.014, 0.098, 0.11, s * 0.026, 0],
        [0.074, 0.071, 0.063, s * 0.012],
      ],
      general ? WINE : INDIGO
    );
    p.rod([s * 0.091, -0.026, 0.089], [s * 0.011, -0.02, 0.103], 0.012, colour, 5);
    if (general) {
      p.rod([s * 0.046, 0.012, 0.099], [s * 0.046, 0.012, 0.123], 0.029, GOLD, 7);
      p.rod([s * 0.039, 0.043, -0.004], [s * 0.17, 0.146, -0.076], 0.074, RED, 5, MAT.cloth, 0.012);
      p.rod([s * 0.09, 0.021, -0.002], [s * 0.221, 0.099, -0.064], 0.041, GOLD, 5, MAT.metal, 0.009);
    }
    p.forearm(s > 0 ? 'L' : 'R');
    p.collar(0.164, 0.025, 0.076, colour);
    p.collar(0.222, 0.019, 0.069, colour);
  }
  p.on('hips');
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.071;
    p.box([x, 0.006, 0.144], 0.068, 0.074, 0.033, colour);
    p.box([x, 0.006, 0.164], 0.047, 0.049, 0.013, INK);
  }
  if (general) {
    p.on('chest');
    for (let i = 0; i < 3; i++) {
      const y = -0.032 - i * 0.048;
      p.plate(
        [
          [y - 0.032, 0.139, 0.013, 0, 0.126],
          [y - 0.006, 0.159, 0.017, 0, 0.132],
          [y + 0.017, 0.161, 0.014, 0, 0.123],
        ],
        i === 0 ? BRASS : WINE
      );
      for (const s of signs) p.box([s * 0.109, y - 0.013, 0.151], 0.024, 0.018, 0.012, GOLD);
    }
  }
}

function dead(p: Forge) {
  for (const s of signs) {
    p.on('chest');
    for (let i = 0; i < 8; i++) {
      const y = 0.181 - 0.034 * i,
        x = s * (0.136 - 0.0025 * i * i);
      p.rod([x, y, 0.12], [x, y, 0.158], 0.021, i % 3 === 0 ? BRASS : JADE, 6);
    }
    p.forearm(s > 0 ? 'L' : 'R');
    p.collar(0.185, 0.046, 0.078, HIDE, MAT.leather);
    p.collar(0.2, 0.014, 0.082, BRASS);
  }
  p.on('chest');
  disk(p, [0, -0.083, 0.148], 0.047, BRASS, JADE);
  p.box([0, -0.154, 0.146], 0.032, 0.093, 0.023, WINE, MAT.cloth);
}

export function livery(w: Wardrobe) {
  const o = w.out;
  if (!o.carp && !o.visor && !o.faceplate && !o.mask && !o.deadCap) return;
  const p = new Forge(w, 'chest');
  if (o.carp) carp(w, p);
  else if (o.faceplate || o.visor) visor(w, p);
  else if (o.mask) opera(w, p);
  else dead(p);
}
