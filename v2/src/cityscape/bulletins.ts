import * as T from 'three/webgpu';
import type { Chapter } from '../chapter/chapter';
import { transmission, type Signal } from '../chapter/relay';
import type { Vec } from '../core/hook';
import { DISTRICTS, SQUARE_Y as Y, type District } from '../ground/atlas';
import { POSTS } from '../places/stack/notices';
import type { ScenePlayer } from '../scene/player';
import type { View } from '../render/view';
import { chalkFish, chalkPaint } from './chalk-fish';
import { ROAD_SCREEN } from './workrooms';
import { Fittings as Geo, lettering, metalwork } from './fixtures';

const ink='#142426', yellow='#ffe19a', paper='#ffeed2', ruby='#ba361b', sea='#9bedc6';
const rust=0x693017, paint=0x204f4b, gold=0xcc8e40, steel=0x292d30, brass=0xd4ab64;
type Canvas=CanvasRenderingContext2D;

function letter(c:Canvas,words:string,x:number,y:number,px:number,w:number,colour:string,font='sans-serif') {
  c.font='900 '+px+'px '+font;c.fillStyle=colour;c.textAlign='left';c.textBaseline='middle';
  c.fillText(words,x,y,w);
}
function poly(c:Canvas,fill:string,...pts:number[]) {
  c.fillStyle=fill;c.beginPath();c.moveTo(pts[0],pts[1]);
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  c.closePath();c.fill();
}
function disc(c:Canvas,x:number,y:number,r:number,color:string) {
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
}

function courier(c:Canvas) {
  // A woodcut for the recovery circular. The case and the edge of the
  // scarf are the only clear identifiers, even in a poor transmission.
  c.save();c.translate(224,298);disc(c,0,0,175,'#f1bb60');disc(c,0,0,161,'#fde2a5');
  poly(c,ink,-165,202,-128,91,-52,60,-35,12,62,11,58,55,133,84,174,209);
  poly(c,'#31575c',-149,187,-113,107,-65,79,14,130,55,199,-8,199,-53,144,-72,178);
  poly(c,'#456467',62,85,89,89,125,125,121,157,86,129,51,118);
  poly(c,ink,-69,-58,-45,28,-20,64,47,67,70,29,94,15,73,-20,80,-61);
  poly(c,'#af6247',32,26,64,7,71,22,58,42,25,58);
  poly(c,ink,-214,4,-47,-122,9,-162,213,-53,211,-41,54,-9,-115,11,-212,16);
  poly(c,'#784930',-183,-4,7,-148,176,-62,115,-50,-109,-8);
  for(let i=0;i<30;i++){
    const p=-182+12.6*i,y=-4-(p+182)*.15;
    poly(c,i%4===1?'#eea35b':'#eaca87',6,-150,p,y,p+6,y-1);
  }
  poly(c,'#c0381a',-112,-28,123,-69,146,-63,-130,-13);
  poly(c,ruby,-68,22,-34,35,45,45,78,31,61,71,-5,100,-78,69,-162,106,-86,51);
  poly(c,'#f57a34',-56,48,-16,58,64,55,-6,83);
  poly(c,ruby,-71,54,-112,41,-182,53,-207,78,-157,63,-115,72);
  c.translate(63,167);c.rotate(-.39);
  c.fillStyle='#213e42';c.strokeStyle=ink;c.lineWidth=10;c.fillRect(-91,-38,182,79);c.strokeRect(-91,-38,182,79);
  c.strokeStyle=yellow;c.lineWidth=5;c.strokeRect(-83,-29,164,58);
  for(const x of [-65,64]){
    c.fillStyle=ink;c.fillRect(x-4,-32,8,63);
    disc(c,x,-19,3,paper);disc(c,x,19,3,paper);
  }
  disc(c,0,0,21,ink);disc(c,0,0,16,ruby);disc(c,0,0,8,yellow);
  c.restore();
}
function picture(id:Signal) {
  return lettering(960,600,c=>{
    const hunt=id==='reward', line=id==='line', seal=id==='seal';
    const field=hunt?'#8c251d':line?'#093538':seal?'#253d54':'#603126';
    const light=hunt?yellow:line?sea:seal?'#a3e8ff':'#ffcc74';
    c.fillStyle=field;c.fillRect(0,0,960,600);
    c.fillStyle=light;c.fillRect(0,0,960,78);
    letter(c,'九龍城   /   09',28,42,46,354,field);
    letter(c,hunt?'RECOVERY NOTICE':line?'THROUGH-TOWER RAIL':seal?'CHIEF ACCESS':'PASSENGER RELAY',415,42,41,502,field);
    if(hunt){
      courier(c);
      letter(c,'懸 賞',466,180,129,438,paper,'serif');
      letter(c,'5 YEARS',458,299,111,463,yellow);
      letter(c,'RENT',456,423,145,441,yellow);
    } else if(line){
      // Four stops in the same order as the train, with a station dot at
      // each interchange and the copper line passing through the tower.
      for(let i=0;i<9;i++){
        c.fillStyle=i%2?'#0f4b4b':'#134f4c';const y=460-(i*109%271);
        c.fillRect(i*52+24,y,48,71+458-y);
      }
      c.fillStyle=yellow;c.fillRect(0,301,473,14);
      c.fillStyle=paper;c.fillRect(37,223,358,77);
      poly(c,paper,395,223,409,226,457,269,462,287,454,300,385,300);
      poly(c,ink,388,232,401,232,438,264,388,264);
      for(let i=0;i<9;i++) {
        c.fillStyle=ink;c.fillRect(46+38*i,235,32,32);
        if(i%3===1)c.fillRect(45+38*i,274,34,23);
      }
      c.fillStyle=ruby;c.fillRect(37,266,412,8);
      letter(c,'穿樓快線',27,153,85,410,light,'serif');
      letter(c,'NINE RINGS',28,409,63,422,paper);
      c.fillStyle=light;c.fillRect(479,145,8,292);
      for(const [i,d] of (['station','square','market','steps'] as const).entries()){
        const y=145+97*i;
        disc(c,483,y,22,yellow);disc(c,483,y,10,ink);
        letter(c,DISTRICTS[d].name,533,y,49,393,paper);
      }
    } else {
      // The sealed original is in the control room. The passengers put a
      // handwritten copy on the railway instead.
      c.save();c.translate(678,290);c.rotate(-.14);
      c.strokeStyle=light;c.lineWidth=7;
      for(let j=1;j<=9;j++){c.beginPath();c.arc(0,0,j*27,0,Math.PI*2);c.globalAlpha=.12+.01*(10-j);c.stroke();}
      c.restore();
      letter(c,seal?'工程處命令':'乘客轉發',35,152,82,489,light,'serif');
      letter(c,'00.00',622,151,94,300,paper);
      letter(c,'CUT AWAY THE LOWER RING',29,249,63,890,paper);
      letter(c,'40,000',20,392,171,577,light);
      letter(c,'RESIDENTS',626,355,58,286,paper);
      letter(c,'OCCUPIED',626,430,58,286,paper);
    }
    c.fillStyle=ink;c.fillRect(0,516,960,84);
    letter(c,hunt?'LIVE CARRIER   /   REPORT THE ARM':line?'KEEP CLEAR OF THE YELLOW LINE':'SIGNED   /   CHIEF ENGINEER MA',31,560,45,898,paper);
    // Shadow mask, with a slight reflection of the glass at the top.
    const gloss=c.createLinearGradient(0,0,0,370);
    gloss.addColorStop(0,'#d8ffff32');gloss.addColorStop(1,'#d8ffff00');
    c.fillStyle=gloss;c.fillRect(0,0,960,370);
    c.fillStyle='#040c0a38';for(let i=0;i<600;i+=4)c.fillRect(0,i,960,1);
  });
}

function deck(d:District) {
  return lettering(768,864,c=>{
    c.fillStyle='#3e291e';c.fillRect(0,0,768,864);
    c.fillStyle='#764534';c.fillRect(10,10,748,844);
    c.fillStyle='#182e2a';c.fillRect(24,22,720,240);
    letter(c,'街坊互助',49,101,129,626,yellow,'serif');
    letter(c,'WORK BOARD',55,212,73,622,paper);
    letter(c,DISTRICTS[d].zh,52,319,68,600,paper,'serif');
    for(const [i,[title,cn]] of [['CLEAR','清場'],['HUNT','懸賞'],['RECOVER','尋物'],['ESCORT','同行']].entries()){
      c.save();c.translate(203+357*(i%2),482+243*(i>>1));c.rotate([.05,-.038,-.077,.031][i]);
      c.fillStyle=ink;c.fillRect(-147,-100,316,225);
      c.fillStyle=i%3===0?'#eccfa0':'#ffedcb';c.fillRect(-154,-106,310,219);
      letter(c,cn,-127,-39,68,197,ruby,'serif');letter(c,title,-126,31,43,229,ink);
      for(let j=0;j<3;j++) { c.fillStyle='#947351';c.fillRect(-124,67+11*j,j===2?179:243,3); }
      disc(c,0,-92,11,'#3e1d12');disc(c,-2,-94,9,'#ca5c2f');
      c.restore();
    }
  });
}

function chassis(g:Geo,foot:boolean) {
  // A stepped steel case bolts to the wall or the rail. Reinforced legs in
  // Tower Yard keep the ticket dispenser off the wet pavement.
  if(foot){
    for(const x of [-.942,.942]){
      g.hex(steel).box(.113,.85,.176,x,-1.32,0);
      g.hex(rust).box(.293,.23,.268,x,-1.627,0);
    }
    g.hex(steel).box(2.133,.12,.22,0,-1.11,0);
  }
  g.hex(steel).box(2.603,1.791,.268,0,0,0);
  g.hex(paint).box(2.551,1.751,.081,0,0,.127);
  g.hex(gold).box(2.59,.021,.05,0,.847,.153);
  g.hex(steel).box(1.498,.995,.168,-.46,.142,.198);
  g.hex(brass).box(1.463,.945,.157,-.46,.142,.212);
  g.hex(steel).box(1.451,.93,.153,-.46,.142,.218);
  g.hex(rust).box(.883,1.556,.113,.777,0,.178);
  for(let i=0;i<22;i++)g.hex(steel).box(.021,.19,.071,-1.13+i*.035,-.572,.186);
  g.hex(steel).box(.57,.224,.091,-.082,-.58,.203);
  for(let i=0;i<6;i++)g.hex(i>3?0xd4b886:0xb13e23).box(.061,.112,.096,-.293+.085*i,-.566,.246);
  for(const x of [-1.242,.281,1.236])for(const y of [-.783,.771]){
    g.hex(brass).drum(.027,.027,.036,7,x,y,.183,'z');
    g.hex(steel).box(.026,.004,.01,x,y,.202);
  }
  g.hex(paint).box(2.728,.082,.565,0,.907,.112);
  g.hex(gold).box(2.713,.019,.035,0,.873,.37);
  g.hex(steel).box(2.63,.074,.473,0,-.923,.094);
}
const pane=(width:number,height:number,x:number,y:number,z:number,m:T.Material)=>{
  const mesh=new T.Mesh(new T.PlaneGeometry(width,height),m);
  mesh.position.set(x,y,z);return mesh;
};
function kiosk(post:typeof POSTS[number],metal:T.Material,monitor:T.Material){
  const root=new T.Group(),g=new Geo();
  chassis(g,post.district==='station');
  const shell=metalwork(g,metal);
  const sign=pane(.844,1.508,.777,0,.24,deck(post.district));
  const screen=pane(1.416,.885,-.46,.142,.302,monitor);
  root.add(shell,sign,screen);
  root.name='Work board · '+post.district;
  root.rotation.y=post.yaw;root.position.set(post.x,Y+post.y+1.745,post.z);
  return {root,screen,d:post.district};
}
function railway(rail:View['lines'][number],monitor:T.Material,metal:T.Material){
  if(!rail)return [];
  return rail.cars.map((car,i)=>{
    // To the left of a saloon gangway, inside the moving carriage. The
    // destination display above the door stays visible during a bulletin.
    const d=i===0?-1:1, root=new T.Group(), g=new Geo();
    g.hex(steel).box(.64,.438,.061);
    g.hex(brass).box(.59,.379,.039,0,0,.018);
    const tv=pane(.568,.355,0,0,.04,monitor);
    root.add(metalwork(g,metal),tv);
    root.position.set(1.063*d,1.566,4.36*d);
    root.rotation.y=d===1?Math.PI:0;
    root.name='Saloon repeater '+(i+1);
    car.group.add(root);
    return tv;
  });
}
function screen(x:number,y:number,z:number,yaw:number,w:number,metal:T.Material,mat:T.Material){
  const g=new Geo(),root=new T.Group(),h=w*.625;
  g.hex(steel).box(w+.32,h+.42,.246);
  g.hex(gold).box(w+.117,h+.112,.148,0,0,.071);
  g.hex(steel).box(w+.095,h+.084,.149,0,0,.08);
  for(let i=-.46;i<.49;i+=.06)g.hex(0x44444a).box(w*.033,.06,.04,w*i,-h*.5-.111,.121);
  for(const side of [-1,1])g.hex(steel).box(.22,h+.98,.18,side*w*.413,0,-.16);
  const display=pane(w,h,0,0,.169,mat);
  root.add(metalwork(g,metal),display);
  root.rotation.y=yaw;root.position.set(x,Y+y,z);
  return {root,display};
}

function fish() {
  const g=new Geo();
  // Above Mei's lock, then across the aprons to the two exits. Leave the
  // long trail to the platform for the emergency in the last mission.
  g.at(-92.013,Y+2.087,-32.889,0,Math.PI/2,.047);
  chalkFish(g,.728);g.pop();
  for(const [x,z,yaw,h] of [
    [-88.39,-31.38,0,.825],[-84.979,-32.38,1.039,1.073],
    [-77.103,-24.71,-1.29,.994],[-68.47,-24.676,-1.28,1.118],
  ]){
    g.at(x,Y+.03,z,yaw);chalkFish(g,h);g.pop();
  }
  return new T.Mesh(g.build(),chalkPaint());
}
const near=(a:Vec,p:Vec,reach:number)=>
  Math.abs(p.y-a.y)<reach*.72 && (p.x-a.x)**2+(p.z-a.z)**2<reach*reach;

export class Bulletins {
  private boards;
  private marks=fish();
  private train;
  private streets;
  private pictures=new Map<Signal,T.MeshBasicMaterial>();
  private last:Signal='line';
  private channel(id:Signal){
    if(!this.pictures.has(id))this.pictures.set(id,picture(id));
    return this.pictures.get(id)!;
  }
  constructor(scene:T.Scene,view:View,private readonly c:Chapter,private readonly player:ScenePlayer) {
    const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.32,roughness:.62});
    const initial=this.channel('line');
    this.boards=POSTS.map(s=>kiosk(s,metal,initial));
    this.train=view.lines.flatMap(l=>railway(l,initial,metal));
    this.streets=[
      screen(...ROAD_SCREEN,metal,initial),
      screen(44.8,13.76,16.559,Math.PI,3.016,metal,initial),
      screen(-19,15.45,-45.98,Math.PI,4.159,metal,initial),
    ];
    scene.add(this.marks);
    for(const {root} of [...this.boards,...this.streets])scene.add(root);
  }
  update(eye:Vec){
    const {log}=this.c.g;
    this.marks.visible=log.flag('chalk')&&Math.abs(eye.y-Y)<18&&(eye.x+80)**2+(eye.z+29)**2<41**2;
    const channel=transmission(log,this.player.main);
    if(channel!==this.last){
      this.last=channel;
      const civic=this.channel(channel==='relay'?'reward':channel), publicCopy=this.channel(channel);
      for(const {screen} of this.boards)screen.material=publicCopy;
      for(const m of this.train)m.material=publicCopy;
      for(const {display} of this.streets)display.material=civic;
    }
    for(const {root} of this.boards)root.visible=near(eye,root.position,46);
    for(const {root} of this.streets)root.visible=near(eye,root.position,88);
  }
}
