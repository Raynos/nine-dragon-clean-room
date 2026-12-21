// The diver has wired the recovered telephone to the Shared Kitchen FM set.
// The coordinates are in the frame of the inspection stand, facing +z.
import * as T from 'three/webgpu';
import { Geo, V3 } from '../look/geo';
import { lettering } from './fixtures';
import phone from './ward-phone.bin?url&inline';
import type { Vec } from '../core/hook';
import { RADIOS } from '../places/stack/receivers';

const bakelite = 0x201f22, brass = 0xcc873b, blue = 0x216678, cream = 0xffddaa;
const metal = [blue,0xb7b9af,cream,0,brass,bakelite,0x949a9d,0,0x262728,0x993d20,0,0x72624c];
export const LINE_LAMP = { x: .267, y: 1.619, z: .214 };
export const IDLE_DIAL = 928;

/** Two short rings on arrival. The second is cancellable if a line starts
 * or the player opens the dial. Leaving the kitchen rearms the switch. */
export class KitchenBell {
  private ready = true;
  private last = -Infinity;
  private second = false;
  private until = -Infinity;
  flash = false;

  update(feet: Vec, time: number, quiet: boolean, tuned: boolean): boolean {
    const p = RADIOS.ward.at;
    const d = Math.hypot(p.x-feet.x,p.z-feet.z), floor = Math.abs(p.y-feet.y);
    if (d > 13 || floor > 4) this.ready = true;
    if (quiet || tuned || d > 8 || floor > 2.4) {
      this.flash = this.second = false;
      this.until = -Infinity;
      return false;
    }
    let ring = false;
    if (this.ready && time-this.last >= 45) {
      this.last = time;
      this.ready = false;
      this.second = ring = true;
    } else if (this.second && time-this.last >= .56) {
      this.second = false;
      ring = time-this.last < 1;
    }
    if (ring) this.until = time+.34;
    this.flash = time < this.until;
    return ring;
  }
}

/** Decode the little-endian blocks produced by tools/bake-ward-phone.mjs.
 * Merge the body into the cabinet. Keep just three types of label on a single
 * sheet, with their original placement on the keys, coin plate and rate card. */
export function telephone(body: Geo): T.BufferGeometry {
  const raw = atob(phone.slice(phone.indexOf(',')+1));
  const data = new DataView(Uint8Array.from(raw, c => c.charCodeAt(0)).buffer);
  const paper: number[] = [], uv: number[] = [], indices: number[] = [];
  const c = new T.Color(), normal = new T.Vector3();
  let at = 0;
  while (at < data.byteLength) {
    const m = data.getUint8(at), count = data.getUint16(at+1,true), n = data.getUint16(at+3,true);
    at += 5;
    const label = m === 3 || m === 7 || m === 10;
    const base = label ? paper.length/3 : body.vertexCount;
    c.setHex(metal[m]);
    for (let i=0; i<count; i++) {
      const x = data.getInt16(at,true)/32000-.266, y = data.getInt16(at+2,true)/32000+1.526;
      const z = data.getInt16(at+4,true)/32000-.11;
      at += 6;
      if (label) {
        paper.push(x,y,z);
        const u=data.getUint8(at++)/255, v=data.getUint8(at++)/255;
        // The keypad takes the left half. The other half holds two slips.
        uv.push(m===7 ? u*.5 : .51+u*.48, 1-(m===7 ? v : (m===3 ? .05 : .4)+v*.25));
      } else {
        const nx=data.getInt8(at++), ny=data.getInt8(at++), nz=data.getInt8(at++);
        normal.set(nx,ny,nz).normalize();
        body.pos.push(x,y,z);
        body.nor.push(normal.x,normal.y,normal.z);
        body.col.push(c.r,c.g,c.b,0);
        body.face.push(0,0,0,0);
      }
    }
    const into = label ? indices : body.idx;
    for (let i=0; i<n; i++,at+=2) into.push(base + data.getUint16(at,true));
  }
  // Use the last third of the same texture for the dial and three pairs
  // of sockets. These five quads share the draw with the fourteen GLB labels.
  const slip = (x:number,y:number,z:number,w:number,h:number,u:number,v:number,du:number,dv:number) => {
    const n = paper.length/3;
    for (const [i,j] of [[0,0],[1,0],[1,1],[0,1]]) {
      paper.push(x+w*(i-.5),y+h*(j-.5),z);
      uv.push((u+i*du)/512, 1-(v+(1-j)*dv)/512);
    }
    indices.push(n,n+1,n+2,n,n+2,n+3);
  };
  slip(.267,1.441,.207,.401,.17,266,355,238,93);
  for (let i=0;i<3;i++) slip(.122+.142*i,2.236,-.008,.108,.041,266+i*68,460,56,26);
  slip(.267,1.441,.209,.008,.164,482,465,14,21);
  const text = new T.BufferGeometry();
  text.setAttribute('position', new T.Float32BufferAttribute(paper,3));
  text.setAttribute('uv', new T.Float32BufferAttribute(uv,2));
  text.setIndex(indices);
  text.computeVertexNormals();
  setNeedle(text,IDLE_DIAL);
  return text;
}

/** The needle is the last quad in the label sheet. Move only its four
 * vertices, and only on a change of frequency or on loading a saved tape. */
export function setNeedle(plates:T.BufferGeometry, frequency:number):void {
  if (plates.userData.frequency === frequency) return;
  const pos = plates.getAttribute('position');
  const x = .267 + ((frequency-980)/200) * (.401*210/238);
  for (let i=0;i<4;i++) pos.setX(pos.count-4+i,x+(i===1 || i===2 ? .004 : -.004));
  pos.needsUpdate=true;
  plates.userData.frequency=frequency;
}

function plates(c:CanvasRenderingContext2D) {
  c.fillStyle = '#272d29';
  c.fillRect(0,0,512,512);
  c.fillStyle = '#ffedba';
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.font = 'bold 72px sans-serif';
  for (const [i, key] of [...'123456789*0#'].entries())
    c.fillText(key, (i%3+.5)*256/3, (Math.floor(i/3)+.51)*128, 68);
  c.fillRect(257,20,255,139);
  c.fillStyle = '#251b17';
  c.font = 'bold 55px sans-serif';
  c.fillText('投幣電話',384,69,219);
  c.font = 'bold 23px sans-serif';
  c.fillText('LOCAL CALLS',384,123,216);
  c.fillStyle = '#862e23';
  c.fillRect(257,198,255,141);
  c.fillStyle = '#ffe59e';
  c.font = 'bold 55px sans-serif';
  c.fillText('街坊線',384,245,214);
  c.font = 'bold 27px sans-serif';
  c.fillText('WARD LINE',384,301,214);
  c.fillStyle='#a4d8b9';
  c.fillRect(261,351,248,101);
  c.fillStyle='#152d27';
  c.font='bold 18px sans-serif';
  for (let i=0;i<=50;i++) {
    const x=280+4.2*i;
    c.fillRect(x-1,365,i%5?1:2,i%10===0?28:i%5?12:20);
    if (i%10===0) c.fillText(String(88+i*.4),x,412,29);
  }
  c.fillRect(279,432,212,2);
  c.font='bold 20px monospace';
  for(let i=0;i<3;i++) {
    c.fillStyle='#f5d9a4';
    c.fillRect(263+68*i,456,62,35);
    c.fillStyle='#321f1c';
    c.fillText((i*2+1)+'–'+(i*2+2),294+i*68,474,51);
  }
  c.fillStyle='#de481c';
  c.fillRect(478,460,24,32);
}

export function switchboard(g:Geo) {
  // Backboard, brass frame and the bracket under the handset enclosure.
  g.hex(0x532e25).box(1.135,1.431,.11,0,1.677,-.157);
  for(const x of [-.551,.551]) g.hex(brass).box(.036,1.438,.132,x,1.677,-.162);
  for(const y of [1.034,2.386]) g.hex(0x7f4930).box(1.17,.049,.15,0,y,-.162);
  g.hex(bakelite).box(.487,.066,.359,-.266,1.171,.048);
  // The tuner still has the same orange needle and four controls.
  g.hex(0x255555).box(.48,.626,.288,.267,1.378,.035);
  g.hex(brass).box(.447,.214,.035,.267,1.441,.18);
  g.hex(0xa5e6ce).box(.419,.186,.027,.267,1.441,.192);
  for(let i=0; i<4; i++) {
    const x=.11+.104*i;
    g.hex(brass).cyl(.046,.046,.059,10,x,1.235,.175,'z');
    g.hex(bakelite).cyl(.037,.037,.031,10,x,1.235,.232,'z');
    g.hex(cream).box(.009,.023,.012,x,1.252,.262);
  }
  g.hex(bakelite).box(.21,.081,.041,.267,1.619,.19);
  // Six lines come in. Three longer jumpers show how to patch them together.
  g.hex(0x222b29).box(.477,.555,.083,.267,2.029,-.068);
  // Terminate the conduit from the original payphone at the top of the
  // socket panel. A brass gland holds the line where it enters the box.
  g.hex(0x72624c).tube([V3(0,2.335,-.07),V3(.11,2.335,-.07),
    V3(.122,2.323,-.07),V3(.122,2.29,-.07)],.01,7);
  g.hex(brass).cyl(.023,.023,.027,8,.122,2.297,-.07);
  for(const x of [-.52,.52]) for(const y of [1.065,2.352]) {
    g.hex(brass).cyl(.016,.016,.014,8,x,y,-.103,'z');
    g.hex(bakelite).box(.018,.004,.004,x,y,-.088);
  }
  for(const x of [.064,.47]) for (const y of [1.571,1.599,1.627,1.655])
    g.hex(bakelite).box(.047,.009,.006,x,y,.18);
  for (let i=0;i<6;i++) for(const y of [1.852,2.121]) {
    const x=.087+i*.071;
    g.hex(brass).cyl(.026,.026,.019,8,x,y,-.027,'z');
    g.hex(bakelite).cyl(.015,.015,.011,8,x,y,-.012,'z');
  }
  for (const [i,col] of [0x9a321d,cream,0x2b7668].entries()) {
    const x=.087+i*.142;
    g.hex(col).tube([V3(x,2.121,-.005),V3(x,2.12,.052),V3(x+.037,1.963,.163),
      V3(x+.109,1.788,.084),V3(x+.071,1.852,.021),V3(x+.071,1.852,-.005)],.012,6);
    g.hex(cream).box(.108,.041,.021,x+.035,2.236,-.02);
  }
  const labels = new T.Mesh(telephone(g),lettering(512,512,plates));
  labels.name = 'Ward line · instructions and keys';
  return labels;
}
