// Mission 7, the morning on the terrace: the street has lined up by floors along the way they cleared, Mrs Fong goes down her book, and one line in it has no tick (roll call).
// Then the screen comes on, and Fei has him by the sleeve (7.3). All in the line's own metres (where.ts, LINE): z away from her along the rail, x towards it.
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Host } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { oneScreen } from '../../screens/one';
import { SLATE_MAN } from '../../hero/lift';
import { ROLES } from '../m3/folk';
import { Cast } from '../m4/cast';
import { FEI, FONG, YUN } from '../m4/folk';
import { painted } from '../../look/terrace/furnish';
import type { Goes } from '../plain';
import { BAREHEADED, HEAD } from '../../zone/shops/noodle-man';
import { headed, shot } from '../standing';
import { People, type Spot } from './people';
import { SERIF, written } from './room';
import { chat } from './talk';
import { BOOK, LINE_MARKS } from './where';

/** s for all the floors to call their number; how many there are without him */
export const CALL = { secs: 9, all: 611 } as const;
/** the one from the roof, whose cart it was */
const OLD_MAN = { ...ROLES.father, seed: 163, params: { ...ROLES.father.params, height: 1.63, build: -0.3, muscle: -0.4, age: 74 }, outfit: { ...ROLES.father.outfit, hair: { col: [0.42, 0.41, 0.4] as [number, number, number], style: 'short' as const } } };
const PAGE: Vec = { x: BOOK.x + 0.06, y: 1.2, z: BOOK.z + 0.52 };
/** The floors, two and two down the cleared way, which steps back twice with the rail: so many, from there on, and how far from the rail their middle is. All look at her */
const FILES = [[16, 23.1, -1.55], [18, 29.9, -3.55], [10, 38, -4.55]] as const;
export const LINES: readonly Spot[] = FILES.flatMap(([many, from, mid], f) => Array.from({ length: many }, (_, i): Spot => { const k = f * 20 + i, x = mid + (i % 2 ? 0.34 : -0.34) + 0.16 * (hash2(k, 1) - 0.5), z = from + Math.floor(i / 2) * 0.82 + 0.2 * (hash2(k, 2) - 0.5); return { at: [x, z], facing: Math.atan2(BOOK.x - x, BOOK.z - z) + 0.3 * (hash2(k, 3) - 0.5), busy: false }; }));
/** the page: a line and a tick for each, and the last one without */
function page(): THREE.Mesh | null {
  if (!painted()) return null; const m = written(0.3, 0.4, [PAGE.x, PAGE.y, PAGE.z], 0, (c, w, h) => {
    c.fillStyle = '#e6dcc0'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(70,60,120,.35)'; c.lineWidth = 2; c.textAlign = 'left'; const row = (i: number): number => h * (0.07 + i * 0.082);
    for (let i = 0; i < 11; i++) { c.beginPath(); c.moveTo(0, row(i) + h * 0.03); c.lineTo(w, row(i) + h * 0.03); c.stroke(); } c.fillStyle = '#2a2430'; c.font = `italic ${h * 0.04}px ${SERIF}`;
    for (let i = 0; i < 9; i++) { c.fillText(`Red Door, floor ${10 + i}. ${31 + Math.floor(9 * hash2(i, 5))}.`, w * 0.05, row(i)); c.strokeStyle = '#7a1d16'; c.lineWidth = 4; c.beginPath(); c.moveTo(w * 0.86, row(i)); c.lineTo(w * 0.89, row(i) + h * 0.015); c.lineTo(w * 0.95, row(i) - h * 0.025); c.stroke(); }
    c.font = `italic bold ${h * 0.041}px ${SERIF}`; c.fillText('Red Door, ground floor. The doorman. 1.', w * 0.05, row(10));
  }); m.rotation.set(-0.95, 0, 0); (m.material as THREE.MeshStandardNodeMaterial).side = THREE.DoubleSide; return m;
}
/** the counter in his hand, under the page's last line and not over it: 611, and then one more */
function counter(): { mesh: THREE.Mesh; says(n: number): void } | null {
  if (!painted()) return null; let paper: CanvasRenderingContext2D | null = null; const m = written(0.075, 0.042, [PAGE.x + 0.1, PAGE.y - 0.075, PAGE.z + 0.178], 0, (c) => { paper = c; }), map = (m.material as THREE.MeshStandardNodeMaterial).map!; m.rotation.set(-0.95, 0, 0.08);
  return { mesh: m, says(n) { const c = paper!, { width: w, height: h } = c.canvas; c.fillStyle = '#b9bcc0'; c.fillRect(0, 0, w, h); c.fillStyle = '#17181b'; c.fillRect(w * 0.1, h * 0.16, w * 0.8, h * 0.68); c.fillStyle = '#f1ead6'; c.font = `bold ${h * 0.62}px "Courier New", monospace`; [...String(n)].forEach((d, i) => c.fillText(d, w * (0.24 + i * 0.26), h * 0.53)); map.needsUpdate = true; } };
}
/** the noodle man's paper cap: whole on his head, in his hand, and on his head again with a piece out of its brim */
function cap(body: { sockets: Record<'head' | 'gripR', THREE.Object3D> }): { hand(): void; cut(): void } | null {
  if (!painted()) return null; const made = (gap: number): THREE.Group => {
    const g = new THREE.Group(), paper = new THREE.MeshStandardNodeMaterial({ color: 0xcfc9b4, roughness: 0.95, side: THREE.DoubleSide }), band = new THREE.MeshStandardNodeMaterial({ color: 0xa89f86, roughness: 0.95, side: THREE.DoubleSide });
    const side = new THREE.Mesh(new THREE.CylinderGeometry(0.094, 0.1, 0.075, 28, 1, true), paper), top = new THREE.Mesh(new THREE.CircleGeometry(0.094, 28), paper), brim = new THREE.Mesh(new THREE.CylinderGeometry(0.104, 0.108, 0.034, 32, 1, true, 0.45 + gap / 2, 2 * Math.PI - gap), band);
    side.position.y = 0.0375; top.position.y = 0.075; top.rotation.x = -Math.PI / 2; brim.position.y = 0.014; g.add(side, top, brim); g.traverse((o) => { o.castShadow = true; }); return g;
  }, whole = made(0), cut = made(0.75), { head, gripR } = body.sockets; for (const m of [whole, cut]) { m.position.set(0, -0.045, -0.005); head.add(m); } cut.scale.setScalar(0.001);
  return { hand() { gripR.add(whole); whole.position.set(0, 0.02, 0.09); }, cut() { whole.removeFromParent(); cut.scale.setScalar(1); } };
}
/** s after the click: he takes it off, the cleaver goes through it twice, he puts it back on and goes on frying */
const SNIPS = { off: 3, cuts: [3.7, 4.2], on: 5, over: 8 } as const;
/** the noodle man, at his pan by the rail, and the father from floor twelve beside him */
const COOK = { x: 0.85, z: 21.4 } as const, FATHER = { x: 0.35, z: 22.2 } as const;
/** those with a name, on the terrace */
function called(game: Game): { c: Cast; people: People } {
  const c = Cast.in(game), people = People.of(game, LINES); c.put('fong', FONG, { ...BOOK, y: 0, facing: 0 }).bears = 'before'; c.put('yun', YUN, { x: -3.2, y: 0, z: 19.6, facing: 0.7 }); return { c, people };
}

export const rollCall: Beat = ({ game, fresh }) => {
  const { c, people } = called(game), fong = c.has('fong')!, yun = c.has('yun')!, old = c.put('cart-man', OLD_MAN, { x: 0.35, y: 0, z: 20.6, facing: Math.PI }), { hero } = game, sheet = page(), clicker = counter(), cook = c.has('cook') ?? c.put('cook', BAREHEADED, { ...COOK, y: 0, facing: Math.PI - 0.4 }), paper = cap(cook.body); cook.bears = 'before'; if (painted()) void headed(cook.body, HEAD); if (fresh) game.put('start');
  let is: 'comes' | 'calls' | 'book' | 'clicked' = 'comes', t = 0, n = 0, now: string | null = null; const at = LINE_MARKS.before!.at; old.looks = () => (is === 'comes' ? fong.pos : hero.pos); yun.looks = () => (is === 'clicked' ? hero.pos : fong.pos); fong.looks = () => (is === 'calls' ? null : hero.pos);
  // (drawn from the start, deep under the square: made when she turns the book round, it came too late for its own picture)
  const papers = [sheet, clicker?.mesh].flatMap((m) => (m ? [m] : [])), DEEP = 30, away = (): void => { for (const m of papers) { game.scene.remove(m); m.geometry.dispose(); } }; clicker?.says(CALL.all); for (const m of papers) { m.position.y -= DEEP; m.frustumCulled = false; game.scene.add(m); }
  const turns = (): void => { is = 'book'; t = 0; n = CALL.all; people.up = 0; for (const m of papers) m.position.y += DEEP; }, clicks = (): void => { is = 'clicked'; t = 0; const k = game.click('all'); clicker?.says(CALL.all + 1); now = `Red Door ${k || CALL.all + 1}`; game.sound('click', PAGE); };
  // (the noodle man at his work, from three metres off and no nearer: nobody makes anything of it)
  const pan = (): ReturnType<typeof shot> => shot({ x: -0.4, y: 1.72, z: 18 }, { x: COOK.x - 0.1, y: 1.28, z: COOK.z }, 36, game.camera.aspect);
  const wide = (): ReturnType<typeof shot> => shot({ x: -3.7, y: 3.2, z: 16.4 }, { x: -1.3, y: 0.9, z: 24 }, 52, game.camera.aspect), read = (): ReturnType<typeof shot> => shot({ x: PAGE.x, y: PAGE.y + 0.42, z: PAGE.z + 0.42 }, PAGE, 40, game.camera.aspect);
  const playing: Goes & { readonly todo: { text: string; at?: Vec } | null } = {
    get hands() { return is === 'comes' ? 'walk' as const : 'none' as const; }, get to() { return is === 'comes' ? at : null; }, get todo() { return is === 'comes' ? { text: 'Go to Mrs Fong', at: { ...fong.pos, y: 1.7 } } : null; },
    get count() { return is === 'comes' ? null : now ?? `Red Door ${n}`; }, get lens() { return is === 'comes' ? undefined : is === 'calls' ? wide : is === 'book' || t < 2.6 ? read : t < 6.4 ? pan : wide; },
    // (one button, and no word on it, only what the counter says: she has turned the book round, and it is in his hand)
    get prompt() { return is === 'book' && t > 1.4 ? { press: 'interact' as const, text: String(CALL.all) } : null; },
    use: () => (is === 'book' && t > 1.4 ? { at: PAGE, word: '', press: clicks } : null),
    tick(dt) {
      t += dt; if (is === 'comes') { if (Math.hypot(hero.pos.x - at.x, hero.pos.z - at.z) < 0.9) { is = 'calls'; t = 0; hero.facing = Math.PI; game.cue('roll-call'); } return 'on'; }
      if (is === 'calls') { const k = Math.min(1, t / CALL.secs); n = Math.floor(CALL.all * k); people.up = Math.floor(LINES.length * k); if (t > CALL.secs + 0.8) turns(); return 'on'; }
      if (is === 'clicked') { if (t > 2.6 && t - dt <= 2.6) { away(); game.cue('after-the-click'); } const at = (s: number): boolean => t > s && t - dt <= s; if (at(SNIPS.off)) paper?.hand(); if (SNIPS.cuts.some(at)) game.sound('table_tap', cook.pos); if (at(SNIPS.on)) paper?.cut(); return t > SNIPS.over ? 'done' : 'on'; } return 'on';
    },
    skip() { if (is === 'comes') { game.put('before'); } else if (is === 'calls') turns(); else if (is === 'book') clicks(); else { paper?.cut(); t = SNIPS.over; } },
    stop() { away(); people.up = 0; old.looks = yun.looks = fong.looks = null; },
  };
  return playing;
};

/** the street's screen, on its post by the stair, behind Mrs Fong: dark until he is on */
export const SCREEN = { x: -2.7, y: 3.2, z: 14.6 } as const;
async function screenOn(game: Game): Promise<Extra | null> {
  if (!painted()) return null; const one = await oneScreen((game as Game & Pick<Host, 'screen'>).screen.renderer, { id: 'square', kind: 'panel', at: [SCREEN.x, SCREEN.y, SCREEN.z], turn: 0, lean: 8, wide: 2.6, tall: 1.46, age: 0.4, dirt: 0.35, bright: 0.75 }, { still: true }); game.scene.add(one.group);
  return { draw: (dt: number) => one.tick(dt), stop() { game.scene.remove(one.group); one.channel.dispose(); one.screens.dispose(); } };
}

/** The company man with his box of 611 tickets: he comes up to the noodle man and the father from floor twelve, and it is those two who shake their heads. He holds it out for a while, and goes away */
const OFFER = { comes: { x: 0.8, z: 15.1 }, stands: { x: 0.8, z: 19.8 }, no: [2.3, 4.4], leaves: 4.9, over: 7 } as const;
const COMPANY = { ...SLATE_MAN, seed: 1511 };
/** no: his eyes go from one side of that man to the other */
const shakes = (at: Vec, t: number, late = 0): Vec => { const k = t - OFFER.no[0] - late; return { x: at.x + (k > 0 && t < OFFER.no[1] ? 1.1 * Math.sin(k * 7.5) : 0), y: at.y, z: at.z }; };
function tickets(): THREE.Group {
  const g = new THREE.Group(), card = new THREE.MeshStandardNodeMaterial({ color: 0xb08a4a, roughness: 0.9 }), box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.28), card); g.add(box);
  // (on three sides: the two of them read it, and so does the lens, from beside him)
  const label = (w0: number, at: [number, number, number], yaw: number): THREE.Mesh => written(w0, 0.13, at, yaw, (c, w, h) => { c.fillStyle = '#efe3c4'; c.fillRect(0, 0, w, h); c.fillStyle = '#8f1d14'; c.font = `bold ${h * 0.62}px ${SERIF}`; c.fillText('611', w / 2, h * 0.54); }); g.add(label(0.34, [0, 0, 0.142], 0), label(0.23, [-0.212, 0, 0], -Math.PI / 2), label(0.23, [0.212, 0, 0], Math.PI / 2)); box.castShadow = true; return g;
}

export const goodNews: Beat = ({ game, fresh }) => {
  const { c, people } = called(game), { hero } = game, stand = LINE_MARKS.fei!, yun = c.put('yun', YUN, { x: -3.6, y: 0, z: 17.8, facing: 2.4 }), fei = c.put('fei', FEI, { ...stand.at, y: 0, facing: stand.facing }); if (fresh) game.put('before');
  const talk = chat(game, 'good-news', { who: { fei, yun } }), front: Vec = { x: fei.pos.x + 1.1, y: 0, z: fei.pos.z + 0.4 }; let on = false, over = false, lit: Extra | null = null; people.up = 9;
  const cook = c.has('cook') ?? c.put('cook', BAREHEADED, { ...COOK, y: 0, facing: Math.PI }), father = c.put('father', ROLES.father, { ...FATHER, y: 0, facing: Math.PI }), man = c.put('company', COMPANY, { ...OFFER.comes, y: 0, facing: 0 }), crate = painted() ? tickets() : null; let offers = -1; man.bears = 'load';
  if (crate) { man.body.group.add(crate); crate.position.set(0, 1.02, 0.36); void headed(father.body, 'father'); if (fresh) { cap(cook.body)?.cut(); void headed(cook.body, HEAD); } }
  const goes = (): void => { talk.stop(); on = false; offers = 0; people.seen = { ...COOK, y: 0 }; cook.put(COOK.x, COOK.z, Math.PI); cook.bears = 'folded'; father.bears = 'loose'; man.goes(OFFER.stands.x, OFFER.stands.z, 0, 1.5); cook.looks = () => shakes(man.pos, offers); father.looks = () => shakes(man.pos, offers, 0.35); man.looks = () => (offers < OFFER.leaves ? cook.pos : null); };
  const three = (): ReturnType<typeof shot> => shot({ x: 0.05, y: 1.68, z: 17.4 }, { x: 0.65, y: 1.2, z: 20.7 }, 38, game.camera.aspect);
  fei.looks = yun.looks = () => (on ? hero.pos : { ...SCREEN, y: 1.7 });
  void screenOn(game).then((e) => { if (!e) return; if (over) e.stop(); else game.extras.add((lit = e)); }, (e: unknown) => console.warn('the screen on the terrace stays dark:', e));
  const playing: Goes & { readonly todo: { text: string; at?: Vec } | null } = {
    get hands() { return on || offers >= 0 ? 'none' as const : 'walk' as const; }, get lens() { return offers >= 0 ? three : on ? talk.lens : undefined; }, get to() { return on || offers >= 0 ? null : front; }, get todo() { return on || offers >= 0 ? null : { text: 'Find her under the screen', at: { ...fei.pos, y: 1.7 } }; },
    tick(dt) {
      if (offers >= 0) { const was = offers; offers += dt; if (was < OFFER.leaves && offers >= OFFER.leaves) man.goes(OFFER.comes.x, OFFER.comes.z, Math.PI, 1.4); return offers > OFFER.over ? 'done' : 'on'; }
      if (on) { if (talk.tick(dt) !== 'on') goes(); return 'on'; } if (Math.hypot(hero.pos.x - front.x, hero.pos.z - front.z) < 1) { on = true; people.up = 0; people.seen = fei.pos; } return 'on'; },
    draw(dt, k) { if (on) talk.draw?.(dt, k); }, skip() { if (offers >= 0) offers = OFFER.over; else if (on) talk.skip?.(); else game.put({ at: { ...front, y: 0.05 }, facing: Math.PI }); },
    stop() { over = true; if (offers < 0) talk.stop(); cook.looks = father.looks = man.looks = null; people.seen = null; people.up = 0; if (lit) { game.extras.delete(lit); lit.stop(); } },
  };
  return playing;
};
