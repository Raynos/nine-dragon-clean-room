// Independently authored generic optical-depth helper. No renderer/source geometry imports.
struct NDProfile {
  anchorM: f32,
  halfHeightM: f32,
  densityAtAnchor: f32,
  densityFloor: f32,
}
fn ndDensity(h: f32, p: NDProfile) -> f32 {
  let base = max(p.densityAtAnchor,p.densityFloor);
  let k = 0.6931471805599453 / max(p.halfHeightM, 0.01);
  return max(p.densityFloor, base * exp(-k * max(h-p.anchorM,0.0)));
}
fn ndAverageRayDensity(h0: f32,h1: f32,p: NDProfile)->f32 {
  let lo=min(h0,h1);
  let hi=max(h0,h1);
  let d=hi-lo;
  let floorV=max(p.densityFloor,0.0);
  let base=max(p.densityAtAnchor,floorV);
  if (d < max(0.08,0.002*max(p.halfHeightM,0.01)) || base<=floorV) {
    return ndDensity((h0+h1)*0.5,p);
  }
  let k=0.6931471805599453/max(p.halfHeightM,0.01);
  let cap=log(base/max(floorV,1e-12))/k;
  // Integrate three local segments separately to avoid subtracting large f32 primitives.
  let a=clamp(p.anchorM,lo,hi);
  let b=clamp(p.anchorM+cap,lo,hi);
  let dx=max(b-a,0.0);
  let x=k*dx;
  var meanFactor:f32=1.0;
  if (x<0.001) { meanFactor=1.0-x*0.5+x*x/6.0; }
  else { meanFactor=(1.0-exp(-x))/x; }
  let initial=base*exp(-k*max(a-p.anchorM,0.0));
  let integral=base*(a-lo)+initial*dx*meanFactor+floorV*(hi-b);
  return clamp(integral/d,floorV,base);
}
fn ndClearAirTransmission(stockT: f32, h0: f32,h1: f32, rangeM:f32,
  base:NDProfile, clear:NDProfile, distanceStartM:f32, distanceFullM:f32,
  horizonStartM:f32,horizonEndM:f32,minRatio:f32,
  permittedFarOpaque:bool, originalPositiveEmission:bool)->f32 {
  // Exact return outside input authority. Caller must supply an independently qualified role mask.
  if (!permittedFarOpaque || originalPositiveEmission || rangeM <= distanceStartM ||
      rangeM >= horizonEndM || stockT <= 0.0 || stockT >= 1.0) { return stockT; }
  let oldD = ndAverageRayDensity(h0,h1,base);
  let newD = ndAverageRayDensity(h0,h1,clear);
  if (oldD<=0.0 || newD>=oldD) { return stockT; }
  let w=smoothstep(distanceStartM,distanceFullM,rangeM)*(1.0-smoothstep(horizonStartM,horizonEndM,rangeM));
  let scale=mix(1.0,clamp(newD/oldD,clamp(minRatio,0.0,1.0),1.0),w);
  return clamp(pow(stockT,scale),stockT,1.0);
}
