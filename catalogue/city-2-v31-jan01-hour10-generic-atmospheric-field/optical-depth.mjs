/** Continuous elevated dry-air variant for an existing scene's atmospheric transmission.
 * All distances/heights in metres. No material/category, screen or ownership inputs.
 * A local optical-depth scale preserves original near transmission, scattering colours,
 * geometry and exposure. The renderer must evaluate its scattering with new transmission.
 * The values are artistic hypotheses, not meteorological measurements.
 */
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
export function relativeOpticalDepth({distance,eyeHeight,targetHeight,floor=.0006,density=.004,clear=45,fadeStart=128,fadeEnd=190,heightDatum=120,referenceHalfHeight=130,dryHalfHeight=65,dryStrength=.3,minRatio=.52,amount=1}={}){
 for(const n of [distance,eyeHeight,targetHeight,floor,density,clear,fadeStart,fadeEnd,heightDatum,referenceHalfHeight,dryHalfHeight,dryStrength,minRatio,amount])if(!Number.isFinite(n))throw TypeError('finite input required');
 if(distance<0||floor<0||density<=0||clear<0||fadeStart<=clear||fadeEnd<=fadeStart||referenceHalfHeight<=0||dryHalfHeight<=0||dryStrength<0||dryStrength>1||minRatio<=0||minRatio>1||amount<0||amount>1)throw RangeError('invalid optical field');
 const gate=smooth(fadeStart,fadeEnd,distance)*amount;if(gate===0)return 1;
 let reference=0,dry=0;for(let i=0;i<16;i++){
  const t=clear+(distance-clear)*(i+.5)/16,h=eyeHeight+(targetHeight-eyeHeight)*t/distance,a=Math.max(h-heightDatum,0);
  reference+=Math.max(floor,density*Math.exp(-Math.LN2*a/referenceHalfHeight));dry+=Math.max(floor,density*Math.exp(-Math.LN2*a/dryHalfHeight)*(1-dryStrength*smooth(heightDatum-35,heightDatum+60,h)));
 }
 const ratio=Math.min(1,Math.max(minRatio,dry/Math.max(reference,1e-9)));return 1-(1-ratio)*gate;
}
export function alternateTransmission(stock,params){if(!Number.isFinite(stock)||stock<0||stock>1)throw RangeError('unit stock transmission');const k=relativeOpticalDepth(params);return k===1||stock===0?stock:Math.pow(stock,k);}
