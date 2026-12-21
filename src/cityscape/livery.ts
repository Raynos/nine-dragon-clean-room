// Paint shared by the line, the platform roofs and the moving cars. The
// four destination panels occupy consecutive rows of one atlas. Changing
// destination moves a sampler, with no text rasterisation in the frame.
import * as THREE from 'three/webgpu';
import { Geo, S } from '../look/geo';
import { bakeNoise } from '../look/noise';
import { abs, positionWorld, attribute, float, max, min, mix, normalWorldGeometry, positionGeometry, smoothstep, step, texture, uniform, vec2, vec3 } from '../look/tsl';
import type { StackRailSpec } from '../ground/stack-rail';

export const RED = 0xb4241b, WINE = 0x651813, GOLD = 0xd79a35, SILVER = 0xb5b2a7, IVORY = 0xe6dcbd;
export const GRIP = 0x313231, IRON = 0x544c45, RUBBER = 0x17191b, JADE = 0x18615d;
export const NEXT = 8, BADGE = 9, WAIT = 11, DASH = 13, EXIT = 15;
type Stops = StackRailSpec['platforms'];

function atlas(stops: Stops): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const c = canvas.getContext('2d')!, tc = '"Nine Dragon Song", "Songti TC", "PingFang TC", serif';
  const box = (fill: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = fill; c.fillRect(x, y, w, h);
  };
  const word = (text: string, x: number, y: number, size: number, width: number, fill: string, font = 'sans-serif') => {
    c.font = '900 ' + size + 'px ' + font;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fill; c.fillText(text, x, y, width);
  };
  function tile(id: number, bg: string) {
    c.setTransform(1, 0, 0, 1, (id & 1) * 512, (id >> 1) * 128);
    box(bg, 0, 0, 512, 128);
  }
  function coat() {
    const cream = '#ffefbd', red = '#811d19', amber = '#ffd581';
    stops.forEach((s, i) => {
      tile(i, red);
      c.lineWidth = 4; c.strokeStyle = '#c29756';
      c.strokeRect(8, 8, 496, 112); c.lineWidth = 1; c.strokeRect(14, 14, 484, 100);
      word(s.zh.split('').join(' '), 256, 50, 63, 406, amber, tc);
      word(s.name, 256, 96, 25, 457, cream);
      for (const x of [25, 480]) for (const y of [23, 98]) box('#e3cb84', x, y, 6, 6);
      tile(4 + i, '#eee4ce');
      box('#7a2520', 57, 56, 391, 9);
      stops.forEach((t, k) => {
        const x = 61 + k * 130, current = k === i;
        c.fillStyle = current ? '#c32915' : '#183b3d';
        c.beginPath(); c.arc(x, 60, current ? 15 : 12, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#efe3ca';
        c.beginPath(); c.arc(x, 60, 6, 0, Math.PI * 2); c.fill();
        word(t.zh, x, 25, 24, 112, current ? '#ab1a0e' : '#183b3d', tc);
        word(t.name, x, 97, 17, 113, '#1c2b31');
      });
      tile(NEXT + i * 2, '#152322');
      word(s.zh, 260, 43, 59, 420, '#ffd98e', tc);
      word(s.name.toUpperCase(), 260, 99, 26, 450, '#f4ad4f');
      for (let y = 1; y < 128; y += 5) box('#0a120f52', 0, y, 512, 1.45);
    });
    tile(BADGE, '#a92720');
    word('九 龍 城', 180, 66, 80, 289, cream, tc);
    word('09', 431, 70, 91, 115, amber);
    tile(WAIT, '#f4bb51');
    word('小心空隙', 256, 43, 51, 460, '#361e16', tc);
    word('MIND THE GAP', 256, 96, 35, 425, '#37241d');
    tile(DASH, '#152423');
    for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) {
      const on = (i + j) % 5 !== 1;
      box(on ? (i < 8 ? '#8edfca' : '#ffb851') : '#304146', i * 42 + 11, 15 + j * 33, 28, 19);
    }
    tile(EXIT, '#154239');
    word('出口   EXIT', 256, 63, 58, 456, '#f1ebd3', tc);
  }
  coat();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.name = 'Through-Tower route, destination blinds and brass plaques';
  // The line is made before the look has loaded its Traditional Chinese face.
  // Keep the system face as a fallback on a device with local fonts only.
  const glyphs = '九龍城小心空隙出口' + stops.map((s) => s.zh).join('');
  document.fonts.load('900 64px "Nine Dragon Song"', glyphs).then(() => {
    coat(); tex.needsUpdate = true;
  }).catch(() => {});
  return tex;
}

/** Put a backlit panel on local +Z. The origin is the panel's centre. */
export function plaque(g: Geo, tile: number, w: number, h: number, gain = 1, map = false): void {
  g.surf(S.paper).color(gain, tile === NEXT ? 1 : 0, map ? 1 : 0).rectZ(-w / 2, -h / 2, w / 2, h / 2, 0).surf(S.concrete);
  for (let i = g.face.length - 16; i < g.face.length; i += 4) {
    g.face[i] = (tile % 2) * 0.5 + 0.002 + 0.496 * g.face[i] / w;
    g.face[i + 1] = 1 - ((tile >> 1) + 1) / 8 + 0.002 + 0.121 * g.face[i + 1] / h;
  }
}

export function railPaint(stops: Stops, beam?: THREE.Vector3) {
  const marks = bakeNoise(), labels = atlas(stops), stop = uniform(0);
  const m = new THREE.MeshStandardNodeMaterial();
  const c = attribute('aCol', 'vec4'), face = attribute('aFace', 'vec4'), p = positionGeometry;
  const u = vec2(p.x.add(p.z).mul(0.56), p.y.mul(0.36).add(p.z.mul(0.08)));
  const rust = texture(marks, u), d = min(face.xy, face.zw.sub(face.xy));
  const lip = float(1).sub(smoothstep(0, 0.018, min(d.x, d.y)));
  const wear = smoothstep(0.44, 0.78, rust.a.mul(0.8).add(rust.r.mul(0.25))).mul(lip);
  const cabin = smoothstep(0.25, 1.1, p.y).mul(float(1).sub(smoothstep(2.1, 4.1, p.y)));
  const bright = step(8.5, c.w).mul(float(1).sub(step(9.5, c.w)));
  const label = step(14.5, c.w);
  const stain = rust.b.mul(0.22).add(rust.r.mul(0.36)).add(0.67);
  const secondRow = step(1.5, stop);
  const mapOffset = vec2(stop.sub(secondRow.mul(2)).mul(0.5), secondRow.mul(-0.125)).mul(c.b);
  const ink = texture(labels, vec2(face.x, face.y.sub(stop.mul(0.125).mul(c.g))).add(mapOffset)).rgb.mul(c.r);
  const patina = mix(c.rgb.mul(stain), vec3(0.43, 0.38, 0.3), wear.mul(0.64)).add(lip.mul(0.027));
  const paint = patina.mul(float(1).sub(max(bright, label)));
  m.name = 'Riveted silver and cinnabar';
  m.colorNode = paint;
  m.metalnessNode = mix(0.19, 0.5, wear);
  m.roughnessNode = rust.r.mul(0.44).add(0.22);
  const bounce = normalWorldGeometry.y.mul(0.11).add(0.19).add(cabin.mul(0.29));
  let lit = paint.mul(bounce).add(c.rgb.mul(bright)).add(ink.mul(label));
  const platform = stops.find(s => s.district === 'station');
  if (beam && platform) {
    // Catch the narrow end of the beam only on the track-facing side of
    // the canopy supports. The concourse behind them stays dark.
    const ray = uniform(beam), rear = platform.towards(platform.edge + platform.canopy.width)[2];
    const dx = abs(positionWorld.x.sub(ray.x).sub(.52));
    const stripe = float(1).sub(smoothstep(.25,1.67,dx)).mul(ray.z);
    const under = float(1).sub(smoothstep(.36,1.88,abs(positionWorld.y.sub(ray.y).add(.49))));
    const face = smoothstep(.1,.77,normalWorldGeometry.z.negate()).mul(step(rear-.09,positionWorld.z))
      .mul(float(1).sub(step(rear+.16,positionWorld.z)));
    lit = lit.add(paint.mul(vec3(1.86,1.07,.41)).mul(under).mul(stripe).mul(face));
  }
  m.emissiveNode = lit;
  return { material: m, stop };
}
