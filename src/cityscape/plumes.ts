// The flutter of a fabric tell-tale precedes each lift. The same geometry
// follows the tutorial chimney, Hawk's timed jets and both surge routes.
import * as THREE from 'three/webgpu';
import type { Hawk } from '../chapter/hawk';
import { Geo, S, V3 } from '../look/geo';
import { abs, attribute, cameraPosition, cameraViewMatrix, dot, float, fract, length, mix, positionGeometry, sin, smoothstep, step, texture, uniform, vec2, vec3, vec4 } from '../look/tsl';
import { HAWK_ARENA as A } from '../places/stack/hawk';
import { GAUGE } from '../places/stack/defense';
import { PRESSURE } from '../places/stack/heat';
import { PRACTICE } from '../places/stack/vein';
import { BLEED } from './heat-network';
import { AMBER, BOTH, CIRCLE, JADE, STEEL } from './hoist';
import type { OpenVents, SurgeState } from './pressure';

const OUTLETS = [A.riser,A.duelVent,...A.pipeVents,...PRESSURE.routes.map(r => r.at),PRACTICE,GAUGE.blow];
const HEIGHTS = [12.5,5,5,5,29.5,29.5,12.08,4.47];
const RADII = [1.391,1.169,1.169,1.169,1.506,1.506,1.414,.85];
const PULSE = [0,1,2,3,4,5,6,7,8] as const;
export type HawkState = Hawk['state'];

/** The pressure that moves the hand also changes the height of the bleed. */
export function bleedHeight(needle:number) {
  return Math.max(.4,Math.min(1,.539-needle*.231));
}

function jets(noise: THREE.Texture, phone: boolean) {
  const time = uniform(0), amount = PULSE.map(() => uniform(0));
  const mist = new THREE.MeshBasicNodeMaterial({ transparent:true, depthWrite:false, fog:false }), ribbon = new THREE.MeshBasicNodeMaterial();
  const f = attribute('aFace','vec4'), p = positionGeometry, c = attribute('aCol','vec4');
  const active = amount.reduce((s,v,i) => s.add(v.mul(float(1).sub(step(.4,abs(c.w.sub(i)))))),float(0));
  const t = time.add(c.r.mul(3.73)), v = f.y, h = c.g;
  // Each puff expands and spins about its own centre. Use the view
  // basis for the corner offset so the vent can be seen straight down
  // or up from an umbrella without revealing intersecting flat cards.
  const q = fract(time.mul(c.b.mul(.123).add(.294)).add(c.r)), wakeAngle = q.mul(4.727).add(c.r.mul(6.427));
  // The small brass outlet exhausts along the rim. Give it no lift
  // marker and keep the same plume material, vertex basis and draw.
  const relief = step(7.5,c.w);
  const altitude = q.mul(h).mul(active), drift = mix(q.mul(.524).add(.148),q.mul(.153),relief);
  const curl = q.mul(q).mul(relief);
  const centre = p.sub(vec3(f.x.sub(.5),f.y.sub(.5),0))
    .add(vec3(sin(wakeAngle).mul(drift).add(curl.mul(.196)),altitude,
      sin(wakeAngle.add(2.146)).mul(drift).sub(curl.mul(.743))));
  const horizontal = cameraViewMatrix.mul(vec4(1,0,0,0)).xy;
  const vertical = cameraViewMatrix.mul(vec4(0,1,0,0)).xy;
  const depth = cameraViewMatrix.mul(vec4(0,0,1,0)).xy;
  const size = q.mul(1.31).add(.891).mul(c.b).mul(smoothstep(0,.137,active));
  const offset = f.xy.sub(.5).mul(size).mul(vec2(.932,1.457));
  mist.positionNode = centre.add(vec3(dot(horizontal,offset),dot(vertical,offset),dot(depth,offset)));
  const uv = f.xy.mul(.61).add(vec2(c.r,t.mul(-.172)));
  const fleck = texture(noise, uv), cloud = texture(noise,uv.mul(.413).add(time.mul(.091)));
  const foam = smoothstep(.174,.867,fleck.r.mul(.664).add(cloud.g.mul(.517)).sub(.067));
  const fade = float(1).sub(smoothstep(.054,.497,length(f.xy.sub(.5))));
  const alpha = float(1).sub(smoothstep(.517,.986,q)).mul(smoothstep(0,.094,q)).mul(fade)
    .mul(foam).mul(smoothstep(.008,.16,active)).mul(smoothstep(.087,.843,length(centre.sub(cameraPosition))));
  const steam = mix(vec3(.613,.641,.636),vec3(1.137,1.471,1.477),cloud.r);
  mist.colorNode = mix(steam,steam.mul(vec3(1.41,.953,.609)),relief.mul(float(1).sub(q)));
  mist.opacityNode = alpha.mul(phone ? .391:.274);
  mist.name = 'Steam • pressure and bleed';
  // A narrow strip pinned at its foot. Its free tip rises in the jet
  // and falls back towards the rim at the start of each quiet cycle.
  const flag = step(.1,c.g), live = smoothstep(.01,.55,active);
  const wake = sin(v.mul(6.25).sub(time.mul(11.87)).add(c.r)).mul(v);
  const wind = mix(float(-.473),float(1.683),live).mul(v);
  ribbon.positionNode = p.add(vec3(v.mul(.38).sub(wake.mul(.137)),wind.add(wake.mul(.119)),sin(v.mul(4.3).add(t.mul(7))).mul(v).mul(.188)).mul(flag));
  const band = step(.734,v).sub(step(.794,v));
  const cotton = mix(vec3(.836,.109,.024),vec3(1.991,1.514,.269),band.add(step(.934,v)));
  const lit = mix(vec3(.369,.118,.033),vec3(3.79,.521,.128),smoothstep(0,.15,active));
  ribbon.colorNode = mix(mix(lit,vec3(.391,2.561,1.92),live),cotton.mul(v.mul(.657).add(.437)),flag);
  ribbon.name = 'Steam • warning lamps and tell-tales';
  return { mist, ribbon, amount, time };
}

export class Plumes {
  readonly group = new THREE.Group();
  private readonly jets;
  constructor(paint:THREE.Material,noise:THREE.Texture,phone:boolean) {
    this.jets = jets(noise,phone);
    const iron = new Geo(), flags = new Geo(), haze = new Geo();
    for (const [i,p] of OUTLETS.entries()) {
      const r = RADII[i], h = HEIGHTS[i];
      iron.at(p.x,p.y,p.z);
      flags.at(p.x,p.y,p.z);
      iron.hex(0x212728).cyl(r,r,.026,22);
      for (const s of BOTH) {
        const ring = r+s*.052;
        iron.hex(s < 0 ? STEEL : JADE).tube(Array.from({length:25},(_,j)=>V3(ring*Math.cos(j*CIRCLE/24),.038,ring*Math.sin(j*CIRCLE/24))),.041,6);
      }
      for (let j = -6; j <= 6; j++) {
        const z = j*r/7;
        iron.hex(j%2 ? STEEL : 0x4d5757).box(Math.sqrt(r*r-z*z)*1.916,.037,.069,0,.043,z);
      }
      for (let j=0;j<18;j++) {
        const a = j*CIRCLE/18;
        iron.at(0,0,0,a).hex(j%3 ? AMBER:STEEL).box(.164,.029,.111,0,.076,r+.057).pop();
        flags.at(0,0,0,a).surf(PULSE[i]).color(i*.28,0,0).box(.201,.043,.074,0,.077,r-.096).pop();
      }
      // Corner strap, outside the footprint of the jumping player.
      iron.hex(STEEL).post(.076,.656,.051,-.814*r,.019,-r*.691);
      iron.hex(AMBER).box(.421,.076,.065,-.814*r,.609,-r*.691);
      flags.surf(PULSE[i]).color(i*.76,1,0).grid(4,16,(u,v,o) =>
        o.set(-.814*r+.354*(u-.5),.609,-r*.691+.124*v+.037*Math.cos(u*9+v*2)),1,1,true);
      iron.pop(); flags.pop();
      const count = Math.ceil((h*2.57 + 8) * (phone ? .67 : 1));
      for (let j=0;j<count;j++) {
        const angle = 2.427*j, gap = j%3 ? r*.394 : .053;
        const seed = i*.217 + j*.61803399;
        haze.surf(PULSE[i]).color(seed,h,1.439 + .827*Math.sin(seed*11.47)**2)
          .grid(1,1,(u,v,o) => o.set(p.x+Math.sin(angle)*gap+u-.5,p.y+.052+v-.5,p.z+Math.cos(angle)*gap),1,1);
      }
    }
    for (let j=0;j<(phone?9:14);j++) {
      haze.surf(8).color(j*.61803399,1.817,.301+.081*Math.sin(j*2.47))
        .grid(1,1,(u,v,o)=>o.set(BLEED.x+u-.5,BLEED.y+v-.5,BLEED.z),1,1);
    }
    const steam = new THREE.Mesh(haze.build(),this.jets.mist);
    steam.renderOrder = 2;
    this.group.add(new THREE.Mesh(iron.build(),paint),new THREE.Mesh(flags.build(),this.jets.ribbon),steam);
  }
  update(seconds:number,hawk:HawkState,surge:SurgeState,pursuit=0,purge=0,vents?:OpenVents,needle=0) {
    this.jets.time.value = seconds;
    for (const [i,v] of hawk.vents.entries()) {
      this.jets.amount[i].value = v.phase === 'blow' ? 1 : v.phase === 'hiss' ? .146+.032*Math.sin(seconds*18.2) : 0;
    }
    for (const i of [0,1]) this.jets.amount[4+i].value = vents?.[i].on ? 1 : i !== surge.route ? 0 : surge.draft ? 1 : surge.phase === 'warning' ? .138 : 0;
    // The pursuit borrows the north mouth even if the optional surge
    // event is idle. Warn at the grating before the full column goes up.
    if(pursuit) this.jets.amount[4].value=Math.max(this.jets.amount[4].value,pursuit);
    this.jets.amount[8].value = bleedHeight(needle);
    this.jets.amount[7].value=Math.min(1,Math.max(0,(purge-14.42)*.8));
    this.jets.amount[6].value = .986 + .013*Math.sin(seconds*3.917);
  }
}
