// Existing Riverside quay far-only box substitutes and window-preserving trim, metre Y-up. Local row axes unchanged.
// This is render geometry only. Near card hides coarse source and must remain unmodified.
const P={cream:{scan:'concrete-stained',tint:[1.52,1.27,.94],wet:.35,grime:.62},sand:{scan:'concrete-boards',tint:[1.26,1.12,.84],wet:.35,grime:.65},dark:{scan:'concrete-dark',tint:[.67,.71,.52],wet:.72,grime:.84},brick:{scan:'brick-old',tint:[1.33,.95,.75],wet:.37,grime:.6},green:{scan:'tile-white',tint:[.54,.87,.68],wet:.5,grime:.53},rust:{scan:'metal-flaking',tint:[.73,.51,.29],wet:.65,grime:.72},stone:{scan:'concrete-cast',tint:[1.12,1.05,.86],wet:.45,grime:.63}};
// Draw at arbitrary exact dimensions; all geometry remains within [-half,+half].
const box=(s,h,a,b,p,far=false)=>s.box(a.map((n,i)=>n*h[i]),b.map((n,i)=>n*h[i]),p,{bevel:far?0:Math.min(.025,...b.map((v,i)=>(v-a[i])*h[i]*.12))});
const B=(s,h,a,b,p,far)=>box(s,h,a,b,P[p],far);
const slab=(s,h,y0,y1,rx,p,far)=>B(s,h,[-rx,y0,-rx],[rx,y1,rx],p,far);
export const designs=[
{id:'riv-01-arcade-pier',title:'Flood-stained stone pier with dressed capital',select:r=>['1664','1665'].includes(r.owner)&&r.paint?.as===16&&Math.abs(r.half[1]-6.1)<.002,draw(s,h,far){
 slab(s,h,-1,-.84,1,'dark',far);slab(s,h,-.84,-.76,.96,'stone',far);slab(s,h,-.76,-.03,.89,'sand',far);slab(s,h,-.03,.04,.98,'cream',far);slab(s,h,.04,.78,.88,'cream',far);slab(s,h,.78,.84,.96,'stone',far);slab(s,h,.84,.92,1,'green',far);slab(s,h,.92,1,.94,'cream',far);
 if(!far)for(const x of [-1,1]) B(s,h,[x<0?-.94:.85,.11,-.49],[x<0?-.85:.94,.73,.49],'sand',false);
}},
{id:'riv-02-vault-springer',title:'Rusticated arch springer blocks (existing jambs only)',select:r=>['1664','1665'].includes(r.owner)&&r.paint?.as===16&&r.half[0]>.25&&r.half[0]<.5&&r.half[1]>1.95&&r.half[1]<2.65&&Math.abs(r.half[2]-.55)<.01,draw(s,h,far){
 slab(s,h,-1,-.7,1,'dark',far);slab(s,h,-.7,-.65,1,'stone',far);const n=far?4:8;for(let i=0;i<n;i++){const a=-.65+1.40*i/n,b=-.65+1.40*(i+1)/n;slab(s,h,a,b-.021,.98,i%3===0?'cream':'sand',far);slab(s,h,b-.021,b,.90,'dark',true);}slab(s,h,.75,.84,1,'cream',far);slab(s,h,.84,1,.94,'green',far);
}},
{id:'riv-03-roof-eave',title:'Stepped sandstone roof-edge with green ceramic shadow course',select:r=>['1664','1665'].includes(r.owner)&&r.paint?.as===18&&Math.abs(r.center[1]-76.6)<.002&&Math.abs(r.half[2]-6.04)<.002,draw(s,h,far){
 slab(s,h,-1,-.56,.985,'dark',far);slab(s,h,-.56,-.02,1,'stone',far);slab(s,h,-.02,.45,.985,'green',far);slab(s,h,.45,1,.997,'cream',far);
}},
{id:'riv-04-quay-partywall',title:'Window-safe glazed sill bands and frame surrounds for upper quay homes',mode:'overlay',select:r=>['1664','1665'].includes(r.owner)&&r.paint?.as===65&&Math.abs(r.half[1]-3.375)<.002&&Math.abs(r.center[1]-72.575)<.002,draw(s,h,far,row){drawTrim(s,h,far,row);}},
{id:'riv-05-terrace-abutment',title:'Window-safe structural pilaster and level courses for existing tall abutments',mode:'overlay',select:r=>['104','124','623','625'].includes(r.owner)&&r.paint?.as===80&&r.half[1]>8&&r.center[1]<125,draw(s,h,far,row){drawTrim(s,h,far,row);}},
];
export function createShell(s,row,tier='far'){const d=designs.find(d=>d.select(row));if(!d)throw Error('not exact supported row');if(!['far','close'].includes(tier))throw Error('unknown tier');d.draw(s,row.half,tier==='far',row);}

function drawTrim(s,h,far,row){
 // No skin replacement: the stock shader remains. Rectangles were clipped against actual source-derived window holes.
 for(const r of row.faceTrim){const [x0,y0,x1,y1]=r.rect;const [za,zb]=r.sign>0?[h[2]+.012,h[2]+.075]:[-h[2]-.075,-h[2]-.012];
  s.box([x0,y0,za],[x1,y1,zb],P[r.paint],{bevel:far?0:.008});
 }
}
