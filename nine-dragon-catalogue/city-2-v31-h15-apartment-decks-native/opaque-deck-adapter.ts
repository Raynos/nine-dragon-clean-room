// Optional, desktop-only, H15 exact-source worker-free FAR renderer adapter. Does not alter Cells.solid,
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
// Exact owner allowlist generated from verified H15 source fits only.
// Never extend paint-code support to a generic material or owner.
const ALLOWED:Record<string,readonly (string|number|boolean)[]> = {"47387":["5052","5037e98e9d211c4790f12b2b7363c72cbd08dd7e40eeb47fe39a1bbc94bcbd76",16,"concrete-saturated-standing","01-long-blade-pier-double-field",true,"box",""],"47407":["5052","5cd2a2cb00e12530a60d1f7fd3ef4f8e8c5b622a29219fda76db99a6992e5825",16,"concrete-saturated-standing","01-long-blade-pier-double-field",true,"box",""],"47406":["5052","faf85a577a811c2b453a700e157165354aa076e045b61d95d2880c412d1fcae9",16,"concrete-saturated-standing","01-long-blade-pier-double-field",true,"box",""],"47398":["5052","46bbc04c004c4888731fd3b7664913055ede6bf7934337e64b6fe6606880ebd0",16,"concrete-saturated-standing","01-long-blade-pier-double-field",true,"box",""],"47397":["5052","e409ce68556c2f27a621afd0f7dadb6fd39796524c9aceb3ff86320efb7f64ff",16,"concrete-saturated-standing","01-long-blade-pier-double-field",true,"box",""],"47121":["5052","bc805346234b315ca52d67906dde991e68166df9da43b022feec8996a78e368e",16,"concrete-saturated-standing","01-long-blade-pier-double-field",true,"box",""],"47114":["5052","982963641194a640364aa8641c639446dc6d9e35a5f44c080e88dcc2812c81c3",16,"concrete-saturated-standing","01-long-blade-pier-double-field",true,"box",""],"46914":["5052","b576ffa2a4fa3e09744089fa117791c21c57a3111dcdb661fe5d9500289dbc1c",16,"concrete-saturated-standing","01-long-blade-pier-double-field",true,"box",""],"47113":["5052","e017043003a0fdba76ec736daa0e5429af06c5a4b542ee9ea8a98f543bbf2f40",16,"concrete-saturated-standing","01-long-blade-pier-double-field",true,"box",""],"47386":["5052","e51f83665f6cd2ba8e659a13c49742ed74fca2643816ff89c0e95cea614a4670",16,"concrete-saturated-standing","02-short-blade-pier-recessed-web",true,"box",""],"47405":["5052","1e364c5e395227f1a2c7f8ef4e4cb0b179399400b3842cd2f35367458faaad68",16,"concrete-saturated-standing","02-short-blade-pier-recessed-web",true,"box",""],"47404":["5052","90234a290971c528da67d6052c497555f80382d807e0cf85306a075a397151be",16,"concrete-saturated-standing","02-short-blade-pier-recessed-web",true,"box",""],"47112":["5052","a17b9cfa7631ca8b363ec30afeeda83aeae192a7d89fbb34ce39d44a80942a36",16,"concrete-saturated-standing","02-short-blade-pier-recessed-web",true,"box",""],"47120":["5052","915cf83e4c3c9beecc23fbb3eb06121c1494c219fbdb403a1306e7c4c55f3e99",16,"concrete-saturated-standing","02-short-blade-pier-recessed-web",true,"box",""],"47396":["5052","4fa43f968b0916c4a698d9730c8fc0da6186365f972109a8f14979b009862c58",16,"concrete-saturated-standing","02-short-blade-pier-recessed-web",true,"box",""],"44465":["5044","0c01d6b71c93011f940a3b7b4161c6f0e4a8ac5704628a6741f3a50f3a18ec45",16,"concrete-saturated-standing","03-upper-harbour-pier-lapped-course",true,"box",""],"44484":["5044","f89679cbe1e46d53162637fe4c755b9486d96af4e08a63591c4c836d9dd84ce5",16,"concrete-saturated-standing","03-upper-harbour-pier-lapped-course",true,"box",""],"44483":["5044","aa1f7dc90911737aa09643d7f003e3474ddbe649b52fead27903ec83a489e1c5",16,"concrete-saturated-standing","03-upper-harbour-pier-lapped-course",true,"box",""],"44464":["5044","363da2657f929c1a59e06bb9c6f8e483275644914a25af9a077a2399f8c4c0c9",16,"concrete-saturated-standing","03-upper-harbour-pier-lapped-course",true,"box",""],"45960":["5049","718ccb0d111a94564b7b9a5fbfab25c3308e6ec1d3d63dce72a3609078dc7ac4",16,"concrete-saturated-standing","04-hill-terrace-pier-twin-collars",true,"box",""],"45959":["5049","bfdba9a846cd501193efd67a5cefa978c8ca04b0f8eb1c67b379c0ca5e1a047e",16,"concrete-saturated-standing","04-hill-terrace-pier-twin-collars",true,"box",""],"21493":["2617","f62e10208f249e2d002b0a948db6394796e639fe15a70579cc6d6385946fe5fb",16,"concrete-saturated-standing","05-square-column-paired-bearing",true,"box",""],"21494":["2617","143b84f96aed5ce721bfd4ce7d3dce1b42c3eb3d606c404d578fee650d064459",16,"concrete-saturated-standing","05-square-column-paired-bearing",true,"box",""],"21495":["2617","29684e84a564e84bb504b9fba4bec957f939bf5136dbd0c2d61e89114c220c38",16,"concrete-saturated-standing","05-square-column-paired-bearing",true,"box",""],"21496":["2617","75924a9ca43406460d37cdd4a75f3f0d12bd74b079bb284aeba57220220c3bad",16,"concrete-saturated-standing","05-square-column-paired-bearing",true,"box",""],"21497":["2617","fed2efd76addbb3432656b6bbc99c1168939a294151f56a3cde9e84b40b30784",16,"concrete-saturated-standing","05-square-column-paired-bearing",true,"box",""],"47432":["5052","b41f5e5853bd0213ffda973ab79a6871f6313cb0901206feec726e79fcbf3dcb",18,"opaque-worldspace-far","06-compact-gallery-ribbed-soffit",false,"box","slab"],"47470":["5052","23c879dabdfdbb968c13355a650fa59ad237e895ded5059eeb4def250388be98",18,"opaque-worldspace-far","06-compact-gallery-ribbed-soffit",false,"box","slab"],"47408":["5052","3f41e84f598a554e863f8858ddded3c9d6a1761e56e1326ae29a8fbacfa0179a",18,"opaque-worldspace-far","06-compact-gallery-ribbed-soffit",false,"box","slab"],"47451":["5052","556b5c6d43cea039ed17bf9b741bb4e9d15c25c3323009b6042789f9fdc847c2",18,"opaque-worldspace-far","06-compact-gallery-ribbed-soffit",false,"box","slab"],"47413":["5052","73be5dc91740f8ffa2537fdff17d73435b6b8cc8b7b370f5ebfaa802d4a7a920",18,"opaque-worldspace-far","06-compact-gallery-ribbed-soffit",false,"box","slab"],"47150":["5052","0c8037ff05f2606315fa70bf2e90d9195f90dddaee3ed7a7bfee6231f00b2faf",18,"opaque-worldspace-far","06-compact-gallery-ribbed-soffit",false,"box","slab"],"47129":["5052","76f0c67ed728f8278b306bdf81e446e03a3082a42109af5b4196ed38daba2502",18,"opaque-worldspace-far","06-compact-gallery-ribbed-soffit",false,"box","slab"],"46942":["5052","c9f0bf7e2ad3896fe1858d1eb72c3f8e3ef8287447035260a5c81415c81d24ab",18,"opaque-worldspace-far","06-compact-gallery-ribbed-soffit",false,"box","slab"],"47171":["5052","86861efcb293f23f42996d30af826969363e50e8d80287faf23f25ebc9b18562",18,"opaque-worldspace-far","06-compact-gallery-ribbed-soffit",false,"box","slab"],"46042":["5049","67a00075c20557b74b0af32cf67414ebd50886d63fb8f06615588d3a3e37ef03",18,"opaque-worldspace-far","06-compact-gallery-ribbed-soffit",false,"box","slab"],"46006":["5049","b6c9684cd3bf71d4353e9f8adca2bdc19f12d89ac720ec53a403aa3ca71ab975",18,"opaque-worldspace-far","06-compact-gallery-ribbed-soffit",false,"box","slab"],"46024":["5049","d732e2e9fccb352def84735f2dad0486ae8e7082dcf6ce1142a20a97b41b2733",18,"opaque-worldspace-far","06-compact-gallery-ribbed-soffit",false,"box","slab"],"47434":["5052","a9d14a1f8cd486682016e7cb293800c5a3fda4f3f433b8c36d62245b2d00e4d4",18,"opaque-worldspace-far","07-wide-gallery-edge-beam",false,"box","slab"],"47472":["5052","eb650f0b569f4b585fbdfc7b9e2a7a41deb7cbfd1be85cd64cb90eabf413d323",18,"opaque-worldspace-far","07-wide-gallery-edge-beam",false,"box","slab"],"47453":["5052","9d6fbfcf9640607ff34e5b4a04fb978203c31245d360bab77337a98483e50e72",18,"opaque-worldspace-far","07-wide-gallery-edge-beam",false,"box","slab"],"46944":["5052","c388c01574ffba6c6025bac3d3c20e5f17806dfa06faee52e95ec5748e81634d",18,"opaque-worldspace-far","07-wide-gallery-edge-beam",false,"box","slab"],"46923":["5052","555b5da49dafcf3b6e1883350726068135a114b2634bb73cc755287cad5535b0",18,"opaque-worldspace-far","07-wide-gallery-edge-beam",false,"box","slab"],"47131":["5052","03c656a3d235ccf011d1d7fb98464f331ed2f96f17725b9be1684267282f032b",18,"opaque-worldspace-far","07-wide-gallery-edge-beam",false,"box","slab"],"47152":["5052","aa7cfcc1dbf830861637f476bb735d9227aea0e1b65be170b86dec4a20bcbc31",18,"opaque-worldspace-far","07-wide-gallery-edge-beam",false,"box","slab"],"47173":["5052","4890867d43d11d36389508936658082429db6d75bf4ab3cb482a2f4ab3e32728",18,"opaque-worldspace-far","07-wide-gallery-edge-beam",false,"box","slab"],"47415":["5052","42843d9acf19f5830f03334a873503fbedfcc9599d774ee11ca28a79d34ee633",18,"opaque-worldspace-far","07-wide-gallery-edge-beam",false,"box","slab"],"44495":["5044","aa1374dee3980c59b5c03e1fdfcb00f79104439655aca9f4b58dcdbcfd04ae3e",18,"opaque-worldspace-far","07-wide-gallery-edge-beam",false,"box","slab"],"44491":["5044","e6f3e137022d98607afe1e0a87bcf8682ec19978f3867912dbeb12e31bad2d5f",18,"opaque-worldspace-far","07-wide-gallery-edge-beam",false,"box","slab"],"44533":["5044","fd3e963e5a1d2410eef9f1b41250d1e177fd33e5998efdd31c3919396d0b3208",18,"opaque-worldspace-far","07-wide-gallery-edge-beam",false,"box","slab"],"44514":["5044","e1087da54073f1ba4c5bb4915ee9655fbc5da3d0fc4d904fb71e7658afb9aebb",18,"opaque-worldspace-far","07-wide-gallery-edge-beam",false,"box","slab"],"44552":["5044","364880c62142d34083d5a1424a280cf5125172e46e7a37cbf8068bc3f488e192",18,"opaque-worldspace-far","07-wide-gallery-edge-beam",false,"box","slab"],"47471":["5052","e4aac1dd3b838a519452fe782ebf149d1765adbc02aeee906aa0622569c142a2",18,"opaque-worldspace-far","08-long-cantilever-gallery-ribs",false,"box","slab"],"47192":["5052","b2d9503e796394d9db93e1d6b463456f35ec5adfa54bcb57c1a66fb60628dd08",18,"opaque-worldspace-far","08-long-cantilever-gallery-ribs",false,"box","slab"],"47193":["5052","f43006b582e45340f54165daa239c2750a5ab6a4436890920d278347ce9711ce",18,"opaque-worldspace-far","08-long-cantilever-gallery-ribs",false,"box","slab"],"47452":["5052","37b8e1481e757dfea110128616ee33c6caed90a447f4152b6236f3b02ca4bb55",18,"opaque-worldspace-far","08-long-cantilever-gallery-ribs",false,"box","slab"],"44494":["5044","bf0998c7fe6e153c18ca647a8fa5aac1952710a7ac1d1bbc16764fbb19f78db8",18,"opaque-worldspace-far","08-long-cantilever-gallery-ribs",false,"box","slab"],"13531":["1444","02ba985cb804564db549ea4439117060826e67fdc91f8a1690726d21151df74c",18,"opaque-worldspace-far","09-apartment-deck-two-bay-coffers",false,"box","slab"],"13639":["1444","e353d3871d19317d87fc8bd4959582313de6c8d21cbba540f6e248abcdce0b00",18,"opaque-worldspace-far","09-apartment-deck-two-bay-coffers",false,"box","slab"],"13574":["1444","d4966273d152258119b4088d96c6265d546f331593a4b7886717eeca41dd76b6",18,"opaque-worldspace-far","09-apartment-deck-two-bay-coffers",false,"box","slab"],"13589":["1444","0a958532bd4d0525b44693ac92aa0e7d94a10e1b9f35427511f158fd764ef7f5",18,"opaque-worldspace-far","09-apartment-deck-two-bay-coffers",false,"box","slab"],"13546":["1444","fa123f76afdb6b15eda21950b0ebd9281ab1ae0dbf3fe375813c6538de914c0d",18,"opaque-worldspace-far","09-apartment-deck-two-bay-coffers",false,"box","slab"],"13677":["1444","7f5cb78b6338a03210b5fefe12cb9e8913034de2c6a61d2aa8e605e599d671ec",18,"opaque-worldspace-far","09-apartment-deck-two-bay-coffers",false,"box","slab"],"13559":["1444","b7b422133ba064ceae8c9ff7a55e14a40c76ebac093eaca352eb228489d11e69",18,"opaque-worldspace-far","09-apartment-deck-two-bay-coffers",false,"box","slab"],"13697":["1444","f86ec9d0a5b85e7d31142b2614bcd2592d06ce0b0513c466035f9761c939e72b",18,"opaque-worldspace-far","09-apartment-deck-two-bay-coffers",false,"box","slab"],"13657":["1444","a40ff8f9673cf25644878164d02f5d06066df584d382464406ee76e222431bcc",18,"opaque-worldspace-far","09-apartment-deck-two-bay-coffers",false,"box","slab"],"13603":["1444","babf5a89a5e9a9bc697d2e95867a15638930964ff35e00c0fa089899b80e1fcd",18,"opaque-worldspace-far","10-deep-terrace-transfer-grid",false,"box","slab"],"13716":["1444","52137b28fd87c634739afa4545d919f444e1ba0a0d0b6305a33a4ad8d1b44538",18,"opaque-worldspace-far","10-deep-terrace-transfer-grid",false,"box","slab"],"13588":["1444","0ef8b2f1aa96dfe10dd039e39ea45c840be26b23a020b539623841d54743676e",18,"opaque-worldspace-far","10-deep-terrace-transfer-grid",false,"box","slab"],"13619":["1444","29c7995183d624886b7232db18491adbcfc9cb4fe43895f3a407a0d179f2958a",19,"opaque-worldspace-far","11-steel-deck-inset-channel",false,"box","slab"],"327":["56","c8f8c67052cc96f4a6ecd2db2869f4e4499601ab94b117d040a04416bde85863",18,"opaque-worldspace-far","13-broad-bearing-transfer-platform",false,"box","slab"],"22493":["2681","b9353f7251bae30b8ef80dc2cb9642cd2899d0821bb092dbde700dc4fe65c53b",16,"concrete-saturated-standing","13-broad-bearing-transfer-platform",false,"box",""],"21501":["2617","a5913c01d1670cd349ef0ef1aab7ac565847962efe0110b89fa83048813a0f24",18,"opaque-worldspace-far","14-long-transfer-deck-continuous-web",false,"box","slab"]};
function known(s:Source):boolean {
 const expected=ALLOWED[s.piece];
 return !!expected&&JSON.stringify(expected)===JSON.stringify([s.sourceGroup,s.nativeHash,s.paint.as,s.phase,s.design,s.preserveBottom,s.sourceShape,s.sourceKind])
    &&([18,19,38].includes(s.paint.as)?s.phase==='opaque-worldspace-far':s.paint.as===16&&s.phase==='concrete-saturated-standing'&&s.half[1]!*2>=0.8-1e-6);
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

export class H15OpaquePilot {
  private readonly byCell = new Map<CellId,Entry[]>();
  readonly held:{piece:string;cell:CellId;reason:string}[]=[];
  /** Data is only loaded when the caller explicitly opts in, on desktop.
   * Stale source or mismatched whole-cell local bytes fail closed. */
  constructor(private readonly cells:Cells,data:PilotData){
    if(data.format!=='nd2-v31-h15-source-opaque-proof-v1'||data.sourcePin!=='43c4aa16b63fff490a1ce5b805fa2e0a1005720e'||data.cells.length>79||new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)throw Error('Unsupported art format');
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
