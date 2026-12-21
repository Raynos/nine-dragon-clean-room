// North-up plans from the same baked walkable polygons as the rotating street map.
// Labels are placed in screen space, after route, doors and people reserve room.
import { elevation, section, type Site, type SiteKind } from '../chapter/directions';
import { DISTRICTS, FLOORS, ORDER, onFloor, type District } from '../ground/atlas';
import type { P3 } from '../places/build';
import type { Atlas } from './atlas';
import type { Here, View } from './map-draw';

const PAPER='#f4eedc', INK='#061319', GOLD='#ffcb67', JADE='#59ead2', RED='#ff7968';
const HALLS:Record<string,string>={
  S1:'騎樓街', S2:'龍門廣場', S4:'廟前', S5:'風箏臺', 'S-hall':'麵家','S-b':'貨場','S-e':'升降機','S-y':'鐘樓','S-switch':'配電房',
  T2:'大堂', T4:'月台', 'T-hall':'穿樓站', K1:'西市', K3:'食街', 'K-e':'冷庫',
  E1:'十八梯', E3:'長臺', W1:'水門', W2:'牙醫街', 'W-hall':'診所', V3:'閥房',V5:'水錶房',
};
const textFace='system-ui, sans-serif';
export const SIGNS: Record<SiteKind, [string, string]> = {
  street:['Street','M3 21L8 3M21 21L16 3M12 4V8M12 13V18'],
  crossing:['Crossing','M3 9H20L15 4M21 15H4L9 20'],
  locked:['Shut','M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 14V17'],
  shop:['Shop','M4 10V21H20V10M2 10L5 4H19L22 10H2M9 21V15H15V21M9 4L8 10M15 4L16 10'],
  trial:['Time trial','M12 5A8 8 0 1 0 12.01 5M12 9V13L15 15M10 2H14M18 6L20 4'],
  board:['Board','M4 3H20V18H4ZM8 8H16M8 12H13M8 18V22M16 18V22'],
  radio:['Radio','M6 20H18M9 19L12 11L15 19M12 7A2 2 0 1 0 12.1 7M7 4Q2 9 7 14M17 4Q22 9 17 14'],
  rail:['Train','M5 16V4Q12 1 19 4V16H5ZM5 10H19M9 13H9.1M15 13H15.1M8 16L4 21M16 16L20 21M6 19H18'],
  work:['Contract','M4 6H20V20H4ZM9 6V3H15V6M4 11H20M12 10V14'],
};
export const symbol = (kind: SiteKind) => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+SIGNS[kind][1]+'"/></svg>';
export const tint = (kind: SiteKind) => kind==='locked' ? '#bf9e8e' : kind==='rail' ? RED : kind==='board' || kind==='trial' ? GOLD : JADE;
const signs = new Map<string,Path2D>();
export function sign(g: CanvasRenderingContext2D, kind: SiteKind, size: number) {
  if (!signs.has(kind)) signs.set(kind,new Path2D(SIGNS[kind][1]));
  g.save(); g.scale(size/24,size/24); g.translate(-12,-12);
  g.lineJoin=g.lineCap='round'; g.lineWidth=size<=14 ? 3.5 : 2.4;
  g.stroke(signs.get(kind)!); g.restore();
}
export function plans(atlas: Atlas) {
  return atlas.pieces.map(p=>{
    const path=new Path2D();
    for (const r of p.rings) {
      path.moveTo(r[0],r[1]);
      for (let i=2; i<r.length; i+=2) path.lineTo(r[i],r[i+1]);
      path.closePath();
    }
    const district=ORDER.find(d=>DISTRICTS[d].id===atlas.wards[p.zone]?.id);
    return {path,district,y:p.y,layer:section(p.y),step:p.step,box:p.box};
  });
}
export interface Chart {
  atlas: Atlas; floors: ReturnType<typeof plans>; open: Set<District>;
  me: Here; sites: Site[]; district: District; layer: number;
  walk: P3[]; ride: P3[]; goal: P3|null; choice: Site|null;
}
type Pair=[number,number];
export interface Hit { x: number; y: number; place?: Site; to?: number }
export function drawChart(g: CanvasRenderingContext2D,v:View,d:number,c:Chart): Hit[] {
  const {w,h,k,u,v:z}=v, X=(a:number)=>w/2+(a-u)*k, Y=(a:number)=>h/2+(a-z)*k;
  const {layer,district,open}=c;
  const canvas=(x=0,y=0)=>g.setTransform(d,0,0,d,x*d,y*d);
  const world=()=>g.setTransform(k*d,0,0,k*d,d*X(0),d*Y(0));
  canvas(); g.clearRect(0,0,w,h); g.lineJoin=g.lineCap='round';
  // Cartographer's ruled paper. The grid and scale stay fixed to the streets.
  const step=k>9 ? 5 : k>4 ? 10 : 20;
  g.lineWidth=1; g.strokeStyle='#90b6b51a'; g.beginPath();
  for (let i=Math.ceil((u-w/2/k)/step); X(i*step)<=w; i++) {const x=Math.round(X(i*step))+.5; g.moveTo(x,0); g.lineTo(x,h);}
  for (let i=Math.ceil((z-h/2/k)/step); Y(i*step)<=h; i++) {const y=Math.round(Y(i*step))+.5; g.moveTo(0,y); g.lineTo(w,y);}
  g.stroke();
  world();
  const visible=c.floors.filter(f=>X(f.box[2])>=-6&&Y(f.box[3])>=-6&&X(f.box[0])<w+6&&Y(f.box[1])<h+6);
  // A ghost of the next storey gives depth. Only open floors have detail.
  const available=(f:Chart['floors'][number])=>f.district && open.has(f.district);
  for(const f of visible) {
    if (!available(f) || Math.abs(f.layer-layer)!==1) continue;
    g.fillStyle='#5475741c';g.strokeStyle='#72918c33';g.lineWidth=.7/k;
    g.fill(f.path,'evenodd');g.stroke(f.path);
  }
  // Closed districts are deliberately indistinct behind the shutter hatching.
  // No routes, side jobs or room names from a closed street leak through.
  const fog=new Path2D();
  for(const f of visible) if(f.layer===layer && f.district && !open.has(f.district)) fog.addPath(f.path);
  g.save();g.clip(fog);canvas();
  g.fillStyle='#b5937910';g.fillRect(0,0,w,h);g.lineWidth=.8;g.strokeStyle='#dcb89123';g.beginPath();
  for(let i=-h+X(0)%11; i<w;i+=11){g.moveTo(i,0);g.lineTo(i+h,h);}g.stroke();g.restore();
  const ground=visible.filter(f=>f.layer===layer && available(f));
  g.translate(0,4/k);
  g.strokeStyle='#040b10';g.lineWidth=4/k;
  for (const f of ground) {g.fillStyle='#0a2427';g.fill(f.path,'evenodd');g.stroke(f.path);}
  world();
  for (const f of ground) {
    const own=f.district===district;
    g.fillStyle=own ? f.step?'#698676':'#315c59' : f.step?'#536960':'#2b4548';
    g.strokeStyle=f.step?'#8fa79c':own?'#9bd9c9':'#668782';g.lineWidth=(f.step?.6:own?1.6:1)/k;
    g.fill(f.path,'evenodd');g.stroke(f.path);
    if(!f.step && k>2) {
      g.save();g.clip(f.path,'evenodd');g.lineWidth=8/k;g.strokeStyle='#bbebd01c';g.stroke(f.path);g.restore();
    }
  }
  // Fine cross marks at the survey intersections inside large halls.
  g.lineWidth=.85/k;g.strokeStyle='#c6ffe523';g.beginPath();
  for(let x=Math.ceil((u-w/2/k)/step)*step;X(x)<w;x+=step)for(let y=Math.ceil((z-h/2/k)/step)*step;Y(y)<h;y+=step){
    const arm=2.8/k;g.moveTo(x-arm,y);g.lineTo(x+arm,y);g.moveTo(x,y-arm);g.lineTo(x,y+arm);
  }
  g.stroke();
  const line=(points:readonly P3[],thick:number,color:string,dash:number[]=[])=>{
    g.strokeStyle=color;g.lineWidth=thick/k;g.setLineDash(dash.map(l=>l/k));g.beginPath();
    points.forEach(([x,,z],i)=>{if(i)g.lineTo(x,z);else g.moveTo(x,z);}); g.stroke();g.setLineDash([]);
  };
  if (c.atlas.rail.some(p=>section(p[1])===layer)) {
    line(c.atlas.rail,5,'#220f10');line(c.atlas.rail,2.5,'#c95443');line(c.atlas.rail,1,'#ffb193',[7,6]);
  }
  const hits:Hit[]=[];
  if (c.ride.length>1) {line(c.ride,9,INK); line(c.ride,5,RED);line(c.ride,2,PAPER,[4,6]);}
  const route = c.walk;
  if (route.length>1) {
    line(route,5,'#112527aa'); line(route,2,'#ffcb67a8',[5,5]);
    let first=0;
    for (let i=1;i<=route.length;i++) {
      if (i!==route.length && section(route[first][1])===section(route[i][1])) continue;
      const here=section(route[first][1])===layer;
      if (here) {
        const piece=route.slice(first,i+1);
        line(piece,8,INK);line(piece,4,GOLD);line(piece,1.5,'#fff3c9');
      }
      if (i<route.length && (here || section(route[i][1])===layer)) {
        const a=route[i], to=section(route[here?i:first][1]);
        hits.push({x:X(a[0]),y:Y(a[2]),to});
      }
      first=i;
    }
  }
  canvas();
  const small=w<580 || h<380, used:number[][]=[];
  const reserve=(x:number,y:number,r:number,b:number,force=false)=>{
    if(!force && (x-r<3||x+r>w-3||y-b<3||y+b>h-3||used.some(([a,t,rx,ry])=>Math.abs(a-x)<r+rx+4&&Math.abs(t-y)<b+ry+4))) return false;
    used.push([x,y,r,b]);return true;
  };
  // The compass and scale are reserved just like any other labels.
  reserve(28,30,25,29,true);reserve(52,h-22,56,22,true);reserve(w-31,h-54,30,55,true);
  const badge=(x:number,y:number,r:number,color:string)=>{
    canvas(x,y);g.lineWidth=1.6;g.fillStyle=INK;g.strokeStyle=color;g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.fill();g.stroke();
  };
  const arrow=(up:boolean)=>{
    if(!up)g.rotate(Math.PI);
    g.beginPath();g.moveTo(-5,0);g.lineTo(0,-5);g.lineTo(5,0);g.moveTo(-5,5);g.lineTo(0,0);g.lineTo(5,5);
    g.lineWidth=2.1;g.stroke();
  };
  const pos=([a,,b]:P3):Pair=>[X(a),Y(b)];
  const goal=c.goal, me=c.me.at;
  const important=(p:P3)=>reserve(...pos(p),16,16,true);
  important(me);if (goal) important(goal);
  const turns=hits.splice(0);
  for(const hit of turns) {
    const {x,y,to}=hit;
    if (!reserve(x,y,12,12)) continue;
    badge(x,y,12,GOLD);arrow(to!<layer);hits.push(hit);
  }
  const list=c.sites.filter(s=>section(s.at.y)===layer).sort((a,b)=>{
    const priority=(p:Site)=>(p.district===district ? 10 : 0)+(p===c.choice?50:p.kind==='locked'?0:p.kind==='crossing'?1:4);
    return priority(b)-priority(a);
  });
  for (const s of list) {
    const x=X(s.at.x), y=Y(s.at.z), dim=s.kind==='locked', r=dim?10:small?12:14;
    if(!reserve(x,y,r,r)) continue;
    badge(x,y,r,tint(s.kind));sign(g,s.kind,r*1.37);
    hits.push({x,y,place:s});
  }
  // Mark stairs from the actual low end. The second end becomes a down
  // arrow on its own floor. Omit landings too close to a named destination.
  for(const f of FLOORS) {
    if (!open.has(f.district)||f.y[0]===f.y[1]) continue;
    const [a,b]=f.y.map(section);
    if(a===b || (a!==layer && b!==layer)) continue;
    const t=a===layer?.14:.86, [x,y]=pos(onFloor(f,f.axis==='x'?t:.5,f.axis==='z'?t:.5));
    if (!reserve(x,y,10,10)) continue;
    const to=a===layer?b:a;
    badge(x,y,9.5,'#bfdecd'); g.scale(.8,.8);arrow(to<layer);hits.push({x,y,to});
  }
  if(goal) {
    const [x,y]=pos(goal);
    canvas(x,y);g.rotate(Math.PI/4);g.fillStyle=GOLD;g.strokeStyle=INK;g.lineWidth=3;
    g.beginPath();g.rect(-10,-10,20,20);g.stroke();g.fill();g.fillStyle=INK;
    if (section(goal[1])===layer) g.fillRect(-4,-4,8,8);
    else { g.rotate(-Math.PI/4);arrow(section(goal[1])<layer); }
  }
  const [hx,hy]=pos(me);
  badge(hx,hy,15,JADE);
  g.rotate(Math.PI-c.me.look);g.fillStyle=JADE;g.beginPath();g.moveTo(0,-12);g.lineTo(9,8);g.lineTo(0,4);g.lineTo(-9,8);g.closePath();g.fill();
  canvas();g.textAlign='center';g.textBaseline='middle';
  // Reserve the route itself so a street label cannot cover a turn.
  for (let i=1;i<route.length;i++) {
    const [x,y]=pos(route[i-1]),[a,b]=pos(route[i]);
    const count=Math.max(1,Math.ceil(Math.hypot(a-x,b-y)/13));
    for(let n=0;n<count;n++)reserve(x+(a-x)*n/count,y+(b-y)*n/count,6,5,true);
  }
  const label=(s:string,x:number,y:number,color:string,sz:number)=>{
    g.font='650 '+sz+'px '+textFace;
    const r=g.measureText(s).width/2;
    if(!reserve(x,y,r+2,sz*.63))return false;
    g.strokeStyle='#0b1b1de8';g.lineWidth=4;g.strokeText(s,x,y);
    g.fillStyle=color;g.fillText(s,x,y);return true;
  };
  if(goal && section(goal[1])!==layer) {
    const [x,y]=pos(goal);label(elevation(goal[1]),x,y+27,GOLD,14);
  }
  // Keep the names of sizeable streets readable at arm's length.
  const area=({floor:[l,r,n,s]}:typeof FLOORS[number])=>(r-l)*(s-n);
  const placed=new Set<string>();
  for (const f of FLOORS.filter(f=>open.has(f.district)&&f.y[0]===f.y[1]&&section(f.y[0])===layer&&area(f)>45).sort((a,b)=>area(b)-area(a))) {
    if(placed.has(f.name)||f.name.startsWith('its ')||area(f)*k*k<1800) continue;
    const [x,y]=pos(onFloor(f)), color=district===f.district ? PAPER:'#bfd0ca', size=small?13:area(f)>260?17:15;
    for(const dy of [0,-21,21,-40,40]) {
      if (Math.abs(dy)>(f.floor[3]-f.floor[2])*k*.52+14)continue;
      if(label(f.name,x,y+dy,color,size)){
        placed.add(f.name);
        const zh=HALLS[f.id], baseline=y+dy-(small?23:29);
        if(zh && (f.floor[3]-f.floor[2])*k>70 && reserve(x,baseline,zh.length*(small?8:11),small?8:10)){
          g.font='bold '+(small?15:20)+'px "Songti TC", "Nine Dragon Song", serif';
          g.fillStyle='#eed3a0';g.strokeStyle='#122925';g.lineWidth=2.8;g.strokeText(zh,x,baseline);g.fillText(zh,x,baseline);
        }
        break;
      }
    }
  }
  canvas(29,35);g.fillStyle=PAPER;g.font='bold 13px '+textFace;g.fillText('N',0,-21);
  g.beginPath();g.moveTo(0,-11);g.lineTo(6,11);g.lineTo(0,6);g.lineTo(-6,11);g.closePath();g.fill();
  const scale=[1,2,5,10,20,50].filter(s=>s*k<82).at(-1)??1;
  canvas(16,h-15);g.strokeStyle=PAPER;g.lineWidth=1.7;g.beginPath();g.moveTo(0,-4);g.lineTo(0,0);g.lineTo(scale*k,0);g.lineTo(scale*k,-4);g.stroke();
  g.fillText(scale+' m',scale*k/2,-14);
  canvas();return hits;
}
