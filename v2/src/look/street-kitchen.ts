// The congee shop's back bench sits over the existing stock cupboard.
// Coordinates here run from the rear tiles toward the serving counter.
import { Geo, NX, NY, NZ, PX, PY, S, V3 } from './geo';

const SAGE=0x326652, IRON=0x353937, RICE=0xe1ce9a, INDIGO=0x225078, BRICK=0x9c2d21;
const TIN=0xa9a699, GOLD=0xc29151, WINE=0x6e281f, BROWN=0x774229, SEA=0x5a9186;
const ink=NX|NY|NZ|PX|PY;
const side=[-1,1];

function bench(g:Geo,slim:boolean) {
  g.hex(0x463426).surf(S.timber).box(7.13,.827,.072,0,.444,.668,NZ);
  g.hex(TIN).surf(S.bareMetal).box(7.13,.047,.732,0,.884,.37,NZ);
  g.hex(SAGE).surf(S.tile).box(7.16,.084,.082,0,.936,.113,NZ);
  for(let i=0;i<12;i++){
    const x=(i-5.5)*.588;
    g.hex([0x4c6651,SAGE,0x295848,0x355c49][i%4]).surf(S.paintedMetal)
      .box(.565,.721,.029,x,.47,.712,NZ);
    g.hex(0x2e473b).box(.48,.536,.012,x,.46,.733,NZ);
    g.hex(i%3===1?0x39634d:0x446855).box(.437,.502,.009,x,.46,.742,NZ);
    const u=x+(i%2?.188:-.188);
    g.hex(GOLD).surf(S.gold).box(.032,.146,.053,u,.669,.753,NZ);
    if(!slim)for(let t=0;t<3;t++)
      g.hex(IRON).surf(S.bareMetal).box(.241,.013,.01,x,.287+t*.043,.751,ink);
  }
}

// Pressure urn over a pilot flame, iced steel tray and long flue.
function stove(g:Geo,slim:boolean) {
  g.at(-2.224,.91,.386);
  const n=slim?12:18;
  g.hex(IRON).surf(S.bareMetal).box(2.26,.148,.604,0,.074,0,NY);
  for(const sign of side){
    g.hex(0x272824).cyl(.231,.207,.067,n,sign*.538,.147,0);
    g.color(.323,1.024,1.611).surf(S.emissive).cyl(.18,.158,.027,n,sign*.538,.207,0);
    for(const d of side)g.hex(IRON).surf(S.bareMetal).box(.039,.096,.415,sign*.538+d*.14,.201,0);
    g.hex(BRICK).surf(S.paintedMetal).cyl(.045,.059,.082,9,sign*.194,.077,.287,'z');
    g.hex(RICE).box(.015,.054,.018,sign*.194,.087,.37);
  }
  g.at(-.538,.236,0);
  g.hex(0x9e663d).surf(S.bareMetal).lathe([
    [.127,0],[.217,.034],[.266,.088],[.274,.576],[.231,.638],[.151,.664],[.151,.694],[0,.694],
  ],n);
  for(const h of [.128,.489])
    g.hex(GOLD).surf(S.gold).cyl(.279,.279,.031,n,0,h,0,'y',false);
  g.hex(IRON).surf(S.bareMetal).cyl(.083,.076,.52,n,0,.655,0);
  g.hex(GOLD).tube([V3(.113,.23,.17),V3(.226,.212,.262),V3(.262,.191,.267),
    V3(.308,.121,.266),V3(.308,.068,.267)],.026,6);
  g.hex(IRON).cyl(.053,.043,.132,7,.193,.214,.235);
  g.hex(BRICK).surf(S.paintedMetal).box(.143,.032,.044,.193,.346,.235);
  g.hex(IRON).surf(S.paintedMetal).cyl(.113,.103,.049,n,0,.382,.243,'z');
  g.hex(RICE).surf(S.tile).cyl(.091,.091,.009,n,0,.382,.292,'z');
  for(let i=-2;i<=2;i++)g.at(0,.382,.303,0,0,i*.632).hex(IRON).box(.009,.018,.004,0,.064,0,ink).pop();
  g.at(0,.382,.306,0,0,.713).hex(BRICK).box(.009,.065,.007,0,.021,0,ink).pop();
  g.pop();
  g.at(.538,.227,0);
  g.hex(0x594f43).surf(S.bareMetal).lathe([
    [0,0],[.157,0],[.243,.034],[.258,.335],[.269,.347],[.269,.386],[.247,.388],[.231,.321],[.1,.24],[0,.24],
  ],n);
  g.hex(0x9a5b26).surf(S.lacquer).cyl(.239,.239,.009,n,0,.334);
  for(const d of side)g.hex(IRON).surf(S.bareMetal).tube([
    V3(d*.234,.307,-.103),V3(d*.364,.306,-.102),V3(d*.388,.307,0),
    V3(d*.366,.307,.109),V3(d*.236,.307,.123)],.019,5);
  const p=slim?6:11;
  for(let i=0;i<p;i++){
    const a=i*2.399,r=.053+i*.011;
    g.hex(i%3===2?SAGE:0xf4cd76).surf(S.tile).sphere(.036,r*Math.cos(a),.344,r*Math.sin(a),5,3,.61);
  }
  g.hex(BROWN).surf(S.timber).tube([V3(.122,.32,-.147),V3(.292,.668,-.2)],.019,5,true);
  g.pop();
  // A narrow folded metal hood keeps the whole walkway open.
  g.hex(IRON).surf(S.bareMetal).box(2.434,.185,.701,0,1.242,0,NY);
  g.hex(0x77827c).box(2.302,.386,.582,0,1.484,-.04);
  g.hex(SAGE).surf(S.paintedMetal).box(2.297,.382,.537,0,1.496,-.027);
  for(const sign of side) {
    g.hex(0x4b5651).surf(S.bareMetal).box(.562,.771,.393,.636*sign,1.967,-.099);
    for(const y of [1.714,2.089,2.27])g.hex(TIN).box(.596,.045,.434,.636*sign,y,-.099);
    g.hex(0x32302d).box(.947,.232,.04,.542*sign,1.469,.244,NZ);
    for(let i=0;i<5;i++)g.hex(0xa99779).box(.902,.022,.051,.54*sign,1.394+i*.041,.269,NZ);
  }
  g.hex(BRICK).surf(S.paintedMetal).box(2.453,.047,.723,0,1.197,0);
  g.color(2.164,1.566,.724).surf(S.emissive).box(1.819,.048,.071,0,1.139,.247);
  g.pop();
}

function lightwell(g:Geo,slim:boolean) {
  g.at(.281,1.269,.105);
  g.hex(SAGE).surf(S.paintedMetal).box(2.415,1.564,.094,0,.78,.041,NZ);
  for(let i=-2;i<=2;i++){
    const x=i*.461;
    g.color(.582+i*.059,.814+i*.041,.726+i*.052).surf(S.emissive)
      .box(.392,1.402,.031,x,.78,.106,NZ);
    if(i%3===1||i<0)for(let j=0;j<5;j++)
      g.hex(0xaf9f75).surf(S.timber).at(x,1.422-j*.079,.129,0,.342).box(.428,.042,.066).pop();
    g.hex(0xa77a4f).surf(S.bareMetal).box(.023,1.391,.027,x,.781,.134,NZ);
    if(!slim)for(let j=0;j<4;j++)
      g.hex(0xffe6b2).surf(S.lacquer).box(.008,1.329,.013,x+(j-1.42)*.101,.779,.128,ink);
  }
  for (const y of [0,.59,1.003,1.56]) g.hex(SAGE).surf(S.paintedMetal).box(2.47,.062,.159,0,y,.071,NZ);
  g.hex(GOLD).surf(S.gold).box(2.512,.023,.177,0,-.044,.071,NZ);
  g.pop();
  // Sink, rolled rim and pipe from the side of the stove.
  g.hex(IRON).surf(S.bareMetal).box(1.263,.023,.527,.344,.921,.411,NZ);
  g.hex(0x516260).box(1.178,.014,.421,.344,.94,.411,NY);
  for (const d of side) {
    g.hex(TIN).box(1.211,.072,.045,.344,.95,.408+d*.244);
    g.box(.047,.069,.516,.344+d*.61,.95,.408);
    g.hex(GOLD).surf(S.gold).cyl(.044,.044,.116,7,.344+d*.266,.955,.165);
    g.hex(d<0?BRICK:INDIGO).surf(S.paintedMetal).box(.133,.042,.041,.344+d*.266,1.073,.165);
  }
  g.hex(TIN).surf(S.bareMetal).tube([V3(.344,.973,.161),V3(.344,1.267,.161),V3(.344,1.32,.224),
    V3(.344,1.333,.36),V3(.344,1.297,.402),V3(.344,1.232,.402)],.025,7);
}

function drying(g:Geo,slim:boolean) {
  // Loose strands gathered into small portions over two bamboo rods.
  const n=slim?5:8;
  g.at(2.526,2.498,.349);
  g.hex(0x33382f).surf(S.timber).box(1.761,1.59,.124,0,-.389,-.205,NZ);
  for(let i=0;i<8;i++)g.hex(i%2?0x68442d:0x6e4933).box(.183,1.453,.036,-.697+i*.199,-.391,-.122,NZ);
  g.hex(BROWN).surf(S.timber).box(1.854,.105,.489,0,.368,-.042);
  for(const d of side) {
    g.hex(IRON).surf(S.bareMetal).box(.073,.668,.081,d*.785,.097,.15);
    g.hex(GOLD).box(.118,.131,.114,d*.785,.025,.138);
  }
  g.hex(0xb08149).surf(S.timber).cyl(.029,.029,1.725,8,-.862,.017,.142,'x');
  for(let b=0;b<5;b++) {
    const x=(b-2)*.31, length=.677+.067*Math.sin(b*1.714);
    for(let j=0;j<n;j++) {
      const u=x+.025*(j-(n-1)/2), dy=length+.039*Math.cos(j*4.1);
      g.hex(j%2?0xf1c16c:0xe3bf7b).surf(S.cloth).tube([
        V3(u, -dy+.033,.092),V3(u-.002,.006,.108),V3(u,.064,.129),V3(u,.063,.169),
        V3(u,.012,.184),V3(u+.006,-.341,.164),V3(u+.016*Math.cos(j),-dy,.184),
      ],slim?.013:.011,4);
    }
    g.hex([BRICK,RICE,BRICK,BRICK,RICE][b]).surf(S.paper).box(.028*n,.086,.117,x,-.359,.154,NZ);
  }
  g.pop();
}

function crocks(g:Geo,slim:boolean) {
  for(const [i,x] of [1.665,1.982,2.348,2.716,3.051].entries()){
    const y=.911, z=i%2?.365:.398, h=.252+(i%3)*.051,c=[BRICK,INDIGO,0x81542b,SAGE,0x733229][i];
    g.hex(c).surf(S.lacquer).lathe([[.086,0],[.132,.031],[.153,h*.717],[.146,h*.87],[.1,h],[.073,h]],slim?7:10,x,y,z);
    g.hex(0x9c6e4a).surf(S.timber).cyl(.109,.113,.037,8,x,y+h,z);
    g.hex(RICE).surf(S.paper).box(.117,.099,.034,x,y+h*.672,z+.139,NZ);
    g.hex(BRICK).box(.048,.073,.014,x,y+h*.672,z+.162,ink);
  }
  for(const x of [-.716,1.259]) for(let i=0;i<4;i++) {
    const y=.914+i*.069;
    g.hex(RICE).surf(S.tile).lathe([[.074,0],[.139,.069],[.142,.095],[.13,.097],[.111,.065],[.074,.033],[0,.033]],
      slim?8:12,x,y,.431);
    g.hex(INDIGO).cyl(.143,.143,.016,slim?8:12,x,y+.072,.431,'y',false);
  }
}

export function kitchen(g:Geo, depth:number, slim:boolean) {
  g.at(0,0,.18-depth);
  bench(g,slim);
  stove(g,slim);
  lightwell(g,slim);
  drying(g,slim);
  crocks(g,slim);
  for (const y of [1.152,2.956])g.hex(BRICK).surf(S.tile).box(7.236,.075,.074,0,y,.065,NZ);
  g.pop();
}

/** The enamel board faces the return aisle. The three signs are pinned
 * to the same local face as the chipped frame and order slips. */
export function kitchenEnds(g:Geo, width:number, depth:number, recess:number, slim:boolean,
  print:(id:string,x:number,y:number,z:number,yaw:number,height:number)=>void) {
  const sideX=width*.5-.18, z=-(depth-.74+recess)*.5;
  const w=Math.min(1.99,depth-1.116-recess);
  g.at(-sideX,1.952,z,Math.PI/2);
  g.hex(WINE).surf(S.timber).box(w,1.294,.061,0,0,.03,NZ);
  g.hex(0xefc889).surf(S.paintedMetal).box(w-.06,1.236,.018,0,0,.067,NZ);
  g.hex(SAGE).box(w-.108,1.182,.019,0,0,.083,NZ);
  for(const sign of side){
    g.hex(GOLD).surf(S.gold).box(w+.032,.057,.069,0,.628*sign,.076,NZ);
    g.hex(IRON).surf(S.bareMetal).box(.072,.103,.031,sign*w*.425,.619,.105,NZ);
  }
  g.pop();
  for(const [i,id] of ['soup','wonton','tea'].entries())
    print(id,-sideX+.119,1.95,z-(i-1)*(w-.126)/3,Math.PI/2,i===2?.34:.974);

  // Brass supply riser, dishcloth hooks and a set of stained tickets
  // pressed under a spring rail. Nothing hangs over the second doorway.
  g.at(sideX,0,z,-Math.PI/2);
  const edge=w*.5;
  g.hex(GOLD).surf(S.bareMetal).tube([V3(edge,.04,.05),V3(edge,2.338,.05),
    V3(edge-.073,2.431,.05),V3(-edge+.07,2.431,.05),V3(-edge,2.51,.05),V3(-edge,3.214,.05)],.029,6);
  for(const h of [.372,.892,1.37,2.216]) g.hex(IRON).box(.088,.063,.098,edge,h,.038,NZ);
  g.hex(BROWN).surf(S.timber).box(w-.264,.361,.068,-.032,2.089,.03,NZ);
  g.hex(SAGE).surf(S.paintedMetal).box(w-.236,.079,.078,-.032,2.183,.095,NZ);
  const n=Math.floor((w-.245)/.157);
  for(let i=0;i<n;i++){
    const x=(i-(n-1)*.5)*.151-.041,h=.24+.134*(.5+.5*Math.sin(i*15.763));
    g.at(x,2.132,.091,0,0,.104*Math.sin(i*13.317));
    g.hex([RICE,0xeee1bb,0xcf9f79,0xdbc99c][i%4]).surf(S.paper).box(.142,h,.018,0,-h*.5,0,NZ);
    g.hex(BRICK).box(.081,.021,.007,0,-.057,.011,ink);
    g.hex(i%3?IRON:GOLD).surf(S.bareMetal).box(.051,.086,.037,0,.017,.036,NZ);
    for(let l=0;l<(slim?2:5);l++)g.hex(BROWN).surf(S.paper).box(l===2?.046:.084,.009,.006,-.008,-.103-.022*l,.012,ink);
    g.pop();
  }
  g.hex(IRON).surf(S.bareMetal).box(w-.23,.061,.072,-.028,1.582,.071,NZ);
  for(const d of side) {
    const x=d*w*.235;
    g.hex(GOLD).surf(S.gold).box(.074,.094,.061,x,1.562,.096,NZ);
    const h=d<0?.747:.658;
    for(const t of [0,1])g.hex(t?RICE:d===1?INDIGO:BRICK).surf(S.cloth).grid(slim?6:10,t?1:4,(u,v,p)=>{
      const k=t?.827+v*.051:v, a=Math.sin(4*Math.PI*u+k);
      p.set(x+(u-.5)*(.103+k*.194),1.547-k*h-.009*a,.093+.025*a+.014*k+t*.007);
    },.237,t?.031:h,true);
  }
  g.pop();
}
