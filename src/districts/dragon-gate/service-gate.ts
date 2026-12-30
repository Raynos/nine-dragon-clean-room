import { Matrix4 } from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import type { WallStrike } from '../../combat/events';
import type { Vec } from '../../core/hook';
import type { Pose } from '../../core/rides';
import { clamp } from '../../core/rng';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { FLOOR, HOUSES } from './plan';

// South of the tea house. Its cake counter leaves a staff entrance
// between the left jamb and the first glass tray. The public door and
// the tea keeper's window are separate bays. The timber shell stops
// him here even in the rain when the cloth above blows in.
const left = HOUSES.tea![0]+.36, front = HOUSES.tea![3], width = 1.065;
const pull = .837, height = 1.456;
const brass: Paint = { scan:'metal-sheet', tint:[1.16,.84,.48], metal:.81, grime:.56, wet:.38 };
const rim: Paint = { scan:'metal-sheet', tint:[1.53,1.13,.69], metal:.81, wet:.64 };
const iron: Paint = { scan:'metal-flaking', tint:[.55,.46,.35], wet:.43, grime:.7 };
const wood: Paint = { scan:'wood-dark', tint:[1.26,.66,.43], wet:.22, grime:.25 };
const edge: Paint = { scan:'wood-planks', tint:[1.54,1.13,.73], wet:.14, grime:.24 };
const panel: Paint = { scan:'wood-planks', tint:[.47,.72,.63], wet:.23, grime:.43, turn:true };
const coal: Paint = { scan:'plain', tint:[.023,.01,.006] };

function slats(phone:boolean): Shape {
  const s = new Shape();
  // A solid kick panel and upper grille with rubbed lower edges.
  for (let i=0;i<8;i++) {
    const a = .06+i*(width-.12)/8;
    s.box([a,.17,-.05],[a+(width-.12)/8-.003,.867,-.009],panel,{ shift:i*.17 });
  }
  for (const x of [0,width-.072]) {
    s.box([x,.083,-.062],[x+.072,2.033,.005],wood,{ bevel:.003 });
    s.box([x+.004,.134,.004],[x+.008,.707,.006],edge);
  }
  for (const [a,b] of [[.085,.197],[.84,.961],[1.399,1.618],[1.96,2.032]] as const) {
    s.box([.063,a,-.058],[width-.065,b,.004],wood,{ bevel:.003, shift:a });
    s.box([.075,b-.006,.004],[width-.076,b,.005],edge);
  }
  for (let i=0;i<=15;i++) {
    const x = .085+i*(width-.21)/15, z = -.003-.002*Math.sin(i*4);
    s.box([x,.955,-.037],[x+.037,1.965,z],{ ...wood, turn:true, grime:i%3 ? .25 : .51 },{ shift:i*.19, skip:'yY' });
    if (!phone) s.box([x+.002,1.006,z],[x+.0035,1.371,z+.0004],edge,{ skip:'yYxXz' });
  }
  // Hinge pins, straps and knock-through nuts.
  const screw = (x:number,y:number,z:number) => {
    s.tube([[x,y,z],[x,y,z+.005]],.007,brass,6,true);
    if (!phone) s.box([x-.004,y-.001,z+.005],[x+.004,y+.001,z+.0056],coal,{ skip:'yYxXz' });
  };
  for (const y of [.257,1.882]) {
    s.tube([[.004,y-.075,.008],[.004,y+.075,.008]],.013,iron,8,true);
    s.box([.009,y-.027,.004],[.185,y+.027,.011],iron);
    for (const x of [.034,.154]) screw(x,y,.011);
  }
  // A flat hasp and cylindrical bolt. The ring below the bolt is free.
  s.box([.713,1.409,.004],[1.022,1.577,.011],iron);
  s.box([.739,1.423,.011],[.936,1.564,.014],brass);
  s.tube([[.754,1.52,.038],[width+.034,1.52,.038]],.014,rim,10,true);
  for (const x of [.786,.957]) {
    s.tube([[x-.017,1.52,.038],[x+.017,1.52,.038]],.024,brass,9,true);
    s.box([x-.017,1.493,.01],[x+.017,1.546,.034],iron);
  }
  for (const x of [.728,1.006]) for (const y of [1.432,1.553]) screw(x,y,.011);
  for (const x of [pull-.028,pull+.028]) s.tube([[x,height,.012],[x,height,.048]],.01,iron,7,true);
  s.tube([[pull-.035,height,.048],[pull+.035,height,.048]],.006,rim,7,true);
  // Raised boss on the slat. Its face is at 0.04 m, exactly one wire
  // radius behind the ring at rest, so the lower bead strikes it.
  s.box([.814,1.289,-.006],[.865,1.335,.034],iron);
  s.box([.811,1.295,.034],[.864,1.33,.04],brass);
  if (!phone) for (let i=0;i<15;i++) {
    const a = .143 + (i*.1013)%.48, b = 1.438+.11*Math.sin(3.7*i)*Math.sin(1.6*i);
    s.tube([[a,b,.004],[a+.014+.023*Math.abs(Math.sin(i)),b+.012,.004]],.0012,edge,3);
  }
  return s;
}

function keeper():Shape {
  const s = new Shape(), x = width+.006;
  // Anchored to the door frame. The slot leaves 26 mm of play to the
  // back, just enough for the bolt at the free edge to rattle.
  s.box([x,.05,-.092],[x+.072,2.09,-.004],{ ...wood, turn:true });
  s.box([x,1.477,-.004],[x+.056,1.553,-.002],iron);
  for (const y of [1.476,1.536]) s.box([x,y,-.003],[x+.05,y+.015,.071],iron);
  s.box([x,1.491,.057],[x+.05,1.536,.071],brass);
  return s;
}

function handle(phone:boolean): Shape {
  const s = new Shape(), path: V3[] = [], n = phone ? 13 : 21;
  for (let i=0; i<=n; i++) {
    const a = i*2*Math.PI/n;
    path.push([.058*Math.sin(a),.072*(Math.cos(a)-1),0]);
  }
  s.tube(path,.007,rim,phone ? 5 : 8);
  // The worn thread and knot on the lowest point lift with the ring.
  const red: Paint = { scan:'plain', tint:[.48,.022,.008], wet:.09 };
  s.tube([[-.014,-.142,0],[0,-.144,0],[.014,-.142,0]],.01,red,6,true);
  s.tube([[.004,-.143,0],[-.001,-.161,.003],[.003,-.182,.008]],.0035,red,6,true);
  return s;
}

export class ServiceGate {
  private readonly leaf = new Matrix4();
  private readonly hoop = new Matrix4();
  private readonly hinge:Pose = { x:left, y:FLOOR, z:front, yaw:0, rot:{ x:0,y:0,z:0,w:1 } };
  readonly movers;
  private angle = 0;
  private speed = 0;
  private lift = 0;
  private spin = 0;
  private wait = 0;
  private before = Infinity;
  private nearing = 0;
  private readonly lock = { x:left+width+.023, y:FLOOR+1.52, z:front+.013 };
  private readonly bead = { x:left+pull, y:FLOOR+height-.144, z:front+.04 };

  constructor(phone:boolean) {
    this.movers = [
      { shape:slats(phone), at:(_:number,m:Matrix4) => { m.copy(this.leaf); } },
      { shape:handle(phone), at:(_:number,m:Matrix4) => { m.copy(this.hoop); } },
      { shape:keeper(), at:(_:number,m:Matrix4) => { m.makeTranslation(left,FLOOR,front); } },
    ];
    this.pose();
  }
  private pose():void {
    this.hinge.yaw = this.angle;
    this.hinge.rot.y = Math.sin(this.angle*.5);
    this.hinge.rot.w = Math.cos(this.angle*.5);
    this.leaf.makeRotationY(this.angle).setPosition(left,FLOOR,front);
    this.hoop.makeRotationX(-this.lift).setPosition(pull,height,.048).premultiply(this.leaf);
  }
  begin(game:Pick<Game,'fight'>):()=>void {
    const off = game.fight.onWall(wall => this.hit(wall));
    return () => {
      off();
      this.before = Infinity;
      this.nearing = this.angle = this.speed = this.spin = this.lift = this.wait = 0;
      this.pose();
    };
  }
  private push(x:number, impulse:number):void {
    const effort = impulse*clamp((x-left)/width,.14,1);
    this.speed = Math.min(2.9, this.speed+effort);
    this.spin = Math.min(10.5, this.spin+2.8*effort);
  }
  hit(wall:WallStrike):void {
    const { at:p, normal, floor, heavy } = wall;
    if (floor !== 'wood' || normal.z<.98 || p.x<left || p.x>left+width ||
        Math.abs(p.z-front)>.018 || p.y<FLOOR+.082 || p.y>FLOOR+2.04) return;
    const x = p.x-left, y = p.y-FLOOR;
    const bar = x>.713 && x<1.022 && y>1.409 && y<1.577;
    const bolt = x>.74 && Math.abs(y-1.52)<.021;
    const metal = bar || bolt || x<.185 && Math.abs(y-1.882)<.027;
    const timber = x>.17 && x<.7 && y>1.441 && y<1.577;
    const z = bolt ? .052 : bar ? .014 : metal ? .011 : .004;
    // The handle is narrow enough that a cut is stopped by the plate
    // behind it. Let filings and sound come from the plate itself.
    const s = Math.sin(this.angle), c = Math.cos(this.angle);
    wall.at = { x:left+c*x+s*z, y:p.y, z:front+c*z-s*x };
    wall.normal = { x:s, y:0, z:c };
    wall.score = timber && { pose:this.hinge, at:{ x,y,z }, normal:{x:0,y:0,z:1} };
    if (metal) wall.floor = 'metal';
    this.push(p.x,heavy ? 3.4 : 2.31);
  }
  tick(dt:number, p:Vec, sound:(id:string,at:Vec)=>void):void {
    const d = p.z-front;
    if (d>=.27 && d<.39 && this.before>=.39 && this.before<.62 &&
        p.x>=left && p.x<=left+width && Math.abs(p.y-FLOOR)<.32 && this.nearing>2) {
      this.push(p.x,.32*this.nearing);
      sound('gate-stop',{ x:p.x, y:FLOOR+1.14, z:front+.012 });
    }
    this.nearing = Number.isFinite(this.before) && dt>0 ? clamp((this.before-d)/dt,0,9) : 0;
    this.before = d;
    this.wait = Math.max(0,this.wait-dt);
    if (!this.angle && !this.speed && !this.spin && !this.lift) return;
    // Hinged leaf with play at the bolt. Keep the door's short travel
    // independent of the long pendulum tail, even on heavy blows.
    const count = Math.max(1,Math.ceil(dt*180)), h = dt/count;
    for (let i=0;i<count;i++) {
      this.speed -= (620*this.angle+17*this.speed)*h;
      this.angle += this.speed*h;
      if (this.angle>.025) {
        this.angle = .025;
        if (this.speed>.21 && !this.wait) {
          sound('gate-bolt',this.lock);
          this.wait = .16;
        }
        this.spin = Math.min(12,this.spin+3.6*this.speed);
        this.speed *= -.28;
      } else if (this.angle<0) {
        this.angle = 0;
        this.speed *= -.24;
      }
      this.spin -= (125*Math.sin(this.lift)+2.35*this.spin)*h;
      this.lift += this.spin*h;
      if (this.lift<0) {
        if (this.spin < -1.75 && !this.wait) {
          sound(this.spin < -3.3 ? 'gate-knocker' : 'gate-settle',this.bead);
          this.wait = .18;
        }
        this.lift = 0;
        this.spin *= -.36;
      }
    }
    if (Math.abs(this.spin)+this.lift<.001 && Math.abs(this.speed)+this.angle<.001)
      this.angle = this.speed = this.spin = this.lift = 0;
    this.pose();
  }
}
