import { Float32BufferAttribute, LatheGeometry, Vector2 } from 'three/webgpu';
import { smooth } from '../../core/rng';

const SECTORS = 64;
const outside: [number,number][] = [
  [0,3],[20,3],[21,2],[22,0],[28,0],[29,3],[29.5,5],[30,8],[31,9.5],
  [40,15],[44,18],[46,19.5],[50,22],[52,25],[54,28],[56,31],[58,34],
  [60,37],[61.5,40],[63,43],[64,46],[66,50],[67,53],[68,56],[68.5,58],
  [69,59.5],[69.2,61],[69.5,62.5],[70,64],[70,65.4],[69.4,66],
];
// Inside, preserve the exact two slopes the liquid surface meets in broth.ts.
const profile = [...outside,[66,66],[65.4,64.8],[65,64],[64.4,62.8],[50,34],[0,26]]
  .map(([r,h])=>new Vector2(r*.001,h*.001));

/** A foot of unglazed clay and four cobalt swallows. Glaze still
 * covers the brushwork. The single colour stream also closes the
 * bottom of the vessel when the player tilts it above the lens. */
export function porcelain(): LatheGeometry {
  const g=new LatheGeometry(profile,SECTORS);
  const p=g.getAttribute('position');
  const rgb=new Float32Array(p.count*3);
  g.name='Swallows on porcelain';
  const clay=[.41,.311,.189], white=[.79,.827,.794];
  for(let i=0;i<=SECTORS;i++){
    const k=i%SECTORS;
    const x=Math.abs(k%16-8);
    const wobble=.19*Math.sin(3*k+.2)+.08*Math.sin(1.3*k);
    for(let j=0;j<profile.length;j++){
      const n=i*profile.length+j;
      const h=profile[j].y*1000;
      const y=h+wobble;
      const under=j<=4, outer=j<outside.length;
      // Fired clay is visible under the narrow foot ring.
      const ivory=under ? clay : white;
      let ink=0;
      if (outer) {
        if (h===5 || h===19.5 || h===58) ink=.43;
        if (h===8 || h===61 || h===62.5) ink=.97;
        if (h>24 && h<55) {
          const wing=1-smooth(1.65,4.55,Math.abs(y-40-1.93*x));
          const body=(1-smooth(.06,1.48,x))*smooth(29,37,y)*(1-smooth(46,51,y));
          const fork=(1-smooth(.3,1.2,Math.abs(x-.214*(38-y))))*smooth(24,29,y)*(1-smooth(36,40,y));
          ink=Math.max(wing*(1-smooth(5,7,x)),body,fork);
        }
      } else if (h===64) ink=.89;
      const speck=Math.sin(12.74*k+8.35*j);
      const glaze=(1-ink)*(.981+.012*speck);
      const pigment=ink*(1+.18*speck);
      rgb[n*3]=ivory[0]*glaze+.019*pigment;
      rgb[n*3+1]=ivory[1]*glaze+.052*pigment;
      rgb[n*3+2]=ivory[2]*glaze+.181*pigment;
    }
  }
  g.setAttribute('color',new Float32BufferAttribute(rgb,3));
  return g;
}
