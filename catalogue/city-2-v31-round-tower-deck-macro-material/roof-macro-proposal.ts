/**
 * Optional FAR-only pigment refinement, not integrated. Do not attach to stock
 * near material or to a cell whose exact admitted owner/corners failed.
 * 1 Float32 vertex attribute (roofMacro) for every FAR vertex; 1 only at the
 * four exact eligible top corners; 0 everywhere else. No extra triangles/draw.
 * This TSL graph is source-only (not compiled on GPU).
 */
import { attribute, clamp, float, fract, fwidth, max, min, mix, normalWorldGeometry, positionWorld, sin, cos, smoothstep, step, vec3, atan } from 'three/tsl';

export function roofMacroColour(original: any): any {
  const p=positionWorld, dx=p.x.sub(120), dz=p.z.sub(140);
  const r=dx.mul(dx).add(dz.mul(dz)).sqrt(),ang=atan(dz,dx),arc=ang.mul(34.55);
  // Derivative-aware large-scale pigment. AA is metres across one fragment,
  // not a screen-coordinate repeated texture. Joints retire smoothly when
  // they become subpixel; broad patch/drainage fields remain.
  const foot=max(fwidth(p.x),fwidth(p.z));
  const macro=float(.50).add(sin(dx.mul(.21).add(dz.mul(.14))).mul(.25)).add(sin(dx.mul(.08).sub(dz.mul(.25)).add(.6)).mul(.15)).add(cos(dx.mul(.37).add(dz.mul(.23))).mul(.10));
  const patch=smoothstep(.63,.89,macro).mul(sin(ang.mul(6).add(r.mul(.45))).mul(.5).add(.5));
  const repair=smoothstep(.75,.96,float(.5).add(sin(ang.mul(10).add(r.mul(.61))).mul(.25)).add(cos(ang.mul(25).sub(r.mul(.28))).mul(.25)));
  const fade=smoothstep(.45,2.20,foot).oneMinus(),aa=max(.055,min(foot.mul(.72),1));
  const dist=(v:any,period:number)=>fract(v.div(period).add(.5)).sub(.5).abs().mul(period);
  const ring=smoothstep(.07,aa.add(.07),dist(r.sub(25),5.5)).oneMinus().mul(fade);
  const cross=smoothstep(.06,aa.add(.06),dist(arc,2*Math.PI*34.55/32)).oneMinus().mul(fade);
  const seams=max(ring,cross.mul(.72));
  const gutter=smoothstep(38.7,40.2,r).mul(smoothstep(43.3,45.2,r).oneMinus()),wet=smoothstep(.43,.80,macro).mul(gutter);
  const inner=smoothstep(22.9,24.4,r).mul(smoothstep(27,28,r).oneMinus());
  const tone=clamp(float(1.035).add(macro.sub(.5).mul(.17)).sub(patch.mul(.24)).sub(repair.mul(.23)).sub(seams.mul(.40)).sub(gutter.mul(.26)).sub(wet.mul(.11)).sub(inner.mul(.08)),.52,1.18);
  const pigment=vec3(tone.mul(float(1.075).sub(wet.mul(.045))),tone.mul(float(1.015).sub(wet.mul(.04))),tone.mul(float(.935).add(wet.mul(.015))));
  // Explicit source-derived vertex-face marker AND upward normal. No global
  // colour/tint heuristic, no synthetic aperture, glow, displacement or alpha.
  const face=step(.5,attribute('roofMacro','float')).mul(step(.985,normalWorldGeometry.y));
  return mix(original,original.mul(pigment),face);
}
