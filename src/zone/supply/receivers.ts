// The docket and its recipients. A visit before the order, the shift in progress,
// the first delivery and the returning empty all have different things to look at.
import type { Group } from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Live } from '../../crowd/view';
import { mark } from '../../districts/white-wards/where';
import type { Shape } from '../../look/parts/shape';
import { can, legs } from '../../look/things/make';
import { stands } from '../city/now';
import type { Life } from '../neighbourhood/work';
import type { Zone } from '../open';
import { brings } from '../people';
import type { Props } from '../stories/props';
import { BLUE, BRASS, CLAY, IRON, OCHRE, RED, SLIP, TEAL, WOOD, bowl, bracket, hatch, load, patch, reel, trolley } from './cargo';
import { liftShelf, local, put } from './hands';
import { influence, status, type Influence } from './ledger';
import { point, sites, type Site } from './sites';
import type { Line } from './timetable';

type State = ReturnType<typeof status>;
type Show = (q: State, i: Influence, t: number, held: boolean) => void;
type Add = (draw: (s: Shape) => void) => Group;
const offset = (v: Vec, x: number, z: number, y = 0): Vec => ({ x:v.x+x, y:v.y+y, z:v.z+z });

function bench(s: Shape): void {
  legs(s,.62,.45,.62,.047,WOOD,{rungs:1});
  s.box([-.31,.62,-.225],[.31,.682,.225],WOOD,{bevel:.01});
  s.box([-.22,.491,.215],[.22,.66,.232],TEAL);
  for (let i=0;i<3;i++) s.box([-.129+i*.094,.524,.232],[-.077+i*.094,.631,.236],SLIP);
}
function stool(s: Shape): void {
  legs(s,.347,.346,.398,.039,WOOD,{lean:.053,rungs:1});
  can(s,[0,.397,0],.235,.045,RED,12);
}

function receipt(line: Line, site: Site, at: Vec, add: Add, invite: (who: Live, p: Vec, yaw: number) => void): Show {
  const hand: Live = { ...local(line,site+'-receives',site==='school'), ...(site==='stool'?{ seat:.449 }:{}) };
  switch (site) {
    case 'shelf': {
      // This is a quarter turn about a steel pin, supported by a single trestle.
      // The two porters walk arcs around the pin. Their grips stay 31 cm from
      // their chests and meet the end handles after every change of heading.
      const pin = offset(at, 0, -.69), partner = local(line, 'shelf-partner');
      const support = add(s => {
        bench(s);
        can(s, [0, .682, 0], .097, .128, IRON, 8);
      });
      const turn = add(s => {
        for (let i = -1; i <= 1; i++)
          s.box([-.592, 0, .165 * i - .079], [.592, .042, .165 * i + .079], WOOD, { bevel: .008 });
        for (const side of [-1, 1]) {
          for (const z of [-.232, .232])
            s.tube([[side * .54, .02, z], [side * .671, .034, z]], .019, BRASS, 5);
          s.tube([[side * .671, .034, -.236], [side * .671, .034, .236]], .026, TEAL, 7, true);
          s.box([side * .46 - .02, -.009, -.249], [side * .46 + .02, .052, .249], BLUE);
        }
      });
      const quilt = add(s => load(s, 'bedding', false)), ties = add(s => load(s, 'bedding', true));
      let then = -1, progress = 0;
      return (q, _, t, held) => {
        const elapsed = Math.max(0, t - then), sorting = q.active?.step === 'hold';
        const away = q.receipt?.choice === 'held' && t - q.receipt.updated < 3;
        const before = progress;
        progress = away ? 1 : !sorting || then < 0 ? 0
          : Math.max(0, Math.min(1, progress + (held ? elapsed / 1.35 : -elapsed * 1.75)));
        then = t;
        const angle = progress * Math.PI / 2;
        put(support, pin, 0);
        put(turn, pin, angle, .811);
        put(q.done && !q.active ? ties : quilt, pin, angle, .855);
        if (sorting || away) for (const [side, who] of [[1, hand], [-1, partner]] as const) {
          const x = side * .985 * Math.cos(angle), z = -side * .985 * Math.sin(angle);
          who.pose = liftShelf;
          who.doing = Math.abs(before - progress) > .0001 ? 'walk' : 'stand';
          invite(who, offset(pin, x, z), angle - side * Math.PI / 2);
        }
      };
    }
    case 'sash': {
      // Southern face of pier 248 at z = 10.1295. Stay above the pavement
      // and leave the existing fight poster and the travel post uncovered.
      const pier = offset(at, 0, -.855), window = add(hatch);
      const bowls = [0, 1, 2].map(i => add(s => bowl(s, 0, i === 2)));
      return (q, _, now) => {
        put(window, pier, 0);
        const beat = q.receipt;
        if (!beat) return;
        const elapsed = Math.max(0, now - beat.updated);
        const count = beat.result === 'won' && elapsed < 19 ? 3 :
          q.active?.step === 'three' ? 2 : q.active?.step === 'two' ? 1 : 0;
        for (let i = 0; i < count; i++) {
          const arriving = i === count - 1 || beat.choice === 'walk';
          const f = arriving ? Math.min(1, elapsed * 2.1) : 1;
          put(bowls[i], pier, 0, 1.009 + .084 * Math.sin(f * Math.PI), .19 + .26 * (1 - f), (i - 1) * .4);
        }
      };
    }
    case 'stool': {
      const seat = add(stool), marked = add(s=>bowl(s));
      const spoon = add(s=>{s.tube([[0,0,0],[.102,.162,-.11]],.012,BRASS,6); can(s,[0,0,0],.042,.018,BRASS,7);});
      const felt = add(s=>s.box([-.22,-.038,-.144],[.22,0,.144],TEAL));
      return (q,i,t)=>{
        put(seat,at,Math.PI);
        if (!q.done) return;
        const dining = t % 90 < 72;
        const setting = dining ? offset(at,0,-.36,.81+.018*Math.sin(t*1.9)) : offset(at,0,0,.446);
        if (dining) { hand.pose='eat'; hand.doing='sit'; invite(hand,at,Math.PI); }
        if (i.meal==='felt') put(felt,setting,Math.PI);
        put(marked,setting,Math.PI);
        if (i.spoon) put(spoon,setting,Math.PI,.118,0,-.04);
      };
    }
    case 'door': {
      const frame=add(s=>{
        for (const x of [-.34,.34]) {
          s.box([x-.034,0,-.03],[x+.034,1.73,.03],WOOD);
          for (const y of [.2,1.23]) s.box([x-.04,y,-.04],[x+.04,y+.09,.04],BLUE);
        }
        for(let k=0;k<6;k++) s.box([-.31,.16+k*.26,-.026],[.31,.223+k*.26,.026],WOOD);
      });
      const bed = add(s=>load(s,'bedding',false)), knot = add(s=>s.tube([[0,0,0],[.12,-.21,.013],[-.04,-.27,.03],[.084,-.48,0]],.023,BLUE,5));
      return q=>{
        if (!q.done) return;
        put(frame,offset(at,-.74,0),1.57); put(bed,at,1.57,.012,.04);
        if (q.done==='spliced') put(knot,offset(at,-.696,.26),1.57,1.3);
        hand.pose=q.done==='held'?'fold':'chats'; invite(hand,offset(at,-.33,1.04),1.82);
      };
    }
    case 'ward': {
      const other = local(line,'traveller'), lamp=add(s=>{
        s.tube([[0,0,0],[0,1.76,0]],.035,IRON,6);
        can(s,[0,1.72,0],.103,.194,{...CLAY,glow:.26},9);
        can(s,[0,1.91,0],.135,.036,TEAL,9);
      });
      const call = add(s=>load(s,'light',false));
      const shift = [mark(3,-.22,3.71,-90),mark(3,-.16,2.83,-90)];
      const straight = [mark(3,.21,3.65,90),mark(3,-.94,3.62,90)];
      return q=>{
        const pair = q.done==='relay' ? shift : straight;
        for (const [i,who] of [hand,other].entries()) {
          const p=pair[i];
          who.pose=q.done==='relay'?'over':q.done==='link'?'up':'listen';
          invite(who,p.at,p.facing);
        }
        if(q.done==='link') put(lamp,mark(3,-1.2,.42,0).at,0);
        if(q.active) put(call,at,0,.022);
      };
    }
    case 'school': {
      const spool=add(s=>s.at([0,-.124,0],0,()=>reel(s,false)));
      const chalk=add(s=>{
        for(const x of [-.46,.46]) s.box([x,.007,-.24],[x+.021,.011,.29],CLAY);
        for(const z of [-.19,.012,.24]) s.box([-.43,.007,z],[.45,.011,z+.018],SLIP);
      });
      return (_,i,t)=>{
        if(!i.reel) return;
        put(chalk,at,0);
        put(spool,at,Math.PI/2,.127,Math.sin(t*1.6)*.37);
        spool.rotation.x = -Math.sin(t*1.6)*2.96;
        hand.pose='points'; invite(hand,offset(at,.35,.56),Math.PI);
      };
    }
    case 'span': {
      const plank=add(s=>{
        s.box([-.16,.41,-.69],[.21,.468,.69],WOOD);
        for (const z of [-.4,.4]) s.at([0,.41,z],0,()=>bracket(s));
      });
      const table=add(s=>{
        bench(s); s.at([0,.68,.04],0,()=>bracket(s));
        for(const z of [-.177,.17]) s.tube([[-.261,.734,z],[.176,.734,z]],.022,IRON,6);
        s.box([-.242,.709,-.2],[-.185,.759,.19],RED);
      });
      return q=>{
        if(q.done==='table') put(table,at,-1.57,.01,.08);
        if(q.done==='landing') put(plank,offset(at,.08,-.43),0);
        if(!q.done) return;
        hand.pose=q.done==='table'?'fold':'over'; invite(hand,offset(at,-.09,.85),Math.PI);
      };
    }
    case 'bridge': {
      const shade=add(s=>patch(s,false)), kite=add(s=>patch(s,true)), repaired=add(s=>patch(s,true));
      const mast=add(s=>{
        s.tube([[0,0,0],[0,1.84,0],[.75,3.98,0]],.033,WOOD,7);
        s.tube([[.74,3.96,0],[1.58,4.65,.09]],.011,SLIP,4);
      });
      return (q,i,t)=>{
        const post=offset(at,-.76,-3.46);
        if (q.done==='awning') put(shade,offset(at,-.94,-3.88),0,2.75);
        if (q.done==='kite' || i.kite) put(mast,post,0);
        if (q.done==='kite') {
          put(kite,post,.08*Math.sin(t),4.7,.12,1.58);
          kite.rotation.z = .08*Math.sin(t*2.2);
        }
        if(i.kite) {put(repaired,post,0,2.7,.08,.32);repaired.scale.setScalar(.61);}
      };
    }
  }

  const desk = add(bench), id = line.id;
  const full = add(s=>load(s,id,false)), back = add(s=>load(s,id,true));
  const cart = site==='anvil' ? add(trolley) : null;
  const cord = site==='sail' ? add(s=>{
    s.tube([[0,0,0],[0,2.14,0]],.035,WOOD,7);
    s.box([0,1.73,0],[.57,2.07,.013],RED);
    for (const h of [1.79,1.94]) s.box([0,h,-.008],[.57,h+.049,.019],OCHRE);
  }) : null;
  return (q,i,t)=>{
    const destination = site==='shelter', delayed = q.active && q.active.where===site;
    const returned = !!q.done && !q.active;
    const rack = cart ? at : offset(at,0,.18);
    if (cart) put(cart,at,0); else put(desk,rack,0);
    const pack = returned && !destination ? back : full;
    const ht = cart?.visible ? .288:.684;
    put(pack,rack,0,ht+(delayed ? .02+.02*Math.sin(3*t):0));
    if (site==='east' && q.active?.load==='one') pack.scale.y=.67;
    else if (site==='east' && q.active?.load==='two') pack.scale.y=.83;
    else pack.scale.y=1;
    if (site==='scale' && i.bed==='lost') pack.rotation.z=.118;
    else pack.rotation.z=0;
    if (cord) {put(cord,rack,0,0,-.4,.33);cord.rotation.z=-.046*Math.sin(4*t);}
    if (site==='sail' && q.active?.step==='wait') {
      const at=point(sites.runner);
      hand.doing=q.left>0?'walk':'stand'; hand.pose=q.left>0?null:'over';
      hand.vel.z=q.left>0?1.24:0;
      invite(hand,offset(at,0,-q.left*1.24),0);
    }
  };
}

export function counter(o:Zone, life: Life, props:Props, r:Line, site:Site, on:string) {
  const at=point(sites[site]), meshes:Group[]=[], here:Live[]=[];
  const add:Add=draw=>{const g=props.add(draw);meshes.push(g);return g;};
  const invite=(who:Live,p:Vec,yaw:number)=>{Object.assign(who.pos,p);who.facing=yaw;here.push(who);};
  const draw=receipt(r,site,at,add,invite);
  const leave=brings(o.game.scene,{on,box:{min:at,max:at},wakes:35,mute:true,now:()=>here});
  return {
    tick(t:number) {
      for (const g of meshes) g.visible=false;
      here.length=0;
      if (o.near(at, 31) && stands(on)) {
        const q = status(life, r, t);
        const held = site === 'shelf' && q.active?.step === 'hold' && o.near(at, 2) && o.game.hand.isHeld('interact');
        draw(q, influence(o.visit, life), t, held);
      }
    },
    stop:leave,
  };
}
