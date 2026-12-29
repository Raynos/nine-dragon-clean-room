// The stair tower's roof bridge and the back of the small house.
import type { Solid } from '../../core/place';
import type { Paint, Shape } from '../../look/parts/shape';

export const left = 11.03, right = left + 1.75, head = 2.64;
const rust: Paint={scan:'metal-flaking',tint:[.67,.23,.124],wet:.6,grime:.72};
const gold: Paint={scan:'plain',tint:[.82,.541,.208],metal:.62,wet:.72};
const pale: Paint={scan:'plain',tint:[.9,.742,.468],grime:.34};
const seal: Paint={scan:'plain',tint:[.516,.044,.018],grime:.31};
const dark: Paint={scan:'metal-green',tint:[.529,.667,.521],wet:.63,grime:.7};

export function threshold(full:Solid):Solid[]{
  // Carry the original heading and the two ends through to both jambs.
  const q=full.rot!, c=1-2*q.y*q.y, s=-2*q.w*q.y;
  function part(a:number,b:number):Solid{
    const d=.5*(a+b)-full.hx;
    return {...full,x:full.x+c*d,z:full.z+s*d,hx:.5*(b-a)};
  }
  const top=full.y+full.hy, bottom=full.y-full.hy+2+head;
  const lintel=part(left,right);
  return [part(0,left),part(right,2*full.hx),{...lintel,y:(top+bottom)/2,hy:(top-bottom)/2}];
}

// A tin return on each side, one red half-ticket facing each approach.
// The horizontal pipes all finish inside the frame.
export function through(w:Shape,long:number,iron:Paint,sheets:readonly Paint[]) {
  const wide=long/12;
  for(let i=0;i<12;i++){
    const x=i*wide, high=3.25+((i*37+11)%97)/194;
    w.box([x+.01,i>=10?head:.03,-.025],[x+wide-.01,high,.025],sheets[i*3%sheets.length]!,{shift:i});
  }
  for(const z of [-.08,.08]){
    for(let i=0;i<=12;i+=2)w.tube([[i*wide,0,z],[i*wide,3.55,z]],.035,iron,6);
    for(const y of [.5,1.75,3]){
      w.tube([[0,y,z],[y<head?left-.05:long,y,z]],.025,iron,6);
      if(y<head)w.tube([[right+.04,y,z],[long,y,z]],.025,iron,6);
    }
  }
  w.box([right,0,-.045],[long,head,.045],dark);
  w.box([10*wide-.025,0,-.06],[left,head,.06],dark);
  w.box([left-.107,head,-.113],[right+.108,head+.12,.113],rust,{bevel:.014});
  for(const side of [-1,1]){
    const a=side<0?left-.119:right;
    w.box([a,0,-.102],[a+.119,head,.102],rust,{bevel:.012});
    w.box([a,.025,-.109],[a+.119,.29,.109],iron);
    for(const y of [.203,.83,1.58,2.434])w.tube([[a+.06,y,-.115],[a+.06,y,.115]],.021,gold,6,true);
    w.at([.5*(left+right),0,.115*side],side===1?0:180,()=>{
      w.box([-.625,head+.116,-.149],[.625,head+.407,0],dark,{bevel:.014});
      for(const j of [-1,1]){
        const x=.257*j;
        w.box([x-.24,head+.149,0],[x+.24,head+.368,.014],j<0?seal:pale);
        for(let k=-1;k<=1;k++)w.box([x-.181,head+.239+.053*k,.014],[x+.1+.044*k,head+.261+.053*k,.022],j<0?pale:seal);
        w.tube([[x+.192,head+.32,.014],[x+.192,head+.32,.025]],.024,dark,7,true);
      }
      // The raised brass strip catches the existing work lamp.
      w.box([-.603,head+.401,-.146],[.603,head+.434,.071],gold,{bevel:.006});
    });
  }
}
