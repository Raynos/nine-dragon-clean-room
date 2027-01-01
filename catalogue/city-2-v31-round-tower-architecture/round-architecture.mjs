// Render-only models tied to group 4972. Exact native stock boxes stay authoritative for physics.
const paints={
 stone:{scan:'concrete-stained',tint:[.85,.79,.66],wet:.36,grime:.63},
 pale:{scan:'concrete-stained',tint:[1.14,1.02,.82],wet:.27,grime:.43},
 dark:{scan:'metal-flaking',tint:[.36,.31,.23],wet:.54,grime:.8},
 iron:{scan:'metal-flaking',tint:[.56,.46,.33],wet:.53,grime:.65},
 rust:{scan:'metal-flaking',tint:[.83,.39,.15],wet:.42,grime:.78},
 green:{scan:'metal-flaking',tint:[.4,.63,.52],wet:.4,grime:.7},
 copper:{scan:'metal-sheet',tint:[.96,.6,.28],wet:.58,metal:.38,grime:.4},
 blue:{scan:'metal-flaking',tint:[.42,.55,.76],wet:.43,grime:.64},
 cream:{scan:'metal-flaking',tint:[.89,.80,.61],wet:.42,grime:.51}
};
export const designs={
 'round-01-cornice':'Outer ring cast cornice / layered lintel',
 'round-02-knee':'Radial outer knee / tapered buttress',
 'round-03-corbel':'Inner gallery stepped suspension corbel',
 'round-04-deck':'Gallery deck / metal lip and concrete soffit',
 'round-05-pier':'Tall structural pier / capital and base',
 'round-06-crown-arm':'Existing three-leg plumb crown / far silhouette',
 'round-07-crown-hub':'Existing circular crown hub / crossed suspension ring'
};
const radius=r=>Math.hypot(r.center[0]+126,r.center[2]-122);
export function designOf(r){
 if(r.group!=='4972'||!r.far||r.hull||r.inside||r.near||r.paint?.pitch||Math.abs(r.rot.x)>1e-7||Math.abs(r.rot.z)>1e-7)return null;
 const [x,y,z]=r.half,a=r.paint?.as,rad=radius(r);
 if(a===16&&Math.abs(y-1.2)<.001)return 'round-01-cornice';
 if(a===16&&y>=.69&&y<=.751&&rad>34)return 'round-02-knee';
 if(a===16&&y>=.72&&y<=.845&&rad>22&&rad<25)return 'round-03-corbel';
 if(a===18&&(Math.abs(y-.4)<.001||Math.abs(y-.25)<.001))return 'round-04-deck';
 if(a===16&&y>=8.99&&x>.5&&z>.5)return 'round-05-pier';
 return null;
}
const ringColor=y=>y<90?paints.rust:y<110?paints.green:y<132?paints.copper:y<153?paints.blue:paints.cream;
export function rowModel(s,r,tier){
 const id=designOf(r);if(!id)throw Error('row not selected');
 const [hx,hy,hz]=r.half,far=tier==='far',accent=ringColor(r.center[1]);
 const box=(x0,y0,z0,x1,y1,z1,p,b=0)=>s.box([x0*hx,y0*hy,z0*hz],[x1*hx,y1*hy,z1*hz],p,{bevel:far?0:b});
 if(id==='round-01-cornice'){
  box(-1,-1,-.88,1,-.65,.88,paints.dark,.06);
  box(-.98,-.65,-.76,.98,.50,.76,paints.stone,.08);
  box(-1,.50,-1,1,.76,1,accent,.045);
  box(-1,.76,-.97,1,1,.97,paints.pale,.035);
 }else if(id==='round-02-knee'){
  box(-.68,-1,-.54,.68,-.53,.54,paints.dark,.04);
  box(-.82,-.53,-.82,.82,.30,.82,paints.iron,.055);
  box(-1,.30,-1,1,1,1,accent,.035);
 }else if(id==='round-03-corbel'){
  box(-.58,-1,-.74,.58,-.62,.74,paints.dark,.033);
  box(-.78,-.62,-.86,.78,.14,.86,paints.iron,.04);
  box(-1,.14,-1,1,.70,1,paints.stone,.04);
  box(-1,.70,-1,1,1,1,accent,.025);
 }else if(id==='round-04-deck'){
  box(-.95,-1,-.95,.95,-.54,.95,paints.dark,.02);
  box(-1,-.54,-1,1,-.05,1,accent,.02);
  box(-1,-.05,-1,1,1,1,paints.stone,0);
 }else if(id==='round-05-pier'){
  box(-1,-1,-1,1,-.92,1,paints.dark,.06);
  box(-.90,-.92,-.90,.90,.91,.90,paints.stone,.09);
  for(const x of [-1,1])box(x<0?-1:.9,-.92,-.76,x<0?-.9:1,.91,.76,paints.iron,.015);
  for(const z of [-1,1])box(-.76,-.92,z<0?-1:.9,.76,.91,z<0?-.9:1,paints.iron,.015);
  box(-1,.91,-1,1,1,1,paints.pale,.06);
 }
 return id;
}
// Crown geometry follows original made.ts and PLUMB coordinates. Far keeps a subset
// of original curving rail samples and all original diagonal brace endpoints.
const IRON={scan:'metal-flaking',tint:[.42,.3,.24],wet:.5,grime:.9},RUST={scan:'metal-flaking',tint:[1,.5,.26],wet:.4,grime:.8};
const side=(p,q,e)=>{const r=p.foot+(1.1-p.foot)*q,w=1.3-q*.95;return [w*e,(p.y+.2-p.wall)*q+Math.sin(q*Math.PI)*2.2,r];};
export function crownArm(s,p,tier){
 const far=tier==='far',n=far?5:10;
 for(const e of [-1,1])s.tube(Array.from({length:n+1},(_,i)=>side(p,i/n,e)),.16,IRON,far?4:6,true);
 for(let i=0;i<14;i++)s.tube([side(p,i/14,i%2?1:-1),side(p,(i+1)/14,i%2?-1:1)],.06,IRON,far?3:5);
 s.at([0,-.1,p.foot],0,()=>s.box([-1.7,0,-.6],[1.7,.35,.6],IRON,{bevel:far?0:.05}));
 return 'round-06-crown-arm';
}
export function crownHub(s,p,tier){
 const far=tier==='far',n=far?12:16,y=p.y+.2-p.wall;
 s.tube(Array.from({length:n+1},(_,i)=>[Math.sin(i/n*6.2832)*1.15,y,Math.cos(i/n*6.2832)*1.15]),.17,RUST,far?4:7);
 for(const deg of [0,60,120]){const a=deg*Math.PI/180;s.tube([[-Math.sin(a)*1.15,y,-Math.cos(a)*1.15],[Math.sin(a)*1.15,y,Math.cos(a)*1.15]],.08,IRON,far?4:6);}
 return 'round-07-crown-hub';
}
