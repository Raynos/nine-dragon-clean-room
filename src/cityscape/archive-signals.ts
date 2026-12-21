// Playback instruments and working position lamps. A short pulse pair
// and a long bar mark the two sounds. The brass plate names the floor.
import * as THREE from 'three/webgpu';
import type { Archive } from '../chapter/archive';
import { Geo, S, V3 } from '../look/geo';
import { abs, attribute, float, step, uniform } from '../look/tsl';
import { ARCHIVE as A } from '../places/stack/archive';
import { DRIVES, TAPES } from '../places/stack/archive-fittings';
import { AMBER, BOTH, CIRCLE, JADE, LINEN, OXIDE, STEEL, TIMBER } from './hoist';
import { legends } from './plates';

const PI = Math.PI, BRASS = 0xb88946, INK = 0x172328, MINT = 0x6b9785, PAPER = 0xe8ddc1;
export type ArchiveState = Archive['state'];

export function pilotLamps() {
  const m = new THREE.MeshBasicNodeMaterial(), c = attribute('aCol', 'vec4');
  const is = (id: number) => float(1).sub(step(.37, abs(c.w.sub(id))));
  const channels = Array.from({length: 16}, () => uniform(0));
  m.name = 'Archive • relay bank and playback meters';
  m.colorNode = c.rgb.mul(channels.reduce((v, n, i) => v.add(n.mul(is(i))), float(.027)));
  function update(s: ArchiveState | null | undefined, seconds: number) {
    const phase = s?.phase ?? 'idle', signal = .656 + .34 * Math.sin(seconds * 5.149), out = s?.lift ? 1 : 0;
    const play = s?.clue !== null && phase === 'pair', tone = (seconds * 1.1) % 1;
    const taps = tone < .147 || (tone > .251 && tone < .438), chime = tone < .69;
    const values = [
      1, 1 - out, out, phase === 'pair' && !play || phase === 'complete' ? signal : 0,
      phase === 'pump' && !s?.crank ? signal : s?.crank ? 1 : 0,
      phase === 'pump' && s?.crank ? signal : s?.water !== 'flooded' ? .537 : 0,
      phase === 'open' && s?.progress === 1 ? signal : s?.route === 'quiet' ? .433 : 0,
      phase === 'open' && s?.progress === 1 ? signal : phase === 'fight' ? 1 : 0,
      phase === 'records' ? signal : phase === 'return' || s?.lift ? .39 : 0,
      play && s?.clue?.floor === 2 ? 1 : 0, play && s?.clue?.floor === 4 ? 1 : 0,
      play && s?.clue?.echo === 'Two short taps' && taps ? 1 : 0,
      play && s?.clue?.echo === 'One long chime' && chime ? 1 : 0,
      ...[1, 2, 3].map(i => (s?.pairs ?? 0) >= i ? 1 : 0),
    ];
    for (let i = 0; i < channels.length; i++) channels[i].value = values[i];
  }
  return { m, update };
}

function tape(g: Geo, x: number, y: number, z: number, big: boolean) {
  g.at(x, y, z);
  g.hex(INK).box(1.281, .674, .129);
  for (const s of BOTH) {
    g.hex(TIMBER).box(.081, .681, .169, s * .621);
    g.hex(STEEL).cyl(.259, .251, .043, 17, s * .337, .016, .067, 'z');
    g.hex(big ? AMBER : LINEN).cyl(.236, .236, .041, 17, s * .337, .016, .114, 'z');
    g.hex(INK).cyl(.072, .072, .068, 9, s * .337, .016, .114, 'z');
    for (let j = 0; j < 3; j++) {
      const a = j * CIRCLE / 3 - s * .15;
      g.hex(INK).cyl(.051, .055, .023, 7, s * .337 + .136 * Math.cos(a), .016 + .136 * Math.sin(a), .145, 'z');
    }
  }
  g.hex(0x854736).tube([V3(-.544, -.113, .107), V3(-.353, -.289, .107),
    V3(.341, -.289, .107), V3(.543, -.121, .107)], .022, 5);
  g.hex(BRASS).box(.108, .099, .136, 0, -.256, .081);
  g.pop();
}

export function consoleBank(group: THREE.Group, g: Geo, lamp: Geo, phone: boolean) {
  const plates: Parameters<typeof legends>[1] = [];
  TAPES.forEach(({x, y, z, yaw}, i) => {
    const speaker = i === 4, d = Math.cos(yaw), paint = speaker ? OXIDE : i < 2 ? JADE : 0x38546b;
    g.at(x, y, z, yaw); lamp.at(x, y, z, yaw);
    g.hex(STEEL).post(1.417, .161, .667);
    g.hex(paint).post(1.432, 1.568, .586, 0, .142, -.036);
    g.hex(BRASS).box(1.471, .067, .674, 0, 1.72);
    g.hex(INK).box(1.139, .442, .052, 0, .44, .252);
    for (let j = 0; j < 6; j++) g.hex(STEEL).box(1.121, .027, .08, 0, .268 + j * .064, .276);
    tape(g, 0, 1.104, .233, speaker);
    g.hex(LINEN).box(1.316, .145, .116, 0, 1.519, .263);
    for (let j = 0; j < 6; j++) g.hex(j === 4 ? OXIDE : STEEL).box(.114, .082, .047, -.493 + j * .151, 1.512, .344);
    g.hex(BRASS).cyl(.067, .059, .087, 8, .488, 1.507, .313, 'z');
    for (const s of BOTH) {
      g.hex(STEEL).post(.059, .692, .066, s * .608, 1.722, -.07);
      if (speaker) {
        lamp.surf(s === 1 ? 10 : 9).color(.071, 2.48, 1.72).box(.479, .093, .061, s * .409, 1.813, .226);
        plates.push([s > 0 ? '四樓' : '二樓', s > 0 ? 'Floor 4' : 'Floor 2', x + s * .411, y + 1.981, z + .239, .731, yaw, 'ink']);
      }
    }
    if (speaker) {
      for (const s of BOTH) lamp.surf(11).color(2.467, .972, .293).box(.16, .094, .074, -.408 + s * .139, 2.174, .232);
      lamp.surf(12).color(2.467, .972, .293).box(.502, .094, .074, .411, 2.174, .232);
      for (const [j, id] of ([13,14,15] as const).entries()) lamp.surf(id).color(.148, 1.987, 1.639).sphere(.063, (j - 1) * .192, .758, .309, 7, 4);
      lamp.surf(3).color(2.87, 1.744, .331).box(1.23, .057, .093, 0, .666, .323);
      g.hex(INK).box(1.732, .508, .176, 0, 1.998, .128);
      g.hex(OXIDE).box(2.302, .629, .212, 0, 2.603, -.026);
      plates.push(['試聽', 'Listen', x, y + 2.603, z + .094, 2.271, yaw, 'wine']);
    } else {
      const taps = i % 2 === 0, floor = i < 2 ? 2 : 4;
      lamp.surf(0).color(1.993, 1.195, .421);
      if (taps) for (const s of BOTH) lamp.box(.196, .103, .084, s * .169, 1.847, .142);
      else lamp.box(.602, .103, .084, 0, 1.847, .142);
      g.hex(INK).box(2.423, .786, .191, 0, 2.145);
      plates.push([floor === 2 ? '二樓' : '四樓', taps ? 'Two short taps' : 'One long chime',
        x, y + 2.212, z + d * .108, 2.373, yaw, floor === 2 ? 'jade' : 'ink']);
    }
    if (!phone) {
      g.hex(DARK_CABLE).tube([V3(-.58,.28,-.18), V3(-.68,.057,-.39), V3(-.571,.033,-.884),
        V3(.146,.041,-1.073), V3(.422,.063,-2.751)], .034, 6);
    }
    g.pop(); lamp.pop();
  });
  legends(group, plates);
}

const DARK_CABLE = 0x263034;
export function switches(group: THREE.Group, g: Geo, lamp: Geo, paint: THREE.Material) {
  const plates: Parameters<typeof legends>[1] = [];
  const titles = [['水閘','Transfer'], ['手搖','Return crank'], ['斷電','Isolate'], ['啟動','Wake drone'], ['名冊','Ledger']];
  const wheels: THREE.Mesh[] = [];
  DRIVES.forEach(({x, y, z, yaw}, i) => {
    const colour = [JADE, AMBER, JADE, OXIDE, 0x48607c][i];
    g.at(x,y,z,yaw); lamp.at(x,y,z,yaw);
    g.hex(STEEL).post(.741, .139, .483);
    g.hex(colour).post(.674, 1.211, .441, 0, .137);
    g.hex(BRASS).box(.708, .049, .462, 0, 1.322);
    g.hex(INK).box(.591, .627, .077, 0, .876, .218);
    g.hex(INK).box(.938, .261, .085, 0, .384, .201);
    plates.push([titles[i][0],titles[i][1], x + Math.sin(yaw) * .26, y + .384,
      z + Math.cos(yaw) * .26, .91, yaw, i === 3 ? 'wine' : i === 4 ? 'ink' : i === 1 ? 'gold' : 'jade']);
    lamp.surf(([5,4,6,7,8] as const)[i]).color(...(i === 3 ? [3.14, .222, .071] :
      i === 1 ? [2.792, 1.625, .296] : [.257, 2.597, 1.679]) as [number,number,number]);
    lamp.box(.571, .072, .085, 0, 1.238, .218);
    if (i < 2) {
      const a = new Geo(), w = i === 0;
      a.hex(w ? OXIDE : AMBER).cyl(.081, .081, .168, 9, 0, 0, -.123, 'z');
      if (w) a.tube(Array.from({length: 17}, (_, j) => V3(.222 * Math.cos(j * PI / 8), .222 * Math.sin(j * PI / 8), 0)), .031, 6);
      for (let j = 0; j < (w ? 3 : 1); j++) a.at(0, 0, 0, 0, 0, j * CIRCLE / 3).post(.051, .234, .052).pop();
      a.hex(LINEN).cyl(.044, .047, .132, 7, 0, .213, .008, 'z');
      const mesh = new THREE.Mesh(a.build(), paint);
      mesh.position.set(x + Math.sin(yaw) * .353, y + .886, z + Math.cos(yaw) * .353);
      mesh.rotation.order = 'YXZ';
      mesh.rotation.y = yaw;
      group.add(mesh);
      wheels.push(mesh);
    } else if (i === 4) {
      for (const s of BOTH) {
        g.at(s * .153, 1.393, .047, 0, 0, s * .174);
        g.hex(TIMBER).box(.324, .047, .41);
        g.hex(PAPER).box(.304, .037, .391, 0, .036);
        for (let j = -3; j < 4; j++) g.hex(STEEL).box(.237, .005, .006, 0, .056, j * .043);
        g.pop();
      }
      g.hex(AMBER).box(.401, .312, .061, 0, .877, .259);
      g.hex(STEEL).box(.309, .056, .055, 0, .916, .294);
    } else {
      g.hex(BRASS).cyl(.178, .161, .083, 11, 0, .866, .245, 'z');
      lamp.cyl(.139, .116, .043, 11, 0, .866, .324, 'z');
    }
    g.pop(); lamp.pop();
  });
  legends(group, plates);
  const hidden = new Geo();
  hidden.at(A.echo.x, A.echo.y + .115, A.echo.z - .266, -.285, -PI / 2);
  hidden.hex(INK).box(.612, .381, .183);
  hidden.surf(S.emissive).color(.175, 1.344, 1.309).box(.518, .311, .059, 0, 0, .089);
  for (const s of BOTH) hidden.surf(S.concrete).hex(INK).cyl(.072, .072, .058, 8, .142 * s, .023, .115, 'z');
  hidden.pop();
  const cassette = new THREE.Mesh(hidden.build(), paint);
  group.add(cassette);
  return { wheels, cassette };
}
