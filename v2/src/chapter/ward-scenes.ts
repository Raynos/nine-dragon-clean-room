// Four continuous spaces. The same enamel bowl sits at the desk and in
// the abandoned doorway. The marks reappear in reverse on the carbon.
import type { SceneData } from '../scene/data';
import { SQUARE_Y as Y } from '../ground/atlas';
import { KEYS, NUMBERS, SCALPEL, CARBON } from './campaign';
import { close, dialogue, track, type Point } from './shots';

const dish: Point = [.06, 1.06, 0];
export const EVICTION: SceneData = {
  id: 'the-key-bowl', origin: { x: -87, y: Y, z: 83 }, kind: 'framed', length: 'fei.roll$+1.18', brave: true,
  cast: {
    visor: { at: [.91, -.19], facing: -1.36, height: 1.82 },
    tenant: { at: [-.67, .19], facing: 1.8, height: 1.55 },
    courier: { role: 'courier', at: [-1.82, -.67], facing: 1.08 },
    fei: { at: [1.05, 2.76], facing: -2.43, height: 1.64 },
  },
  lines: dialogue(KEYS, 2, { 'tenant.lock': .7, 'tenant.flame': .85, 'tenant.soup': 1.1, 'fei.gas': .53, 'visor.beam': 1.34 }),
  moves: {
    courier: [{ t: 'tenant.flame#2', to: [-1.23,-.67], speed: .72 }],
    tenant: [{ t: 'fei.gas$-.49', to: [-2.22,2.28], speed: 1.06 }],
    fei: [{ t: 'visor.beam', to: [.05,1.31], speed: 1.42 }],
  },
  turns: {
    tenant: [{ t: 'you.why-stairs', to: 'courier:feet' }, { t: 'fei.gas', to: 'fei:feet' }],
    courier: [{ t: 'you.why-stairs-.55', to: 'tenant:feet' }, { t: 'visor.beam', to: 'visor:feet' }, { t: 'fei.roll', to: 'fei:feet' }],
    visor: [{ t: 'visor.beam-.5', to: 'courier:feet' }], fei: [{ t:'fei.roll', to:'courier:feet' }],
  },
  looks: {
    visor: [{ t: 0, at: dish }, { t: 'visor.beam-.7', at: 'courier:chest' }, { t: 'visor.beam#4', at: 'courier:eyes' }],
    tenant: [{ t: 0, at: dish }, { t: 'tenant.lock', at: 'visor:eyes' }, { t: 'tenant.flame', at: [3, 6, -19] },
      { t: 'you.why-stairs', at: 'courier:eyes' }, { t: 'tenant.soup#2', at: dish }, { t: 'fei.gas', at: 'fei:eyes' }],
    courier: [{ t: 0, at: 'visor:eyes' }, { t: 'tenant.lock', at: 'tenant:eyes' }, { t: 'visor.beam', at: 'visor:eyes' }, { t: 'fei.roll', at: 'fei:eyes' }],
    fei: [{ t: 0, at: 'tenant:eyes' }, { t: 'visor.beam', at: 'courier:eyes' }],
  },
  faces: { tenant: [{ t: 0,pose:{smile:.29} }, { t:'visor.none#3',pose:{press:.62,browUp:.38} },
    { t:'tenant.soup',pose:{browSad:.68} }], fei: [{ t: 'fei.gas',pose:{browSad:.44} }], courier: [{ t:'visor.beam',pose:{frown:.52} }] },
  gestures: { tenant:[{ t:'tenant.lock',name:'tilt' }], fei:[{ t:'fei.gas',name:'beckon' }], visor:[{ t:'visor.beam',name:'halt' }] },
  music: [{t:0,mood:'silence'},{t:'visor.beam',mood:'tension',intensity:.53}],
  sounds: [{ t: .5,sound:'hit_metal',at:dish }, { t:'visor.beam-.79',sound:'step_metal',at:'visor:feet' }],
  shots: [
    track(0,'Deposit',dish,[-.144,1.617,-.51],[-.042,1.472,-.437],42,52),
    track('visor.keys#4','One bag',[0,1.4,.01],[-.21,1.26,-2.12],[-.06,1.39,-2.04],50,72),
    track('tenant.lock-.15','Tonight',[-.615,1.42,.15],[.45,1.61,-.39],[.54,1.55,-.29],29,41),
    track('visor.none-.25','On to the next',[.86,1.62,-.185],[-.31,1.2,-.47],[-.25,1.32,-.49],35,49),
    track('tenant.flame-.32','A thought',[-.64,1.42,.14],[.5,1.56,-.26],[.29,1.54,-.35],28,44),
    track('you.why-stairs-.49','Out of line',[-1.07,1.51,-.31],[-1.82,1.23,1.02],[-2.02,1.36,.87],42,52),
    track('tenant.soup-.33','Gas',[-.68,1.43,.135],[-1.04,1.32,-.71],[-1.13,1.43,-.58],28,47),
    close('fei.gas-.31','I have it','fei',-148),
    track('fei.gas$-.93','His sleeve',[-.79,1.12,-.53],[2.23,1.66,-1.52],[1.93,1.39,-1.6],46,62),
    track('visor.beam-.19','Spotted',[.84,1.64,-.26],[-.29,1.43,-.48],[-.16,1.55,-.54],32,46),
    track('fei.roll-.67','A way down',[.11,1.376,1.31],[-1.32,1.45,.14],[-1.13,1.3,.17],37,52),
  ],
};

export const MARKS: SceneData = {
  id: 'wet-paint', kind:'framed', origin:{x:59,y:Y-20,z:76.2}, length:'ling.blue$+1.18', brave:true,
  cast: { ling:{at:[.62,.51], facing: -.45, height:1.58},courier:{role:'courier',at:[-.72,-.28],facing:.47} },
  moves: { courier: [
    { t: 'ling.alike$-1.42', to: [-.429,.219], speed: 1.32 },
    { t: 'you.heat$-1.05', to: [-.72,-.28], speed: 1.49 },
  ] },
  lines: dialogue(NUMBERS,.67,{'you.rent':.68,'you.heat':1.4,'ling.blue':1.4}),
  looks: {
    ling: [{t:0,at:[0,2.24,1.4]},{t:'you.rent',at:'courier:eyes'},{t:'ling.alike#4',at:[0,2.24,1.4]},{t:'you.heat',at:[-.28,.16,.79]}],
    courier:[{t:0,at:[0,2.24,1.4]},{t:'ling.alike',at:'ling:eyes'},{t:'ling.alike#6',at:[-.28,.16,.79]},{t:'you.heat$-.39',at:'ling:eyes'}],
  },
  turns:{
    ling:[{t:'you.rent',to:'courier:feet'},{t:'ling.blue',to:[-6,0,-4]}],
    courier:[{t:'you.heat$-.48',to:'ling:feet'}],
  },
  gestures:{ling:[{t:'ling.alike',name:'tilt'},{t:'ling.blue',name:'beckon'}]},
  faces:{ling:[{t:'ling.alike',pose:{browDown:.44,press:.41}}],courier:[{t:'you.heat',pose:{browSad:.57}}]},
  music:[{t:0,mood:'silence'}],
  shots:[
    track(0,'Fresh stencil',[0,2.28,1.37],[.53,2.07,-.27],[.27,2.21,-.22],40,57),
    track('ling.marks#4','Both sides of the threshold',[.04,1.69,.35],[.68,1.28,-2.4],[.77,1.53,-2.3],47,59),
    track('ling.alike-.22','Same size',[.59,1.46,.5],[-.45,1.39,-.11],[-.38,1.46,-.23],29,45),
    track('ling.alike$-.36','Gas still on',[-.28,.152,.79],[.23,.54,.19],[.09,.31,.18],34,49),
    track('you.heat$-.44','Nothing to say',[-.673,1.534,-.19],[-.055,1.268,.685],[-.028,1.343,.603],32,48),
    track('ling.blue-.11','Clinic lights',[.24,1.21,-.01],[1.55,1.65,-1.79],[2.01,1.27,-2.42],46,62),
  ],
};
const clinic = {x:42,y:Y-30,z:-57};
const patient = { role: 'courier', at: [-.21,.54] as const, facing: -2.94 };
const fong = { at: [-.36,-.59] as const, facing: .22, height: 1.66 };
const ling = { at: [1.017,-.02] as const, facing: -1.42, height: 1.58 };
const wrist:Point=[-.09,1.036,.046], lamp:Point=[-.18,2.09,-.19];
export const KNIFE: SceneData = {
  id:'operating-light', kind:'framed', origin:clinic, length:'mask.hello$+.94', brave:true,
  cast:{ courier:patient, fong, ling, mask:{at:[-.11,-9.35],facing:.02,height:1.84} },
  lines:dialogue(SCALPEL,.92,{'ling.pulse':.34,'fong.knife':.75,'you.left':.51,'fong.light':.88,'ling.switch':.87,'mask.hello':1.65}),
  looks:{
    fong:[{t:0,at:wrist},{t:'fong.knife',at:'courier:eyes'},{t:'fong.light',at:lamp},{t:'ling.switch#2',at:'mask:eyes'}],
    courier:[{t:0,at:wrist},{t:'fong.burn#2',at:'fong:eyes'},{t:'ling.pulse',at:'ling:eyes'},{t:'fong.knife',at:'fong:eyes'},{t:'ling.switch',at:lamp},{t:'mask.hello',at:'mask:eyes'}],
    ling:[{t:0,at:wrist},{t:'fong.burn',at:'courier:eyes'},{t:'fong.light',at:[1.48,1.27,-.66]},{t:'mask.hello',at:'mask:eyes'}],
    mask:[{t:0,at:'courier:eyes'}],
  },
  turns:{fong:[{t:'ling.switch#2',to:'mask:feet'}],ling:[{t:'fong.light',to:[1.48,1.27,-.66]},{t:'mask.hello',to:'mask:feet'}]},
  moves:{ mask:[{t:'ling.switch',to:[-.17,-6.66],speed:.61}] },
  faces:{fong:[{t:0,pose:{squint:.41}},{t:'fong.knife',pose:{browSad:.45}},{t:'fong.light',pose:{browUp:.68,press:.8}}],
    ling:[{t:'ling.pulse',pose:{smileR:.66}},{t:'ling.switch',pose:{browUp:.83}}],courier:[{t:'you.left',pose:{press:.68,browDown:.57}}]},
  sounds:[{t:'fong.pulse#4',sound:'low_hp_beat'},{t:'fong.pulse#5',sound:'low_hp_beat'},{t:'fong.light-.51',sound:'neon_buzz',at:lamp},
    {t:'fong.light$+.21',sound:'door',at:'mask:feet'},{t:'ling.switch$+.58',sound:'step_metal',at:'mask:feet'}],
  music:[{t:0,mood:'silence'},{t:'mask.hello',mood:'tension',intensity:.47}],
  shots:[
    track(0,'Clamp',wrist,[-1.09,1.63,.07],[-.97,1.44,.15],35,48),
    track('fong.pulse#3','Make a fist',[-.181,1.306,-.18],[.66,1.163,.17],[.56,1.142,.11],30,43),
    track('fong.pulse#6','The fuse',wrist,[.57,1.51,-.21],[.48,1.24,-.19],28,41),
    track('fong.burn#4','The patient',[-.234,1.23,.354],[.75,1.157,.024],[.65,1.134,-.15],28,43),
    track('ling.pulse-.31','Careful',[1.01,1.432,-.02],[-.02,1.38,.19],[.11,1.47,.23],31,44),
    track('fong.knife-.34','Risk',[-.183,1.299,-.216],[.61,1.15,.37],[.54,1.19,.31],29,44),
    track('you.left-.42','How much',[-.213,1.218,.312],[-1.04,1.127,-.097],[-.97,1.111,-.089],29,38),
    track('fong.light-.79','Power failure',lamp,[.39,1.13,.53],[.51,1.18,.57],36,54),
    track('fong.light$+.06','Switch',[1.257,1.364,-.288],[.62,1.509,-1.18],[.61,1.431,-1.07],34,48),
    track('ling.switch$+.51','Down the ward',[-.13,1.54,-7.27],[.54,1.33,.49],[.31,1.56,-.72],34,47),
    track('mask.hello#2','Finish stitching',[-.15,1.65,-6.94],[.19,1.24,-4.61],[.13,1.36,-5.39],28,40),
  ],
};

const print: Point=[.31,1.34,-.089];
export const SHEET: SceneData = {
  id:'a-sheet-of-carbon', kind:'framed', origin:clinic,length:'ling.alarm$+2.12',brave:true,
  cast:{courier:patient,fong,ling},
  lines:dialogue(CARBON,.69,{'you.count':.42,'fong.paper':.43,'ling.ink':.27,'you.nine':.7,'fong.kilos':.73,'ling.stamp':.6,'you.time':.76,'ling.alarm':1.59}),
  looks:{
    fong:[{t:0,at:wrist},{t:'fong.paper',at:print},{t:'fong.kilos#2',at:'courier:eyes'},{t:'ling.stamp#3',at:print}],
    ling:[{t:0,at:'courier:eyes'},{t:'fong.paper#3',at:print},{t:'you.time',at:'courier:eyes'}],
    courier:[{t:0,at:wrist},{t:'fong.paper',at:'fong:eyes'},{t:'ling.ink',at:print},{t:'ling.stamp#4',at:'ling:eyes'}],
  },
  faces:{ling:[{t:'ling.ink',pose:{squint:.73}},{t:'ling.stamp',pose:{browUp:.61}},{t:'you.time',pose:{browSad:.71,press:.56}}],
    fong:[{t:'fong.kilos',pose:{browDown:.63,press:.83}}],courier:[{t:'you.count',pose:{smileR:.49}},{t:'you.time',pose:{browDown:.5}}]},
  music:[{t:0,mood:'silence'}],
  sounds:[{t:'you.count#2',sound:'low_hp_beat'},{t:'ling.alarm$+.47',sound:'bell',at:[-7,3,4]}],
  shots:[
    track(0,'The emergency lamp',[.19,1.34,-.01],[-1.87,1.93,.26],[-1.66,1.7,.26],49,67),
    track('you.count-.14','All there',wrist,[.74,1.32,.22],[.58,1.24,.11],32,43),
    track('fong.paper-.4','The lining',[-.188,1.315,-.208],[.61,1.15,.355],[.51,1.23,.367],32,48),
    track('ling.ink-.3','Wrong way round',[.95,1.37,-.04],[-.15,1.56,.3],[-.08,1.49,.28],35,53),
    track('you.nine-.67','Nine hundred',print,[.39,1.57,.57],[.26,1.51,.44],31,42),
    track('fong.kilos-.51','Weight',[-.26,1.467,-.512],[.66,1.431,-.234],[.624,1.406,-.25],31,43),
    track('ling.stamp-.25','Her address',[.306,1.272,-.075],[.235,1.4,.45],[.235,1.39,.38],29,44),
    track('you.time-.52','Question',[-.19,1.23,.312],[.635,1.179,.118],[.577,1.161,.153],32,46),
    track('ling.alarm-.98','Tonight',[1.01,1.46,-.03],[.11,1.46,.18],[.24,1.46,.18],29,41),
  ],
};
