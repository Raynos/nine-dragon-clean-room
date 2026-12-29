// The White Wards as the city calls them when he comes near (src/zone/city/district.ts). What is drawn and what is solid is in shapes.ts; here is what
// breathes: the light of the tubes, the three signs, the bellows, and the click.
import * as THREE from 'three/webgpu';
import { PAGE } from '../../sound/page';
import { EVERY, STREET } from '../../kit/breath';
import { glowAt, switches } from '../../zone/neighbourhood/white-wards/breath';
import type { Shape } from '../../look/parts/shape';
import type { Asked, Looks } from '../../zone/city/district';
import { cut, shapesOf } from '../../zone/city/shapes';
import { card } from './card';
import { L, type RGB } from './paint';
import { props, type Props } from './props';
import { AT, on, toCity } from './where';
import { zone } from './zone';

/** how bright each is at its brightest, and how much of that a breath takes. Slow, soft and never dark: nobody shall have to look away */
const LIGHTS = { 'wards-air': { colour: [0.5, 1, 0.82], power: 0.85, deep: 0.7 }, 'wards-cold': { colour: L.cold, power: 2.3, deep: 0.3 }, 'wards-tooth': { colour: L.tooth, power: 2.6, deep: 0.16 }, 'wards-eye': { colour: L.eye, power: 2.8, deep: 0.16 }, 'wards-foot': { colour: L.foot, power: 2.2, deep: 0.16 } } as const satisfies Record<string, { colour: RGB; power: number; deep: number }>;
const SIGNS: Readonly<Record<string, keyof typeof LIGHTS>> = { tooth: 'wards-tooth', eye: 'wards-eye', foot: 'wards-foot', cold: 'wards-cold' };
/** where the click comes from: between the two rooms with the beds, and, deeper, out of the hall with the pumps */ const WARD = toCity(on(3.5, 0, 1.2, -1.5)), HALL = toCity(on(-9.5, 0, 1.6, -3));
export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const { prints: _, look, ...drawn } = await shapesOf(card.id, { phone }), shapes: Record<string, Shape> = { ...look.shapes }, breath = STREET, things: THREE.Object3D[] = [], lit: { name: string; material: THREE.MeshBasicNodeMaterial; now: number }[] = [], off = new Set<string>(); let here: { readonly x: number; readonly y: number; readonly z: number } | null = null;
  const take = (name: string): THREE.BufferGeometry[] => { const s = shapes[name]; delete shapes[name]; return s?.triangles ? cut(s, 200) : []; };
  for (const name of Object.keys(LIGHTS)) { const material = new THREE.MeshBasicNodeMaterial(); material.name = name; lit.push({ name, material, now: 1 }); for (const g of take(name)) { const m = new THREE.Mesh(g, material); m.name = name; m.castShadow = false; things.push(m); } }
  let art: Props | null = null; if (typeof document !== 'undefined') try { art = await props(); things.push(...art.things); } catch (e) { console.warn('the White Wards have no beds:', e); }
  const shine = (dt: number): void => { for (const q of lit) { const { colour, power, deep } = LIGHTS[q.name as keyof typeof LIGHTS], to = off.has(q.name) ? 0.04 : 1; q.now += (to - q.now) * Math.min(1, dt * 7); q.material.color.setRGB(colour[0], colour[1], colour[2]).multiplyScalar(power * q.now * (1 - deep * (1 - glowAt(breath.swell)))); } }; shine(0);
  // the light on the walls goes with what gives it: the tubes' with the breath, softly, a sign's with its sign
  const same = (a: RGB, b: RGB): boolean => a.every((v, i) => Math.abs(v - b[i]!) < 1e-6), goes: { i: number; by: { now: number } | null }[] = [];
  for (const [i, l] of drawn.lamps.entries()) { const sign = l.kind === 'sign' ? Object.values(SIGNS).find((n) => same(l.colour, LIGHTS[n].colour)) : undefined; if (sign) goes.push({ i, by: lit.find((q) => q.name === sign)! }); else if (l.inside || same(l.colour, L.cold)) goes.push({ i, by: null }); }
  const cold = lit.find((q) => q.name === 'wards-cold')!;
  return {
    ...drawn, at: AT, look: { ...look, shapes }, things, zone,
    draw(dt) { const clicks = breath.tick(Math.min(dt, EVERY / 2)); shine(dt); art?.breathes(breath.swell); art?.turns(dt); if (clicks && here) { /* (a menu's sound, which the engine doesn't place: how near it is is reckoned here) */ const [w, h] = [WARD, HALL].map((p) => 1 / (1 + (Math.hypot(here!.x - p.x, here!.y - p.y, here!.z - p.z) / 7) ** 2)) as [number, number], deep = h > w, loud = 0.6 * Math.max(w, h); if (loud > 0.02) PAGE.audio?.play('xp_tick', { volume: loud, pitch: deep ? 0.36 : 0.55 }); } },
    carries(hands) { for (const { i, by } of goes) hands.level(i, by ? by.now : cold.now * (0.8 + 0.2 * glowAt(breath.swell))); },
    // (it is heard only while there is a game: not under a menu's picture of the city)
    begin(game) { const leave = switches(game.scene, off); here = game.hero.pos; return { stop() { leave(); here = null; } }; },
    // mission 14 turns a sign off for a second, and all the white tubes: 'off' and 'on'
    shows(name, how) { const is = SIGNS[name.replace(/^white-wards\//, '')]; if (!is) return false; if (how === 'off') off.add(is); else off.delete(is); return true; },
  };
}
