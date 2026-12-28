// Stocked treatment-room shelves. Visual substitutions only: keep the Look bounds and room data.
import type { Paint, Shape } from '../../../look/parts/shape';
import { between, least, plain, turned, type Dice, type RGB } from '../../../look/things/make';
import type { Made } from './room';

const porcelain=plain([.58,.58,.49],{wet:.38});
const iron=plain([.15,.18,.17],{metal:.52,wet:.37});
const enamel=plain([.23,.37,.31],{wet:.36});
const back=plain([.115,.196,.168],{wet:.24});
const label=plain([.51,.44,.29],{wet:.21});
const paper=plain([.56,.56,.43],{wet:.15});
const brass=plain([.43,.30,.14],{metal:.44,wet:.34});
const inks=[plain([.25,.071,.04]),plain([.06,.13,.19]),plain([.10,.19,.124])];
const jars: readonly RGB[]=[[.27,.113,.046],[.13,.29,.20],[.29,.23,.10],[.15,.24,.27]];

function stock(s:Shape,r:Dice,w:number,h:number,small:boolean,variant:number){
  const edge=w*.5;
  const rows=h>.9?3:2;
  s.box([-edge,0,-.179],[edge,h,-.146],back);
  s.box([-edge,h-.037,-.15],[edge,h,.169],enamel,{bevel:small?0:.006});
  for(const k of [-1,1]){
    const a=k===1?edge-.038:-edge;
    s.box([a,0,-.15],[a+.038,h,.165],enamel);
    for(const y of [.077,h-.118]) s.box([a+.008,y,.165],[a+.032,y+.029,.171],iron,{skip:'z'});
  }
  const gap=(h-.095)/rows;
  for(let row=0;row<rows;row++){
    const y=.025+row*gap;
    s.box([-edge+.027,y,-.149],[edge-.027,y+.038,.164],enamel);
    s.box([-edge+.028,y+.004,.164],[edge-.028,y+.021,.174],iron,{skip:'z'});
    const count=w>1.2?6:5, pitch=(w-.13)/count;
    for(let i=0;i<count;i++){
      const cx=-edge+.065+(i+.5)*pitch, yy=y+.038, depth=between(r,-.005,.036);
      const pick=(row*3+i+variant)%7;
      if(pick<3){
        const q=between(r,.042,.06), tall=between(r,.128,.185), pc=plain(jars[(row+i+variant)%jars.length]!,{wet:.6});
        turned(s,[cx,yy,depth],[[q*.80,0],[q,.017],[q,tall*.66],[q*.67,tall*.83],[q*.66,tall*.91]],pc,small?6:10);
        turned(s,[cx,yy,depth],[[q*.70,tall*.87],[q*.75,tall*.92],[q*.75,tall],[0,tall]],pick===0?porcelain:brass,small?6:10);
        s.box([cx-q*.43,yy+tall*.27,depth+q*.95],[cx+q*.43,yy+tall*.52,depth+q+.005],label,{skip:'z'});
        if(!small) for(let zz=0;zz<2;zz++) s.box([cx-q*.29,yy+tall*.31+zz*.015,depth+q+.005],[cx+q*.25,yy+tall*.33+zz*.015,depth+q+.006],inks[pick]!,{skip:'z'});
      } else if(pick<6){
        const a=pitch*.36,z=depth+.096, stack=pick===5?3:2;
        for(let j=0;j<stack;j++){
          const y0=yy+.035*j, k=j%2?.013:0;
          s.box([cx-a+k,y0,-.087],[cx+a,y0+.031,z],j%2?paper:porcelain,{bevel:small?0:.004});
          s.box([cx-a+.032,y0+.005,z],[cx+a-.022,y0+.018,z+.002],inks[(i+variant)%3]!,{skip:'z'});
        }
      } else {
        const a=pitch*.39;
        s.box([cx-a,yy,-.08],[cx+a,yy+.105,.108],enamel,{bevel:small?0:.005});
        s.box([cx-a-.004,yy+.1,-.09],[cx+a+.004,yy+.126,.115],iron);
        s.box([cx-.028,yy+.035,.108],[cx+.028,yy+.067,.113],label,{skip:'z'});
      }
    }
  }
}

export function refitClinicShelves(m:Made):Made{
  const variant = m.line.id==='rope-burn'?0:m.line.id==='black-eyes'?3:-1;
  if(variant<0)return m;
  return {...m,pieces:m.pieces.map((p,i)=>{
    if((i!==12&&i!==14)||p.it.name!=='full shelves')return p;
    return {...p,it:{...p.it,draw(s,r,[w,,h]){stock(s,r,w,h,least(s)>0,variant);}}};
  })};
}
