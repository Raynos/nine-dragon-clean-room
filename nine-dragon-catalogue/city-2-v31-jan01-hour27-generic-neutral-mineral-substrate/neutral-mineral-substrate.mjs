/** Independently authored neutral mineral retaining-substrate reference.
 * Generic local fields in metres; never a source/world/role classifier. */
const sat=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)},vmix=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
const yes=(r,k)=>r?.[k]===true,no=(r,k)=>r?.[k]===false;
const knownBool=v=>typeof v==='boolean';
export const settings=Object.freeze({fadeStart:160,fadeEnd:250,strength:.87,contactPad:.7,contactFade:.9,openingFade:.7,ledgeFade:.7});
function number(v,name){if(!Number.isFinite(v))throw Error('non-finite '+name);return v;}
function safeRgb(v){if(!Array.isArray(v)||v.length!==3||!v.every(x=>Number.isFinite(x)&&x>=0&&x<=1))throw Error('three finite original linear channels in [0,1] required');return v.slice();}
export function neutralMineralSubstrate(sample,opt={}){
 const base=safeRgb(sample.original),o={...settings,...opt},r=sample.role;
 const unchanged={reflectance:base,weight:0,ratio:[1,1,1],eligible:false};
 if(!r||!yes(r,'existingRetaining')||!yes(r,'steep')||!yes(r,'far')||!yes(r,'closedSubstrateOnly')||!no(r,'moss')||!no(r,'opening')||!no(r,'ledge')||!no(r,'fixture')||!no(r,'emission')||!knownBool(r.occupied))return unchanged;
 const distance=number(sample.distance,'distance');if(distance<=o.fadeStart||o.strength<=0)return unchanged;
 for(const k of ['fadeStart','fadeEnd','strength','contactPad','contactFade','openingFade','ledgeFade'])number(o[k],k);if(o.fadeEnd<=o.fadeStart||o.contactPad<0||o.contactFade<=0||o.openingFade<=0||o.ledgeFade<=0)throw Error('invalid guard lengths');
 let w=1;
 if(r.occupied){
  // These certifications must be independently derived from actual geometry and existing physical roles.
  if(!['physicalContactCertified','nominalApertureCertified','ledgeCertified','fixtureCertified','wholeFootprintCertified'].every(k=>yes(r,k)))return unchanged;
  const c=sample.clearance;if(!c||!['physical','opening','ledge','projectedRadius'].every(k=>Number.isFinite(c[k])&&c[k]>=0))return unchanged;
  const d=c.physical-c.projectedRadius-o.contactPad,h=c.opening-c.projectedRadius,l=c.ledge-c.projectedRadius;
  if(d<=0||h<=0||l<=0)return unchanged;w=smooth(0,o.contactFade,d)*smooth(0,o.openingFade,h)*smooth(0,o.ledgeFade,l);
 }else{
  if(!Number.isFinite(sample.blankBoundaryWeight)||sample.blankBoundaryWeight<0||sample.blankBoundaryWeight>1)return unchanged;
  w=sample.blankBoundaryWeight;
 }
 const weight=sat(o.strength)*smooth(o.fadeStart,o.fadeEnd,distance)*w;if(weight<=0)return unchanged;
 const a=sat(number(sample.elevationDryness,'dryness')),m=sat(number(sample.macroMineral,'macro mineral')),u=sat(number(sample.macroZone,'macro zone')),n=sat(number(sample.microWeather,'micro weather'));
 const region=smooth(.25,.82,.49+.20*(u-.5)+.20*(m-.5)),wet=.10*smooth(.48,.80,u),dry=vmix([1.39,1.29,1.15],[1.70,1.47,1.25],a),cool=vmix([1.21,1.32,1.24],[1.43,1.55,1.46],a),tone=vmix(dry,cool,region),weather=(.95+.13*smooth(.19,.78,m)+.05*(n-.5))*(1-wet);
 const ratio=tone.map(v=>Math.min(1.82,Math.max(.91,v*weather)));
 return {reflectance:base.map((v,i)=>sat(v*mix(1,ratio[i],weight))),weight,ratio,eligible:true};
}
