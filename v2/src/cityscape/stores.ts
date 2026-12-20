// Each inspection radio has four knobs, an orange needle and a green light.
// In the Ward the set is wired into the old switchboard.
import * as T from 'three/webgpu';
import type { Chapter } from '../chapter/chapter';
import { OUTLOOKS } from '../chapter/outlooks';
import { CACHES, KEY } from '../chapter/finds';
import { RECEIVERS } from '../chapter/receiver';
import type { Vec } from '../core/hook';
import { Geo } from '../look/geo';
import { radioStand } from '../places/stack/receivers';
import { ENDGAMES, LATCH } from '../places/stack/storeroom';
import { SQUARE_Y as BASE } from '../ground/atlas';
import { Outfitters } from './outfitters';
import { lettering, metalwork } from './fixtures';
import { TeaSetting } from './tea-table';
import { cacheModel } from './street-finds';
import { IDLE_DIAL, KitchenBell, LINE_LAMP, setNeedle, switchboard } from './ward-phone';

const red = 0xa33925, sea = 0x255555, brass = 0xd89947, ash = 0x49352a;
const ivory = 0xf5d9a4, charcoal = 0x232225, jade = 0x2e956f, rust = 0x7b4630;
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const plane = (w: number, h: number, m: T.Material, x: number, y: number, z: number) => {
  const face = new T.Mesh(new T.PlaneGeometry(w, h), m);
  face.position.set(x,y,z); return face;
};
const near = (p: Vec, q: Vec, m = 50) => Math.abs(p.y - q.y) < 21 && (p.x-q.x)**2 + (p.z-q.z)**2 < m*m;

function teaRacks(phone: boolean) {
  const g = new Geo();
  for (const j of [0,1]) for (const k of [0,1]) {
    g.at(-71.65 + 3.76*k, 0, -37.46 - 3.06*j, (1-j)*Math.PI);
    g.hex(ash).box(3.35, 2.43, .064, 0,1.21,-.314);
    for (const x of [-1.68, 0, 1.68]) {
      g.hex(0x674332).box(.092,2.52,.71,x,1.26,0);
      for (const y of [.33,2.12,2.27]) g.hex(brass).box(.098,.038,.72,x,y,0);
    }
    for (let i=0; i<=4; i++) {
      const y = .14 + .565*i;
      g.hex(rust).box(3.44,.07,.74,0,y,0);
      g.hex(0xb37c4b).box(3.41,.012,.035,0,y+.018,.368);
      if (i===4) continue;
      for (let n=0;n<8;n++) {
        const x = -1.44+.405*n, size = .26+.057*((n*13+i*7+k+j*5)%4);
        const z = .11 + .089*Math.cos(n*7+i);
        if (!i || (n+i+j)%4 === 0) {
          g.hex(0x9b6940).box(.37,size,.42,x,y+.04+size/2,.026);
          g.hex(0x4d3025).box(.028,size,.427,x+.086,y+.04+size/2,.026);
          g.hex(ivory).box(.12,.16,.012,x-.05,y+.04+size/2,.24);
          g.hex(red).box(.043,.04,.016,x-.025,y+.08+size/2,.248);
        } else {
          g.hex([sea,red,0x99392b,0x193836,0x746346][(i*3+n*7+k)%5])
            .cyl(.147,.147,size,phone?7:11,x,y+.04+size/2,z);
          g.hex(brass).cyl(.152,.152,.04,phone?7:11,x,y+.05+size,z);
          g.hex(ivory).box(.086,.154,.011,x,y+.04+size/2,z+.143);
          g.hex(charcoal).box(.042,.067,.012,x,y+.048+size/2,z+.15);
        }
      }
    }
    g.pop();
  }
  // Steam pipes, a bundle of drying flowers and a copper kettle.
  for (let i=0;i<8;i++) {
    const x = -66.85+i*.38, top=3.01+.12*Math.cos(i*.81);
    g.hex(brass).cyl(.011,.011,3.76-top,5,x,(3.76+top)/2,-40.2);
    g.hex(i%2 ? 0x977146 : 0x6c753a).cyl(.13,.03,.34,6,x,top-.12,-40.2);
    g.hex(red).cyl(.084,.084,.045,6,x,top,-40.2);
  }
  g.hex(charcoal).box(1.4,.07,.66,-62.53,.94,-39.26);
  g.hex(0xac6135).cyl(.17,.256,.21,18,-62.56,1.08,-39.23).cyl(.256,.147,.14,18,-62.56,1.25,-39.23);
  g.hex(brass).cyl(.165,.165,.03,16,-62.56,1.34,-39.23);
  g.hex(0xa36c3d).tube([V(-62.56,1.04,-39.4),V(-62.58,1.13,-39.52),V(-62.63,1.31,-39.6),V(-62.64,1.33,-39.68)],.04);
  g.hex(charcoal).tube([V(-62.56,1.21,-39.4),V(-62.56,1.51,-39.39),V(-62.56,1.56,-39.23),V(-62.56,1.51,-39.06),V(-62.56,1.21,-39.07)],.022);
  return g;
}

function storeDoor() {
  const g = new Geo().hex(ash).box(2.23,2.56,.12,0,1.28,0);
  for (let i=-5;i<=5;i++) g.hex(i%2?sea:0x306061).box(.186,2.4,.055,i*.2,1.28,.081);
  for (const y of [.22,2.34]) g.hex(rust).box(2.25,.145,.09,0,y,.134);
  for (const x of [-1.07,-.045,.045,1.07]) {
    g.hex(0x412b22).box(.066,2.56,.08,x,1.28,.13);
    for (const y of [.22,2.34]) g.hex(0xcb975b).cyl(.023,.023,.04,7,x,y,.187,'z');
  }
  g.hex(brass).box(.57,.154,.11,0,1.09,.169).box(.124,.18,.067,.04,.98,.26);
  g.hex(charcoal).cyl(.022,.022,.02,8,.04,.981,.3,'z');
  g.hex(0x45cc92).tube([V(.04,.94,.265),V(.061,.91,.292),V(.102,.76,.248),V(.034,.63,.243)],.016);
  return g;
}

function stand() {
  const g = new Geo();
  for (const x of [-.52,.52]) for (const z of [-.22,.22]) {
    g.hex(rust).box(.082,.97,.09,x,.485,z);
    g.hex(0x38342e).box(.094,.18,.1,x,.09,z);
  }
  for (const y of [.18,.93]) g.hex(ash).box(1.18,.065,.64,0,y,0);
  g.hex(0x684932).box(.55,.45,.42,.145,.435,-.03);
  g.hex(0xdcbd84).box(.38,.21,.06,.145,.455,.166);
  for (let i=0;i<5;i++) g.hex(0x46352d).box(.32-i*.015,.013,.022,.14,.51-.03*i,.194);
  return g;
}

function receiver() {
  const g = stand();
  for(const x of [-.352,.352])for(const z of [-.14,.14])
    g.hex(charcoal).box(.149,.043,.112,x,.978,z);
  g.hex(0x27443f).box(.96,.57,.416,0,1.277,0);
  g.hex(0x365a51).box(.935,.534,.447,0,1.277,0);
  g.hex(charcoal).box(.354,.393,.036,-.24,1.286,.238);
  for (let i=0;i<10;i++) g.hex(0x686044).box(.335,.013,.016,-.24,1.115+i*.038,.26);
  g.hex(0x171d1d).box(.443,.204,.056,.194,1.374,.239);
  g.hex(0xbde5ad).box(.39,.149,.012,.194,1.374,.271);
  for (let i=0; i<16; i++) g.hex(charcoal).box(.006,i%5?.036:.077,.008,.015+i*.024,1.349,.279);
  g.hex(red).box(.01,.14,.014,.18,1.374,.282);
  for (let i=0; i<4; i++) {
    const x=.02+.108*i;
    g.hex(brass).cyl(.054,.054,.061,10,x,1.163,.256,'z');
    g.hex(charcoal).cyl(.042,.042,.043,10,x,1.163,.295,'z');
    g.hex(ivory).box(.008,.03,.013,x,1.186,.318);
  }
  g.hex(ash).tube([V(-.29,1.46,0),V(-.29,1.65,0),V(-.25,1.69,0),V(.25,1.69,0),V(.29,1.65,0),V(.29,1.46,0)],.032);
  aerial(g,false);
  g.hex(charcoal).tube([V(-.4,1.21,-.26),V(-.59,.94,-.26),V(-.63,.28,-.04),V(-.5,.21,.08),V(-.23,.47,.05)],.017);
  return g;
}

function aerial(g:Geo, ward:boolean) {
  // A telescoping aerial in a ferrule on the receiver, with each dipole
  // centred on the mast. The longest one overhangs the end of the table.
  const y=2.67, x=.376, z=-.126;
  if (ward) {
    g.hex(ash).cyl(.072,.056,.094,8,x,2.402,z);
    g.hex(brass).cyl(.024,.016,.757,8,x,2.46,z);
  } else {
    g.hex(ash).cyl(.072,.056,.094,8,x,1.541,z);
    g.hex(brass).cyl(.038,.034,.596,8,x,1.583,z);
    g.hex(ivory).cyl(.047,.041,.066,8,x,2.146,z);
    g.hex(brass).cyl(.024,.016,1.079,8,x,2.192,z);
  }
  for(let i=0; i<4; i++) {
    const width=1.17-.196*i;
    g.hex(0xc8b99a).cyl(.012,.012,width,6,x-width*.5,y+.13*i,z,'x');
    g.hex(charcoal).box(.071,.052,.057,x,y+.13*i,z);
  }
  g.hex(red).cyl(.031,.031,.1,8,x,3.219,z);
}

function tin() {
  const g = new Geo().hex(sea).box(.69,.33,.42,0,.19,0);
  g.hex(0xd5a751).box(.695,.031,.426,0,.349,0).box(.68,.03,.44,0,.084,0);
  for (const x of [-.24,.24]) {
    g.hex(0x463425).box(.05,.422,.442,x,.235,0);
    g.hex(brass).box(.071,.094,.027,x,.32,.233);
  }
  g.hex(brass).box(.18,.12,.027,0,.236,.226);
  g.hex(charcoal).cyl(.026,.026,.035,7,0,.236,.245,'z');
  g.hex(0xcb5a31).box(.56,.066,.434,0,.392,0);
  g.hex(0xfcd275).tube([V(-.105,.39,0),V(-.091,.504,0),V(.091,.504,0),V(.105,.39,0)],.015);
  return g;
}
function keyring() {
  const g = new Geo().hex(0x3bdc81).tube([V(-.04,1.98,0),V(.006,1.69,.04),V(.02,1.46,.09)],.018);
  const p = Array.from({length:15},(_,i) => V(.02 + .082*Math.sin(i*Math.PI/7),1.38+.082*Math.cos(i*Math.PI/7),.09));
  g.hex(0xf3ad32).tube(p,.017,7);
  g.box(.042,.205,.026,.02,1.216,.09).box(.102,.042,.03,.057,1.149,.09).box(.081,.029,.032,.046,1.208,.09);
  return g;
}
function telescope() {
  const g = new Geo().hex(0x344542);
  g.cyl(.28,.24,.11,12,0,.055,0).cyl(.09,.075,1.14,10,0,.634,0);
  g.hex(brass).cyl(.144,.144,.114,10,0,1.214,0);
  for (const x of [-.18,.18]) {
    g.hex(sea).cyl(.151,.09,.56,10,x,1.43,0,'z');
    g.hex(charcoal).cyl(.105,.085,.16,9,x,1.43,.31,'z');
    g.hex(brass).cyl(.159,.159,.051,10,x,1.43,-.27,'z');
  }
  g.hex(0x424547).box(.22,.27,.32,0,1.37,0);
  return g;
}

/** Kept out of the street bake since the brass key, case and slats move. */
export class Stores {
  private readonly counters: Outfitters;
  private readonly door: T.Mesh;
  private readonly key: T.Mesh;
  private readonly room: T.Group;
  private tea?: TeaSetting;
  private readonly sets: { group: T.Group; pilot: T.Mesh }[] = [];
  private readonly tins: T.Mesh[];
  private readonly parcel: T.Mesh;
  private readonly scopes: T.Mesh[];
  private readonly dial: T.MeshBasicMaterial;
  private readonly lit: T.MeshBasicMaterial;
  private slide = 0;

  private readonly bell = new KitchenBell();
  private readonly wardFace?: T.BufferGeometry;
  constructor(scene: T.Scene, private readonly phone: boolean, private readonly c: Chapter, private readonly ring: (at:Vec) => void) {
    const metal = new T.MeshStandardMaterial({ vertexColors:true, roughness:.6, metalness:.25 });
    this.counters = new Outfitters(scene,metal,phone);
    const put = (g: Geo, p: Vec, angle = 0) => {
      const m = metalwork(g,metal);
      m.position.copy(p); m.rotation.y = angle;
      scene.add(m); m.castShadow = !phone; return m;
    };
    this.dial = new T.MeshBasicMaterial({color:0x96ffb5});
    this.lit = new T.MeshBasicMaterial({color:0xffa439});
    const plate = lettering(512,128,ctx => {
      ctx.fillStyle='#501c16'; ctx.fillRect(0,0,512,128);
      ctx.fillStyle='#e3b071'; ctx.strokeStyle='#e3b071'; ctx.lineWidth=3; ctx.strokeRect(6,6,500,116);
      ctx.textBaseline='middle'; ctx.font='700 66px serif'; ctx.fillText('茶庫',22,64);
      ctx.font='700 40px sans-serif'; ctx.fillText('TEA STORES',177,64,311);
    });
    this.room = new T.Group();
    this.room.position.y=BASE;
    this.room.add(metalwork(teaRacks(phone),metal)); scene.add(this.room);
    const sign = plane(1.63,.405,plate,-74.19,2.87,LATCH.z);
    sign.rotation.y=-Math.PI/2; this.room.add(sign);
    this.door=put(storeDoor(),LATCH,-Math.PI/2);
    this.key=put(keyring(),{x:KEY.x,y:KEY.y,z:-35.54});
    this.scopes=OUTLOOKS.map(({at,mark,target})=>put(telescope(),
      {x:at.x+mark[0],y:at.y,z:at.z+mark[1]},Math.atan2(at.x-target.x,at.z-target.z)));
    this.tins=CACHES.map(t=>put(cacheModel(t.id),t.at,t.id==='square-bell-tin'?2.27:-1.05));
    this.parcel=put(tin(),{x:0,y:0,z:0}); this.parcel.visible=false;
    this.slide=c.g.log.flag('second-latch')?1:0;
    const set = metalwork(receiver(),metal);
    for (const r of RECEIVERS) {
      const group = new T.Group(), {x,y,z,yaw}=radioStand(r.district);
      group.position.set(x,y,z);
      group.rotation.y=yaw; group.name='FM · '+r.place;
      const pilot=plane(.17,.041,this.lit,-.233,1.52,.254);
      if (r.district === 'ward') {
        const g = stand(), labels = switchboard(g);
        this.wardFace = labels.geometry;
        aerial(g,true);
        pilot.position.copy(LINE_LAMP);
        group.add(metalwork(g,metal),labels,pilot);
      } else group.add(set.clone(),pilot);
      this.sets.push({ group,pilot }); scene.add(group);
    }
  }

  update(eye: Vec, seconds: number, dt: number): void {
    const { g, signals, contracts } = this.c, { log } = g;
    this.counters.update(g,eye);
    this.room.visible=near(eye,LATCH,29);
    if (log.flag('second-latch')) this.slide=Math.min(1,this.slide+dt*1.4);
    const visit=this.room.visible && log.flag('second-latch') && Math.abs(eye.y-BASE-1.5)<3 && near(eye,ENDGAMES,14);
    if (visit && !this.tea) {
      this.tea=new TeaSetting(this.phone,this.c.finds.table.next);
      this.room.add(this.tea);
    }
    if(this.tea) {
      this.tea.visible=visit;
      if(visit) this.tea.setOut(this.c.finds.table.next);
    }
    this.door.position.z=LATCH.z+this.slide*2.35;
    this.door.visible=this.room.visible && this.slide<1;
    this.key.visible=!log.flag('green-key') && near(eye,KEY,22);
    if (this.key.visible) this.key.rotation.y=.16+.23*Math.sin(seconds);
    for (const scope of this.scopes) scope.visible=near(eye,scope.position);
    for (const [i,m] of this.tins.entries()) m.visible=near(eye,m.position,32)&&!log.flag(CACHES[i].id);
    const job=contracts.current;
    // Warm-up can force meshes visible before a player has taken a job.
    if (job && job.phase === 'active' && job.contract.kind === 'recover' && near(eye, job.at, 40)) {
      this.parcel.position.copy(job.at);
      this.parcel.visible = true;
    } else this.parcel.visible = false;
    for (let i=0;i<this.sets.length;i++) {
      const {group,pilot}=this.sets[i], r=RECEIVERS[i];
      const ward = r.district === 'ward', done = signals.has(r);
      if (ward) {
        if (this.wardFace) setNeedle(this.wardFace,
          done ? r.frequency : signals.pending === r ? signals.dial : IDLE_DIAL);
        const quiet = dt <= 0 || g.framed || g.fight.fighting || g.riding || !!g.box || !!g.saying ||
          !!signals.pending || !g.connections?.isOpen('ward');
        if (this.bell.update(g.hero.pos, seconds, quiet, done))
          this.ring({x:group.position.x,y:group.position.y+1.57,z:group.position.z});
      }
      group.visible=near(eye,group.position,46);
      if (!group.visible) continue;
      pilot.visible=done || (ward ? this.bell.flash : Math.sin(seconds*5)>-.1);
      pilot.material=done?this.dial:this.lit;
    }
  }
}
