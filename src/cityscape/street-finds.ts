import { Vector3 } from 'three/webgpu';
import type { CacheId } from '../chapter/finds';
import { Fittings } from './fixtures';

// Everything from the feet to the stamped tag shares one draw per visible find.
// Local +Z faces the street. Keep the outline legible from a floor away.
const iron = 0x293437, shade = 0x161c20, sea = 0x207274, enamel = 0x43ac9b;
const gold = 0xffc565, brass = 0xc2823c, copper = 0xc76430, rust = 0x763e27;
const red = 0xe63521, oxblood = 0x8a211f, paper = 0xffe2a8, ink = 0x3b2827;
const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const tau = 2 * Math.PI;

function tag(g: Fittings, x: number, y: number, z: number, angle = -.13) {
  g.at(x,y,z,0,0,angle);
  // The rivet reaches through the ticket into the parcel.
  g.hex(brass).cyl(.011,.011,.039,7,0,0,-.035,'z');
  g.hex(oxblood).box(.102,.176,.012,0,-.069,0);
  g.hex(red).box(.098,.168,.009,0,-.068,.008);
  g.hex(gold).drum(.017,.017,.009,9,0,0,.016,'z')
    .box(.079,.008,.004,0,-.135,.013);
  // Square hole of a cash coin.
  g.at(0,-.073,.017,0,0,Math.PI/4).box(.052,.052,.006);
  g.hex(oxblood).box(.023,.023,.008,0,0,.002).pop().pop();
}

function box(g: Fittings, w: number, h: number, d: number, hue: number) {
  g.hex(shade).box(w-.04,.04,d-.04,0,.02,0);
  g.hex(hue).box(w,h-.055,d,0,h/2-.003,0);
  g.hex(brass).box(w+.01,.018,d+.01,0,.044,0);
  g.hex(gold).box(w+.01,.014,d+.01,0,h-.028,0);
  g.hex(iron).box(w-.009,.022,d-.009,0,h-.011,0);
}

function cash(g: Fittings, x: number, y: number, z: number, n: number) {
  g.hex(rust).cyl(.047,.047,n*.013,10,x,y,z);
  for (let i=0;i<n;i++)
    g.hex(i%2 ? brass : gold).cyl(.051,.051,.01,10,x,y+i*.013+.003,z);
  g.hex(ink).box(.027,.003,.027,x,y+n*.013,z);
}

function bell(g: Fittings) {
  box(g,.63,.24,.42,sea);
  g.hex(oxblood).box(.64,.028,.43,0,.254,0);
  g.hex(red).box(.607,.017,.404,0,.273,0);
  for (const x of [-.238,.238]) {
    g.hex(ink).box(.042,.248,.436,x,.151,0);
    g.hex(gold).box(.065,.058,.024,x,.192,.218);
  }
  g.hex(paper).at(.13,.294,.025,.19).box(.22,.024,.27);
  for (let i=0;i<4;i++) g.hex(i===0?oxblood:rust).box(.012,.002,.15-i*.016,.067-i*.038,.013,0);
  g.pop();
  g.at(-.115,.281,0);
  g.hex(brass).lathe([[.166,0],[.16,.02],[.124,.069],[.1,.189],[.075,.215],[.038,.226]],16);
  g.hex(gold).cyl(.174,.168,.016,16,0,.005).cyl(.113,.11,.011,16,0,.133);
  g.hex(rust).cyl(.051,.05,.032,10,0,.219);
  g.hex(ink).cyl(.031,.04,.123,10,0,.247);
  g.hex(gold).cyl(.048,.046,.02,10,0,.36).pop();
  tag(g,.08,.223,.222);
}

function coil(g: Fittings) {
  // Four turns of continuous hose with a coupling trailing onto the tile.
  const path=[V(-.31,.04,.19),V(-.12,.04,.17)];
  for (let i=0;i<=64;i++) {
    const a=i*tau/16;
    path.push(V(Math.sin(a)*.219,.039+i*.0048,Math.cos(a)*.205));
  }
  path.push(V(.151,.395,.215),V(.27,.437,.155));
  g.hex(0x269988).tube(path,.038,7,true);
  for (const side of [-1,1]) {
    g.hex(ink).box(.096,.388,.065,side*.219,.194,0);
    g.hex(gold).box(.1,.07,.061,side*.219,.252,.025);
  }
  g.hex(brass).drum(.055,.055,.119,12,-.302,.055,.19,'x');
  g.hex(iron).drum(.038,.038,.013,10,-.36,.055,.19,'x');
  g.at(.259,.43,.159,.42,0,.28);
  g.hex(brass).drum(.06,.06,.135,8,0,0,0,'x');
  g.hex(gold).drum(.063,.063,.028,12,.051,0,0,'x');
  g.hex(iron).drum(.039,.039,.017,10,.065,0,0,'x').pop();
  tag(g,-.092,.31,.254,.16);
}

function lamp(g: Fittings) {
  g.hex(iron).cyl(.199,.207,.042,16).cyl(.186,.154,.101,16,0,.042);
  g.hex(brass).cyl(.21,.21,.021,16,0,.03).cyl(.187,.187,.02,16,0,.124);
  g.hex(0xf67e1a).cyl(.147,.14,.307,16,0,.14);
  g.hex(0xffdd70).lathe([[.15,.155],[.159,.185],[.145,.39],[.13,.42]],16);
  for (let i=0;i<6;i++) {
    g.at(0,.285,0,tau*i/6).hex(iron).box(.019,.32,.022,0,0,.164).pop();
  }
  for (const y of [.228,.339]) g.hex(brass).cyl(.175,.175,.011,16,0,y,0,'y',false);
  g.hex(sea).cyl(.174,.205,.043,16,0,.432).cyl(.209,.106,.063,16,0,.475);
  g.hex(iron).cyl(.099,.099,.043,14,0,.538);
  g.hex(gold).cyl(.117,.11,.017,14,0,.581);
  g.hex(iron).tube([V(-.184,.45,0),V(-.186,.596,0),V(-.109,.69,0),V(.109,.69,0),V(.186,.596,0),V(.184,.45,0)],.016);
  g.hex(rust).drum(.028,.028,.215,10,0,.69,0,'x');
  g.hex(ink).tube([V(.04,.34,.165),V(.082,.338,.176),V(.095,.397,.179)],.007);
  tag(g,.095,.388,.18,-.19);
}

function brake(g: Fittings) {
  box(g,.67,.127,.394,sea);
  g.hex(iron).drum(.123,.123,.161,14,-.123,.233,0,'z');
  const arc=Array.from({length:10},(_,i)=>V(-.123+Math.cos(.1+i*.245)*.198,.233+Math.sin(.1+i*.245)*.198,-.089));
  g.hex(brass).tube(arc,.025,6,true);
  for (const p of [arc[0],arc[arc.length-1]]) g.hex(rust).tube([p,V(-.123,.233,-.068)],.018);
  for (const p of arc) g.hex(iron).drum(.013,.013,.025,6,p.x,p.y,-.063,'z');
  g.at(-.123,.233,.082,0,0,-.75);
  g.hex(brass).box(.058,.38,.05,0,.19,0);
  g.hex(oxblood).cyl(.055,.044,.176,10,0,.341);
  g.hex(red).sphere(.066,0,.527,0).pop();
  g.hex(copper).drum(.086,.086,.059,12,-.123,.233,.115,'z');
  g.hex(gold).drum(.046,.046,.023,6,-.123,.233,.154,'z');
  for(const x of [.155,.24]) g.hex(brass).cyl(.03,.03,.057,6,x,.127,-.071);
  g.hex(ink).tube([V(.155,.173,-.07),V(.155,.161,.193),V(.155,.093,.204)],.007);
  tag(g,.157,.166,.206,.16);
}

function silk(g: Fittings) {
  g.hex(ink).cyl(.218,.23,.059,18).cyl(.23,.213,.056,18,0,.486);
  g.hex(gold).cyl(.231,.231,.012,18,0,.038).cyl(.23,.23,.013,18,0,.489);
  g.hex(0xb83055).lathe([[.179,.059],[.2,.122],[.174,.369],[.189,.472],[.177,.486]],18);
  g.hex(rust).cyl(.069,.062,.076,14,0,.542);
  g.hex(shade).cyl(.039,.039,.004,12,0,.617);
  for(let i=0;i<11;i++) {
    const y=.09+i*.035;
    const r=.205-Math.min(.025,Math.abs(y-.126)*.106);
    g.at(0,y,0,0,.035,i%2 ? .052 : -.042).hex(i%3 ? 0xed5877 : 0xffab91)
      .drum(r,r,.009,18,0,0,0,'y',false).pop();
  }
  const roll=[V(-.175,.3,.08),V(-.224,.166,.134),V(-.265,.044,.14),
    V(-.311,.015,.054),V(-.358,.012,-.069),V(-.297,.01,-.14)];
  g.hex(0xf24869).tube(roll,.011);
  g.hex(paper).at(0,.27,0,0,.14,-.05).drum(.207,.207,.092,18).pop();
  tag(g,.025,.288,.213,-.22);
}

function goldfish(g: Fittings) {
  box(g,.63,.256,.388,oxblood);
  g.hex(sea).box(.619,.105,.398,0,.133,0);
  for(const x of [-.15,0,.15]) {
    g.hex(brass).box(.119,.057,.023,x,.13,.207);
    g.hex(ink).drum(.015,.015,.022,8,x,.13,.221,'z');
  }
  g.hex(brass).box(.624,.025,.39,0,.265,0);
  g.hex(copper).sphere(.148,-.045,.408,0,14,9,.93,1.32,.95);
  g.hex(gold).sphere(.096,-.1,.368,.003,12,7,.87,1.25,1.26);
  g.at(.133,.426,0);
  for(const side of [-1,1]){
    g.hex(0xe97d22).at(.067,.058*side,0,0,0,.62*side)
      .sphere(.061,0,0,0,9,5,.78,2.1,1).pop();
    g.hex(paper).sphere(.044,-.288,.018,.101*side,10,6);
    g.hex(ink).sphere(.024,-.299,.026,.129*side,8,5);
    g.hex(red).at(-.118,-.026,.119*side,.16*side,0,-.42)
      .sphere(.048,0,0,0,10,6,.85,1.69,.53).pop();
  }
  g.pop();
  g.hex(oxblood).drum(.032,.032,.026,10,-.239,.399,0,'x');
  g.hex(gold).drum(.027,.027,.014,9,-.25,.399,0,'x');
  g.hex(ink).drum(.018,.018,.004,9,-.258,.399,0,'x');
  g.hex(ink).box(.148,.011,.019,-.03,.543,0);
  g.hex(brass).drum(.052,.052,.015,12,-.022,.567,0,'z');
  g.hex(gold).drum(.037,.037,.018,12,-.022,.567,0,'z');
  g.hex(rust).box(.021,.021,.022,-.022,.567,0);
  tag(g,.249,.242,.216);
}

function remedies(g: Fittings) {
  box(g,.661,.256,.43,rust);
  // The lid stays propped up behind two ranks of corked bottles.
  g.at(0,.234,-.19,0,-.27);
  g.hex(ink).box(.665,.361,.055,0,.165,0);
  g.hex(sea).box(.595,.304,.022,0,.165,.028);
  g.hex(brass).tube([V(-.109,.333,0),V(-.105,.401,0),V(.105,.401,0),V(.109,.333,0)],.016);
  g.hex(gold).box(.12,.028,.021,0,.259,.05).box(.028,.121,.021,0,.259,.05);
  g.pop();
  for(const x of [-.29,.29]) g.hex(brass).box(.048,.21,.451,x,.128,0);
  for(const back of [true,false]) for(let i=0;i<4;i++){
    const h=(back ? .213 : .108)+.047*((i+(back?1:0))%2);
    g.at(i*.144-.216,.248,back?-.075:.079);
    g.hex([sea,oxblood,0x3f7248,copper][(i+(back?2:0))%4])
      .lathe([[.06,0],[.06,h-.067],[.048,h-.045],[.026,h-.037],[.026,h]],10);
    g.hex(paper).cyl(.061,.061,.052,10,0,.01,0,'y',false);
    g.hex(brass).cyl(.029,.033,.036,9,0,h-.009);
    g.pop();
  }
  g.hex(gold).box(.148,.093,.034,0,.181,.225);
  tag(g,.018,.214,.253);
}

function packet(g: Fittings) {
  // Water has darkened the bottom folds below the knotted cord.
  g.hex(iron).box(.528,.039,.317,0,.02,0);
  g.hex(0xd4ac70).box(.597,.218,.363,0,.129,0);
  for(const side of [-1,1]){
    g.at(side*.262,.13,0,0,0,-.42*side);
    g.hex(paper).box(.113,.209,.378);
    g.hex(0xb08a59).box(.099,.039,.381,0,-.086,0).pop();
  }
  g.hex(0xf5c580).box(.624,.034,.38,0,.245,0);
  for(const x of [-.174,.174]) {
    g.hex(iron).box(.034,.268,.401,x,.135,0);
    g.hex(enamel).box(.018,.274,.413,x,.138,0);
  }
  g.hex(sea).box(.725,.275,.025,0,.138,0);
  for(const s of [-1,1]) {
    g.hex(sea).tube([V(0,.276,0),V(s*.093,.331,-.051),V(s*.142,.329,.018),
      V(s*.113,.28,.061),V(0,.276,0),V(s*.06,.274,.185),V(s*.092,.171,.214)],.011);
  }
  g.at(0,.158,.184,0,0,.066);
  g.hex(paper).box(.234,.111,.014);
  for(let i=0;i<4;i++)g.hex(ink).box(.099-i*.014,.006,.005,-.032,.027-i*.017,.008);
  g.pop();
  tag(g,.09,.204,.216,.19);
}

function film(g: Fittings) {
  box(g,.573,.17,.41,iron);
  g.hex(sea).box(.59,.074,.411,0,.199,0);
  for (const x of [-.203,.203]) g.hex(brass).box(.052,.092,.424,x,.185,0);
  g.at(-.023,.214,-.016,0,-.31,.046);
  g.hex(shade).box(.351,.445,.018,0,.221,0);
  g.hex(0x194564).box(.319,.393,.012,0,.221,.012);
  g.hex(0xb3ebeb).box(.015,.313,.008,0,.229,.019);
  for (const side of [-1,1]) {
    g.hex(0xb3ebeb).tube([V(.002,.343,.021),V(.079*side,.365,.021),V(.126*side,.354,.021)],.011,5);
    for (let i=0;i<6;i++) {
      const y=.333-i*.032,w=.085+.031*Math.sin(i*.57);
      g.hex(i%2 ? 0x69a9c7 : 0x88d1e0).tube([V(0,y,.021),V(.71*w*side,y-.011,.021),
        V(w*side,y-.032,.021),V(.8*w*side,y-.054,.021),V(.36*w*side,y-.063,.021)],.006,4);
    }
  }
  g.hex(paper).box(.052,.014,.006,.11,.045,.022);
  g.pop();
  tag(g,-.076,.194,.214);
}

function wages(g: Fittings) {
  // Salary envelopes are still tied into a bundle. One is open.
  g.at(-.074,0,-.012,.16);
  for(let i=0;i<5;i++) {
    g.at(Math.cos(i*2)*.009,.026+i*.053,0,.038*Math.sin(i));
    g.hex(oxblood).box(.462,.052,.309);
    g.hex(i%2 ? red : 0xd54218).box(.469,.037,.315,0,.002,0);
    g.hex(paper).box(.318,.009,.007,0,.003,.158).pop();
  }
  g.hex(gold).box(.045,.269,.326,-.067,.135,0).box(.475,.27,.028,0,.135,0);
  g.hex(paper).box(.12,.007,.212,.094,.265,0);
  for (let i=0;i<3;i++)g.hex(ink).box(.011,.004,.094-i*.012,.126-i*.031,.27,-.021);
  g.hex(red).box(.036,.004,.034,.067,.27,.069);
  tag(g,-.069,.234,.175,-.17);
  g.pop();
  cash(g,.242,0,.093,10);
  cash(g,.266,0,-.029,17);
  cash(g,.342,0,.063,5);
  cash(g,.238,0,-.142,4);
  g.at(-.063,.276,-.012,-.082);
  g.hex(paper).box(.437,.013,.253);
  g.hex(oxblood).box(.316,.016,.263,-.053,.008,0);
  g.hex(red).at(.024,.018,0,.28).box(.159,.003,.192).pop();
  g.hex(gold).cyl(.037,.037,.005,10,.058,.02,0).pop();
}

function brush(g: Fittings) {
  // The brush and a folded inspection mirror ride in a canvas carrier.
  g.hex(iron).cyl(.192,.204,.057,14);
  g.hex(sea).lathe([[.199,.05],[.222,.103],[.202,.27],[.195,.343]],14);
  g.hex(ink).cyl(.194,.194,.017,14,0,.306);
  g.hex(brass).cyl(.203,.203,.022,14,0,.324,0,'y',false);
  for(const s of [-1,1]){
    g.hex(rust).tube([V(.151*s,.296,.145),V(.194*s,.379,.123),V(.181*s,.399,-.094),V(.13*s,.289,-.149)],.021);
  }
  g.at(-.055,.304,.035,0,0,.36);
  g.hex(copper).cyl(.018,.018,.486,8);
  for(let i=0;i<7;i++){
    g.at(0,.253+i*.027,0,i*.31);
    const r=.113-.003*(i-3)**2;
    g.hex(i%2 ? iron : ink).drum(r,r*.93,.019,12);
    for(let j=0;j<4;j++) g.at(0,0,0,j*Math.PI/4).box(2*r+.045,.012,.012).pop();
    g.pop();
  }
  g.hex(gold).cyl(.033,.027,.031,8,0,.446).pop();
  g.at(.075,.304,0,.14,0,-.33);
  g.hex(brass).cyl(.025,.025,.187,10);
  g.hex(iron).drum(.094,.094,.036,14,0,.248,0,'z');
  g.hex(0xb6dbcd).drum(.077,.077,.015,14,0,.248,.019,'z').pop();
  // A soot-stained line and its brass end.
  for(let i=0;i<3;i++) g.hex(i===2 ? brass : 0xd3ae71).cyl(.226,.226,.025,16,0,.133+i*.031,0,'y',false);
  g.hex(brass).tube([V(.179,.22,.131),V(.227,.12,.154),V(.259,.015,.17),V(.346,.015,.127)],.013);
  g.hex(gold).drum(.031,.031,.054,9,.342,.031,.13,'x');
  tag(g,0,.296,.23);
}

function kettle(g: Fittings) {
  g.hex(iron).cyl(.161,.192,.057,18);
  g.hex(copper).lathe([[.183,.04],[.225,.068],[.255,.144],[.255,.218],
    [.212,.317],[.146,.36],[.147,.396],[.133,.397],[.132,.354]],20);
  g.hex(rust).cyl(.256,.257,.019,20,0,.161,0,'y',false);
  g.hex(gold).cyl(.152,.152,.012,20,0,.377,0,'y',false);
  g.hex(ink).cyl(.138,.138,.031,18,0,.333);
  for(let i=0;i<5;i++){
    const a=tau*i/5;
    cash(g,.082*Math.cos(a),.36,.082*Math.sin(a),3+(i*3)%4);
  }
  cash(g,0,.433,0,1);
  g.hex(iron).tube([V(-.19,.28,0),V(-.226,.424,0),V(-.201,.536,0),V(-.12,.627,0),
    V(.12,.627,0),V(.201,.536,0),V(.226,.424,0),V(.19,.28,0)],.021,8);
  g.hex(ink).drum(.037,.037,.246,10,0,.627,0,'x');
  for (const s of [-1,1]) {
    g.hex(brass).drum(.041,.041,.051,10,s*.211,.291,0,'x');
    g.hex(gold).drum(.04,.04,.022,10,s*.108,.627,0,'x');
  }
  g.at(-.216,.181,0,0,0,.87);
  g.hex(copper).cyl(.09,.031,.248,14);
  g.hex(brass).cyl(.034,.057,.062,14,0,.241);
  g.hex(iron).cyl(.04,.04,.004,14,0,.301).pop();
  g.hex(rust).tube([V(.219,.299,0),V(.188,.312,.119),V(.09,.278,.225)],.009);
  tag(g,.09,.279,.232,.19);
}

const craft: Record<CacheId, (g: Fittings) => void> = {
  'square-bell-tin': bell, 'square-parts': coil,
  'coach-lamp': lamp, 'shed-handle': brake,
  'silk-cord': silk, 'carp-brass': goldfish,
  'herb-box': remedies, 'rain-catch': packet,
  'shadow-film': film, 'gate-wages': wages,
  'draft-kit': brush, 'family-ledge': kettle,
};

export function cacheModel(id: CacheId) {
  const g = new Fittings();
  craft[id](g);
  return g;
}
