// Tsui in her rehearsal loft on Goodnight Bridge (story-v2/bosses-and-zone.md; her rules: src/foes/bosses/tsui.ts). A place without her mark has no Tsui. The wall with the cards is
// two metres behind her mark; where her furniture stands the marks `tsui-rack-1`, `tsui-rack-2` and so on say. The numbers on the cards are his own (src/zone/habits.ts).
import * as THREE from 'three/webgpu';
import crews from '../../../story/crews.json';
import type { Vec } from '../../core/hook';
import { propAt, tsuiIn } from '../../foes/bosses/tsui';
import { TSUI_BODY, tsuiThings } from '../../foes/bosses/tsui-body';
import { Board, Edge, edge } from '../../foes/bosses/tsui-cards';
import { hangs } from '../../foes/bosses/sung-body';
import { Smash } from '../../kit/smash';
import { openBridge } from '../../look/catalogue/bridge';
import { Green } from '../../look/green/green';
import { headed } from '../../one/standing';
import { FoeBody } from '../../yard/bodies';
import { Habits } from '../habits';
import habitsPart from '../parts/habits';
import { worldBoss } from '../world-boss';

const ID = 'tsui', LEVELS = [19, 20] as const, /** m from her mark back to the wall, and how high the middle of the cards hangs over it */ WALL = 1.96, HIGH = 1.95, /** s an oak chair lies where it fell */ LIES = 6;
// (her camps, story/crews.json: whoever has beaten the set guards once finds a card gone from her wall, and with the blades out of the prop store she has no oak left)
let chair: { geometry: THREE.BufferGeometry; material: THREE.Material | THREE.Material[] } | null = null;
/** the wall with her cards is two metres behind her: three out there is no floor any more, and she never came */
export const FLOOR = [12, 1.5] as const;
const FRESH = 'Do something that isn\'t on her cards.';
export default worldBoss({
  id: ID, name: 'Tsui', body: TSUI_BODY, reach: 3, floor: FLOOR, level: (o) => Math.min(LEVELS[1], Math.max(LEVELS[0], o.haul.level)),
  rule: 'Her cards hang there: she has an answer to the three things you do most. Do something else.',
  learns: {
    down: `Parry it. ${FRESH}`, across: `Parry it. ${FRESH}`, late: 'She knows that you parry. The first swing never comes: parry the second.', rap: `That was a blow from her cards. ${FRESH}`, there: 'She knows which way you dash. Dash another way, or parry.',
    oak: 'She bends her knees for the oak. Dash as it flies.', balsa: 'A chair she only stoops for is balsa. Let it break on you, and strike.',
    'as cut': 'Those are your own last five. Remember what you did, and parry.', 'as back': 'Those are your own last five. Remember what you did, and parry.', 'as thrust': 'Those are your own last five. Remember what you did, and parry.', 'as heavy': 'That is your own heavy blow. Dash from it.', 'as counter': 'Those are your own last five. Remember what you did, and parry.',
  },
  load: async () => { if (chair || typeof document === 'undefined') return; const props = await openBridge(), g = new Green(); props.put(g, 'lacquer-chair', { dirt: 0.06 }); const { geometry, material } = props.mesh(g); chair = { geometry, material }; },
  stands({ o, mark, tries, level, parts, nav, beaten }) {
    const { game, fight, visit } = o, { did } = visit.file.hero.get(habitsPart), own = o.haul.habits.get(fight) ?? new Habits({ did: {} }, fight), sin = Math.sin(mark.facing), cos = Math.cos(mark.facing);
    const given = Object.entries(game.marks).filter(([n]) => n.startsWith(`${ID}-rack-`)).map(([, m]) => m.at), racks = given.length ? given : [3.4, -3.4].map((s): Vec => ({ x: mark.at.x + cos * s + sin * 2, y: mark.at.y, z: mark.at.z - sin * s + cos * 2 }));
    const board = new Board(), line = new Edge(), dust = new Smash(), all = new THREE.Group(), him = new THREE.Group(), flies = chair ? new THREE.Mesh(chair.geometry, chair.material) : null; let on = false, left = 0, spins = 0; const at = new THREE.Vector3(), a = new THREE.Vector3(), from = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), tilt = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
    // (counted now, and not again while they fight: what is on the wall stays there until the next try)
    const numbers = { ...did };
    const { foe, tsui } = tsuiIn(fight, level, { ...mark.at }, mark.facing, { racks, habits: own, did: numbers, tries, less: (['card', 'oak'] as const).filter((it) => visit.won.camps.includes(crews.tsui[it])), on: (e) => {
      if (e.type === 'knew') { line.struck(e.habit); if (e.from === 'card') board.struck(tsui.cards.indexOf(e.habit)); game.sound('clack', foe.pos); }
      else if (e.type === 'round') { if (e.round === 2) { game.sound('steel_snap', foe.pos); things.pencil.visible = false; o.mmo.note({ type: 'say', text: 'She breaks her pencil. What has landed won\'t land the next two times.' }); } else { game.sound('cloth', foe.pos); things.hat.visible = true; o.mmo.note({ type: 'say', text: 'She does your last five moves back to you. End it with one she has not seen.' }); } }
      else if (e.type === 'takes') game.sound(e.real ? 'scrape' : 'rustle', foe.pos); else if (e.type === 'throws') { from.copy(at); game.sound('swing', foe.pos); }
      else if (e.type === 'breaks') {
        const h = Math.atan2(e.at.x - foe.pos.x, e.at.z - foe.pos.z), floor = { x: e.at.x, y: mark.at.y - 0.03, z: e.at.z }; if (e.real) { left = LIES; game.sound('block_fall', e.at); if (flies) { flies.position.set(floor.x + Math.sin(h) * 0.3, floor.y + 0.26, floor.z + Math.cos(h) * 0.3); flies.quaternion.setFromAxisAngle(Y, h).multiply(tilt.setFromAxisAngle(X, Math.PI / 2)); } } else { left = 0; game.sound('plank', e.at); dust.wood(floor, { x: Math.sin(h), z: Math.cos(h) }, 0.26, 0.26, h, 'fish'); }
      } else if (e.type === 'beaten') { on = false; line.shows(false); beaten(); }
    } }, { nav });
    const body = new FoeBody(foe, 'npc', { ...TSUI_BODY, holds: true }, parts), { rig, body: { s } } = body.body, things = tsuiThings(body.body), belt = things.sword.clone(); things.hat.visible = false;
    // (while she has both hands at a chair the sword is through her belt)
    belt.scale.setScalar(s); belt.position.set(0.17 * s, rig.m.hipY + 0.1 * s, -0.02 * s); belt.quaternion.setFromUnitVectors(Y, new THREE.Vector3(0.12, -0.62, -0.78).normalize()); hangs(body.body, rig.id.hips, belt); belt.visible = false;
    him.add(body.body.group); void headed(body.body, ID); board.group.position.set(mark.at.x - sin * WALL, mark.at.y + HIGH, mark.at.z - cos * WALL); board.group.rotation.y = mark.facing; board.shows(tsui.cards, numbers); all.add(board.group, dust.group); if (flies) { flies.castShadow = flies.receiveShadow = true; flies.visible = false; all.add(flies); } game.scene.add(all);
    return {
      foe, wears: { group: him, draw: (dt, h) => { body.draw(dt, h, ''); } },
      begins() { on = true; line.shows(true); },
      draw(dt) {
        board.draw(dt); dust.draw(dt); if (on) line.draw(edge(tsui, numbers)); const { prop, carries: holds } = tsui; things.sword.visible = !holds; belt.visible = holds; if (!flies) return;
        if (holds || prop) {
          if (prop?.how === 'flies') { const p = propAt(prop), u = Math.min(1, prop.t / prop.of), { y } = prop.from; spins += dt * (prop.real ? 5 : 11); at.set(p.x + (from.x - prop.from.x) * (1 - u), p.y + (from.y - y) * (1 - u), p.z + (from.z - prop.from.z) * (1 - u)); flies.quaternion.setFromAxisAngle(Y, foe.facing).multiply(tilt.setFromAxisAngle(X, spins)); flies.position.copy(at).add(a.set(0, -0.5, 0).applyQuaternion(flies.quaternion)); }
          else { const { gripL, gripR } = body.body.sockets; spins = 0; gripR.getWorldPosition(at).add(gripL.getWorldPosition(a)).multiplyScalar(0.5); flies.quaternion.setFromAxisAngle(Y, foe.facing); /* (oak hangs at her right side, balsa over her head: neither hides her knees) */ const real = prop?.real ?? tsui.look.stance === 'lifts', w = foe.facing - (real ? 1.35 : 0), far = real ? 0.26 : 0.1; flies.position.set(at.x + Math.sin(w) * far, at.y - (real ? 0.62 : 0.4), at.z + Math.cos(w) * far); }
          flies.scale.setScalar(1); flies.visible = true; return;
        }
        if (left > 0) { left -= dt; flies.scale.setScalar(Math.min(1, Math.max(0.001, left * 4))); flies.visible = left > 0; } else flies.visible = false;
      },
      end() { line.end(); board.end(); dust.clear(); tsui.end(); game.scene.remove(all); },
    };
  },
});
