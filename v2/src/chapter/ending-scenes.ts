import type { SceneData, Shot } from '../scene/data';
import { SQUARE_Y as Y } from '../ground/atlas';
import { GATES_AIR, SEAL_AIR, TAPS, WHEEL } from './campaign';
import { close, dialogue, track, type Point } from './shots';

export const THE_WHEEL: SceneData = {
  id:'the-wheel',kind:'framed',origin:{x:38,y:Y-60,z:48},brave:true,climbs:.11,length:'ling.fork$+.88',
  cast:{
    ling:{at:[.38,-.18],facing:-2.36,height:1.58},
    courier:{at:[-.64,.14],role:'courier',facing:1.98},
    'pa-pang':{at:[0,-.97],as:'pang'},'pa-chow':{at:[0,-.97],as:'chow'},
  },
  lines:dialogue(WHEEL, .96,{'you.train':.91,'pang.hear':.65,'chow.split':.89,'ling.fork':.83})
    .map(l=>l.who==='chow'||l.who==='pang'?{...l,who:'pa-'+l.who}:l),
  turns:{
    ling:[{t:'you.train',to:'courier:feet'}, {t:'chow.split',to:[-7,0,4]}, {t:'ling.fork',to:'courier:feet'}],
    courier:[{t:'pang.hear',to:[0,0,-1]}, {t:'chow.split',to:'ling:feet'}],
  },
  looks:{
    ling:[{t:0,at:[0,1.32,-.87]}, {t:'you.train',at:'courier:eyes'}, {t:'pang.hear',at:[0,1.39,-.83]},
      {t:'chow.split',at:[-7,1.61,4]}, {t:'ling.fork#4',at:'courier:eyes'}],
    courier:[{t:0,at:'ling:eyes'}, {t:'you.train',at:[3,5,4]}, {t:'pang.hear',at:[0,1.38,-.83]}, {t:'chow.split',at:'ling:eyes'}],
  },
  faces:{ling:[{t:0,pose:{press:.43,browDown:.64}},{t:'chow.split',pose:{browSad:.72,press:.62}}],
    courier:[{t:'you.train',pose:{browUp:.43}},{t:'ling.fork',pose:{squint:.47,press:.5}}]},
  sounds:[{t:0,sound:'lever',at:[0,1.31,-.83]},{t:'you.train-.8',sound:'monorail_chime'},
    {t:'chow.split-.3',sound:'thunder_far'}],
  music:[{t:0,mood:'tension',intensity:.34},{t:'ling.fork',mood:'silence'}],
  shots:[
    track(0,'A stolen copy',[.12,1.01,-.64],[-.28,1.37,-.036],[-.17,1.36,-.17],34,51),
    close('ling.no-seal#5','Every screen','ling',-122,1),
    close('you.train-.61','A moving aerial','courier',72,-5),
    track('pang.hear-.22','Back of the platform',[-.12,1.41,-.28],[1.26,1.61,.52],[1.48,1.94,.06],43,56),
    track('chow.split-.11','The locked gate',[-18,1.5,4],[-1.94,3.62,1.71],[-3.86,3.16,2.55],34,53),
    close('ling.fork-.52','One pair of hands','ling',-55,-4,.8),
    close('ling.fork#7','Which way','courier',75,-8,.82),
  ],
};

// The last carriage is the one from the inspection. On one route the woman
// who shielded us gets the microphone. On the other, Ma hears her own voice
// playing to the whole city. Everyone stands in the moving car's coordinates.
const out:Point=[2.65,1.74,-.22];
const carriers = ['ma','pang','chow','hawk','seven'];
function ending(pursuit:boolean, spared:boolean):SceneData{
  const proof = spared ? 'hawk.live' : 'ling.tape';
  const speaker = pursuit ? 'ma.order' : 'tenant.order';
  const signature = pursuit ? 'ma.count' : 'tenant.count';
  const guests: SceneData['cast'] = pursuit ? {} : {
    tenant:{at:[.07,1.27] as const,facing:-2.86,height:1.56},
    boy:{at:[-.39,1.96] as const,facing:2.73,height:1.16},
  };
  const cut: Shot[] = pursuit ? [
    track(0,'Chief access',[-.27,1.274,.4],[.41,1.05,.63],[.22,1.25,.76],36,51),
    track('ma.air-.12','What have you done',[-.26,1.447,.45],[.55,1.44,-.68],[.49,1.41,-.56],35,49),
    track('ling.picture-.21','All nine rings',out,[.08,1.44,-.13],[.26,1.62,-.2],57,67),
    track('you.read-.24','Read it',[.21,1.555,-.55],[-.37,1.44,.25],[-.28,1.49,.16],36,48),
    track('ma.order-.32','The empty aisle',[-.29,1.53,.44],[-.63,1.65,2.73],[.27,1.5,2.34],40,55),
    track('ma.count-.28','The signature',[.21,1.536,-.57],[-.17,1.04,.51],[-.35,1.15,.32],36,49),
    track('ling.lost-.38','Who we left',[-.29,1.431,.44],[.31,1.31,-.29],[.36,1.41,-.14],33,46),
    track('chow.holding-.2','A voice below',[1.67,.59,-.58],[.13,1.46,-.04],[.39,1.41,-.18],49,62),
  ] : [
    track(0,'Watch your hands',[.07,1.21,1.39],[.8,1.18,.61],[.81,1.33,.4],43,62),
    track('ling.aerial-.18','All together',[-.29,1.414,.45],[.63,1.41,-.53],[.64,1.47,-.31],41,54),
    track('tenant.hearing-.34','My shop',[.07,1.43,1.27],[-.14,1.27,.42],[-.21,1.31,.53],33,49),
    track('you.read-it-.16','Will you read it',[.21,1.53,-.55],[-.1,1.44,.54],[-.22,1.37,.32],35,48),
    track('tenant.order-.36','At the microphone',[.07,1.35,1.27],[.65,1.32,.42],[.43,1.45,.62],32,47),
    track('tenant.count#2','Us',[.07,1.414,1.27],[.43,1.37,.56],[.32,1.44,.64],30,41),
    track('ling.screens-.43','Passing it up',out,[-.17,1.18,-.05],[.24,1.51,-.24],57,68),
    track('pang.ma-.35','Up past the station',[.217,1.517,-.58],[.87,1.43,.41],[.72,1.58,.31],36,46),
  ];
  return {
    id:'the-last-car',kind:'framed',aboard:{ride:'monorail',car:2},brave:true,climbs:.05,length:'seven.bowls$+2.55',
    cast:{
      courier:{role:'courier',at:[.21,-.55],facing:-.41},
      ling:{at:[-.29,.45],facing:pursuit?2.47:.69,height:1.58},
      ...guests,
      ...Object.fromEntries(carriers.map(as=>['pa-'+as,{as,at:[0,2.1,.34]}])),
    },
    lines:dialogue([...(pursuit ? SEAL_AIR : GATES_AIR),...TAPS.slice(0,2),proof,...TAPS.slice(2)],.93,{
      'tenant.hearing':.68,'ma.air':.76,'you.read':.9,'tenant.order':.92,'ma.order':1.16,'tenant.count':.81,
      'ling.lost':1.14,'chow.holding':.42,'pang.timetable':1.04,'you.record':.61,'hawk.live':.84,'ling.tape':.8,
      'ling.above':1.03,'you.two-taps':2.93,'ling.tomorrow':1.2,'you.whole-day':1.94,'seven.bowls':2.11,
    }).map(l=>carriers.includes(l.who)?{...l,who:'pa-'+l.who}:l),
    turns:{
      courier:[{t:'pang.timetable',to:out},{t:'ling.tomorrow',to:'ling:feet'}],
      ling:[{t:signature,to:'courier:feet'},{t:'ling.above-.31',to:out},{t:'you.two-taps#2',to:'courier:feet'}],
    },
    looks:{
      courier:[{t:0,at:'ling:eyes'},{t:speaker,at:pursuit?out:'tenant:eyes'},{t:'pang.timetable',at:out},
        {t:'you.record',at:'ling:eyes'},{t:'ling.above',at:out},{t:'ling.tomorrow',at:'ling:eyes'},{t:'seven.bowls',at:out}],
      ling:[{t:0,at:pursuit?'courier:chest':'tenant:eyes'},{t:signature,at:'courier:eyes'},{t:'pang.timetable',at:out},
        {t:'you.record',at:'courier:eyes'},{t:'ling.above-.21',at:out},{t:'you.two-taps#3',at:'courier:eyes'}],
      ...(!pursuit?{tenant:[{t:0,at:'boy:eyes' as const},{t:'ling.aerial',at:'ling:eyes' as const},
        {t:'you.read-it',at:'courier:eyes' as const},{t:'tenant.order',at:'ling:chest' as const},{t:'tenant.count',at:out}]}:{}),
    },
    faces:{
      ling:[{t:0,pose:{press:.67,squint:.29}},{t:'ling.above',pose:{browUp:.47}},{t:'you.two-taps',pose:{browSad:.61}}],
      courier:[{t:0,pose:{browDown:.48}},{t:signature,pose:{press:.61,squint:.41}},
        {t:'you.two-taps',pose:{browSad:.74,press:.48}},{t:'you.whole-day',pose:{browUpL:.29,browSad:.46}}],
    },
    sounds:[{t:0,sound:'monorail_chime'},{t:'you.two-taps-1.66',sound:'pane_tap',at:[1.45,1.415,-2.03]},{t:'you.two-taps-1.36',sound:'pane_tap',at:[1.45,1.415,-2.03]}],
    music:[{t:0,mood:'silence'}],
    shots:[
      ...cut,
      track('pang.timetable-.23','Departure board',[1.48,1.81,-.58],[.27,1.33,.54],[.48,1.49,.38],52,67),
      track('you.record-.26','Leave him on',[.21,1.521,-.55],[-.41,1.26,.48],[-.36,1.36,.31],35,47),
      track(proof+'-.12','The shooter',[-.29,1.401,.45],[.47,1.39,-.43],[.33,1.36,-.22],34,49),
      track('ling.above-.16','Listen',[.02,1.46,.03],[.92,1.18,-.34],[1.01,1.46,-.09],59,72),
      track('you.two-taps-2.37','Two taps',[1.115,1.37,-.29],[.23,1.38,.15],[.44,1.39,.01],32,42),
      track('you.two-taps-.46','A saved seat',[.21,1.555,-.55],[.84,1.32,.31],[.8,1.36,.05],34,49),
      track('ling.tomorrow-.33','Tomorrow',[-.29,1.437,.45],[.24,1.38,-.31],[.17,1.43,-.23],32,48),
      track('you.whole-day-1.31','The whole day',[.21,1.56,-.55],[-.31,1.36,.31],[-.18,1.49,.13],30,44),
      track('seven.bowls-1.13','Still warm',out,[-.39,1.61,-.18],[.53,1.41,-.37],57,69),
    ],
  };
}
export const BROADCASTS = [ending(false,false),ending(false,true),ending(true,false),ending(true,true)] as const;
export const broadcast = (pursuit:boolean,spared:boolean) => BROADCASTS[Number(pursuit)*2+Number(spared)];
