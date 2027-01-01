/**
 * Five distinct high-impact retrofit modules for an existing structural shell face.
 * Native coordinates are in m: center of the existing 7.915 × 9.129 m outer plane, +Z outward.
 * Only native Shape geometry; no collisions, openings, light sources or device-specific state.
 */
const P={
 cast:{scan:'concrete-cast',tint:[1.26,1.25,1.14],wet:.32,grime:.62},
 chalk:{scan:'concrete-stained',tint:[1.45,1.39,1.21],wet:.24,grime:.55},
 limestone:{scan:'concrete-boards',tint:[1.05,1.03,.93],wet:.35,grime:.63},
 shadow:{scan:'concrete-dark',tint:[.53,.64,.57],wet:.60,grime:.66},
 jade:{scan:'tile-white',tint:[.55,.95,.78],wet:.68,grime:.54},
 jadeDark:{scan:'tile-white',tint:[.27,.53,.45],wet:.66,grime:.66},
 cream:{scan:'tile-white',tint:[1.36,1.38,1.21],wet:.58,grime:.47},
 oxide:{scan:'metal-flaking',tint:[.56,.71,.63],wet:.68,grime:.72},
 iron:{scan:'plain',tint:[.12,.17,.155],wet:.7,metal:.65,grime:.64},
}
const B=(s,lo,hi,p,bevel=.02)=>s.box(lo,hi,p,{bevel,skip:'z'});
const rail=(s,x0,x1,y0,y1,z,p)=>B(s,[x0,y0,.012],[x1,y1,z],p,.024);
export const width=7.915,height=9.129;
export const designs = [
 {
  id:'ww-01-cast-jamb', title:'Reinforced vertical jamb pair',
  draw(s) {
   for(const x of [-3.37,3.37]){
     B(s,[x-.42,-3.86,.001],[x+.42,3.86,.08],P.limestone,.04);
     B(s,[x-.32,-3.86,.076],[x+.32,3.86,.26],P.cast,.06);
     B(s,[x-.14,-3.40,.253],[x+.14,3.40,.31],P.chalk,.026);
     for(const y of [-3.25,3.25]) B(s,[x-.36,y-.13,.08],[x+.36,y+.13,.315],P.shadow,.025);
     B(s,[x-.37,-3.86,.075],[x+.37,-3.53,.29],P.chalk,.045);
     B(s,[x-.37,3.53,.075],[x+.37,3.86,.29],P.chalk,.045);
   }
  }
 },
 {
  id:'ww-02-ring-belt', title:'Stepped cast ring beam',
  draw(s){
   for(const sign of [-1,1]){
     const y=sign*4.11;
     rail(s,-3.80,3.80,y-.34,y+.34,.07,P.shadow);
     rail(s,-3.84,3.84,y-.26,y+.23,.20,P.cast);
     rail(s,-3.87,3.87,y-.08,y+.10,.315,P.chalk);
     rail(s,-3.84,3.84,y-.20,y-.105,.267,P.jadeDark);
   }
  }
 },
 {
  id:'ww-03-tiled-fascia', title:'White porcelain and jade spandrel cassette',
  draw(s){
   B(s,[-2.81,.58,.001],[2.81,3.48,.07],P.shadow,.045);
   const n=3,w=5.40/n;
   for(let i=0;i<n;i++){
    const x0=-2.70+w*i, x1=x0+w-.06;
    B(s,[x0,.69,.071],[x1,2.42,.135],P.cream,.025);
    B(s,[x0,2.49,.071],[x1,3.20,.135],P.jade,.025);
    B(s,[x0,.72,.133],[x1,.90,.171],P.jadeDark,.015);
   }
   rail(s,-2.84,2.84,3.24,3.44,.19,P.chalk);
   rail(s,-2.84,2.84,.52,.69,.16,P.cast);
  }
 },
 {
  id:'ww-04-fluted-infill', title:'Precast fluted infill field',
  draw(s){
   B(s,[-2.81,-3.42,.001],[.32,.35,.075],P.shadow,.045);
   B(s,[-2.70,-3.30,.071],[.21,.22,.12],P.limestone,.02);
   for(let i=0;i<5;i++){
     const x=-2.40+i*.58;
     B(s,[x-.18,-3.19,.121],[x+.18,.10,.26],P.cast,.06);
     B(s,[x-.095,-3.10,.252],[x+.095,.01,.292],P.chalk,.02);
   }
   B(s,[-2.76,-3.36,.076],[.28,-3.17,.23],P.chalk,.032);
   B(s,[-2.76,.06,.076],[.28,.27,.23],P.cast,.032);
  }
 },
 {
  id:'ww-05-rain-channel', title:'Protected rainwater channel and service chase',
  draw(s){
    B(s,[.56,-3.42,.003],[2.80,.35,.073],P.shadow,.04);
    B(s,[.67,-3.28,.075],[2.69,.20,.125],P.oxide,.05);
    B(s,[1.30,-3.28,.123],[2.06,.20,.29],P.jadeDark,.05);
    for(const y of [-2.65,-1.15,.0]){
      B(s,[1.18,y-.12,.118],[2.18,y+.12,.32],P.iron,.025);
      for(const x of [1.05,2.30])B(s,[x-.09,y-.085,.125],[x+.09,y+.085,.235],P.cast,.016);
    }
    B(s,[.76,-3.36,.092],[2.60,-3.14,.26],P.cast,.035);
    B(s,[.76,.10,.092],[2.60,.32,.26],P.chalk,.035);
  }
 },
];
export function skin(s){for(const d of designs)d.draw(s);}
// Distant representation: retain the tectonic silhouette and its large color planes; omit invisible bevels/ribs.
// Same five designs, not five additional assets. Lower tier deliberately under 215 triangles per facade face.
const flat=(s,lo,hi,p)=>s.box(lo,hi,p,{skip:'z'});
export const farDesigns=[
 {id:designs[0].id,title:designs[0].title,draw(s){for(const x of [-3.37,3.37]){
    flat(s,[x-.42,-3.86,.001],[x+.42,3.86,.075],P.limestone);
    flat(s,[x-.27,-3.86,.074],[x+.27,3.86,.315],P.cast);
 }}},
 {id:designs[1].id,title:designs[1].title,draw(s){for(const sign of [-1,1]){const y=sign*4.11;
    flat(s,[-3.84,y-.34,.002],[3.84,y+.34,.10],P.shadow);
    flat(s,[-3.87,y-.20,.10],[3.87,y+.20,.315],P.chalk);
    flat(s,[-3.84,y-.20,.316],[3.84,y-.08,.319],P.jadeDark);
 }}},
 {id:designs[2].id,title:designs[2].title,draw(s){
    flat(s,[-2.81,.58,.002],[2.81,3.48,.07],P.shadow);
    flat(s,[-2.70,.69,.071],[2.70,2.42,.135],P.cream);
    flat(s,[-2.70,2.49,.071],[2.70,3.20,.135],P.jade);
    flat(s,[-2.84,3.24,.002],[2.84,3.44,.19],P.cast);
    flat(s,[-2.84,.52,.002],[2.84,.69,.16],P.cast);
 }},
 {id:designs[3].id,title:designs[3].title,draw(s){
    flat(s,[-2.81,-3.42,.002],[.32,.35,.07],P.shadow);
    for(let i=0;i<5;i++){const x=-2.40+i*.58;flat(s,[x-.18,-3.19,.071],[x+.18,.10,.292],P.cast);}
 }},
 {id:designs[4].id,title:designs[4].title,draw(s){
    flat(s,[.56,-3.42,.002],[2.80,.35,.073],P.shadow);
    flat(s,[.67,-3.28,.075],[2.69,.20,.125],P.oxide);
    flat(s,[1.30,-3.28,.123],[2.06,.20,.29],P.jadeDark);
    flat(s,[1.18,-1.26,.125],[2.18,-1.02,.32],P.iron);
 }},
];
export function skinFar(s){for(const d of farDesigns)d.draw(s);}
/** Mount a subset of native art models on one original row (with passed fit IDs only).
 * World coordinates for coarse cell art; a dressed district caller must instead use its local exact row.
 * Keep rendering lifecycle/masks with the actual source row. Never append to physics/collider geometry.
 * The GLBs use the same origin and Y-scale; native box bevels stay metric-sized after mounting.
 */
export function mountWardSkin(s,mount,acceptedIds,tier='far'){
 if(!Number.isFinite(mount.scaleY)||mount.scaleY<.52||mount.scaleY>1.22)throw Error('Unsupported source segment height');
 const ds=tier==='far'?farDesigns:designs;
 const scale=p=>[p[0],p[1]*mount.scaleY,p[2]];
 s.at(mount.faceCenter,mount.yawDeg,()=>{for(const d of ds)if(acceptedIds.includes(d.id)){
  d.draw({box(lo,hi,paint,o){s.box(scale(lo),scale(hi),paint,o);}});
 }});
}
