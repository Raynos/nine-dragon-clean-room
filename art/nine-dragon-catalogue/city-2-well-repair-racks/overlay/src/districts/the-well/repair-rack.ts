// Visual-only replacement for five explicitly mounted CRT racks in The Well.
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { between, least, plain, type Dice, type RGB } from '../../look/things/make';
import type { Made } from '../../zone/rooms/open/room';

const rooms = new Set(['well -174.37', 'well -106.881', 'well -163.119 -33', 'well -52.758 0']);
const steel = plain([.10,.15,.16], { metal:.42, wet:.39 });
const worn = plain([.25,.29,.27], { metal:.45, wet:.32 });
const shelf = plain([.30,.20,.126], { wet:.19 });
const backing = plain([.025,.032,.030], { wet:.38 });
const foot = plain([.052,.055,.049], { wet:.35 });
const black = plain([.09,.10,.10], { wet:.46 });
const shells: readonly RGB[] = [[.36,.29,.18],[.14,.19,.19],[.30,.08,.058],[.33,.32,.24],[.20,.22,.25]];
const glass: readonly RGB[] = [[.18,.39,.33],[.15,.27,.42],[.23,.31,.26]];

function set(s:Shape, x:number, y:number, w:number, form:number, on:boolean, small:boolean) {
  const h=w*(form%2?.77:.70), aw=w*.50, z=.105;
  const tint = shells[form%shells.length]!;
  const casePaint = plain(tint,{ wet:.52 });
  const side = plain(tint.map(v=>v*.71) as unknown as RGB,{wet:.30});
  const face = plain([tint[0]*.70+.018,tint[1]*.70+.018,tint[2]*.70+.018],{wet:.56});
  const chamfer = (cx:number,cy:number,a:number,b:number,k:number,depth:number):V3[] => [
    [cx-a+k,cy-b,depth],[cx+a-k,cy-b,depth],[cx+a,cy-b+k,depth],[cx+a,cy+b-k,depth],
    [cx+a-k,cy+b,depth],[cx-a+k,cy+b,depth],[cx-a,cy+b-k,depth],[cx-a,cy-b+k,depth]
  ];
  const cy=y+h*.53, bh=h*.5, ch=w*.060;
  const loops=[
    chamfer(x,cy+h*.045,aw*.68,bh*.76,ch*.75,z-w*.65),
    chamfer(x,cy,aw,bh,ch,z-w*.12),
    chamfer(x,cy,aw*.975,bh*.975,ch,z),
  ];
  const sx=x-w*.082, sy=cy+h*.018, sw=w*.329, sh=h*.402;
  const rim=chamfer(sx,sy,sw,sh,w*.066,z+.004);
  const trim=chamfer(sx,sy,sw*.902,sh*.883,w*.056,z+.009);
  const inner=chamfer(sx,sy,sw*.82,sh*.81,w*.052,z+.012);
  const lip=chamfer(sx,sy,sw*.72,sh*.72,w*.041,z+.020);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    for(let k=0;k<loops.length-1;k++) s.quad(loops[k]![i]!,loops[k]![j]!,loops[k+1]![j]!,loops[k+1]![i]!,k?casePaint:side);
    s.quad(loops[2]![i]!,loops[2]![j]!,rim[j]!,rim[i]!,face);
    s.quad(rim[i]!,rim[j]!,trim[j]!,trim[i]!,black);
    s.quad(trim[i]!,trim[j]!,inner[j]!,inner[i]!,worn);
  }
  const tone=on?glass[form%glass.length]!:([.038,.061,.062] as const);
  const tube=plain(tone,{wet:.9,glow:on?.28:0});
  const field=plain(tone.map(v=>v*.74) as unknown as RGB,{wet:.74,glow:on?.12:0});
  for(let i=0;i<8;i++){const j=(i+1)%8;s.quad(inner[i]!,inner[j]!,lip[j]!,lip[i]!,i>=4&&i<=6?tube:field);}
  s.quad(lip[0]!,lip[1]!,lip[2]!,lip[7]!,field);
  s.quad(lip[7]!,lip[2]!,lip[3]!,lip[6]!,tube);
  s.quad(lip[6]!,lip[3]!,lip[4]!,lip[5]!,tube);
  const box = (a:number,b:number,c:number,d:number,e:number,f:number,p:Paint) =>
    s.box([x+a*w,y+b*h,z+c],[x+d*w,y+e*h,z+f],p,{skip:'z'});
  for(let i=0;i<(small?3:6);i++){
    const f=.13+i*(small?.075:.036);
    box(.283,f,.004,.438,f+.016,.010,backing);
  }
  box(.31,.55,.004,.417,.65,.017,worn);
  box(.328,.57,.018,.402,.63,.023,backing);
  box(.313,.74,.004,.406,.81,.013,casePaint);
  if(on){
    const t=plain([.64,.69,.35],{glow:.48,wet:.3});
    box(.365,.85,.004,.400,.87,.009,t);
    // Three broad, flat bars read as an old test signal; no real display or emissive light entity.
    for(let i=0;i<3;i++) box(-.25+i*.112,.43,.021,-.198+i*.112,.59,.025,plain(glass[(form+i)%glass.length]!,{glow:.27,wet:.5}));
  }
  for(const k of [-1,1]) {
    const u=x+k*w*.30;
    s.box([u-w*.09,y,-.104],[u+w*.09,y+h*.078,.016],foot);
  }
  // Plain rear cover, intentionally behind the depth of the inspection glass.
  const back=loops[0]!;
  s.quad(back[7]!,back[2]!,back[1]!,back[0]!,side);
  s.quad(back[6]!,back[3]!,back[2]!,back[7]!,side);
  s.quad(back[5]!,back[4]!,back[3]!,back[6]!,side);
  s.box([x-aw*.22,cy-bh*.30,z-w*.65-.004],[x+aw*.22,cy+bh*.31,z-w*.65+.010],side);
}

function drawRack(s:Shape,r:Dice,width:number,high:number) {
  const w=width*.5, small=least(s)>0;
  const count=Math.max(1,Math.floor((high-.1)/.52));
  for(const k of [-1,1]){
    const x=k*(w-.029);
    s.box([x-.029,0,-.228],[x+.029,high,.216],steel,{skip:'y'});
    if(!small) for(let i=0;i<Math.floor(high/.13);i++){
      const y=.08+i*.13; s.box([x-.008,y,.216],[x+.008,y+.027,.219],backing,{skip:'z'});
    }
  }
  for(let row=0;row<count;row++){
    const y=.103+row*.52;
    s.box([-w,y-.033,-.222],[w,y,.214],shelf);
    s.box([-w,y-.033,.214],[w,y-.016,.223],steel);
    s.box([-w+.032,y-.017,.223],[w-.032,y-.012,.226],worn,{skip:'z'});
    const groups=Math.max(2,Math.floor((width-.11)/.43)), cell=(width-.11)/groups;
    for(let n=0;n<groups;n++){
      // Deliberate negative space: a single bay per long shelf is used for parts rather than a screen.
      const x=-w+.055+cell*(n+.5);
      if(groups>4&&n===(row%2?1:groups-2)){
        s.box([x-cell*.28,y,-.18],[x+cell*.28,y+.092,.106],steel);
        for(let j=0;j<3;j++) s.box([x-.063+j*.043,y+.092,-.062],[x-.031+j*.043,y+.112,.043],worn);
        continue;
      }
      const size=Math.min(.482,cell*between(r,.82,.91)), form=(n+row*3+Math.floor(r()*4))%5;
      set(s,x,y,size,form,(row===0&&n===1)||(row===1&&n===groups-1),small);
    }
  }
}

export function refitRepairRacks(made:Made):Made {
  if(made.line.kind!=='repair'||!rooms.has(made.line.id)) return made;
  return { ...made, pieces: made.pieces.map(p=>p.it.name==='shelves of televisions'
    ? { ...p, it:{...p.it,draw(s,r,[width,,height]){drawRack(s,r,width,height);}} }
    : p) };
}
