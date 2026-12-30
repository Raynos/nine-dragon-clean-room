// The keeper lends him one rubber glove. Use his actual hand and the
// same pinching pose as in the street. The whole grip is rigid against
// the tweezers, so it only needs skinning once, when the table is made.
import { Vector3, type Object3D } from 'three/webgpu';
import { Pose, Solver } from '../../hero/anim/pose';
import { buildHand, makeBody } from '../../hero/body';
import { Geo, MAT } from '../../hero/geo';
import { HIM } from '../../hero/him';
import { resolveParams } from '../../hero/params';
import { basis, buildRig, HAND } from '../../hero/skeleton';
import type { Shape } from '../../look/parts/shape';
import { dye, p as finish, plain } from '../../look/things/make';

export function printGlove(s: Shape): void {
  const p = resolveParams(HIM.params,HIM.seed), rig = buildRig(p,HIM.outfit.boots.sole,true);
  const body = makeBody(rig,p,1), solver = new Solver(rig), pose = new Pose();
  const rubber = [.095,.070,.035] as const, g = new Geo();
  buildHand(g,body,'R',MAT.leather,rubber);
  pose.handR.curl = .45;
  pose.handR.pinch = .78;
  pose.handR.shape[1] = .17;
  pose.handR.shape[2] = .14;
  pose.handR.shape[3] = .21;
  solver.solve(pose);
  const wp = rig.restPos.map(v => v.clone()), wq = rig.restQ.map(q => q.clone());
  for (let f = 0; f < 5; f++) for (let k = 0; k < 3; k++) {
    const i = rig.finger('R',f,k), up = rig.parent[i];
    wp[i].copy(rig.localPos[i]).applyQuaternion(wq[up]).add(wp[up]);
    wq[i].copy(wq[up]).multiply(solver.localQ[i]);
  }
  const wrist = rig.id.handR;
  const pad = (f: number): Vector3 => {
    const j = rig.finger('R',f,2);
    return new Vector3(0,.58*HAND.len[f][2]*rig.m.hand/.189,0).applyQuaternion(wq[j]).add(wp[j]);
  };
  const thumb = pad(0), index = pad(1), centre = thumb.clone().lerp(index,.5);
  // The pads oppose one another across the spring steel. Aim the wrist
  // back past his right shoulder without rolling the pinch up the strip.
  const clamp = basis(thumb.sub(index),wp[wrist].clone().sub(centre));
  const turn = basis(new Vector3(.56,.58,-.60),new Vector3(.126,.005,.175)).multiply(clamp.invert());
  const grip = new Vector3(0,.098,.154);
  const offset = centre.applyQuaternion(turn).negate().add(grip);
  const rotation = wq.map((q,i) => turn.clone().multiply(q).multiply(rig.restQ[i].clone().invert()));
  const shift = wp.map((v,i) => v.clone().applyQuaternion(turn).add(offset)
    .sub(rig.restPos[i].clone().applyQuaternion(rotation[i])));
  const at = new Vector3(), normal = new Vector3(), v = new Vector3();
  const base = s.points;
  // The four narrow valleys between fingers need local occlusion at
  // this distance. Shade once from the posed knuckles and pads.
  const samples = [];
  for (let f = 0; f < 5; f++) for (let k = 0; k < 3; k++) {
    const i = rig.finger('R',f,k);
    const a = wp[i], b = k < 2 ? wp[rig.finger('R',f,k+1)] : pad(f);
    for (const t of [.15,.58,.92]) samples.push({
      point: a.clone().lerp(b,t).applyQuaternion(turn).add(offset),
      radius: HAND.rad[f], f,
    });
  }
  const finger = rig.names.map((_name,i) => {
    for (let f = 0; f < 5; f++) for (let k = 0; k < 3; k++) if (rig.finger('R',f,k) === i) return f;
    return -1;
  });
  for (let i = 0; i < g.verts; i++) {
    at.set(0,0,0);
    normal.set(0,0,0);
    for (let j = i*4; j < i*4+4; j++) {
      const w = g.sw[j], b = g.si[j];
      if (!w) continue;
      at.addScaledVector(v.fromArray(g.pos,i*3).applyQuaternion(rotation[b]).add(shift[b]), w);
      normal.addScaledVector(v.fromArray(g.nrm,i*3).applyQuaternion(rotation[b]), w);
    }
    const c = i*4, wet = Math.min(1, Math.max(.24, 1 - at.distanceTo(grip)*6));
    normal.normalize();
    const own = finger[g.si[c]];
    let shadow = 0;
    for (const { point, radius, f } of samples) {
      if (own === f) continue;
      v.copy(point).sub(at);
      const d = v.length();
      if (d > radius+.012) continue;
      const facing = Math.max(0,v.dot(normal)+.006) / (d+.006);
      shadow = Math.max(shadow, facing*(1-Math.max(0,d-radius)/.012));
    }
    const tone = (1-.79*shadow)*g.col[c+3];
    const colour = finish('concrete-plain',[g.col[c]*4.8,g.col[c+1]*5,g.col[c+2]*5.6],{wet});
    s.point(at.toArray(),normal.toArray(),g.uv[2*i]*3.2,g.uv[2*i+1]*22,dye(colour,tone));
  }
  for (let i = 0; i < g.idx.length; i+=3) s.tri(base + g.idx[i],base + g.idx[i+1],base + g.idx[i+2]);

  // A rolled rim and compression folds where it grips his cuff.
  const rim = plain(rubber,{wet:.18});
  const rings = [
    [-.014,.031,.020,.8], [-.008,.034,.023,.95], [-.005,.034,.023,.95],
    [0,.032,.021,.69], [.006,.034,.022,1], [.011,.033,.021,.84],
    [.021,.035,.025,.91], [.044,.037,.031,1], [.063,.04,.033,.83],
    [.066,.044,.037,.96], [.069,.044,.037,1.1], [.073,.04,.034,.71],
    [.076,.042,.035,.4], [.114,.045,.039,.38], [.35,.06,.052,.39],
  ];
  const rotationW = turn.clone().multiply(wq[wrist]);
  const origin = wp[wrist].clone().applyQuaternion(turn).add(offset);
  const n = 20;
  for (const [row,[dist,x,z,k]] of rings.entries()) for (let i = 0; i <= n; i++) {
    const a = Math.PI * 2 * i / n, u = Math.cos(a), w = Math.sin(a);
    const bias = Math.sin(3*a+dist*42)*.0018;
    at.set(u*x,-dist+bias,w*z).applyQuaternion(rotationW).add(origin);
    normal.set(u/x,0,w/z).normalize().applyQuaternion(rotationW);
    const index = s.point(at.toArray(),normal.toArray(),a*.033,dist,dye(rim,k));
    if (row && i) {
      s.tri(index-n-2,index-n-1,index);
      s.tri(index-n-2,index,index-1);
    }
  }
}

// Swivel around the pinch point. His wrist comes from his right side,
// clear of the image while his fingers close the spring.
const away = new Vector3();
export function gripEdge(paper: Object3D, tongs: Object3D, glove: Object3D | undefined, x: number, z: number): void {
  tongs.quaternion.copy(paper.quaternion);
  tongs.rotateY(.46);
  tongs.position.set(x,0,z).applyQuaternion(paper.quaternion).add(paper.position);
  tongs.position.add(away.set(0,0,-.065).applyQuaternion(tongs.quaternion));
  if (glove) {
    glove.quaternion.copy(tongs.quaternion);
    glove.position.copy(tongs.position);
  }
}
