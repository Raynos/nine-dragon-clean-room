// Fung on the deck behind the sixth wind engine (story-v2/bosses-and-zone.md; her rules: src/foes/bosses/fung.ts), once the story has ended. The deck and its gate are the district's
// (src/districts/engine-row); here the wheel turns as she lets it, the blade's shadow crosses the iron and the wind comes behind it.
import * as THREE from 'three/webgpu';
import { smoothstep, uv } from 'three/tsl';
import crews from '../../../story/crews.json';
import { DRUM6, HALF, HEAVE, MIDDLE, PLATE, SIX } from '../../districts/engine-row/plate';
import { FUNG, fungIn } from '../../foes/bosses/fung';
import { FUNG_BODY, fungThings } from '../../foes/bosses/fung-body';
import type { Belt } from '../../move/catches';
import { FoeBody } from '../../yard/bodies';
import { worldBoss } from '../world-boss';

const ID = 'fung', LEVEL = 20, CREWS = crews.fung, /** blades a second that she lets it make on every later day */ IDLES = 0.3, BITS = 46;
export default worldBoss({
  id: ID, name: 'Fung', body: FUNG_BODY, reach: 3, near: 34, floor: [10.4, 3], left: { m: 17, s: 5 }, level: () => LEVEL, open: (o) => o.visit.quests.behind(CREWS.after),
  rule: 'She feels your steps through the iron. Move while the wind shakes the deck, and stand still when it drops.',
  learns: { bar: 'She strikes where she felt you last. Stand still, or parry the bar.', claw: 'She only comes at what she feels. Move with the wind, not between two gusts.', heel: 'She feels you behind her too. Come up while the deck shakes.', round: 'Step away from the full turn, or be in the air: the boxes in the south are high enough.' },
  // what is there with her or without her: the wheel
  ground() { SIX.pace = 0; return { tick() {}, end() { SIX.pace = null; } }; },
  stands({ o, mark, tries, level, parts, nav, beaten }) {
    const { game, fight, visit } = o, y = mark.at.y - 0.05, has = (id: string): boolean => visit.won.camps.includes(id), says = (text: string): void => { o.mmo.note({ type: 'say', text }); }, drum = { x: DRUM6.x, y: y + 1, z: DRUM6.z }, over = { x: MIDDLE.x, y: y + 3, z: MIDDLE.z };
    const stiff = has(CREWS.stiff), grips = has(CREWS.grips); let on = false, won = visit.won.heads.includes(ID);
    const { foe, fung } = fungIn(fight, level, { ...mark.at }, mark.facing, { deck: { x: MIDDLE.x, z: MIDDLE.z, hx: HALF.x, hz: HALF.z }, wheel: { x: HEAVE.x, y: mark.at.y, z: HEAVE.z }, middle: { ...mark.at }, tries, stiff, grips, on: ({ type }) => {
      if (type === 'shadow') game.sound('guandao_swing', over); else if (type === 'wind') game.sound('wind_rush', over);
      else if (type === 'heaves') { game.sound('squeal', drum); says('She goes to let the wheel run. Cut her while she heaves at it.'); } else if (type === 'free') { game.sound('lever', drum); says(stiff ? 'The brake house is yours: the wheel runs, but it runs stiffly.' : 'The brake is off. The wind is twice as strong now.'); }
      else if (type === 'brakes') { game.sound('squeal', drum); says('No wind any more. She shuts her eyes and feels everything: stand still, or come out of the air.'); } else if (type === 'falls') says('She opened her eyes too late. She laughs.'); else if (type === 'beaten') { on = false; won = true; beaten(); }
    } }, { nav });
    const body = new FoeBody(foe, 'npc', { ...FUNG_BODY, holds: true }, parts), group = new THREE.Group(), stuff = new THREE.Group(); fungThings(body.body); group.add(body.body.group);
    // a blade's shadow, soft all round; and chaff that only the wind lifts
    const dark = new THREE.MeshBasicNodeMaterial({ color: 0x05070c, transparent: true, depthWrite: false }), soft = (x: ReturnType<typeof uv>['x'], by: number) => smoothstep(0, by, x).mul(smoothstep(0, by, x.oneMinus())); dark.opacityNode = soft(uv().x, 0.42).mul(soft(uv().y, 0.12)).mul(0.72);
    const flat = new THREE.PlaneGeometry(2.4, 2 * HALF.z).rotateX(-Math.PI / 2), shade = new THREE.Mesh(flat, dark); shade.renderOrder = 2; shade.visible = false; stuff.add(shade);
    const bit = new THREE.PlaneGeometry(0.085, 0.055), pale = new THREE.MeshBasicNodeMaterial({ color: 0xcdb98c, side: THREE.DoubleSide }), chaff = new THREE.InstancedMesh(bit, pale, BITS), flown = Array.from({ length: BITS }, (_, i) => (i * 0.618) % 1); chaff.frustumCulled = false; stuff.add(chaff); game.scene.add(stuff);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    const belts = game.hero.catches.belts as Belt[], belt: Belt = { id: ID, a: { x: MIDDLE.x, y: y + 0.03, z: PLATE.z0 }, b: { x: MIDDLE.x, y: y + 0.03, z: PLATE.z1 }, half: HALF.x, speed: 0 }; belts.push(belt);
    return {
      foe, wears: { group, draw: (dt, him) => { body.draw(dt, him, ''); } }, begins() { on = true; if (grips) says('The students\' yard is yours: the deck grips again, and the wind takes you less.'); },
      tick(dt) { belt.speed = on ? fung.wind : 0; const to = on && fung.clock !== null ? 1 / fung.beat : won ? IDLES : 0; SIX.pace = (SIX.pace ?? 0) + (to - (SIX.pace ?? 0)) * Math.min(1, dt * 1.6); },
      draw(dt) {
        const { clock } = fung, [from, till] = FUNG.shadow, k = on && clock !== null ? (clock - from) / (till - from) : 1; shade.visible = k > 0 && k < 1; if (shade.visible) { shade.position.set(PLATE.x1 - 1 + (PLATE.x0 - PLATE.x1 + 2) * k, y + 0.03, MIDDLE.z); shade.rotation.y = (k - 0.5) * 0.4; }
        const wind = on ? fung.wind : 0; for (let i = 0; i < BITS; i++) { const f = flown[i] = (flown[i]! + dt * wind * 0.11 * (0.7 + (i % 5) * 0.14)) % 1, up = wind > 0.3 ? 0.08 + Math.abs(Math.sin(f * 19 + i)) * 0.9 : 0.02; chaff.setMatrixAt(i, m.compose(p.set(PLATE.x0 + 0.4 + ((i * 0.377) % 1) * (2 * HALF.x - 0.8), y + up, PLATE.z0 + f * 2 * HALF.z), q.setFromEuler(e.set(wind > 0.3 ? f * 23 + i : 1.57, i, f * 17)), one)); } chaff.instanceMatrix.needsUpdate = true;
      },
      count: () => (!on ? null : fung.winded ? 'She is open: now' : fung.shakes ? 'The deck shakes: move' : fung.knows ? 'She feels you' : 'She has lost you'),
      end() { on = false; belts.splice(belts.indexOf(belt), 1); stuff.removeFromParent(); chaff.dispose(); for (const x of [dark, flat, bit, pale]) x.dispose(); },
    };
  },
});
