// The market's hall for the city (src/zone/city/district.ts): the same as the free place's (src/night), moved to where it lies under the square. What is
// drawn is in shapes.ts, for a worker; here is what needs pictures, and what moves.
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { HALL, LIES } from '../../kit/wreck-hall';
import { streaks } from '../../look/light/lines';
import type { Print, PrintName } from '../../look/market/prints';
import { laid } from '../../night/dress';
import { hall, stands, standsAs } from '../../night/hall';
import { people } from '../../night/people';
import { Band } from '../../night/band';
import { MIDDLE, ROUND } from '../../night/life';
import { Sounds } from '../../kit/sounds';
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import { awningMaterial, awningSheets } from '../../look/green/leaf-material';
import { goodsMaterial, goodsSheets } from '../../look/green/goods';
import { marketBetween } from '../../look/market/market';
import { CARDS } from '../../zone/city/district';
import { withCamps } from './camps-look';
import { card } from './card';
import { colours, damp, hanging, lying } from './colours';
import { isUp } from './shapes';
import { Steam } from './steam';

/** as the hall hangs them; the one half of the great sign that still burns is lit again here, for the worker sends names and places only */
const painted = (all: readonly { name: string; at: Print['at'] }[]): Print[] => all.map(({ name, at }) => ({ name: name as PrintName, at, ...(name === 'market' ? { burns: 1 } : {}) }));

/** The missions that are fought in it, and what is over before each. Then the stalls can break, the roofs come down and the grille shuts: so all of it is drawn here and not in the worker, for what changes has to be at hand */
const FOUGHT: readonly { mission: string; after?: string }[] = [{ mission: 'm1' }, { mission: 'm19', after: 'm18' }];
/** the three on the round stage, heard */
const band = (game: Game): Band => new Band(game, { x: MIDDLE.x, y: LIES.y + ROUND.high + 1, z: MIDDLE.z }, () => Sounds.now?.audio.into('music'));
async function breaks(phone: boolean): Promise<Looks> {
  const m = await marketBetween(false, !isUp()); hall(m, { city: true, phone, breaks: true, down: CARDS.some((c) => c.id === 'the-well' && !!c.spots['stair-head']) });
  colours(m.look.shapes.peace!, m.lamps); hanging(m.look.green); m.look.awnings.dyed([.6, .47, .42]);
  const { goods, awnings, ...look } = m.look, [{ things, feet, shade, kept }, cloth, fruit] = await Promise.all([laid(m.prints), awningSheets(), goodsSheets()]), steam = new Steam(m.lamps, LIES), blown = awningMaterial(cloth, { plain: false }); m.states.takes(kept); /* (a stall that breaks writes into them again: their arrays stay here) */ for (const t of things) (t as THREE.Mesh).geometry.userData.changes = true;
  const mesh = (g: THREE.BufferGeometry, by: THREE.Material, throws: boolean): THREE.Mesh => { const x = new THREE.Mesh(g, by); x.castShadow = throws; x.receiveShadow = true; return x; };
  let fight = false, folk: (Extra & { sleeps?(yes: boolean): void }) | null = null, asleep = false, solid: { body: ReturnType<Game['fight']['phys']['platform']>; of: Game } | null = null;
  const peace = (): void => { for (const i of HALL.stalls.keys()) m.states.show(`stall ${i + 1}`, standsAs(i + 1)); for (const r of HALL.roofs) m.states.show(`roof ${r.id}`, 'up', true); m.states.show('peace', 'there'); m.grille(false, true); };
  const lies = (): void => { if (solid) solid.of.fight.phys.movePlatform(solid.body, LIES.x, fight ? -900 : LIES.y, LIES.z); };
  return {
    look: { ...look, lens: m.lens, damp: streaks(lying(LIES, phone), damp(phone)) }, things: [...things, steam.mesh, mesh(awnings.build(), blown.material, true), mesh(goods.build(), goodsMaterial(fruit, { plain: false }), false)], solids: [...m.solids, ...shade], at: LIES, ground: { solids: [...m.ground.solids, ...feet] },
    // (the last one over the lamp post, and only when every other light has gone)
    lamps: [...m.lamps, { at: m.bulb, colour: [1, .74, .42], power: 60, reach: 9, kind: 'lamp', spare: true }],
    draw: (dt) => { steam.draw(dt); m.tick(dt); }, end: () => { steam.dispose(); },
    shows(name, how) {
      if (name === 'market') { fight = how === 'fight'; peace(); if (fight) m.states.show('peace', 'gone'); lies(); folk?.sleeps?.(asleep); return true; }
      if (name === 'grille') { m.grille(how === 'down'); return true; } if (!m.states.names.includes(name)) return false; m.states.show(name, how); return true;
    },
    async begin(game) {
      const all = await people(game, LIES), plays = band(game), { phys } = game.fight, body = phys.platform(stands().map(({ x, y, z, hx, hy, hz }) => ({ x, y, z, hx, hy, hz }))); solid = { body, of: game }; lies();
      // (while it is fought here the mission has its own people)
      const own: Extra & { sleeps(yes: boolean): void; readonly round: typeof all.round; readonly crowd: typeof all.crowd } = { /** (the ice man's: walks and pictures ask for it) */ round: all.round, crowd: all.crowd, tick: (dt) => { if (!fight) all.tick?.(dt); }, draw: (dt) => { if (!fight) all.draw?.(dt); plays.draw(dt, fight); }, nearest: () => (fight ? Infinity : all.nearest?.() ?? Infinity), sleeps(yes) { asleep = yes; all.sleeps?.(yes || fight); if (yes) plays.hush(); }, stop() { plays.end(); all.stop(); phys.removeBody(body); solid = folk = null; } }; folk = own; own.sleeps(false); return own;
    },
  };
}
const market = async ({ phone, done }: Asked = { phone: false }): Promise<Looks> => {
  if (done && FOUGHT.some((f) => !done(f.mission) && (!f.after || done(f.after)))) return breaks(phone);
  // (the art and the signs are fetched while the worker draws)
  const drawn = shapesOf(card.id, { phone }), [{ look, lamps, solids, ground }, { things, feet, shade, kept }] = await Promise.all([drawn, laid(drawn.then((d) => painted(d.prints)))]), steam = new Steam(lamps, LIES);
  // (what lies on a stall is there only if that stall stands so)
  for (const i of HALL.stalls.keys()) for (const how of ['whole', 'broken']) kept.show(`stall ${i + 1}: ${how}`, how === standsAs(i + 1));
  return {
    look: { ...look, damp: streaks(lying(LIES, phone), damp(phone)) }, things: [...things, steam.mesh], solids: [...solids, ...shade], lamps, at: LIES, ground: { solids: [...ground.solids, ...feet] },
    draw: (dt) => { steam.draw(dt); }, end: () => { steam.dispose(); }, begin: async (game) => { const all = await people(game, LIES), plays = band(game); return { ...all, draw(dt) { all.draw?.(dt); plays.draw(dt); }, sleeps(yes: boolean) { all.sleeps?.(yes); if (yes) plays.hush(); }, stop() { plays.end(); all.stop?.(); } }; },
  };
};
/** and with what its gangs built there, once they have come (camps-look.ts) */
export const load = async (o: Asked = { phone: false }): Promise<Looks> => withCamps(await market(o));
