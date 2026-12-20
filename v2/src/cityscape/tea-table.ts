import * as T from 'three/webgpu';
import { PROBLEMS, type Board } from '../chapter/xiangqi';
import { east, south, FACES, DIAMETER, LENGTH, WIDTH } from '../chapter/tea-layout';
import { ENDGAMES } from '../places/stack/storeroom';
import { teaLacquer } from './tea-lacquer';
import { Fittings, metalwork } from './fixtures';
import wood from './tea-table/xiangqi-board.jpg';
import pieces from './tea-table/xiangqi-pieces.jpg';

const top=.0245, radius=DIAMETER/2, height=.0138, half=LENGTH/2;
const ink=0x20364c, porcelain=0xf6e7c2, blue=0x23537c, brass=0xd49a43, walnut=0x61341e;
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);

// Two cups sit on opposite corners. A sliver of tangerine peel floats in one.
function cup(g:Fittings, peel:boolean) {
  g.hex(0x432813).cyl(.074,.073,.0009,26);
  g.hex(blue).cyl(.068,.078,.008,28,0,.001);
  g.hex(porcelain).cyl(.077,.073,.003,28,0,.009);
  g.hex(blue).cyl(.056,.056,.001,28,0,.012);
  g.hex(porcelain).cyl(.053,.053,.001,28,0,.013);
  g.hex(blue).cyl(.027,.025,.009,20,0,.014);
  g.hex(porcelain).cyl(.026,.045,.029,24,0,.022,0,'y',false)
    .cyl(.045,.049,.03,24,0,.051,0,'y',false).cyl(.049,.052,.007,24,0,.081,0,'y',false);
  g.hex(blue).cyl(.048,.0486,.003,24,0,.069,0,'y',false)
    .cyl(.0486,.049,.001,24,0,.075,0,'y',false).cyl(.052,.052,.002,24,0,.087,0,'y',false);
  g.hex(porcelain).cyl(.052,.046,.0013,24,0,.089,0,'y',false)
    .cyl(.046,.044,-.011,24,0,.0903,0,'y',false);
  g.hex(0xa46933).cyl(.045,.045,.0009,24,0,.08);
  g.hex(0x7a3613).cyl(.042,.042,.0005,24,0,.081);
  g.hex(0xffd999).box(.017,.0008,.002,-.012,.0817,-.034);
  for(let i=0;i<12;i++) {
    g.at(0,0,0,i*Math.PI/6);
    g.hex(i%2?blue:ink).at(0,.053,.045,0,-.16,i%2?.56:-.56).box(.005,.02,.002).pop();
    g.pop();
  }
  if (peel) g.hex(0xf3b33c).tube([v(-.017,.082,.006),v(-.012,.083,.016),v(.004,.082,.024),v(.015,.082,.026)],.003,5);
}

export function teaSetting(board:Board) {
  const g=new Fittings();
  g.at(.352,0,.228,.34); cup(g,true); g.pop();
  g.at(-.347,0,-.203,-.51); cup(g,false); g.pop();
  // The empty indigo case and its loose red drawstring.
  g.at(-.343,0,.194,1.22);
  g.hex(0x482516).box(.16,.002,.092,0,.001,0);
  g.hex(ink).box(.151,.05,.084,0,.026,0);
  g.hex(0xa88447).box(.153,.003,.086,0,.039,0);
  g.hex(0x38536c).box(.15,.006,.083,0,.053,0);
  for(const x of [-.051,.051]) g.hex(ink).box(.009,.054,.086,x,.029,0);
  g.hex(ink).tube([v(-.039,.055,0),v(-.033,.067,0),v(.033,.067,0),v(.039,.055,0)],.006);
  g.hex(brass).box(.015,.012,.005,.052,.039,.045);
  g.hex(0xb62c1a).tube([v(.052,.036,.045),v(.06,.005,.055),v(.119,.004,.063),v(.144,.004,.05),v(.161,.004,.083)],.003);
  g.hex(brass).drum(.006,.006,.01,8,.16,.006,.084);
  g.pop();
  // Fold line and two brass hinge pins.
  g.hex(0x422417).box(WIDTH+.006,.002,LENGTH+.007,0,.001,0);
  for(const side of [-1,1]) {
    const z=side*half/2;
    g.hex(walnut).box(WIDTH,top-.002,half-.001,0,top/2+.001,z);
    g.hex(0xa5632d).box(WIDTH+.001,.003,half-.001,0,top-.005,z);
    for(const x of [-1,1]) {
      g.hex(brass).box(.002,.014,.045,x*.23,.014,side*.023)
        .drum(.002,.002,.003,7,x*.231,.014,side*.038,'x');
      g.hex(brass).box(.022,.011,.003,x*.218,.011,side*half)
        .box(.003,.011,.024,x*.23,.011,side*(half-.011));
    }
    g.hex(brass).drum(.005,.005,.036,10,side*.23,.015,0);
  }
  for(const {at} of board) {
    const x=east(at),z=south(at);
    g.hex(0x754027).cyl(radius-.001,radius,.003,24,x,top,z);
    g.hex(0xd49955).cyl(radius,radius,height-.005,24,x,top+.003,z,'y',false);
    g.hex(0xf9d08a).cyl(radius,radius-.0005,.0018,24,x,top+height-.002,z,'y',false);
  }
  return g;
}

// A single atlas for the two leaves and all the circular faces. The pieces
// have real rims so their height and silhouette survive a low camera angle.
export function letteredTops(board:Board) {
  const pos:number[]=[],uv:number[]=[],index:number[]=[];
  function add(x:number,y:number,z:number,u:number,v:number) {
    pos.push(x,y,z); uv.push(u,1-v);
    return pos.length/3-1;
  }
  for (const [a,b] of [[-half,-.0007],[.0007,half]]) {
    const base=pos.length/3;
    for(const z of [a,b]) for(const x of [-WIDTH/2,WIDTH/2])
      add(x,top+.00025,z,(x/WIDTH+.5),(.5+z/LENGTH)*7/9);
    index.push(base,base+2,base+1,base+1,base+2,base+3);
  }
  for(const {at,kind} of board) {
    const [col,row]=FACES[kind], x=east(at), z=south(at), y=top+height;
    const u=(col+.5)/7, v=(row+7.5)/9;
    const center=add(x,y,z,u,v);
    for(let i=0;i<=24;i++) {
      const a=i*Math.PI/12, c=Math.cos(a), s=Math.sin(a);
      const id=add(x+(radius-.00045)*c,y,z+(radius-.00045)*s,u+c*.49/7,v+s*.49/9);
      if(i) index.push(center,id,id-1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

/** Construct once after the brass key turns, outside the boot and street
 * passes. Set out the next unsolved position when the courier stands up. */
export class TeaSetting extends T.Group {
  private readonly timber:T.Mesh;
  private readonly tops:T.Mesh;
  private readonly ctx:CanvasRenderingContext2D;
  private readonly sheet:T.CanvasTexture;
  private readonly wood=new Image();
  private readonly faces=new Image();
  private current:number;
  constructor(phone:boolean,index:number) {
    super();
    this.name='Seven’s table';
    this.position.set(ENDGAMES.x,.763,ENDGAMES.z);
    this.rotation.y=-2.68;
    const paper=document.createElement('canvas');
    const cell=phone?88:160;
    paper.width=cell*7; paper.height=cell*9;
    this.ctx=paper.getContext('2d')!;
    this.sheet=new T.CanvasTexture(paper);
    this.sheet.colorSpace=T.SRGBColorSpace;
    this.sheet.anisotropy=4;
    this.current=index;
    const board=PROBLEMS[index].board;
    this.timber=metalwork(teaSetting(board),new T.MeshStandardMaterial({vertexColors:true,roughness:.66}));
    this.tops=new T.Mesh(letteredTops(board),new T.MeshBasicMaterial({map:this.sheet}));
    this.tops.visible=false;
    const lacquer=teaLacquer(phone);
    this.add(lacquer,this.timber,this.tops);
    this.wood.onload=this.faces.onload=()=>this.paint();
    this.wood.src=wood; this.faces.src=pieces;
  }
  private paint() {
    if(!this.wood.naturalWidth || !this.faces.naturalWidth) return;
    const ctx=this.ctx, size=ctx.canvas.width;
    ctx.drawImage(this.wood,0,0,size,size);
    ctx.drawImage(this.faces,0,size,size,size*2/7);
    // Short contact shadows on the board, independent of the city shadow map.
    for(const {at} of PROBLEMS[this.current].board) {
      const x=(.5+east(at)/WIDTH)*size, z=(.5+south(at)/LENGTH)*size;
      const r=radius*size/WIDTH;
      const shade=ctx.createRadialGradient(x+r*.13,z+r*.25,r*.4,x+r*.13,z+r*.25,r*1.4);
      shade.addColorStop(0,'#261101ca'); shade.addColorStop(.69,'#3b16058c'); shade.addColorStop(1,'#29100000');
      ctx.fillStyle=shade; ctx.fillRect(x-r*1.6,z-r*1.6,r*3.4,r*3.4);
    }
    this.sheet.needsUpdate=true;
    this.tops.visible=true;
  }
  setOut(index:number) {
    if(index===this.current) return;
    this.current=index;
    const board=PROBLEMS[index].board;
    this.timber.geometry.dispose();
    this.timber.geometry=metalwork(teaSetting(board),this.timber.material as T.Material).geometry;
    this.tops.geometry.dispose();
    this.tops.geometry=letteredTops(board);
    this.paint();
  }
}
