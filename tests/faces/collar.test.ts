// Nobody stands on a long neck: the collar is high at the nape and low under the chin, and a finished head sits down on it.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three/webgpu';
import { expect, test } from 'vitest';
import type { HeadFile } from '../../src/faces/file';
import { chainsOf, LOOKS, neck } from '../../src/faces/person';
import { Ground, Sway } from '../../src/faces/sway';
import { dye, neckTone, shoulders, sits, sizeOn } from '../../src/faces/worn';
import { LUK } from '../../src/foes/bosses/bodies';
import type { GangRole } from '../../src/hero/gang';
import { MAT } from '../../src/hero/geo';
import { create, type CreateOptions } from '../../src/hero/hero';
import { FONG } from '../../src/one/folk';
import { FEI, RAIL_KING, SOUP } from '../../src/one/m2/folk';
import { ROLES } from '../../src/one/m3/folk';

test('a braid follows the same sewn faces on a scaled coat without touching the shared body geometry', () => {
  const coat = new THREE.Mesh(new THREE.BoxGeometry(.17, .23, .075)); coat.name = 'gear';
  coat.geometry.translate(0, -.18, 0);
  const positions = coat.geometry.attributes.position.array.slice(), place = new THREE.Vector3(.021, .012, -.003);
  const sheet = shoulders({ meshes: [coat] }, place, .93);
  const mesh = sheet[0]; mesh.rotation.z = .13; mesh.updateMatrix();
  const back = Ground.behind(sheet, .01), front = Ground.before(sheet, .01);
  const baked = new THREE.Mesh(mesh.geometry.clone().applyMatrix4(mesh.matrix));
  expect(back.high).toEqual(Ground.behind([baked], .01).high);
  expect(front.high).toEqual(Ground.before([baked], .01).high);
  expect(back.high.some(y => y > 0)).toBe(true);
  expect(front.high.some(y => y > 0)).toBe(true);
  expect(coat.geometry.attributes.position.array).toEqual(positions);
});

const WHO: [string, GangRole][] = [['fei', FEI], ['rail-king', RAIL_KING], ['fishmonger', SOUP], ['carrier', ROLES.mother], ['watchman', ROLES.big]];
test.each(WHO)('%s: a short neck over a collar that covers the nape', (name, role) => {
  const body = create(role.params, role.seed, 'npc', { outfit: { ...role.outfit, held: null, hat: null } }), { rig } = body, s = rig.m.H / 1.75, p = new THREE.Vector3();
  const { eyes, lips } = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../src/faces/heads', name, 'head.json')).toString()) as HeadFile;
  let front = -9, nape = -9;
  for (const mesh of body.meshes as THREE.Mesh[]) {
    if (mesh.name === 'head' || mesh.name === 'eyeShade') continue; const at = mesh.geometry.attributes.position;
    for (let i = 0; i < at.count; i++) {
      p.fromBufferAttribute(at, i); if (p.y < rig.m.shY || Math.hypot(p.x, p.z + 0.02) > 0.12 * s) continue;
      const round = Math.abs(Math.atan2(p.x, p.z + 0.02)); if (round < 0.45) front = Math.max(front, p.y); else if (round > 2.7) nape = Math.max(nape, p.y);
    }
  }
  const chin = rig.restPos[rig.id.eyeL].y + sizeOn(body, name) * (lips.chin[1] / 1000 - (eyes[0][1] + eyes[1][1]) / 2000), over = (chin - sits(body, chin) - front) / s;
  expect(nape - front).toBeGreaterThan(0.02 * s);
  expect(over).toBeGreaterThan(0.01); // (or the jaw goes through the cloth as he nods)
  expect(over).toBeLessThan(0.034);
});

test.each<[string, GangRole & Pick<CreateOptions, 'fittings'>]>([['a man in sleeves', FEI], ['bare arms', RAIL_KING], ['bare chest, skin in his clothes too', LUK]])('%s: his hands and arms have the colour of his painted neck, and his coat keeps its own', (_, role) => {
  const body = create(role.params, role.seed, 'npc', { outfit: role.outfit, fittings: role.fittings }), { skin } = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../src/faces/heads/rail-king/head.json')).toString()) as HeadFile;
  const colours = (): number[][] => (body.meshes as THREE.Mesh[]).filter((m) => m.name !== 'head').map((m) => [...m.geometry.attributes.color.array]), tone = neckTone(skin, LOOKS['rail-king'].sun)!, before = colours();
  dye(body, tone); const after = colours(); let bare = 0;
  (body.meshes as THREE.Mesh[]).filter((m) => m.name !== 'head').forEach((m, k) => {
    // (skin is shaded and has redder places: what counts is that most of it, in every mesh, has the neck's own mixture of red, green and blue)
    const { mat } = m.geometry.attributes, mix: number[][] = [[], []]; let wrong = 0;
    for (let v = 0; v < mat.count; v++) {
      const at = (i: number): number => after[k][v * 4 + i];
      if (mat.getX(v) === MAT.skin) { bare++; for (const i of [1, 2]) mix[i - 1].push(at(i) / tone[i] / (at(0) / tone[0])); } else for (let i = 0; i < 3; i++) if (at(i) !== before[k][v * 4 + i]) wrong++;
    }
    expect(wrong, `${m.name}: cloth`).toBe(0);
    for (const all of mix) if (all.length) expect(all.sort((a, b) => a - b)[all.length >> 1], `${m.name}: skin`).toBeCloseTo(1, 2);
  });
  expect(bare).toBeGreaterThan(200);
});

test('Mrs Fong\'s plait goes over her collar and forward, not down inside the coat', () => {
  const body = create(FONG.params, FONG.seed, 'npc', { outfit: { ...FONG.outfit, held: null, hat: null } }), { rig } = body, skull = new THREE.Matrix4();
  const file = JSON.parse(readFileSync(resolve(import.meta.dirname, '../../src/faces/heads/mrs-fong/head.json')).toString()) as HeadFile, { eyes, lips } = file;
  const place = rig.restPos[rig.id.eyeL].clone().add(rig.restPos[rig.id.eyeR]).multiplyScalar(0.5).sub(new THREE.Vector3(0, (eyes[0][1] + eyes[1][1]) / 2000, (eyes[0][2] + eyes[1][2]) / 2000)); place.y -= sits(body, place.y + lips.chin[1] / 1000);
  const cloth = shoulders(body, place), back = Ground.behind(cloth, 0.006), sway = new Sway(chainsOf(file), Ground.under(cloth, 0.01), back, Ground.before(cloth, 0.01));
  neck(file, 0, 0, skull); sway.settle(skull); const joints = sway.places()[0];
  // (what lies behind the cloth is lifted by the field of the back: a joint that is moved much lies inside)
  for (const i of [1, 2, 3]) { const p = joints[i].clone(); back.push(p, 0.001); expect(p.distanceTo(joints[i]), `joint ${i}`).toBeLessThan(0.004); }
  expect(joints[joints.length - 1].z).toBeGreaterThan(0.02);
});

test('a strong man of two metres is a man: no wider than 74 cm in his coat, and his head grows with him', () => {
  const body = create(ROLES.big.params, ROLES.big.seed, 'npc', { outfit: ROLES.big.outfit }), { rig } = body;
  expect(rig.m.sw * 2 + 4 * 0.066).toBeLessThan(0.74); expect(rig.m.sw * 2).toBeGreaterThan(0.44); expect(sizeOn(body, 'watchman')).toBeGreaterThan(1.05);
});
