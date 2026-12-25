// The light of the first mission's two places (rows L6 to L9, L16), in one object for pages/one: the roof of the cable car from the
// last sun to night, and the night market, whose lights all go out for two seconds before one bulb comes on.
//
//   const light = await oneLight(renderer, scene, camera, { place: 'car', solids, lamps, wet: 2.9, gorge, roof });
//   materials of light.now, and of light.mirror for the wet floor;  once a frame light.frame(dt), then light.render()
import * as THREE from 'three/webgpu';
import { EdgeLight } from '../../rides/edge-light';
import { darkPicture, type Dark } from '../dark';
import type { Lamp } from '../parts/shape';
import { weather, type Extra, type Weather } from '../scans/material';
import { CityAir, type AirPart } from './air';
import { Boxes, upright, type Turned } from './boxes';
import type { Source } from './light';
import { floorsOf, Soles } from './soles';
import { WEATHER } from './storm';

type P3 = readonly [number, number, number];
type Value = { value: unknown };
/** The gorge that goes by (src/rides/cable-gorge.ts CableGorge): what the light sets in it, and the big signs nearest to the car just now */
export interface GorgeLight { air: { lit: Value; power: Value; sky: Value; ground: Value; haze: Value; thick: Value; /** the last sun: on what stands higher than this, its colour, and the way to it */ rim?: Value; sun?: Value; way?: Value; /** the sky behind it, for its far end to fade into */ high?: Value; low?: Value; strip?: Value; under?: Value }; neon(n: number): { at: THREE.Vector3; colour: THREE.Color }[] }
/** The car's wet steel (src/rides/cable-look.ts CableAir): the sky and the signs that lie in it */
export interface RoofLight { wet: Value; power: Value; cabin: Value; high: Value; low: Value; glow: Value; way: Value; bright: Value }
export interface OneOpts {
  place: 'car' | 'market'; solids: readonly (Omit<Turned, 'yaw'> & { yaw?: number })[]; lamps: readonly Lamp[];
  /** how high the wet floor lies that mirrors, m. It is drawn only for an eye above it */ wet?: number;
  /** the gorge that goes by, and the car's wet steel: both are lit from here */ gorge?: GorgeLight; roof?: RoofLight;
  /** where Mrs Fong's bulb hangs */ bulb?: P3; /** and a point before her face: what the wet floor and the counter throw back of the bulb. It goes with the bulb */ face?: P3;
  /** the hour of a place that isn't the car, 0 to 24; left out, it is the night market's */ clock?: number; /** how hard it rains: 0 or left out none, 1 a wet evening, 2 a storm. The hour must be said with it */ rain?: number;
  /** a place high up with a far view: hills, a river and the lamps of a low city behind it all, under a grey dawn. The hour goes with it, 5.7 say */ view?: 'dawn';
  /** where the sun stands, in degrees of the compass (0 north, which is -z; 90 east, which is +x), if not where the hour has it */ bearing?: number;
  /** a street or a roof under the open sky by day: its air is the hour's own, so many times as thick, and not the smoke under the market's roofs */ open?: number;
  /** how strong the light on the faces is while a film or a talk is filmed, if not the market's .35: a dark street needs more, or the wall behind somebody is lighter than he is */ faces?: number;
  phone?: boolean; without?: ReadonlySet<string>;
}
/** the clock from the last sun on the rim to night */
export const DUSK = [18.4, 19.62] as const;
/** seconds without any light before the bulb */
export const NOTHING = 2;
/** the sunset's light on somebody's shoulder */
const DUSKY = new THREE.Vector3(1, .42, .17);
const ALL = 1, BULB = 255, NIGHT = 20.4;
const ease = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** What the dusk does at `k`, 0 to 1. Homes first, one after another; signs from a third on, all by the time the ten come. */
export const duskAt = (k: number): { clock: number; homes: number; signs: number; rim: number } => ({ clock: DUSK[0] + (DUSK[1] - DUSK[0]) * Math.min(1, Math.max(0, k)), homes: .3 + .7 * ease(0, .6, k), signs: .06 + .94 * ease(.25, .7, k), rim: 12 + 160 * ease(0, .3, k) });

export class OneLight {
  readonly now: Weather; readonly mirror: Extra['mirror']; readonly dark: Dark;
  private readonly sweep: THREE.PointLight[] = []; private readonly globe: THREE.Mesh | null = null;
  /** The lens stands in a dark room that looks out on a bright street, 0 to 1: its meter goes off, and it stays half as far open. Change it over a third of a second or so, as he steps in or out. */
  indoors = 0; private room = 0; private meter = -1;
  private k = 0; private set = -1; private out = -1; 
  constructor(renderer: THREE.WebGPURenderer, readonly scene: THREE.Scene, private readonly camera: THREE.PerspectiveCamera, private readonly o: OneOpts, readonly air: CityAir) {
    this.now = Object.assign(weather(), air.weather()); const read = air.mirror?.read, steel = o.place === 'car' ? .22 : .03; this.mirror = read ? (rough, slope) => read(rough, slope, .07, steel) : undefined; const { haze } = air;
    if (o.gorge) for (let i = 0; i < 2; i++) { const l = new THREE.PointLight(0xffffff, 0, 34, 1.6); l.castShadow = false; scene.add(l); this.sweep.push(l); }
    if (o.bulb) { const m = new THREE.MeshBasicNodeMaterial(); m.color.setRGB(9, 6, 3); this.globe = new THREE.Mesh(new THREE.SphereGeometry(.055, 12, 8), m); this.globe.position.set(...o.bulb); this.globe.visible = false; scene.add(this.globe); }
    this.dark = darkPicture(renderer, scene, camera, { phone: o.phone, haze: haze?.apply }); air.dress(this.dark, true); air.adapts = false; /* (close by, the thin line became a drawn outline) */ this.edge.close.value = .15; if (o.faces !== undefined) this.edge.softHue.value.set(1, .74, .5); this.reset();
    this.soles = new Soles(floorsOf(new Boxes(upright(o.solids)))); const lit = this.edge.on.bind(this.edge); this.edge.on = (body, more) => { lit(body, more); this.soles.on(body); }; this.dark.clear(this.soles.shade.material); scene.add(this.soles.mesh);
  }
  /** The thin cold edge of a body against the dark: `light.edge.on(group)` for everybody who stands in the place, him too. How bright it is follows the evening, and the market's lamps. */
  readonly edge = new EdgeLight();
  /** the dark under their feet, for the same ones: comes with `edge.on` */
  private readonly soles: Soles;
  /** Is a film shot on? Then those before the lens get a weak warm light from its side, as on a film set: against the last sun a face is black without it. On bodies that have `edge` only; the place stays as it is. */
  film = false;
  private readonly ahead = new THREE.Vector3();
  private faces(): void { const { edge, camera, ahead, o } = this, to = edge.to.value; camera.getWorldDirection(ahead); to.set(-ahead.x, -ahead.y + .45, -ahead.z).normalize(); this.behind(); edge.lowWay.value.set(-ahead.x, -ahead.y - .4, -ahead.z).normalize(); edge.low.value = this.film ? 0 : 1; edge.soft.value = this.film ? (o.place === 'car' ? 1.1 : (o.faces ?? .35) * this.lit) : (o.place === 'car' ? .22 : .1 * this.lit); }
  /** On the car: the light from behind whoever stands before the lens. It comes from what is really there: the last sun when one looks its way, a sign's neon before the city, and the later the more of that. */
  private readonly from = new THREE.Vector3(); private readonly side = new THREE.Vector3(); /** from which side it comes, -1 left to 1 right */ private lean = 1;
  private readonly hot = new THREE.Vector3(); private behind(): void {
    const { edge, ahead, o } = this; if (o.place !== 'car') { edge.rim.value = 0; return; } if (!Number.isFinite(ahead.x + ahead.y + ahead.z)) return; /* (a lens with no direction for one picture: kept, it would leave everybody black for good) */ const sun = this.air.haze?.sunWay.value as THREE.Vector3 | undefined, flat = Math.hypot(ahead.x, ahead.z) || 1, to = sun ? Math.max(0, (ahead.x * sun.x + ahead.z * sun.z) / flat / (Math.hypot(sun.x, sun.z) || 1)) : 0;
    const west = Math.min(1, ease(-.1, .8, to) * (1.25 - .5 * this.k)), sign = this.sweep.reduce<THREE.PointLight | null>((a, l) => (l.intensity > (a?.intensity ?? 20) ? l : a), null), hue = edge.rimHue.value; if (sign) this.hot.set(sign.color.r, sign.color.g, sign.color.b); else this.hot.set(1, .22, .42);
    hue.lerp(this.hot.lerp(DUSKY, west), .06);
    // (half from behind and half from the side where it stands: straight from behind, an arm's outline would get none)
    const { from } = this, p = this.camera.position; if (sign) from.set(sign.position.x - p.x, 0, sign.position.z - p.z).normalize(); else from.set(1, 0, 0); if (sun) from.lerp(this.side.set(sun.x, 0, sun.z).normalize(), west); const right = (from.x * -ahead.z + from.z * ahead.x) / flat;
    this.lean += ((right < 0 ? -1 : 1) * Math.min(1, Math.abs(right) * 1.5 + .45) - this.lean) * .06; const x = ahead.x / flat, z = ahead.z / flat; edge.rimWay.value.set(x * .55 - z * this.lean * .8, .5, z * .55 + x * this.lean * .8).normalize(); edge.rim.value = (1.8 + 1.7 * this.k) * (this.film ? .6 : 1);
  }
  /** is the light in? The first picture should wait for it, two or three seconds */
  get ready(): boolean { return this.air.ready; }
  /** how much of the place's light is on just now, 0 to 1, with the flutter of a blackout: for signs and panes that have a material of their own. The bulb isn't in it */
  get lit(): number { return this.air.power.now[ALL]!; }
  /** 0: the last sun on the rim. 1: night */
  dusk(k: number): void { this.k = Math.min(1, Math.max(0, k)); }
  /** every light of the place goes out; NOTHING seconds later the bulb comes on by itself */
  blackout(): void { this.out = 0; this.air.power.turn('all', false, .5); }
  /** and all are back. The bulb stays, but among the others it is one lamp of many */
  back(): void { this.out = -1; this.bulb(.3); this.air.power.turn('all', true, .5); }
  /** as it was at the start of the place */
  reset(): void { this.out = -1; this.bulb(0); this.set = -1; this.air.power.turn('all', true, 0); }
  private full = 0; /** the baked light's strength: held at nothing from the switch until it has been baked anew */ private baked(dt: number): void { const { gain, grids } = this.air.light; this.full ||= gain.value as number; const dark = this.out >= 0 && (this.out < NOTHING + .9 || grids.fine.busy || grids.coarse.busy); gain.value = Math.min(this.full, Math.max(0, (gain.value as number) + (dark ? -1 : 1) * this.full * dt / .45)); }
  private bulb(v: number): void { if (this.globe) { this.globe.visible = v > 0; this.globe.scale.setScalar(1); } if (this.air.power.now[BULB] !== v) { this.air.power.now[BULB] = v; this.air.light.again(); } }

  /** Once a frame, before `render`. `gone`: metres the city has gone by */
  frame(dt: number, gone = 0): void {
    const { air, o } = this; air.hours.past.value = gone;
    if (this.out >= 0) { const was = this.out; this.out += dt; if (was < NOTHING + .5 && this.out >= NOTHING + .5) this.bulb(1); }
    if (o.place === 'car') { const d = duskAt(this.k); if (Math.abs(d.clock - this.set) > .008) { this.set = d.clock; air.hours.set(d.clock, air.storm.now); this.mood(); this.sky(this.k); }
      if (o.gorge) { const g = o.gorge.air; g.lit.value = d.homes; g.power.value = .3 + .7 * d.signs; if (g.rim) g.rim.value = d.rim; this.lamps(d.signs, dt); } air.hours.lamps.value = d.homes; if (o.roof) { o.roof.power.value = d.signs; o.roof.cabin.value = 1; o.roof.wet.value = 1; } air.hours.home.value = d.homes; }
    else if (this.set < 0) { this.set = o.clock ?? NIGHT; air.hours.set(this.set, air.storm.now); this.mood(); if (o.clock === undefined) { this.night(); air.hours.lamps.value = 1; } else if (o.view === 'dawn') this.dawn(); }
    if (this.indoors !== this.room) { const { eye } = this.dark.tone; if (this.room === 0) this.meter = eye!.value as number; this.room = this.indoors; eye!.value = this.meter * (1 - this.room); air.hours.room(this.room); }
    this.dark.tick(dt); this.soles.frame(this.scene, this.camera.position); this.faces(); this.edge.level.value = o.place === 'car' ? .22 + .5 * this.k : .14 + .2 * this.lit; this.baked(dt);
    // it has rained, and it stays wet
    air.storm.wet = o.place === 'car' ? .92 : o.clock === undefined || o.rain ? 1 : .7; air.follow(this.camera, dt);
  }
  /** for the material of the wet floor, and the materials that hang on it: it is left out of its own mirror */
  wet(floor: THREE.Material): void { this.air.mirror?.wears(floor); }
  render(): void { this.dark.render(); }
  /** The sky beside the night market: the evening after the car's, almost gone, with the city's glow in the air. */
  private night(): void { const { hours, haze } = this.air; hours.paint({ zenith: [.014, .022, .055], skyline: [.06, .072, .14], glow: [.03, .012, .01], strip: [.12, .045, .04], under: [.045, .055, .1], sun: [0, 0, 0], cloud: .8 }); if (haze) (haze.sky.value as THREE.Color).setRGB(.085, .1, .16); }
  /** Before sunrise: grey and dark, a pale strip over the hills, most lamps still on; and one sees far. */
  private dawn(): void {
    const { hours, haze, light } = this.air; hours.paint({ zenith: [.05, .065, .12], skyline: [.2, .215, .28], glow: [.1, .07, .05], strip: [.3, .2, .16], under: [.085, .098, .14], sun: [0, 0, 0], cloud: .8 }); hours.lamps.value = .75; /* (too dark to put a lamp out: under .5 in hours.ts DAYLIGHT) */ light.daylight(.3);
    (light.sky.value as THREE.Color).setRGB(.5, .56, .78); (light.ground.value as THREE.Color).setRGB(.16, .16, .2);
    if (haze) { (haze.sky.value as THREE.Color).setRGB(.12, .14, .2); (haze.sunLight.value as THREE.Color).setRGB(0, 0, 0); (haze.deep.value as THREE.Vector3).set(-10, 4, 130); (haze.clear.value as THREE.Vector2).set(24, 170); haze.thick.value = .0034; haze.over.value = .35; }
  }
  /** The dusk as picture 07 has it: violet and blue under cloud, one strip of orange along the skyline, blue haze between the houses. */
  private sky(k: number): void {
    const { hours, light, haze } = this.air, to = (a: P3, b: P3, t = k): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], last = 1 - ease(0, .4, k), put = (u: { value: unknown }, c: P3): void => { (u.value as THREE.Color).setRGB(...c as [number, number, number]); }, slow = Math.pow(k, .7);
    const strip = to([2.6, 1, .3], [.34, .1, .05], slow), under = to([.3, .27, .39], [.05, .066, .13], slow);
    hours.paint({ zenith: to([.2, .27, .52], [.02, .032, .08], slow), skyline: to([.72, .5, .56], [.05, .06, .125], slow), glow: to([1.5, .55, .16], [.05, .015, .01], slow), strip, under, sun: [13 * last, 5.6 * last, 1.9 * last], cloud: .8 });
    put(light.sky, to([1.7, 1.72, 2.2], [.95, 1.12, 1.75], slow)); put(light.ground, to([.7, .56, .6], [.42, .34, .42], slow));
    if (haze) { put(haze.sky, to([.62, .56, .8], [.1, .135, .27], slow)); put(haze.sunLight, [2.6 * last, 1.1 * last, .4 * last]); haze.over.value = .35; }
    const sun: P3 = [13 * last, 5.6 * last, 1.9 * last], way = haze ? haze.sunWay.value as THREE.Vector3 : new THREE.Vector3(1, .1, 0), g = this.o.gorge?.air, roof = this.o.roof, zenith = to([.2, .27, .52], [.02, .032, .08], slow), low = to([.72, .5, .56], [.05, .06, .125], slow);
    // (his gorge has a haze of its own that hides where it repeats: the same colour, and thin, for the picture's haze lies over it all)
    if (g) { put(g.sky, to([1.15, 1.18, 1.6], [.5, .62, 1.05], slow)); put(g.ground, to([.6, .46, .5], [.46, .33, .34], slow)); put(g.haze, under); if (g.high) put(g.high, zenith); if (g.low) put(g.low, low); if (g.strip) put(g.strip, strip); if (g.under) put(g.under, under); g.thick.value = 0; if (g.sun) put(g.sun, [sun[0] * .4, sun[1] * .4, sun[2] * .4]); if (g.way) (g.way.value as THREE.Vector3).copy(way); }
    if (roof) { put(roof.high, zenith); put(roof.low, low); put(roof.glow, to([1.5, .55, .16], [.12, .04, .02], slow)); (roof.way.value as THREE.Vector3).copy(way); roof.bright.value = 1; }
  }
  /** the air of each place: mist far down in the gorge, and grey smoke under the market's roofs */
  private mood(): void { const { haze } = this.air; if (!haze) return; if (this.o.open) { haze.thick.value *= this.o.open; return; } const d = haze.deep.value as THREE.Vector3, c = haze.clear.value as THREE.Vector2; if (this.o.place === 'car') { d.set(-10, 3, 130); (haze.sunk.value as THREE.Color).setRGB(.06, .11, .17); /* (as dark down there as the land behind it, or the lowest houses stand before it like pale steps) */ c.set(24, 170); haze.thick.value = .0034; (haze.high.value as THREE.Vector3).z = 0; } else { d.set(-20, 0, 45); c.set(9, 50); haze.thick.value *= 2.2; } }
  /** The two signs nearest to the car throw their colour over it as they go by. A lamp keeps its sign until that is no longer near, and changes to the next one in the dark. */
  private readonly held = [{ sign: '', k: 0 }, { sign: '', k: 0 }];
  private lamps(on: number, dt: number): void {
    const name = (q: { at: THREE.Vector3 }): string => `${q.at.x.toFixed(1)} ${q.at.y.toFixed(1)}`, near = this.o.gorge!.neon(6), two = near.slice(0, 2).map(name);
    this.sweep.forEach((l, i) => { const h = this.held[i]!, other = this.held[1 - i]!; let q = near.find((n) => name(n) === h.sign); const stays = q !== undefined && two.includes(h.sign);
      h.k = Math.min(1, Math.max(0, h.k + (stays ? 1 : -1) * dt / .5)); if (h.k === 0) { h.sign = two.find((n) => n !== other.sign) ?? ''; q = near.find((n) => name(n) === h.sign); }
      if (!q) { l.intensity = 0; return; } const d = Math.hypot(q.at.x, q.at.y - 3, q.at.z), far = Math.min(1, 22 / Math.max(d, 1)); l.position.set(q.at.x * far, 3 + Math.max(2.5, (q.at.y - 3) * far), q.at.z * far); l.color.copy(q.colour); l.intensity = 300 * on * h.k * ease(110, 25, d); });
  }
  dispose(): void { const { scene } = this; this.air.dispose(); this.dark.dispose(); for (const l of this.sweep) scene.remove(l); if (this.globe) scene.remove(this.globe); scene.remove(this.air.light, this.soles.mesh); this.soles.dispose(); }
}

export async function oneLight(renderer: THREE.WebGPURenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, o: OneOpts): Promise<OneLight> {
  // (lamps and windows all on one switch; the bulb has its own)
  const lamps: Source[] = o.lamps.map((l) => ({ at: l.at, colour: l.colour, power: l.power, reach: l.reach, circuit: ALL })); if (o.bulb) lamps.push({ at: o.bulb, colour: [1, .66, .34], power: 9, reach: 12, circuit: BULB }); if (o.face) lamps.push({ at: o.face, colour: [1, .7, .44], power: 1, reach: 2.8, circuit: BULB });
  const far = 1e4, air = new CityAir(renderer, scene, { solids: o.solids.map((s) => ({ ...s })) as Turned[], lamps, districts: [{ id: 'all', streets: [{ circuit: ALL, lo: [-far, -far, -far], hi: [far, far, far] }] }], clock: o.place === 'car' ? DUSK[0] : o.clock ?? NIGHT, weather: 'dry', phone: o.phone, without: new Set([...(o.without ?? []), ...(o.rain ? [] : ['rain'])]) as ReadonlySet<AirPart>, floor: (eye) => (o.wet !== undefined && eye > o.wet + .1 ? o.wet : null) });
  if (o.rain) air.storm.turn({ rain: o.rain, wind: WEATHER.rain.wind + (WEATHER.storm.wind - WEATHER.rain.wind) * Math.max(0, o.rain - 1), from: WEATHER.rain.from }, true);
  if (o.bearing !== undefined) air.hours.bearing = o.bearing;
  return new OneLight(renderer, scene, camera, o, air);
}
