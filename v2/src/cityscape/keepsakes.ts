import * as T from 'three/webgpu';
import type { Vec } from '../core/hook';
import type { Chapter } from '../chapter/chapter';
import type { LampField } from '../look/lamps';
import { BACKROOMS, local, type Room } from '../places/stack/backrooms';
import { Fittings as Geo, lettering, metalwork } from './fixtures';
import { DayOff } from './day-off';

type Chime=(id:'lever'|'bell'|'seal_relight'|'door',pos:Vec,pitch:number,volume:number)=>void;
const ivory=0xe3c99f,coal=0x121b20,steel=0x92918a,oak=0x6f3820,brass=0xcb9144,red=0xb52b12,green=0x1f534c;
const PI=Math.PI;
const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
const rnd=(i:number)=>.5+.5*Math.sin(i*329.91+7.32);
const up=(age:number)=>{const x=Math.min(1,Math.max(0,age));return x*x*(3-2*x);};
function put<M extends T.Object3D>(m:M,x:number,y:number,z:number,ry=0,rx=0,rz=0){
  m.position.set(x,y,z);m.rotation.set(rx,ry,rz,'YXZ');return m;
}
function enamel(g:Geo){
  const m=metalwork(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,metalness:.18,roughness:.69}));
  m.castShadow=true;
  return m;
}
function glow(g:Geo,color:number,brightness=1){
  return metalwork(g,new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(brightness),side:T.DoubleSide}));
}
function sign(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void){
  return new T.Mesh(new T.PlaneGeometry(w,h),lettering(768,384,paint));
}
function stencil(w:number,h:number,a:string,b:string,fill='#253533'){
  return sign(w,h,c=>{
    c.fillStyle=fill;c.fillRect(0,0,768,384);
    c.fillStyle=c.strokeStyle='#e6d2ae';c.lineWidth=7;c.strokeRect(16,16,736,352);
    c.textAlign='center';c.font='800 179px serif';c.fillText(a,384,209,668);
    c.font='bold 83px sans-serif';c.fillText(b,384,320,664);
    for(const x of [32,736])for(const y of [32,352]){
      c.fillStyle='#90806c';c.beginPath();c.arc(x,y,9,0,6.3);c.fill();
    }
  });
}
type Setup={g:Geo;root:T.Group;r:Room;chime:Chime};
type Setter=(c:Chapter,t:number,done:boolean,age:number)=>number;
function clocks({g,root,r,chime}:Setup):Setter{
  const z=.195-r.depth;
  const hands:T.Mesh[]=[];
  for(let i=0;i<3;i++){
    const x=(i-1)*1.32,y=i===1?2.12:1.891,a=[.43,.56,.356][i];
    g.hex(i===0?brass:i===1?coal:green).drum(a+.062,a+.058,.203,36,x,y,z+.104,'z');
    g.hex(brass).drum(a+.023,a+.016,.053,36,x,y,z+.217,'z');
    g.hex(ivory).drum(a,a,.011,36,x,y,z+.244,'z');
    for(let k=0;k<60;k++){
      g.at(x,y,z+.258,0,0,k*PI/30).hex(coal).box(k%5?.008:.024,k%5?.034:a*.18,.011,0,a*.87).pop();
    }
    g.at(x,y,z+.267,0,0,1.147).hex(coal).box(.042,a*.556,.016,0,a*.278).pop();
    g.at(x,y,z+.283,0,0,-1.02).hex(coal).box(.036,a*.814,.016,0,a*.407).pop();
    g.hex(brass).drum(.049,.049,.064,9,x,y,z+.293,'z');
    const needle=new Geo().hex(red).box(.02,a,.012,0,a*.31);
    const m=put(enamel(needle),x,y,z+.309); hands.push(m);root.add(m);
    g.hex(steel).box(.247,.138,.244,x,.902,z+.499);
    g.hex(i===2?green:brass).drum(.066,.068,.228,14,x,.93,z+.68,'z');
    for(const k of [-1,1])g.hex(brass).box(.069,.091,.024,x+k*.057,.93,z+.803);
  }
  for(let k=0;k<2;k++)for(const s of [-1,1]){
    const x=s*(r.width-.302),z=-1.156-k*1.883;
    g.hex(green).box(.269,2.38,1.41,x,1.281,z);
    for(let i=0;i<6;i++)for(let j=0;j<3;j++){
      g.hex(i%3===0?0x783926:0x384c43).box(.087,.36,.443,x-.164*s,.32+i*.382,z+.46*(j-1));
      g.hex(brass).box(.032,.096,.167,x-.218*s,.329+i*.382,z+.46*(j-1));
    }
  }
  root.add(put(stencil(1.13,.44,'準時','SIGNAL ROOM'),0,3.034,z+.03));
  let last=-1;
  return (c,t,done)=>{
    for(const [i,hand] of hands.entries()){
      const beat=i===2&&!done?2:1;
      hand.rotation.z=-Math.floor(t*beat)*PI/(30*beat);
    }
    const beat=Math.floor(t*2);
    if(!done&&beat!==last&&Math.hypot(c.g.hero.pos.x-r.x,c.g.hero.pos.z-r.z)<6&&Math.abs(c.g.hero.pos.y-root.position.y)<2){
      const second=beat%2===1;
      chime('lever',local(r,second?1.32:0,r.depth-.34,1.95),second?1.81:1.27,.18);
    }
    last=beat;return done?9.2:6;
  };
}

function birdPrint(){
  return sign(1.92,1.05,c=>{
    c.fillStyle='#e9ddbd';c.fillRect(0,0,768,384);
    c.save();c.beginPath();c.rect(16,16,736,347);c.clip();
    const sky=c.createLinearGradient(0,0,0,360);sky.addColorStop(0,'#597278');sky.addColorStop(.88,'#f1d8a7');
    c.fillStyle=sky;c.fillRect(0,0,768,384);
    c.fillStyle='#f5dbb0';c.beginPath();c.arc(537,119,51,0,6.29);c.fill();
    for(let k=0;k<3;k++)for(let j=0;j<16;j++){
      const x=j*52-k*4,y=169+80*rnd(6*j+k)+k*61;
      c.fillStyle=['#897c67','#4e5148','#313932'][k];c.fillRect(x,y,49,231);
      for(let i=0;i<4;i++){
        c.fillStyle=i%3?'#c3ab81':'#262d31';c.fillRect(x+6,y+11+19*i,9,12);c.fillRect(x+26,y+11+19*i,15,12);
      }
    }
    c.strokeStyle='#263132';c.lineWidth=4;
    for(let j=0;j<4;j++){c.beginPath();c.moveTo(0,-35+j*29);c.quadraticCurveTo(242,250+j*20,768,71+j*28);c.stroke();}
    for(let i=0;i<17;i++){
      c.save();c.translate(49+i*37,49+99*rnd(i));c.rotate((rnd(i+1)-.5)*.79);c.scale(.35+rnd(i*3),.84);
      c.fillStyle='#192728';c.beginPath();c.moveTo(-18,-14);c.lineTo(1,4);c.lineTo(22,-22);c.lineTo(8,7);c.lineTo(0,13);c.lineTo(-6,5);c.closePath();c.fill();
      c.restore();
    }
    c.restore();
  });
}
function darkroom({g,root,r}:Setup):Setter{
  const d=r.depth;
  const photo=put(birdPrint(),-1,1.881,.279-d);
  root.add(photo);
  g.hex(coal).box(2.08,1.211,.08,-1,1.88,.214-d);
  for(let i=0;i<3;i++){
    const x=i*.719-1.76;
    g.hex(steel).box(.695,.08,.59,x,.975,.632-d);
    g.hex(i===1?0x38282a:green).box(.661,.026,.55,x,1.019,.632-d);
    g.hex(ivory).box(.535,.021,.34,x,1.035,.632-d);
    if(i===1)for(const k of [-1,1])g.hex(oak).box(.071,.124,.068,x+k*.788,2.39,.295-d);
  }
  g.hex(coal).drum(.027,.027,1.433,10,2.41,1.66,-2.31);
  g.hex(steel).box(.543,.035,.083,2.237,2.26,-2.31);
  g.hex(coal).drum(.25,.17,.39,15,1.987,2.14,-2.31);
  g.hex(brass).drum(.083,.171,.244,15,1.987,1.85,-2.31);
  for(let k=0;k<8;k++){
    const z=-.81-k*.151,x=k%2?2.361:2.131;
    g.hex(k%3?green:oak).drum(.063,.064,.257,9,x,1.097,z).drum(.059,.022,.055,9,x,1.25,z);
    g.hex(ivory).drum(.065,.065,.088,9,x,1.121,z);
    g.hex(red).drum(.033,.033,.027,9,x,1.287,z);
  }
  const lamp=put(glow(new Geo().sphere(.176,0,0,0,16,10),0xfd3b17,3),1.97,1.422,-1.132);
  g.hex(coal).drum(.211,.211,.23,12,1.97,1.056,-1.132);
  g.hex(brass).drum(.202,.232,.104,12,1.97,1.192,-1.132);
  for(let i=0;i<9;i++){
    const k=i/8-.5;
    g.at(k*4.27,2.86+.61*k*k,-2.96,0,0,-k*.311);
    g.hex(oak).box(.393,.542,.004).hex(coal).box(.046,.074,.032,0,.273);
    for(let j=0;j<5;j++)g.hex(0x302625).box(.321,.065,.011,0,-.191+j*.093);
    g.pop();
  }
  root.add(lamp,put(stencil(.96,.46,'暗房','NO FLASH','#5e170f'),-1,2.926,.272-d));
  return (c,t,done,age)=>{
    const on=c.g.log.flag('red-lamp');
    photo.visible=done; photo.material.color.setScalar(done ? .46+.54*up(age) : 0);
    lamp.visible=on;
    return on?8.6:1.51;
  };
}

function wishes({g,root,r}:Setup):Setter{
  const raised:T.Group[]=[];
  for(const s of [-1,1]){
    const x=(r.width-.649)*s;
    for(let j=0;j<7;j++){
      const z=-(.998+.564*j);
      g.hex(coal).drum(.01,.01,1.03,4,x,3.096,z);
      const y=2.376+Math.sin(j*4.614)*.19;
      g.hex(brass).drum(.123,.123,.832,14,x,y,z);
      g.hex(j%3===0?ivory:red).sphere(.294,x,y,z,12,7,1.263);
      for(let k=0;k<4;k++)g.at(x,y,z,k*PI/4).hex(brass)
        .tube(Array.from({length:21},(_,l)=>V(.294*Math.sin(l*PI/10),.377*Math.cos(l*PI/10),0)),.007,4).pop();
      g.hex(red).drum(.024,.041,.311,6,x,y-.564,z);
      const b=1.876*s;
      if(j===3)continue;
      g.hex(j%2?0xba7c46:green).drum(.144,.116,.163,12,b,.924,z);
      g.hex(ivory).drum(.122,.122,.126,12,b,1.061,z);
      for(let k=0;k<3;k++)g.hex(oak).drum(.006,.007,.34,5,b+.04*Math.sin(k),1.245,z+.045*Math.cos(k));
    }
    const a=new T.Group(),paper=new Geo();
    paper.hex(coal).drum(.143,.144,.641,12);
    paper.hex(brass).drum(.173,.173,.058,12,0,-.299).drum(.173,.173,.058,12,0,.299);
    paper.hex(red).drum(.012,.026,.151,5,0,-.388);
    const shell=glow(new Geo().sphere(.231,0,0,0,16,9,1.25),s<0?0xff6931:0xffba5b,2.7);
    shell.visible=false;
    a.add(enamel(paper),glow(new Geo().sphere(.216,0,0,0,16,8,1.263),0xde9b45,.697),shell);
    const label=stencil(.36,.183,s<0?'山':'玲',s<0?'SHAN':'LING','#661c0e');
    a.add(put(label,-s*.214,-.031,.062,-1.32*s));
    a.position.set(1.829*s,1.299,-r.depth*.56); root.add(a);raised.push(a);
  }
  root.add(put(stencil(1.707,.826,'心願','FOR A FRIEND','#811d18'),0,1.924,.205-r.depth));
  return (c,t,done,age)=>{
    const i=c.g.log.flag('for-ling')?1:0, choice=raised[i];
    choice.children[2].visible=done;
    choice.position.y=1.299+(done?up(age*.398)*(1.521+.06*Math.sin(2.507*t)):0);
    choice.position.x=(i===1?1:-1)*(1.829-(done?up(age*.63)*1.45:0));
    choice.rotation.z=.11*Math.sin(t*1.318)*up(age)*(done?1:0);
    return done?11:6.7;
  };
}
function milkTin({root,r,g}:Setup):Setter{
  const stars=new Geo(),curtain=new Geo();
  for(const s of [-1,1]){
    const x=(r.width-.812)*s;
    g.hex(0x86a8a1).box(1.214,.081,2.01,x,.667,-r.depth*.61);
    g.hex(ivory).sphere(.391,x,.796,.647-r.depth*.61,14,7,.21,1.08,.598);
    for(let k=0;k<14;k++){
      g.hex(k%2?ivory:0x265972).box(1.222,.086,.087,x,.731,-r.depth*.61+.166-k*.086);
    }
    for(const end of [-1,1])for(const f of [-1,1]){
      const leg=x+f*.578,z=-r.depth*.61+end*.993;
      g.hex(steel).drum(.033,.033,1.116,9,leg,.555,z);
      g.hex(brass).sphere(.043,leg,1.112,z);
      g.hex(steel).drum(.033,.033,1.169,7,x,1.052,z,'x');
    }
  }
  for(let k=0;k<240;k++){
    const i=k+1;
    const x=(rnd(i*2.17)-.5)*4.984,y=.936+2.359*rnd(i*.14);
    const radius=.01+.019*rnd(i*1.12);
    if(k%2)stars.sphere(radius,x,3.564,-.535-4.824*rnd(k*.92),6,4,.29);
    else if(k%4)stars.sphere(radius,x,y,-r.depth+.179,6,4,1,1,.31);
    else stars.sphere(radius,(k%8?1:-1)*(r.width-.188),y,-.49-4.766*rnd(k*.291),6,4,1,.27,1);
  }
  for(let j=0;j<23;j++)curtain.hex(j%2?0x23213d:0x283552).box(.117,1.795,.087,(j-11)*.101,.006,.041*(j%2));
  const sky=glow(stars,0xc3ecff,3.5),shade=enamel(curtain);
  // The blind covers the borrowed light from the high transom only.
  shade.position.set(0,2.733,.366-r.depth);
  g.hex(coal).box(2.411,1.697,.081,0,2.46,.212-r.depth);
  g.hex(ivory).box(2.191,1.484,.026,0,2.465,.27-r.depth);
  for(let k=-3;k<=3;k++)g.hex(green).box(.038,1.59,.051,k*.31,2.46,.298-r.depth);
  g.hex(steel).drum(.021,.021,1.48,8,.876,1.921,-1.29);
  g.hex(red).sphere(.074,.876,1.21,-1.29,10,6);
  g.hex(green).box(.461,.983,.528,0,.492,.575-r.depth);
  g.hex(steel).drum(.129,.129,.286,22,0,1.126,.575-r.depth);
  const projector=glow(new Geo().sphere(.106,0,1.264,.575-r.depth,14,8,.48),0xb2eeff,4.1);
  root.add(sky,shade,projector);
  return (c,t,done,age)=>{
    sky.visible=projector.visible=done&&age>.566;
    const f=done?up(age*1.62):0;
    shade.scale.y=.04+.96*f;shade.position.y=3.282-.835*f;
    return 6.89-5.491*f;
  };
}
function garden({g,r,root}:Setup):Setter{
  const greens=new Geo(),water=new Geo(),valves:T.Mesh[]=[];
  for(const s of [-1,1]){
    const x=(r.width-.733)*s;
    for(let j=0;j<8;j++){
      const z=-1.26-j*.46;
      for(const dx of [-.227,.227]){
        const cx=x+dx;
        g.hex(j%2?0xa44929:green).drum(.144,.203,.281,11,cx,.902,z);
        g.hex(0x291b17).drum(.187,.188,.023,11,cx,1.041,z);
        const h=.318+.241*rnd(j*s+dx);
        greens.hex(0x547c36).drum(.014,.01,h,5,cx,h/2,z);
        for(let k=0;k<8;k++){
          greens.at(cx,h*(.25+k*.107),z,2.406*k,.732).hex([0x4b913a,0x96a946,0x479556][k%3])
            .sphere(.063,0,.069,0,7,4,1.877,.96,.33).pop();
        }
        water.hex(0x98decd).drum(.007,.007,.658,4,cx,1.487,z);
      }
      g.hex(steel).drum(.021,.021,.684,6,x,1.853,z,'x');
    }
    g.hex(0x867143).drum(.046,.046,4.237,8,x,1.853,-2.98,'z');
    const z=s===1?-r.depth+1.14:-1.87;
    const valve=new Geo().hex(red);
    valve.tube(Array.from({length:21},(_,i)=>V(0,.227*Math.cos(i*PI*.1),.227*Math.sin(i*PI*.1))),.031,7);
    valve.hex(brass).drum(.044,.044,.391,8,0,0,0,'x');
    for(let i=0;i<3;i++)valve.at(0,0,0,0,i*PI/3).hex(red).box(.036,.452,.041).pop();
    g.hex(steel).drum(.041,.041,.446,6,x-s*.489,1.814,z,'x');
    const k=put(enamel(valve),x-s*.665,1.814,z);root.add(k);valves.push(k);
  }
  const leaves=enamel(greens), drips=glow(water,0x90dde8,.95);
  leaves.position.y=1.045;
  root.add(leaves,drips);
  return (c,t,done,age)=>{
    const open=done?up(age*.628):0;
    leaves.scale.y=.181+.819*open;drips.visible=done&&age<3;
    if(drips.visible)drips.position.y=(t*2.21)%1*.09;
    valves[0].rotation.x=c.g.log.flag('left-tap')?1.84:0;
    valves[1].rotation.x=c.g.log.flag('right-tap')?1.84:0;
    return 6.7+open*6.11;
  };
}


const fittings={minute:clocks,print:darkroom,wish:wishes,stars:milkTin,mint:garden};
const letterheads={
  minute:['鐘錶','REPAIRS'], print:['沖洗','SILVER PRINTS'],wish:['余記','LANTERNS'],
  stars:['晚安','NIGHT NURSERY'],mint:['苗圃','GLASSHOUSE'],
};
const tints={minute:[1,.751,.534],print:[1,.086,.029],wish:[1,.431,.219],stars:[.378,.611,1],mint:[.724,1,.48]};
function room(r:Room,chapter:Chapter,chime:Chime,field?:LampField){
  const root=new T.Group(),g=new Geo(),{door:w,depth:d}=r;
  put(root,r.x,local(r,0,0).y,r.z,Math.atan2(-r.dx,-r.dz));
  root.name=r.title;
  for(const s of [-1,1]){
    g.hex(r.id==='wish'?red:green).box(.153,2.672,.15,s*(w+.111),1.331,.137);
    for(const h of [.163,1.802,2.481])g.hex(brass).box(.173,.095,.194,s*(w+.111),h,.137);
    g.hex(coal).drum(.046,.046,d-.54,8,s*(r.width-.36),3.306,-d*.5,'z');
    for(let k=0;k<3;k++)g.hex(steel).box(.139,.182,.047,s*(r.width-.36),3.31,-.9-k*1.78);
  }
  const [zh,en]=letterheads[r.id];
  const sign=put(stencil(1.488,.552,zh,en,r.id==='print'||r.id==='wish'?'#7e2314':'#163637'),0,2.986,.252);
  g.hex(coal).box(1.566,.643,.134,0,2.986,.176);
  g.hex(brass).box(2*w,.027,.206,0,.014,-.091);
  const handle=r.id==='stars'?-.75:.76;
  g.hex(coal).drum(.01,.01,.626,6,handle,2.417,-1.64);
  g.hex(green).drum(.296,.117,.191,17,handle,2.14,-1.64);
  const bulb=glow(new Geo().sphere(.154,handle,2.034,-1.64,14,7,.681),r.id==='print'?0xff4621:0xffd5a1,2.49);
  const [redLight,greenLight,blueLight]=tints[r.id];
  const light=field?.add({...local(r,handle,1.64,1.93),r:redLight,g:greenLight,b:blueLight,power:4,radius:5.1});
  const back=field?.add({...local(r,-handle*.6,d-.974,2.44),r:redLight,g:greenLight,b:blueLight,power:5,radius:4.3});
  const set=fittings[r.id]({g,root,r,chime});
  root.add(enamel(g),sign,bulb);
  let last=chapter.finds.visits.solved(r);
  return {root,draw(eye:Vec,t:number){
    const {visits}=chapter.finds, done=visits.solved(r);
    root.visible=root.position.distanceToSquared(eye as T.Vector3)<33**2;
    if(!root.visible){if(light)light.power=0;if(back)back.power=0;last=done;return;}
    const power=set(chapter,t,done,visits.age(r.id));
    if(light)light.power=power;
    if(back)back.power=power*.73;
    bulb.visible=r.id==='stars'?!done:r.id!=='print'||chapter.g.log.flag('red-lamp');
    if(done&&!last)chime(r.id==='minute'?'bell':r.id==='stars'?'door':'seal_relight',local(r,0,2.31,1.1),r.id==='wish'?1.46:1.03,.71);
    last=done;
  }};
}

export class Keepsakes {
  private rooms;
  private day: DayOff;
  constructor(scene:T.Scene,c:Chapter,chime:Chime,field?:LampField){
    this.day=new DayOff(scene,c.shan);
    this.rooms=BACKROOMS.map(r=>room(r,c,chime,field));
    for(const {root} of this.rooms)scene.add(root);
  }
  draw(eye:Vec,t:number){
    this.day.draw(eye,t);
    for(const room of this.rooms)room.draw(eye,t);
  }
}
