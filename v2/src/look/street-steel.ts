import type * as THREE from 'three/webgpu';
import { Geo, S, V3, xform, type Look, type KitChunk } from './index';
import { COVERED_ROAD, STAIR_LIGHTS, STREET_DOORS, stairFlight, type StreetBox, type StreetStair } from './street-plan';
import { pendant } from './street-shops';

const STAIR_MAIN_X=COVERED_ROAD.stairs[0].x0;
const GUNMETAL = 0x4b4740, RED = 0x902617, BRASS = 0xc39c63;

// The upper side is worn where people turn or reach for the handrail.
// Tint the existing tube rings. No transparent wear layer or texture.
export function handrail(g: Geo, a: THREE.Vector3, b: THREE.Vector3, phone: boolean) {
  const length=a.distanceTo(b), dir=b.clone().sub(a).normalize();
  const at=(metres:number)=>a.clone().addScaledVector(dir,metres);
  const sides=phone?8:12, start=g.vertexCount;
  const rings=[0,.095,.144,.186,.289,.319,.426,.563,.601];
  const offsets=[...rings,...rings.map(m=>length-m).reverse()];
  g.hex(RED).surf(S.paintedMetal).tube(offsets.map(at),.04,sides);
  for (let i=0;i<offsets.length;i++) {
    const d=Math.min(offsets[i],length-offsets[i]);
    if (d<.1 || d>.57) continue;
    for (let j=0;j<=sides;j++) {
      const top=Math.cos(j*2*Math.PI/sides);
      if(top<.17) continue;
      const contact=(1-Math.abs(d-.284)*3.75)*top;
      const scratch=.283*Math.sin(a.x*9.32+a.z+d*71+(j%sides)*4.71);
      const worn=Math.max(0,Math.min(1,(contact+scratch-.17)*1.73));
      const off=4*(start+i*(sides+1)+j);
      g.col[off]+=(.313-g.col[off])*worn;
      g.col[off+1]+=(.174-g.col[off+1])*worn;
      g.col[off+2]+=(.082-g.col[off+2])*worn;
    }
  }
  for (const sign of [1,-1]) {
    const cap=(d:number)=>at(sign===1 ? d : length-d);
    g.hex(0x48372b).surf(S.bareMetal).tube([cap(-.012),cap(.102)],.047,sides,true);
    g.hex(0xb6874d).tube([cap(-.015),cap(.012)],.049,sides,true);
    g.hex(0xd09b4e).tube([cap(.078),cap(.088)],.048,sides);
    // The slope would expose a small gap above the square post without the saddle.
    const p=cap(0);
    g.hex(0x735439).cyl(.044,.044,.071,sides,p.x,p.y-.072,p.z);
  }
}

function rail(g: Geo, a: THREE.Vector3, b: THREE.Vector3, phone: boolean): void {
  const rise = (t: number, h: number) => a.clone().lerp(b, t).add(V3(0, h, 0));
  const metres = a.distanceTo(b), sections = Math.max(1, Math.ceil(metres / 1.21));
  for (const h of [.09,.48]) g.hex(GUNMETAL).surf(S.bareMetal).tube([rise(0,h),rise(1,h)],.023,6,true);
  // The radio stair and the upper elbow where the walk turns to the wash.
  const turn=a.x===STAIR_MAIN_X || (a.y===6.5 && a.z<=-30.95 && a.x< -89);
  const worn=turn && metres>1.25;
  if(worn) handrail(g,rise(0,.96),rise(1,.96),phone);
  else g.hex(RED).surf(S.paintedMetal).tube([rise(0,.96),rise(1,.96)],.04,6,true);
  const n = sections * (phone ? 3 : 4);
  for (let i = 0; i <= n; i++) {
    const main = i % (n / sections) === 0, p = rise(i / n, 0);
    const d = main ? 0.051 : 0.019;
    g.hex(GUNMETAL).surf(S.bareMetal).post(d, 0.98, d, p.x, p.y - 0.018, p.z);
    if (main) {
      g.hex(0x71675d).box(0.119, 0.04, 0.119, p.x, p.y + 0.02, p.z);
      g.hex(BRASS).surf(S.gold).cyl(0.045, 0.045, 0.065, 6, p.x, p.y + 0.86, p.z, 'y', false);
    }
  }
}

// The tread rests on a shoe just above the stone. Chips collect along
// its return, outside the walking line, on the exposed side only.
function footplate(g: Geo, p: THREE.Vector3, phone: boolean) {
  const exposed = p.z<-25;
  g.at(p.x,p.y,p.z);
  g.hex(0x47382b).surf(S.bareMetal).box(.249,.037,.168,.033,.041,0);
  g.hex(0x8e5432).box(.131,.088,.103,0,.094,0);
  for(const u of [-.043,.107])for(const side of [-1,1]){
    g.hex(0x3d3025).cyl(.019,.019,.007,6,u,.059,side*.061);
    g.hex(0xbf9763).cyl(.013,.013,.015,6,u,.063,side*.061);
  }
  if(exposed) for(let i=0;i<(phone?11:22);i++){
    const size=.004+.012*(Math.sin(i*4.2)**2);
    g.at(.063+Math.sin(i*4.886)*.147,.031,-.091-.052*Math.sin(i*2.94)**2,i*2.462);
    g.hex([0x554c3e,0x706358,0x928171,0x433d39][i%4]).surf(S.stone)
      .cyl(size,size*.61,size*.837,i%2?3:4);
    g.pop();
  }
  g.pop();
}

function flight(g: Geo, s: StreetStair, phone: boolean): void {
  const { n, step, rise } = stairFlight(s);
  const z = (s.z0 + s.z1) / 2, width = s.z1 - s.z0;
  for (let i = 0; i < n; i++) {
    const x = s.x0 + (i + 0.5) * step, h = s.y0 + (i + 0.5) * rise;
    const nose = x - step / 2;
    g.hex(0x68635c).surf(S.concrete).box(Math.abs(step), 0.235, width, x, h - 0.132, z);
    g.hex(0x96867b).surf(S.bareMetal).box(Math.abs(step) + 0.024, 0.036, width + 0.024, x, h - 0.018, z);
    g.hex(i % 4 === 0 ? 0xe5ab53 : 0xa89a79).surf(S.paintedMetal).box(0.043, 0.02, width - 0.09, nose, h - 0.008, z);
    if (i % 4 === 0) for (const edge of [-1, 1]) {
      g.color(2, 1.25, 0.56).surf(S.emissive).box(0.012, 0.036, 0.21, nose - Math.sign(step) * 0.006, h - 0.087, z + edge * (width * 0.5 - 0.22));
    }
  }
  for (const w of [s.z0 + 0.052, s.z1 - 0.052]) {
    const p = V3(s.x0, s.y0, w), q = V3(s.x1, s.y1, w);
    rail(g, p, q, phone);
    if(s.x0===STAIR_MAIN_X) footplate(g,p,phone);
    const lower = V3(0, -0.198, 0);
    g.hex(0x68251b).surf(S.paintedMetal).tube([p.add(lower), q.add(lower)], 0.116, 5);
  }
}

/** A balanced rectangle of bolted lattice between posts, used under several landings. */
function truss(g: Geo, a: number, b: number, y: number, z: number): void {
  const n = Math.ceil((b - a) / 1.17), d = (b - a) / n;
  g.hex(0x623d2d).surf(S.paintedMetal);
  for (const h of [y - 0.075, y - 0.49]) g.box(b - a, 0.068, 0.1, (a + b) / 2, h, z);
  for (let i = 0; i < n; i++) {
    const u = a + d * i;
    g.hex(0x615850).surf(S.bareMetal).tube([V3(u, y - 0.075, z), V3(u + d / 2, y - 0.49, z), V3(u + d, y - 0.075, z)], 0.042, 4);
    g.hex(0x917251).box(0.119, 0.106, 0.115, u + d / 2, y - 0.476, z);
  }
}

/** Fins, tie plates, diagonals and drain pipes keep every span attached at both ends. */
function deck(g: Geo, b: StreetBox): void {
  const { x, y, z, hx, hy, hz } = b, wide = hx > hz, foot = y - hy, R = Math.max(hx, hz), d = Math.min(hx, hz);
  g.at(x, foot, z, wide ? 0 : Math.PI / 2);
  for (const t of [-1, 1]) {
    g.hex(0x5a3527).surf(S.paintedMetal).box(R * 2, 0.2, 0.1, 0, 0.054, t * d);
    if (R > 1.8) truss(g, -R, R, 0, t * (d - 0.05));
    if (R > 2) for (let u = -R + 0.33; u < R; u += 0.78) {
      g.hex(0x796552).surf(S.bareMetal).box(0.103, 0.39, 0.091, u, 0.015, t * (d + 0.017));
      g.hex(0xc4996e).box(0.032, 0.032, 0.104, u, 0.123, t * (d + 0.029));
    }
    g.hex(0xb19667).surf(S.gold).box(R * 2, 0.019, 0.056, 0, 2 * hy + 0.003, t * (d - 0.082));
  }
  for (let u = -R + 0.2; u < R; u += 0.98) g.hex(GUNMETAL).surf(S.bareMetal).box(0.126, 0.113, 2 * d - 0.04, u, -0.066, 0);
  g.pop();
}

function hookPlates(g: Geo): void {
  for (const h of COVERED_ROAD.anchors) {
    const outward = Math.atan2(h.x - h.land.x, h.z - h.land.z);
    g.at(h.x, h.y, h.z, outward);
    g.hex(0x342821).surf(S.bareMetal).box(0.58, 0.23, 0.15, 0, -0.18, -0.08);
    g.hex(0xb88338).surf(S.gold).box(0.49, 0.19, 0.05, 0, -0.16, 0);
    const loop = Array.from({ length: 13 }, (_, i) => V3(Math.cos(i * Math.PI / 6) * 0.147, 0.025 + Math.sin(i * Math.PI / 6) * 0.147, 0.029));
    g.hex(0xc19546).surf(S.gold).tube(loop, 0.035, 7);
    g.color(2.95, 1.68, 0.33).surf(S.emissive).tube(loop.map(p => V3(p.x, p.y, p.z + 0.031)), 0.012, 5);
    for (const u of [-0.19, 0.19]) g.hex(0x393636).surf(S.bareMetal).cyl(0.026, 0.026, 0.036, 6, u, -0.16, 0.025, 'z');
    g.pop();
  }
}

export function streetSteel(look: Look, chunk: KitChunk, g: Geo, small: Geo, Y: number): void {
  const phone = look.tier.name === 'phone';
  for (const b of COVERED_ROAD.boxes) {
    if (b.kind === 'rail') {
      const dx = Math.max(0, b.hx - 0.035), dz = Math.max(0, b.hz - 0.035);
      rail(g, V3(b.x - dx, b.y - b.hy, b.z - dz), V3(b.x + dx, b.y - b.hy, b.z + dz), phone);
    }
    if (b.kind === 'deck') deck(g, b);
  }
  for (const s of COVERED_ROAD.stairs) flight(g, s, phone);
  hookPlates(g);
  // One pulley-hung task lamp over the near end and a lamp in each stair well.
  // The wire stays above the landings and outside the throw of the hooks.
  for (const [x, z, h, drop, cool] of [[-106.1, -28.08, 5.5, 0.59, 0], ...STAIR_LIGHTS]) {
    const wall = z > -28 ? -24 : z < -33 ? -35.16 : -33;
    small.hex(0x605245).surf(S.bareMetal).box(0.122, 0.142, Math.abs(wall - z) + 0.22, x, h, (wall + z) / 2);
    small.tube([V3(x, h - 0.51, wall), V3(x, h, (wall + z * 3) / 4)], 0.043, 5);
    pendant(small, x, h, z, drop, !!cool);
    look.lamp({ x, y: Y + h - drop - 0.44, z, r: cool ? 0.51 : 1, g: cool ? 0.83 : 0.69, b: cool ? 1 : 0.46, power: x < -104 ? 26 : 17, radius: 7 });
  }
  // Separate circuits. The print of each manhole and grating is tied to the
  // road surface. Only the openings across them get an interruption in the kerb.
  for (const side of [1, -1]) {
    const front = side === 1 ? -33 : -24, z = front + 0.28 * side;
    for (let i = 0; i < 40; i++) {
      const x = -111.25 + 1.5 * i;
      small.hex(0x25282b).surf(S.bareMetal).box(1.49, 0.022, 0.25, x, 0.042, z);
      for (const v of [-0.124, 0.124]) small.hex(0x6a645c).box(1.49, 0.051, 0.035, x, 0.049, z + v);
      for (let u = -0.7; u < 0.733; u += phone ? 0.15 : 0.1) small.hex(0x706553).box(0.035, 0.022, 0.23, x + u, 0.064, z);
      if (!STREET_DOORS.some(d => d.z === front && x > d.x0 - 0.75 && x < d.x1 + 0.75)) {
        small.hex(0x827360).surf(S.concrete).box(1.485, 0.114, 0.135, x, 0.057, front + 0.067 * side);
      }
    }
  }
  // Under the bridge one can still read the way forward from the far sill.
  for (const x of [-89.15, -86.78, -65.28, -62.35, -107.25, -110.3]) {
    const h = x < -100 ? 5.45 : x < -83 ? 6.16 : 6.75;
    for (const z of [-30.65, -26.32]) {
      pendant(small, x, h, z, 0.42);
      look.lamp({ x, y: Y + h - 0.58, z, r: 1, g: 0.68, b: 0.41, power: 16, radius: 7.8 });
    }
    g.hex(0x584837).surf(S.bareMetal).box(0.197, 0.184, 9, x, h, -28.5);
  }
  // Each turn gets a plaque in the lintel and a matching tube on the side post.
  for (const d of STREET_DOORS) {
    const out = d.z === -33 ? 1 : -1, mid = (d.x0 + d.x1) / 2;
    for (const x of [d.x0 - 0.09, d.x1 + 0.09]) {
      g.hex(0x72342a).surf(S.paintedMetal).post(0.19, 4.57, 0.29, x, 0, d.z);
      g.color(1.14, 2.86, 2.16).surf(S.emissive).box(0.04, 2.3, 0.045, x, 2.48, d.z + out * 0.15);
    }
    g.hex(0x42342d).surf(S.bareMetal).box(d.x1 - d.x0 + 0.36, 0.2, 0.44, mid, 4.14, d.z);
    look.sign(chunk, d.id === 's4' ? 'goods-yard' : d.id === 's15' ? 'trains' : 'west-market', xform(mid, Y + 4.63, d.z + out * 0.225, out > 0 ? 0 : Math.PI), 0.84);
    look.lamp({ x: mid, y: Y + 3.65, z: d.z + 0.7 * out, r: 0.45, g: 0.97, b: 0.84, power: 19, radius: 7 });
  }
}
