import type { Wear } from '../../../../pages/one/stage';
import { trainAt } from '../../../districts/kitchen-line/empty-stop-rail';
import { STANDS, at } from '../../../districts/kitchen-line/where';
import type { Shape, V3 } from '../../../look/parts/shape';
import { steamMesh } from '../../../look/parts/steam';
import { BRASS, DARK, INOX, STEEL, WOOD, can, dye, turned, worn } from '../../../look/things/make';
import { stands } from '../../city/now';
import type { Scenery } from '../scenery';
import { BOWL } from '../meal-rail/orders';
import { LIDS, seats } from './jobs';
import { site } from './places';
import { EMPTY } from './supper';
import { cord, jade, red, returned, soot, white } from './ware';

const oil = dye(BRASS, [1.44,.68,.21]);
const rim = [3,4,5].map((index,i) => {
  const stand = STANDS[index]!;
  const a = i ? i===1 ? 0 : .75 : -.7;
  const [x,y,z] = at(stand,a,.5,.76 + (i ? .366 : .405));
  return { x,y,z, angle: stand.turn };
});
const sizes = [.176,.149,.208];

export function lid(s: Shape, fit: number) {
  const r = sizes[fit]!;
  turned(s,[0,0,0], [[r-.012,-.018],[r,-.014],[r,.014],[r-.036,.043],[.052,.049],[0,.049]],
    STEEL,14,{paints:[DARK,INOX,STEEL,INOX]});
  // The first is caved in by a shoulder pole. Two little teeth in
  // another and the last cook's burned thumb on the deepest lid.
  if (fit === 0) s.tube([[-.134,.027,.09],[-.075,.055,.061],[.102,.052,.044],[.15,.027,.064]],.009,soot,5);
  if (fit === 1) for (const x of [-.046,.046]) {
    s.tube([[x-.017,.043,.091],[x,.019,.14],[x+.017,.027,.119]],.011,DARK,6);
  }
  if (fit === 2) can(s,[.052,.042,.096],.038,.008,DARK,9,soot);
  s.tube([[-.054,.046,0],[-.044,.106,0],[.044,.106,0],[.054,.046,0]], .016, WOOD,6,true);
  for(const x of [-.054,.054]) can(s,[x,.047,0],.021,.014,BRASS,7);
}

export function vapour(street: Scenery, p: V3, wide: number, high: number, jets: ReadonlyArray<number>,
    heat: (t: number, hour: number) => number, range=21): void {
  const { o } = street, noise = (o.game as { screen?: {wear?: Wear} }).screen?.wear?.dirt.noise;
  if (!noise) return;
  const [x,y,z]=p, point={x,y,z};
  const steam = steamMesh(jets.map(a=>({at:[a,0,0],wide,high,thick:.78})),
    [{ at:[0,.96,.32], colour:[1,.66,.34],power:26,reach:8,kind:'lamp' }],noise);
  const { mesh } = steam;
  mesh.position.copy(point);
  mesh.visible=false;
  o.game.scene.add(mesh);
  street.each((t,hour) => {
    mesh.visible = !o.film && stands(site) && o.near(point,range);
    if (!mesh.visible) return;
    const fire = heat(t,hour);
    if (fire <= 0) { mesh.visible=false; return; }
    steam.time.value=t;
    mesh.scale.y=fire;
    mesh.rotation.z=-(trainAt(o.game.hero)?.wash(x) ?? 0)*.61;
  });
  street.onEnd(()=>{
    mesh.removeFromParent();
    mesh.geometry.dispose();
    for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) m.dispose();
  });
}

function hotplate(s: Shape) {
  // Finger polish wraps over the worn lip of the original counter.
  worn(s,[-.818,-.382,.54],[.793,-.35,.574],jade,BRASS,.006);
  for (const x of [-.542,.304,.612]) {
    s.box([x,-.352,.548],[x+.09,-.345,.567],INOX);
    s.tube([[x,-.379,.576],[x+.039,-.385,.577]],.005,soot,4);
  }
  s.tube([[0,-.258,.218],[0,-.258,.336]],.104,DARK,14,true);
  for(let i=0;i<4;i++) {
    const a=(i-1.5)*.82;
    s.tube([[.078*Math.sin(a),-.258+.078*Math.cos(a),.335],
      [.094*Math.sin(a),-.258+.094*Math.cos(a),.335]], .009, i===1 ? white : BRASS,5,true);
  }
  for(let i=0;i<3;i++) {
    const x=-.31-.143*i;
    can(s,[x,-.36,.369],.066,.125,INOX,10,jade);
    s.tube([[x-.042,-.23,.361],[x+.042,-.23,.361]], .009,red,5);
  }
}

export function kitchens(street: Scenery): void {
  const pot = rim[1]!, stove = () => street.life.read(EMPTY);
  const flame = () => street.hand(EMPTY)?.tool.kind === 'dial' ? street.hand(EMPTY)!.value :
    !stove() || stove()?.step === 'flame' ? 3 : 1;
  const heat = (t: number) => .37 + .228*flame() + .036*Math.sin(t*5);
  const leaning = () => trainAt(street.o.game.hero)?.wash(pot.x) ?? 0;
  street.add(site,pot,hotplate,{face:180,range:19}).name='kitchen/burnished stove';
  street.add(site, {x:pot.x,y:pot.y-.258,z:pot.z-.35},s=>{
    s.tube([[0,0,0],[0,0,-.044]],.046,BRASS,10,true);
    s.tube([[0,0,-.043],[0,.072,-.046]],.018,red,6,true);
  },{range:12,change(g){g.rotation.z=(flame()-1.5)*.82;}}).name='kitchen/brass ear';
  street.add(site,pot, s=>{
    for (const r of [.061,.135]) turned(s,[0,.005,0],[[r-.009,0],[r,.004],[r+.009,0]],oil,18);
    for (const x of [-.094,-.048,.091]) can(s,[x,.001,.066],.014,.015,white,7);
  },{ range:15,change(g,t) {
    const pressure = leaning();
    g.position.y=pot.y+.002+Math.abs(Math.sin(t*4))*.006*flame();
    g.scale.x=.96+.063*Math.sin(t*5)+.23*pressure*Math.sin(t*19);
    g.rotation.z=pressure*.07;
  }}).name='kitchen/oil';
  street.add(site,pot,s=>{
    for(const x of [-.156,-.032,.106]) s.box([x,-.296,.208],[x+.04,-.044,.223],white);
    s.box([-.174,-.067,.108],[.154,-.044,.201],oil);
  },{face:180,range:17,change(g,t) {
    const wave=leaning();
    if(Math.abs(wave)<.06) return false;
    g.position.x=pot.x+Math.sin(t*6.9)*.116;
    g.scale.y=.47+Math.abs(wave)*.52;
  }}).name='kitchen/light on the pot';

  for(const [i, p] of rim.entries()) {
    const fit=seats[i]!.fit;
    const step=()=>street.life.read(LIDS);
    const matched=()=> {
      const q=step();
      return q && (q.result==='won' || q.step.endsWith('-'+(i+1)) || q.step.endsWith('-'+(i+2)));
    };
    const sealing=()=>step()?.step==='steam-'+i && !step()?.result;
    const rise=()=> Math.min(1,Math.abs((street.hand(LIDS)?.value ?? 0)-2));
    street.add(site,p,s=>lid(s,fit),{face:p.angle,range:17,change(g,t) {
      const done=matched();
      const show = done || sealing() || (i===1 && !step() && street.life.read(EMPTY)?.result!=='won');
      if(!show) return false;
      const held=sealing(), height=held ? .036+.19*rise() : done ? .016 : .11+.038*Math.sin(t*2.3);
      g.position.y=p.y+height;
      g.rotation.z=held||done ? 0 : .42+.032*Math.sin(t*4);
    }}).name='kitchen/lid '+i;
    vapour(street,[p.x,p.y+.028,p.z],fit===1 ? .104 : .21,i===1?1.12:.79,
      fit===1?[-.094,.094]:[0],(t,h)=>{
        if(sealing()) return .18+rise()*.88;
        if(matched()) return .12;
        if(i===1) return heat(t);
        if(!i && street.hand(EMPTY)?.tool.kind==='bell') return .08+.4*Math.abs(street.hand(EMPTY)!.value-2);
        return h<5 && !stove() ? 0 : .85+.08*Math.sin(t*2+i);
      });
  }
  // A felt ring under the bowls keeps the high line quiet. The common
  // table below sends a second stack back uncovered.
  const well=()=>street.life.read(BOWL)?.choice;
  street.add(site,pot,s=>{
    returned(s,[-1.53,-.36,.188],3);
    can(s,[-1.53,-.365,.188],.123,.01,jade,12);
  },{face:180,range:17,change:()=>!!well()}).name='kitchen/dishes from the Well';
  street.add(site,pot,s=>{
    returned(s,[-1.326,-.36,.368],2);
  },{face:180,range:17,change:()=>well()==='meal'}).name='kitchen/second stack';
  street.add(site,pot,s=>{
    s.tube([[-1.64,-.364,.18],[-1.59,-.114,.193],[-1.47,-.114,.192],[-1.413,-.364,.178]],.012,cord,6);
  },{face:180,range:17,change:()=>well()==='felt'}).name='kitchen/felt strap';
}
