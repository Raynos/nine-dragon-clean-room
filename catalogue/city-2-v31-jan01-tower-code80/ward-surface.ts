/** Optional material-only design for the exact original White Wards 4931 outward faces.
 * This is not a replacement for source aperture, light or ownership equations.
 * All distances are world metres, independent of source piece partition.
 * Candidate uv/mask is separately generated from verified exact native owner records.
 */
import { abs, atan, cos, floor, float, fract, min, max, mix, smoothstep, step, select, vec3 } from 'three/tsl';
/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
const box=(x:N,a:number,b:number,w:N):N=>smoothstep(float(a).sub(w),float(a).add(w),x).mul(smoothstep(float(b).sub(w),float(b).add(w),x).oneMinus());
/** Original source q is before the shared wall wear/lighting. Retain exact q when opacity is zero.
 * style 1 uses glazed mineral stucco, dark jade spine and ochre transfer belts;
 * style 2 uses warmer terracotta and fired blue-green structural rails.
 * There are no new panes, holes, lamps, geometry, collision or source IDs.
 */
export function wardSurface(q:N, p:N, mask:N, protectedSurface:N, distance:N, footprint:N, amount:N, style:1|2=1):{colour:N;eligible:N} {
 const u:N=atan(p.x,p.z.add(140)).mul(12/(Math.PI*2)), span=2*Math.PI*29/12;
 const safeFootprint:N=max(.02,footprint);
 const du:N=min(safeFootprint.mul(.55),.65), dy:N=du;
 const pil:N=abs(fract(u.add(.5)).sub(.5)).mul(span);
 const pier:N=smoothstep(float(.75).sub(du),float(.75).add(du),pil).oneMinus();
 const arris:N=smoothstep(float(.58).sub(du),float(.58).add(du),pil).mul(smoothstep(float(1.05).sub(du),float(1.05).add(du),pil).oneMinus());
 const tier:N=floor(p.y.div(19.2)), cl:N=floor(u.add(.5)), height:N=fract(p.y.div(19.2)).mul(19.2);
 const belt:N=box(height,0,1.65,dy), shadow:N=box(height,17.25,19.1,dy), crest:N=box(height,1.53,1.98,dy);
 const minor:N=box(fract(p.y.div(6.4)).mul(6.4),0,.38,dy);
 const a:N=fract(u.add(.5).mul(4)).mul(span/4), v:N=smoothstep(.045,du.add(.045),min(a,float(span/4).sub(a))).oneMinus();
 const h:N=fract(p.y.div(1.6)).mul(1.6), hor:N=smoothstep(.045,dy.add(.045),min(h,float(1.6).sub(h))).oneMinus();
 const thin:N=max(v,hor).mul(smoothstep(.7,.2,safeFootprint));
 const light=style===1?vec3(.60,.44,.27):vec3(.56,.41,.23);
 const dark=style===1?vec3(.055,.08,.09):vec3(.065,.07,.09);
 let field:N;
 if(style===1) {
   field=mix(vec3(.43,.33,.216),vec3(.19,.31,.285),step(.5,fract(cl.mul(.25).add(123.25))).mul(.66));
   field=field.mul(step(.5,fract(tier.div(4))).mul(.25).add(.83));
   field=mix(field,vec3(.08,.13,.15),pier.mul(.88));field=mix(field,light,arris.mul(.65));field=mix(field,vec3(.30,.15,.08),belt.mul(.92));field=mix(field,dark,shadow.mul(.91));field=mix(field,light,crest.mul(.9));
 }else {
   field=mix(vec3(.34,.13,.065),vec3(.30,.29,.25),step(.5,fract(tier.mul(.25).add(cl.mul(.125)))).mul(.86));
   field=mix(field,vec3(.09,.19,.18),pier.mul(.88));field=mix(field,light,arris.mul(.60));field=mix(field,vec3(.14,.19,.21),belt.mul(.9));field=mix(field,dark,shadow.mul(.88));field=mix(field,light,crest.mul(.92));
 }
 field=field.mul(minor.mul(.26).oneMinus()).mul(thin.mul(.15).oneMinus()).mul(cos(p.x.mul(.14).add(p.z.mul(.11)).add(p.y.mul(.08))).mul(.09).add(.91));
 const guard:N=step(protectedSurface,.000001), visible:N=smoothstep(75,125,distance);
 // Exact stock protected pixels are selected outside the colour arithmetic, including zero-mask non-target geometry.
 const eligible:N=mask.mul(guard).mul(visible), opacity:N=eligible.mul(amount);
 return {colour:select(opacity.greaterThan(0),mix(q,field,opacity.mul(.88)),q),eligible};
}
