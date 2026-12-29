// The whole walk on the city's real half-metre grid, then the much narrower
// work of a suspended carrier and the people alongside it in the packed file.
import { basename, join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { cityFile, json, withCity } from '../survey/v3/input.mjs';

const out = process.argv[2];
if (!out) throw Error('Supply a scratch directory for the city.');
const point = (x, z, y = 100) => ({ x, y, z });
const length = (a,b) => Math.hypot(a.x-b.x, a.y-b.y, a.z-b.z);
const describe = p => [p.x,p.y,p.z].map(n => n.toFixed(3)).join('/');

// Apply the inverse of the whole quaternion. The upper rail posts are
// horizontal sticks rotated upright. Yaw alone makes them block the landing.
function distance(p,b) {
  const { x,y,z,w } = b.rot ?? { x:0, y:0, z:0, w:1 };
  const a=p.x-b.x, h=p.y-b.y, c=p.z-b.z;
  const i=2*(z*h-y*c), j=2*(x*c-z*a), k=2*(y*a-x*h);
  const gap=(n,r)=>Math.max(0,Math.abs(n)-r);
  return Math.hypot(gap(a+w*i+z*j-y*k,b.hx),gap(h+w*j+x*k-z*i,b.hy),gap(c+w*k+y*i-x*j,b.hz));
}

await withCity(out, async ({ root,load,nav,city,cards,groundOf }) => {
  const { socket, rail, brake, lower, upper, lift, basket, weight, byTent, beside } = await load('src/zone/bird-wash/site.ts');
  const [{folk},{settle,whose,EVERY},{allHooks},{undress},{builtCity},{hollowed},{hollows},{raisedIn},{standing,thingsOf}] = await Promise.all([
    'src/zone/folk/folk.ts','src/zone/city/district.ts','src/zone/hooks.ts','src/zone/city/undress.ts',
    'src/page/city-file.ts','src/zone/city/cuts-now.ts','src/zone/city/bodies.ts',
    'src/zone/city/files.ts','src/zone/city/roofs.ts',
  ].map(load));
  settle(()=>true);
  const packed=JSON.parse(gunzipSync(readFileSync(join(root,'.vite/films',basename(cityFile().file)))));
  undress(packed);
  packed.raised=raisedIn(city)??undefined;
  const { geo }=builtCity(packed,json(join(root,'pages/city/places.json')));
  // These solids come in after the walking file is made. The first live
  // crossing failed against a hut right on a nominally clear segment.
  const roofRows=json(join(root,'src/zone/city/roofs',city+'.json')), roofs=standing(roofRows,EVERY);
  const hut='0,23.4,100,21.7,321,656';
  const count=()=> {
    const kept=standing(roofRows,EVERY);
    const missing=roofRows.filter(row=>row.join()===hut && !kept.includes(row));
    if(missing.length!==1) throw Error('The expected hut was not removed');
    return [kept.length+missing.length,kept.length];
  };
  const complete=count();
  settle(()=>false);
  const early=count();
  settle(()=>true);
  const all=[...hollowed(hollows(geo.solids)),...thingsOf(roofs,packed.palette)];
  // Include both ends of the walk. The western stall and bodies by the
  // first riser lie outside a 12 m neighbourhood of the pulley.
  const bodies=all.filter(b=>!b.hollow && Math.hypot(b.x-26,b.z-20)<22+Math.hypot(b.hx,b.hy,b.hz) &&
    Math.abs(b.y-104)<12+Math.hypot(b.hx,b.hy,b.hz));
  const bad=[];
  let floors=0, paths=0, sight=0;
  function feet(p) {
    const at=nav.nearest(p,.54);
    if (!at||Math.abs(at.y-p.y)>.22) bad.push('No support '+describe(p));
    else floors++;
    return at;
  }
  function walk(points,direct=false) {
    const grid=points.map(feet);
    for(let i=1;i<points.length;i++) {
      const a=grid[i-1],b=grid[i];
      if (!a||!b) continue;
      if (direct) {
        if (!nav.lineClear(points[i-1],points[i],true)) bad.push('Obstruction '+describe(a)+' to '+describe(b));
        else sight++;
      }
      for(const [from,to] of [[a,b],[b,a]]) {
        if (length(from,to)<.2) continue;
        const last=nav.path(from,to,78000,true)?.at(-1);
        if (!last||length(last,to)>.56) bad.push('Broken link '+describe(from)+' to '+describe(to));
        else paths++;
      }
    }
  }
  const pin=point(21.5,20.5,100.05), drain=cards.find(c=>c.id==='spout-court').spots.drain.at;
  if (groundOf(pin)!=='the-well') bad.push('This territory changed');
  // The shortest diagonal on the grid would cross the pigeon loft.
  const around=[point(21,24),point(19,26),point(16.5,27),point(15.75,25.5),point(12,25.5),point(11.5,26.5)];
  walk([drain,point(28,26),pin,point(18.5,20.5),pin,...around],true);
  walk([socket,point(24.5,21),point(26,21),point(28,26)],true);
  const post=[pin,point(24.55,21.85),point(25.9,21.77),point(25.8,20.55)];
  walk(post,true);
  const towards=[pin,point(23,18.5),point(24.5,15.5),point(25.5,14.5),point(28.5,10),
    point(30.5,9.5),point(31,5.5),point(32.5,3.5)];
  walk(towards,true);
  walk([towards.at(-1),point(33.5,7,101.58),point(32,13.5,105.27),point(29.5,19.5,108.78),
    point(27.5,21.5,110),point(25.5,24.5,112.28),point(22.5,28,114.56),point(20.5,29,116.13),
    point(16.5,32,118.6),point(15.5,32.5,119.3),point(14.5,35,120)]);
  walk(lower,true); walk(upper,true);
  if (length(brake,point(26,20.5))>1.36) bad.push('Grip beyond reach');

  const {rounds,stands}=folk();
  const tracks=[...stands,...rounds].map(p=>p.along??[p.at]);
  let passing=Infinity;
  const clear=(p,base)=>Math.min(...bodies.filter(b=>!base||b.y+b.hy>base+.01).map(b=>distance(p,b)));
  function along(a,b,visit) {
    const n=Math.max(1,Math.ceil(length(a,b)/.07));
    for(let i=0;i<=n;i++) {
      const f=i/n;
      visit({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f});
    }
  }
  let keeper=Infinity;
  for (const [a,b] of [lower,upper]) along(a,b,p=>{
    for(let y=p.y+.36;y<p.y+1.52;y+=.08) keeper=Math.min(keeper,clear({...p,y},p.y));
    for(const path of tracks) for(let i=0;i<path.length;i++) {
      const q=path[i];
      if (length(q,p)>8) continue;
      along(q,path[i+1]??q,r=>{passing=Math.min(passing,length(r,p));});
    }
  });
  if (keeper<.35||passing<.9) bad.push('Keeper in another body or through traffic');
  const lowerWalk=[drain,point(28,26),pin,point(18.5,20.5),pin,point(24,18.5),pin,
    point(24.5,21),point(25.55,20.61),pin,...around];
  let aisle=Infinity,serving=Infinity;
  for(const route of [lowerWalk,towards,post])for(let i=1;i<route.length;i++) along(route[i-1],route[i],p=>{
    for(let y=100.35;y<101.56;y+=.085) aisle=Math.min(aisle,clear({...p,y},100));
    if(route===post)along(...lower,q=>{serving=Math.min(serving,length(q,p));});
  });
  if(serving<.73||length(post.at(-1),brake)>1.06)bad.push('No clear route beside the working keeper');
  if(aisle<.35) bad.push('A solid in the lower aisle');
  // The failed western diagonal ran through the crate in front of the
  // second canopy. A grid-only test will say this segment is clear.
  if (clear(point(14.318,28.670,100.38),100)>.001) bad.push('Missing the western crate from the sweep');
  const carrier={...basket,y:basket.y+lift.run};
  let line=Infinity;
  for(const [a,b] of [[basket,carrier],[weight,{...weight,y:basket.y}],[byTent(lift.x,lift.foot,lift.z),byTent(lift.x,lift.head,lift.z)]])
    along(a,b,p=>{line=Math.min(line,clear(p));});
  if (line<.295) bad.push('Carrier catches the tent or stair');
  // The grips run on the rope. The bulk of each load hangs outboard.
  let basketSpace=Infinity,stoneSpace=Infinity;
  const loadAxis=(side,about)=>h=>beside(lift.z+side*lift.radius+about,h,-lift.x-1.7);
  const empty=loadAxis(1,.296),ballast=loadAxis(-1,-.136);
  along(empty(lift.low),empty(lift.low+lift.run),p=>{basketSpace=Math.min(basketSpace,clear(p));});
  along(ballast(lift.low),ballast(lift.low+lift.run),p=>{stoneSpace=Math.min(stoneSpace,clear(p));});
  if(basketSpace<.265||stoneSpace<.153) bad.push('Insufficient room for the off-centre loads');
  if (clear(rail)>.03||clear({...socket,y:96})>.01) bad.push('Missing physical attachment');
  const tank=byTent(-1.25,-4.8,1.25);
  if(clear(tank)<.72) bad.push('Cistern against a solid');
  for (const x of [-.247,.247])for (const z of [-.521,.521]){
    const foot=beside(1.25+x,-4,-.45+z);
    if(clear(foot)>.012)bad.push('No soffit above strap '+describe(foot));
  }
  let slab=0;
  for(const [yaw,reach] of [[-41,6.18],[-118,3.44],[6,4.26]]){
    const a=yaw*Math.PI/180;
    along(socket,point(socket.x+Math.cos(a)*reach,socket.z-Math.sin(a)*reach),p=>{
      slab=Math.max(slab,clear(p),clear({...p,y:96}));
    });
  }
  if(slab>.012)bad.push('Paving leaves the supported ring '+slab);

  const local=await Promise.all(cards.flatMap(({id})=>{
    const path='src/districts/'+id+'/hooks.ts';
    return existsSync(join(root,path))?[load(path).then(v=>[id,v])]:[];
  }));
  const hooks=allHooks(json(join(root,'src/zone/city/hooks',city+'.json')),local);
  const irons=Math.min(...hooks.flatMap(q=>[q,q.land].flatMap(p=>[tank,weight,brake,rail,carrier].map(v=>length(p,v)))));
  if (irons<3) bad.push('Another line ends here');
  console.log({city,at:groundOf(pin),card:whose(pin,null)?.id??'outside',raw:roofRows.length,early,complete,
    floors,paths,sight,keeper,passing,serving,aisle,line,basketSpace,stoneSpace,slab,irons});
  if (bad.length) throw Error(bad.join('\n'));
});
