// Number sixty-two goes on ahead of its owner. A brass clip, two faces
// on the same paper and a red cord can all be read from below as well.
import type { Group } from 'three/webgpu';
import type { Vec } from '../../../core/hook';
import { RAD, turnOf } from '../../../districts/white-wards/where';
import { STREET } from '../../../kit/breath';
import jobs from '../../parts/jobs';
import type { Scenery } from '../scenery';
import { darkWard, stalled, steady } from './breath';
import { BRASS, CORD, axle, carried, number, seat, turning, windingGrip } from './chair';
import { count, crew, slipAt } from './crew';
import { linen, spool } from './linen';
import { landing, post, route, stops } from './places';
import { WARDS, crown, gaskets, latch, rope, slips, ticket, valve } from './signs';
import { CHAIR, ROUND } from './work';

const place = (g: Group, p: Vec, face: number) => {
  g.position.set(p.x, p.y, p.z);
  g.rotation.y = face;
};

function seats(street: Scenery): void {
  const { o, life } = street, { visit } = o;
  const old = visit.file.hero.get(jobs);
  const bay = (g: Group, n: number, x = -1.18) =>
    place(g, post(n, x, 3.739, .013), (turnOf(n) + 180) * RAD);

  // Number sixty-one can move this empty chair up the bench. Its owner,
  // the order of care and the steps in the original contract never move.
  street.add(WARDS, stops.patient, s => {
    s.tube([[0, -.24, 0], [0, .15, 0]], .018, BRASS, 7);
    s.at([0, -.024, .018], 0, () => number(s, 62, .244));
  }, { range: 16, change(g) {
    place(g, post(5, -.631, .961, .667), turnOf(5) * RAD);
  } }).name = 'Sixty-two on the bench';

  street.add(WARDS, stops.duplicate, s => seat(s, true), { range: 47, change(g) {
    const hand = carried(visit), line = life.read(CHAIR);
    if (hand?.tag) place(g, hand.held, hand.held.facing);
    else if (line && line.step !== 'lift') place(g, post(6, -.317, .795, .013), (turnOf(6) - 85) * RAD);
    else {
      const ahead = old.paid['white-wards.number'] !== undefined || old.on[WARDS]?.id === 'white-wards.number' && old.on[WARDS].have > 0;
      bay(g, 5, ahead ? -.928 : -1.527);
    }
  } }).name = 'Empty duplicate';
  for (let n = 8; n <= 10; n++) {
    street.add(WARDS, post(n, -1.093, 3.732, .013), s => seat(s, false), {
      range: 28, face: turnOf(n) + 180, change() {
        const a = life.read(CHAIR);
        return a?.choice === 'seats' || a?.step === 'two' && n < 9 || a?.step === 'three' && n < 10;
      },
    }).name = 'Rest at door ' + n;
  }
  street.add(WARDS, stops.arch, s => seat(s, false), { range: 31, change(g) {
    const a = life.read(ROUND);
    if (!a || a.result) return false;
    const hand = carried(visit);
    if (hand && !hand.tag) place(g, hand.held, hand.held.facing);
    else {
      const n = landing[route(a.occurrence)[a.step === 'resume' ? 1 : 0]];
      // Some landings already have a permanent folding seat after the choice.
      place(g, post(n, -1.992, 2.978, .013), (turnOf(n) + 130) * RAD);
    }
  } }).name = 'Chair on the round';
}

function string(street: Scenery): void {
  const { visit, game } = street.o;
  const here = stops.reel;
  const fitted = () => street.life.read(CHAIR)?.choice === 'return';
  const off = () => darkWard(game.scene) || stalled(street.life);
  for (const back of [false, true]) {
    street.add(WARDS, here, s => {
      s.at([-here.x,-here.y,-here.z], 0, () => {
        rope(s, back);
        if (!back) gaskets(s);
      });
    }, { range: 51, change: () => !back || fitted() }).name = back ? 'Lower return' : 'Waiting line';
    street.add(WARDS, here, slips, { range: 49, change(g, t) {
      if (back && !fitted() || off()) return false;
      const wind = turning(visit);
      const b = back ? 3 + Math.abs(4 - count(t) % 8) : wind ? 7 - 2 * wind.pull : slipAt(t);
      const p = ticket(b, back);
      place(g, p, p.face * RAD);
      g.rotation.order = 'YXZ';
      g.rotation.z = .064 * (STREET.swell - .5);
    } }).name = back ? 'Returning slip' : 'Advancing slip';
  }
  street.add(WARDS, axle, s => {
    spool(s);
    s.tube([[.11, 0, -.04], [.11, .124, -.04], [.11, .124, -.221]], .018, BRASS, 7);
  }, { face: turnOf(7), range: 21, change(g, t) {
    g.rotation.order = 'YXZ';
    g.rotation.x = off() ? 0 : (turning(visit)?.pull ?? (count(t) % 4) * .25) * Math.PI * 4;
  } }).name = 'Return crank';
  street.add(WARDS, axle, s => s.tube([[0,0,0], [0,0,1]], .011, CORD, 5), { range: 6, change(g) {
    const current = turning(visit);
    if (!current) return false;
    const p = windingGrip(game.hero.pos, game.hero.facing, current.pull);
    g.lookAt(p.x, p.y, p.z);
    g.scale.z = Math.hypot(p.x - axle.x, p.y - axle.y, p.z - axle.z);
  } }).name = 'Cord in hand';
  for (const n of [7, 9, 10]) {
    street.add(WARDS, post(n, 1.88, .194, 1.69), valve, { face: turnOf(n), range: 17, change(g) {
      g.rotation.order = 'YXZ';
      g.rotation.z = off() ? 0 : .71 * STREET.swell;
    } }).name = 'Breathing valve ' + n;
  }
  const lever = post(1, -1.43, 4.172), face = turnOf(1);
  street.add(WARDS, lever, latch, { face, range: 18 }).name = 'Light selector';
  street.add(WARDS, lever, s => {
    s.tube([[-.041, .566, -.15], [.041, .566, -.15]], .044, BRASS, 8, true);
    s.box([-.026, .553, -.216], [.026, .693, -.151], BRASS);
  }, { face, range: 17, change(g) {
    place(g, post(1, -1.43 + (steady() ? .18 : -.18), 4.172), face * RAD);
  } }).name = 'Steady light';
}

export function show(street: Scenery): void {
  seats(street);
  string(street);
  linen(street);
  crew(street);
  street.add('ring-above', post(34, 0, 0), crown, { face: turnOf(34), range: 37 }).name = 'Back of the eye';
}
