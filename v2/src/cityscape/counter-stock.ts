// Only the things set down for a customer. The operators' teapot, bowls,
// tools and hand positions stay on their original worktop marks.
import * as T from 'three/webgpu';
import type { Vec } from '../core/hook';
import { SQUARE_Y } from '../ground/atlas';
import { Geo } from '../look/geo';
import { COVERED_ROAD, STREET } from '../look/street-plan';
import { attribute } from '../look/tsl';
import { Prop, type Site } from './foundry';
import { NOTICES } from '../look/street-notices';
import operaPrint from './foundry/print-opera.ndp?url&no-inline';
import roofPrint from './foundry/print-roof.ndp?url&no-inline';
import meiPrint from './foundry/print-mei.ndp?url&no-inline';
import nightPrint from './foundry/print-night.ndp?url&no-inline';
import dawnPrint from './foundry/print-dawn.ndp?url&no-inline';
import paperPrint from './foundry/print-paper.ndp?url&no-inline';
import boardPrint from './foundry/print-board.ndp?url&no-inline';
import teaPrint from './foundry/print-tea.ndp?url&no-inline';
import { repairShelf } from './repair-shelf';
import { AwningDrain } from './awning-drain';
import type { PavingWater } from '../look/runoff';
import { workshopMetal } from './hoist';
import bamboo from './foundry/street-buns.ndp?url&no-inline';
import soup from './foundry/street-noodles.ndp?url&no-inline';
import chilies from './foundry/street-chilies.ndp?url&no-inline';
import tin from './foundry/tea-caddy.ndp?url&no-inline';
import service from './foundry/tea-service.ndp?url&no-inline';

const noodle = COVERED_ROAD.shops.find(s => s.id === 'noodles')!.counter;
const tea = COVERED_ROAD.shops.find(s => s.id === 'tea')!.counter;

// Contact on the counter under the steamer, stove, serving tray and kettle.
// Keep the edges wholly within the wooden top, even viewed from underneath.
function shade() {
  const g = new Geo();
  for (const shop of [noodle,tea]) {
    const spots = shop === noodle ? [
      [-1.38,0,.202,.22],[-.63,0,.198,.153],[-.104,-.179,.136,.14],
      [.19,.213,.086,.081],[.65,.095,.2,.192],[1.035,.14,.059,.059],[1.36,0,.238,.163],
    ] : [[-1.45,0,.129,.131],[-1.043,.024,.083,.087],[-.79,.135,.09,.091],
      [0,-.163,.221,.11],[.613,.049,.249,.15],[1.302,-.05,.39,.112]];
    const n = 47, m = 11, start = g.vertexCount;
    g.grid(n,m,(u,v,p) => p.set(shop.x+(u-.5)*3.59,shop.y+.0035,shop.z+(.5-v)*.781));
    for (let i=0; i<=n; i++) for (let j=0; j<=m; j++) {
      const x = (i/n-.5)*3.59, z = (.5-j/m)*.781;
      let alpha = 0;
      for (const [u,v,w,h] of spots) {
        const d = Math.max(0,Math.hypot((x-u)/w,(z-v)/h)-.926);
        alpha = Math.max(alpha,.68*Math.exp(-d*d*3.31));
      }
      g.col[(start + j*(n+1) + i)*4] = alpha*Math.min(1,i,j,n-i,m-j);
    }
  }
  AwningDrain.residue(g);
  const material = new T.MeshBasicNodeMaterial({color:0x291809,transparent:true,depthWrite:false});
  material.opacityNode = attribute('aCol','vec4').x;
  return new T.Mesh(g.build(),material);
}

export class CounterStock {
  readonly group = new T.Group();
  private readonly props: Prop[];
  private readonly drain: AwningDrain;
  private readonly local = new T.Vector3();

  constructor(scene: T.Scene, phone: boolean) {
    this.group.name = 'Covered Road • customer side';
    this.group.position.y = SQUARE_Y;
    const paint = workshopMetal(), buns = new Geo(), bowl = new Geo(), ties = new Geo();
    buns.hex(0xbe843a).cyl(.137,.137,.083,10,0,0,.045);
    for (let i=-1; i<=1; i++) buns.hex(0xffe2bb).sphere(.041,i*.074,.082,.047,6,4);
    bowl.hex(0xece9da).cyl(.058,.115,.077,10);
    bowl.hex(0xb07739).cyl(.103,.103,.005,10,0,.076);
    // Distant forms keep every contact shadow grounded if a request stalls.
    const tray = new Geo(), jar = new Geo(), bunch = new Geo();
    tray.hex(0x692819).box(.518,.025,.336,0,.019,0);
    tray.hex(0x62a999).sphere(.099,-.109,.102,0,8,6,.74).cyl(.05,.046,.029,8,-.109,.17,0);
    for (const dz of [-.069,.069]) tray.hex(0xefe5cb).cyl(.034,.053,.061,8,.129,.031,dz);
    jar.hex(0x368773).cyl(.076,.074,.214,9).cyl(.074,.06,.034,9,0,.214);
    jar.hex(0xf5e6c6).box(.089,.115,.011,0,.121,.074);
    bunch.hex(0xa22717).cyl(.008,.045,.15,5,0,.011).cyl(.046,.021,.158,6,0,.16);
    bunch.hex(0x54402b).cyl(.011,.006,.09,4,0,.309);
    const peppers: Site[] = [];
    for (const [x,h,z,yaw,scale] of [[-105.981,2.718,-32.08,.21,1.194],[-105.708,2.583,-32.074,-.52,1.11],
        [-101.042,2.696,-32.106,.49,1.28]]) {
      ties.hex(0x574332).cyl(.006,.006,3.198-h,5,x,h,z);
      ties.hex(0xaa6737).cyl(.031,.031,.044,6,x,h-.035,z,'x');
      peppers.push([x,h-scale*.397,z,yaw,scale]);
    }
    const { x, y, z } = noodle, reach = phone ? 6.7 : 10;
    this.props = [
      new Prop(this.group,'Steamed buns',bamboo,[[x+.65,y+.412,z+.028,.016,1.49]],reach,[buns.build(),paint]),
      new Prop(this.group,'Noodles in broth',soup,[[x+.185,y,z+.214,.362,1.183]],reach,[bowl.build(),paint]),
      new Prop(this.group,'Dried chilies',chilies,peppers,reach+1,[bunch.build(),paint]),
      new Prop(this.group,'Mist Leaf tea',tin,[[tea.x-1.043,tea.y,tea.z+.024,.17,1.21],
        [tea.x-.79,tea.y,tea.z+.135,-.239,1.38]],reach,[jar.build(),paint]),
      new Prop(this.group,'Tea for two',service,[[tea.x+.608,tea.y,tea.z+.053,-.076,.996]],reach,[tray.build(),paint]),
    ];
    const prints = {opera:operaPrint,roof:roofPrint,mei:meiPrint,night:nightPrint,
      dawn:dawnPrint,paper:paperPrint,board:boardPrint,tea:teaPrint};
    for (const [key,x,y,d,k] of NOTICES) {
      const site: Site=[x,y,STREET.right-d,Math.PI,k];
      this.props.push(new Prop(this.group,'Notice • '+key,prints[key],[site],phone?5.1:8,undefined,2.4));
    }
    this.props.push(...repairShelf(this.group,paint,ties,phone));
    this.drain = new AwningDrain(this.group,paint,ties,this.props,reach);
    this.group.add(new T.Mesh(ties.build(),paint),shade());
    scene.add(this.group);
  }

  update(eye: Vec, time: number, rain = 0, water?: PavingWater, explore = true): void {
    this.local.set(eye.x,eye.y-SQUARE_Y,eye.z);
    this.drain.update(this.local,time,rain,water);
    if (explore) for (const prop of this.props) prop.update(this.local,time);
  }
  detachDetails(): void { for (const prop of this.props) prop.release(); }
}
