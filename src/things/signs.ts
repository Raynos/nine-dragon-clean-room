// The city's own signs: a steel tray with a rim, and in it letters of glass tube on a dark board, a box with lamps behind its pane, or a painted board. The words are the districts' own
// (src/look/signs.ts) in their two faces, a letter a cell on one sheet: so a board of any shape gets square letters, and as many as it has room for.
//
// What a sign is stands in a small picture of numbers, four dots each: where it is and its turn; its size and style; its colour and its dice; its letters. A form only says which sign it is.
import * as THREE from 'three/webgpu';
import { abs, attribute, cos, dot, exp, float, floor, fract, fwidth, hash, ivec2, length, log2, max, min, mix, normalize, select, sin, smoothstep, step, texture, textureLoad, time, transformNormalToView, varying, vec2, vec3, vec4 } from 'three/tsl';
import { faceAgain, signLetters } from '../look/signs';
import type { V3 } from '../look/parts/shape';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
type Face = 'song' | 'kai';
/** what a city's street sells, by the number of letters. All of them are in SIGNS or on the plain city's boards already, where their meaning stands */
export const WORDS: readonly (readonly [Face, string])[][] = [
  [['song', '茶'], ['song', '押'], ['song', '麵'], ['song', '酒']],
  [['song', '茶館'], ['song', '燒臘'], ['song', '藥房'], ['song', '牙醫'], ['song', '酒家'], ['song', '旅館'], ['song', '金行'], ['song', '電器'], ['song', '鐘錶'], ['song', '涼茶'], ['song', '理髮'], ['song', '冰室'], ['song', '海鮮'], ['song', '士多'], ['song', '洗衣'], ['song', '診所'], ['song', '浴室']],
  [['song', '雲吞麵'], ['song', '麻雀館'], ['song', '萬興隆'], ['song', '茶餐廳']],
  [['song', '粥粉麵飯'], ['song', '電器維修'], ['song', '鑲牙補牙'], ['song', '無痛脫牙'], ['kai', '福龍酒家'], ['kai', '燒臘麵館'], ['kai', '香燭紙紮'], ['kai', '龍門茶館'], ['kai', '長福餅店'], ['kai', '大城鞋店'], ['kai', '九龍魚市'], ['kai', '百福藥舖']],
];
/** Boards right over a shop's opening that say what is really sold there, by number, for their dice would say something else: the trade's words, longest first, and the boards.
 *  (Not among the words above: one more there, and every other board in the city would change) */
const TRADES: readonly (readonly [readonly string[], readonly number[]])[] = [
  [['龍門茶館', '茶餐廳', '茶館', '茶'], [9260, 9396, 12477, 23519, 27837, 87717, 2_000_341, 2_000_533]],
  [['粥粉麵飯', '雲吞麵', '麵'], [9979, 25907, 58543, 2_000_444]],
  [['燒臘麵館', '燒臘'], [6729, 21384, 180959, 181067, 181862, 2_000_674]],
  [['百福藥舖', '藥房'], [11333, 27769, 41633, 88260, 171999, 2_000_356, 2_000_467]],
  [['電器維修', '電器'], [45616, 88698, 182285, 2_000_397, 2_000_515]],
  [['九龍魚市', '海鮮'], [11460, 89895, 181834, 182194, 2_000_019]],
  [['長福餅店', '餅家'], [10970, 37145, 43863, 51935, 71140, 81975, 179763, 2_000_544]],
  [['南北雜貨', '士多'], [29736, 82004, 85300, 90003, 2_000_600]],
  [['洋服'], [22032, 91260, 180260, 2_000_045]],
  [['五金'], [11560, 40012, 72261, 83131, 88749, 179894, 180448, 181916, 2_000_244]],
  [['麻雀館'], [2_000_637]],
  [['萬興隆'], [180674, 180974]], /* over two shops at once */
];
/** the board with this number, and its words, longest first */
export const TELLS: ReadonlyMap<number, readonly string[]> = new Map(TRADES.flatMap(([words, boards]) => boards.map((no) => [no, words] as const)));
/** its longest word that has room */ const tells = (no: number, count: number): readonly [Face, string] | undefined => { const words = TELLS.get(no); return words && ['song', words.find((w) => w.length <= count) ?? words[words.length - 1]!]; };
const ALL: readonly (readonly [Face, string])[] = [...WORDS.flat(), ...TRADES.flatMap(([words]) => words.map((w) => ['song', w] as const))];
/** every letter in its face, once: its number is its cell */
const CELLS: readonly string[] = [...new Set(ALL.flatMap(([face, word]) => [...word].map((c) => face + c)))];
const CELL = 96, COLS = 10, ROWS = Math.ceil(CELLS.length / COLS);

export type Style = 'neon' | 'box' | 'paint';
const STYLES: readonly Style[] = ['neon', 'box', 'paint'];
const dice = (no: number, by: number): number => { let h = Math.imul(no + 1, 0x9e3779b1) ^ Math.imul(by, 0x85ebca6b); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; };
export interface Says { style: Style; /** it burns: a painted board never does, and of the others one in twelve is broken */ on: boolean; seed: number; cells: readonly number[] }
/** what the sign with this number is, for a board of this length and height (m). The same on every visit */
export function saysAt(no: number, l: number, h: number): Says {
  const d = dice(no, 11), style: Style = d < 0.52 ? 'neon' : d < 0.8 ? 'box' : 'paint', count = Math.min(4, Math.max(1, Math.round(Math.max(l, h) / Math.min(l, h) * 0.95))), of = WORDS[count - 1]!, [face, word] = tells(no, count) ?? of[Math.floor(dice(no, 13) * of.length)]!;
  return { style, on: style !== 'paint' && dice(no, 17) > 1 / 12, seed: dice(no, 19), cells: [...word].map((c) => CELLS.indexOf(face + c)) };
}

/** red: the glow round a letter's tubes; green: the tubes; blue: the letter, filled. The letters come a little later than the city; until then the boards are blank */
export function letterSheet(): THREE.CanvasTexture {
  const canvas = Object.assign(document.createElement('canvas'), { width: CELL * COLS, height: CELL * ROWS }), t = new THREE.CanvasTexture(canvas), c = canvas.getContext('2d')!;
  const paint = (): void => {
    c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0; c.fillStyle = '#000'; c.fillRect(0, 0, canvas.width, canvas.height); c.globalCompositeOperation = 'lighter'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    CELLS.forEach((is, i) => {
      const kai = is.startsWith('kai'), letter = is.slice(kai ? 3 : 4), x = (i % COLS + 0.5) * CELL, y = (Math.floor(i / COLS) + 0.53) * CELL; c.save(); c.beginPath(); c.rect(x - CELL / 2 + 1, y - CELL * 0.53 + 1, CELL - 2, CELL - 2); c.clip(); c.font = kai ? `700 ${CELL * 0.8}px "Nine Dragon Kai", serif` : `900 ${CELL * 0.76}px "Nine Dragon Song", serif`;
      c.shadowColor = c.strokeStyle = '#f00'; c.shadowBlur = 11; c.lineWidth = 3; c.strokeText(letter, x, y); c.shadowBlur = 0; c.strokeStyle = '#0f0'; c.lineWidth = 3.4; c.strokeText(letter, x, y); c.fillStyle = '#00f'; c.fillText(letter, x, y); c.restore();
    }); t.needsUpdate = true;
  };
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.colorSpace = THREE.NoColorSpace; t.name = 'letters of the city’s signs';
  void import('../look/letters/signs.css').then(() => signLetters(ALL.map(([font, text]) => ({ font, text })), (font, text) => document.fonts.load(font, text).catch(() => faceAgain(font)), paint)).catch(paint); return t;
}

/** m, on a board .9 m wide; a smaller one has less of each: the tray's rim, how deep the board lies in it, and where the border's tube runs */
const RIM = 0.03, DEEP = 0.022, TUBE = [0.052, 0.076] as const;
const TRAY = 0, BOARD = 1, ARM = 2, GLASS = 3;
/** A sign's form without its size: every dot says which corner of the board it belongs to (-1 to 1 each way) and how far from it it lies (m) */
export function signForm(near: boolean): THREE.InstancedBufferGeometry {
  const at: number[] = [], of: number[] = [], up: number[] = [], index: number[] = [];
  const quad = (dots: readonly (readonly [V3, V3])[], n: V3, part: number, back = false): void => { const k = at.length / 3, q = Math.hypot(...n); for (const [c, o] of dots) { of.push(...c, part); at.push(...o); up.push(n[0] / q, n[1] / q, n[2] / q); } index.push(...(back ? [k, k + 2, k + 1, k, k + 3, k + 2] : [k, k + 1, k + 2, k, k + 2, k + 3])); };
  const round: readonly (readonly [number, number])[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]], outward: readonly (readonly [number, number])[] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  // the four sides
  for (let i = 0; i < 4; i++) { const [a, b] = round[i]!, [c, d] = round[(i + 1) % 4]!, [x, y] = outward[i]!; quad([[[a, b, -1], [0, 0, 0]], [[c, d, -1], [0, 0, 0]], [[c, d, 1], [0, 0, 0]], [[a, b, 1], [0, 0, 0]]], [x, y, 0], TRAY); }
  for (const s of [1, -1]) {
    const dot3 = ([x, y]: readonly [number, number], r: number, z: number): readonly [V3, V3] => [[x, y, s], [-x * r, -y * r, s * z]];
    /** a band round the board, from r0 m inside its edge and z0 before it to r1 and z1 */
    const band = (r0: number, z0: number, r1: number, z1: number, part: number): void => { for (let i = 0; i < 4; i++) { const a = round[i]!, b = round[(i + 1) % 4]!, [x, y] = outward[i]!, o = z1 - z0; quad([dot3(a, r0, z0), dot3(b, r0, z0), dot3(b, r1, z1), dot3(a, r1, z1)], [x * o, y * o, s * (r1 - r0)], part, s < 0); } };
    if (!near) { quad(round.map((c) => dot3(c, 0, 0)), [0, 0, s], BOARD, s < 0); continue; }
    band(0, 0, RIM, 0, TRAY); band(RIM, 0, RIM, -DEEP, TRAY); quad(round.map((c) => dot3(c, RIM, -DEEP)), [0, 0, s], BOARD, s < 0);
    const [a, b] = TUBE; band(a, -DEEP + 0.004, a + 0.006, 0.004, GLASS); band(a + 0.006, 0.004, b - 0.006, 0.004, GLASS); band(b - 0.006, 0.004, b, -DEEP + 0.004, GLASS);
  }
  // two arms to the wall, for a board that stands out from it: the wall is on its -x side, about .34 m off
  if (near) for (const y of [-1, 1]) {
    const o = (x: number, h: number, z: number): readonly [V3, V3] => [[-1, y, 0], [x, -y * 0.16 + h, z]], r = 0.018, X = -0.38;
    quad([o(X, r, r), o(0, r, r), o(0, r, -r), o(X, r, -r)], [0, 1, 0], ARM); quad([o(X, -r, -r), o(0, -r, -r), o(0, -r, r), o(X, -r, r)], [0, -1, 0], ARM); quad([o(X, -r, r), o(0, -r, r), o(0, r, r), o(X, r, r)], [0, 0, 1], ARM); quad([o(0, -r, -r), o(X, -r, -r), o(X, r, -r), o(0, r, -r)], [0, 0, -1], ARM);
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3)); g.setAttribute('aOf', new THREE.Float32BufferAttribute(of, 4)); g.setIndex(index); return g;
}

/** signs in a row of the picture of numbers */ const IN_ROW = 64;
export interface Sign { x: number; y: number; z: number; yaw: number; l: number; h: number; w: number; dye: THREE.Color; says: Says }
/** what all signs are, four dots each */
export class SignData {
  readonly map: THREE.DataTexture; private readonly of: Float32Array;
  constructor(readonly most: number) { const rows = Math.ceil(most / IN_ROW); this.of = new Float32Array(IN_ROW * 4 * rows * 4); this.map = new THREE.DataTexture(this.of, IN_ROW * 4, rows, THREE.RGBAFormat, THREE.FloatType); this.map.name = 'signs of the city'; }
  puts(i: number, { x, y, z, yaw, l, h, w, dye, says: { style, on, seed, cells } }: Sign): void { this.of.set([x, y, z, yaw, l, h, w, STYLES.indexOf(style) + (on ? 0 : 4), dye.r, dye.g, dye.b, seed, ...[0, 1, 2, 3].map((k) => cells[k] ?? -1)], i * 16); this.map.needsUpdate = true; }
}

/** how bright: the tubes, the air round them, a pane with lamps behind it. The picture begins to glow at 2 (src/look/dark.ts) */
const TUBES = 6.5, AIR = 0.55, PANE = 1.25;
/** `burns`: the share of their strength with which lamps are seen at this hour */
export function signSkin(data: THREE.DataTexture, letters: THREE.Texture, noise: THREE.Texture, burns: THREE.Node): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial(); m.name = 'signs of the city'; const no: N = attribute('aNo', 'float'), dots = (k: number): N => textureLoad(data, ivec2(no.mod(IN_ROW).mul(4).add(k) as N, floor(no.div(IN_ROW)) as N)), is = (k: number): N => varying(dots(k));
  const place: N = dots(0), size0: N = dots(1), of: N = attribute('aOf', 'vec4'), part0: N = of.w, small: N = min(size0.x, size0.y).div(0.9).clamp(0.45, 1.5), tall0: N = step(size0.x, size0.y), arm0: N = step(abs(part0.sub(ARM)), 0.5), glass0: N = step(abs(part0.sub(GLASS)), 0.5);
  // an arm where the board stands out from the wall, a tube where it is neon: elsewhere they shrink to nothing
  const there: N = mix(float(1), tall0, arm0).mul(mix(float(1), step(size0.w.mod(4), 0.5), glass0)), local0: N = of.xyz.mul(size0.xyz).mul(0.5).add((attribute('position', 'vec3') as N).mul(mix(small, float(1), arm0))).mul(there), c: N = cos(place.w), s: N = sin(place.w), turned = (v: N): N => vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s)));
  m.positionNode = turned(local0).add(place.xyz); const flat: N = attribute('normal', 'vec3'), n: N = normalize(varying(turned(flat))); m.normalNode = transformNormalToView(n) as N;
  const size: N = is(1), dyed: N = is(2), word: N = is(3), local: N = varying(local0), side: N = varying(flat.z), part: N = varying(part0), k: N = varying(small), world: N = varying(turned(local0).add(place.xyz)), kind: N = floor(size.w.add(0.5)), style: N = kind.mod(4), alive: N = step(kind, 3.5), seed: N = dyed.w, dye: N = dyed.rgb;
  const neon: N = step(style, 0.5), boxed: N = step(abs(style.sub(1)), 0.5), board: N = step(abs(part.sub(BOARD)), 0.5), glass: N = step(2.5, part);
  // across and down the board as he reads it, from either side (m)
  const x: N = local.x.mul(select(side.greaterThan(0), float(1), float(-1))), y: N = local.y.negate(), tall: N = step(size.x, size.y), short: N = min(size.x, size.y), long: N = max(size.x, size.y), many: N = (dot as N)((step as N)(0, word), vec4(1));
  const room: N = short.sub(k.mul(mix(float(0.11), float(0.19), neon))), pitch: N = min(long.sub(k.mul(0.16)).div(many), room.mul(1.28)), letter: N = min(room, pitch), run: N = mix(x, y, tall).div(pitch).add(many.mul(0.5)), nth: N = floor(run), along: N = fract(run).sub(0.5).mul(pitch).div(letter), across: N = mix(y, x, tall).div(letter);
  const u: N = mix(along, across, tall).add(0.5), v: N = mix(across, along, tall).add(0.5), on: N = step(0, u).mul(step(u, 1)).mul(step(0, v)).mul(step(v, 1)).mul(step(0, run)).mul(step(run, many.sub(1e-3))).mul(board);
  const cell: N = floor(select(nth.lessThan(0.5), word.x, select(nth.lessThan(1.5), word.y, select(nth.lessThan(2.5), word.z, word.w))).add(0.5)).max(0), sheet: N = vec2(cell.mod(COLS).add(u.clamp(0.01, 0.99)).div(COLS), float(1).sub(floor(cell.div(COLS)).add(v.clamp(0.01, 0.99)).div(ROWS)));
  // (the step of the sheet is worked out from the board, which has no seams between its letters)
  const step1: N = max(length(fwidth(local.xy) as N), 1e-5), says: N = (texture(letters, sheet) as N).level(max(log2(step1.div(letter).mul(CELL)).sub(0.7), 0)).rgb.mul(on);
  const grime: N = (texture(noise, vec2(world.x.add(world.z).mul(0.31), world.y.mul(0.11))) as N).r, fine: N = (texture(noise, vec2(world.x.sub(world.z).mul(1.3), world.y.mul(1.1))) as N).g, worn: N = smoothstep(0.35, 0.75, grime.mul(0.65).add(fine.mul(0.35)));
  const edge: N = min(size.x.mul(0.5).sub(abs(local.x)), size.y.mul(0.5).sub(abs(local.y))).div(k), off: N = abs(edge.sub((TUBE[0] + TUBE[1]) / 2)), soft: N = step1.div(k), border: N = smoothstep(float(0.012).add(soft), float(0.006), off).mul(min(float(0.05).div(soft), 1)), round: N = exp(off.mul(-17));
  // (from afar a tube is thinner than a dot of the picture: there the whole letter shines, and the border is as wide as a dot)
  const away: N = smoothstep(.006, .03, step1.div(letter));
  // its letters are of its own colour, of warm white, red or sea green
  const pick: N = fract(seed.mul(7.31)), ink: N = select(pick.lessThan(0.42), dye, select(pick.lessThan(0.66), vec3(1, 0.68, 0.32), select(pick.lessThan(0.84), vec3(1, 0.09, 0.04), vec3(0.08, 0.85, 0.62))));
  const lost: N = step(0.93, hash(nth.add(floor(seed.mul(4096))))).oneMinus().mul(0.95).add(0.05), tired: N = step(0.94, fract(seed.mul(31.7))), beat: N = mix(float(1), mix(float(0.25), float(1), step(0.3, hash(floor(time.mul(9)).add(floor(seed.mul(977)))))), tired), hot = (col: N): N => mix(col, vec3(dot(col, vec3(0.33))).add(0.35), mix(float(0.3), float(0.06), away));
  const tubes: N = hot(ink).mul(mix(says.g.mul(TUBES), says.b.mul(TUBES * 0.8), away)).add(ink.mul(says.r).mul(AIR)).mul(lost).add(hot(dye).mul(border).mul(TUBES * 0.75)).add(dye.mul(round).mul(AIR * 0.6)).mul(board).add(hot(dye).mul(glass).mul(TUBES * 0.8));
  // lamps behind a pane, seen as two brighter bands; three in ten have a dark pane and clear letters
  const dark: N = step(0.7, fract(seed.mul(13.7))), bands: N = cos(mix(y, x, tall).div(short).mul(12.566)).mul(-0.17).add(0.83), warm: N = mix(vec3(1, 0.62, 0.3), dye, step(0.55, pick).mul(0.62).add(0.1)), pane: N = mix(mix(warm, vec3(0.2, 0.012, 0.006), says.b), mix(dye.mul(0.16), vec3(1, 0.76, 0.46), says.b), dark).mul(bands).mul(smoothstep(0.02, 0.16, edge)).mul(worn.mul(0.45).oneMinus()).mul(PANE).mul(board);
  m.emissiveNode = tubes.mul(neon).add(pane.mul(boxed)).mul(alive).mul(beat).mul(burns as N);
  const steel: N = mix(vec3(0.075, 0.078, 0.082), vec3(0.14, 0.06, 0.03), worn.mul(0.8)), wood: N = mix(dye.mul(dye).mul(0.3).add(0.012), vec3(0.055, 0.035, 0.025), fract(seed.mul(5.9)).mul(0.55)), cream: N = mix(vec3(0.52, 0.42, 0.25), vec3(0.42, 0.2, 0.05), step(0.5, pick));
  const face: N = mix(mix(mix(wood, cream, says.b.mul(worn.mul(0.7).oneMinus())), mix(vec3(0.34, 0.31, 0.26), vec3(0.1, 0.02, 0.015), says.b), boxed), mix(vec3(0.014, 0.015, 0.018), vec3(0.2), says.g.add(border).min(1)), neon).mul(worn.mul(0.5).oneMinus());
  m.colorNode = mix(steel, face, board).mul(glass.oneMinus()).add(glass.mul(0.2)); m.roughnessNode = mix(float(0.55), mix(float(0.75), float(0.22), max(neon, boxed)), board).add(worn.mul(0.2)); m.metalnessNode = board.add(glass).min(1).oneMinus().mul(0.5);
  return m;
}
