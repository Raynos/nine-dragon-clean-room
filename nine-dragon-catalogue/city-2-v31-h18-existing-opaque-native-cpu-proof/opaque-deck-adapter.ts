// Optional, desktop-only, H18 exact-source worker-free FAR renderer adapter. Does not alter Cells.solid,
// near meshes, collision, navigation, clear logic, or painters. Copy into src/zone/city
// only along with the current-pinned data and the reviewed stream adapter. No material generic phase transport.
import type { BoxCol } from '../../core/physics';
import type { Solid } from '../../core/place';
import type { CellId } from '../../core/space';
import type { Cells, Mesh } from '../../page/cells';

export type Counts = { vertices: number; indices: number };
type Source = {
  cell: CellId; piece: string; nth: number; pieceIndex: number; center: number[]; half: number[];
  sourceGroup: string; sourceShape: string; sourceKind: string; design: string; phase: string; preserveBottom: boolean;
  rot: {x:number;y:number;z:number;w:number}|null; paint: {as:number;tint:number}; at: number[];
  stock: { pos: number[]; nrm: number[]; paint: number[]; idx: number[] }; nativeHash: string;
  replacement: { vertices:number;indices:number;pos:string;nrm:string;paint:string;idx:string };
};
export type PilotData = {format:string;sourcePin:string;cells:Source[]};
type Arrays = {pos:Float32Array;nrm:Int8Array;paint:Uint8Array;idx:Uint32Array};
type Entry = {source:Source;box:BoxCol;data:Arrays};
// Exact owner allowlist generated from verified H18 source fits only.
// Never extend paint-code support to a generic material or owner.
const ALLOWED:Record<string,readonly (string|number|boolean)[]> = {"4228":["798","ef7b87ec56f8d9f1ee4848f0a6a027bdc5601f2366d24130b3e03b3ce4b9d078",19,"opaque-worldspace-far","01-tin-awning-lapped-dripline",false,"box","slab"],"59423":["6781","909a095e8115c2d221227dc65e2fdd307391be8f5db8e55e6564a544150bae92",19,"opaque-worldspace-far","01-tin-awning-lapped-dripline",false,"box","slab"],"20690":["2549","0325215591732e7939482741930798b8db8ae025b8284bf8fae7ec2f4015739d",18,"opaque-worldspace-far","04-housing-ledge-folded-bracket",false,"box","slab"],"20652":["2536","1617f48e90b6cd18766aace28beab5e9fda0ef41c2cf76afee33fd5835ad12bd",18,"opaque-worldspace-far","04-housing-ledge-folded-bracket",false,"box","slab"],"20702":["2553","be53a4dbcdcd63f3bee59cd7a8a43187e0062ca844fed542bb949b14ae707265",18,"opaque-worldspace-far","04-housing-ledge-folded-bracket",false,"box","slab"],"20693":["2550","d764b8cb9104e3f4572b3f1f26bc6cf152ab985b3c75e1a73e3a85dfeff56255",18,"opaque-worldspace-far","04-housing-ledge-folded-bracket",false,"box","slab"],"20696":["2551","5b0b9233fb3fbee217338b863e760db457a13e77f0fdd048e10fe6f6bff79392",18,"opaque-worldspace-far","04-housing-ledge-folded-bracket",false,"box","slab"],"8300":["1059","3087f5fae18314ef104473680b13695d051b0fd30c61c895241afbd3dc0e14d4",18,"opaque-worldspace-far","05-long-balcony-double-rib",false,"box","slab"],"7846":["1059","eb25079506bfd41fdfc1d57596d612f5985b8184b32afc21f1481804fa007c43",18,"opaque-worldspace-far","05-long-balcony-double-rib",false,"box","slab"],"8101":["1059","9c008b91290001d36d15d96e6e821471864b2bb8d67e28260dfeaf40a42e97bf",18,"opaque-worldspace-far","05-long-balcony-double-rib",false,"box","slab"],"8186":["1059","b4566b34604b7671e8190496f9a8068428c5b5c8faf7c725f182d674626e5b2e",18,"opaque-worldspace-far","05-long-balcony-double-rib",false,"box","slab"],"7931":["1059","3bf6c8d74f48dbf880a6a7b746ba007caec27a01cbff5909cd60159ce983c7be",18,"opaque-worldspace-far","05-long-balcony-double-rib",false,"box","slab"],"8016":["1059","5cb8d329652eb99b484d00d5281b6d289d412dc8cb5e8603f902ada92b0fbf6b",18,"opaque-worldspace-far","05-long-balcony-double-rib",false,"box","slab"],"8281":["1059","4d9e502eb9ed8dd8685f27feab693afd69bf1131d06964b827278bf62ec10cbe",18,"opaque-worldspace-far","06-return-balcony-radial-bays",false,"box","slab"],"7820":["1059","25cbcae6af43134bd17facdb91e277bcdd255b0e3dd41d5544513b9e68fea5e9",18,"opaque-worldspace-far","06-return-balcony-radial-bays",false,"box","slab"],"7918":["1059","a1df45588cbbc5645c206a556a18dae0ed0b3f2b4a07b916920363caa0714edb",18,"opaque-worldspace-far","06-return-balcony-radial-bays",false,"box","slab"],"8003":["1059","37e470829b70cd81e2dca578ef2563480e2c13bfeb8937d7892efd75f5f09314",18,"opaque-worldspace-far","06-return-balcony-radial-bays",false,"box","slab"],"7833":["1059","9dade4ef4e72deb7dab3208a96e0ba3d8a881e91606fce3ce36493bd6b980ce6",18,"opaque-worldspace-far","06-return-balcony-radial-bays",false,"box","slab"],"7905":["1059","88e871ff1ac9b62a03d0ab1caf07f2d391d97742060c43124503988e92702235",18,"opaque-worldspace-far","06-return-balcony-radial-bays",false,"box","slab"],"8242":["1059","2eb235280d699cd65836d5e6095f705c1c4f5ed66555e79574871fb2cf8b8f0b",18,"opaque-worldspace-far","06-return-balcony-radial-bays",false,"box","slab"],"8280":["1059","49e7734e1dccd918f53a28030626b0becf97e7bb8175c0881869e2ccad748410",18,"opaque-worldspace-far","06-return-balcony-radial-bays",false,"box","slab"],"8262":["1059","3a410452460fff26d90220821e0840d88ae38192d89fc05e63fc202ee32f92c7",18,"opaque-worldspace-far","06-return-balcony-radial-bays",false,"box","slab"],"22425":["2669","96bcb6444065c800feeb953e2845e60fbf7896257e6df89e3ad79b47a7ec0fff",18,"opaque-worldspace-far","07-slab-low-profile-cantilever",false,"box","slab"],"22420":["2669","d06c2bee6df60709ffd19b8d05d103988c5aa4b16571bed6fa6ae839aa2ec60d",18,"opaque-worldspace-far","07-slab-low-profile-cantilever",false,"box","slab"],"22414":["2669","445523f58e2935d22a9c0d2c90b5a5b9c8b2b59c53e8ad7ea7dc0bf6950cd295",18,"opaque-worldspace-far","07-slab-low-profile-cantilever",false,"box","slab"],"22409":["2669","4760e7c6af0e0081ac995862092066307dd7ef2bed67ebcf8ced6331e5a6a57c",18,"opaque-worldspace-far","07-slab-low-profile-cantilever",false,"box","slab"],"22403":["2669","d8eb1c6bd06f554845acbd45480b44e00b2eff8d57307eea97cd598b36195c77",18,"opaque-worldspace-far","07-slab-low-profile-cantilever",false,"box","slab"],"22398":["2669","bd43268b7e5276a4b3c22f0f223a9497bb2eb32068dd46b8523118e7695ac7ad",18,"opaque-worldspace-far","07-slab-low-profile-cantilever",false,"box","slab"],"22417":["2669","55aa2d6e63f256a1c3385b9f7fca7f600e6771167b474e03486203e27f937909",18,"opaque-worldspace-far","08-slab-deep-transfer-grillage",false,"box","slab"],"22422":["2669","e15cd56f94fac8b2b78f1d4da1db34c7131148d7cee5230293c8bbe484a86d19",18,"opaque-worldspace-far","08-slab-deep-transfer-grillage",false,"box","slab"],"22395":["2669","33475c7d272bc61a8b1da5d4510e8bd35de4d55784077190a04b164fabc505de",18,"opaque-worldspace-far","08-slab-deep-transfer-grillage",false,"box","slab"],"22406":["2669","648921f0cf7884f78ccc568953c882ea0fc7b87f07427db41c8a29b54e3ba43a",18,"opaque-worldspace-far","08-slab-deep-transfer-grillage",false,"box","slab"],"22411":["2669","575315c88e6a34cadf57f2dcea3f0d8482af6fad2d13c39b78ca9ab6cfb09b11",18,"opaque-worldspace-far","08-slab-deep-transfer-grillage",false,"box","slab"],"22400":["2669","0e402355863697bed40e17b817cf0c31f93dd867ee706651419e620f65af9ede",18,"opaque-worldspace-far","08-slab-deep-transfer-grillage",false,"box","slab"],"22393":["2669","5cd419c075aa89cf9bada8d37ee6ddade1abea45520ed31a1b65d5fe6f401384",16,"concrete-saturated-standing","09-apartment-opaque-service-band",true,"box",""],"22404":["2669","60670d336b751c8d158d6512975a0f53ddd00a91b10f32e2cb5c8752cd6e6e2b",16,"concrete-saturated-standing","09-apartment-opaque-service-band",true,"box",""],"45166":["5046","a07fba937c1a395e8c4989e7e0f53df570b8c8cb37232ec822221e5ff688f244",16,"concrete-saturated-standing","10-blade-pier-step-collars",true,"box",""],"45167":["5046","5eecbad06c1967ffe478c26f7d5d1ea409db5235f56a408687de52cffa4221de",16,"concrete-saturated-standing","10-blade-pier-step-collars",true,"box",""],"45165":["5046","f4dc1eb74a7b95c864fabdfc042c2933bce9417febb6df6a5a7e973d2f07209e",16,"concrete-saturated-standing","10-blade-pier-step-collars",true,"box",""],"45158":["5046","42f266cc3e744c1ed51017e0f31e6f7b44f02e06ab51a0179b21f946ea894e01",16,"concrete-saturated-standing","10-blade-pier-step-collars",true,"box",""],"45157":["5046","bec3af0d8f9b429e6921b262df4ce9a17d1d1e2d21610bfccd7d83da0f895461",16,"concrete-saturated-standing","10-blade-pier-step-collars",true,"box",""],"45194":["5046","1f83c0a586c4feb6a0e6582f3896852c96043b0f6f2c3282b16128de608b3627",18,"opaque-worldspace-far","11-mezzanine-edge-bearing",false,"box","slab"],"45213":["5046","47be562a03cdf16fefad3e8d0f241cbac5fc3bab5a43d3bbdf3a214c0770712e",18,"opaque-worldspace-far","11-mezzanine-edge-bearing",false,"box","slab"],"45172":["5046","133cd4673150b1346919e9616835db23109d2bb8a7f8cdfad59cf780f51e443b",18,"opaque-worldspace-far","11-mezzanine-edge-bearing",false,"box","slab"],"45176":["5046","e6958f230a3226a2eede5a9a316a39ac6fabf6c5a6bd28e19aa19acc3837d0ca",18,"opaque-worldspace-far","11-mezzanine-edge-bearing",false,"box","slab"],"3102":["443","21ad6d757a79ae03a1de59918f4a0871d222dc628b54d6df9663d2b112fdebb2",18,"opaque-worldspace-far","12-platform-paired-compression-bays",false,"box","slab"],"15378":["1664","4d131a19eef0de5e2b5763a8fbaea0398b3dbbe9d66b1c2860016e89f146ad15",18,"opaque-worldspace-far","12-platform-paired-compression-bays",false,"box","slab"],"15396":["1664","1223f23083c44e9480870f2ddc1273c75cc21b025f436af3c9d76ec7afa6816e",18,"opaque-worldspace-far","12-platform-paired-compression-bays",false,"box","slab"],"22491":["2680","f128617fa3d51d3f287aa1241e06dd699bb64a7c0f85c1d90522c0a1f1d44f98",16,"concrete-saturated-standing","13-service-podium-cast-parapet",true,"box",""],"22503":["2686","6bac524d5d507a6df7fc411ac4fff446572c1a38282d8a362357784b2b0d68b6",16,"concrete-saturated-standing","13-service-podium-cast-parapet",true,"box",""],"20694":["2551","64ce7083a70a61e949497720534213e4c7e634a503138c545e23b131bc562e6d",16,"concrete-saturated-standing","14-upright-stair-support-plinth",true,"box",""]};
function known(s:Source):boolean {
 const expected=ALLOWED[s.piece];
 return !!expected&&JSON.stringify(expected)===JSON.stringify([s.sourceGroup,s.nativeHash,s.paint.as,s.phase,s.design,s.preserveBottom,s.sourceShape,s.sourceKind])
    &&([18,19].includes(s.paint.as)?s.phase==='opaque-worldspace-far':s.paint.as===16&&s.phase==='concrete-saturated-standing'&&s.half[1]!*2>=1.2-1e-6);
}

const same = (a: ArrayLike<number>, b: ArrayLike<number>): boolean => a.length===b.length&&Array.from(a).every((x,i)=>Object.is(x,b[i])||x===b[i]);
const read = (s:string):ArrayBuffer => Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
const q = (b: Source['rot']|undefined) => b??{x:0,y:0,z:0,w:1};
const exactBox = (box:BoxCol,s:Source):boolean => {
  const b=box as Solid, a=q(b.rot), c=q(s.rot);
  return b.nth===s.nth&&b.piece===s.pieceIndex&&same([b.x,b.y,b.z],s.center)&&same([b.hx,b.hy,b.hz],s.half)
    &&same([a.x,a.y,a.z,a.w],[c.x,c.y,c.z,c.w])&&b.paint?.as===s.paint.as&&b.paint?.tint===s.paint.tint
    &&known(s)&&!b.paint.pitch&&!b.paint.board&&!b.was&&!b.inside&&!b.hull&&!b.near&&!b.since&&!b.room;
};
function stockMatches(mesh:Mesh, s:Source, atVertex:number, atIndex:number):boolean {
  return !!mesh.paint&&same(mesh.at,s.at)&&same(mesh.pos.subarray(atVertex*3,(atVertex+24)*3),s.stock.pos)
    &&same(mesh.nrm.subarray(atVertex*4,(atVertex+24)*4),s.stock.nrm)
    &&same(mesh.paint.subarray(atVertex*3,(atVertex+24)*3),s.stock.paint)
    &&same(mesh.idx.subarray(atIndex,atIndex+36).map(x=>x-atVertex),s.stock.idx);
}
function decode(s:Source):Arrays {
 const d=s.replacement; if(!known(s)||!Number.isInteger(d.vertices)||!Number.isInteger(d.indices)||d.vertices<24||d.vertices>20000||d.indices<36||d.indices>60000||d.indices%3||s.stock.pos.length!==72||s.stock.nrm.length!==96||s.stock.paint.length!==72||s.stock.idx.length!==36)throw Error('Invalid packed room size/phase');
 const a={pos:new Float32Array(read(d.pos)),nrm:new Int8Array(read(d.nrm)),paint:new Uint8Array(read(d.paint)),idx:new Uint32Array(read(d.idx))};
 if(a.pos.length!==d.vertices*3||a.nrm.length!==d.vertices*4||a.paint.length!==d.vertices*3||a.idx.length!==d.indices||a.idx.some(x=>x>=d.vertices)||a.pos.some(x=>!Number.isFinite(x)))throw Error('Invalid packed art data');
 // Exact native roof (+Y) and full flat-bottom (-Y only where original
 // underside was not sculpted). Check before accepting any replacement.
 const cap=(stockV:number,stockI:number,v:number,i:number)=>{
   if(!same(a.pos.subarray(v*3,(v+4)*3),s.stock.pos.slice(stockV*3,(stockV+4)*3))
     ||!same(a.nrm.subarray(v*4,(v+4)*4),s.stock.nrm.slice(stockV*4,(stockV+4)*4))
     ||!same(a.paint.subarray(v*3,(v+4)*3),s.stock.paint.slice(stockV*3,(stockV+4)*3))
     ||!same(a.idx.subarray(i,i+6).map(x=>x-v),s.stock.idx.slice(stockI,stockI+6).map(x=>x-stockV)))throw Error('Native cap changed');
 };
 cap(8,12,d.vertices-4,d.indices-6);
 if(s.preserveBottom)cap(12,18,d.vertices-8,d.indices-12);
 const own=s.stock.paint[2]!,tint=s.paint.tint;
 const nonCap=d.vertices-(s.preserveBottom?8:4);
 const rot=q(s.rot),{x,y,z,w}=rot,ql=x*x+y*y+z*z+w*w;
 if(!Number.isFinite(ql)||Math.abs(ql-1)>1e-5||s.center.length!==3||s.at.length!==3||s.half.length!==3||s.half.some(x=>!Number.isFinite(x)||x<=0))throw Error('Invalid source frame');
 // Inverse quaternion transform: source-local bounding envelope. Reject
 // any position outside exact emitted source OBB, including bad caps.
 for(let k=0;k<d.vertices;k++){
   const p=k*3,n=k*4,code=a.nrm[n+3]!&255,normal=Math.hypot(a.nrm[n]!,a.nrm[n+1]!,a.nrm[n+2]!);
   if((code&127)!==s.paint.as||a.paint[p]!==tint||a.paint[p+2]!==own||a.paint[p+1]!>1||normal<124||normal>130)throw Error('Source material/normal changed');
   if(k<nonCap&&s.phase==='concrete-saturated-standing'&&(code&128)!==0)throw Error('Unknown concrete standing phase');
   const vx=a.pos[p]!+s.at[0]!-s.center[0]!,vy=a.pos[p+1]!+s.at[1]!-s.center[1]!,vz=a.pos[p+2]!+s.at[2]!-s.center[2]!;
   const tx=-2*(y*vz-z*vy),ty=-2*(z*vx-x*vz),tz=-2*(x*vy-y*vx);
   const u=vx+w*tx-y*tz+z*ty,vv=vy+w*ty-z*tx+x*tz,ww=vz+w*tz-x*ty+y*tx;
   if(Math.abs(u)>s.half[0]!+0.00008||Math.abs(vv)>s.half[1]!+0.00008||Math.abs(ww)>s.half[2]!+0.00008)throw Error('Candidate left native OBB');
 }
 // All exact source triangles remain closed; validation already decoded
 // the frozen GLB topology. Recheck finite nondegenerate candidate indices.
 for(let i=0;i<a.idx.length;i+=3){
   const x=a.idx[i]!*3,y=a.idx[i+1]!*3,z=a.idx[i+2]!*3;
   if(x===y||y===z||z===x)throw Error('Degenerate packed index');
   const ux=a.pos[y]!-a.pos[x]!,uy=a.pos[y+1]!-a.pos[x+1]!,uz=a.pos[y+2]!-a.pos[x+2]!;
   const vx=a.pos[z]!-a.pos[x]!,vy=a.pos[z+1]!-a.pos[x+1]!,vz=a.pos[z+2]!-a.pos[x+2]!;
   if(Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)<1e-9)throw Error('Degenerate packed triangle');
 }
 return a;
}

export class H18OpaquePilot {
  private readonly byCell = new Map<CellId,Entry[]>();
  readonly held:{piece:string;cell:CellId;reason:string}[]=[];
  /** Data is only loaded when the caller explicitly opts in, on desktop.
   * Stale source or mismatched whole-cell local bytes fail closed. */
  constructor(private readonly cells:Cells,data:PilotData){
    if(data.format!=='nd2-v31-h18-opaque-banks-proof-v1'||data.sourcePin!=='deeb975c680333613f30cfe6c0f2aa09d0b401b5'||data.cells.length>56||new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)throw Error('Unsupported art format');
    // A source piece split across cells needs coordinated near/card invalidation.
    // Until that is implemented, hold the whole owner, not a partial bridge.
    const wanted=new Set(data.cells.map(s=>s.pieceIndex)),counts=new Map<number,number>(),dataCounts=new Map<number,number>();
    for(const s of data.cells)dataCounts.set(s.pieceIndex,(dataCounts.get(s.pieceIndex)??0)+1);
    for(const id of cells.ids)for(const b of cells.solid(id).boxes){const k=(b as Solid).piece;if(k!==undefined&&wanted.has(k))counts.set(k,(counts.get(k)??0)+1);}
    for(const s of data.cells){
      if(dataCounts.get(s.pieceIndex)!==1){this.held.push({piece:s.piece,cell:s.cell,reason:'duplicate-owner-data'});continue;}
      if(!known(s)){this.held.push({piece:s.piece,cell:s.cell,reason:'unapproved-owner-or-phase'});continue;}
      if(counts.get(s.pieceIndex)!==1){this.held.push({piece:s.piece,cell:s.cell,reason:'split-or-missing-owner'});continue;}
      if(!cells.has(s.cell)){this.held.push({piece:s.piece,cell:s.cell,reason:'missing-cell'});continue;}
      const found=cells.solid(s.cell).boxes.filter(b=>exactBox(b,s));
      if(found.length!==1){this.held.push({piece:s.piece,cell:s.cell,reason:'source-box-signature'});continue;}
      const box=found[0]!,test=cells.make(s.cell,b=>b!==box).mesh;
      if(!stockMatches(test,s,0,0)){this.held.push({piece:s.piece,cell:s.cell,reason:'native-cell-local-bytes'});continue;}
      try{
        const a=decode(s);const existing=this.byCell.get(s.cell)??[];
        if(existing.some(x=>x.box===box))throw Error('duplicate source row');
        existing.push({source:s,box,data:a});this.byCell.set(s.cell,existing);
      }catch{this.held.push({piece:s.piece,cell:s.cell,reason:'packed-art-invalid'});}
    }
  }
  get accepted():number{return [...this.byCell.values()].reduce((a,b)=>a+b.length,0);}
  /** Must be called for Whole.rooms BEFORE the first FarView fill. Stock capacity
   * alone is too small; hidden, gone, painter-taken boxes are excluded at draw time. */
  most(id:CellId,absent:(b:BoxCol)=>boolean):Counts {
    const stock=this.cells.most(id,absent),entries=this.byCell.get(id);
    if(!entries)return stock;
    for(const e of entries)if(!absent(e.box)){
      stock.vertices+=Math.max(0,e.data.pos.length/3-24);
      stock.indices+=Math.max(0,e.data.idx.length-36);
    }
    return stock;
  }
  /** Caller preserves the entire STOCK absent predicate: phys.isGone, showsFar,
   * district bareIn, and Painted.takes. Never adds a removed/covered source. */
  make(id:CellId,absent:(b:BoxCol)=>boolean):Mesh {
    const entries=this.byCell.get(id);
    if(!entries)return this.cells.make(id,absent).mesh;
    const kept:BoxCol[]=[];
    const stock=this.cells.make(id,b=>{const skip=absent(b);if(!skip)kept.push(b);return skip;}).mesh;
    if(!stock.paint)return stock;
    const replacements=new Map<number,Arrays>();
    for(let i=0;i<kept.length;i++){
      const e=entries.find(x=>x.box===kept[i]);
      if(e&&exactBox(kept[i]!,e.source)&&stockMatches(stock,e.source,i*24,i*36))replacements.set(i,e.data);
    }
    if(!replacements.size)return stock;
    const deltaV=[...replacements.values()].reduce((n,a)=>n+a.pos.length/3-24,0),deltaI=[...replacements.values()].reduce((n,a)=>n+a.idx.length-36,0);
    const count=stock.pos.length/3+deltaV,pos=new Float32Array(count*3),nrm=new Int8Array(count*4),paint=new Uint8Array(count*3),idx=new Uint32Array(stock.idx.length+deltaI);
    let v=0,i=0;
    const copy=(sv:number,nv:number,si:number,ni:number) => {
      pos.set(stock.pos.subarray(sv*3,(sv+nv)*3),v*3);nrm.set(stock.nrm.subarray(sv*4,(sv+nv)*4),v*4);paint.set(stock.paint!.subarray(sv*3,(sv+nv)*3),v*3);
      for(let j=0;j<ni;j++)idx[i+j]=stock.idx[si+j]!-sv+v;
      v+=nv;i+=ni;
    };
    for(let b=0;b<kept.length;b++){
      const a=replacements.get(b);
      if(!a){copy(b*24,24,b*36,36);continue;}
      pos.set(a.pos,v*3);nrm.set(a.nrm,v*4);paint.set(a.paint,v*3);
      for(let j=0;j<a.idx.length;j++)idx[i+j]=a.idx[j]!+v;
      v+=a.pos.length/3;i+=a.idx.length;
    }
    // Land is the unmodified suffix of Cells.make; offsets are the only change.
    const bv=kept.length*24,bi=kept.length*36;
    copy(bv,stock.pos.length/3-bv,bi,stock.idx.length-bi);
    if(v!==count||i!==idx.length) return stock;
    return {pos,nrm,paint,idx,at:stock.at};
  }
}
