// Han's stalls. The collision body and its wooden top share one footprint.
// All time on the loose fruit comes from the game clock, including hit stop.
import * as T from 'three/webgpu';
import { STALL, WEIGHTS, PUMPS, type MarketRun } from '../chapter/market';
import type { Vec } from '../core/hook';
import { world } from '../ground/atlas';
import { vec } from '../ground/city';
import { Geo } from '../look/geo';
import { FREEZER } from '../places/stack/market';
import { lettering, metalwork } from './fixtures';
import { workshopMetal } from './hoist';

const bronze = 0xb28240, black = 0x212b2b, wine = 0x9e2e23, worn = 0x985531;
const jade = 0x225750, rice = 0xe4d1a4, rust = 0x86472a, nickel = 0xb1a081;
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const near = (p: Vec, at: Vec, reach: number) => Math.hypot(at.x - p.x, at.z - p.z, at.y - p.y) < reach;
const lit = (metalness = .2) => new T.MeshStandardMaterial({ vertexColors: true, metalness, roughness: .58 });
const attach = (parent: T.Object3D, child: T.Object3D, p: Vec) => {
  child.position.set(p.x, p.y, p.z); parent.add(child);
};

function signs(text: string, w: number, h: number, x: number, y: number, z: number, ink = '#ffd78a', stock = '#7b261d') {
  const print = lettering(640, 160, c => {
    c.fillStyle = stock; c.fillRect(0, 0, 640, 160); c.strokeStyle = c.fillStyle = ink;
    c.lineWidth = 4; c.strokeRect(8, 8, 624, 144); c.textAlign = 'center'; c.font = 'bold 93px serif';
    c.fillText(text, 320, 115, 575);
  });
  const o = new T.Mesh(new T.PlaneGeometry(w, h), print);
  o.position.set(x, y, z);
  return o;
}

function wheel() {
  const g = new Geo();
  g.hex(rust).cyl(.184, .185, .16, 14, 0, 0, .093, 'z');
  g.hex(nickel).cyl(.12, .12, .13, 12, 0, 0, .167, 'z');
  g.hex(wine).tube(Array.from({ length: 25 }, (_, i) => V(.313 * Math.cos(i * Math.PI / 12), .313 * Math.sin(i * Math.PI / 12), .2)), .038, 8);
  for (let i = 0; i < 6; i++) {
    g.at(0, 0, .2, 0, 0, i * Math.PI / 3).hex(wine).box(.047, .26, .051, 0, .17);
    g.hex(i ? wine : rice).box(.052, .058, .059, 0, .292, .013); g.pop();
  }
  g.hex(black).cyl(.05, .05, .042, 6, 0, 0, .251, 'z');
  const obj = new T.Group(), turn = metalwork(g, lit(.45));
  const lamp = new T.Mesh(new T.CircleGeometry(.038, 12), new T.MeshBasicMaterial());
  lamp.position.set(0, 0, .273);
  obj.add(turn, lamp, signs('霧  SPRAY', .64, .14, 0, .42, .048));
  return { obj, turn, lamp };
}

/** A public-address horn angled down into the fish market. The rolled rim,
 * recessed driver and stamped grille stay in the freezer's one metal mesh. */
function tannoy(g: Geo) {
  g.hex(black).box(.286, .047, .217, .517, 2.117, .234);
  for (const side of [-1, 1]) {
    const x = .52 + side * .138;
    g.hex(0x464943).box(.024, .304, .089, x, 2.265, .237);
    g.hex(nickel).cyl(.036, .036, .042, 10, x - .019, 2.392, .235, 'x');
    g.hex(black).cyl(.021, .021, .051, 6, x - .024, 2.392, .235, 'x');
  }
  g.at(.52, 2.417, .232, -.08, Math.PI / 2 + .465);
  g.hex(black).cyl(.084, .088, .153, 16, 0, -.149);
  g.hex(0x847565).lathe([[.087,-.108],[.102,-.091],[.101,.019],[.113,.04]], 24);
  g.hex(0xc7b28a).lathe([[.104,.017],[.11,.075],[.137,.134],[.19,.202],[.217,.222]], 36);
  g.hex(0x35362e).lathe([[.221,.215],[.226,.228],[.225,.247],[.211,.253],[.199,.246]], 36);
  g.hex(0xe2c589).lathe([[.226,.234],[.226,.242],[.221,.25],[.215,.251]], 36);
  g.hex(0x927957).lathe([[.204,.245],[.167,.209],[.133,.147],[.092,.067]], 36);
  g.hex(0x171b1a).lathe([[.166,.195],[.159,.189],[.154,.17],[.145,.17],[.111,.127],[.061,.094]], 32);
  g.hex(0x594734).lathe([[.158,.183],[.155,.19],[.15,.191],[.146,.189]], 32);
  g.hex(black).cyl(.061, .048, .062, 20, 0, .085);
  g.hex(0xb4975f).lathe([[.047,.147],[.044,.159],[.036,.163],[.03,.165],[0,.166]], 20);
  g.hex(0x33251a).cyl(.021, .021, .006, 16, 0, .164);
  g.hex(rice).cyl(.014, .014, .004, 12, 0, .17);
  for (const z of [-.118, .118]) g.hex(black).box(.316, .009, .008, 0, .224, z);
  // Shadow under each strip and a thin polished top edge on the stamping.
  for (let i = -6; i <= 6; i++) {
    const x = .03 * i, h = Math.sqrt(.201 ** 2 - x * x) * 2;
    g.hex(0x302b25).box(.011, .018, h, x, .238);
    g.hex(0xc9ad7e).box(.007, .003, h, x, .248);
    g.hex(0xe2c690).box(.0018, .002, h, x - .0036, .25);
  }
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * (.125 + i * .25);
    g.at(.211 * Math.sin(a), .25, .211 * Math.cos(a), a);
    g.hex(0x766443).cyl(.008, .008, .0026, 8);
    g.hex(0xe1c493).cyl(.0068, .005, .004, 6, 0, .002);
    g.hex(black).box(.002, .0016, .009, 0, .006);
    g.pop();
  }
  g.hex(0x35211e).box(.106, .01, .037, 0, .253, -.108);
  g.hex(wine).box(.099, .005, .031, 0, .261, -.108);
  for (const x of [-.029, 0, .029]) g.hex(rice).box(.016, .002, .015, x, .264, -.108);
  g.pop();
}

/** Rolled enamel edges, perished door seals, catch plates and worn corners. */
function freezerDoors(g: Geo) {
  for (const side of [-1, 1]) {
    const x = .37 * side;
    for (const end of [-1, 1]) {
      g.hex(0x938369).box(.695, .008, .007, x, 1.207 + end * .8, .466);
      g.hex(0xf3dfac).box(.677, .005, .007, x, 1.207 + end * .787, .466);
      g.hex(0x938369).box(.007, 1.603, .007, x + end * .344, 1.207, .466);
      g.hex(0xffe2ab).box(.004, 1.574, .007, x + end * .333, 1.207, .466);
      const y = 1.124 + end * .143, h = side * .083;
      g.hex(0x694523).box(.072, .063, .01, h, y, .469);
      g.hex(0xb6935d).box(.062, .055, .017, h, y, .475);
      g.hex(0xdabd75).box(.039, .041, .064, h, y, .51);
      g.hex(black).cyl(.01, .01, .009, 8, h, y, .541, 'z');
      g.hex(nickel).box(.014, .002, .002, h, y, .55);
    }
    for (const y of [.61, 1.75]) {
      g.hex(black).box(.089, .124, .015, .69 * side, y, .506);
      g.hex(0xa38457).box(.082, .117, .018, .69 * side, y, .512);
      g.hex(0xcac2a5).cyl(.024, .024, .143, 9, .723 * side, y - .0715, .523);
      for (const dy of [-.035, .035]) g.hex(black).cyl(.008, .008, .009, 6, .668 * side, y + dy, .52, 'z');
    }
    // Small chips cluster around the exposed edge, not across the whole panel.
    for (let i = 0; i < 23; i++) {
      const dx = .012 * Math.sin(i * 3.15 + side * .31);
      const h = .003 + .002 * Math.cos(i * 2.91);
      g.at((.683 + dx) * side, .426 + (i * .193 % .707), .469, 0, 0, i * .82);
      g.hex(i % 3 ? 0x9f794c : 0x705442).box(.005 + h, h, .003).pop();
    }
  }
}

// Anyone approaching by the ramp sees this face first. The door is on
// the far side. Keep all the coils and the motor inside the rear grille.
function condenser(g: Geo) {
  g.at(0, 0, -.37, Math.PI);
  g.hex(0x151d1e).box(1.427, 1.881, .044, 0, 1.078, .019);
  for (const d of [-1, 1]) {
    g.hex(nickel).box(.044, 1.91, .053, d * .694, 1.078, .038);
    g.hex(0x797359).box(1.429, .043, .069, 0, 1.079 + d * .938, .043);
    for (const y of [.162, .791, 1.415, 1.98])
      g.hex(black).cyl(.015, .015, .016, 6, d * .691, y, .064, 'z');
    g.hex(0x465655).box(.064, 1.022, .042, .397 * d, 1.27, .059);
  }
  // One continuous copper loop. On each return the tube rolls around a
  // formed bend. Upright fins run behind it and on into the lower tray.
  const bends: T.Vector3[] = [V(-.404, .452, .083), V(-.481, .545, .083), V(-.481, .671, .096)];
  for (let j=-10;j<=10;j++) g.hex(j%3?0x596160:0x787a6c).box(.023,1.149,.036,j*.055,1.207,.055);
  for (let i = 0; i < 10; i++) {
    const y=.671+i*.117, d=i%2?-1:1;
    bends.push(V(d*.534,y,.096));
    if (i===9) break;
    for (let k=1;k<=5;k++) {
      const a=Math.PI*k/5;
      bends.push(V(d*(.534+Math.sin(a)*.058), y+.0585*(1-Math.cos(a)),.096));
    }
  }
  bends.push(V(-.61,1.772,.096),V(-.634,1.816,.096),V(-.634,1.898,.067));
  g.hex(0xb67245).tube(bends,.018,6);
  for (const x of [-.389,.389]) for (const y of [.67,1.256,1.723])
    g.hex(nickel).box(.056,.047,.042,x,y,.096);
  // Belt guard, fan and a sprung compressor under the drip rail.
  g.hex(0x67746c).box(1.301,.042,.094,0,.607,.069);
  g.at(.404,.379,.057);
  g.hex(black).cyl(.206,.212,.031,20,0,0,0,'z');
  for(let i=0;i<7;i++) {
    g.at(0,0,.035,0,0,i*Math.PI*2/7);
    g.hex(0x9f8d68).at(0,.106,0,0,0,.341).box(.064,.141,.012).pop();
    g.hex(0x585f55).box(.013,.214,.015,0,.107,.019);
    g.pop();
  }
  g.hex(nickel).cyl(.041,.032,.028,9,0,0,.032,'z');
  for(const r of [.137,.209])g.hex(0x908a70).tube(Array.from({length:21},(_,i)=>
    V(r*Math.cos(i*Math.PI/10),r*Math.sin(i*Math.PI/10),.051)),.009,4);
  g.pop();
  g.hex(0x464a45).sphere(.188,-.388,.361,.061,11,6,1.127,.977,.247);
  g.hex(nickel).box(.431,.038,.079,-.388,.344,.084);
  g.hex(wine).box(.171,.261,.057,.011,.333,.079);
  for (const y of [.245,.423]) g.hex(rice).cyl(.039,.033,.027,8,.012,y,.101,'z');
  g.hex(0x856f51).box(1.23,.149,.069,0,1.902,.069);
  g.hex(rice).box(.468,.109,.012,-.291,1.901,.107);
  for (let i=0;i<12;i++) g.hex(black).box(i%3?.009:.023,.071,.006,-.477+i*.034,1.902,.117);
  for (const d of [-1,1]) {
    // The same rolled corners turn onto the enamelled sides.
    for (const y of [.148,1.928]) g.hex(0x638d83).box(.019,.073,.718,d*.781,y,-.35);
    g.hex(nickel).box(.026,1.787,.034,d*.768,1.035,-.021);
    for(let j=0;j<6;j++)g.hex(black).box(.024,.026,.421,d*.783,.263+j*.051,-.358);
  }
  g.pop();
}

function freezer() {
  const g = new Geo(), group = new T.Group();
  g.hex(jade).box(FREEZER.width, FREEZER.height-.06, .74, 0, 1.08);
  g.hex(black).box(1.521, 1.7, .12, 0, 1.208, .387);
  for (const d of [-1, 1]) {
    g.hex(d === 1 ? 0xd2c8a4 : rice).box(.707, 1.64, .104, d * .37, 1.207, .413);
    g.hex(black).box(.032, .36, .088, d * .083, 1.13, .477);
    g.hex(bronze).box(.031, .314, .04, d * .083, 1.124, .523);
    for (const y of [.61, 1.75]) g.hex(nickel).box(.107, .14, .057, d * .69, y, .48);
    for (const z of [-.25,.25]) g.hex(black).post(.13, .096, .124, d * .68, 0, z);
  }
  for (let i = 0; i < 12; i++) g.hex(black).box(.047, .123, .044, (i - 5.5) * .104, .212, .382);
  // Repurposed tannoy and a trailing extension lead run to the floor.
  freezerDoors(g);
  tannoy(g);
  condenser(g);
  for (const y of [.78, 1.45]) g.hex(nickel).box(.086, .032, .074, .808, y, .247);
  g.hex(wine).tube([V(.52, 2.426, .13), V(.818, 2.12, .214), V(.819, .7, .262), V(.98, .04, .29), V(1.27, .015, .32)], .018);
  // The cabinet sits below two overpasses. Give it the same reflected
  // street light as the other machines under the food deck.
  const cabinet = new T.Mesh(g.build(), workshopMetal());
  cabinet.receiveShadow = true;
  const wire = new Geo();
  wire.tube([V(-.012,.245,-.49),V(-.097,.245,-.49),V(-.137,.289,-.49),
    V(-.142,.388,-.49),V(-.097,.427,-.49),V(-.012,.423,-.49)],.016,7);
  const jumper=new T.Mesh(wire.build(),new T.MeshBasicMaterial({color:0xff3b1b}));
  group.add(cabinet, jumper, signs('永發冰室', .65, .17, -.364, 1.824, .47));
  return {group, jumper};
}
function counterweight() {
  const g = new Geo();
  g.hex(wine).cyl(.12,.12,.78,12,0,.12);
  g.hex(black).cyl(.29,.37,.2,12,0,-.18);
  g.hex(bronze).cyl(.38,.32,.23,12,0,.067);
  for (const y of [-.26,-.14,.17,.28]) g.hex(black).cyl(.365-y*.18,.365-y*.18,.041,14,0,y);
  g.hex(wine).cyl(.296,.181,.19,12,0,.31);
  for (let j = 0; j < 8; j++) g.at(0, 0, 0, j * Math.PI / 4).hex(rice).box(.046,.13,.058,0,.043,.347).pop();
  return metalwork(g, lit(.54));
}

export class Scales {
  private readonly pit = new T.Group();
  private readonly barrel = freezer();
  private readonly taps = PUMPS.map(wheel);
  private readonly stall = new T.Group();
  private readonly base = new T.Group();
  private readonly hooks = WEIGHTS.map(counterweight);
  private readonly ropes: T.Mesh[] = [];
  private readonly pan = new T.Group();
  private readonly fruit = new T.InstancedMesh(new T.SphereGeometry(.112, 10, 7), new T.MeshStandardMaterial({ roughness: .62 }), 60);
  private readonly scratch = new T.Object3D();

  constructor(scene: T.Scene, private run: MarketRun) {
    scene.add(this.pit);
    attach(scene, this.barrel.group, vec(world([FREEZER.x,FREEZER.y,FREEZER.z])));
    for (const [i, p] of PUMPS.entries()) {
      const o = this.taps[i].obj;
      o.rotation.y = p.yaw; attach(scene, o, vec(world(p.panel)));
    }
    const frame = new Geo(), carts = new Geo();
    for (const x of [-1.36,0,1.36]) for (const d of [-1, 1]) {
      carts.hex(worn).post(.125, 1.04, .11, x, .1, .51*d);
      carts.hex(black).cyl(.102,.102,.13,10,x,.123,d*.514,'x');
      frame.hex(worn).box(.115,.111,1.2,x,.208,0);
    }
    for (const side of [-1,1]) {
      frame.hex(0x522d20).box(3.02,.176,.1,0,.179,side*.511);
      carts.hex(rust).box(3.03,.258,.07,0,1.105,side*.589);
      carts.hex(nickel).box(3.062,.035,.082,0,1.232,side*.589);
    }
    carts.hex(worn).box(3,.119,1.17,0,.988,0);
    for (const x of [-1.44,-.48,.48,1.44]) carts.hex(0x99653d).box(.047,.196,1.19,x,1.139);
    for (const s of [-1, 1]) {
      const tag = signs('柑橘   三斤十元', 2.13,.349,0,.874,s*.646);
      tag.rotation.y = s > 0 ? 0 : Math.PI;
      this.stall.add(tag);
    }
    this.stall.add(metalwork(carts, lit(.08))); this.base.add(metalwork(frame, lit(.05)));
    for (const o of [this.stall,this.base,this.fruit]) attach(this.pit, o, STALL);
    for (let i = 0; i < this.fruit.count; i++) this.fruit.setColorAt(i, new T.Color([0xeb8022,0xe6551a,0xe4ac3b,0xf59727][i % 4]));
    this.fruit.frustumCulled = false;
    this.oranges(0);
    const rig = new Geo();
    for (const [i, p] of WEIGHTS.entries()) {
      rig.hex(worn).post(.31, 2.22, .31, p.x, p.y + 5.86, p.z)
        .hex(bronze).cyl(.237,.21,.28,12,p.x,p.y + 5.92,p.z);
      const wire = new T.Mesh(new T.CylinderGeometry(.033,.033,3.25,9), new T.MeshStandardMaterial({ color: 0x63342d }));
      attach(this.pit, wire, V(p.x, p.y + 4.486,p.z));
      this.ropes.push(wire);
      attach(this.pit, this.hooks[i], V(p.x, p.y+2.62,p.z));
      rig.hex(bronze).tube(Array.from({length: 33},(_,j) => V(p.x+Math.sin(j*Math.PI/16)*1.14,p.y+.011,p.z+Math.cos(j*Math.PI/16)*1.14)),.016);
    }
    this.pit.add(metalwork(rig,lit(.52)));
    const scale = new Geo();
    scale.hex(jade).cyl(.28,.215,.827,10,0,.414).hex(black).box(.83,.15,.66,0,.84);
    scale.hex(bronze).cyl(.38,.51,.13,16,0,1.01).hex(nickel).cyl(.47,.48,.034,16,0,1.08);
    scale.hex(jade).post(.082,.54,.082,0,.91,-.36).hex(black).box(.49,.24,.12,0,1.48,-.35);
    this.pan.add(metalwork(scale,lit(.37)), signs('0.820  kg',.46,.17,0,1.48,-.285,'#e45231','#1c1718'));
    attach(this.pit, this.pan,V(-45.44,238,20.55));
  }

  private oranges(t: number) {
    const fruit = this.fruit, scratch = this.scratch;
    for (let i = 0; i < fruit.count; i++) {
      const a = i * 2.4, v = 1.57 + 1.04 * Math.sin(i * 7.37), elapsed = Math.min(3.5,t);
      const spread = t > 0 ? (1 - Math.exp(-1.61 * elapsed)) * (2.5 + 1.41 * Math.cos(i * 1.67)) : 0;
      let y = 1.18 + v*elapsed - 4.9*elapsed*elapsed;
      if (y < .112) {
        const air = Math.max(0, elapsed - (v + Math.sqrt(v*v + 20.93))/9.8);
        y = .112 + Math.max(0, 2.54*air - 4.9*air*air);
      }
      scratch.position.set(-1.33 + i%12*.24 + Math.cos(a)*spread, y, (Math.floor(i/12) - 2) * .214 + Math.sin(a)*spread);
      scratch.rotation.z = spread*5; scratch.updateMatrix(); fruit.setMatrixAt(i,scratch.matrix);
    }
    fruit.instanceMatrix.needsUpdate = true;
  }

  draw(eye: Vec, time: number) {
    this.barrel.group.visible = near(eye,this.barrel.group.position,56);
    this.barrel.jumper.visible = !this.run.open;
    const valves = this.run.blinds;
    this.taps.forEach(({obj, lamp, turn}, i) => {
      obj.visible = near(eye, obj.position, 30);
      const on = valves & PUMPS[i].bit;
      turn.rotation.z += ((on ? -2.81 : 0) - turn.rotation.z) * .145;
      lamp.material.color.setHex(on ? 0x50eec0 : 0xff5936).multiplyScalar(1.78);
    });
    this.pit.visible = near(eye, STALL, 50);
    if (!this.pit.visible) return;
    const [when] = this.run.crash, past = time - when;
    if (this.run.broken) {
      this.stall.visible = past < 2.14;
      this.stall.position.y = STALL.y - Math.min(.77, 3.96 * past * past);
      this.stall.rotation.x = Math.min(1.45, 2.89 * past);
      if (!this.settled) { this.oranges(past); this.settled = past > 3; }
    }
    for (const [i, hook] of this.hooks.entries()) {
      const cut = this.run.severed(i), fall = time - this.run.crash[i + 1];
      this.ropes[i].visible = !cut;
      hook.position.y = WEIGHTS[i].y + (cut ? Math.max(.347, 2.62 - fall*fall*4.9) : 2.62);
      hook.rotation.z = cut ? Math.min(fall, 1) * .93 : Math.sin(time*1.45+i*.62)*.026;
    }
  }
  private settled = false;
}
