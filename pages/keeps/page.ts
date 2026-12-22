// What the story leaves behind: eleven stalls, a sign, what Zhen wears, the counter and the goal that is never ticked. Each
// press ends a mission as if it had been played. Open the page again: it is as it was.
import * as THREE from 'three/webgpu';
import { Body, type Doing, type Dress, type Piece } from '../../src/foes/plain/body';
import { COURIER } from '../../src/foes/plain/dress';
import { Pool } from '../../src/foes/plain/pool';
import { apart } from '../../src/life/shelf';
import { Stage } from '../../src/life/stage';
import { countBox } from '../../src/play/count-box';
import { Book, story } from '../../src/zone/book';
import type { World } from '../../src/zone/goals';
import { Keeper } from '../../src/zone/keeper';
import type { Count, Quest } from '../../src/zone/quest';
import { City, Visit } from '../../src/zone/visit';

/** what the counter says when a mission is over; the numbers are the story's */
const COUNTS: Record<number, readonly Count[]> = { 4: [{ line: 'all', to: 88 }], 6: [{ line: 'all', to: 611 }], 7: [{ line: 'all', by: 1 }], 10: [{ line: 'all', pencil: 812 }], 11: [{ line: 'all', to: 812 }], 15: [{ line: 'in', to: 3 }, { line: 'out', to: 1 }], 16: [{ line: 'out', to: 3 }] };
const real = story(), HANDS: Quest = real.get('both-hands') ?? { id: 'both-hands', kind: 'main', name: 'Both hands', level: 1, place: 'x', stands: { done: 'm20' }, steps: [{ id: 'goal', text: 'Make her use both hands', goal: { do: 'stand' } }] };
const $ = (id: string): HTMLElement => document.getElementById(id)!, shelf = await apart('keeps'), visit = new Visit(new City(shelf), shelf, '1', undefined, new Book([HANDS], real.soon, undefined, real.leaves)), keeper = new Keeper(visit), save = visit.quests.save;
const nowhere: World = { dt: 0, level: 20, calm: true, near: () => false, beaten: () => false, aboard: () => false };

const stage = new Stage($('gl') as HTMLCanvasElement, 0xa9b4ba, 120), { scene, camera } = stage, pool = new Pool(), market = new THREE.Group();
scene.add(pool.group, market);
stage.boxes([{ x: 0, y: -0.5, z: 0, hx: 40, hy: 0.5, hz: 45 }], 0x8d8c86);
const paint = (hue: number): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color: hue, roughness: 0.85 }), CLOTHS = [0xb0472f, 0x2f6f6a, 0xc79a3c, 0x45607d, 0x8c3f5e].map(paint), WOOD = paint(0x6d4a30), BROKEN = paint(0x57504a);
function box(x: number, y: number, z: number, w: number, h: number, d: number, m: THREE.Material, lean = 0): void { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.z = lean; o.castShadow = o.receiveShadow = true; market.add(o); }
/** the market's sign: two characters, and one of them never lights again */
function sign(now: readonly string[]): void {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, down = now.includes('sign-down'), half = now.includes('sign-half-lit');
  c.width = 512; c.height = 256; g.fillStyle = '#16191d'; g.fillRect(0, 0, 512, 256); g.font = '700 190px "Songti TC", "Noto Serif CJK TC", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  ['夜', '市'].forEach((x, n) => { const lit = !down && !(half && n === 0); g.fillStyle = lit ? '#ff9a4d' : '#33383d'; g.shadowColor = lit ? '#ff7a2a' : 'transparent'; g.shadowBlur = lit ? 26 : 0; g.fillText(x, 134 + n * 244, 134); });
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.5), new THREE.MeshBasicNodeMaterial({ map }));
  o.position.set(0, down ? 1.2 : 5.1, -4.4); o.rotation.z = down ? -0.35 : 0; market.add(o);
  if (now.includes('reward-notice')) box(3.4, 4.6, -4.4, 0.9, 1.2, 0.05, paint(0xe8dfc6));
}
/** what she wears by now, as pieces on a plain body. The finished Zhen is somebody else's work */
function zhen(wears: readonly string[]): Dress {
  const has = (x: string): boolean => wears.includes(x), SASH = 0x7a3fa0, whole = !has('sash-half');
  const gear: Piece[] = [...COURIER.gear.filter((p) => p.on !== 'off' && p.hue !== COURIER.top), { on: 'hips', s: 'cone', at: [0, -0.12, 0], size: [0.5, 0.4, 0.42], hue: 0xd9d6cd },
    { on: 'hips', s: 'rod', at: [0, 0.08, 0], size: [0.42, 0.3, 0.1], hue: SASH, turn: [Math.PI / 2, 0, 0] }, { on: 'hips', s: 'box', at: [0.17, whole ? -0.22 : -0.08, 0.14], size: [0.1, whole ? (has('sash-torn') ? 0.42 : 0.56) : 0.18, 0.02], hue: SASH },
    ...(has('sleeve-cut') ? [{ on: 'chest', s: 'box', at: [-0.25, -0.12, 0.03], size: [0.05, 0.24, 0.13], hue: 0xb03a30 } as Piece] : []), ...(has('cheek-scar') ? [{ on: 'head', s: 'box', at: [0.04, 0.1, 0.078], size: [0.05, 0.014, 0.03], hue: 0xa02a24, turn: [0, 0, 0.5] } as Piece] : [])];
  return { ...COURIER, top: 0xd9d6cd, legs: 0x8d8a83, gear };
}
let body = new Body(zhen([])), worn = '-', shown = '-';
const standing: Doing = { x: innerWidth < innerHeight ? -0.8 : 1.6, y: 0, z: innerWidth < innerHeight ? 28 : 4.6, facing: 0.35, ahead: 0, aside: 0, grounded: true, stance: 'wait', blow: null, reel: 0, lie: 0, spent: false }, counter = countBox(visit.counter, visit.quests.book.leaves.counter);
$('count').append(counter.el);

const over = (): number => Math.max(0, ...save.over.filter((o) => /^m\d+$/.test(o.id)).map((o) => Number(o.id.slice(1))));
function end(n: number): void {
  if (!save.over.some((o) => o.id === `m${n}`)) save.over.push({ id: `m${n}`, how: 'done' });
  if (n === 20) save.past.m20 = real.get('m20')?.steps.map((s) => s.id) ?? [];
  for (const c of COUNTS[n] ?? []) visit.counter.move(c);
}
function draw(): void {
  visit.tick(nowhere); keeper.now();
  const n = over(), { streets } = visit, gaps = streets.at('market-stalls'), now = streets.at('market-sign'), wears = streets.wears('zhen');
  if (gaps.join() + now.join() !== shown) {
    shown = gaps.join() + now.join(); market.clear(); sign(now);
    for (let i = 1; i <= 11; i++) {
      const x = (i - 6) * 1.75, m = CLOTHS[i % CLOTHS.length];
      if (gaps.includes(`stall-gap-${i}`)) { box(x - 0.2, 0.08, -1.2, 1.1, 0.1, 0.5, BROKEN, 0.08); box(x + 0.35, 0.2, -1, 0.09, 0.9, 0.09, BROKEN, 1.2); continue; }
      box(x, 0.45, -1.2, 1.4, 0.9, 0.8, WOOD); box(x, 2.15, -1.1, 1.6, 0.08, 1.3, m); for (const s of [-0.68, 0.68]) box(x + s, 1.1, -1.6, 0.07, 2.2, 0.07, WOOD);
    }
  }
  if (wears.join() !== worn) { worn = wears.join(); body = new Body(zhen(wears)); }
  $('stands').textContent = visit.quests.standing().map((s) => s.step.text).join() || (n === 20 ? 'She used both hands.' : '');
  $('says').textContent = n ? `Mission ${n} is over. ${gaps.length ? `${gaps.length} gaps in the stalls.` : 'The stalls are whole.'}` : gaps.length ? 'The fall broke eleven stalls.' : 'Before the first mission.';
  $('more').textContent = `Zhen: ${wears.map((w) => w.replace('-', ' ')).join(', ') || 'as she was'}. The sign: ${now.includes('sign-down') ? 'down' : now.length ? 'mended, and it says only "market"' : 'whole'}.`;
  const act = (text: string, f: () => void, off = false): HTMLButtonElement => { const b = document.createElement('button'); b.className = 'plain'; b.type = 'button'; b.textContent = text; b.disabled = off; b.onclick = () => { f(); draw(); }; return b; };
  $('acts').replaceChildren(...(n === 0 && !gaps.length ? [act('He falls into the market', () => visit.quests.raise('stalls-broken'))] : [act(n < 20 ? `End mission ${n + 1}` : 'All twenty are over', () => end(n + 1), n >= 20)]),
    act('From the start', () => { save.over.length = save.flags.length = 0; for (const k of [save.on, save.past, visit.counter.save.on, visit.counter.save.pencil] as Record<string, unknown>[]) for (const x of Object.keys(k)) delete k[x]; }));
}
draw();
void stage.run((dt) => {
  const tall = camera.aspect < 1;
  camera.position.set(0, tall ? 5 : 2.7, tall ? 40 : 10.8); camera.lookAt(0, tall ? 3 : 2.5, -1); stage.shine({ x: 0, y: 0, z: 2 });
  pool.begin(); body.draw(standing, dt, pool); pool.end(); counter.draw();
});
