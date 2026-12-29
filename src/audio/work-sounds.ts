// Short phrases on the ambient voice pool. The onsets are relative to the
// audio clock, so a frame hitch doesn't turn six stitches into one loud hit.
import type { S } from './synth';

function seam(s:S, byHand:boolean) {
  const speed=byHand ? .174 : .078, count=byHand ? 3 : 7;
  if (!byHand) s.tone({f:91,f2:151,dur:.62,hold:.32,a:.075,peak:.043,w:'triangle'});
  for (let i=0;i<count;i++) {
    const t=i*speed + (byHand ? .011*i*i : .0015*(i-3)**2);
    s.noise({t,dur:.034,peak:.18,type:'bandpass',q:2,f:byHand?1650:2750});
    s.tone({t:t+.023,f:byHand?390:610,f2:202,dur:.046,peak:i%2===0?.087:.057,w:'triangle'});
  }
  if (byHand) s.noise({t:.45,dur:.23,a:.09,peak:.055,f:910,f2:1640,type:'bandpass',q:8});
}
export const WORK_SOUNDS = {
  stitch:(s:S)=>seam(s,false),
  crank:(s:S)=>seam(s,true),
  // Horsehair catching and slipping against the open string.
  bowCheck(s:S){
    s.noise({dur:.11,f:3210,f2:1670,q:2.2,peak:.083});
    s.noise({t:.04,dur:.77,a:.096,hold:.39,color:'p',f:1620,f2:810,f3:1420,q:4,peak:.102});
    s.tone({t:.051,dur:.72,a:.08,hold:.36,f:277,f2:298,f3:287,gl:.23,w:'triangle',peak:.049});
    s.noise({t:.635,dur:.21,a:.019,f:720,f2:2630,q:1.6,peak:.066});
  },
  tinRain(s:S){
    // An isolated drop at the lip and a short run across the lid.
    for(const [t,f,peak] of [[0,771,.052],[.29,1585,.027],[.37,1324,.04],[.59,892,.032],[.67,1559,.024],[.98,758,.044]]) {
      s.ring({t,f,r:[1,2.37,4.18],dur:.21,peak});
      s.noise({t,dur:.026,peak:peak*2,f:2780,type:'highpass'});
    }
  },
  bowls(s:S){
    for (const t of [0,.18,.54]) {
      s.ring({t,f:t===.54?1150:1710,r:[1,1.49,2.66],dur:.33,peak:.105});
      s.noise({t,dur:.032,peak:.152,type:'highpass',f:2300});
    }
    s.noise({t:.6,dur:.49,a:.063,peak:.085,color:'p',type:'bandpass',f:3900,f2:1150,q:1.4});
  },
  shutter(s:S){
    for(let i=0;i<6;i++){
      const t=.043*i+.004*i*i;
      s.noise({t,dur:.084,f:1050+i*70,q:1.4,type:'bandpass',peak:.27});
      s.tone({t,dur:.115,f:296-i*9,f2:187,peak:.07,w:'triangle'});
    }
    s.ring({t:.426,f:165,r:[1,2.7,5.4],dur:.34,peak:.115});
  },
  bubbles(s:S){
    s.noise({dur:.93,a:.19,peak:.17,color:'b',type:'bandpass',f:475,f2:720,q:2});
    for (const [t,f] of [[0,410],[.13,635],[.21,771],[.48,394],[.7,520],[.76,860]]) {
      s.tone({t,dur:.06,f,f2:f*1.66,peak:.067});
    }
  },
  hammer(s:S){
    for(const t of [0,.31,.88]) {
      s.tone({t,dur:.106,f:300,f2:155,peak:.225,w:'triangle'});
      s.ring({t,f:915,r:[1,1.85],dur:.115,peak:.065});
      s.noise({t,dur:.034,peak:.32,f:1720,type:'bandpass'});
    }
  },
  bur(s:S){
    // Motor, rising whine and the little fall in pitch on contact.
    for (const [t,dur] of [[0,.68],[1.02,.45]]) {
      s.tone({t,dur,a:.09,hold:.19,f:644,f2:1860,gl:.17,peak:.037,w:'triangle'});
      s.noise({t:t+.13,dur:dur-.13,a:.082,peak:.071,type:'bandpass',f:2510,f2:1710,q:6});
    }
  },
  pipe(s:S){
    for(const t of [0,.137]){
      s.tone({t,dur:.28,f:151,f2:83,peak:t?.095:.2});
      s.ring({t,f:280,r:[1,2.24,3.16],dur:.51,peak:t?.045:.073});
    }
    s.noise({t:.18,dur:.4,a:.075,peak:.15,color:'p',type:'bandpass',f:2400,f2:870});
  },
};
export type WorkSound=keyof typeof WORK_SOUNDS;
