import type { SceneData, Shot } from '../scene/data';
import { SQUARE_Y as Y } from '../ground/atlas';
import { GATES_AIR, SEAL_AIR, TAPS, WHEEL } from './campaign';
import { dialogue, track, type Point } from './shots';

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
    track(0,'A stolen copy',[.121,1.022,-.581],[-.311,1.495,-.126],[-.214,1.442,-.199],37,51),
    track('ling.no-seal#5','Every screen',[.129,1.352,-.344],[-.61,1.385,-.615],[-.512,1.371,-.581],42,57),
    track('you.train-.61','A moving aerial',[-.533,1.579,.155],[.527,1.327,.447],[.384,1.361,.403],35,49),
    track('pang.hear-.22','Back of the platform',[-.12,1.41,-.28],[1.26,1.61,.52],[1.48,1.94,.06],43,56),
    track('chow.split-.11','The locked gate',[-29,1.38,6.94],[-27.49,1.68,4.52],[-27.919,1.544,4.917],42,55),
    track('ling.fork-.52','One pair of hands',[.288,1.421,-.087],[-.641,1.331,.729],[-.42,1.344,.589],32,47),
    track('ling.fork#7','Which way',[-.551,1.592,.09],[.59,1.342,.49],[.405,1.383,.428],31,41),
  ],
};

// The last carriage is the one from the inspection. On one route the woman
// who shielded us gets the microphone. On the other, Ma hears her own voice
// playing to the whole city. Everyone stands in the moving car's coordinates.
const out:Point=[2.65,1.74,-.22], glass:Point=[1.45,1.415,-2.03];
const carriers = ['ma','pang','chow','hawk','seven'];
// Hold an individual face, or stack the pair in depth, on an upright phone.
// A wide shot cropped to the centre would leave only the gap between them.
const upright: Readonly<Record<string, NonNullable<Shot['tall']>>> = {
  'Watch your hands': { frame:[[-.546,1.136,1.272]],from:[-1.26,1.33,-.569],to:[-1.184,1.211,-.091],fov:69 },
  'My shop': { frame:[[-.052,1.384,1.12]],from:[.357,1.353,.201],to:[.27,1.337,.285],fov:56 },
  'At the microphone': { frame:[[.012,1.313,1.036]],from:[.292,1.382,.119],to:[.237,1.396,.207],fov:64 },
  'Us': { frame:[[.092,1.37,1.091]],from:[.559,1.355,.299],to:[.538,1.351,.348],fov:51 },
  'Leave him on': { frame:[[.313,1.539,-.482]],from:[1.236,1.363,.277],to:[1.187,1.367,.233],fov:55 },
  'Listen': { frame:[[.91,1.467,-2.124]],from:[.617,1.247,-.234],to:[.684,1.391,-.366],fov:52 },
  'Two taps': { frame:[[1.371,1.393,-2.045]],fov:51 },
  'A saved seat': { frame:[[.908,1.538,-2.127]],from:[1.386,1.322,-1.081],to:[1.356,1.361,-1.11],fov:61 },
  'Tomorrow': { frame:[[-.16,1.419,-1.106]],from:[.477,1.448,-2.041],to:[.369,1.448,-1.946],fov:56 },
  'The whole day': { frame:[[.409,1.542,-1.997]],from:[-.49,1.321,-1.119],to:[-.421,1.314,-1.244],fov:48 },
  'Still warm': { frame:[[.223,1.161,-1.574]],from:[-.411,1.315,-3.562],to:[-.38,1.422,-3.656],fov:84 },
};
function portrait(shot: Shot): Shot {
  return upright[shot.name] ? { ...shot, tall:upright[shot.name] } : shot;
}

function ending(pursuit:boolean, spared:boolean):SceneData{
  const proof = spared ? 'hawk.live' : 'ling.tape';
  const speaker = pursuit ? 'ma.order' : 'tenant.order';
  const signature = pursuit ? 'ma.count' : 'tenant.count';
  const guests: SceneData['cast'] = pursuit ? {} : {
    tenant:{at:[-.345,1.27] as const,facing:-2.26,height:1.56},
    boy:{at:[-1.06,.727] as const,facing:.91,height:1.16},
  };
  const cut: Shot[] = pursuit ? [
    track(0,'Chief access',[-.183,1.222,.211],[.332,1.295,.353],[.233,1.267,.31],34,53),
    track('ma.air-.12','What have you done',[-.211,1.389,.328],[.733,1.458,.095],[.591,1.428,.013],35,49),
    track('ling.picture-.21','All nine rings',[1.374,2.36,0],[-.364,1.87,-.236],[-.292,1.943,-.097],42,82),
    track('you.read-.24','Read it',[.147,1.522,-.463],[.616,1.376,.283],[.431,1.36,.263],41,54),
    track('ma.order-.32','The empty aisle',[-.29,1.53,.44],[-.63,1.65,2.73],[.27,1.5,2.34],40,55),
    track('ma.count-.28','The signature',[.268,1.526,-.529],[1.09,1.298,.253],[.961,1.344,.145],32,47),
    track('ling.lost-.38','Who we left',[-.29,1.431,.44],[.31,1.31,-.29],[.36,1.41,-.14],33,46),
    track('chow.holding-.2','A voice below',[-.22,1.147,.197],[.359,1.278,.23],[.308,1.216,.169],38,55),
  ] : [
    track(0,'Watch your hands',[-.683,1.162,1.089],[-1.323,1.259,-.312],[-1.169,1.123,.51],48,65),
    track('ling.aerial-.18','All together',[-.208,1.366,.538],[.812,1.482,.911],[.661,1.491,.878],37,53),
    track('tenant.hearing-.34','My shop',[.018,1.383,1.131],[.379,1.301,.317],[.259,1.314,.339],32,47),
    track('you.read-it-.16','Will you read it',[.147,1.522,-.463],[.597,1.372,.288],[.463,1.365,.265],41,54),
    track('tenant.order-.36','At the microphone',[.019,1.279,1.114],[.696,1.383,.484],[.528,1.414,.566],42,55),
    track('tenant.count#2','Us',[.07,1.414,1.27],[.43,1.37,.56],[.32,1.44,.64],30,41),
    track('ling.screens-.43','Passing it up',[1.374,2.36,0],[-.31,1.894,-.263],[-.29,1.936,-.13],41,82),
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
    moves:{
      ...(!pursuit?{
        boy:[{t:1.331,to:[-.39,1.938] as const,speed:.987}],
        tenant:[{t:1.426,to:[.07,1.27] as const,speed:.396}],
      }:{}),
      // Turn away from the window and step inside the strap rail for the reply.
      courier:[{t:proof+'-.39',to:[.776,-2.184],speed:1.11},{t:'ling.tomorrow+.36',to:[.516,-2.093],speed:.53}],
      ling:[{t:'you.record-.36',to:[-.249,-1.079],speed:.99}],
    },
    turns:{
      ...(!pursuit?{
        tenant:[{t:'ling.aerial-.37',to:'ling:feet' as const}],
        boy:[{t:3.32,to:'tenant:feet' as const}],
      }:{}),
      courier:[{t:'pang.timetable',to:out},{t:proof+'+1.4',to:glass},{t:'ling.tomorrow',to:'ling:feet'}],
      ling:[{t:signature,to:'courier:feet'},{t:'ling.above-.31',to:glass},{t:'you.two-taps#2',to:'courier:feet'}],
    },
    looks:{
      courier:[{t:0,at:'ling:eyes'},{t:speaker,at:pursuit?out:'tenant:eyes'},{t:'pang.timetable',at:out},
        {t:'you.record',at:'ling:eyes'},{t:'ling.above',at:glass},{t:'ling.tomorrow',at:'ling:eyes'},{t:'seven.bowls',at:glass},{t:'seven.bowls#3',at:'ling:eyes'}],
      ling:[{t:0,at:pursuit?'courier:chest':'tenant:eyes'},{t:signature,at:'courier:eyes'},{t:'pang.timetable',at:out},
        {t:'you.record',at:'courier:eyes'},{t:'ling.above-.21',at:glass},{t:'you.two-taps#3',at:'courier:eyes'}],
      ...(!pursuit?{tenant:[{t:0,at:'boy:eyes' as const},{t:'ling.aerial',at:'ling:eyes' as const},
        {t:'you.read-it',at:'courier:eyes' as const},{t:'tenant.order',at:'ling:chest' as const},{t:'tenant.count',at:out}]}:{}),
    },
    faces:{
      ling:[{t:0,pose:{press:.67,squint:.29}},{t:'ling.above',pose:{browUp:.47}},{t:'you.two-taps',pose:{browSad:.61}},{t:'seven.bowls',pose:{browSad:.36,press:.17}}],
      courier:[{t:0,pose:{browDown:.48}},{t:signature,pose:{press:.61,squint:.41}},
        {t:'you.two-taps',pose:{browSad:.74,press:.48}},{t:'you.whole-day',pose:{browUpL:.29,browSad:.46}}],
    },
    sounds:[{t:0,sound:'monorail_chime'},{t:'you.two-taps-1.66',sound:'pane_tap',at:[1.45,1.415,-2.03]},{t:'you.two-taps-1.36',sound:'pane_tap',at:[1.45,1.415,-2.03]}],
    music:[{t:0,mood:'silence'}],
    shots:[
      ...cut,
      track('pang.timetable-.23','Departure board',[1.374,2.35,.012],[-.183,2.044,.435],[-.271,2.048,.326],43,82),
      track('you.record-.26','Leave him on',[.25,1.529,-.496],[1.125,1.347,.191],[.974,1.359,.149],35,47),
      track(proof+'-.12','The shooter',[-.25,1.401,-1.11],[.46,1.39,-1.8],[.42,1.437,-1.674],36,49),
      track('ling.above-.16','Listen',[.19,1.44,-1.643],[.894,1.228,-.34],[.92,1.429,-.379],54,72),
      track('you.two-taps-2.37','Two taps',glass,[.91,1.495,-1.647],[1.023,1.423,-1.667],32,46),
      track('you.two-taps-.46','A saved seat',[.807,1.559,-2.139],[1.348,1.373,-1.413],[1.357,1.402,-1.51],43,57),
      track('ling.tomorrow-.33','Tomorrow',[-.201,1.428,-1.169],[.514,1.458,-1.86],[.402,1.434,-1.791],29,45),
      track('you.whole-day-1.31','The whole day',[.439,1.551,-1.989],[-.442,1.358,-1.178],[-.346,1.426,-1.267],29,41),
      track('seven.bowls-1.13','Still warm',[.104,1.406,-1.586],[-.939,1.287,-2.736],[-1.201,1.376,-2.686],46,85),
    ].map(portrait),
  };
}
export const BROADCASTS = [ending(false,false),ending(false,true),ending(true,false),ending(true,true)] as const;
export const broadcast = (pursuit:boolean,spared:boolean) => BROADCASTS[Number(pursuit)*2+Number(spared)];
