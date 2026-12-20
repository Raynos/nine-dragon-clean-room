// A fishmonger on a hill builds each aquarium level, packing the legs to
// the grade. All six tanks share a draw for the moving schools and air.
import * as THREE from 'three/webgpu';
import { streetSet } from '../look/ranges';
import type { FishPump } from '../chapter/fish-pump';
import type { Vec } from '../core/hook';
import { SQUARE_Y } from '../ground/atlas';
import { Geo, PY, PZ, S, V3, xform } from '../look/geo';
import { abs, attribute, float, fract, length, min, mix, normalWorldGeometry, positionGeometry, sin, smoothstep, sqrt, step, uniform, vec3 } from '../look/tsl';
import { BOATS, GLASS, TANKS } from '../places/stack/market';
import { BOTH, JADE, LINEN, STEEL, workshopMetal } from './hoist';
import { Aerator } from './fish-pump';
import { legends } from './plates';
import { ivy } from './yard';
import { silkMaterial, silkPanels } from './silk';
import { ring } from './ring';
import { Prop, type Site } from './foundry';
import iceModel from './foundry/market-ice.ndp?url&no-inline';
import breamModel from './foundry/market-bream.ndp?url&no-inline';
import basketModel from './foundry/market-basket.ndp?url&no-inline';
import pricesModel from './foundry/market-prices.ndp?url&no-inline';
import scaleModel from './foundry/market-scale.ndp?url&no-inline';
import { barrows, foodDeck, gate, textiles } from './trades';

const PI = Math.PI, NIGHT = 0x202a2b, BRASS = 0xb49148, INK = 0x1e3035;
const GILT = 0xfac859, RED = 0xb83a22, BLACK = 0x34231f;
const rand = (i: number) => { const n = Math.sin(i * 41.37 + 0.681) * 28351.207; return n - Math.floor(n); };

function lights() {
  const m = new THREE.MeshBasicNodeMaterial(), t = uniform(0), a = uniform(1), b = uniform(1), open = uniform(0);
  const swim = uniform(0), oxygen = uniform(1);
  const c = attribute('aCol', 'vec4'), p = positionGeometry;
  const is = (k: number) => float(1).sub(step(0.35, abs(c.w.sub(k))));
  const on = is(S.emissive).add(is(S.rubber).mul(a)).add(is(S.gold).mul(b))
    .mul(oxygen.mul(0.82).add(0.18)).add(is(S.tile).mul(open)).add(is(S.paper).mul(float(1).sub(open)));
  const caustic = sin(p.x.mul(5).add(sin(p.y.mul(5).add(t))).add(t)).add(sin(p.z.mul(8).add(p.y.mul(7)).sub(t.mul(0.69))));
  m.name = 'Spray • illuminated tank backs and pilot lights';
  m.colorNode = c.rgb.mul(on.mul(caustic.mul(0.075).add(1)).add(0.032));
  return { m, t, a, b, open, swim, oxygen };
}

// Shape in unit half-heights. The forked tail opens aft and the paired
// fins cant out from the belly. Both flank patterns survive a turn.
function fish(g: Geo, id: number, big: boolean) {
  const orange = [0xfc6c1a, 0xffb731, 0xe94d18, 0xfcde9f][id % 4];
  const body = id % 3 === 1 ? LINEN : orange;
  g.hex(body).sphere(1, 0, 0, 0, big ? 24 : 8, big ? 12 : 5, 0.89, 1.66, 0.61);
  g.hex(orange).grid(big ? 15 : 5, big ? 14 : 4, (u, v, o) => {
    const d = 2 * v - 1;
    o.set(-1.19 - u * (1.13 + 0.98 * Math.abs(d)), (0.33 + u * 0.89) * d - u * u * 0.21, Math.sin(5 * v + u) * 0.2 * u);
  }, 1, 1, true);
  g.hex(orange).grid(4, 2, (u, v, o) => o.set(0.39 - u * 1.62 - v * 0.31, 0.45 + v * (0.67 + 0.28 * Math.sin(PI * u) - 0.4 * u), 0), 1, 1, true);
  for (const d of BOTH) {
    g.hex(orange).grid(4, 1, (u, v, o) => o.set(0.41 - v * (0.83 + 0.76 * u), -0.32 + v * (u - 1) * 0.66, d * (0.51 + 0.38 * v)), 1, 1, true);
    if (id % 3 === 1 || big) g.hex(RED).sphere(0.426, 0.51, 0.39, d * 0.394, 7, 4, 0.78, 1.29, 0.52);
    g.hex(BLACK).sphere(0.174, 1.187, 0.18, d * 0.428, big ? 12 : 6, big ? 6 : 3, 1, 1, 0.416);
    if (big) {
      g.hex(LINEN).sphere(0.065, 1.233, 0.224, d * 0.494, 8, 4);
      for (let i = 0; i < 5; i++) {
        const y = i * 0.26 - 0.52;
        for (let j = 0; j < 5; j++) {
          const x = 0.18 - 0.296 * j - (i % 2) * 0.134;
          const z = 0.61 * Math.sqrt(1 - x * x / 2.76 - y * y / 0.8);
          g.hex(j % 2 ? GILT : 0xd74819).sphere(0.185, x, y, d * z, 8, 4, 0.787, 1.01, 0.36);
        }
      }
    }
  }
}

function schools(phone: boolean, clock: ReturnType<typeof lights>) {
  const shoal = new Geo(), attr: number[] = [], rise: number[] = [];
  for (const [i, [x, y, z, w]] of GLASS.entries()) {
    for (let j = 0; j < (phone ? 7 : 14); j++) {
      const id = j + i * 31, s = 0.071 + 0.089 * rand(id);
      const cx = x + (rand(id + 32) - 0.5) * (w - 3.56), cz = z + (rand(id + 93) - 0.5) * 0.24;
      const shape = new Geo();
      fish(shape, id, false);
      const h = 1.281 + rand(id + 11) * 1.274;
      shoal.add(shape, xform(cx, y + h, cz, 0, s));
      for (let k = 0; k < shape.vertexCount; k++) {
        attr.push(cx, cz, id * 1.361, 0.36 + rand(id + 83) * 0.38);
        rise.push(2.625 - h);
      }
    }
    for (let j = 0; j < (phone ? 15 : 42); j++) {
      const k = shoal.vertexCount, id = j + i * 32, d = j % 2 ? 1 : -1;
      shoal.hex(0x8ee4da).sphere(0.009 + 0.025 * rand(id), x + d * (w * 0.33 + rand(id) * 0.19), y + 0.934, z + 0.371, 4, 3);
      for (let n = k; n < shoal.vertexCount; n++) {
        attr.push(0, 0, rand(id + 19), -0.318 - rand(id + 43) * 0.31);
        rise.push(rand(id + 51));
      }
    }
  }
  const geo = shoal.build();
  geo.setAttribute('swim', new THREE.Float32BufferAttribute(attr, 4));
  geo.setAttribute('rise', new THREE.Float32BufferAttribute(rise, 1));
  geo.boundingSphere!.radius += 2.3;
  const m = new THREE.MeshBasicNodeMaterial();
  const a = attribute('swim', 'vec4'), p = positionGeometry, c = attribute('aCol', 'vec4');
  // As the aerators lose pressure, bubbles die away and the carp
  // gather at the surface. Each fish rises as a whole, fins included.
  const lift = attribute('rise', 'float'), air = clock.oxygen;
  const t = clock.swim, angle = t.mul(a.w).add(a.z), turn = sin(angle.add(PI / 2));
  const ease = sqrt(turn.mul(turn).add(0.089)), dx = turn.div(ease), dz = sin(angle).mul(0.297).div(ease);
  const u = p.x.sub(a.x), v = p.z.sub(a.y).add(sin(t.mul(8.1).add(a.z).add(u.mul(11))).mul(min(0, u)).mul(0.25));
  const move = vec3(a.x.add(sin(angle).mul(1.12)).add(dx.mul(u)).sub(dz.mul(v)),
    p.y.add(sin(angle.mul(2.4)).mul(0.107)).add(lift.mul(float(1).sub(air))), a.y.add(dx.mul(0.168)).add(dx.mul(v)).add(dz.mul(u)));
  const height = mix(-0.23, fract(angle.negate()).mul(1.91), step(lift, air));
  const bubbles = p.add(vec3(sin(angle.mul(6)).mul(0.057), height, 0));
  m.positionNode = mix(bubbles, move, step(0, a.w));
  m.colorNode = c.rgb.mul(normalWorldGeometry.y.mul(0.43).add(1.08)).mul(air.mul(0.51).add(0.49));
  m.name = 'Goldfish Steps • breathing and turning schools';
  return new THREE.Mesh(geo, m);
}

// A tap redirects the return stream onto the camera beside that tank.
// Seed the drops on the nozzle, with a short rising jet and wider splash
// as the water hits the glass. Both pumps share one transparent draw.
function spray(phone: boolean, clock: ReturnType<typeof lights>) {
  const g = new Geo();
  for (const { bit, yaw, panel: [x, y, z] } of TANKS) {
    g.at(x, y + 0.743, z, yaw).surf(bit === 1 ? S.rubber : S.gold);
    for (let i = 0; i < (phone ? 62 : 129); i++) {
      const r = i % 4 ? 0.017 : 0.077;
      g.color(rand(i + 6), rand(i * 3), rand(i + 88)).grid(1, 1, (u, v, out) =>
        out.set(0.746 + (u - 0.5) * r, (v - 0.5) * r, 0.132), 1, 1, true);
    }
    g.pop();
  }
  const geo = g.build(), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  geo.boundingSphere!.radius += 2;
  const seed = attribute('aCol', 'vec4'), f = attribute('aFace', 'vec4');
  const t = fract(clock.t.mul(1.731).add(seed.r)), u = smoothstep(0.39, 0.83, t);
  const side = step(12, seed.w), d = float(1).sub(side.mul(2));
  const on = float(1).sub(mix(clock.a, clock.b, side)), spread = u.mul(0.72).add(t.mul(0.24));
  const ripple = seed.g.sub(0.5).mul(spread);
  m.positionNode = positionGeometry.add(vec3(t.mul(d).mul(1.219).add(ripple),
    t.mul(float(1.718).sub(t.mul(1.531))).add(seed.b.sub(0.5).mul(spread)),
    d.mul(t.mul(0.221).add(ripple))));
  m.colorNode = vec3(0.52, 1.186, 1.617);
  m.opacityNode = on.mul(float(1).sub(smoothstep(0.1, 0.5, length(f.xy.sub(0.5)))))
    .mul(float(0.86).sub(t.mul(0.617)));
  m.name = 'Aquarium spray';
  return new THREE.Mesh(geo, m);
}

function aquarium(g: Geo, lit: Geo, phone: boolean) {
  for (const [i, [x, y, z, w, d, bit]] of GLASS.entries()) {
    const yaw = d === 1 ? 0 : PI;
    g.at(x, y, z, yaw); lit.at(x, y, z, yaw);
    const surface = bit === 1 ? S.rubber : bit === 2 ? S.gold : S.emissive;
    // Two stepped plinths with slotted motor grilles and wet enamel trim.
    g.hex(INK).box(w, 1.516, 1.45, 0, 0.004);
    g.hex(JADE).box(w, 0.19, 1.576, 0, 0.829).box(w, 0.328, 1.578, 0, 3.146);
    for (const side of BOTH) {
      const a = side * (w / 2 - 0.12);
      g.hex(NIGHT).post(0.225, 3.77, 1.526, a, -0.646);
      g.hex(BRASS).box(0.069, 2.306, 0.061, a, 1.968, 0.753);
      for (let j = 0; j < 4; j++) g.hex(STEEL).box(1.781, 0.039, 0.056, a * 0.54, 0.286 + j * 0.104, 0.727);
      for (const k of [0.773, 3.159]) g.hex(BRASS).box(0.195, 0.053, 1.603, a, k);
      g.hex(BRASS).tube([V3(a * 0.791, 0.293, 0.766), V3(a * 0.791, 1.148, 0.766),
        V3(a * 0.934, 1.148, 0.766), V3(a * 0.934, 3.153, 0.766)], 0.04, 7);
    }
    g.hex(STEEL).box(w, 0.069, 1.513, 0, 2.992);
    lit.surf(surface).color(0.11, 2.27, 1.39).box(w - 0.125, 0.068, 0.054, 0, 3.086, 0.793);
    lit.box(w - 0.43, 0.016, 0.059, 0, 2.883, 0.711);
    for (let j = 0; j < 11; j++) {
      const k = 0.22 + 0.057 * j;
      lit.color(0.024 * k, 0.427 * k, 0.417 * k).box(w - 0.391, 0.196, 0.082, 0, 1.017 + j * 0.19, -0.717);
    }
    for (let j = 0; j < (phone ? 22 : 51); j++) {
      const n = i * 31 + j, x = (w - 0.533) * (rand(n + 3) - 0.5);
      g.hex([0x867864, 0xb5aa78, 0x397872][j % 3]).sphere(0.07 + rand(n) * 0.11, x, 0.941, rand(n + 7) - 0.47, 6, 3, 0.62, 1.19);
      if (j % 2) continue;
      const h = 0.33 + 0.82 * rand(n + 25);
      g.hex(j % 4 ? 0x2e9476 : 0x78c170).grid(2, 6, (u, v, out) => out.set(
        x + (u - 0.5) * (1.03 - v) * 0.191 + Math.sin(v * 5 + j) * 0.19, 0.92 + v * h, -0.467 + 0.069 * Math.sin(v * 4.17) + u * 0.064), 1, 1, true);
    }
    if (bit) {
      const plate = TANKS[bit - 1].panel;
      g.hex(NIGHT).box(1.059, 0.932, 0.148, 0, plate[1] - y, 0.712);
      g.hex(BRASS).box(0.988, 0.851, 0.089, 0, plate[1] - y, 0.759);
      g.hex(NIGHT).box(0.907, 0.771, 0.029, 0, plate[1] - y, 0.789);
      for (const side of BOTH) g.hex(STEEL).box(0.047, 2.079, 0.078, side * 0.409, 1.943, 0.654);
      g.hex(BRASS).tube([V3(0.432, 1.573, 0.829), V3(0.667, 1.573, 0.885),
        V3(0.667, 2.131, 0.947), V3(0.746, 2.187, 0.982)], 0.041, 8, true);
      g.hex(STEEL).box(0.131, 0.518, 0.263, 1.524, 2.887, 0.789);
      g.hex(LINEN).box(0.471, 0.368, 0.519, 1.524, 2.641, 0.948);
      g.hex(INK).cyl(0.143, 0.148, 0.132, 12, 1.524, 2.641, 1.101, 'z');
      lit.surf(surface).color(3.16, 0.196, 0.047).sphere(0.065, 1.524, 2.641, 1.219, 7, 4);
    }
    if (i % 2) ivy(g, -w * 0.34, 3.37, 0.763, 1.04, 1.28, phone);
    g.pop(); lit.pop();
  }
  // The landing's hanging trade sign is a large hammered copper goldfish.
  const gold = new Geo();
  fish(gold, 0, true);
  g.add(gold, xform(-61.91, 9.983, 56.32, -PI / 2, 0.762));
  for (const z of [55.393, 56.599]) g.hex(NIGHT).cyl(0.019, 0.019, 1.83, 6, -61.91, 10.172, z);
}


// S = scale, B = bream, I = ice crock, R = rattan.
const stock = ['RBBSI', 'ISBBR', 'IBBSB', 'RSBBI', 'RIBSB', 'BSBBI'];
const boardX = (i: number) => i % 3 === 2 ? 0 : (i % 2 ? -1 : 1) * 1.994;

// The two banks face each other across the cut. Everything sits on the
// level worktop, including at the upper end of the sloping street.
function counterStock(group: THREE.Group, paint: THREE.Material, phone: boolean) {
  const scales: Site[] = [], ice: Site[] = [], bream: Site[] = [], baskets: Site[] = [], prices: Site[] = [];
  for (const [i,x] of BOATS.entries()) {
    const y = -2 - (x + 20) * .2, d = x < -40 ? -1 : 1, z = 56 - 3.527 * d;
    const angle = d < 0 ? PI : 0;
    if (boardX(i)) prices.push([x + boardX(i)*d, y + 1.782, z - .231*d, angle, 1.06]);
    for (let k=-2; k<=2; k++) {
      const a = x + k*1.094*d, b = y + .9345, c = z + .037*d;
      const yaw = angle + (rand(i*5+k) - .5)*.14;
      switch (stock[i][k+2]) {
        case 'S': scales.push([a,b,c,angle,1.84]); break;
        case 'R': baskets.push([a,b,c,yaw,1.26]); break;
        case 'I': ice.push([a,b,c,yaw,1.11]); break;
        case 'B': bream.push([a,b,c,yaw,1.36]); break;
      }
    }
  }

  const scale = new Geo(), box = new Geo(), crock = new Geo(), tray = new Geo(), board = new Geo();
  scale.hex(JADE).box(.63, .099, .41, 0, .0495).cyl(.199, .107, .611, 8, 0, .3055);
  scale.hex(BRASS).cyl(.171, .388, .182, 10, 0, .689);
  scale.hex(NIGHT).cyl(.263, .263, .079, 14, 0, .362, .172, 'z');
  scale.hex(LINEN).cyl(.218, .218, .037, 14, 0, .362, .24, 'z');
  scale.at(0, .362, .269, 0, 0, .369).hex(RED).box(.026, .179, .044, 0, .062).pop();
  box.hex(BRASS).cyl(.247, .31, .14, 10, 0, .07, 0, 'y');
  box.hex(0xefc285).cyl(.294, .294, .032, 10, 0, .149);
  crock.hex(0x489884).cyl(.197, .225, .35, 10, 0, .175);
  crock.hex(0xa0ced3).cyl(.208, .208, .035, 10, 0, .35);
  tray.hex(LINEN).box(.674, .068, .421, 0, .034);
  tray.hex(0x74a2a1).sphere(.079, 0, .068, 0, 6, 4, .44, 3.04, 1.26);
  board.hex(BRASS).box(.827, .616, .053, 0, .308);
  board.hex(INK).box(.779, .573, .052, 0, .309, .014);
  for (let j=0; j<3; j++) board.hex(LINEN).box(.562,.018,.01,0,.154+.15*j,.044);
  const reach = phone ? 9 : 14;
  return [
    new Prop(group, 'Wet market scales', scaleModel, scales, reach, [scale.build().scale(1/1.84,1/1.84,1/1.84), paint]),
    new Prop(group, 'Silver bream', breamModel, bream, reach, [tray.build(), paint]),
    new Prop(group, 'Ice crocks', iceModel, ice, reach, [crock.build(), paint]),
    new Prop(group, 'Rattan baskets', basketModel, baskets, reach, [box.build(), paint]),
    new Prop(group, 'Catch prices', pricesModel, prices, reach, [board.build(), paint]),
  ];
}

function catchOfTheDay(g: Geo, phone: boolean) {
  for (const [i, x] of BOATS.entries()) {
    const y = -2 - (x + 20) * 0.2, d = x < -40 ? -1 : 1, z = 56 - 3.527 * d;
    g.at(x, y, z, d < 0 ? PI : 0);
    // Tin tubs packed on ice. Over the counter a corrugated service
    // shutter, two curved rails and the monger's old green pan scale.
    g.hex(i % 2 ? JADE : STEEL).box(5.739, 1.41, 0.827, 0, 0.067);
    // Bake soft contact into the top only. The shutter shades the back
    // edge and shorter shadows follow each tray and the feet of the scale.
    g.hex(LINEN).box(5.747, .173, .85, 0, .848, 0, PY);
    const start = g.vertexCount, cols = phone ? 52 : 86, rows = phone ? 8 : 12;
    g.grid(cols, rows, (u, v, p) => p.set((u - .5) * 5.747, .9345, (.5 - v) * .85), 5.747, .85);
    for (let j=0; j<=rows; j++) for (let c=0; c<=cols; c++) {
      const px = (c / cols - .5) * 5.747, pz = (.5 - j / rows) * .85;
      const slot = Math.max(-2, Math.min(2, Math.round(px / 1.094)));
      const kind = stock[i][slot+2], dial = kind === 'S', crock = kind === 'I';
      const dx = Math.max(0, Math.abs(px - slot * 1.094) - (dial || crock ? .19 : kind === 'R' ? .299 : .41));
      const dz = Math.max(0, Math.abs(pz - .037) - (dial ? .155 : crock ? .154 : .238));
      const shade = 1 - .68 * Math.exp(-(dx*dx + dz*dz) * 66) - .28 * Math.exp(-Math.max(0, pz + .35) * 9);
      const at = 4 * (start + j*(cols+1) + c);
      for (let channel=0; channel<3; channel++) g.col[at+channel] *= shade;
    }
    g.hex(NIGHT).box(5.641, 3.147, 0.069, 0, 2.427, -0.393);
    // The boards cast a short shadow down the shutter. Each slat catches
    // light on its lower lip, and loses it near the awning and counter.
    const chalk = boardX(i);
    for (let k = 0; k < 15; k++) {
      const h = 1.053 + .201 * k, n = phone ? 19 : 36;
      g.hex(k % 4 ? 0x49716e : 0x3a615d).box(5.577, .177, .076, 0, h, -.341, PZ);
      const start = g.vertexCount;
      g.grid(n, 1, (u, v, p) => p.set((u-.5)*5.577, h+(v-.5)*.177, -.303), 5.577, .177);
      for (let j=0; j<2; j++) for (let t=0; t<=n; t++) {
        const px = (t/n-.5)*5.577, py = h+(j-.5)*.177;
        const big = Math.max(0, Math.abs(px)-1.4)**2 + Math.max(0, Math.abs(py-2.575)-.36)**2;
        const small = Math.max(0, Math.abs(px-chalk)-.4)**2 + Math.max(0, Math.abs(py-2.064)-.332)**2;
        const shade = (j ? .91 : 1.034) * (1 - .48*Math.exp(-big*43) - (chalk ? .51*Math.exp(-small*52) : 0)) *
          Math.min(1, .62+(py-.95)*.73, .32+(3.62-py)*.59);
        const at = 4*(start+j*(n+1)+t);
        for (let channel=0; channel<3; channel++) g.col[at+channel] *= Math.max(.12, shade);
      }
    }
    if (chalk) g.hex(BRASS).cyl(.018, .018, .135, 6, chalk, 2.652, -.256, 'z');
    for (const side of BOTH) {
      g.hex(INK).post(0.139, 4.773, 0.161, side * 2.843, -0.612, -0.28);
      g.hex(BRASS).box(0.085, 3.154, 0.044, side * 2.843, 2.51, -0.182);
      g.hex(STEEL).tube([V3(side * 2.753, 2.319, -0.34), V3(side * 2.753, 3.231, 0.919), V3(side * 2.753, 3.46, 0.924)], 0.043);
      if (i % 2) ivy(g, side * 2.485, 3.337, -0.198, 0.889, 1.94, phone);
    }
    g.at(0, 3.616, 0.371, 0, 0.186);
    g.hex(i % 2 ? RED : JADE).box(6.246, 0.099, 1.471);
    for (let j = -5; j <= 5; j++) g.hex(LINEN).box(0.152, 0.119, 1.472, j * 0.55);
    g.hex(STEEL).box(6.252, 0.137, 0.11, 0, -0.047, 0.731);
    g.surf(S.emissive).color(0.441, 1.731, 1.81).box(5.964, 0.036, 0.081, 0, -0.134, 0.711).surf(S.concrete);
    g.pop();
    for (let j = -10; j <= 10; j++) g.hex(STEEL).box(0.151, 0.386, 0.033, j * 0.246, 0.451, 0.419);
    g.hex(INK).box(2.906, 0.77, 0.158, 0, 2.656, -0.201);
    g.pop();
  }
}

/** The long gate is visible from Covered Road before any of the counters.
 * On phones keep just this one span available from the first frame. */
export class MarketGate {
  readonly mesh: THREE.Mesh;
  private local = new THREE.Vector3();
  constructor(scene: THREE.Scene) {
    const g = new Geo();
    gate(g, true);
    this.mesh = streetSet(g.build(), workshopMetal());
    this.mesh.name = 'West Market • entrance';
    this.mesh.position.y = SQUARE_Y;
    scene.add(this.mesh);
  }
  update(eye: Vec): void {
    this.local.set(eye.x, eye.y - SQUARE_Y, eye.z);
    this.mesh.visible = this.mesh.geometry.boundingBox!.distanceToPoint(this.local) < 43;
  }
}

export class Market {
  readonly group = new THREE.Group();
  private readonly lamp = lights();
  private readonly pump: Aerator;
  private readonly props: Prop[];
  private readonly school: THREE.Mesh;
  private readonly jets: THREE.Mesh;
  private readonly sections: THREE.Mesh[] = [];
  private readonly local = new THREE.Vector3();
  constructor(scene: THREE.Scene, private phone: boolean, separateGate = false) {
    this.group.name = 'West Market';
    this.group.position.y = SQUARE_Y;
    const lit = new Geo(), cloth = new Geo(), paint = workshopMetal();
    for (const build of [gate, ring, textiles, barrows, catchOfTheDay, (g: Geo) => foodDeck(g, lit, phone), (g: Geo) => aquarium(g, lit, phone)]) {
      if (separateGate && build === gate) continue;
      const geo = new Geo();
      build(geo, phone);
      if (build === textiles) silkPanels(cloth, geo, phone);
      const mesh = streetSet(geo.build(), paint);
      this.sections.push(mesh);
      this.group.add(mesh);
    }
    const covers = streetSet(cloth.build(), silkMaterial(this.lamp.t, phone));
    this.sections.push(covers);
    this.group.add(covers);
    this.props = counterStock(this.group, paint, phone);
    this.pump = new Aerator(paint, phone);
    this.group.add(this.pump.group);
    this.school = schools(phone, this.lamp);
    this.jets = spray(phone, this.lamp);
    this.group.add(new THREE.Mesh(lit.build(), this.lamp.m), this.school, this.jets);
    legends(this.group, [
      ...BOATS.map((x, i) => [
        i % 2 ? '海鮮' : '鮮魚', i % 2 ? 'Seafood' : 'Fresh catch', x, 0.656 - (x + 20) * 0.2, x < -40 ? 59.625 : 52.375, 2.831, x < -40 ? PI : 0, i % 2 ? 'ink' : 'jade',
      ] as const),
      ['雲吞麵', 'Wonton noodles', -18.466, .89, 18.288, 2.52, PI, 'wine'],
      ['鮮蝦餃', 'Shrimp dumplings', -18.466, .89, 44.588, 2.52, 0, 'jade'],
      ['冰室', 'Ice room', -19.461, 1.436, 47, 3.823, PI / 2, 'wine'],
      ['點心', 'Steamed buns', -19.007, -1.437, 28.435, 2.711, PI / 2, 'gold'],
      ['秤房', 'Weigh House', -53.626, -7.943, 11.129, 3.46, 0, 'wine'],
      ['西市', 'West Market', -42.503, -7.938, 32.249, 3.347, PI, 'jade'],
      ['金魚階', 'Goldfish Steps', -61.943, 8.836, 55.99, 3.689, -PI / 2, 'wine'],
      ['金魚階', 'Goldfish Steps', -61.886, 8.836, 55.99, 3.689, PI / 2, 'wine'],
    ]);
    scene.add(this.group);
  }

  detachDetails(): void { for (const prop of this.props) prop.release(); }

  update(eye: Vec, seconds: number, rescued = false, blinds = 0, pump?: FishPump['state'] | null) {
    this.local.set(eye.x, eye.y - SQUARE_Y, eye.z);
    for (const prop of this.props) prop.update(this.local, seconds);
    const reach = this.phone ? 43 : 62;
    this.group.visible = this.sections.reduce((any, section) => {
      section.visible = section.geometry.boundingBox!.distanceToPoint(this.local) < reach;
      return any || section.visible;
    }, false);
    if (!this.group.visible) return;
    this.school.visible = Math.hypot(eye.x + 46, eye.y - SQUARE_Y - 4, eye.z - 56) < (this.phone ? 34 : 48);
    this.pump.group.visible = this.school.visible;
    if (this.pump.group.visible) this.pump.update(seconds, pump);
    this.jets.visible = blinds !== 0 && this.school.visible;
    // Integrate speed so a saved tank never jumps across a full swim cycle.
    const dt = Math.max(0, Math.min(0.12, seconds - this.lamp.t.value));
    this.lamp.oxygen.value = pump?.oxygen ?? 1;
    this.lamp.swim.value += dt * (0.22 + 0.78 * this.lamp.oxygen.value);
    this.lamp.t.value = seconds;
    this.lamp.open.value = rescued ? 1 : 0;
    this.lamp.a.value = blinds & 1 ? 0 : 1;
    this.lamp.b.value = blinds & 2 ? 0 : 1;
  }
}
