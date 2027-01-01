import {model} from './models.mjs';
/** Candidate ONLY; caller obtains match from current active post-undress source
 * and its archived Front. Caller must also opt in to a new far-only draw lifecycle
 * and reserve its slot before GPU retirement; this function DOES NOT integrate
 * or redefine any existing collision/game state, painter, source box or near mesh.
 */
const same=(a,b,tol=1e-5)=>Array.isArray(a)&&a.length===b.length&&a.every((v,i)=>Number.isFinite(v)&&Math.abs(v-b[i])<tol);
export function mountAssembly(shape,p,m){
 if(!m||!m.far||!m.phone||String(m.piece)!==String(p.piece)||m.activeIndex!==p.activeIndex||
  String(m.group)!==String(p.group)||m.row!==p.row||m.cell!==p.cell||m.front!==p.front||m.seed!==p.sourceSeed||
  !same(m.center,p.sourceCenter)||!same(m.half,p.sourceHalf)||!same(m.faceAt,p.faceAt)||!Number.isFinite(m.turn)||Math.abs(m.turn-p.turn)>1e-5||!Number.isFinite(m.faceWidth)||!Number.isFinite(m.faceHeight))return false;
 const f=p.rect,w=f[2]-f[0],h=f[3]-f[1],x=p.turn*Math.PI/180,at=[m.faceAt[0]+f[0]*Math.cos(x),m.faceAt[1]+f[1],m.faceAt[2]-f[0]*Math.sin(x)];
 if(!same(at,p.at)||Math.abs(w-p.w)>1e-5||Math.abs(h-p.h)>1e-5||f[0]<.035||f[1]<3.15||p.depth<.006||p.depth>.26||f[2]>m.faceWidth-.025||f[3]>m.faceHeight-.025)return false;
 shape.at(p.at,p.turn,()=>model(shape,p.id,p.w,p.h,p.depth));return true;
}
