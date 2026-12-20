// Flood Archive. The listening room and the two submerged bays share
// the pipe lift. Water, float, lock, lamps and controls read the chapter.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import { Geo, S, V3 } from '../look/geo';
import { ARCHIVE as A } from '../places/stack/archive';
import { FILES, STAIR_WELLS } from '../places/stack/archive-fittings';
import { type ArchiveState, consoleBank, pilotLamps, switches } from './archive-signals';
import { reservoirs } from './archive-water';
import { AMBER, BOTH, JADE, LINEN, OXIDE, STEEL, TIMBER, workshopMetal } from './hoist';
import { legends } from './plates';
import { ivy } from './yard';

const PI = Math.PI, LO = A.entry.y, HI = A.wai.y, DECK = A.west.y;
const RUST = 0x6d4633, MINT = 0x779888, DARK = 0x243338, BRASS = 0xbf9052;
const AQUA = 0x468888, INK = 0x162225, PLATE = 0x405352;
const rand = (k: number) => { const u = Math.sin(k * 8.173) * 4077.713; return u - Math.floor(u); };

function cabinets(g: Geo, phone: boolean) {
  for (const { start, z, n, y, d } of FILES) for (let i = 0; i < n; i++) {
    const x = start + (i + .5) * 1.31, skin = [JADE, PLATE, STEEL, AQUA][(i * 7 + n) % 4];
    g.at(x, y, z, d > 0 ? 0 : PI);
    g.hex(DARK).post(1.301, 4.64, .793, 0, 0, -.038);
    g.hex(BRASS).box(1.283, .108, .864, 0, 4.603);
    for (let j = 0; j < 7; j++) {
      const k = i * 7 + j + n, v = .471 + j * .61;
      if (k % 11 === 0 || j === 6 && i % 2) {
        for (let f = 0; f < 8; f++) {
          const h = .423 + .107 * rand(k + f);
          g.hex([TIMBER, LINEN, MINT, RUST][(k + f) % 4]).post(.127, h, .283, (f - 3.5) * .147, v - .276, .341);
          g.hex(LINEN).box(.087, .079, .013, (f - 3.5) * .147, v - .09, .489);
        }
        g.hex(BRASS).box(1.291, .053, .271, 0, v - .294, .39);
      } else {
        const t = k % 13 === 0 ? .131 : 0;
        g.hex(skin).box(1.215, .553, .132 + t, 0, v, .374 + t / 2);
        g.hex(BRASS).box(.433, .167, .035, 0, v + .088, .451 + t);
        g.hex(k % 6 === 0 ? 0xb58155 : LINEN).box(.396, .122, .017, 0, v + .092, .472 + t);
        if (!phone) g.hex(DARK).box(.207, .024, .005, -.045, v + .094, .483 + t);
        g.hex(BRASS).box(.348, .079, .094, 0, v - .109, .479 + t);
      }
    }
    if (d > 0 && i % 5 === 1) ivy(g, -.231, 4.706, .511, 1.284, 1.728, phone);
    g.pop();
  }
  for (let i = 0; i < 34; i++) {
    const x = 4.918 + rand(i + 42) * 16.419, z = -78.031 + rand(i) * 9.632;
    g.at(x, HI + .012 + .003 * (i % 5), z, i * 3.111);
    g.hex(i % 5 ? LINEN : TIMBER).box(.314, .008, .393);
    for (let j = 0; j < 6; j++) g.hex(STEEL).box(.19 - .053 * (j % 2), .003, .008, -.019, .005, -.107 + j * .031);
    g.hex(OXIDE).box(.067, .003, .061, .068, .006, .134);
    g.pop();
  }
}

function ceilings(g: Geo, lamp: Geo, phone: boolean) {
  for (const floor of [LO, HI]) {
    const upper = floor === HI, y = floor + (upper ? 5.86 : 6.989);
    g.hex(upper ? 0x5a4840 : INK).box(17.971, .22, 15.971, 13, y, -72);
    for (let j = 0; j < 11; j++) {
      const z = -79.458 + j * 1.484;
      g.hex(upper ? TIMBER : STEEL).box(18, .224, .142, 13, y - .202, z);
      if (j % 2 === 1) {
        for (const x of [6.958, 12.41, 18.437]) {
          g.hex(DARK).box(2.509, .202, .482, x, y - .379, z);
          lamp.surf(0).color(...(upper ? [1.744, 1.393, .691] : [.349, 2.327, 2.161]) as [number,number,number])
            .box(2.366, .058, .307, x, y - .503, z);
        }
      }
    }
    for (const [i, x] of [5.268, 8.717, 15.33, 20.921].entries()) {
      const r = i % 2 ? .134 : .188;
      g.hex(i % 2 ? JADE : OXIDE).cyl(r, r, 15.821, 9, x, y - .625, -79.916, 'z');
      for (let j = 0; j < 7; j++) g.hex(BRASS).cyl(r + .047, r + .047, .092, 9, x, y - .625, -79.316 + j * 2.256, 'z');
      if (phone && i % 2) continue;
      g.hex(INK).tube([V3(x, y - .303, -79.823), V3(x + .666, y - 1.149, -78.106),
        V3(x + .577, y - 1.266, -75.198), V3(x + .42, y - .419, -71.386),
        V3(x + .48, y - 1.534, -68.14), V3(x + .271, y - 1.323, -65.918), V3(x, y - .402, -64.119)], .037, 5);
    }
    for (const d of BOTH) {
      const x = 13 + d * 8.914;
      const z = d < 0 && !upper ? -69.28 : -76.486;
      g.hex(STEEL).box(.189, 5.524, .307, x, floor + 2.762, z);
      g.hex(MINT).box(.271, .419, .379, x, floor + .451, z);
    }
  }
  // Trunk pipes over the dry return passage slope with the stairs.
  for (const d of BOTH) {
    const z = -73 + d * 1.418;
    const u = -73 + d * 1.872;
    g.hex(BRASS).tube([V3(-10, LO + .97, u), V3(4, HI + .97, u)], .045, 7);
    g.hex(STEEL).tube([V3(-10, LO + .47, u), V3(4, HI + .47, u)], .089, 7);
    for (let j = 0; j < 23; j++) {
      const x = 3.525 - j * .584;
      g.hex(j % 2 ? AMBER : DARK).box(.284, .206, .087, x, LO + .851, -66 + d * 1.911);
      g.hex(j % 2 ? AMBER : DARK).box(.284, .24, .087, x, HI + (x - 4) * 8 / 14 + .681, -73 + d * 1.909);
    }
    g.hex(d > 0 ? JADE : OXIDE).tube([V3(4.231, HI + 3.368, z), V3(3.841, HI + 3.35, z),
      V3(-9.897, LO + 3.485, z), V3(-11.788, LO + 3.485, z),
      V3(-12.695, LO + 3.485, z + 1.36), V3(-12.695, LO + 3.485, -67.691 + d * .995),
      V3(-11.807, LO + 3.485, -66.001 + d * .995), V3(4.239, LO + 3.42, -66.001 + d * .995)], .157, 9);
    for (let j = 0; j < 5; j++) {
      const x = 3.17 - j * 2.842, y = HI + (x - 4) * 8 / 14 + 3.107;
      g.hex(STEEL).box(.314, .118, 3.884, x, y, -73);
      const post = 1.927 * d;
      g.hex(STEEL).post(.183, 3.372, .132, x, y - 3.231, -73 + post);
      g.hex(BRASS).box(.211, .167, .153, x, y - .671, -73 + post);
      g.hex(STEEL).post(.183, 3.311, .132, x, LO, -66 + post);
      g.hex(BRASS).box(.211, .167, .153, x, LO + .638, -66 + post);
      lamp.surf(0).color(.191, 1.627, 1.487).box(.147, .058, .771, x, y - .077, -73 + d * 1.222);
      g.hex(STEEL).box(.314, .118, 3.884, x, LO + 3.228, -66);
      lamp.surf(0).color(2.138, 1.218, .217).box(.147, .058, .771, x, LO + 3.151, -66 + d * 1.222);
    }
  }
}

function grating(g: Geo, x0: number, x1: number, z0: number, z1: number, y: number, paint: number) {
  const w = x1 - x0, d = z1 - z0, n = Math.ceil(w / .276);
  g.at((x0+x1)/2, y, (z0+z1)/2);
  g.hex(INK).box(w, .159, d, 0, -.115);
  for (let j = 0; j < n; j++) {
    const x = w * ((j + .5) / n - .5);
    g.hex(j % 3 ? STEEL : PLATE).box(w / n - .019, .071, d - .084, x, -.0355);
    for (const s of BOTH) g.hex(s > 0 && j % 2 ? INK : paint).box(w / n - .004, .067, .127, x, -.023, s * (d / 2 - .065));
  }
  for (const s of BOTH) {
    g.hex(paint).box(.116, .196, d, s * (w / 2 - .059), -.095);
    g.hex(paint).box(w, .106, .061, 0, -.113, s * (d / 2 - .028));
  }
  g.pop();
}

function landings(g: Geo, lamp: Geo) {
  for (const [i, [x0,x1]] of [[6.18, 9.5], [14.5,20.7]].entries()) {
    grating(g,x0,x1,-77.45,-73.18,DECK,AMBER);
    for (const x of [x0 + .204,x1 - .204]) for (const z of [-77.259,-73.488]) {
      g.hex(STEEL).cyl(.157,.157,1.721,8,x,LO,z);
      g.hex(BRASS).cyl(.211,.211,.166,8,x,LO+.072,z);
    }
    const [a,b] = i ? [16.55,19.05] : [6.45,8.9], m = (a+b) / 2;
    for (let j = 0; j < 9; j++) {
      const z = -69.2 - (j + .5) * .46, y = LO + .2 * (j + 1);
      g.hex(PLATE).box(b - a,.218,.461,m,y - .111,z);
      g.hex(AMBER).box(b - a,.066,.067,m,y - .034,z + .206);
      if (!(j % 2)) lamp.surf(0).color(.223,1.331,1.087).box(.611,.031,.036,m,y - .124,z + .237);
    }
    for (const x of STAIR_WELLS[i]) {
      g.hex(JADE).tube([V3(x, LO + 1.064, -69.221), V3(x, DECK + .978, -73.313)],.048,7);
      for (let j = 0; j < 4; j++) {
        const z = -69.278 - j * 1.338;
        g.hex(AMBER).post(.086,1.064 + j * .562,.086,x,LO,z);
        if (!j) lamp.surf(0).color(.173,2.134,1.749).box(.106,.216,.112,x,LO+.799,z);
      }
      g.hex(AQUA).grid(1,1,(u,v,o) => o.set(x,LO+v*(.458+1.367*u),-69.299-u*4.127),4.127,1.742,true);
    }
  }
  for (const [x0,x1] of [[4.289,6.301],[9.031,14.119],[14.357,16.394],[19.205,21.721]]) {
    const n = Math.ceil((x1 - x0) / 1.42);
    for (let j = 0; j <= n; j++) {
      const x = x0 + (x1 - x0) * j / n;
      g.hex(STEEL).post(.074,1.645,.118,x,LO,-69.309);
      for (const h of [.314,1.355]) g.hex(BRASS).box(.112,.128,.146,x,LO+h,-69.309);
    }
    g.hex(JADE).box(x1-x0,.066,.122,(x0+x1)/2,LO+1.645,-69.309);
    g.hex(BRASS).box(x1-x0,.034,.066,(x0+x1)/2,LO+.993,-69.318);
    g.hex(STEEL).box(x1-x0,.188,.125,(x0+x1)/2,LO+.091,-69.296);
    lamp.surf(0).color(.124,1.625,1.472).box(x1-x0,.029,.029,(x0+x1)/2,LO+.19,-69.216);
  }
  for (let j = 0; j < 15; j++) {
    const x = 4.891 + j * 1.146;
    g.hex(j % 2 ? JADE : STEEL).post(1.121,4.717,.631,x,LO,-79.593);
    for (let k = 0; k < 6; k++) {
      const y = LO + .427 + k * .735;
      g.hex(PLATE).box(1.034,.641,.081,x,y,-79.239);
      g.hex(BRASS).box(.354,.092,.062,x,y,-79.173);
      if (k > 1) g.hex(LINEN).box(.298,.067,.024,x,y+.152,-79.169);
    }
  }
}

function shutter(paint: THREE.Material) {
  const g = new Geo();
  g.at(14.24, 0, -72);
  for (let i = 0; i < 43; i++) {
    const z = (i - 21) * .368;
    g.hex(i % 4 ? STEEL : OXIDE).post(.074,6.596,.068,0,0,z);
    if (i % 4 === 1) g.hex(BRASS).box(.182,.463,.248,0,1.916,z);
  }
  for (let i = 0; i < 7; i++) g.hex(i === 0 ? AMBER : JADE).box(.133,.097,15.938,0,.091 + i*1.062);
  for (const s of BOTH) for (let i = 0; i < 29; i++) {
    const z = (i - 14) * .539;
    g.hex(i % 2 ? DARK : AMBER).box(.186,.284,.544,0,.634 + s*.229,z);
  }
  g.pop();
  const mesh = new THREE.Mesh(g.build(), paint);
  mesh.position.y = LO;
  return mesh;
}

function lift(g: Geo, lamp: Geo) {
  g.hex(DARK).box(.166,11.43,3.142,25,LO+5.604,-66.2);
  g.hex(STEEL).box(3.02,.192,3.04,23.5,LO-.246,-66.2);
  for (const d of BOTH) {
    const z = -66.2 + d * 1.49;
    g.hex(STEEL).box(2.997,11.469,.139,23.5,LO+5.602,z);
    g.hex(BRASS).post(.161,11.348,.077,24.813,LO,z - d*.153);
    g.hex(JADE).post(.217,11.411,.223,22.051,LO,z);
    for (let j = 0; j < 11; j++) {
      g.hex(MINT).box(2.913,.093,.046,23.503,LO+j+.281,z - d*.077);
      g.hex(AMBER).box(.279,.147,.271,22.051,LO+j+.103,z);
    }
  }
  for (const y of [LO,HI]) {
    g.hex(JADE).box(.376,.631,3.277,22.018,y+3.21,-66.2);
    g.hex(STEEL).box(.386,.207,2.489,22.018,y+2.826,-66.2);
    lamp.surf(1).color(2.6,.117,.046).box(.401,.086,1.379,22.018,y+2.827,-66.2);
    for (const s of BOTH) lamp.surf(2).color(.157,2.731,1.828).box(.408,.088,.512,22.018,y+2.827,-66.2+s*.936);
  }
}

export class FloodArchive {
  readonly group = new THREE.Group();
  private readonly lamps = pilotLamps();
  private readonly water;
  private readonly controls;
  private readonly gate: THREE.Mesh;
  private readonly filing: THREE.Mesh;

  constructor(scene: THREE.Scene, private readonly phone: boolean) {
    this.group.name = 'Flood Archive';
    const paint = workshopMetal(), g = new Geo(), lamp = new Geo(), deck = new Geo();
    cabinets(g, phone);
    ceilings(g, lamp, phone);
    consoleBank(this.group, g, lamp, phone);
    this.controls = switches(this.group, g, lamp, paint);
    landings(g, lamp);
    lift(g, lamp);
    grating(deck,-2.57,2.57,-1.58,1.58,0,JADE);
    for (const s of BOTH) {
      deck.surf(S.emissive).color(.261,1.583,1.126).box(4.957,.052,.079,0,-.038,s*1.511);
      deck.surf(S.concrete).hex(LINEN).tube([V3(s*.617,.013,-.416),V3(s*1.278,.013,0),V3(s*.617,.013,.416)],.026,5);
    }
    this.filing = new THREE.Mesh(deck.build(), paint);
    this.gate = shutter(paint);
    this.water = reservoirs(this.group, phone);
    this.group.add(new THREE.Mesh(g.build(), paint), new THREE.Mesh(lamp.build(), this.lamps.m), this.filing, this.gate);
    legends(this.group, [
      ['水浸檔案庫','Flood Archive',22.609,HI+3.183,-71,4.161,PI/2,'jade'],
      ['檔案庫','Flood Archive',13.336,HI+3.537,-78.956,5.197,0,'wine'],
      ['水泵房','Reservoir stairs',4.141,HI+3.141,-73,3.351,PI/2,'gold'],
      ['錄音室','Playback',3.849,HI+3.173,-73,3.416,-PI/2,'jade'],
      ['水閘','Transfer bay',8.317,LO+3.661,-64.853,4.861,PI,'ink'],
      ['戶籍','Housing records',17.756,LO+3.873,-79.104,4.117,0,'jade'],
      ['升降機','Pipe lift',21.816,HI+3.203,-66.2,2.716,-PI/2,'wine'],
      ['升降機','Pipe lift',21.816,LO+3.203,-66.2,2.716,-PI/2,'wine'],
    ]);
    scene.add(this.group);
  }

  update(eye: Vec, seconds: number, state?: ArchiveState | null) {
    this.group.visible = Math.hypot(eye.x - 9, eye.y - HI, eye.z + 71) < (this.phone ? 41 : 56);
    if (!this.group.visible) return;
    const p = state?.filing;
    this.filing.position.set(p?.x ?? 8, p?.y ?? LO + .45, p?.z ?? -74);
    this.water.t.value = seconds;
    this.water.west.value = (state?.west ?? LO + 1.32) - LO;
    this.water.east.value = (state?.east ?? LO + .62) - LO;
    this.gate.visible = !state || state.water === 'flooded' || state.water === 'channel' && state.progress < 1;
    this.controls.wheels[0].rotation.z = state?.water === 'flooded' || !state ? 0 : state.progress * 8.713;
    this.controls.wheels[1].rotation.z = state?.crank ? -2.331 : .412;
    this.controls.cassette.visible = !!state?.replay && !state.echo;
    this.lamps.update(state, seconds);
  }
}
