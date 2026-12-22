// What the page can show. Each entry gives a place for the stage, and the words beside it.
import * as THREE from 'three/webgpu';
import { Shape, type V3 } from '../../src/look/parts/shape';
import * as H from '../../src/look/doors/hanging';
import { doorway, doorPlan, sway, type Swing } from '../../src/look/doors/doors';
import { wallWith, type Hole } from '../../src/look/parts/parts';
import { SELLS, TRADES, banner, bigNeon, front, lanterns, shopBoard, signShape, signStack, type Trade } from '../../src/look/doors/fronts';
import * as K from '../../src/look/things/market';
import { WAYS } from '../../src/look/ways/ways';
import { LOOKS, piece, sizeOf } from '../../src/look/things/all';
import { LEAST, Rough, p } from '../../src/look/things/make';
import { rooms } from './rooms';
import { dice } from '../../src/look/stand/street';
import type { Place } from './stage';
import { corner } from './corner';
import { green } from './green';
import { flight } from './flight';
import { awnings } from './awning';
import { goods } from './goods';
import { rock } from './cliff';
import { washing } from './washing';
import { car, climb, night } from './wreck';

export interface Shown { place: Place; title: string; words: string; next?: Record<string, string> }
const studio = (s: Shape, wide: number, deep: number, high = 4): void => {
  s.quad([-wide, 0, deep], [wide, 0, deep], [wide, 0, -deep], [-wide, 0, -deep], p('concrete-plain', [.8, .82, .86], { grime: .3 })); s.quad([-wide, 0, -deep], [wide, 0, -deep], [wide, high, -deep], [-wide, high, -deep], p('concrete-cast', [.8, .82, .86], { grime: .3 }));
};
const lit = (s: Shape, x: number, y: number, z: number, k = 1): void => { s.lamp({ at: [x - 1.6 * k, y + 1.1 * k, z + 1.8 * k], colour: [1, .8, .6], power: 46 * k * k, reach: 9 * k, kind: 'lamp' }); s.lamp({ at: [x + 2.1 * k, y + .3 * k, z + .9 * k], colour: [.45, .7, 1], power: 20 * k * k, reach: 8 * k, kind: 'lamp' }); s.lamp({ at: [x - 1.4 * k, y + .5, z - .9 * k], colour: [1, .35, .3], power: 7 * k * k, reach: 6 * k, kind: 'lamp' }); };
const cost = (s: Shape): string => `${s.triangles.toLocaleString('en')} triangles, ${(s.build().getAttribute('position').count * 40 / 1024 + s.triangles * 6 / 1024).toFixed(0)} KB`;
const floor: [V3, V3][] = [[[-40, -1, -40], [40, -.02, 40]]];
const HANG: Record<string, (s: Shape, o: H.Hang) => void> = { cage: (s, o) => s.at([0, 1, 0], 0, () => H.cage(s, { ...o, wide: 1.5, tall: 1.4 })), leanTo: (s, o) => s.at([0, 2.4, 0], 0, () => H.leanTo(s, { ...o, wide: 2.4 })), washing: (s, o) => s.at([0, 2.2, 0], 0, () => H.washing(s, { ...o, wide: 2.6 })), greens: (s, o) => s.at([0, 1.6, 0], 0, () => H.greens(s, { ...o, wide: 1.6 })), balcony: (s, o) => s.at([0, .6, 0], 0, () => H.homeBalcony(s, { ...o, wide: 2.6 })), airBox: (s, o) => s.at([0, 1.5, 0], 0, () => H.airBox(s, o)), tank: (s, o) => s.at([0, 0, 1.2], 20, () => H.tank(s, o)), aerial: (s, o) => s.at([0, 0, 1], 20, () => H.aerial(s, o)) };

export const PLACES: Record<string, (ask: URLSearchParams) => Shown> = {
  things(ask) {
    const n = Math.min(LOOKS.length - 1, Math.max(0, Number(ask.get('n') ?? 0))), l = LOOKS[n], [w, d, h] = sizeOf(l), seed = Number(ask.get('seed') ?? 1), s = new Shape(), thing = piece(l, seed), far = Math.max(w, h, d) * 1.75 + .5; studio(s, 6, 3); lit(s, 0, h, 0);
    return { title: l.name, words: `${l.kind} in a room sheet, ${w} x ${d} x ${h} m. ${cost(thing)}. Across the street ${piece(l, seed, LEAST.street).triangles}, far ${piece(l, seed, LEAST.far).triangles}. Piece ${n + 1} of ${LOOKS.length}.`, next: { Before: `?show=things&n=${(n + LOOKS.length - 1) % LOOKS.length}`, Next: `?show=things&n=${(n + 1) % LOOKS.length}`, 'Another like it': `?show=things&n=${n}&seed=${seed + 1}` },
      place: { shapes: { studio: s, thing }, solids: [...floor, [[-40, 0, -4], [40, 4, -3]]], spots: { front: { eye: [far * .5, h * .6 + far * .42, far * .85], at: [0, h * .45, 0], fov: 42 } } } };
  },
  sheet(ask) {
    const from = Number(ask.get('from') ?? 0), all = LOOKS.slice(from, from + 24), s = new Shape(), shapes: Record<string, Shape> = { studio: s }, least = Number(ask.get('least') ?? 0); studio(s, 14, 9, 5);
    all.forEach((l, i) => { const x = (i % 6 - 2.5) * 2.5, z = 4.6 - Math.floor(i / 6) * 2.9, t = least ? new Rough(least) : new Shape(); t.at([x, 0, z], 0, () => l.draw(t, dice(from + i + 1), sizeOf(l))); shapes[l.name] = t; if (i % 2 === Math.floor(i / 6) % 2) lit(s, x, 1.6, z, 1); });
    return { title: 'Pieces', words: all.map((l) => l.name).join(', '), next: { Before: `?show=sheet&from=${Math.max(0, from - 24)}`, Next: `?show=sheet&from=${from + 24 < LOOKS.length ? from + 24 : 0}` }, place: { shapes, solids: floor, spots: { all: { eye: [0, 9.6, 13.4], at: [0, .1, .1], fov: 40 } } } };
  },
  // eight doorways side by side in eight walls; `set` says which are open: open, shut or both by turns
  doors(ask) {
    const from = Number(ask.get('from') ?? 1), set = ask.get('set') ?? 'both', wide = Number(ask.get('wide') ?? 1.2), gap = wide + 2.2, n = Number(ask.get('n') ?? 8), least = ask.has('far') ? LEAST.far : 0, s = new Shape(), shapes: Record<string, Shape> = { street: s }, movers: Place['movers'] = [], says: string[] = [], solids: [V3, V3][] = [...floor];
    const walls = ['concrete-cast', 'tile-worn', 'plaster-mossy', 'concrete-stained', 'plaster-teal', 'tile-white', 'concrete-plain', 'paving-blocks'], X = n * gap / 2;
    s.quad([-X - 6, 0, 9], [X + 6, 0, 9], [X + 6, 0, 0], [-X - 6, 0, 0], p('paving-slabs', [.8, .82, .88], { wet: .8, grime: .6 }));
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * gap, open = set === 'open' || set === 'both' && (i * 5 + from) % 3 !== 0, hole: Hole = [-wide / 2, 0, wide / 2, 2.5], t = least ? new Rough(least) : new Shape(), seed = from + i;
      s.at([x, 0, 0], 0, () => wallWith(s, [-gap / 2, 0, gap / 2, 5], [hole], p(walls[(seed * 3) % 8]!, [.8, .82, .84], { wet: .7, grime: .9 }))); let hangs: Swing[] = []; t.at([x, 0, 0], 0, () => { hangs = doorway(t, { seed, open, wide, hall: true }); }); shapes[`door ${i}`] = t;
      solids.push([[x - gap / 2, 0, -.3], [x - wide / 2, 5, 0]], [[x + wide / 2, 0, -.3], [x + gap / 2, 5, 0]], [[x - gap / 2, 2.5, -.3], [x + gap / 2, 5, 0]]);
      const m = new THREE.Matrix4().setPosition(x, 0, 0); for (const g of hangs) { const q = least ? new Rough(least) : new Shape(); g.draw(q); if (q.triangles) movers.push({ shape: q, at: (sec, into) => { sway(g, sec, into, m); } }); }
      const k = doorPlan(seed, open); says.push(`${seed} ${open ? 'open' : 'shut'}: ${k.frame}, ${k.leaf}, ${open ? k.veil : k.bar}, ${cost(t)}`);
    }
    // the signs over the way, so that shut doors are seen too
    for (let i = 0; i < n; i++) s.lamp({ at: [(i - (n - 1) / 2) * gap + .8, 5.2, 5.5], colour: i % 3 === 1 ? [1, .35, .5] : [.55, .75, 1], power: 26, reach: 11, kind: 'sign' });
    const near = Object.fromEntries(Array.from({ length: n }, (_, i) => { const x = (i - (n - 1) / 2) * gap; return [`d${i}`, { eye: [x + (i % 2 ? 1.6 : -1.6), 1.6, 4.3] as V3, at: [x, 1.35, 0] as V3, fov: 48 }]; }));
    return { title: 'Doorways', words: says.join('\n'), next: { Open: '?show=doors&set=open', Shut: '?show=doors&set=shut', 'Next eight': `?show=doors&set=${set}&from=${from + n}` }, place: { shapes, movers, solids, exposure: 1.4, spots: { all: { eye: [0, 1.8, 13.5], at: [0, 2.1, 0], fov: 32 }, left: { eye: [-X * .55 - 1, 1.65, 7], at: [-X * .5, 1.5, 0], fov: 62 }, right: { eye: [X * .55 + 1, 1.65, 7], at: [X * .5, 1.5, 0], fov: 62 }, ...near } } };
  },
  // one dressed room, or with n=all the five as they are lit, side by side
  rooms,
  corner() { const { place, words } = corner(); return { title: 'A street corner', words, next: Object.fromEntries(Object.keys(place.spots).map((k) => [k, `?show=corner&spot=${k}`])), place }; },
  // shop fronts with their boards, lit signs, cloths and lanterns
  fronts(ask) {
    const from = Number(ask.get('from') ?? 1), set = ask.get('set') ?? 'both', n = Number(ask.get('n') ?? 5), least = ask.has('far') ? LEAST.far : 0, s = new Shape(), shapes: Record<string, Shape> = { street: s }, movers: Place['movers'] = [], says: string[] = [], solids: [V3, V3][] = [...floor], gap = 5.2, X = n * gap / 2;
    const walls = ['concrete-stained', 'tile-worn', 'plaster-mossy', 'tile-mosaic', 'plaster-teal', 'concrete-cast']; s.quad([-X - 6, 0, 10], [X + 6, 0, 10], [X + 6, 0, 0], [-X - 6, 0, 0], p('paving-slabs', [.8, .82, .88], { wet: .8, grime: .6 }));
    for (let i = 0; i < n; i++) {
      const seed = from + i, x = (i - (n - 1) / 2) * gap, open = set === 'open' || set === 'both' && i % 3 !== 1, trade = (ask.get('trade') ?? TRADES[(seed * 3) % TRADES.length]!) as Trade, k = SELLS[trade], wide = 3 + (seed * 7 % 4) * .35, t = least ? new Rough(least) : new Shape(), hangs: Swing[] = [];
      s.at([x, 0, 0], 0, () => wallWith(s, [-gap / 2, 0, gap / 2, 7.5], [[-wide / 2, 0, wide / 2, 2.6]], p(walls[(seed * 5) % 6]!, [.8, .82, .84], { wet: .7, grime: .9 })));
      t.at([x, 0, 0], 0, () => { hangs.push(...front(t, { seed, open, wide, trade })); t.at([0, 3.1, 0], 0, () => shopBoard(t, k.word, { wide: wide + .2, seed, lit: open })); });
      if (k.neon && open) t.at([x + (seed % 2 ? .6 : -.6), 4.3, 0], 0, () => bigNeon(t, k.neon, { size: 1.15, colour: k.colour, seed })); if (seed % 2) t.at([x + gap / 2 - .3, 3.2, 0], 0, () => signStack(t, [{ id: k.upright, tall: 1.7, wide: 1.7 * signShape(k.upright), glow: open ? .5 : 0 }, { id: k.word, tall: .5, wide: .5 * signShape(k.word), glow: open ? .4 : 0 }], { seed })); else t.at([x - gap / 2 + .4, 5, 0], 0, () => { const b = banner(t, k.word, { long: 1.9, seed }); hangs.push({ ...b, at: [b.at[0] - gap / 2 + .4, b.at[1] + 5, b.at[2]] }); });
      if (open && i % 2 === 0) lanterns(t, [x - 2, 3.05, 1.5], [x + 2.2, 3.15, 1.4], { seed }); shapes[`front ${i}`] = t; solids.push([[x - gap / 2, 0, -.3], [x - wide / 2, 7, 0]], [[x + wide / 2, 0, -.3], [x + gap / 2, 7, 0]], [[x - gap / 2, 2.6, -.3], [x + gap / 2, 7, 0]]);
      const m = new THREE.Matrix4().setPosition(x, 0, 0); for (const g of hangs) { const q = least ? new Rough(least) : new Shape(); g.draw(q); if (q.triangles) movers.push({ shape: q, at: (sec, into) => { sway(g, sec, into, m); } }); } says.push(`${seed} ${trade}, ${open ? 'open' : 'shut'}: ${cost(t)}`);
    }
    for (let i = 0; i < n; i++) s.lamp({ at: [(i - (n - 1) / 2) * gap + 1, 6, 6.5], colour: i % 3 === 1 ? [1, .35, .5] : [.55, .75, 1], power: 34, reach: 13, kind: 'sign' });
    const near = Object.fromEntries(Array.from({ length: n }, (_, i) => { const x = (i - (n - 1) / 2) * gap; return [`f${i}`, { eye: [x + (i % 2 ? 2 : -2), 1.65, 5] as V3, at: [x, 1.9, 0] as V3, fov: 62 }]; }));
    return { title: 'Shop fronts and signs', words: says.join('\n'), next: { Open: '?show=fronts&set=open', Shut: '?show=fronts&set=shut', 'Next five': `?show=fronts&set=${set}&from=${from + n}` }, place: { shapes, movers, solids, exposure: 1.4, spots: { all: { eye: [0, 2, 15.5], at: [0, 2.9, 0], fov: 36 }, along: { eye: [-X, 1.65, 4.2], at: [X * .3, 2, 0], fov: 62 }, ...near } } };
  },
  // the market set at noon: part=awning, stall, rail, stack, cart, cage, leaves, pink, vines; four seeds side by side
  market(ask) {
    const part = ask.get('part') ?? 'stall', from = Number(ask.get('seed') ?? 1), far = ask.has('far'), s = new Shape(), shapes: Record<string, Shape> = { ground: s }, n = part === 'rail' ? 1 : 4, says: string[] = []; s.quad([-20, 0, 12], [20, 0, 12], [20, 0, -3], [-20, 0, -3], p('paving-slabs', [1.5, 1.45, 1.35], { grime: .4 })); s.quad([-20, 0, -1.2], [20, 0, -1.2], [20, 5, -1.2], [-20, 5, -1.2], p('plaster-pink', [1.3, 1.25, 1.1], { grime: .8 }));
    const gap = { awning: 4, stall: 2.9, stack: 2, cart: 2.6, cage: .7, leaves: .8, pink: .8, vines: 2.2, bottle: .5 }[part] ?? 2, zoom = { cage: 1.7, leaves: 1.7, pink: 1.7, vines: 4.2, stack: 4.4, cart: 5, awning: 8.6, stall: 6 }[part] ?? 7;
    const draw: Record<string, (t: Shape, seed: number) => void> = { awning: (t, seed) => t.at([0, seed === 81 ? 3.45 : 2.8, -1.2], 0, () => { const o = seed === 81 ? { seed, far, wide: 4, out: 2.4, high: 3.45 } : { seed, far, wide: 2.2 + (seed % 3) * .7, out: 1.6 + (seed % 4) * .28, high: 2.8 }; K.awningCloth(t, o); K.awningPoles(t, o); }), stall: (t, seed) => K.stall(t, { seed, far, wide: 2.3, bar: seed % 2 ? 2.1 : undefined }), rail: (t, seed) => K.cliffRail(t, { seed, far, long: 7.6 }), stack: (t, seed) => K.stack(t, (['crates', 'baskets', 'cartons', 'mixed', 'bottles'] as const)[seed % 5]!, { seed, far, count: 6 }), cart: (t, seed) => K.handcart(t, { seed, far, load: (['baskets', 'cartons', 'crates', 'sacks'] as const)[seed % 4]! }),
      cage: (t, seed) => t.at([0, 1.6, 0], 0, () => K.birdCage(t, { seed, far })), leaves: (t, seed) => t.at([0, 1, 0], 0, () => K.leafPot(t, { seed, far, close: !far })), pink: (t, seed) => t.at([0, 1, 0], 0, () => K.bougainvillea(t, { seed, far, close: !far })), vines: (t, seed) => t.at([0, 3, -1.1], 0, () => K.vines(t, { seed, far, wide: 1.9, drop: 1.5, flowers: seed % 2 ? .35 : 0 })) };
    for (let i = 0; i < n; i++) { const t = new Shape(); t.at([(i - (n - 1) / 2) * gap, 0, 0], 0, () => draw[part]!(t, from + i)); shapes[`${part} ${i}`] = t; says.push(cost(t)); }
    const y = { cage: 1.35, leaves: 1.35, pink: 1.35, vines: 2.4, awning: 1.9 }[part] ?? .7; return { title: `Market: ${part}`, words: says.join('\n'), next: Object.fromEntries(Object.keys(draw).map((k) => [k, `?show=market&part=${k}`])), place: { shapes, solids: [...floor, [[-20, 0, -1.6], [20, 5, -1.25]]], hour: 13, exposure: .8, spots: { all: { eye: [zoom * .25, y + zoom * .36, zoom], at: [0, y, 0], fov: 55 }, near: { eye: [-gap / 2 + gap * .1, y + zoom * .16, zoom * .42], at: [-gap / 2, y, 0], fov: 55 }, corner: { eye: [-6.2, 4.6, 5.6], at: [-3.2, 2.6, .6], fov: 42 } } } };
  },
  // leaves (row L12): the sunny street's distances, new or as they were (?side=today), on the same walls in the same sun
  green,
  // washing (row L12) on poles and lines, as leaves above
  washing,
  // a flight past near and far cells (row L10)
  flight,
  // mission 1: the night market's things whole and broken, and what belongs to the cable car (row L23)
  night, car,
  // mission 2: the house front they climb
  climb,
  // the gorge's rock (row L12), close by and across the gorge
  rock,
  // market awnings (row L12)
  awnings,
  // what the stalls sell (row L12)
  goods,
  // one bridge, pier, arch, rail or gallery, with what it does for a player in words
  ways(ask) {
    const n = Math.max(0, Math.min(WAYS.length - 1, Number(ask.get('n') ?? 0))), k = WAYS[n]!, s = ask.has('far') ? new Rough(LEAST.far) : new Shape(), ground = new Shape(), high = k.sort === 'bridge' || k.sort === 'ring', up = high ? 4.2 : 0; studio(ground, 24, 5, 12); let h = { stand: [] as unknown[], hang: [] as unknown[], hide: [] as unknown[] };
    s.at([0, up, 0], 0, () => { h = k.draw(s, dice(Number(ask.get('seed') ?? 1)), k.size); }); const L = k.size.long, H = up + k.size.high, far = Math.max(L * .62, H * 1.05, 2.4); for (const x of L > 6 ? [-L * .3, L * .3] : [0]) ground.lamp({ at: [x - 1, H * .7 + 1, 4], colour: [.62, .8, 1], power: 60 + L * 4, reach: 14, kind: 'sign' }); ground.lamp({ at: [L * .4 + 1, 1.2, 3], colour: [1, .4, .45], power: 40, reach: 9, kind: 'sign' });
    return { title: k.name, words: `${k.sort}: ${h.stand.length} places to stand, ${h.hang.length} bars to hang from, ${h.hide.length} bodies to hide behind\n${cost(s)}`, next: Object.fromEntries(WAYS.map((w, i) => [w.name, `?show=ways&n=${i}`])), place: { shapes: { ground, part: s }, solids: floor, exposure: 1.7, spots: { all: { eye: [-far * .45, Math.max(1.7, H * .45), far + 1.2], at: [0, H * .48, 0], fov: 55 }, below: { eye: [-L * .3 - 1, 1.6, 4.4], at: [L * .1, Math.max(1, up + .3), 0], fov: 62 } } } };
  },
  walls(ask) {
    const s = new Shape(), shapes: Record<string, Shape> = { studio: s }, far = ask.has('far'), names = Object.keys(HANG), pick = ask.get('part'), rows = pick ? [pick] : names; studio(s, 20, 1.5, 12);
    rows.forEach((name, j) => { for (let i = 0; i < 6; i++) { const t = new Shape(), x = (i - 2.5) * 3.6, y = pick ? 0 : 0; t.at([x + (pick ? 0 : (j % 4 - 1.5) * .0), y + Math.floor(j / 1) * 3.6 * (pick ? 0 : 1), -1.5], 0, () => HANG[name](t, { seed: i + 1 + j * 10 + Number(ask.get('seed') ?? 0), far })); shapes[`${name} ${i}`] = t; if (i % 2 === 0) lit(s, x + 1.8, 2.4 + j * 3.6 * (pick ? 0 : 1), .6, 1.2); } });
    return { title: pick ?? 'What hangs on the walls', words: rows.join(', '), next: Object.fromEntries(names.map((n) => [n, `?show=walls&part=${n}`])), place: { shapes, exposure: 2.6, solids: [...floor, [[-40, 0, -3], [40, 12, -1.6]]], spots: { all: { eye: [-3, 2.6, 13], at: [0, 1.7, -1.5], fov: 45 }, near: { eye: [-3.4, 2.2, 5], at: [-1.8, 1.7, -1.5], fov: 55 } } } };
  },
};
