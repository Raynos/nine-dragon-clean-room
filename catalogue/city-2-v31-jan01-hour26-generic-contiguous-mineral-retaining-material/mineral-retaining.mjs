/** Generic contiguous weathered mineral retaining material. Independent procedural math only.
 * All lengths are caller-local metres. Caller supplies existing surface semantics and sampled noise.
 * No scene geometry, mapping, stock shader, source asset, renderer or external dependency. */
export const defaults=Object.freeze({bayWidth:12,tierHeight:8,courseHeight:16,pierPeriod:36,fadeStart:160,fadeEnd:250,strength:.98});
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)},fract=x=>x-Math.floor(x),vMix=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
function valid(n,label){if(!Number.isFinite(n))throw new Error('nonfinite '+label);return n;}
/**
 * s.original: RGB linear reflectance, 0..1. s.position: xyz metres in caller's local coordinates.
 * s.along: world metres along dominant retaining face. s.distance: eye metres, s.footprint: projected metres/pixel on the face.
 * s.elevationDryness: normalized shaped dry-elevation field supplied by caller; s.macro and s.detail four normalized independent material noise channels.
 * s.runoff and s.runoffDetail: normalized caller procedural weather signals. s.role must prove existing steep retaining, far, unoccupied, moss-free, non-emissive, closed substrate; no invented apertures.
 * s.occupiedNeighbors: [left,right,lower,upper] booleans, true only for adjacent original occupied bay. This protects occupied edges without a fake grid seam between blank bays.
 */
export function mineralRetaining(s, opt={}){
 const q={...defaults,...opt};for(const k of ['bayWidth','tierHeight','courseHeight','pierPeriod'])if(!(valid(q[k],k)>0))throw Error('invalid length '+k);if(!(valid(q.fadeEnd,'fadeEnd')>valid(q.fadeStart,'fadeStart')))throw Error('invalid fade');
 const base=s.original.map((x,i)=>clamp(valid(x,'original '+i)));const eligible=(s.role?.existingRetaining===true&&s.role?.steep===true&&s.role?.far===true&&s.role?.occupied===false&&s.role?.moss===false&&s.role?.opening===false&&s.role?.fixture===false&&s.role?.emission===false&&Array.isArray(s.occupiedNeighbors)&&s.occupiedNeighbors.length===4&&s.occupiedNeighbors.every(v=>typeof v==='boolean')&&s.distance>q.fadeStart);
 if(!eligible||q.strength<=0)return {reflectance:base,ratio:[1,1,1],amount:0,eligible:false};
 const [x,y,z]=s.position.map((x,i)=>valid(x,'position '+i)),along=valid(s.along,'along'),u=valid(s.distance,'distance'),fp=Math.max(0,valid(s.footprint,'footprint')),alt=clamp(valid(s.elevationDryness,'dryness')),M=s.macro.map(clamp01),N=s.detail.map(clamp01),runoff=clamp(valid(s.runoff,'runoff')),runoffDetail=clamp(valid(s.runoffDetail,'runoffDetail'));
 const region=sm(.32,.83,.46+.29*Math.sin(x*.017+z*.011+y*.006)+.24*(M[1]-.5)+.13*Math.sin(x*.028-z*.021));
 const wet=sm(.84,.20,alt)*(.20+.80*runoff);let tint=vMix(vMix([1.92,1.34,.80],[3.12,2.23,1.25],alt),vMix([.92,1.18,1.00],[1.52,1.93,1.42],alt),region).map(v=>v*mix(1,.70,wet));
 const phase=fract(y/q.courseHeight+(M[0]-.5)*.14+(N[1]-.5)*.08),aa=clamp(fp/q.courseHeight,.010,.20),signal=1-sm(.10,.40,aa);
 const ledge=sm(.055-aa,.115+aa,phase)*(1-sm(.24-aa,.39+aa,phase))*signal,cap=sm(.66-aa,.80+aa,phase)*(1-sm(.96-aa,1+aa,phase))*signal,under=sm(.49-aa,.61+aa,phase)*(1-sm(.71-aa,.82+aa,phase))*signal;
 const bp=fract(along/q.pierPeriod+(M[1]-.5)*.075),bx=Math.min(bp,1-bp),ax=clamp(fp/q.pierPeriod,.008,.18),presence=sm(.54,.73,M[0]);
 const pier=(1-sm(.025-ax,.065+ax,bx))*(1-sm(.07,.35,ax))*presence,side=sm(.025-ax,.066+ax,bx)*(1-sm(.095-ax,.15+ax,bx))*presence;
 const weather=.91+.29*sm(.28,.73,M[1])+.15*(N[3]-.5),fall=sm(.30,.74,runoffDetail)*sm(.30,.70,M[1]);const macro=clamp(1.02-.49*ledge-.40*under+.76*cap+.60*pier-.22*side-.22*fall,.43,2.12);
 const ratio=tint.map(v=>clamp(v*weather*macro,.22,3.65));const U=fract(along/q.bayWidth),V=fract(y/q.tierHeight),o=s.occupiedNeighbors??[false,false,false,false];
 const edge=mix(1,sm(.02,.09,U),+!!o[0])*mix(1,sm(.02,.09,1-U),+!!o[1])*mix(1,sm(.02,.10,V),+!!o[2])*mix(1,sm(.02,.10,1-V),+!!o[3]);const amount=edge*sm(q.fadeStart,q.fadeEnd,u)*clamp(q.strength);
 return {reflectance:base.map((v,i)=>clamp(v*(1+(ratio[i]-1)*amount))),ratio,amount,eligible:true};
}
const clamp01=x=>clamp(valid(x,'noise'));
