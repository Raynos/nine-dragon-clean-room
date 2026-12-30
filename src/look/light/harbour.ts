// A descending camera used to see the same dots as one 500 m up. The bay
// and the low city are now in metres, in the same place from every terrace.
// The ground is part of the sky. The houses are one batch of solid shapes.
import * as THREE from 'three/webgpu';
import { cameraProjectionMatrix, mx_noise_float } from 'three/tsl';
import { abs, atan, attribute, cameraPosition, cameraViewMatrix, clamp, dot, exp, float, floor, fract, fwidth, hash, length, max, min, mix, normalGeometry, positionGeometry, pow, sin, smoothstep, sqrt, step, vec2, vec3, vec4 } from '../tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const TAU = 2 * Math.PI, PIERS = 72;
const amber = (): N => vec3(1, .53, .21);
const colour = (a: N): N => mix(mix(amber(), vec3(.48, .82, 1), step(.61, a)), vec3(1, .25, .18), step(.91, a));
// The surveyor and the shader use the same coast.
const BENDS = [[3, .8, 90], [5, -.6, 58], [11, 1, 24]] as const;
function coast(a: number): number { let r = 660; for (const [n, p, h] of BENDS) r += Math.sin(a * n + p) * h; return r; }
function coastAt(a: N): N { let r = float(660); for (const [n, p, h] of BENDS) r = r.add(sin(a.mul(n).add(p)).mul(h)); return r; }

interface View { eye: N; d: N; across: N; pixel: N; sun: N; under: N; sky: N; lamps: N; time: N }

// The roads between the warehouses, picked out at night by groups of
// moving lamps. As a pixel covers more than a lane take their mean.
function land(v: View, p: N, px: N, bank: N): N {
  const grid = vec2(p.x.add(p.y.mul(.24)), p.y.sub(p.x.mul(.24))).add(sin(p.yx.mul(.003)).mul(62));
  const district = mx_noise_float(grid.div(250)) as N;
  const parcel = hash(dot(floor(grid.div(21)).add(800), vec2(1, 2281)));
  const marks = abs(fract(grid.div(vec2(312, 236))).sub(.5)).mul(vec2(312, 236));
  const highway = min(marks.x, marks.y), kerb = min(highway, abs(bank.sub(8)));
  const road = smoothstep(15, 0, kerb), strip = smoothstep(4, .25, abs(kerb.sub(2)));
  const local = vec2(grid.x, grid.y.add(v.time.mul(6))).div(15), spot = length(fract(local).sub(.5));
  const lamp = smoothstep(.21, .01, spot).mul(step(.86, hash(dot(floor(local).add(2000), vec2(1, 3137)))));
  const dots = road.mul(.12).add(strip.mul(parcel.mul(1.25))).add(lamp.mul(.45)).add(step(.83, parcel).mul(.035));
  const busy = clamp(district.mul(.95).add(.66), .025, 1);
  const land = v.under.mul(parcel.mul(.08).add(.16)).mul(busy.mul(.36).add(.7));
  return land.add(amber().mul(mix(.032, dots, smoothstep(34, 7, px)).mul(v.lamps).mul(busy)));
}

// The lit parapets and their reflections share a quay number.
function signal(n: N): N {
  const id = hash(n.add(491));
  return colour(fract(id.mul(131))).mul(id.mul(id).mul(id).mul(1.8).add(.04));
}

function water(v: View, p: N, px: N): N {
  // Short crossing ripples break up the image of each lamp. Filter the
  // shorter waves first on the far side of the sound.
  const a = mx_noise_float(p.mul(vec2(.21, .13)).add(vec2(v.time.mul(.47), 0))) as N;
  const b = mx_noise_float(p.mul(vec2(.55, .33)).add(vec2(3, v.time.mul(.68)))) as N;
  const rough = a.mul(smoothstep(20, 2, px)).add(b.mul(.72).mul(smoothstep(9, .7, px)));
  const gleam = pow(max(dot(v.across, v.sun.xz), 0), 82);
  const glow = gleam.mul(pow(max(.02, rough.mul(.86).add(.47)), 3));
  const sky = v.sky.mul(mix(.066, .16, smoothstep(.86, .05, v.d.y.negate()))).mul(rough.mul(.35).add(1));
  // Intersect the reflected ray with the opposite bank. Start on a circle,
  // then correct the distance with the actual shore at that bearing.
  const along = dot(v.eye.xz, v.across), side = v.eye.x.mul(v.across.y).sub(v.eye.z.mul(v.across.x));
  const reach = (r: N): N => sqrt(max(0, r.mul(r).sub(side.mul(side)))).sub(along);
  const angle = (depth: N): N => { const at = v.eye.xz.add(v.across.mul(depth)); return atan(at.y, at.x); };
  const depth = reach(coastAt(angle(reach(float(660)))).add(34));
  const h = depth.mul(v.d.y.negate()).div(max(.001, length(v.d.xz))).sub(v.eye.y).max(0);
  const id = angle(depth).div(TAU).add(.5).mul(PIERS);
  const projected = id.add(rough.mul(h.mul(.002).add(.26)));
  const narrow = smoothstep(.42, .02, abs(fract(projected).sub(.5)));
  const source = signal(floor(projected).mod(PIERS));
  const light = source.mul(smoothstep(285, 8, h)).mul(narrow).mul(rough.mul(.74).add(.19).max(0)).mul(v.lamps);
  return sky.add(vec3(1, .53, .25).mul(glow).mul(.72)).add(light);
}

/** The gorge has a river of its own which runs past the carriage even
 * when the camera is standing still (hills.ts). */
export function harbour(air: N, eye: N, d: N, sun: N, under: N, sky: N, lamps: N, time: N): N {
  const across = d.xz.div(max(length(d.xz), .0001)).toVar();
  const v: View = { eye, d, across, pixel: max(length(fwidth(d)).mul(.62), .00028), sun, under, sky, lamps, time };
  const down = max(.0001, d.y.negate());
  const t = min(9000, max(1, eye.y).div(down)).toVar('waterline');
  const p = eye.xz.add(d.xz.mul(t)).toVar('shorePosition'), px = v.pixel.mul(t).div(max(.12, down));
  const bank = length(p).sub(coastAt(atan(p.y, p.x)));
  const below = mix(water(v, p, px), land(v, p, px, bank), smoothstep(px.negate(), px, bank));
  return mix(air, below, exp(t.div(-3200)).mul(smoothstep(.003, .035, down)));
}

interface House { x: number; z: number; base: number; high: number; wide: number; deep: number; turn: number; seed: number; pier: number }

/** Factories and warehouses on the shore, then clusters of housing on
 * longer streets up the hillside. Owners of neighbouring lots build to
 * the same line. The nearer rows are the same on a phone. */
function blocks(phone: boolean): House[] {
  const all: House[] = [];
  let seed = 2142;
  const next = (): number => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let row = 0; row < (phone ? 9 : 15); row++) {
    const count = PIERS + row * 4, offset = row ? next() : 0;
    for (let i = 0; i < count; i++) {
      const a = (i + offset + .5) * TAU / count - Math.PI;
      const r = coast(a) + 42 + row * 81;
      const zone = .5 + .21 * Math.sin(a * 5 + .9) + .19 * Math.sin(a * 9 + .15 * row) + .1 * Math.sin(a * 17 + row);
      if (next() < .16 - zone * .15) continue;
      const block = r * TAU / count, n = Math.max(1, Math.round(block / (next() * 28 + 22)));
      const angle = a + (next() - .5) * .46;
      for (let j = 0; j < n; j++) {
        const bearing = a + ((j + .5) / n - .5) * TAU / count;
        const deep = 21 + next() * 38, wide = block / n * (.62 + next() * .31);
        const metres = r + (next() - .5) * (69 - deep);
        const x = Math.cos(bearing) * metres, z = Math.sin(bearing) * metres;
        const high = 3.4 * Math.floor(3 + next() * 7 + next() ** 2 * zone * (row ? 66 : 22));
        const h = { x, z, base: 0, high, wide, deep, turn: angle, seed: next(), pier: row === 0 ? i : -1 };
        all.push(h);
        if (high > 75 || next() < .23) all.push({ ...h, base: high, deep: deep * .53, wide: wide * .41, high: next() * 8 + 3, pier: -1 });
      }
    }
  }
  // The city is painted behind the playable one. Draw whole terraces from
  // the furthest one in. Put a roof's water tank after the house it sits on.
  return all.sort((a, b) => b.x * b.x + b.z * b.z - (a.x * a.x + a.z * a.z) || a.base - b.base);
}

/** A single opaque background draw. Put its depth on the far plane after
 * projection. The 900 m camera still sees the far bank with true parallax.
 * Draw it last so a street or a ceiling rejects the hidden pixels before
 * lighting a single window. The depth buffer stays the playable city's. */
export function oppositeBank(sun: N, under: N, lamps: N, phone: boolean, reversed = false): THREE.Mesh<THREE.InstancedBufferGeometry, THREE.MeshBasicNodeMaterial> {
  const list = blocks(phone), n = list.length, box = new THREE.BoxGeometry(1, 1, 1), g = new THREE.InstancedBufferGeometry();
  g.setIndex(Array.from(box.index!.array).filter((i) => box.attributes.normal.getY(i) > -.5));
  for (const k of ['position', 'normal']) g.setAttribute(k, box.attributes[k]);
  const centre = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  const size = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
  const style = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2);
  list.forEach((b, i) => {
    centre.setXYZW(i, b.x, b.base + b.high / 2, b.z, b.seed);
    size.setXYZW(i, b.deep, b.high, b.wide, b.pier);
    style.setXY(i, Math.cos(b.turn), Math.sin(b.turn));
  });
  g.setAttribute('iHarbour', centre); g.setAttribute('iPlot', size); g.setAttribute('iTurn', style); g.instanceCount = n;
  const m = new THREE.MeshBasicNodeMaterial({ fog: false, depthWrite: false });
  m.name = 'harbour, opposite bank';
  const at = attribute('iHarbour', 'vec4'), plot = attribute('iPlot', 'vec4'), turn = attribute('iTurn', 'vec2');
  const rotate = (v: N): N => vec3(v.x.mul(turn.x).sub(v.z.mul(turn.y)), v.y, v.z.mul(turn.x).add(v.x.mul(turn.y)));
  const p = positionGeometry.mul(plot.xyz), place = rotate(p).add(at.xyz);
  const clip = (cameraProjectionMatrix as N).mul(cameraViewMatrix.mul(vec4(place, 1)));
  m.vertexNode = vec4(clip.xy, reversed ? 0 : clip.w, clip.w);
  const normal = rotate(normalGeometry), roof = step(.5, normalGeometry.y);
  const to = place.sub(cameraPosition), dist = length(to);
  const sunward = clamp(dot(normal, sun), 0, 1);
  const x = p.x.mul(normalGeometry.z).sub(p.z.mul(normalGeometry.x)), y = p.y.add(plot.y.mul(.5));
  const uv = vec2(x.div(3.2), y.div(3.4)), room = floor(uv), q = abs(fract(uv).sub(.5));
  const thick = length(fwidth(uv)), half = thick.mul(.21).min(.24), clear = smoothstep(1.75, .65, thick);
  const pane = smoothstep(half.add(.29), float(.29).sub(half), q.x).mul(smoothstep(half.add(.28), float(.28).sub(half), q.y));
  const row = hash(room.y.add(at.w.mul(997)));
  const who = hash(room.x.add(1024).mul(421).add(room.y).add(at.w.mul(7999)));
  const lights = step(row.mul(.34).add(.44), who).mul(who.mul(.80).add(.16));
  const glow = mix(colour(at.w), vec3(.87, .8, .64), step(.53, row)).mul(mix(.082, lights.mul(pane), clear));
  const pier = step(0, plot.w), strip = smoothstep(2.4, .6, abs(y.sub(plot.y).add(2.7))).mul(pier);
  const sign = signal(plot.w).mul(strip);
  const concrete = mix(vec3(.95, .89, .78), vec3(.45, .62, .78), at.w);
  const body = under.mul(concrete).mul(sunward.mul(.49).add(.22)).mul(smoothstep(-5, 100, y).mul(.62).add(.46));
  const shade = body.mul(mix(.86, pane.mul(.40).oneMinus(), clear));
  const wall = shade.add(glow.add(sign).mul(lamps));
  const lit = mix(wall, under.mul(concrete).mul(.42), roof);
  m.colorNode = mix(under.mul(.7), lit, exp(dist.div(-1880)));
  const mesh = new THREE.Mesh(g, m);
  mesh.name = m.name; mesh.frustumCulled = false; mesh.renderOrder = 1000;
  return mesh;
}
