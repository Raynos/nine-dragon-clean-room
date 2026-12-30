// The market's hall for the city (src/zone/city/district.ts): the same as the free place's (src/night), moved to where it lies under the square. What is
// drawn is in shapes.ts, for a worker; here is what needs pictures, and what moves.
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf, type Drawn } from '../../zone/city/shapes';
import { HALL, LIES } from '../../kit/wreck-hall';
import { streaks } from '../../look/light/lines';
import type { Print, PrintName } from '../../look/market/prints';
import { laid } from '../../night/dress';
import { stands, standsAs } from '../../night/hall';
import { people } from '../../night/people';
import { Band } from '../../night/band';
import { MIDDLE, ROUND } from '../../night/life';
import { Sounds } from '../../kit/sounds';
import * as THREE from 'three/webgpu';
import { along } from '../../look/market/strips';
import type { Extra, Game } from '../../../pages/one/types';
import { awningMaterial, awningSheets } from '../../look/green/leaf-material';
import { goodsMaterial, goodsSheets } from '../../look/green/goods';
import { falls, gate } from '../../look/market/moves';
import { Kept, States } from '../../look/market/states';
import type { Shape } from '../../look/parts/shape';
import { foughtIn } from '../../zone/city/district';
import { withCamps } from './camps-look';
import { card } from './card';
import { damp, lying } from './colours';
import { Steam } from './steam';

/** as the hall hangs them; the one half of the great sign that still burns is lit again here, for the worker sends names and places only */
const painted = (all: readonly { name: string; at: Print['at'] }[]): Print[] => all.map(({ name, at }) => ({ name: name as PrintName, at, ...(name === 'market' ? { burns: 1 } : {}) }));

/** the three on the round stage, heard */
const band = (game: Game): Band => new Band(game, { x: MIDDLE.x, y: LIES.y + ROUND.high + 1, z: MIDDLE.z }, () => Sounds.now?.audio.into('music'));
/** the lists a stall that breaks writes into (src/look/market/states.ts, Kept). The others lie still, and a phone gives them up once they are sent (src/zone/city/dress.ts) */ const WRITES = ['index', 'position'];
/** A mission is fought in it that he has before him (`fought` on the card): the stalls can break, the roofs come down and the grille shuts. The worker sends what moves on its own, and which of the goods and cloth belong to it */
async function breaks(drawn: Promise<Drawn>, phone: boolean): Promise<Looks> {
  const [d, { things, feet, shade, kept }, cloth, fruit] = await Promise.all([drawn, laid(drawn.then((q) => painted(q.prints))), awningSheets(), goodsSheets()]), all = d.loose!, bars = gate(all.at(-1)!.shape as Shape), goods = Kept.of(d.kept!.goods!), awnings = Kept.of(d.kept!.awnings!), states = new States([goods, awnings]);
  for (const q of all.slice(0, -1)) { const [name, look] = q.name.split(': ') as [string, string]; states.takesIn(name, look, q.shape as Shape); } falls(states); for (const [name, look] of d.standing!) states.show(name, look, true);
  const { lamps = [] } = d, steam = new Steam(lamps, LIES), blown = awningMaterial(cloth, { plain: false }); states.takes(kept); /* (a stall that breaks writes into them again: their arrays stay here) */ for (const t of things) { const { userData } = (t as THREE.Mesh).geometry; userData.changes = true; userData.writes = WRITES; t.userData.still = true; }
  const mesh = (g: THREE.BufferGeometry, by: THREE.Material, throws: boolean): THREE.Mesh => { const x = new THREE.Mesh(g, by); x.castShadow = throws; x.receiveShadow = true; x.userData.still = true; g.userData.writes = WRITES; return x; };
  const fruitPaint = goodsMaterial(fruit, { plain: false });
  const roofs = along(awnings.build(), d.kept!.awnings!.rows).map(g => mesh(g, blown.material, true));
  const stock = along(goods.build(), d.kept!.goods!.rows).map(g => mesh(g, fruitPaint, false));
  let fight = false, folk: (Extra & { sleeps?(yes: boolean): void }) | null = null, asleep = false, solid: { body: ReturnType<Game['fight']['phys']['platform']>; of: Game } | null = null;
  const peace = (): void => { for (const i of HALL.stalls.keys()) states.show(`stall ${i + 1}`, standsAs(i + 1)); for (const r of HALL.roofs) states.show(`roof ${r.id}`, 'up', true); states.show('peace', 'there'); bars.grille(false, true); };
  const lies = (): void => { if (solid) solid.of.fight.phys.movePlatform(solid.body, LIES.x, fight ? -900 : LIES.y, LIES.z); };
  return {
    look: { ...d.look, movers: [...states.movers.filter((q) => q.shape.triangles), bars.mover], damp: streaks(lying(LIES, phone), damp(phone)) }, things: [...things, steam.mesh, ...roofs, ...stock], solids: [...d.solids!, ...shade], at: LIES, ground: { solids: [...d.ground.solids, ...feet] },
    lamps,
    draw: (dt) => { steam.draw(dt); states.tick(dt); bars.tick(dt); }, end: () => { steam.dispose(); },
    shows(name, how) {
      if (name === 'market') { fight = how === 'fight'; peace(); if (fight) states.show('peace', 'gone'); lies(); folk?.sleeps?.(asleep); return true; }
      if (name === 'grille') { bars.grille(how === 'down'); return true; } if (!states.names.includes(name)) return false; states.show(name, how); return true;
    },
    async begin(game) {
      const all = await people(game, LIES), plays = band(game), { phys } = game.fight, body = phys.platform(stands().map(({ x, y, z, hx, hy, hz }) => ({ x, y, z, hx, hy, hz }))); solid = { body, of: game }; lies();
      // (while it is fought here the mission has its own people)
      const own: Extra & { sleeps(yes: boolean): void; readonly round: typeof all.round; readonly crowd: typeof all.crowd } = { /** (the ice man's: walks and pictures ask for it) */ round: all.round, crowd: all.crowd, tick: (dt) => { if (!fight) all.tick?.(dt); }, draw: (dt) => { if (!fight) all.draw?.(dt); plays.draw(dt, fight); }, nearest: () => (fight ? Infinity : all.nearest?.() ?? Infinity), sleeps(yes) { asleep = yes; all.sleeps?.(yes || fight); if (yes) plays.hush(); }, stop() { plays.end(); all.stop(); phys.removeBody(body); solid = folk = null; } }; folk = own; own.sleeps(false); return own;
    },
  };
}
const market = async ({ phone, done }: Asked = { phone: false }): Promise<Looks> => {
  // (the art and the signs are fetched while the worker draws)
  const loose = !!done && foughtIn(card.id), drawn = shapesOf(card.id, { phone, breaks: loose }); if (loose) return breaks(drawn, phone);
  const [{ look, lamps, solids, ground }, { things, feet, shade, kept }] = await Promise.all([drawn, laid(drawn.then((d) => painted(d.prints)))]), steam = new Steam(lamps, LIES);
  // (what lies on a stall is there only if that stall stands so)
  for (const i of HALL.stalls.keys()) for (const how of ['whole', 'broken']) kept.show(`stall ${i + 1}: ${how}`, how === standsAs(i + 1));
  return {
    look: { ...look, damp: streaks(lying(LIES, phone), damp(phone)) }, things: [...things, steam.mesh], solids: [...solids, ...shade], lamps, at: LIES, ground: { solids: [...ground.solids, ...feet] },
    draw: (dt) => { steam.draw(dt); }, end: () => { steam.dispose(); }, begin: async (game) => { const all = await people(game, LIES), plays = band(game); return { ...all, draw(dt) { all.draw?.(dt); plays.draw(dt); }, sleeps(yes: boolean) { all.sleeps?.(yes); if (yes) plays.hush(); }, stop() { plays.end(); all.stop?.(); } }; },
  };
};
/** and with what its gangs built there, once they have come (camps-look.ts) */
export const load = async (o: Asked = { phone: false }): Promise<Looks> => withCamps(await market(o));
