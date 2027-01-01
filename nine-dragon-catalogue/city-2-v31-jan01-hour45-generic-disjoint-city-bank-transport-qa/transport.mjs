export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
export function smooth(lo,hi,x){const t=clamp((x-lo)/(hi-lo),0,1); return t*t*(3-2*t)}
export function densityMean(h0,h1,anchor,base,half,floorValue){
 const lo=Math.min(h0,h1),hi=Math.max(h0,h1),span=hi-lo,k=Math.LN2/half
 if(span<Math.max(.08,.002*half))return Math.max(floorValue,base*Math.exp(-k*Math.max(0,(h0+h1)*.5-anchor)))
 const cap=anchor+Math.log(base/floorValue)/k,a=clamp(anchor,lo,hi),b=clamp(cap,lo,hi),dx=Math.max(0,b-a),x=dx*k
 const f=x<.001?1-x/2+x*x/6:-Math.expm1(-x)/x
 return clamp((base*(a-lo)+base*Math.exp(-Math.max(0,a-anchor)*k)*dx*f+floorValue*(hi-b))/span,floorValue,base)
}
export function upperCityExponent(distance,h0,h1,amount,brightness=0){
 const w=smooth(170,260,distance)*(1-smooth(720,900,distance))*smooth(175,190,Math.min(h0,h1))*clamp(amount,0,1)*(1-smooth(2.99,3.01,brightness))
 if(w===0)return 1
 const before=densityMean(h0,h1,120,.004,130,.0006),after=densityMean(h0,h1,105,.004,32,.00035)
 return 1+(clamp(after/before,.32,1)-1)*w
}
export function staticBankExponent(distance,amount){return 1+(.12-1)*smooth(300,800,distance)*clamp(amount,0,1)}
export function effectiveTransmission(basePass,burnWeight){return basePass+(Math.sqrt(basePass)-basePass)*clamp(burnWeight,0,1)}
export function preserveAdditiveTransport({stock,surface,air,surfaceEmission,airEmission,newAirNonemission=null,originalTransmission,newTransmission,eligible,amount}){
 if(!eligible||amount===0||originalTransmission===newTransmission)return stock.slice()
 const t0=originalTransmission,t1=newTransmission
 const result=stock.slice()
 for(let j=0;j<3;j++){const s=surface[j]-surfaceEmission[j],a=air[j]-airEmission[j];if(s<0||a<0)return stock.slice();const nextAir=newAirNonemission?newAirNonemission[j]:a;if(nextAir<0)return stock.slice();const d=(nextAir*(1-t1)+s*t1)-(a*(1-t0)+s*t0);result[j]=stock[j]+d}
 return result.every(Number.isFinite)&&result.slice(0,3).every(x=>x>=0)?result:stock.slice()
}
export function originalTransportedEmission(surfaceEmission,airEmission,transmission){return surfaceEmission.map((v,i)=>airEmission[i]*(1-transmission)+v*transmission)}
