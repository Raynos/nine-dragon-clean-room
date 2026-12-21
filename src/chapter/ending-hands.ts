// Props and contacts share the same sampled carriage transform as the actors.
// Even in a bend, knuckles hit one point on the fixed pane above the bench.
import * as T from 'three/webgpu';
import { drawn, type Rides } from '../core/rides';
import { accessKey, carbon, departureBoard, handset } from './ending-props';
import { lettering } from '../cityscape/fixtures';
import { deckSlope } from '../scene/deck';
import { HALF, WALL } from '../course/car-plan';
import type { ActorPose, Score } from '../scene/score';

type Axis = readonly [number, number, number];
const ease = (...xs: number[]) => {
  const x = Math.max(0, Math.min(1, ...xs));
  return x * x * (3 - 2 * x);
};
const GLASS = HALF.x - WALL / 2;

function pane() {
  // Finger streaks, a printed ceramic frit and a few pinpricks of rain,
  // each in its own scale. Keep the centre clear for the moving streets.
  const m = lettering(608, 544, ctx => {
    let s = 706;
    const random = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    ctx.fillStyle = 'rgba(104,165,168,.105)'; ctx.fillRect(0,0,608,544);
    for (let i = 0; i < 560; i++) {
      const x = random() * 608, y = random() * 544;
      const r = .28 + random() ** 5 * 2.1;
      ctx.strokeStyle = 'rgba(189,227,245,.19)';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + r, y + r * (random() ** 8 * 16 + .5)); ctx.stroke();
      ctx.fillStyle = 'rgba(48,84,98,.24)';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(7,23,28,.78)';
    for (let j = 0; j < 4; j++) for (let x = 0; x < 608; x += 5) {
      ctx.fillRect(x, 544 - j * 5 - 4, 4 - j * .9, 4 - j * .9);
    }
    ctx.font = 'bold 13px monospace'; ctx.fillStyle = 'rgba(233,224,180,.7)';
    ctx.fillText('九龍  ·  03      K-18', 24, 504);
  });
  m.transparent = true; m.depthWrite = false; m.side = T.DoubleSide;
  const glass = new T.Mesh(new T.PlaneGeometry(1.59, 1.36), m);
  glass.position.set(GLASS, 1.79, -1.9);
  glass.rotation.y = -Math.PI / 2;
  return glass;
}

export class EndingProps {
  readonly root = new T.Group();
  readonly glass = pane();
  readonly board = departureBoard();
  readonly radio = handset();
  readonly mic = handset(true);
  readonly seal = accessKey();
  readonly paper = carbon();
  constructor(scene: T.Scene) {
    this.root.name = 'Last car';
    this.root.add(this.glass, this.radio, this.mic, this.seal, this.paper, this.board.mesh);
    scene.add(this.root);
    this.hide();
  }
  hide(): void { this.root.visible = false; }
}

export function endingHands(t: number, score: Score, now: Map<string, ActorPose & { talk: number }>,
  props: EndingProps | null, rides: Rides, k: number): void {
  const data = score.data, train = data.aboard;
  const car = train ? rides.get(train.ride).cars[train.car] : null;
  const base = car ? drawn(car, k) : data.origin;
  const hero = now.get('courier'), ling = now.get('ling');
  if (!base || !hero || !ling) return;
  const yaw = base.yaw ?? 0, c = Math.cos(yaw), s = Math.sin(yaw);
  const grade = car ? deckSlope(car,k) : null;
  const rise = (x: number, z: number) => grade ? grade.x * (x*c + z*s) + grade.z * (z*c - x*s) : 0;
  if (train && props) {
    props.root.visible = true;
    props.root.position.set(base.x, base.y, base.z);
    props.root.rotation.y = yaw;
    props.glass.position.y = 1.79 + rise(GLASS, -1.9);
    props.glass.rotation.z = Math.atan(rise(0, 1));
  }
  const point = (x: number, y: number, z: number) =>
    ({ x: base.x + x * c + z * s, y: base.y + y + rise(x,z), z: base.z - x * s + z * c });
  const turn = ([x,y,z]: Axis): Axis => [x * c + z * s, y, -x * s + z * c];
  const palm = (x: number, y: number, z: number, fingers: Axis, back: Axis, elbow: Axis) =>
    ({ ...point(x,y,z), palm: { fingers: turn(fingers), back: turn(back) }, elbow: turn(elbow) });
  const since = (id: string) => t - score.lines.find(l => l.id === id)!.t;

  if (data.id === 'the-wheel') {
    const guide = ease(1 - since('you.train') * 1.4);
    if (guide) {
      ling.contact = {
        left: { ...palm(.315, 1.01, -.568, [-.82, -.34, -.48], [-.21, .76, -.6], [.94, -.42, -.1]), pinch: true },
        right: { ...palm(-.058, 1.044, -.544, [-.19, -.27, -.94], [-.05, .81, -.4], [-.72,-.47,.34]), pinch: true },
        weight: guide, lean: .51, bow: .07, curl: .53,
      };
      ling.gaze = point(.13, 1.015, -.57);
    }
    return;
  }
  const tenant = now.get('tenant'), boy = now.get('boy');
  const proof = tenant ? 'tenant.order' : 'ma.order';
  const reading = since(proof);
  const record = since('you.record');
  const listen = since('ling.above');
  // The red handset belongs to the Courier. The long set is the train radio.
  // Their grilles face away from the palm so the lamps are legible.
  if (props) {
    const signal = since(tenant ? 'ling.screens' : 'ling.picture');
    props.board.display(Math.min(9, Math.max(0, Math.floor(3.8 * signal) + 1)));
    props.board.mesh.position.y = 2.36 + rise(1.373,0);
    props.board.mesh.rotation.z = props.glass.rotation.z;
    props.radio.visible = record < -.46;
    props.seal.visible = !tenant && props.radio.visible;
    props.mic.visible = record < .95 && listen < -1.7;
    props.paper.visible = !!tenant;
  }
  if (tenant && boy) {
    const lift = ease((since('you.read-it') + .29) * 1.14);
    const receive = ease((since('tenant.hearing') + .42) * .84);
    const bx = (boy.pos.x - base.x) * c - (boy.pos.z - base.z) * s;
    const bz = (boy.pos.x - base.x) * s + (boy.pos.z - base.z) * c;
    const tx = (tenant.pos.x - base.x) * c - (tenant.pos.z - base.z) * s;
    const x = tx + .155 - .073 * lift, y = .937 + .207 * lift, z = 1.008 - .133 * lift;
    // Keep the two hands together as they cross the door, including the
    // acceleration at the start and the turn toward the benches.
    const holdX = tx * .342 + bx * .658, holdZ = 1.27 * .405 + bz * .595;
    if (props) {
      props.paper.position.set(x,y + rise(x,z),z);
      props.paper.rotation.set(-.27 - .48 * lift,-.23,.072);
    }
    tenant.contact = {
      right: { ...palm(x + .184,y,z + .032,[-.83,.02,-.48],[.47,.09,-.87],[.9,-.7,.13]), pinch: true },
      left: palm(holdX - (holdX + .074) * receive, 1.056 - .187 * receive, holdZ - (holdZ - 1.003) * receive,
        [-.86, .18, .34], [.04, .86, -.39], [-.5,-.75,.5]),
      weight: 1, lean: .107 + .105 * lift, curl: .48,
    };
    const help = ease(-since('ling.aerial') * 1.51 + .34);
    if (help) boy.contact = {
      right: palm(holdX - .012,1.033,holdZ + .012,[.44,.71,-.53],[-.73,.3,-.47],[-.11,-.79,.42]),
      weight: help, curl: .61,
    };
    if (reading > -.3 && since('tenant.count') < 1.13) tenant.gaze = point(x,y + .076,z);
  }

  const active = ease((-record - .31) * 1.8);
  if (active) {
    const speak = tenant ? ease((since('ling.aerial') + .37) * 1.38, (.97 - since('tenant.hearing')) * 1.41) : 0;
    const offer = tenant ? ease((since('tenant.hearing') + .16) * 1.53, (.52 - since('ling.screens')) * 1.2) : 0;
    const x = -.223 + offer * .034;
    const y = 1.089 + .16 * speak + .141 * offer;
    const z = tenant ? .732 + .149 * offer : .193;
    if (props) {
      props.radio.position.set(x,y + rise(x,z),z);
      props.radio.rotation.set(-.05,1.369 - offer * .5,.07 + .09 * offer);
    }
    const key = tenant ? 0 : ease(1 - since('ma.air') * 1.35);
    const insert = ease((t - .23) * .92);
    const sealHeight = y + .199 - .053 * insert;
    if (props && !tenant) {
      props.seal.position.set(x + .041, sealHeight + rise(x + .041, z + .021), z + .021);
      props.seal.rotation.set(.11,1.33,-.04);
    }
    ling.contact = {
      right: palm(x,y,z, [.76,.04,-.63], [-.54,.05,-.65], [-.86,-.47,.28]),
      weight: active, lean: .129 + .31 * offer, curl: .78,
    };
    if (key) {
      ling.contact.left = { ...palm(x + .033 - (1-key)*.139, sealHeight + .007 - (1-key)*.063, z + .015,
        [.68,-.38,-.63], [.29,.9,.42], [-.72,-.45,-.21]), pinch: true };
      ling.gaze = point(x + .041,sealHeight,z + .021);
    }
  }
  const voice = ease((since(tenant ? 'you.read-it' : 'you.read') + .79) * 1.19, (.91 - reading) * 1.23);
  const end = ease((record + .62) * 1.4, (1.16 - record) * 1.4);
  const mic = ease((1.15 - record) * 1.3, (-1.21 - listen) * 1.8);
  if (mic) {
    const up = Math.max(voice,end);
    const x = -.064 + .086 * up + .257 * end, y = .985 + .378 * up, z = -.363 + .072 * up;
    if (props) {
      props.mic.position.set(x,y + rise(x,z),z);
      props.mic.rotation.set(-.14,.39,-.09 - .23 * up);
    }
    hero.contact = {
      right: palm(x,y,z, [.88,.05,-.46], [.24,.08,.83], [-.82,-.52,-.22]),
      weight: mic, lean: .078 * up, curl: .71,
    };
  }

  const cue = since('you.two-taps');
  const hand = ease((cue + 2.55) * 1.7, (.08 - cue) * 1.49);
  if (hand) {
    const tap = (time: number) => Math.exp(-((cue + time) ** 2) / .0037);
    const hit = tap(1.66) + tap(1.36);
    hero.contact = {
      right: palm(GLASS - .123 + .071 * hit, 1.397 + .018 * hit, -2.03,
        [.51, .79, -.19], [.79, -.57, .26], [-.22, -.83, .82]),
      weight: hand, lean: .29 + .091 * hit, bow: .09, curl: .84,
    };
    hero.gaze = point(GLASS, 1.415, -2.03);
  }
}
