// The square's look for the city (src/zone/city/district.ts): fetched when he is within 90 m of it. What is drawn and what is solid is in shapes.ts. The furniture of the home on the roof is in rooms.ts.
import { gateAt } from '../../zone/neighbourhood/dragon-gate/day';
import { describeScene } from '../../photos/subject';
import { bothInView } from './birds';
import { onShow } from '../../zone/neighbourhood/dragon-gate/show';
import { Group, Mesh, Texture } from 'three/webgpu';
import { clothMaterial, clothSheet } from '../../look/green/leaf-material';
import { KiteDay } from './kite-day';
import { Kites } from './kites';
import { floorShade } from './shade';
import { Wash } from './wash';
import { turn } from '../../core/breath';
import type { Vec } from '../../core/hook';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import type { Ground } from '../../zone/grounds';
import { insides } from './rooms-open';
import { artThings } from './art';
import { card } from './card';
import { Carp } from './carp';
import { ClothLight } from '../../hero/cloth-light';
import { seeThrough } from '../../look/transparent';
import { SkyLights } from './sky-lights';
import { WishLights } from './wish-lights';
import { HangingLights } from './hanging-lights';
import type { Passing, Rattle } from './garlands';
import { spread } from '../../move/canopy';
import { Festival } from './wish-sounds';
import { SquareDay } from './day-look';
import { ServiceGate } from './service-gate';
import { Dragon, Moves } from './dragon';
import { MarketNet, marketNets } from './market-net';
import { streetThings } from '../../look/street/look';
import { lines } from '../../look/light/lines';
import { fromSky } from '../../look/light/firelight';
import { PLAN } from './plan';
import { roofThings } from './roofs';
import { roomThings } from './rooms';
import { hallStands } from './stairway';
import { CARD_TABLE, DICE } from './south';
import { trouble } from './trouble';
import { finds } from './finds';
import { props } from './props';
import { board, jobs } from './work';
import { STONE } from './square';
import { shines } from './slabs';

/** a place of peace: no camps, no head. Its work leads elsewhere (work.ts). Shops, food and contracts begin where there is a zone (src/zone/open) */
const ZONE: Ground = { id: card.id, name: card.name, inside: insides(), levels: [1, 3], camps: [], jobs, board, rares: [], spots: card.spots, finds, keepers: ['smith', 'noodles', 'tea', 'tailor'],
  // (until the market's hall stands in the city under the opening, its door is another place: a word at the head of the stair)
  ways: hallStands() ? [] : [{ id: 'to-night-market', from: 'stair', name: 'Night Market', to: 'night-market', spot: 'stair' }], trouble,
  tables: [{ spot: DICE, game: 'dice', name: 'Dice table', word: 'Sit down and play dice', hat: 'opera-hat' },
    { spot: CARD_TABLE, game: 'cards', name: 'Three cards', word: 'Sit down and play cards', hat: 'opera-hat' }] };

/** What stands on the roofs, 12 m up and more, and in the room up there: 1.4 MB with its pictures. Whoever is put down where a new player starts does not wait for it: from there nothing of it is seen, whichever way he looks
 *  (painted and counted, 24 December 2026). It comes as soon as the game has begun, one mesh a picture. Everybody else finds it there */
const aloft = async (to: Group): Promise<void> => { for (const all of await Promise.all([roofThings(), roomThings()])) for (const o of all) { await turn(); to.add(o); } };
const unseenFrom = ({ x, y, z }: Vec): boolean => Math.hypot(x - card.spots.start!.at.x, y - card.spots.start!.at.y, z - card.spots.start!.at.z) < 2;

export const load = async ({ phone, at }: Pick<Asked, 'phone' | 'at'> = { phone: false }): Promise<Looks> => {
  const up = new Group(); let comes: Promise<void> | null = at && unseenFrom(at) ? null : aloft(up);
  // (all at once: none needs another, and whoever comes for the first time waits for the slowest only)
  const [{ prints, kept, ...drawn }, { things: pieces, draw }, art, dragon, cotton, shade] = await Promise.all([
    shapesOf(card.id, { phone }), props(), artThings(), Moves.drawn(phone),
    typeof document === 'undefined' ? new Texture() : clothSheet(), floorShade(), comes,
  ]);
  const wash = new Wash(kept!.shirts!.g, kept!.shirts!.parts);
  const shirts = new Mesh(wash.g, clothMaterial(cotton).material);
  shirts.material.positionNode = null;
  shirts.name = 'Dragon Gate, shirts on two lines';
  shirts.receiveShadow = shirts.userData.still = true;
  let lastPass = 0;
  // the dragon that goes round the square (dragon.ts), with a light in its pearl and one in its middle
  const first = drawn.lamps?.length ?? 0, lamps: NonNullable<Looks['lamps']> = [...drawn.lamps ?? [], ...dragon.lights.map(({ x, y, z }, i) => ({ at: [x, y, z] as const, colour: [1, .5, .2] as const, power: i ? 22 : 18, reach: i ? 9 : 7, kind: 'lamp' as const }))];
  const net = new MarketNet(), square = new SquareDay(dragon), gate = new ServiceGate(phone);
  // Let the leader come up from the gallery through the title's glide
  // into the player's lens. The lower walk sees the rest of the school.
  const school = new Carp(phone, -2.34), pilot = lamps.length;
  const wishes = new WishLights(phone), sky = new SkyLights(phone);
  const kites = new Kites(phone);
  let flight: KiteDay | undefined;
  let field: ReturnType<typeof fromSky>;
  lamps.push({ at: [-3, 252, 110], colour: [1, .245, .065], power: 164, reach: 10, kind: 'lamp' });
  const banks = lamps.length;
  for (const _ of wishes.points) lamps.push({ at: [1, 237, 114], colour: [1, .303, .083], power: 51, reach: 12, kind: 'lamp' });
  const ropes = new HangingLights(phone), bulbs = lamps.length;
  for (const p of ropes.lit) lamps.push({
    at: [p.body.x, p.body.y, p.body.z], colour: p.yellow ? [1, .53, .19] : [1, .17, .075], power: 13, reach: 5, kind: 'lamp',
  });
  let passing: Passing | undefined, rattle: Rattle | undefined, shake: Rattle | undefined;
  let hero: (() => Vec) | undefined, sounds: Festival | undefined, spill: ClothLight | undefined;
  return { ...drawn, lamps,
    ground: { ...drawn.ground, softs: marketNets() },
    carries(hands) {
      ropes.lit.forEach(({ body }, i) => hands.carry(bulbs + i, body.x, body.y, body.z));
      dragon.lights.forEach((l, i) => { hands.carry(first + i, l.x, l.y, l.z); });
      const a = school.lamp;
      hands.carry(pilot, a.x, a.y, a.z);
      wishes.points.forEach((p, i) => {
        hands.level(banks + i, p.power);
        if (p.power > 0) hands.carry(banks + i, p.x, p.y, p.z);
        else hands.carry(banks + i, 1, 215, 114);
      });
    },
    begin(game) {
      comes ??= aloft(up);
      hero = () => game.hero.pos;
      const visitor = passing = { pos: game.hero.pos, vel: game.hero.vel, open: 0 };
      let lifting = 0;
      rattle = p => game.sound('lantern-bamboo', p);
      shake = p => game.sound('wet-snap', p);
      const fire = field = fromSky(game.scene, sky.flow.sites, game.fight.phys);
      seeThrough(game.scene, sky.mesh.material, sky.smoke.mesh.material);
      const source = spill = new ClothLight(game.scene, game.fight.phys);
      const festival = sounds = new Festival((id, at) => game.sound(id, at));
      const swallows = () => { sky.warm(); sky.flow.both(); };
      const silk = flight = new KiteDay(game, {
        caught: silk => { school.part(); sky.flow.caught(silk); },
        both: swallows,
      });
      const forget = describeScene(game.fight, camera => {
        const p = camera.position;
        const both = bothInView(sky.flow, camera,
          (d, far) => !!game.fight.phys.cast(p.x,p.y,p.z,d.x,d.y,d.z,far));
        return both ? 'swallows' : undefined;
      });
      const lower = onShow(game.scene, {
        swallows,
        get lamp() {
          const p = wishes.points[0]!;
          return p.power > .33 && p.y >= 251.8 && p.y < 259 ? p : school.lamp;
        },
        get ready() { return !wishes.flow.running; },
        get rising() { return wishes.flow.age < 14.4; },
        scatter: () => school.scatter(),
        lines: () => silk.begin(),
        fold: () => silk.end(),
        salute: bank => {
          if (bank === 'rise') school.part();
          sky.flow.salute(bank);
        },
        pull: () => school.part(),
        release: at => {
          if (!wishes.release()) return;
          sky.warm();
          festival.trigger(at);
          game.sound('gong', { x: -4, y: 244, z: 116 });
        },
      });
      const dance = new Dragon(game, dragon), stop = square.begin(game), leave = gate.begin(game);
      const ring = (id:string, at:Vec) => game.sound(id,at);
      return {
        tick(dt) {
          visitor.pos = game.hero.pos;
          visitor.vel = game.hero.vel;
          lifting = game.hero.st === 'glide' ? lifting + dt : 0;
          visitor.open = spread(lifting);
          silk.tick(dt,visitor.open);
          dance.tick(dt);
          if (net.tick(game.hero.pos, game.hero.grounded, dt)) gateAt(game.scene)?.netHit();
          square.tick(game, dt);
          gate.tick(dt,game.hero.pos,ring);
        },
        draw() { dance.draw(); }, stop() { silk.end(); flight = undefined; hero = sounds = passing = rattle = shake = undefined; sky.clear(); fire?.end(); field = undefined; source.end(); spill = undefined; forget(); lower(); dance.stop(); stop(); leave(); },
      };
    },
    look: { ...drawn.look, movers: [...dragon.movers, net, ...square.movers, ...gate.movers], damp: Object.assign(lines(shines(drawn.lamps)), { stone: STONE, cover: shade?.cover }) },
    things: [school.mesh, wishes.mesh, kites.mesh, sky.mesh, sky.smoke.mesh, ropes.mesh, shirts, ...streetThings(PLAN, prints), up, ...pieces, ...art], zone: ZONE,
    draw(dt, eye, covered) {
      draw(eye);
      const at = hero?.();
      if (flight && !covered) {
        flight.seat();
        kites.draw(dt,flight.paper,eye,false);
      } else kites.mesh.visible = false;
      ropes.draw(dt, eye, covered, passing, rattle);
      if (at && at.y < 247.5 && at.y > 233 && Math.abs(at.x - 1) < 11 && Math.abs(at.z - 114) < 11) lastPass = 2.5;
      if (!covered && lastPass > 0) {
        wash.tick(dt, passing, shake);
        lastPass -= dt;
      }
      school.advance(dt, at, covered);
      wishes.advance(dt, at, school.leader, covered);
      if (!covered) sky.advance(dt, eye, sounds?.sky);
      if (covered) field?.hide(); else field?.draw();
      if (at && !covered) spill?.draw(dt, at, school.lights, wishes.flow.running ? wishes.flow.all : [], sky.flow.shells);
      else spill?.cover();
      if (!covered) sounds?.draw(dt, eye, school.lamp, wishes.flow);
    },
    end() {
      kites.dispose(); sky.dispose(); field?.end(); spill?.end(); school.dispose(); wishes.dispose(); ropes.dispose();
      wash.g.dispose(); shirts.material.dispose(); shade?.dispose();
    },
  };
};
