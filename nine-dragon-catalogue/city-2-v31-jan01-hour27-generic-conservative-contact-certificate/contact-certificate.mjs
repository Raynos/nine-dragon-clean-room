/** Generic conservative world-space contact clearance certificates. No source geometry or binding. */
const finiteVec=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite),norm=(v,w)=>Math.hypot(...v.map((a,i)=>a-w[i]));
const distanceSquared=(p,b)=>{let z=0;for(let i=0;i<3;i++){const d=Math.max(b[i]-p[i],p[i]-b[i+3],0);z+=d*d;}return z;};
function bounds(ids,boxes){const q=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(const i of ids)for(let k=0;k<3;k++){q[k]=Math.min(q[k],boxes[i][k]);q[k+3]=Math.max(q[k+3],boxes[i][k+3]);}return q;}
/** Static exact nearest contact AABB query (Euclidean distance to closed union). */
export function makeContactIndex(input,{leafSize=12}={}){
 if(!Array.isArray(input)||input.length===0||!Number.isInteger(leafSize)||leafSize<2)throw Error('nonempty complete contact AABBs required');
 const boxes=input.map(b=>{if(!finiteVec(b,6)||b.some((v,i)=>i<3&&v>b[i+3]))throw Error('invalid contact box');return b.slice();});
 function tree(ids){const box=bounds(ids,boxes);if(ids.length<=leafSize)return{box,ids};let axis=0;for(let i=1;i<3;i++)if(box[i+3]-box[i]>box[axis+3]-box[axis])axis=i;ids.sort((a,b)=>(boxes[a][axis]+boxes[a][axis+3])-(boxes[b][axis]+boxes[b][axis+3])||a-b);let k=ids.length>>1;return{box,left:tree(ids.slice(0,k)),right:tree(ids.slice(k))};}
 const root=tree(boxes.map((_,i)=>i));return {size:boxes.length,distance(p){if(!finiteVec(p,3))throw Error('finite world point required');let best=Infinity;function visit(t){if(distanceSquared(p,t.box)>=best)return;if(t.ids){for(const i of t.ids)best=Math.min(best,distanceSquared(p,boxes[i]));return;}const a=t.left,b=t.right;if(distanceSquared(p,a.box)<=distanceSquared(p,b.box)){visit(a);visit(b);}else{visit(b);visit(a);}}visit(root);return Math.sqrt(best);}};
}
/** Any-point closed triangle constant clearance cert. Input distances must be independently proven conservative lower bounds. */
export function triangleConstantLowerBound(vertices,vertexLower,precisionPad=.001){validate(vertices,vertexLower,precisionPad);return Math.max(0,Math.max(...vertices.map((v,i)=>vertexLower[i]-Math.max(...vertices.map(w=>norm(v,w)))))-precisionPad);}
/** Tighter local certificate at a point known to belong to the original triangle. */
export function trianglePointLowerBound(vertices,vertexLower,point,precisionPad=.001){validate(vertices,vertexLower,precisionPad);if(!finiteVec(point,3))throw Error('finite verified triangle point required');return Math.max(0,Math.max(...vertices.map((v,i)=>vertexLower[i]-norm(point,v)))-precisionPad);}
/** Conservative barycentric/variance form, using local coordinates for floating-point stability.
 * Distances derived from 1-Lipschitz point-to-contact-union function. Weights must be independent original triangle barycentrics.
 */
export function triangleVarianceLowerBound(vertices,vertexLower,w,precisionPad=.001){validate(vertices,vertexLower,precisionPad);if(!finiteVec(w,3)||w.some(x=>x<0)||Math.abs(w.reduce((a,b)=>a+b)-1)>1e-10)throw Error('valid original triangle barycentrics required');const v=vertices.map(p=>p.map((x,k)=>x-vertices[0][k])),mean=[0,1,2].map(k=>v.reduce((a,x,i)=>a+w[i]*x[k],0)),mean2=v.reduce((a,x,i)=>a+w[i]*x.reduce((z,b)=>z+b*b,0),0),variance=Math.max(0,mean2-mean.reduce((z,b)=>z+b*b,0)),d=vertexLower.reduce((a,b,i)=>a+w[i]*b,0);return Math.max(0,d-Math.sqrt(variance)-precisionPad);}
function validate(v,d,p){if(!Array.isArray(v)||v.length!==3||!v.every(x=>finiteVec(x,3))||!finiteVec(d,3)||d.some(x=>x<0)||!Number.isFinite(p)||p<0)throw Error('certified triangle coordinates, nonnegative lower distances and precision pad required');}
/** Positive margin after conservatively certified whole projected-footprint radius and required contact separation. */
export function certifiedMargin(clearanceLower,projectedWholeRadius,minimumGap){if(![clearanceLower,projectedWholeRadius,minimumGap].every(x=>Number.isFinite(x)&&x>=0))return 0;return Math.max(0,clearanceLower-projectedWholeRadius-minimumGap);}
