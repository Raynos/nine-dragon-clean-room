// The tilers painted three herons above the old waterline. From Gauge Yard
// the flock marks the turn. From the east stair the low grilles lead home.
import * as THREE from 'three/webgpu';
import { FLOORS } from '../ground/atlas';
import { Geo, NX, NY, NZ, PX, PY, S } from '../look/geo';
import type { Look } from '../look';
import { lettering } from './fixtures';
import { BOTH } from './hoist';
import type { legends } from './plates';

const bend = FLOORS.find(f => f.id === 'f1')!;
const [lo,hi,front,back] = bend.floor, y = bend.y[0];
const x = hi - 9, centre = y + 2.497;
const steel = 0x393f3f, ink = 0x0b252a, brass = 0xc78744, tide = 0x126366, rust = 0x902b19;
const FACE = PX|NX|PY|NY|NZ;

type Brush = CanvasRenderingContext2D;

// Paint the birds on a 2,048-unit sheet before cutting the grout lines.
function bird(c: Brush, u: number, v: number, scale: number, angle: number) {
  c.save();
  c.translate(u,v); c.rotate(angle); c.scale(scale,scale);
  const black = '#0c2833', bone = '#ffeac2', snow = '#fff6df', blue = '#74adaa';
  function shape(fill: string, path: string, stroke = black, w = 5) {
    const p = new Path2D(path);
    c.fillStyle = fill; c.fill(p); c.lineWidth = w; c.strokeStyle = stroke; c.stroke(p);
  }
  // Feet trailing the tail, then the far wing behind the breast.
  shape(black, 'M-17 21 L-179 43 L-203 38 L-181 46 L-207 52 L-175 47 L-18 28 Z');
  shape(black, 'M-23 18 L-158 61 L-185 61 L-163 64 L-180 73 L-156 65 L-14 27 Z');
  shape(blue,'M55 6 Q102 -85 41 -124 Q-16 -166 -102 -164 Q-35 -143 -2 -112 Q-36 -129 -68 -128 Q-5 -91 20 -29 L22 6Z');
  shape(bone,'M-125 42 Q-90 10 -49 1 Q4 -23 65 -3 C116 21 126 2 94 -14 C17 -54 84 -86 145 -67 Q183 -83 197 -55 Q184 -39 159 -50 C106 -58 88 -44 128 -21 C165 1 141 36 81 33 Q38 64 -50 32 L-92 48 L-81 38Z');
  shape('#eb8b21','M185 -60 L277 -47 L185 -50 Z', black, 3);
  shape(black,'M122 -67 Q165 -83 181 -62 L165 -60 L72 -79 Z',black,2);
  shape('#da4021','M153 -73 Q177 -88 194 -62 L176 -67Z',black,2);
  c.fillStyle = black; c.beginPath(); c.arc(181,-59,5,0,Math.PI*2); c.fill();
  c.fillStyle = snow; c.beginPath(); c.arc(182,-60,2,0,Math.PI*2); c.fill();
  // The long primaries are black, with a cream stripe along each shaft.
  shape(black,'M52 1 Q4 -92 -93 -94 Q-149 -103 -243 -162 Q-224 -124 -166 -96 Q-204 -107 -264 -143 Q-229 -94 -150 -73 Q-209 -82 -243 -102 Q-218 -69 -122 -48 Q-169 -47 -217 -71 Q-175 -30 -94 -25 Q-144 -16 -181 -38 Q-151 -5 -51 4 L-105 12 Q-32 32 52 4Z');
  shape(snow,'M64 6 Q31 -74 -63 -90 Q-105 -98 -177 -116 L-120 -84 L-183 -89 L-111 -61 L-159 -56 L-97 -35 L-128 -25 L-78 -9 L-93 0 Q-9 36 64 6Z');
  c.lineWidth = 4; c.strokeStyle = blue;
  for(let k = 0; k < 6; k++) {
    c.beginPath(); c.moveTo(28-k*6,1);
    c.quadraticCurveTo(-26-k*4,-69+k*14,-105-k*4,-78+k*17); c.stroke();
  }
  c.restore();
}

function tiles(c: Brush, width: number) {
  c.scale(width / 2048, width / 2048);
  c.lineJoin = 'round';
  c.fillStyle = '#104653'; c.fillRect(0,0,2048,512);
  c.fillStyle = '#c94928'; c.beginPath(); c.arc(1450,254,213,0,Math.PI*2); c.fill();
  c.strokeStyle = '#f1b452'; c.lineWidth = 5;
  for (const r of [205,224]) { c.beginPath(); c.arc(1450,254,r,0,Math.PI*2); c.stroke(); }
  for (let i=0;i<24;i++) {
    const x = (i*739)%2317-360, v = 65+(i*473)%322;
    c.fillStyle = i%4 ? '#f6be63' : '#228080';
    c.fillRect(x,v,120+(i%5)*65, i%3 ? 2 : 5);
  }
  // Tide curls overlap in alternating rows like the original blue roof tiles.
  for(let row = 0; row < 4; row++) for(let col = -2; col < 18; col++) {
    const u = (col + (row%2)*.5)*132, v = 438+row*54 + 28*Math.sin(u*.006+row*.23);
    for(let k = 0; k < 5; k++) {
      c.fillStyle = ['#092939','#116072','#267777','#104954'][row];
      c.beginPath(); c.arc(u,v,94-15*k,Math.PI,2*Math.PI);
      c.lineTo(u+94,v+68); c.lineTo(u-94,v+68); c.closePath(); c.fill();
      c.lineWidth = k ? 4 : 7; c.strokeStyle = k ? '#81b8a6' : '#e0b166';
      c.beginPath(); c.arc(u,v,94-15*k,Math.PI,2*Math.PI); c.stroke();
    }
  }
  bird(c, 384, 289, .85, .13);
  bird(c, 880, 225, .95, -.07);
  bird(c, 1454, 293, 1.36, -.18);
  // A grout line interrupts the drawing, including the sun and wingtips.
  for (let i=0; i<64; i++) for(let j=0;j<16;j++){
    const patina = Math.sin((i*113+j*277)*.631);
    c.fillStyle=patina<0 ? 'rgba(10,30,34,.127)' : 'rgba(252,224,182,.056)';
    c.fillRect(i*32,j*32,32,32);
    c.strokeStyle='rgba(15,20,24,.46)'; c.lineWidth=1.9;
    c.strokeRect(i*32,j*32,32,32);
    c.fillStyle='rgba(239,222,177,.29)'; c.fillRect(i*32+2,j*32+2,28,1.4);
  }
  const shade=c.createLinearGradient(0,0,0,512);
  shade.addColorStop(0,'rgba(12,16,22,.34)'); shade.addColorStop(.26,'rgba(12,16,22,.02)');
  shade.addColorStop(1,'rgba(12,16,22,.61)');
  c.fillStyle=shade; c.fillRect(0,0,2048,512);
}

export function flight(group: THREE.Group, phone: boolean) {
  if (typeof document === 'undefined') return;
  const width = phone ? 1024 : 2048;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(16.08,4.02), lettering(width,width/4,c=>tiles(c,width)));
  panel.name = 'Herons at the channel stair';
  panel.position.set(x,centre,front+.077);
  group.add(panel);
}

function grate(g: Geo, i: number, phone: boolean) {
  const coat = i%2 ? rust : tide;
  g.hex(steel).surf(S.bareMetal).box(5.196,3.72,.052,0,2.347,.028);
  g.hex(ink).box(4.81,3.44,.058,0,2.344,.044);
  g.hex(coat).surf(S.paintedMetal).box(4.836,.491,.046,0,3.783,.062);
  const teeth=phone?13:22;
  for(let j=0;j<teeth;j++) {
    const u = -2.264+4.528*j/(teeth-1);
    g.hex(steel).surf(S.bareMetal).box(.098,2.811,.058,u,2.089,.075);
    g.hex(j%5===0 ? brass : coat).box(.068,1.938,.043,u,2.504,.087,FACE);
  }
  for(const v of [.9,1.83,3.04]) g.hex(steel).box(4.87,.132,.047,0,v,.099);
  g.hex(ink).box(1.873,.284,.047,0,3.792,.093);
  for(let k=0;k<=i;k++)g.hex(brass).box(.077,.186,.042,(k-i*.5)*.149,3.79,.11,FACE);
  for(const d of BOTH) {
    g.hex(brass).box(.058,3.612,.034,d*2.504,2.344,.038,FACE);
    g.color(2.68,.938,.298).surf(S.emissive).box(.977,.096,.049,d*1.716,3.812,.085);
  }
}

const post = lo + 30.74;
export const bendSigns: Parameters<typeof legends>[1] = [
  ['暖巷','Warm Row',post+.649,y+3.313,front+.127,4.756,0,'wine'],
  ['管廊','Pipe Gallery',post-.649,y+1.636,front+.127,4.756,0,'jade'],
  ['暖巷','Warm Row',lo+3.82,y+3.062,front+.127,4.756,0,'wine'],
  ['回水閘','Return Sluice',lo+3.82,y+1.681,front+.127,4.756,0,'jade'],
];
function arrow(g:Geo,px:number,py:number,d:number) {
  g.at(px,py,.109);
  g.color(2.565,1.563,.533).surf(S.emissive).box(.8,.096,.031,-d*.081,0,0,FACE);
  for(const side of BOTH)g.at(d*.211,side*.159,0,0,0,-d*side*.782).box(.537,.099,.035,0,0,0,FACE).pop();
  g.pop();
}

// Keep the openings at either end and the foot of both stairs clear.
export function floodWall(g: Geo, phone: boolean) {
  g.at(x,centre,front);
  g.hex(ink).surf(S.paintedMetal).box(16.41,4.282,.068,0,0,.037);
  for(const d of BOTH) {
    g.hex(brass).surf(S.bareMetal).box(16.255,.06,.049,0,d*2.042,.08);
    g.box(.06,4.116,.048,d*8.114,0,.083);
  }
  for(let j=-2;j<=2;j++){
    g.hex(steel).box(2.63,.175,.096,j*3.116,2.163,.051);
    g.color(3.963,2.237,.807).surf(S.emissive).box(2.449,.089,.056,j*3.116,2.161,.105);
  }
  g.pop();
  g.at(0,y,front);
  g.hex(ink).surf(S.paintedMetal).box(6.44,3.351,.078,post,2.492,.063);
  g.box(6.44,3.003,.078,lo+3.263,2.373,.063);
  for(const [,,u,h] of bendSigns)g.hex(brass).box(4.901,1.323,.058,u,h-y,.089);
  arrow(g,post-2.406,3.313,-1); arrow(g,post+2.406,1.636,1);
  arrow(g,lo+.846,3.062,-1); arrow(g,lo+.846,1.681,-1);
  g.pop();
  for(const d of BOTH) {
    const edge=d>0 ? front : back;
    g.at(lo+17,y,edge,d>0 ? 0 : Math.PI);
    // A pipe marked in bands continues past the gaps between the strainers.
    for(const v of [.482,4.493]){
      g.hex(d>0 ? tide : rust).surf(S.lacquer).box(33.86,.169,.069,0,v,.057);
      for(let i=-7;i<=7;i++)g.hex(brass).surf(S.bareMetal).box(.078,.197,.077,i*2.3,v,.076);
    }
    if(d<0) for(let k=0;k<5;k++){
      g.at(-12.784+k*6.392,0,0);
      grate(g,k+1,phone);
      g.pop();
    }
    g.pop();
  }
}

export function floodLamps(look:Pick<Look,'lamp'>) {
  for(const dx of [-6,0,6]) look.lamp({x:x+dx,y:y+4.366,z:front+.582,r:1,g:.726,b:.381,power:9.7,radius:6.26});
  for(let i=0;i<5;i++) look.lamp({x:lo+4.216+i*6.392,y:y+3.763,z:back-.748,r:1,g:.416,b:.135,power:6.883,radius:5.86});
}
