// One stationary drawing through the ring, plus just the five pieces that
// move independently. Loading this street twice must not add another shift.
import type { Vec } from '../../core/hook';
import type { Shape } from '../../look/parts/shape';
import { Props } from '../stories/props';
import { streetLife } from '../street-life';
import type { Zone } from '../open';
import { keepers } from './keepers';
import { axle, ballast, drive, empty, jam, line } from './line';
import { atBrake, husks, position, working } from './mechanism';
import { paving } from './paving';
import { eave, head, neck } from './perch';
import { basket, beside, forward, lift, local, socket, wall, weight } from './site';
import { sluice } from './sluice';

function anchored(s:Shape) {
  s.at(local(socket),-forward,()=>paving(s));
  eave(s);
  sluice(s);
  line(s);
}

export function wash(o: Zone) {
  const props = new Props(o.game), lever = atBrake(o);
  const visit = o.visit, yaw = forward * Math.PI/180;
  let over = false, leave: (()=>void) | undefined;
  props.group.visible = false;
  const part = (name:string,at:Vec,draw:(s:Shape)=>void,casts=false) => {
    const q = props.add(draw,at,yaw);
    q.name = 'Bird wash / ' + name;
    q.visible = true;
    for (const body of q.children) body.castShadow = casts;
    return q;
  };
  function end() {
    if(over) return;
    over = true;
    leave?.();
    lever.end();
    props.stop();
  }
  try {
    part('eave',wall,anchored,true);
    const bird = part('canary',beside(...neck),head);
    const wheel = part('sheave',beside(...axle),drive);
    const pannier = part('empty',basket,empty);
    const stone = part('ballast',weight,ballast);
    const chaff = part('husks',beside(1.029,1.254,.179),jam);
    function draw() {
      const f = position(visit), y = f*lift.run;
      wheel.rotation.z = y/lift.radius;
      pannier.position.y = basket.y + y;
      stone.position.y = weight.y - y;
      const fall = husks(visit);
      chaff.position.y = wall.y + 1.254 - .622*fall;
      const t = visit.city.clock.now;
      if(!working(visit.hour)){
        bird.rotation.y = yaw - .41;
        bird.rotation.z = -.42;
      }else{
        bird.rotation.y = yaw - .34 + .47*Math.tanh(Math.sin(t*1.38)*3);
        bird.rotation.z = f>0 && f<1 ? .3 : -.29*Math.max(0,Math.sin(t*3.23))**4;
      }
    }
    return {
      async ready() {
        await props.readies();
        if (over) return;
        draw();
        leave = keepers(o, streetLife(visit));
        props.group.visible = true;
      },
      tick() { lever.show(props.group.visible); },
      draw,
      end,
    };
  } catch (e) { end(); throw e; }
}
