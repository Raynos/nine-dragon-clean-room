// Red binding and gold braid for the theatre. The table has a folded
// quilt across the front and a standing pattern card clipped in its back.
import type { Solid } from '../../core/place';
import type { Paint, Shape } from '../../look/parts/shape';
import { ALONG, spot } from '../../look/street/where';

const brass: Paint={scan:'plain',tint:[.766,.452,.181],metal:.65,wet:.51};
const iron: Paint={scan:'metal-flaking',tint:[.262,.356,.35],wet:.56};
const card: Paint={scan:'wood-planks',tint:[1.23,.935,.695],grime:.37};
const red: Paint={scan:'plain',tint:[.667,.027,.031],grime:.2};
const chalk: Paint={scan:'plain',tint:[.972,.819,.514]};
const winding={s:-.422,q:.457,r:.07,h:.67};
const back=.41, top=.821, height=.874, half=.473, deep=.111;
type Counter = { s:number; q:number };

export function binding(table: Counter):Solid[] {
  const [x,y,z]=spot(table.s,table.q-back,top+height/2), t=ALONG.turn*Math.PI/360;
  const {s,q,r,h}=winding, [u,v,w]=spot(table.s+s,table.q+q,top+h/2);
  const rot={x:0,y:Math.sin(t),z:0,w:Math.cos(t)};
  return [
    {x,y,z,hx:half,hy:height/2,hz:deep,rot,tone:'wall'},
    {x:u,y:v,z:w,hx:r,hy:h/2,hz:r,rot,tone:'wall'},
  ];
}

export function tapes(s:Shape,table: Counter) {
  // A spare bolt turns on a table pin, with the red end caught by a
  // brass clip. Leave a finger between the shoe and the folded quilt.
  const {s:x,q,r,h}=winding;
  s.at(spot(table.s+x,table.q+q,top),ALONG.turn,()=>{
    s.box([-r,0,-r],[r,.024,r],brass);
    s.tube([[0,.024,0],[0,h,0]],.017,iron,8,true);
    s.tube([[0,.052,0],[0,.601,0]],.052,chalk,10);
    for(const y of [.042,.61])s.tube([[0,y-.01,0],[0,y+.01,0]],r,brass,12,true);
    s.tube([[0,.383,0],[0,.548,0]],.055,red,10,true);
    s.box([-.016,.344,.051],[.012,.545,.057],red);
    s.box([-.021,.399,.055],[.016,.411,.066],brass);
  });
  s.at(spot(table.s,table.q-back,top),ALONG.turn,()=>{
    s.box([-half,.02,-.086],[half,.723,-.044],card);
    s.box([-half,.013,-.1],[half,.065,.092],iron);
    for(const e of [-1,1]){
      const x=e*(half-.034);
      s.box([x-.032,0,-deep],[x+.032,.038,deep],brass);
      s.box([x-.021,.035,-.079],[x+.021,height,.033],iron);
      s.tube([[x,.766,.032],[x,.766,.079]],.03,brass,7,true);
    }
    s.tube([[-half,.766,0],[half,.766,0]],.013,brass,7,true);
    for(const side of [-1,1]){
      const x=side*.206, cloth=side<0?red:chalk;
      for(const j of [-1,1]){
        const u=x+.111*j;
        s.tube([[u-.009,.766,0],[u+.009,.766,0]],.108,brass,10,true);
      }
      s.tube([[x-.105,.766,0],[x+.105,.766,0]],.082,cloth,12);
      s.box([x-.1,.112,.072],[x+.1,.768,.082],cloth);
      for(const w of [-.068,.068])s.box([x+w-.006,.124,.082],[x+w+.006,.755,.084],side<0?chalk:red);
      s.tube([[x-.106,.115,.072],[x+.106,.115,.072]],.024,cloth,8,true);
      for(let i=0;i<3;i++){
        const y=.261+i*.138;
        s.tube([[x-.032,y,.084],[x+.02,y+.037,.086]],.007,brass,4);
        s.tube([[x+.02,y+.037,.086],[x+.02,y+.037,.1]],.014,side<0?chalk:red,6,true);
      }
    }
  });
}
