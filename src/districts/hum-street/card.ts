// D6, Hum Street, levels 4 to 6: the electricians' ribs on the bare cliff.
//
//   Shape      ribs: thin streets one over another, each hung on its own steel needles, a strut beside every one
//   Moving     along a rib, up or down a stair, on by a bridge
//   Light      hardly any sky: work lamps at the benches, small red lamps on whatever is live
//   Landmark   the thick cables overhead, that all lead down to the switch hall; the neon bolt over the way in
//   Trade      twelve workshops: radios, fans, lamps, meters, motors, old sets, switchboards
//   Runs it    Foreman Wu, 68. Her boots stand by her door
//   People     menders in rubber soles, whoever has something broken under his arm
//   Trouble    gate contractors in grey coats, with a number and a net (three camps)
//   Only here  rows that are live between yellow lines; nobody sleeps on this street, every front is open and at work
//   Sound      one low note, a radio being tuned, a soldering iron, a fan with a bent blade
import type { Card } from '../../zone/city/district';
import { EDGE, FLOOR, spot } from './where';

const RAD = Math.PI / 180;
/** `turn` as the city has it: 0 looks along +z, on towards the stair; 180 back to the bridge; 90 at the workshops; -90 over the drop */
const mark = (s: number, out: number, turn: number) => { const [x, y, z] = spot(s, out, .05); return { at: { x, y, z }, facing: turn * RAD }; };
export const card: Card = {
  id: 'hum-street', number: 6, name: 'Hum Street',
  box: { min: { x: 68, y: FLOOR - 4, z: -164 }, max: { x: 84, y: FLOOR + 9, z: -110 } },
  // the city's plain decks, needles, struts and homes of this one rib. (The struts reach 6.92 m up, the needles of the rib above begin to count at 7.4)
  covers: [{ min: { x: 70.5, y: FLOOR - 2, z: -160.4 }, max: { x: 86, y: FLOOR + 7.1, z: -114 } }],
  spots: {
    bridge: mark(1, 2, 0), stair: mark(44.4, 2, 180), bench: mark(4.2, 1.1, 90), meter: mark(20.9, 1.1, 90), shop: mark(37, 1.1, 90), food: mark(16.7, 1.4, 90), wu: mark(43.6, 1.3, 90),
    camp: mark(33.5, 1.9, 180), patrol: mark(12, 1.9, 0), gap: mark(26.8, 1.8, 0), overlook: mark(20, EDGE - .8, -90),
  },
};
