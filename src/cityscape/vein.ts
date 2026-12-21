// Dragon Vein. The coloured trunks are continuous from the descending
// street through the Warm Row gallery, the Works and the red main.
import * as THREE from 'three/webgpu';
import { streetSet } from '../look/ranges';
import { PAVING_MIRROR } from '../look/paving';
import type { Vec } from '../core/hook';
import { SQUARE_Y as F } from '../ground/atlas';
import { Geo, S, V3 } from '../look/geo';
import { bakeNoise } from '../look/noise';
import { abs, attribute, float, min, mix, normalWorldGeometry, positionGeometry, sin, smoothstep, step, texture, uniform, vec2, vec3 } from '../look/tsl';
import { DRUM_MAINS, RISERS, WORKS_DRUMS } from '../places/stack/vein';
import { AMBER, BOTH, CIRCLE, JADE, LINEN, STEEL } from './hoist';
import { type HawkState, Plumes } from './plumes';
import { type HeatState, type OpenVents, Pressure, type SurgeState, wheel } from './pressure';
import { legends } from './plates';
import { compression, patchwork, pipeGate } from './works';
import { heatNetwork, indicator, dialAngle } from './heat-network';
import { receiverFrame, YardMeter } from './yard-meter';
import { channelSigns, dryChannel } from './dry-channel';
import { bendSigns, flight, floodWall } from './flood-wall';
import { boilerRooms, drumFittings } from './boiler-rooms';
import { pumpFrame, ReturnPump } from './return-pump';
import { mainBridge } from './main-bridge';
import { kilnDetails } from './kiln';
import { hookEye, ivy } from './yard';

const PI = Math.PI, RED = 0xae2e1b, BRASS = 0xb48849, INK = 0x272628, RUST = 0x6b3925;
const BLUE = 0x205b7a, LO = F - 44, RING = F - 35;

function enamel(noise:THREE.Texture) {
  const m = new THREE.MeshStandardNodeMaterial(), p = positionGeometry, c = attribute('aCol','vec4');
  const f = attribute('aFace','vec4'), edge = min(f.xy,f.zw.sub(f.xy)), beat = uniform(0);
  const bands = texture(noise,vec2(p.x.add(p.z.mul(.92)).mul(.274),p.y.mul(.072).add(p.z.mul(.049))));
  // The blue noise channel contains long streaks. Only sample it in
  // the gravity-aligned projection. Keep chips local to rims and seams.
  const grain = texture(noise,vec2(p.z.sub(p.x.mul(.81)).mul(.749),p.y.add(p.x.mul(.213)).mul(.614)));
  const rim = float(1).sub(smoothstep(.003,.049,min(edge.x,edge.y)));
  const corrosion = smoothstep(.564,.886,bands.g.mul(.43).add(grain.r.mul(.297))
    .add(bands.b.mul(.249)).add(rim.mul(.163)));
  const scars = rim.mul(smoothstep(.507,.839,grain.a));
  const finish = mix(c.rgb,vec3(.157,.043,.017),corrosion.mul(.785)).mul(grain.r.mul(.209).add(.917))
    .mul(bands.b.mul(.271).add(.872));
  const brass = mix(finish,vec3(.432,.287,.149),scars.mul(.579));
  const is = (k:number) => float(1).sub(step(.4,abs(c.w.sub(k))));
  m.name = 'Dragon Vein • oxidized pressure vessels';
  m.colorNode = brass;
  m.roughnessNode = grain.r.mul(.398).add(.243).add(corrosion.mul(.186));
  m.metalnessNode = scars.mul(.419).add(.341);
  const pulse = uniform(0), pressure = uniform(1);
  // Light travelling down the feed, around Pipe Gate and along the row.
  // The blue branch still follows its own valve, including a cold shutoff.
  const distance = p.z.sub(p.x);
  const glow = sin(distance.mul(.407).sub(pulse)).mul(.432).add(.576).mul(pressure);
  const heat = is(S.lacquer).mul(glow);
  m.emissiveNode = brass.mul(normalWorldGeometry.y.mul(.081).add(.266))
    .add(c.rgb.mul(is(S.emissive).add(is(S.gold).mul(beat)).add(heat)));
  return { m, beat, pulse, pressure };
}

// Straight circular section in local Y. Stagger the flanges and split
// clamping bands so the pipes can be followed from underneath as well.
function trunk(g:Geo, h:number, r:number, paint:number, phone:boolean, step=4.7) {
  const sides = phone ? 11 : 17, count = Math.max(1,Math.ceil(h/step));
  g.hex(paint).cyl(r,r,h,sides);
  for (let i = 0;i < count;i++) {
    const y = (i+.193)*h/count, d = Math.min(.214,r*.264);
    g.hex(STEEL).cyl(r+d,r+d,d*1.33,sides,0,y);
    g.hex(INK).cyl(r+d*1.01,r+d*1.01,d*.203,sides,0,y+d*.556);
    g.hex(BRASS).cyl(r*1.024,r*1.024,d*.296,sides,0,y+d*2.218);
    if (phone || r < .317) continue;
    for (let j = 0;j < 9;j++) {
      const a = j * CIRCLE/9;
      g.hex(BRASS).cyl(d*.237,d*.239,d*1.64,5,(r+d*.517)*Math.sin(a),y-d*.154,(r+d*.517)*Math.cos(a));
    }
  }
}

function street(g:Geo,phone:boolean) {
  // A signal arch seen through the Laundry Deck crossing. Its supports
  // stay tight to the sides where the descending stair begins.
  g.at(-23.429,F-30.5,-14.5,PI/2);
  g.hex(INK).box(8.897,.947,.533,0,4.917);
  g.hex(RED).box(6.63,1.771,.642,0,4.717);
  for (const d of BOTH) {
    g.hex(BRASS).box(8.84,.151,.721,0,4.771+.857*d);
    g.hex(RED).cyl(.233,.261,6.144,10,d*4.212,-.479);
    g.hex(BRASS).cyl(.301,.311,.177,9,d*4.212,.297);
    g.hex(INK).cyl(.069,.069,1.649,7,d*3.664,3.081);
    g.surf(S.emissive).color(2.989,.723,.199).sphere(.391,d*3.664,3.791,0,10,7,1.29).surf(S.concrete);
  }
  g.pop();
  for (let i = 0;i < 3;i++) {
    const colour = [RED,AMBER,BLUE][i];
    g.at(-61.831,LO+4.442+i*.611,-10.717-i*.822,0,0,-PI/2+Math.atan(.35));
    trunk(g,41.819,i? .247:.451,colour,phone);
    g.pop();
    g.at(-62.812-i*.647,LO+4.78+i*.647,-18.861,0,PI/2);
    trunk(g,8.272,.213,colour,phone);g.pop();
    g.at(-62.714,LO+4.792+i*.474,-1.657,0,PI/2);
    trunk(g,21.441,.211,colour,phone);g.pop();
    g.at(-62.094,LO+5.381+i*.567,9.4+i*.712,0,0,-PI/2);
    trunk(g,51.847,i===0?.498:.241,colour,phone);
    g.pop();
  }
  for (const z of [-8.627,-2.869,6.783,13.246]) {
    const hanging = z > 8;
    g.at(-62.681,LO+(hanging ? 4.316:0),z);
    trunk(g,hanging ? 3.105:7.421,.452,RED,phone,2.38);
    g.pop();
  }
  g.hex(RED).tube([V3(-62.681,LO+4.61,13.246),V3(-62.523,LO+4.429,11.724),V3(-62.07,LO+5.381,9.4)],.452,11);
  // The upper bridge landing is open to the chimney on the west side.
  for (const z of [-7.935,-3.904]) {
    g.hex(JADE).cyl(.173,.173,5.916,9,-62.136,F-36,z);
    g.surf(S.emissive).color(.213,1.766,1.29).box(.094,1.523,.129,-62.308,F-34.983,z).surf(S.concrete);
  }
  for (const x of [-61.83,-60.641,-59.465,-58.319]) for (const d of BOTH) {
    g.hex(AMBER).box(.589,.029,.157,x,F-35.985,-5.929+d*1.442);
  }
  ivy(g,-56.358,F-32.399,-9.814,4.029,2.732,phone);
  // A vibration travels from the header to the family tap. A single
  // colour crosses the upper bridge at head clearance and enters V-b.
  g.hex(BLUE).tube([V3(-43,LO+.124,13.218),V3(-43,LO+3.798,13.218),
    V3(-43,LO+4.673,12.713),V3(-43,LO+5.143,10.586),V3(-43,LO+11.957,9.547),
    V3(-43,LO+12.427,8.214),V3(-43,LO+12.427,-35.621),V3(-42,LO+11.907,-37.87),
    V3(-42,LO+7.186,-37.87)],.157,9);
  for (let i=0;i<16;i++) {
    const z = 7.84-i*2.814;
    g.surf(S.gold).color(.156,1.061,1.762).cyl(.197,.197,.163,9,-43,LO+12.427,z,'z').surf(S.concrete);
  }
  g.hex(BRASS).cyl(.352,.352,.194,12,-42,LO+8.536,-37.837,'z');
  g.at(-42,LO+8.536,-37.539); wheel(g,.438,RED); g.pop();
}

function vessels(g:Geo,phone:boolean) {
  for (const [i,[x,y,z,r,h]] of WORKS_DRUMS.entries()) {
    const body = i%3 === 1 ? JADE : RED;
    g.at(x,F+y,z, x < -31 || x < 70 && x > 0 && x !== 24.519 ? PI*.29:-PI*.296);
    g.hex(INK).cyl(r*.996,r*.983,.387,14);
    g.hex(body).lathe([[r*.917,.157],[r,.57],[r,h-.476],[r*.926,h-.267],[r*.51,h-.081],[.039,h]],phone?12:19);
    for(const v of [.617,h*.371,h*.731,h-.628]) {
      g.hex(STEEL).cyl(r*1.038,r*1.038,.177,17,0,v);
      g.hex(BRASS).cyl(r*1.049,r*1.049,.042,17,0,v+.066);
    }
    g.hex(INK).cyl(.61,.613,.396,13,0,2.07,r-.194,'z');
    g.at(0,2.071,r+.31);wheel(g,.587,AMBER);g.pop();
    g.hex(LINEN).box(.66,.199,.07,0,1.168,r);
    drumFittings(g,h,r,phone);
    g.pop();
  }
  for (const [x,z] of RISERS) {
    for (const y of [.821,2.81]) for (const d of BOTH) {
      g.hex(BRASS).box(1.522,.062,.091,x,LO+y,z+d*.818);
      for(let j=-2;j<=2;j++) g.hex(INK).cyl(.041,.041,.077,6,x+j*.318,LO+y,z+d*.874-.036,'z');
    }
    g.at(x,LO+1.778,z-.819,PI);wheel(g,.364,AMBER);g.pop();
  }
}

function gallery(g:Geo,phone:boolean) {
  hookEye(g,-22.263,RING+.268,43.2,-PI/2);
  hookEye(g,22,RING+.256,56.319);
  for (let j=0;j<3;j++) {
    const x = -43.237+j*.803;
    g.at(x,LO+10.371+j*.627,22.351,0,PI/2); trunk(g,26.914,.362,[BLUE,AMBER,RED][j],phone); g.pop();
    g.at(-43.819,LO+10.13+j*.661,23.543+j*.727,0,0,-PI/2);
    trunk(g,27.271,.328,[BLUE,AMBER,RED][j],phone); g.pop();
  }
  // A gap between the two big barrels leaves the return walkway
  // five metres below usable. The narrower feeds pass over its head.
  for (const [x,h] of DRUM_MAINS) {
    g.at(x,RING-3.966,53,0,0,-PI/2); trunk(g,h,3.371,RED,phone,6.43); g.pop();
  }
  for (let j=0;j<6;j++) {
    g.at(7.536,RING-1.059,50.601+j*.964,0,0,-PI/2); trunk(g,16.936,.391,j%3?RED:STEEL,phone); g.pop();
  }
  for (let j=0;j<36;j++) {
    const x = -10+(j+.5)*56/36;
    g.hex(j%4 ? 0x772e21 : 0x8f3929).box(1.542,.054,5.953,x,RING-.014,53);
    for(const d of BOTH) {
      g.hex(STEEL).box(1.553,.232,.251,x,RING-.116,53+2.889*d);
      g.hex(j%2 ? AMBER : INK).box(1.545,.043,.163,x,RING,53+2.767*d);
      for (const dx of BOTH) g.hex(BRASS).cyl(.056,.049,.036,6,x+dx*.604,RING+.013,53+2.353*d);
    }
  }
  for (const [x,z,yaw] of [[-22,43.2,-PI/2],[22,56,0],[33.4,56,0],[40,59,-PI/2]]) {
    g.at(x,RING+.027,z,yaw);
    for(const d of BOTH) {
      g.surf(S.emissive).color(.097,1.426,1.17).box(.764,.017,.093,d*.593,0,-.273).surf(S.concrete);
      g.hex(AMBER).box(.137,.021,.874,d*1.192,0,-.496);
    }
    g.pop();
  }
}

export class Vein {
  readonly group = new THREE.Group();
  private readonly iron;
  private readonly vents: Plumes;
  private readonly controls: Pressure;
  private readonly needle: THREE.Mesh;
  private readonly fittings;
  private readonly pump: ReturnPump;
  private readonly receiver: YardMeter;
  constructor(scene:THREE.Scene, private readonly phone:boolean, noise: THREE.Texture = bakeNoise()) {
    this.group.name = 'Dragon Vein';
    this.iron = enamel(noise);
    this.needle = indicator(this.iron.m);
    this.group.add(this.needle);
    this.pump = new ReturnPump(this.group,this.iron.m,phone);
    this.receiver = new YardMeter(this.iron.m,phone);
    this.group.add(this.receiver.group);
    const row = new Geo(), works = new Geo(), mains = new Geo();
    street(row,phone); pipeGate(row,phone);
    heatNetwork(row,phone);
    vessels(works,phone); compression(works,phone); boilerRooms(works,phone);
    gallery(mains,phone); patchwork(mains,phone);
    pumpFrame(mains,phone);
    mainBridge(mains,phone);
    receiverFrame(mains,phone);
    dryChannel(mains,phone);
    floodWall(mains,phone);
    flight(this.group,phone);
    for(const g of [row,works,mains]) this.group.add(streetSet(g.build(),this.iron.m));
    // Put the fixed pipes, gauge hand and working crank in the wet apron.
    // Keep the warning graphics, steam and placards out of the reflected pass.
    if (!phone) this.group.traverse(o => { if (o instanceof THREE.Mesh) o.layers.enable(PAVING_MIRROR); });
    this.fittings = kilnDetails(this.group,this.iron.m,phone);
    this.vents = new Plumes(this.iron.m,noise,phone);
    this.controls = new Pressure(this.iron.m,phone);
    this.group.add(this.vents.group,this.controls.group);
    legends(this.group,[
      ...channelSigns,
      ['洗衣房','Wash House',-23.192,F-26.604,0,3.14,-PI/2,'jade'],
      ['配電室','Switch Room',-3.194,F-26.604,3,3.24,-PI/2,'wine'],
      ['熱水','Hot Water',-39.189,LO+7.62,-.5,3.34,-PI/2,'gold'],
      ['泵房','Pump House',-33.812,LO-6.438,-.5,3.38,PI/2,'ink'],
      ...bendSigns,
      ['龍脈','Dragon Vein',-23.071,F-25.783,-14.5,6.39,PI/2,'wine'],
      ['太平坊','Taiping Ward',-23.789,F-25.783,-14.5,6.39,-PI/2,'jade'],
      ['暖巷','Warm Row',-66.437,LO+3.884,-10.071,4.137,PI,'ink'],
      ['閥門廳','Valve Floor',-38.521,LO+3.57,17.411,5.196,PI,'wine'],
      ['機房','The Works',-26.637,LO+3.628,21.421,5.157,PI,'ink'],
      ['回水','Family tap',-42,LO+9.883,-37.493,2.357,0,'jade'],
      ['主幹','Red main',-10.297,RING+3.621,53,4.813,-PI/2,'wine'],
      ['回程梯','Service stairs',18.134,RING-1.889,61.833,2.735,PI,'gold'],
    ]);
    scene.add(this.group);
  }
  detachDetails() { for (const prop of this.fittings) prop.release(); }
  update(eye:Vec,seconds:number,hawk:HawkState,heat:HeatState,surge:SurgeState,pursuit=0,purge=0,vents?:OpenVents) {
    this.group.visible = eye.y < (this.phone ? 244:258) && eye.x < 96 && eye.z > -81 && eye.z < 124 &&
      !(eye.x < -76 && eye.z < -21 && eye.y > 242);
    for (const prop of this.fittings) prop.update(eye,seconds);
    if (!this.group.visible) return;
    this.iron.beat.value = heat.branch==='cut' ? .012 : .731+.52*Math.sin(seconds*6.149);
    this.iron.pulse.value = seconds * 3.257;
    this.iron.pressure.value = surge.phase==='active' ? 1.422 : surge.phase==='warning' ? 1.137 : .719;
    this.needle.rotation.z = dialAngle(seconds,heat,surge);
    this.receiver.update(this.needle.rotation.z,purge);
    this.pump.update(eye,seconds);
    this.vents.update(seconds,hawk,surge,pursuit,purge,vents,this.needle.rotation.z);
    this.controls.update(seconds,heat,surge,vents);
  }
}
