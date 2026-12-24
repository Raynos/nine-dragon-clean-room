// Every part of the kit that asks for a sound gets one from the page. On 23 December the object they asked went with the test pages, and for a day all of them were silent in the game,
// the warnings of the floors that hurt among them, and no test said so.
import { readFileSync } from 'node:fs';
import * as THREE from 'three/webgpu';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { open, type Bout } from '../../src/kit/bout';
import { bouts as heaps } from '../../src/kit/bouts/heap';
import { ApartView } from '../../src/kit/apart-view';
import { CurtainView } from '../../src/kit/curtain-view';
import { EarsView } from '../../src/kit/ears-view';
import { WaterView } from '../../src/kit/flood-view';
import { HazardView } from '../../src/kit/hazard-view';
import { LessBody } from '../../src/kit/less-body';
import { LinesView } from '../../src/kit/lines-view';
import { Pair } from '../../src/kit/rooms/climb';
import { Theatre } from '../../src/kit/rooms/seats';
import { Sounds } from '../../src/kit/sounds';
import { StandView } from '../../src/kit/stand-view';
import { OneSound } from '../../src/one/sound';
import { PAGE } from '../../src/sound/page';

/* eslint-disable @typescript-eslint/no-explicit-any */
const O = { x: 0, y: 0, z: 0 }, hero = (): any => ({ pos: { ...O }, take() {}, onCarry: null });
/** somebody who tells what happens, and what we let happen */
const tells = () => { const all: ((e: any) => void)[] = []; return { on: (f: (e: any) => void) => { all.push(f); }, says: (...es: any[]) => { for (const e of es) for (const f of all) f(e); } }; };
/** each part, made as small as it goes, and what it is asked to tell: how many different sounds that has to be */
const PARTS: Readonly<Record<string, readonly [least: number, asks: () => void | Promise<void>]>> = {
  'apart-view': [6, () => { const t = tells(); new ApartView({ apart: { sections: [], onHappened: t.on }, lamps: [] } as any, new THREE.Scene(), { bare: true }); t.says(...['dust', 'leans', 'settles', 'groans', 'rumbles', 'thuds', 'shears', 'slides', 'stops'].map((type) => ({ type, at: O }))); }],
  'bouts/heap': [1, async () => { const b = heaps[0] as unknown as Bout, s = await open(b), g = b.begin(s) as any; b.view!(g, s, new THREE.Scene()); vi.useFakeTimers(); g.heard(null, true); vi.advanceTimersByTime(900); vi.useRealTimers(); }],
  'curtain-view': [1, () => { new CurtainView(new THREE.Scene(), { plan: { a: O, b: { x: 3, y: 0, z: 0 }, top: 4, foot: 0 }, long: 3, share: 1, on: () => false } as any, hero()).draw(1 / 60, new THREE.PerspectiveCamera() as any); }],
  'ears-view': [2, () => { const t = tells(), style = {}; vi.stubGlobal('document', { createElement: () => ({ style }), body: { append() {} } }); new EarsView({ onRing: t.on } as any, new THREE.Scene()); t.says({ kind: 'step', at: O, loud: 1 }, { kind: 'breath', at: O, loud: 1 }); }],
  'flood-view': [1, () => { const t = tells(); new WaterView(new THREE.Scene(), { flood: { pools: [] }, rings: { onRing: t.on, all: [] }, hero: hero(), water: () => new THREE.MeshBasicNodeMaterial() } as any); t.says({ kind: 'blow', ...O, loud: 1 }); }],
  'hazard-view': [8, () => { const t = tells(); new HazardView({ all: [], onCue: t.on } as any, new THREE.Scene(), {} as any); for (const [of, whats] of [['row', ['warn', 'on', 'off', 'hit']], ['steam', ['knock', 'on']], ['plate', ['smoke', 'hit']], ['wheel', ['warn', 'on', 'hit']], ['glass', ['on', 'hit']]] as const) t.says(...whats.map((what) => ({ of: { what: of }, what, at: O }))); }],
  'less-body': [5, () => { const t = tells(), sword = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1, 0.02)); new LessBody({ body: { update() {}, sword, sockets: { gripR: new THREE.Object3D() } }, edge() {} } as any, { onEvent: t.on, fight: { hero: hero() } } as any, new THREE.Scene()); t.says(...['snapped', 'thrown', 'dropped', 'has', 'openSide'].map((type) => ({ type }))); }],
  'lines-view': [5, () => { const t = tells(); new LinesView({ rope: { onEvent: t.on } } as any, {} as any, new THREE.Scene()); t.says(...['taut', 'climbs', 'up', 'home', 'over'].map((type) => ({ type, at: O }))); }],
  'rooms/climb': [1, () => { const h = hero(); new Pair({} as any, h); h.onCarry({ type: 'leapt' }); }],
  'rooms/seats': [3, () => { const g = new Theatre({} as any, hero()); for (const type of ['shakes', 'goes', 'fell']) (g.seats as any).onEvent({ type, seat: { lane: 0, z: 10 } }); }],
  'stand-view': [4, () => { const t = tells(); new StandView({ stand: { plan: { at: O, wide: 3, out: 0 }, goods: [], spot: () => O, onEvent: t.on }, s: { hero: hero() } } as any, new THREE.Scene()); t.says({ type: 'stopped', into: true }, { type: 'back' }, { type: 'takes' }); }],
};

describe('what the kit asks for is heard', () => {
  let asked: string[] = [];
  beforeEach(() => { asked = []; new OneSound({ play: (id: string) => { asked.push(id); }, into: () => null } as any); });
  afterEach(() => { PAGE.audio = null; vi.unstubAllGlobals(); vi.useRealTimers(); });
  it.each(Object.entries(PARTS))('%s', async (_name, [least, asks]) => { await asks(); expect(new Set(asked).size).toBeGreaterThanOrEqual(least); }, 60_000);
  it.each(Object.entries(PARTS))('%s plays on without a page, and without a fault', async (_name, [, asks]) => { PAGE.audio = null; await asks(); expect(asked).toEqual([]); }, 60_000);
  it('the game itself makes the sound they ask', () => { expect(readFileSync('pages/one/page.ts', 'utf8')).toMatch(/new OneSound\(audio\)/); expect(Sounds.now).toBe(Sounds.now); expect(Sounds.now).not.toBeNull(); PAGE.audio = null; expect(Sounds.now).toBeNull(); });
});
