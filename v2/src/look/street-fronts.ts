// Street-facing services, rooms and signs. Leave every path, the open train
// portals and the two light wells continuous through all storeys.
import { Geo, V3, S, xform, dressStack, type KitChunk, type Look } from './index';
import { cableSpan, lanternString, skyBridge } from './sets';
import { streetArcade } from './street-arcade';
import { rng } from './rng';
import { STREET, STAIR_BEND, STAIR_MAIN, TEA_BLADE, SKY_BRIDGES, PIGEON_ARCADE, BLUE_TOWEL } from './street-plan';

// Short bracket keeps the third window in view from the rail and street.
export const WASH_SIGN = ['kowloon-red', -93.496, 10.963, 1, 3.14, .223] as const;

const RUST = 0x903729, DARK = 0x433c32, SILVER = 0x999181;
type Face = 1 | -1;
const atWall = (out: Face) => out === 1 ? STREET.left : STREET.right;
const face = (out: Face) => out === 1 ? 0 : Math.PI;

/** A trade's projecting sign is held by a pair of welded arms and a power cable. */
export function blade(look: Look, chunk: KitChunk, g: Geo, id: string, x: number, y: number, z: number, yaw: number, h: number, Y = 0, reach = 0.25): void {
  const width = h * look.atlas.rect(id).aspect, centre = reach + width / 2;
  const gain = look.atlas.rect(id).spec.style === 'neon' ? 1.48 : undefined;
  look.sign(chunk, id, xform(x + Math.sin(yaw) * centre, y + Y, z + Math.cos(yaw) * centre, yaw - Math.PI / 2), h, { depth: 0.166, flicker: 0.16, gain });
  g.at(x, y, z, yaw);
  for (const k of [-1, 1]) {
    const u = k * (h * 0.5 + 0.021);
    g.hex(0x443830).surf(S.bareMetal).box(0.081, 0.073, reach + width + 0.1, 0, u, (width + reach) / 2);
    g.hex(0x846343).surf(S.gold).box(0.05, 0.07, 0.14, 0.041, u, reach + width - 0.14);
    g.hex(DARK).surf(S.bareMetal).box(0.19, 0.42, 0.116, 0, u, 0);
  }
  g.hex(0x443830).surf(S.bareMetal).tube([V3(0, h * 0.5 + 0.51, 0), V3(0, h * 0.5 + 0.035, reach + width * 0.71)], 0.022, 5);
  g.hex(0x282624).surf(S.rubber).tube([V3(0.08, h / 2, 0), V3(0.086, h / 2 - 0.25, reach * 0.52), V3(0.073, h / 2 - 0.26, reach)], 0.012, 4);
  g.pop();
}

/** A steel sash with a concrete return, security bars, glass and an aluminium drip. */
function windowBay(look: Look, chunk: KitChunk, g: Geo, out: Face, x: number, y: number, width: number, h: number, Y: number, seed: number): void {
  const wall = atWall(out), yaw = face(out), s = rng(Math.round(seed * 1e5)), bars = s.chance(0.42);
  const flush = out < 0 && x > -103 && x < -86 && y < 9;
  const setback = flush ? .074 : 0;
  g.at(x, y, wall - out * setback, yaw);
  g.hex(s.pick([0x806a58, 0x635f58, 0x616965, 0x867d69])).surf(S.concrete).box(width + 0.28, h + 0.22, 0.061, 0, h / 2, 0.028);
  g.hex(s.pick([0x715448, 0x445443, 0x62473d, 0x40403b])).surf(S.paintedMetal);
  for (const k of [-1, 1]) {
    g.box(0.082, h + 0.136, 0.16, k * (width / 2 + 0.04), h / 2, 0.108);
    g.box(width + 0.035, 0.071, 0.162, 0, h / 2 + k * (h / 2 + 0.032), 0.11);
  }
  const n = width > 1.6 ? 3 : 2;
  for (let i = 1; i < n; i++) g.box(0.038, h, 0.064, width * (i / n - 0.5), h * 0.5, 0.136);
  g.box(width, 0.046, 0.053, 0, h * 0.66, 0.146);
  g.hex(SILVER).surf(S.bareMetal).box(width + 0.36, 0.044, flush ? .195 : .28, 0, -0.083, flush ? .11 : .147);
  if (bars) {
    g.hex(0x594536).surf(S.bareMetal);
    for (let i = -width / 2 + 0.07; i < width / 2; i += look.tier.name === 'phone' ? 0.26 : 0.182) g.box(0.017, h + 0.074, 0.023, i, h / 2, 0.196);
    g.box(width + 0.18, 0.021, 0.029, 0, h * 0.3, 0.196);
  }
  if (s.chance(0.5) && !flush) {
    g.hex(s.pick([0x415b52, 0x7c5041, 0x71634c])).surf(S.corrugated)
      .at(0, h + 0.19, 0.293, 0, 0.165).box(width + 0.46, 0.043, 0.65).pop();
  }
  g.pop();
  // A drawn shade cuts the white glare immediately behind Shan's marker.
  // Keep both bulbs on. The existing pane material reads .5 as a dim room.
  const wash = out === 1 && Math.abs(x-BLUE_TOWEL.x) < .1 && y > BLUE_TOWEL.y;
  chunk.add('pane', xform(x, y + Y, wall + out * (.109-setback), yaw, width, h, 1), seed, { data: [width, h, n, wash ? .5 : .025] });
  if (s.chance(0.46)) {
    look.lamp({ x, y: y + Y + h - 0.1, z: wall + out * 0.76, r: 1, g: 0.71, b: 0.43, power: s.range(7, 11), radius: 5.7 });
  }
}

/** Face an open collector and its rings toward the road. */
export function waterMain(g: Geo, x: number, z: number, out: Face, base: number, h: number, r: number, paint: number, wheel: boolean): void {
  g.at(x, base, z, face(out));
  const w = r + 0.076;
  g.hex(paint).surf(S.paintedMetal).cyl(r, r, h, 9, 0, 0, w, 'y', false);
  for (let y = 0.27; y < h; y += 1.87) {
    g.hex(0x846858).surf(S.bareMetal).cyl(r + 0.026, r + 0.026, 0.092, 9, 0, y, w);
    g.hex(DARK).box(r * 2.7, 0.13, w, 0, y + 0.04, w / 2);
  }
  if (wheel) {
    g.hex(0x907254).surf(S.bareMetal).cyl(0.084, 0.079, 0.27, 9, 0, 1.27, w, 'z');
    const rim = Array.from({ length: 17 }, (_, i) => V3(0.155 * Math.cos(i * Math.PI / 8), 1.27 + 0.155 * Math.sin(i * Math.PI / 8), w + 0.305));
    g.hex(0xab291c).surf(S.paintedMetal).tube(rim, 0.018, 6);
    for (let i = 0; i < 8; i += 2) g.tube([rim[i], rim[i + 8]], 0.009, 4);
  }
  g.pop();
}

/** Full-size services, with returns around the ends of the crossing. */
function services(g: Geo, phone: boolean): void {
  for (const out of [1, -1] as const) {
    const z = atWall(out);
    for (const x of out > 0 ? [-109.1, -99.54, -92.82, -86.32, -79.54, -70.6, -62, -56] : [-109.6, STAIR_MAIN, -99.94, -88.38, -84.44, -78.88, -73.23, -64.28, -55.44]) {
      const clear = (x < -92.85 && x > -100.1) || (x < -87 && x > -102 && out < 0);
      // The main goes through the chase at shoulder level so the
      // stair corner stays clear, then steps out above the door.
      const inlet = x === STAIR_MAIN;
      const bottom = clear ? 7.2 : inlet ? STAIR_BEND + .35 : 0;
      if (inlet) {
        for (const [u,r,paint] of [[x,.119,RUST],[x+.258,.061,SILVER]]) {
          const y=STAIR_BEND, d=z-r-.076;
          g.hex(paint).surf(S.paintedMetal).tube([V3(u,y,z+.064),V3(u,y,d+.11),
            V3(u,y+.04,d+.04),V3(u,y+.13,d),V3(u,bottom,d)],r,9);
          g.hex(0x665949).surf(S.bareMetal).cyl(r+.022,r+.022,.042,9,u,y,z-.046,'z');
        }
        g.hex(0x56281e).surf(S.paintedMetal).box(.465,3.16,.062,x+.127,1.58,z-.03);
        for (const u of [x-.087,x+.342]) g.hex(0x946343).box(.027,3.12,.014,u,1.56,z-.067);
        g.hex(0x33302b).surf(S.bareMetal).box(.32,.585,.026,x+.127,1.295,z-.078);
        g.hex(0x9a3220).surf(S.paintedMetal).box(.294,.552,.018,x+.127,1.295,z-.096);
        for(let i=0;i<4;i++) g.hex(0x6b261b).box(.215,.023,.021,x+.127,1.466-i*.051,z-.109);
        g.hex(0xd1aa77).surf(S.gold).cyl(.028,.028,.021,7,x+.127,1.119,z-.124,'z');
      }
      waterMain(g, x, z, out, bottom, 13.53 - bottom, 0.119, RUST, !clear && !inlet);
      waterMain(g, x + 0.258, z, out, bottom, 13.53 - bottom, 0.061, SILVER, false);
    }
    // The incoming pipe turns the corner under the service roof, then rises
    // beside the stairs. Additional overlapping cable runs on insulated clips.
    g.at(-112, 0, z, face(out));
    for (let i = 0; i < 4; i++) {
      const w = 0.27 + i * 0.19, y = 5.14 - (i % 2) * 0.16;
      g.hex([0x825642, 0x846754, 0xae3522, 0x564e43][i]).surf(i === 2 ? S.paintedMetal : S.bareMetal)
        .tube([V3(0, y, w), V3(7.7 * out, y, w), V3(8.03 * out, y + 0.12, w), V3(8.17 * out, y + 0.43, w), V3(8.17 * out, 12.2, w)], i === 2 ? 0.12 : 0.066, 8);
    }
    for (let x = 0.52; x <= 7.6; x += 1.36) {
      g.hex(DARK).surf(S.bareMetal).box(0.08, 0.08, 1.05, x * out, 4.79, 0.48).box(0.07, 0.82, 0.07, x * out, 5.17, 0.96);
    }
    g.pop();
    for (let i = 0; i < (phone ? 2 : 4); i++) {
      const points = [];
      for (let j = 0; j < 80; j++) {
        const x = -112 + 0.76 * j;
        if (x >= -99.8 && x <= -92.8 && out > 0) continue;
        points.push(V3(x, 9.515 - i * 0.057 + 0.26 * Math.sin(x * 1.74 + i * 0.38), z + out * (0.42 + 0.05 * Math.sin(x * 0.4 + i))));
      }
      g.hex(i % 2 === 0 ? 0x252527 : 0x593b2a).surf(S.rubber).tube(points, i === 0 ? 0.033 : 0.019, 5);
    }
  }
}

/** The towel in the opening conversation hangs over the goods crossing.
 * Two bamboo poles hold the wash out from the windows. The stripes follow
 * the folds of the cloth rather than a flat card over the surface. */
function washRack(g: Geo, cloth: Geo, look: Look, Y: number): void {
  const { x, y, z } = BLUE_TOWEL;
  // Warm strip under the sill. Tuck it behind a folded shade so the lamp
  // grazes the blue thread and bamboo without competing with the gesture.
  g.hex(0x425d54).surf(S.paintedMetal)
    .box(1.381,.074,.411,x,10.391,-32.675)
    .box(1.381,.108,.044,x,10.362,-32.459);
  g.hex(SILVER).surf(S.bareMetal);
  for (const dx of [-.526,.526]) g.box(.049,.106,.391,x+dx,10.45,-32.717);
  g.color(2.901,1.753,.703).surf(S.emissive).box(1.21,.047,.11,x,10.325,-32.559);
  look.lamp({x:x-.492,y:Y+10.23,z:-32.237,r:1,g:.724,b:.454,power:5.83,radius:2.291});
  for (const k of [0, 1]) {
    const a = x + k * 1.48, b = y + 0.67;
    g.hex(0x765237).surf(S.timber).tube([V3(a, b, -33.24), V3(a, b, -30.77)], 0.029, 8);
    g.hex(0x4a4741).surf(S.bareMetal).box(0.13, 0.64, 0.13, a, b - 0.24, -32.91)
      .tube([V3(a, b - 0.55, -32.86), V3(a, b, -31.98)], 0.016, 6);
    for (const u of [-.34, .34]) {
      const peg = z+u;
      for (const side of [-1,1]) g.hex(0xc38643).surf(S.timber)
        .at(a+side*.038,b+.036,peg,0,0,-side*.12).box(.023,.163,.037).pop();
      g.hex(0x6f5141).surf(S.bareMetal).cyl(.022,.022,.052,6,a,b+.057,peg,'z');
    }
    // A folded towel goes over the rail. Its two layers meet at the
    // crown. The lighter side catches the tube under the window sill.
    const dye = k ? 0xc9b5a4 : 0x1588f2;
    cloth.hex(dye).surf(S.cloth).grid(4,1,(u,v,o) => {
      o.set(a+.038*Math.cos(Math.PI*u), b+.026+.036*Math.sin(Math.PI*u), z+.98*(v-.5));
    },.13,.98,true);
    for (const flip of [1, -1]) {
      const bands = [0, 0.83, 0.864, 0.89, 0.914, 1];
      for (let i = 1; i < bands.length; i++) {
        const v0 = bands[i - 1], d = bands[i] - v0;
        const start = cloth.vertexCount, cols = 24, rows = i === 1 ? 7 : 1;
        cloth.hex(i % 2 === 0 ? 0xf4e9c6 : dye).surf(S.cloth).grid(cols, rows, (u, w, o) => {
          const v = v0 + w * d, h = k ? 0.74 : 1.35;
          const billow = (0.067 * Math.sin(u * 19 + k - v) + 0.032 * Math.sin(u * 33 + 1.2) + 0.14 * Math.sin(v * 2.2)) * Math.sqrt(v);
          o.set(a + flip * 0.038 + billow, b + 0.026 - v * (h + 0.068 * Math.sin(u * 5) + 0.034 * flip), z + 0.98 * (u - 0.5) + v * v * 0.112);
        }, 0.98, d * 1.35, true);
        // Follow the same folds on either side of the woven stripe. Keep
        // the shadow in the trough when the street itself is in shade.
        for (let j=start; j<cloth.vertexCount; j++) {
          const u = (j-start)%(cols+1)/cols;
          const v = v0 + (Math.floor((j-start)/(cols+1))%(rows+1))/rows*d;
          const fold = Math.sin(u*19+k-v)*.247 + Math.sin(u*33+1.2)*.134;
          const rim = Math.exp(-7.4*u)*(.46+.54*Math.sin(v*Math.PI));
          const edge = 1-.23*Math.exp(-71*Math.min(u,1-u));
          const l = (.911 - fold*Math.sqrt(v)*flip) * edge * (1-v*.18);
          cloth.col[j*4] *= l + rim*2.3;
          cloth.col[j*4+1] *= l + rim*.814;
          cloth.col[j*4+2] *= l + rim*.54;
        }
      }
    }
  }
}

export function streetFronts(look: Look, chunk: KitChunk, g: Geo, small: Geo, cloth: Geo, Y: number): void {
  const phone = look.tier.name === 'phone', r = rng(0x7541);
  services(small, phone);
  washRack(small, cloth, look, Y);
  // By the decks and stairs the sashes are flush with the wall. Higher up,
  // separate bays cantilever over one another and the wiring in the street.
  for (const out of [1, -1] as const) {
    const z = atWall(out), yaw = face(out);
    for (let bay = 0; bay < 19; bay++) {
      const x = -110.4 + bay * 3.11;
      for (let f = 0; f < 3; f++) {
        const y = 3.5 + 3.2 * f, seed = r(), w = r.range(1.38, 2.31);
        if (out > 0 && x > -108 && x < -92.2 && f < 2) continue;
        if (x > -86 && x < -78.8 && f === 2) continue;
        if (!f && ((out === 1 && x > -86.8 && x < -79) || (out === -1 && x > -79 && x < -65))) continue;
        windowBay(look, chunk, small, out, x, y + 0.63, w, f === 2 ? 1.67 : 1.52, Y, seed);
        if (seed > 0.68 && f > 0 && !(out < 0 && x > -96 && x < -86 && f === 1)) chunk.add('attach.ac', xform(x + 0.47, Y + y - 0.06, z + out * 0.12, yaw), seed);
      }
    }
    // The Pigeon Roofs sit in the interval between the towers, at +14.
    for (const [a, b, floors] of [[-112, -92.8, 18], [PIGEON_ARCADE.start, -52, 23]]) {
      const top = Y + 13.5 + floors * 3.5;
      const right = out < 0;
      const bays = Math.round((b - a) / PIGEON_ARCADE.width);
      const aboveWalk = (i:number) => a===PIGEON_ARCADE.start &&
        (right ? bays-i<=PIGEON_ARCADE.right : i<PIGEON_ARCADE.left);
      dressStack(look, chunk, {
        x: right ? b : a, y: Y + 13.5, z: z - out * 0.32, yaw, bays, floors, seed: 500 + a * out,
        detail: p => p.y < Y + (phone ? 21 : 28) ? 2 : 1, lit: 0.78,
        // Open shafts on the solar side, visible from the climb and roof.
        skip: (i, f) => (right && (i === 3 || i === 4) && f > 0 && f < 7) || (aboveWalk(i) && f<PIGEON_ARCADE.floors),
      });
      for (let i = 0; i < bays; i++) {
        const hole = right && (i === 3 || i === 4), x = right ? b - 1.6 - i * 3.2 : a + 1.6 + i * 3.2;
        const h = hole ? 38 : STREET.top + (aboveWalk(i) ? PIGEON_ARCADE.height * PIGEON_ARCADE.floors : 0);
        g.hex(0x4f5352).surf(S.concrete, true).box(3.2, top - Y - h, 2.6, x, (top - Y + h) / 2, z - 2.75 * out);
        look.lamps.occlude(x - 1.6, Y + h, z - 0.4 * out, x + 1.6, top, z - out * 4.16);
      }
    }
  }
  streetArcade(g,look,Y,phone);
  // A hanging crossing in the upper light well, with two lower cable routes.
  for (const { x, y, z, length, seed } of SKY_BRIDGES)
    skyBridge(look, chunk, x, Y + y, z, -Math.PI / 2, length, seed);
  for (const [x, h, d, dy] of [[-105, 7.65, 2, 0.3], [-102.6, 11.5, 5, 1.35], [-98.5, 8.5, 3.3, 0.8], [-93.4, 10.9, -1.7, -1], [-87, 12, 0.1, 0.3], [-78, 6.65, 4.5, 1.7], [-74.8, 8.8, 0.8, 1.5], [-66.7, 10.6, 1.5, 0.5], [-56.4, 7.8, 3, -1]]) {
    cableSpan(chunk, V3(x, Y + h, x === -98.5 ? -35.54 : -33.42), V3(x + d, Y + h + dy, -23.58), Math.ceil(-x * 13));
  }
  lanternString(look, chunk, V3(-79.7, Y + 5.98, -33), V3(-74.2, Y + 6.64, -24), 8, 0.67, 22);
  lanternString(look, chunk, V3(-61, Y + 6.3, -33), V3(-55.4, Y + 5.7, -24), 8, 0.56, 31, 'bulb');
  for (const [id, x, h, out, size, reach] of [
    ['wonton', -99.76, 4.07, 1, 1.49, 2.15],
    TEA_BLADE,
    WASH_SIGN,
    ['mahjong', -84.92, 7.68, -1, 3.68, 0.65],
    ['wanhinglung', -80.15, 5.71, 1, 2.86, 1],
    ['pharmacy', -73.36, 6.86, -1, 3.66, 1.13],
    ['restaurant', -70, 8.87, 1, 3.1, 1.68],
    ['kowloon-cyan', -65.08, 4.62, -1, 3, 0.52],
    ['inn', -58.75, 5.82, 1, 3.36, 0.94],
    ['clinic', -53.43, 7.6, -1, 2.93, 0.36],
  ] as const) blade(look, chunk, g, id, x, h, atWall(out), face(out), size, Y, reach);
  look.sign(chunk, 'kowloon-wide', xform(-103.2, Y + 7.76, -32.31, 0), 1.38);
  for (const x of [-105, -101.4]) g.hex(DARK).surf(S.bareMetal).box(0.08, 0.08, 0.77, x, 8.22, -32.65).box(0.08, 0.08, 0.77, x, 7.3, -32.65);
}
