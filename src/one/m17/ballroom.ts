// The round ballroom on the tower as mission 17 plays it (missions/m16-m20.md, M17, 2 and 3): the Four Towers' own hall without its tower, in the city's metres, and
// what is there on this one evening: Miss Kwan, a singer in silver, a banner, a chair by the glass. The dance's rules are kwan.ts's; here they get a floor, a lens and
// hands. He leads: the stick steers them both round the ring that the other couples leave free. The lens looks out from the hall's middle, so that their joined hands
// are the nearest thing in the picture and the clouds the farthest.
import * as THREE from 'three/webgpu';
import { color, uniform } from 'three/tsl';
import type { Beat, BuildPlace, Game, Lens, Mark, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { dances } from '../../districts/four-towers/evening';
import { Ball } from '../../districts/four-towers/guests';
import { round } from '../../districts/four-towers/party';
import { A, OUT } from '../../districts/four-towers/plan';
import { ballroomAlone } from '../../districts/four-towers/shapes';
import { KWAN_BODY, kwanThings } from '../../foes/bosses/kwan-body';
import { CREW } from '../../foes/clips/crew';
import type { Tier } from '../../hero/params';
import type { HeroState } from '../../hero/state';
import { block } from '../../kit/grey';
import { Shape, type Paint } from '../../look/hall/paints';
import { flat, once, shot } from '../m2/talks';
import type { Standing } from '../standing';
import { Dance, KWAN as RULES, type From, type Part } from './kwan';
import { IN_BLACK, MEDALS, OLD_MAN, SINGER, SISTERS, WAITER, WIFE, bareheaded, clasp, stands } from './people';
import { Steps, pace, quarter } from './steps';
import { Waltz } from './waltz';
import { Words } from './words';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), PI = Math.PI, F = A.ball + 0.03, RAD = PI / 180, plain = (tint: [number, number, number], more: Partial<Paint> = {}): Paint => ({ scan: 'plain', tint, wet: 0.2, ...more });
const at = (deg: number, r: number, y = F): Vec => ({ ...round(deg, r), y }), facing = (from: Vec, to: Vec): number => Math.atan2(to.x - from.x, to.z - from.z);
/** where he comes in, where she stands, the chair by the glass, the way out, and the screen beside the kitchen: bearing round the hall's middle, and how far from it */
export const HALL = { door: [249, 14.7], tray: [248.5, 13.3], /** where he starts out in the black coat: free floor before the bar, with nothing behind him that hides him */ dressed: [221, 12.3], /** the front door: the guests' lifts, in the hall's middle. For whoever took one of the white cards (M13, M15) */ front: [232, 4.7], greets: [226, 6.3], asks: [244, 9.2], chair: [76, 14.9], out: [90, 15.6], screen: [250, 15.9], singer: [266, 13.4], guards: [[82, 15.7], [98, 15.7]] } as const;
/** m: the ring they dance on, and how far in and out he may take her; m/s: how fast by himself and with the stick (more than a step a beat can carry would be a run); and how far apart two who dance stand */
export const RING = { r: 6.5, from: 5.7, to: 7.7, goes: 0.42, leads: 0.24, apart: 0.52, brush: 1.05, /** the lifts in the middle, to their corners: no lens and nobody goes nearer */ core: 4.15 } as const;

export const ballroom: BuildPlace = () => {
  const { shape: hall, solids } = ballroomAlone(), s = new Shape(), phone = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches, ball = new Ball(phone, { free: true, without: ['stands-0', 'stands-1', 'stands-4'] });
  const GOLD = plain([0.62, 0.42, 0.14], { metal: 1, wet: 0.6 }), SILK = plain([0.42, 0.02, 0.025]), VELVET = plain([0.2, 0.02, 0.03]);
  // the banner over the stage; what is written on it is put there as a picture (`writes`)
  { const p = at(270, 13.6); s.at([p.x, F + 4.6, p.z], 90, () => { s.box([-4.3, 0, -0.02], [4.3, 1.5, 0.02], SILK); for (const y of [-0.04, 1.48]) s.box([-4.4, y, -0.04], [4.4, y + 0.07, 0.04], GOLD); for (const x of [-4.3, 4.3]) s.tube([[x, 1.5, 0], [x, 4.6, 0]], 0.012, GOLD, 6); }); }
  // a chair by the glass
  { const [d, r] = HALL.chair, p = round(d, r); s.at([p.x, F, p.z], d + 180, () => { for (const x of [-0.2, 0.2]) for (const z of [-0.18, 0.2]) s.tube([[x, 0, z], [x * 0.95, 0.44, z * 0.95]], 0.016, GOLD, 6); s.box([-0.24, 0.42, -0.22], [0.24, 0.48, 0.24], VELVET, { bevel: 0.02 }); s.box([-0.2, 0.55, -0.27], [0.2, 1.0, -0.22], VELVET, { bevel: 0.02 }); }); }
  // the red bridge's first planks, so that the way out is a way
  const x0 = OUT.x - 0.4; s.box([x0, A.ball - 0.3, OUT.z0], [x0 + 5, A.ball, OUT.z1], { scan: 'wood-planks', tint: [1.1, 0.8, 0.6], wet: 0.4 });
  const blade = new THREE.MeshStandardNodeMaterial({ color: 0xc9d2da, roughness: 0.18, metalness: 1 }), hot = uniform(0); blade.emissiveNode = color(0xffd9a0).mul(hot); const pin = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.007, 0.17).translate(0, 0, 0.035), blade); pin.name = PIN; pin.frustumCulled = false; pin.position.y = -400; pin.userData.hot = hot;
  const things: THREE.Object3D[] = [pin, ...(typeof document === 'undefined' ? [] : setLights())]; if (typeof document !== 'undefined') things.push(writes(), screen(), drawing());
  return {
    look: { shapes: { hall, tonight: s }, movers: [...ball.trays] }, ground: { solids: [...solids, block(x0, x0 + 5, A.ball - 0.4, A.ball, OUT.z0, OUT.z1, 'floor'), block(x0 + 3, x0 + 3.2, A.ball, A.ball + 4, OUT.z0, OUT.z1), ...[OUT.z0 - 0.2, OUT.z1].map((z) => block(x0 + 0.6, x0 + 5, A.ball, A.ball + 4, z, z + 0.2))] },
    solids: solids.filter((q) => q.hy > 0.8 && q.hx * q.hz > 0.1), lamps: hall.lamps, things, /* (an hour before light: at five the first low sun came through the glass, and its shadows are far too coarse for a dress) */ lights: { clock: 4, open: 0.12, faces: 1.15 }, gone: A.ball - 4,
    marks: { start: { at: at(...HALL.door), facing: facing(at(...HALL.door), at(...HALL.tray)) }, dressed: { at: at(...HALL.dressed), facing: facing(at(...HALL.dressed), at(...HALL.asks)) }, front: { at: at(...HALL.front), facing: facing(at(...HALL.front), at(...HALL.greets)) }, asks: { at: at(HALL.asks[0], HALL.asks[1] + 1.1), facing: facing(at(HALL.asks[0], 12), at(0, 0)) }, chair: { at: at(80, 13.4), facing: facing(at(80, 13.4), at(...HALL.chair)) }, out: { at: at(...HALL.out), facing: 90 * RAD } } satisfies Record<string, Mark>,
    box: { min: V(A.x - A.r, F - 0.6, A.z - A.r), max: V(x0 + 3, F + 2, A.z + A.r) }, tick() {},
    draw(_dt, _k, game) { crowd(game, ball, phone); },
  };
};
const PIN = 'the blade';
/** round what they turn to and fro: a little towards the lens, so that it never looks at his back alone */
const TURN = { mid: 0.22 } as const;
/** The two lights that go with the couple, as on a film set: a warm one from above on the lens's side, on both their faces, and a cool edge from where the band sits. In the hall
 *  from the first, dark, for a lamp that comes later makes every shader anew */
const KEY = 'warm on the two', RIM = 'cool from the band', SET = { key: { col: 0xffd2a0, power: 34, far: 8, half: 0.42 }, rim: { col: 0x9dbfff, power: 26, far: 4.4, half: 0.3 } } as const;
function setLights(): THREE.Object3D[] { return ([[KEY, SET.key], [RIM, SET.rim]] as const).flatMap(([name, o]) => { const l = new THREE.SpotLight(o.col, 0, o.far, o.half, 0.9, 1.4); l.name = name; l.castShadow = false; return [l, l.target]; }); }
/** `p`: between the two; `side`: from there to the lens; k: 0 dark, 1 on */
function lit(game: Game, p: Vec, side: { x: number; z: number }, k: number): void {
  const band = at(270, 13.4), dx = band.x - p.x, dz = band.z - p.z, d = Math.hypot(dx, dz) || 1;
  for (const [name, o, x, y, z] of [[KEY, SET.key, p.x + side.x * 1.7, F + 3.5, p.z + side.z * 1.7], [RIM, SET.rim, p.x + dx / d * 2.6 - side.x * 0.9, F + 2.05, p.z + dz / d * 2.6 - side.z * 0.9]] as const) { const l = game.scene.getObjectByName(name) as THREE.SpotLight | undefined; if (!l) continue; l.intensity = o.power * k; l.position.set(x, y, z); l.target.position.set(p.x, F + (name === RIM ? 1.45 : 1.2), p.z); }
}
const SUN = 'a child\'s drawing';
const crowds = new WeakMap<Game, true>();
/** the evening's guests, who dance, eat and carry trays: the Four Towers' own */
function crowd(game: Game, ball: Ball, phone: boolean): void { if (crowds.has(game) || typeof document === 'undefined') return; crowds.set(game, true); game.extras.add(dances(game, ball, phone)); balls.set(game, ball); }
const balls = new WeakMap<Game, Ball>();
/** letters on a picture of their own, as nothing else in the hall has any */
function paper(w: number, h: number, wide: number, high: number, draw: (c: CanvasRenderingContext2D) => void, glow = 0): THREE.Mesh {
  const el = document.createElement('canvas'); el.width = w; el.height = h; const c = el.getContext('2d')!; draw(c); const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshStandardNodeMaterial({ map: t, roughness: 0.7, transparent: !glow }); if (glow) { m.emissive = new THREE.Color(glow, glow, glow); m.emissiveMap = t; } return new THREE.Mesh(new THREE.PlaneGeometry(wide, high), m);
}
/** a square of paper with folds in it: a sun, a tower with one yellow window, and two people, one of them small */
function drawing(): THREE.Mesh {
  const m = paper(512, 512, 0.13, 0.13, (c) => {
    c.fillStyle = '#efe6d2'; c.fillRect(0, 0, 512, 512); c.lineCap = 'round'; c.lineJoin = 'round'; const line = (w: number, col: string, p: readonly (readonly [number, number])[]): void => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); p.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.stroke(); };
    // (wax crayon, by somebody who is nine: over the edge here, not quite closed there)
    const Y = '#e8a21c'; for (let i = 0; i < 34; i++) { const a = i * 0.37, r = 4 + i * 2; line(9, Y, [[170 + Math.cos(a) * r, 165 + Math.sin(a) * r], [170 + Math.cos(a + 0.5) * (r + 1), 165 + Math.sin(a + 0.5) * (r + 3)]]); } for (let i = 0; i < 11; i++) { const a = i * 0.571 + 0.1, k = 100 + (i % 3) * 9; line(9, Y, [[170 + Math.cos(a) * 88, 165 + Math.sin(a) * 88], [170 + Math.cos(a + 0.05) * (k + 32), 165 + Math.sin(a + 0.05) * (k + 32)]]); }
    line(7, '#3d5a80', [[352, 452], [348, 150], [452, 146], [456, 454]]); for (let r = 0; r < 5; r++) for (let q = 0; q < 2; q++) { const lit = r === 0 && q === 1; line(6, lit ? '#e8a21c' : '#3d5a80', [[368 + q * 42, 176 + r * 52], [394 + q * 42, 175 + r * 52], [393 + q * 42, 201 + r * 52], [369 + q * 42, 202 + r * 52], [368 + q * 42, 178 + r * 52]]); if (lit) for (let i = 0; i < 5; i++) line(6, '#e8a21c', [[412, 180 + i * 5], [434, 179 + i * 5]]); }
    const who = (a: number, b: number, h: number, col: string): void => { c.strokeStyle = col; c.lineWidth = 7; c.beginPath(); c.arc(a, b - h, h * 0.24, 0.2, 6.3); c.stroke(); line(7, col, [[a, b - h * 0.75], [a - h * 0.3, b - h * 0.12], [a + h * 0.3, b - h * 0.1], [a, b - h * 0.75]]); line(6, col, [[a - h * 0.12, b - h * 0.1], [a - h * 0.13, b + 8]]); line(6, col, [[a + h * 0.12, b - h * 0.1], [a + h * 0.14, b + 6]]); }; who(150, 440, 130, '#8a8d92'); who(236, 446, 74, '#b8402a'); line(6, '#8a8d92', [[172, 372], [214, 398]]);
    c.fillStyle = 'rgba(60,40,20,.10)'; c.fillRect(254, 0, 5, 512); c.fillRect(0, 254, 512, 5);
  }); (m.material as THREE.MeshStandardNodeMaterial).side = THREE.DoubleSide; m.name = SUN; m.frustumCulled = false; m.position.y = -400; return m;
}
/** story/lines/m17.json, `ballroom.homes`: the banner says it twice */
function writes(): THREE.Mesh {
  const m = paper(2048, 340, 8.2, 1.36, (c) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#e8c36a'; c.font = '700 176px "Songti TC", "Noto Serif TC", serif'; c.fillText('四萬人的新家', 1024, 112); c.font = '600 92px Georgia, serif'; c.fillText('NEW HOMES FOR 40,000', 1024, 268); }), p = at(270, 13.55, F + 5.35); m.position.set(p.x, p.y, p.z); m.rotation.y = 90 * RAD; m.name = 'the banner'; return m;
}
/** The screen beside the kitchen door. His face is not decided, so for now it shows what he always shows beside it: the company's gold house, and that it is live */
function screen(): THREE.Mesh {
  const m = paper(640, 360, 1.7, 0.96, (c) => { const g = c.createLinearGradient(0, 0, 0, 360); g.addColorStop(0, '#5a3c14'); g.addColorStop(1, '#140b04'); c.fillStyle = g; c.fillRect(0, 0, 640, 360); c.strokeStyle = '#e8c36a'; c.lineWidth = 10; c.beginPath(); c.moveTo(210, 250); c.lineTo(210, 150); c.lineTo(320, 80); c.lineTo(430, 150); c.lineTo(430, 250); c.closePath(); c.stroke(); }, 0.8), [d, r] = HALL.screen, p = at(d, r, F + 2.5); m.position.set(p.x, p.y, p.z); m.rotation.y = (d + 180) * RAD; m.name = 'the screen by the kitchen'; return m;
}

/** whoever has a part tonight. `tao` is he himself in the black coat, drawn in place of his usual body while he has it on */
export const cast = once((game: Game) => {
  const phone = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches, add = (role: Parameters<typeof stands>[1], [d, r]: readonly [number, number], look: number, tier: Tier = 'npc'): Standing => { const p = at(d, r); return stands(game, role, { x: p.x, y: F, z: p.z, facing: look }, tier); };
  const c = { tao: add(IN_BLACK, HALL.door, 90 * RAD), kwan: add(KWAN_BODY, HALL.asks, facing(at(...HALL.asks), at(...HALL.door)), /* (her hands and gloves are right at the lens: 23,200 triangles in place of 16,450; a phone keeps to the fewer until the dance has been timed on one) */ phone ? 'npc' : 'heroPhone'), singer: add(SINGER, HALL.singer, 90 * RAD), waiter: add(WAITER, HALL.tray, facing(at(...HALL.tray), at(...HALL.door))), man: add(OLD_MAN, [66, 11.6], 200 * RAD), wife: add(WIFE, [70, 11.2], 230 * RAD), medals: add(MEDALS, [100, 11.8], -80 * RAD), sisters: SISTERS.map((q, i) => add(q, [108 + i * 3, 11.8], -70 * RAD)), guards: HALL.guards.map((g, i) => add(CREW[i + 1]!, g, -90 * RAD)) };
  if (typeof document !== 'undefined') void bareheaded(c.tao.body); c.singer.pos.y += 0.42; const needle = kwanThings(c.kwan.body); needle.holds(null);
  // (the page shows his usual body whenever its own lens looks, after a beat's draw: so he is hidden here, among the extras, which are drawn after that)
  let black = false; if (typeof document !== 'undefined') game.extras.add({ draw() { if (black) game.him.group.visible = false; }, stop() {} }); return { ...c, needle, /** only he in the black coat is to be seen */ alone(yes: boolean): void { black = yes; } };
});
/** the band while nobody has to keep time with it. `far`: through a wall */
export function playing(game: Game, far = 0): { tick(dt: number, far?: number): void; stop(): void } { const band = new Waltz(game); let t = 0; band.far(far); return { tick(dt, k) { if (k !== undefined) band.far(k); if ((t -= dt) <= 0) { t += RULES.beat; band.beat(RULES.beat); } }, stop: () => band.stop() }; }
const hidesHim = (l: Lens): Lens => ({ ...l, hero: false });

/** What a waiter does with a hat: a slice of straw sewn into his jacket, the hat and the sword in a tablecloth, a black coat. Then he goes to her, and she holds out her hand */
export const COAT = { straw: 2.6, rolls: 5.4, wears: 7.6 } as const;
export const coat: Beat = ({ game }) => {
  const invited = game.chose('m13/card') === 'taken' || game.chose('m15/card') === 'taken'; game.put(invited ? 'front' : 'start'); const c = cast(game), words = new Words(game, 'm17/dance'), band = playing(game); let t = 0, on: 'waiter' | 'free' | 'asks' = 'waiter', left = false; c.tao.hide(true); c.kwan.looks = () => game.hero.pos; const w = c.waiter; w.hide(false); if (invited) { const g = at(...HALL.greets); w.put(g.x, g.z, facing(g, at(...HALL.front))); } w.looks = () => game.hero.pos; words.say('fell');
  const to = c.kwan.pos, her = (): Lens => { const p = c.kwan.pos, h = c.tao.pos, d = Math.max(0.8, flat(h, p)), x = (h.x - p.x) / d, z = (h.z - p.z) / d; return hidesHim(shot(V(p.x + x * 1.5 + z * 0.75, F + 1.62, p.z + z * 1.5 - x * 0.75), V(p.x, F + 1.36, p.z), 40)); };
  return {
    get hands() { return on === 'free' ? 'walk' as const : 'none' as const; }, get to() { return on === 'free' ? to : null; }, skip() { left = true; },
    tick(dt: number) {
      t += dt; words.tick(dt); band.tick(dt); const { hero } = game; c.tao.pos.x = hero.pos.x; c.tao.pos.z = hero.pos.z; c.tao.facing = hero.facing; c.tao.st.vel = { ...hero.vel };
      if (on === 'waiter') { if (t > COAT.rolls && w.pos && !w.walking) { const p = invited ? at(214, 7.4) : at(238, 13); w.goes(p.x, p.z, facing(p, at(0, 0))); } if (t > COAT.wears) { c.tao.hide(false); c.alone(true); on = 'free'; if (!invited) game.put('dressed'); } }
      else if (on === 'free' && flat(hero.pos, to) < 1.9) { on = 'asks'; const { asks } = game.marks as Record<string, Mark>; game.put(asks!); words.stop(); words.say('dance', 'hand', 'scratch'); }
      return left || (on === 'asks' && words.quiet) ? 'done' : 'on';
    },
    body: () => (on === 'waiter' ? null : null),
    lens(): Lens | null {
      if (on === 'waiter') { const e = invited ? at(214, 7.2) : at(241.5, 13.1), l = invited ? at(229, 5.6) : at(248.8, 14); return shot({ ...e, y: F + 1.6 }, { ...l, y: F + 1.2 }, t < COAT.straw ? 56 : 46); } if (on === 'asks') return her(); return null;
    },
    stop() { c.alone(false); words.stop(); band.stop(); c.kwan.looks = null; w.looks = null; w.hide(true); c.tao.hide(false); },
  } as unknown as Playing;
};

/** One part of the evening, from where the band picks up until the dance's own part `until` begins */
function dancing(from: From, until: Part | 'won', start: string[], said: Partial<Record<Part | 'closed' | 'strikes', string[]>>): Beat {
  return ({ game, tries }) => {
    const c = cast(game), words = new Words(game, 'm17/dance'), band = new Waltz(game), dance = new Dance({ from, tries, seed: 170 + tries }), { hero } = game, pin = game.scene.getObjectByName(PIN), hand = { x: 0, y: 0, z: 0 }; let deg = { hold: 236, figure: 150, chorus: 96 }[from], r: number = RING.r, heard = 0, told = false, over = 0, twirl = 0, apart = 0, left = false, since = -1, seen = 0, led = 0, bar = -1, y0 = 0, y1 = 0; const his_ = new Steps(c.tao.body, true); let hers_: { who: Standing; feet: Steps } | null = null; c.waiter.hide(true); c.tao.hide(false);
    if (tries) words.say('again'); else words.say(...start); const here = V(0, F, 0), way = { yaw: 0 }, pass = [c.medals, ...c.sisters];
    const places = (dt: number): void => {
      const p = round(deg, r), tan = (deg + 90) * RAD, b = Math.floor(dance.at / 3), open = dance.apart || dance.offers !== null;
      // a quarter turn in every bar: to and fro as long as she may strike, for the player has to see their hands; all the way round, twice, in the eight bars that are free
      if (b !== bar) { bar = b; y0 = y1; const o = ((((y0 + PI) % (PI * 2)) + PI * 2) % (PI * 2)) - PI; y1 = open ? y0 - o : dance.part === 'free' ? y0 + PI / 2 : y0 - o + (o > TURN.mid ? TURN.mid - PI / 4 : TURN.mid + PI / 4); }
      way.yaw = tan + y0 + (y1 - y0) * quarter(dance.at / 3 - b) + twirl; seen += dt; here.x = p.x; here.z = p.z; const f = { x: Math.sin(way.yaw), z: Math.cos(way.yaw) }, side = { x: Math.cos(way.yaw), z: -Math.sin(way.yaw) }, wide = RING.apart / 2 + apart * 0.85;
      const his = V(p.x - f.x * wide, hero.pos.y, p.z - f.z * wide); hero.carry(his, 0); hero.facing = way.yaw; const lady = dance.part === 'lady', with_ = lady ? c.wife : c.kwan; c.tao.put(his.x, his.z, way.yaw); with_.put(p.x + f.x * wide, p.z + f.z * wide, way.yaw + PI);
      if (hers_?.who !== with_) { if (hers_) { hers_.feet.stop(); hers_.who.pos.y = F; } hers_ = { who: with_, feet: new Steps(with_.body, false) }; }
      // (the feet are told where the dance goes: with a bar's turn guessed from the last picture, a foot came down 13 cm too far out)
      const soon = (sign: 1 | -1) => (n: number): { x: number; z: number; yaw: number } => {
        const t = dance.at + n, B = Math.floor(t / 3), E = quarter(t / 3 - B), next = dance.part === 'free' ? y1 + PI / 2 : open ? y1 : TURN.mid * 2 - y1; let goes = 0; for (let j = 0; j < 8; j++) goes += pace(dance.at + n * (j + 0.5) / 8) / 8;
        const D = deg + (open ? 0 : (RING.goes + RING.leads * led) * goes * n * dance.beat / r / RAD), q = round(D, r), yaw = (D + 90) * RAD + (B === b ? y0 + (y1 - y0) * E : y1 + (next - y1) * E) + twirl; return { x: q.x - sign * Math.sin(yaw) * wide, z: q.z - sign * Math.cos(yaw) * wide, yaw: sign > 0 ? yaw : yaw + PI };
      };
      his_.tick(dt, { x: his.x, z: his.z, yaw: way.yaw }, dance.at, dance.beat, F, soon(1)); hers_.feet.tick(dt, { x: with_.pos.x, z: with_.pos.z, yaw: way.yaw + PI }, dance.at, dance.beat, F, soon(-1)); c.tao.pos.y = F + his_.rise; with_.pos.y = F + hers_.feet.rise; lit(game, V(p.x, F, p.z), { x: Math.cos(tan), z: -Math.sin(tan) }, 1);
      // (his left hand and her right one, at the height of their shoulders, on the lens's side; his other at her waist, hers on his shoulder)
      const out = apart > 0.05 ? 0 : 1, both = clasp(p, f, side, F + (his_.rise + hers_.feet.rise) / 2, c.tao.body, with_.body); Object.assign(hand, both.hand);
      c.tao.st.contact = { weight: out, ...both.his }; const hold: HeroState['contact'] = { weight: out, ...both.hers };
      // the hand she offers: the empty one is held out, the other stays low
      if (dance.offers !== null && !lady) { const o = dance.offers, q = c.kwan.pos, give = V(q.x - f.x * 0.55 - side.x * o * 0.24, F + 1.22, q.z - f.z * 0.55 - side.z * o * 0.24); c.kwan.st.contact = { weight: 1, [o > 0 ? 'left' : 'right']: { ...give, curl: 0.1 } } as HeroState['contact']; } else with_.st.contact = hold;
      if (lady) { const s = dance.strike, near = s && s.behind && !s.answer ? Math.max(0, 1 - (s.at - dance.at) / 2) : 0, b = at(deg - 32 + near * 26, r + 1.5 - near * 1.1); c.kwan.st.contact = undefined; c.kwan.put(b.x, b.z, facing(b, his)); c.man.put(b.x - 0.4, b.z + 0.3, facing(b, his)); } else if (c.man.pos) c.man.hide(false);
      if (pin) { const on = !lady || !!dance.strike?.behind, b = lady ? c.kwan.pos : null; pin.position.set(b ? b.x + f.x * 0.25 : hand.x, on ? (b ? F + 1.2 : hand.y + 0.02) : -400, b ? b.z + f.z * 0.25 : hand.z); pin.rotation.y = way.yaw + PI - PI * dance.blade; (pin.userData.hot as { value: number }).value += ((dance.thumb > 0 ? 0.25 + 1.3 * dance.thumb : 0.05) - (pin.userData.hot as { value: number }).value) * Math.min(1, dt * 14); }
    };
    const near = (): boolean => { const all = balls.get(game)?.all ?? []; return all.some((g) => /ball-(he|she)-/.test(g.who.id) && flat(g.pos, here) < RING.brush); };
    places(0);
    return {
      hands: 'none', dance, words, get to() { return null; }, skip() { left = true; },
      get count() { return dance.heads ? `Heads ${dance.heads} of ${RULES.heads}` : null; },
      get prompt() {
        const s = dance.strike, soon = s && !s.answer && (s.at - dance.at) * dance.beat < 0.42; if (dance.offers !== null) return { press: 'walk' as const, text: 'Take the hand she gives you' };
        if (soon) return { press: 'parry' as const, text: 'Parry' }; return dance.part === 'note' ? { press: 'attack' as const, text: 'On the last note' } : null;
      },
      tick(dt: number) {
        const h = game.hand, x = h.move.x, y = h.move.y; if (left) return 'done'; words.tick(dt);
        // the picture's right is the way they go round; up is out towards the glass
        led = x; if (!dance.apart && dance.offers === null) { deg += ((RING.goes + RING.leads * x) * pace(dance.at) * dt) / r / RAD; r += (y ? RING.leads * 0.8 * y : (RING.r - r) * 0.5) * dt; r = Math.min(RING.to, Math.max(RING.from, r)); }
        const open = dance.apart || dance.offers !== null; apart += ((open ? 1 : 0) - apart) * Math.min(1, dt * 3); twirl *= Math.exp(-dt * 2);
        dance.tick(dt, { parry: h.consume('parry'), light: h.consume('attack'), x: dance.offers !== null ? x : 0, brushed: !open && near() });
        while (heard < dance.events.length) {
          const e = dance.events[heard++]!;
          if (e.type === 'beat') { band.beat(dance.beat); if (e.n === 1) game.sound('step_wood', { ...here }); } if (e.type === 'stop') { game.sound(e.clean ? 'dry_fire' : 'table_tap', { ...here, y: F + 1.3 }); if (e.clean) twirl += 0.35; } if (e.type === 'scratch') game.sound('hit_metal', { ...here, y: F + 1.3 });
          if (e.type === 'took' && !told) { told = true; if (!tries) words.say(...(said.closed ?? [])); } if (e.type === 'part' && !tries) words.say(...(said[e.part] ?? [])); if (e.type === 'part' && e.part === 'chorus' && !tries) words.only(said.strikes?.[0] ?? '');
          if (e.type === 'apart') since = 0;
          if (e.type === 'lost') c.guards.forEach((g, i) => { g.goes(here.x + 1.2 + i * 0.4, here.z + 0.8 - i, facing(g.pos, here), 2.4); });
        }
        // three of them go through between the two, one behind the other, once the lens is out of their way
        if (since >= 0) { const was = since; since += dt; pass.forEach((q, i) => { const go = 0.5 + i * 0.45; if (was < go && since >= go) { const a = round(deg, RING.core + 0.2), b = round(deg + (i - 1) * 3.5, Math.min(9.7, r + 3)); q.put(a.x, a.z, facing({ ...a, y: F }, { ...b, y: F })); q.goes(b.x, b.z, facing({ ...b, y: F }, here), 1.8); } }); }
        places(dt); if (dance.state === 'lost') return (over += dt) > 2.2 ? 'lost' : 'on'; if (until === 'won') { if (dance.state !== 'won') return 'on'; return (over += dt) > 1.2 ? 'done' : 'on'; } return dance.part === until && words.quiet ? 'done' : 'on';
      },
      lens(): Lens {
        const k = apart * apart * (3 - 2 * apart), p = here, yaw = (deg + 90) * RAD + 0.38 * Math.sin(seen * PI * 2 / 19) * (1 - k), f = { x: Math.sin(yaw), z: Math.cos(yaw) }, side = { x: Math.cos(yaw), z: -Math.sin(yaw) };
        const off = Math.min(2.15, r - RING.core), /* (a little from behind him, and down to their shoes) */ beside = V(p.x + side.x * off - f.x * 0.2, F + 1.36, p.z + side.z * off - f.z * 0.2), over_ = V(p.x - f.x * 3.1 + side.x * 0.75, F + 1.78, p.z - f.z * 3.1 + side.z * 0.75), eye = V(beside.x + (over_.x - beside.x) * k, beside.y + (over_.y - beside.y) * k, beside.z + (over_.z - beside.z) * k), look = V(p.x + f.x * k, F + 0.93 + 0.27 * k, p.z + f.z * k);
        return hidesHim(shot(eye, look, 46 + (1 - k) * (7 + 14 * (1 - off / 2.15))));
      },
      body: () => null, stop() { words.stop(); band.stop(); if (pin) pin.position.y = -400; his_.stop(); hers_?.feet.stop(); lit(game, V(0, F, 0), { x: 0, z: 0 }, 0); for (const q of [c.tao, c.kwan, c.wife]) { q.pos.y = F; q.st.contact = undefined; q.st.vel = { x: 0, y: 0, z: 0 }; } },
    } as unknown as Playing;
  };
}
export const hold = dancing('hold', 'figure', [], {});
export const figure = dancing('figure', 'free', [], { closed: ['paying', 'floors', 'working', 'drawings'] });
export const chorus = dancing('chorus', 'won', ['empty', 'say', 'name', 'lam', 'register'], { strikes: ['window'] });

/** He turns her once more, because the room is watching; the chair; her hands, the mended thumb underneath; a child's sun. They clap, for the band and for the two of them */
export const CHAIR = { walks: 3.4, sits: 4.2, claps: 6.5, paper: 7.4, /** he puts it back into her glove */ back: 11, over: 12 } as const;
export const chair: Beat = ({ game }) => {
  game.put('chair'); const c = cast(game), p = at(...HALL.chair), words = new Words(game, 'm17/dance'), band = playing(game), look = facing(p, at(0, 0)), from = at(66, 9.5), { hero } = game; let t = 0, on: 'walks' | 'sits' | 'free' = 'walks', left = false, clapped = false; c.tao.hide(false); c.alone(true); c.waiter.hide(true);
  c.kwan.put(from.x, from.z, facing(from, p)); c.kwan.goes(p.x, p.z, look, 1.5); words.say('door'); const to = at(90, 16.6);
  return {
    get hands() { return on === 'free' ? 'walk' as const : 'none' as const; }, get to() { return on === 'free' ? to : null; }, skip() { left = true; },
    tick(dt: number) {
      t += dt; words.tick(dt); if (t < 2 || t > CHAIR.over) band.tick(dt); if (on === 'walks' && t > CHAIR.walks) { on = 'sits'; c.kwan.put(p.x, p.z, look); c.kwan.st.mode = 'sit'; } if (!clapped && t > CHAIR.claps) { clapped = true; game.sound('clapping', at(270, 8)); } if (on === 'sits' && t > CHAIR.over && words.quiet) { on = 'free'; for (const g of c.guards) g.hide(true); }
      const h = hero.pos; c.tao.pos.x = h.x; c.tao.pos.z = h.z; c.tao.facing = hero.facing; c.tao.st.vel = on === 'free' ? { ...hero.vel } : { x: 0, y: 0, z: 0 }; const sun = game.scene.getObjectByName(SUN); if (sun) { const k = on !== 'walks' && t > CHAIR.paper - 0.6 && t < CHAIR.back; sun.position.set(p.x - 0.36, k ? F + 0.66 : -400, p.z + 0.02); sun.rotation.set(-1.05, look, 0, 'YXZ'); } return left || (on === 'free' && h.x > OUT.x - 1.2 && Math.abs(h.z - A.z) < 2.6) ? 'done' : 'on';
    },
    lens(): Lens | null { if (on === 'free') return null; const k = t > CHAIR.paper; return hidesHim(k ? shot(V(p.x - 0.95, F + 1.3, p.z + 0.4), V(p.x - 0.33, F + 0.67, p.z + 0.02), 27) : shot(V(p.x - 3.1, F + 1.75, p.z - 2.1), V(p.x - 0.3, F + 1, p.z), 44)); },
    stop() { words.stop(); band.stop(); c.alone(false); },
  } as unknown as Playing;
};
