// North lies along -z. The survey starts beyond the last harbour lots.
// Its outer islands come closer together in the more compact game world.
import * as THREE from 'three/webgpu';
import { bytesOf } from '../../../core/base64';
import survey from './profiles.json';
import { gaps } from './gap';
import type { relays } from './relay';

export function rangeGeometry(phone: boolean, works?: typeof relays): THREE.BufferGeometry {
  const hop = phone ? 2 : 1, around = survey.width/hop;
  const rings = (survey.metres.length-1)/hop + 1;
  const field = bytesOf(survey.relief);
  const n = around * rings;
  const xyz = new Float32Array(n*3);
  const normal = new Int8Array(n*3);
  const rows = new Float32Array(rings);
  const x = new Float32Array(around), z = new Float32Array(around);
  for (let i = 0; i < around; i++) {
    // Fit the western islands into the sunset window between the
    // pillars. The small change of scale fades out before the north.
    const angle = i * 2 * Math.PI / around;
    const a = angle + .247*Math.exp(-(((angle-4.41)/.54)**2));
    x[i] = Math.sin(a); z[i] = -Math.cos(a);
  }
  for (let j = 0; j < rings; j++) {
    const metres = survey.metres[j * hop];
    const radius = rows[j] = 2610 + 3160*Math.log1p((metres-1170)/5800);
    for (let i = 0; i < around; i++) {
      const k = (j*around+i)*3;
      // Drop sea clutter and the low roofs of the actual Kowloon.
      const at = (j*survey.width+i)*hop;
      const sample = phone && j+1 < rings ? Math.max(field[at],field[at+1],field[at+survey.width],field[at+survey.width+1]) : field[at];
      xyz[k] = radius*x[i];
      xyz[k+1] = Math.max(0, sample*survey.quantum*1.15-29) * Math.min(1, j*hop/3);
      xyz[k+2] = radius*z[i];
    }
  }
  const marks = works?.(xyz,around,phone), added = marks ? marks.points.length/3 : 0;
  const index = new (n+added>65535 ? Uint32Array : Uint16Array)((rings-1)*around*6 + (marks?.indices ?? 0));
  let count = 0;
  // Inner slopes cover the valley behind. Keep the far plane clean for
  // the roofs, distant traffic and water painted on the same horizon.
  const angleScale = new Float32Array(around);
  for (let i = 0; i < around; i++) {
    const left = (i+around-1)%around, right = (i+1)%around;
    angleScale[i] = 1/Math.hypot(x[right]-x[left],z[right]-z[left]);
  }
  for (let j = rings-1; j >= 0; j--) {
    const below = Math.max(0,j-1), above = Math.min(rings-1,j+1);
    const dn = 1/(rows[above]-rows[below]);
    for (let i = 0; i < around; i++) {
      const left = (i+around-1)%around, right = (i+1)%around;
      const a = j*around+i, b = j*around+right, c = a+around, d = b+around;
      const rise = (xyz[(above*around+i)*3+1]-xyz[(below*around+i)*3+1])*dn;
      const da = angleScale[i]/rows[j];
      const across = (xyz[b*3+1]-xyz[(j*around+left)*3+1])*da;
      const up = 127/Math.sqrt(1+rise*rise+across*across);
      normal[a*3] = Math.round(up*(z[i]*across-x[i]*rise));
      normal[a*3+1] = Math.round(up);
      normal[a*3+2] = Math.round(up*(-x[i]*across-z[i]*rise));
      if (j+1===rings || !(xyz[a*3+1] || xyz[b*3+1] || xyz[c*3+1] || xyz[d*3+1])) continue;
      // Join across the gentler diagonal so spurs do not run in
      // one direction simply because of the order of the samples.
      if (Math.abs(xyz[a*3+1]-xyz[d*3+1]) < Math.abs(xyz[b*3+1]-xyz[c*3+1])) {
        index[count++] = a; index[count++] = b; index[count++] = d;
        index[count++] = a; index[count++] = d; index[count++] = c;
      } else {
        index[count++] = a; index[count++] = b; index[count++] = c;
        index[count++] = c; index[count++] = b; index[count++] = d;
      }
    }
    // Draw this crest's masts before the nearer terrain covers them.
    const faces = marks?.strips.get(j);
    if (faces) { index.set(faces,count); count += faces.length; }
  }
  const g = new THREE.BufferGeometry();
  const sky = gaps(xyz,around);
  let points = xyz, slopes = normal, colour = sky;
  if (marks) {
    points = new Float32Array(3*(n+added)); points.set(xyz); points.set(marks.points,xyz.length);
    slopes = new Int8Array(points.length); slopes.set(normal);
    // The height field always faces up. A downward normal identifies
    // a mast, whose four bytes carry surface colour and lamp intensity.
    for (let i=n; i<n+added; i++) slopes[3*i+1] = -127;
    colour = new Uint8Array(4*(n+added)); colour.set(sky); colour.set(marks.paint,sky.length);
  }
  g.setAttribute('position', new THREE.BufferAttribute(points, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(slopes, 3, true));
  g.setAttribute('aHorizon', new THREE.BufferAttribute(colour, 4, true));
  g.setIndex(new THREE.BufferAttribute(index.subarray(0,count), 1));
  return g;
}
