// One section drawing for the playable map and the public guide. Convert
// the street coordinates to the city's frame here, once. Everything after
// this boundary uses altitude above sea level and a centred 500 m footprint.
export function survey(stack, slice) {
  const [dx, dz] = stack.offset;
  const city = ([x,y,z]) => [x+dx, y+stack.start, z+dz];
  const district = new Map(slice.floors.map(f => [f.id,f.district]));
  const streets = new Set(district.values());
  const places = stack.places.map(({id, name, zh, box, part, levels, landmark, middle}) => {
    const {min:[x,y,z],size:[w,h,l]} = box;
    const group = streets.has(id) ? 'streets' : part;
    return {id,name,zh,box,group,levels,landmark,at:[x+w/2,middle,z+l/2]};
  });
  // Use the actual gates between the six places, including shortcuts.
  // Future joins indicate neighbouring volumes only. They never feed pathfinding.
  const links = stack.links.filter(l => !streets.has(l.a) || !streets.has(l.b))
    .map(({a,b,how}) => ({a,b,how}));
  for (const gate of slice.gates) {
    const a = district.get(gate.from), b = district.get(gate.to);
    if (!a || !b || a===b) continue;
    const link = links.find(r => r.a===a && r.b===b || r.a===b && r.b===a);
    if (link) link.crossings++;
    else links.push({a,b,crossings:1});
  }
  const floors = slice.floors.map(({district, floor:[x,X,z,Z],y,axis}) =>
    [district, x+dx, X+dx, z+dz, Z+dz, y[0]+stack.start, y[1]+stack.start, +(axis==='x')]);
  const rail = slice.rail.line.map(city);
  const stops = slice.rail.stops.map(([id,x,z]) => {
    for(let i=1;i<rail.length;i++) {
      const [a,y,b]=rail[i-1], [A,Y,B]=rail[i];
      const t=clamp(((x+dx-a)*(A-a)+(z+dz-b)*(B-b))/((A-a)**2+(B-b)**2),0,1);
      if(Math.hypot(x+dx-a-t*(A-a),z+dz-b-t*(B-b))<.01)
        return [id, [x+dx, y+t*(Y-y), z+dz]];
    }
    throw Error('Station off the rail in '+id);
  });
  return {places,links,floors,rail,stops,offset:stack.offset,start:stack.start};
}

const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
const levels = ([a,b]) => a===b ? 'Level '+a : 'Levels '+a+'–'+b;
const upper = s => s[0].toUpperCase()+s.slice(1);
const groups = [['all','All'], ['above','Above'], ['streets','Streets'], ['below','Below']];
const ink = '#071719', cream = '#fff2cd', gold = '#ffc977';
const key = 'ui-monospace, "SFMono-Regular", Consolas, monospace';
const names = 'system-ui,sans-serif';
const path = (g,points,closed) => {
  g.beginPath();
  points.forEach(([x,y],i) => i ? g.lineTo(x,y) : g.moveTo(x,y));
  if (closed) g.closePath();
};
const boxFloor = ({min:[x,y,z],size:[w,,d]}) => [[x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d]];
const lid = box => boxFloor(box).map(([x,y,z]) => [x,y+box.size[1],z]);
const center = (a,b) => a.map((v,i) => (v+b[i])*.5);

function drawSurvey(ctx,data,state) {
  const {canvas:gauge} = ctx;
  const w=gauge.clientWidth, h=gauge.clientHeight;
  if (!w || !h) return {hits:[],targets:[]};
  const dpr = Math.min(2,devicePixelRatio||1);
  if (gauge.width!==Math.round(w*dpr) || gauge.height!==Math.round(h*dpr)) {
    gauge.width=Math.round(w*dpr); gauge.height=Math.round(h*dpr);
  }
  const g=ctx, {yaw,group,focus,me} = state;
  g.setTransform(dpr,0,0,dpr,0,0);
  g.clearRect(0,0,w,h);
  const close = group==='streets', compact = h<365 || w<480;
  const shown = data.places.filter(p => group==='all' || p.group===group);
  const selected = shown.find(p => p.id===focus);
  const cs=Math.cos(yaw), sn=Math.sin(yaw);
  const depth=([x,,z]) => sn*x+cs*z;
  const slope=close ? .58 : .37;
  const project = p => [cs*p[0]-sn*p[2],depth(p)*slope-p[1]*Math.sqrt(1-slope*slope)];
  const corners=shown.flatMap(p => [...boxFloor(p.box),...lid(p.box)]);
  if (group==='all' || close) corners.push(...data.rail);
  if (group==='all') {
    for (const x of [-250,250])for(const z of [-250,250])corners.push([x,0,z],[x,500,z]);
  }
  const lower=Math.min(...corners.map(p=>p[1])), upper=Math.max(...corners.map(p=>p[1]));
  const raw=corners.map(project);
  const U=raw.map(p=>p[0]), V=raw.map(p=>p[1]);
  const left=Math.min(...U),right=Math.max(...U),top=Math.min(...V),bottom=Math.max(...V);
  const gutter=compact?31:53, rim=compact?9:23;
  const scale=Math.min((w-gutter-rim*2)/Math.max(1,right-left),(h-rim*2-8)/Math.max(1,bottom-top));
  const at = p => {
    const [u,v]=project(p);
    return [(w+gutter)/2+(u-(left+right)*.5)*scale,h/2+(v-(top+bottom)*.5)*scale];
  };
  const stroke=(points,c,line=1,dash=[])=>{
    path(g,points,false);g.setLineDash(dash);g.strokeStyle=c;g.lineWidth=line;g.stroke();g.setLineDash([]);
  };
  const panel=(points,c,edge,line=1)=>{
    path(g,points,true);g.fillStyle=c;g.fill();
    if (edge) {g.strokeStyle=edge;g.lineWidth=line;g.stroke();}
  };
  const dot=([x,y],r,color)=>{
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  };
  // Keep the ruler in the centre plane as the player turns the model.
  const origin=[(Math.min(...corners.map(p=>p[0]))+Math.max(...corners.map(p=>p[0])))/2,0,
    (Math.min(...corners.map(p=>p[2]))+Math.max(...corners.map(p=>p[2])))/2];
  const heightAt=y=>at([origin[0],y,origin[2]])[1];
  const step=close?20:group==='all'?100:50;
  g.textAlign='right';g.textBaseline='middle';
  g.font='600 '+(compact?10:12)+'px '+key;
  for(let y=0;y<=500;y+=10) {
    if (y<lower-10 || y>upper+10) continue;
    const py=heightAt(y), major=y%step===0 || y===250;
    if (py<8 || py>h-8) continue;
    if(major) {
      const accent=y===250;
      stroke([[gutter+5,py],[w-5,py]],accent?'#ecbd664c':'#92cfc522',1,[2,5]);
      g.fillStyle=accent?gold:'#94b9b3';g.fillText(y+(compact?'':' m'),gutter-1,py);
    } else if(!compact) stroke([[gutter-4,py],[gutter+2,py]],'#6c9e9b60');
  }
  const hits=[], targets=[];
  const near = new Set(data.links.filter(l=>l.a===focus||l.b===focus).map(l=>l.a===focus?l.b:l.a));
  // Keep the four road entries at 250 m. The fine square is the outside
  // of the occupied volume. Dashed lines indicate unbuilt connections.
  if (group==='all') {
    const rim=[[-250,0,-250],[250,0,-250],[250,0,250],[-250,0,250]];
    for(const a of rim)stroke([at(a),at([a[0],500,a[2]])],'#63828048',1,[2,5]);
    for(const height of [0,250,500]){
      const loop=rim.map(([x,,z])=>at([x,height,z]));
      stroke([...loop,loop[0]],height===250?'#f1b36169':'#548a8a65',.95,[4,5]);
    }
    for(const d of [-1,1]) for(const [x,z] of [[d*250,0],[0,d*250]]){
      const p=at([x,250,z]), q=at([x*.8,250,z*.8]);
      stroke([p,q],'#ffbd6177',3);dot(p,2.3,gold);
    }
  }
  // The plans reserve mass for later streets. Only the six built places
  // have a street drawing. Draw each of those from the real graded decks.
  const blocks=shown.filter(p=>p.group!=='streets');
  function tower(p,box,plinth) {
    const active=p===selected;
    const base=boxFloor(box),roof=lid(box);
    const light=p.group==='above';
    const line=active?gold:near.has(p.id)?'#b79568':light?'#679ca0':'#917360';
    const shade=active?'#896032':light?'#19373e':'#392e2a';
    const face=active?'#bd813e':light?'#285259':'#57433b';
    const pts=roof.map(at);
    for(let i=0;i<4;i++){
      const k=(i+1)%4;
      if (depth(center(base[i],base[k])) < depth(center(base[0],base[2]))) continue;
      const quad=[at(base[i]),at(base[k]),pts[k],pts[i]];
      panel(quad,i%2?shade:face,line,.65);
      hits.push({poly:quad,id:p.id});
      const levels=clamp(Math.floor(box.size[1]/6),2,11);
      for(let j=1;j<levels;j++) {
        const y=box.size[1]*j/levels;
        const pair=[base[i],base[k]].map(([x,b,z])=>at([x,b+y,z]));
        stroke(pair,active?'#ffce75a8':light?'#89c2c049':'#e69b7742',.72);
        if(!plinth && (i+j)%3!==1) {
          const [a,b]=pair;
          const n=(box.min[0]+box.min[2]+j*7)%13;
          const pos=u=>[a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])];
          const start=.08+.047*Math.abs(n);
          stroke([pos(start),pos(start+.18)],active?'#fff3cba8':light?'#b0eae084':'#ffcb8b99',1.2);
        }
      }
    }
    panel(pts,active?'#f3ae56':light?plinth?'#23434b':'#45777b':plinth?'#503c32':'#80604e',active?cream:line,active?1.45:.8);
    // A double rule around the roof reads even at street-directory scale.
    const inner=pts.map(([x,y],i)=>[.93*x+.07*pts[(i+2)%4][0],.93*y+.07*pts[(i+2)%4][1]]);
    stroke([...inner,inner[0]],active?'#6b441a92':'#e9f2d629',.8);
    hits.push({poly:pts,id:p.id});
  }
  function block(p) {
    // Keep the ground perimeter exact. The stepped hatching above it
    // illustrates volume and never becomes collision or a route.
    const {min:[x,y,z],size:[w,h,d]}=p.box;
    const plinth=h*.22, seed=data.places.indexOf(p);
    tower(p,{min:[x,y,z],size:[w,plinth,d]},true);
    const bays=seed%3===0 ? 3 : 2, rows=seed%4===0 ? 1 : 2;
    const a=(w-5)/bays, b=(d-5)/rows, group=[];
    for(let i=0;i<bays;i++)for(let j=0;j<rows;j++) {
      const u=x+4+i*a, v=z+4+j*b;
      const peak=(seed+i+j*bays)%(rows*bays)===0;
      const height=(h-plinth)*(peak?1:.38+.11*((seed+3*i+j)%5));
      group.push({min:[u,y+plinth,v],size:[a-3,height,b-3]});
    }
    group.sort((a,b)=>depth(a.min)-depth(b.min));
    for(const tile of group)tower(p,tile,false);
  }
  function streets() {
    const floors=data.floors.map(([id,x,X,z,Z,y,Y,across])=>{
      const y1=across?Y:y, y2=across?y:Y;
      const poly=[[x,y,z],[X,y1,z],[X,Y,Z],[x,y2,Z]];
      return {id, poly, order:depth(center(poly[0],poly[2])) + (y+Y)*.4};
    }).sort((a,b)=>a.order-b.order);
    for(const active of [false,true]) for(const {id,poly} of floors) {
      if(active!==(id===focus))continue;
      const points=poly.map(at), edge=active?'#fff0ab':'#81e8cd';
      const shadow=points.map(([x,y])=>[x,y+Math.max(1,2.4*scale)]);
      panel(shadow,active?'#b17b30':'#103d3b');
      panel(points,active?'#ffb748':'#269e91',edge,close ? .8 : .6);
      hits.push({poly:points,id});
    }
    const line=data.rail.map(at);
    stroke(line,'#141f24',close?4:2.6);
    stroke(line,'#ff7660',close?2.25:1.45);
    for(const [,p] of data.stops){dot(at(p),3.6,ink);dot(at(p),2.45,'#ff8a73');}
  }
  const stack=[...blocks].sort((a,b)=>depth(a.at)-depth(b.at) || a.at[1]-b.at[1]);
  for (const b of stack) if(b.group==='below' && b!==selected)block(b);
  if(group==='all'||close)streets();
  for (const b of stack) if(b.group==='above' && b!==selected)block(b);
  if(selected && selected.group!=='streets')block(selected);
  if(selected && !close)for(const p of shown){
    if(!near.has(p.id)||p.group==='streets'&&selected.group==='streets')continue;
    const [x,y]=at(selected.at), [X,Y]=at(p.at);
    stroke([[x,y],[(x+X)/2,y],[X,Y]],'#ffcd7da8',1.4,[4,4]);
  }
  for(const p of shown) {
    if(p===selected)continue;
    const [x,y]=at(p.at);
    targets.push({id:p.id,x,y});
    if(p.group==='streets'&&close)continue;
    if(near.has(p.id)){dot([x,y],4.1,ink);dot([x,y],2.8,gold);}
  }
  if(close) {
    g.font='bold '+(compact?'10':'12')+'px '+names;g.textAlign='center';
    const taken=[];
    for(const p of shown) {
      if(p===selected)continue;
      const [x,y]=at(p.at), name=p.name.replace('Through-Tower Station','Station').replace('Dragon Gate Square','Square');
      const half=g.measureText(name).width/2+5;
      if(taken.some(a=>Math.abs(a.x-x)<a.half+half+3&&Math.abs(a.y-y)<17))continue;
      taken.push({x,y,half});g.fillStyle='#071a1bf2';g.fillRect(x-half,y-9,2*half,18);
      g.fillStyle='#c5efe4';g.fillText(name,x,y);
      hits.push({poly:[[x-half,y-9],[x+half,y-9],[x+half,y+9],[x-half,y+9]],id:p.id});
    }
  }
  if(selected) {
    const [x,y]=at(selected.at);
    const size=compact?12:15;
    g.font='bold '+size+'px '+names;
    const label=selected.name, tw=g.measureText(label).width+18;
    const start=clamp(x-tw*.5,5,Math.max(5,w-tw-5));
    const top=y>h*.41?Math.max(4,y-(compact?55:78)):Math.min(h-31,y+(compact?32:54));
    stroke([[x,y],[x,top+12]],gold,1.4);
    dot([x,y],6,ink);dot([x,y],4.2,gold);
    g.fillStyle=gold;g.fillRect(start,top,tw,size+12);
    g.textAlign='center';g.fillStyle=ink;g.fillText(label,start+tw*.5,top+size/2+6);
  }
  if(me&&(group==='all'||close)){
    const point=at(me);
    dot(point,7,ink);dot(point,5,'#e9ffed');dot(point,3,'#05cba9');
  }
  return {hits:hits.reverse(),targets};
}

const streetNotes = {
  square:'Look for the temple tucked between two towers. Its eaves sit below the first line of washing.',
  station:'The railway cuts straight through the flats. Watch the signal change above the platforms.',
  market:'Follow the tanks down from the station. A giant lantern hangs where the canyon bends.',
  steps:'The long stair cuts between the houses. A roof on one side is a pavement on the other.',
  ward:'A tooth lit from inside marks the clinic. The service passages run beneath the waiting rooms.',
  vein:'Follow the red pipes to the gauge. Its dial is eight metres across.',
};

export function mountSurvey(host,data,options={}) {
  const byId=new Map(data.places.map(p=>[p.id,p]));
  const {me,open,visit,back}=options;
  const state={
    yaw:.68, focus:options.initial||'square', group:'all',
    me:me?[me[0]+data.offset[0],me[1],me[2]+data.offset[1]]:null,
  };
  host.classList.add('survey');
  host.innerHTML=
    '<div class="sv-bar">'+(back?'<button data-back>‹ Floor map</button>':'<span class="sv-number" aria-live="polite"></span>')+
    '<div role="group" aria-label="City layers">'+groups.map(([id,n])=>'<button data-range="'+id+'">'+n+'</button>').join('')+
    '</div></div><div class="sv-plot"><canvas aria-label="Rotatable section of Nine Dragon City. Drag to turn or select a district from the list."></canvas>'+
    '<div class="sv-orbit"><button aria-label="Rotate left" data-orbit="-1">↶</button>'+
    '<span>Drag to turn</span><button aria-label="Rotate right" data-orbit="1">↷</button></div></div>'+
    '<div class="sv-notes"><div class="sv-picker"><button data-step="-1" aria-label="Previous place">‹</button>'+
    '<select aria-label="Inspect a district"></select><button data-step="1" aria-label="Next place">›</button></div>'+
    '<div class="sv-file" aria-live="polite"></div></div>';
  const find=q=>host.querySelector(q), canvas=find('canvas'), g=canvas.getContext('2d');
  const picker=find('select'), panel=find('.sv-file');
  let frame=0, down=null, picture={hits:[],targets:[]}, list=[];
  function draw(){
    frame ||= requestAnimationFrame(()=>{frame=0;picture=drawSurvey(g,data,state);});
  }
  function fillOptions() {
    list=data.places.filter(p=>state.group==='all'||p.group===state.group);
    picker.replaceChildren(...list.map(p=>new Option(p.name,p.id)));
    for(const btn of host.querySelectorAll('[data-range]'))
      btn.setAttribute('aria-pressed',String(btn.dataset.range===state.group));
  }
  function choose(id) {
    const p=byId.get(id);
    if(!p)return;
    if(state.group!=='all'&&p.group!==state.group){state.group='all';fillOptions();}
    const built=p.group==='streets';
    const ready=built&&(!open||open.has(id));
    const low=Math.round(p.box.min[1]),high=Math.round(p.box.min[1]+p.box.size[1]);
    const status=ready?(me?'Open':'In this chapter'):built?'Story gate':me?'Beyond this chapter':'Planned district';
    const text=streetNotes[p.id]??upper(p.landmark)+'.';
    const links=data.links.filter(l=>l.a===id||l.b===id);
    const joins=new Map();
    for(const l of links) {
      const dest=l.a===id?l.b:l.a;
      const name=l.crossings ? l.crossings+(l.crossings===1?' crossing':' crossings') : upper(l.how);
      const current=joins.get(dest)??[];
      current.push(name);joins.set(dest,current);
    }
    const exits=Array.from(joins,([dest,types])=>{
      const target=byId.get(dest);
      const planned=p.group!=='streets'||target.group!=='streets';
      const how=types.map(type=>type==='Hoist'?'Hoist ↑':type==='Fall'?'Fall ↓':type).join(' · ')+(planned?' · planned':'');
      return '<button data-join="'+target.id+'"><span>'+target.name+'</span><small>'+how+'</small></button>';
    });
    state.focus=id; picker.value=id;
    const count=find('.sv-number');
    if(count)count.textContent=String(list.indexOf(p)+1).padStart(2,'0')+' / '+String(list.length).padStart(2,'0');
    panel.innerHTML='<div class="sv-state" data-active="'+ready+'"><span>'+status+'</span><span>'+levels(p.levels)+'</span></div>'+
      '<div class="sv-alt"><b>'+low+'–'+high+' <small>m</small></b><span lang="zh-Hant">'+p.zh+'</span></div>'+
      '<p>'+text+'</p>'+
      (ready?'<button class="sv-visit" data-visit>'+(me?'Show on floor map':'Read the district guide')+' →</button>':
        built?'<p class="sv-closed">'+options.locked(id)+'</p>':'')+
      '<div class="sv-head">Connections</div>'+exits.join('');
    find('.sv-notes').scrollTop=0;
    draw();
  }
  function rotate(d){state.yaw+=d;draw();}
  picker.onchange=()=>choose(picker.value);
  host.onclick=e=>{
    const b=e.target.closest('button');
    if(!b||!host.contains(b))return;
    const a=b.dataset;
    if(a.back!==undefined)back?.();
    if(a.visit!==undefined)visit?.(state.focus);
    if(a.join){choose(a.join);picker.focus({preventScroll:true});}
    if(a.range) {
      state.group=a.range;
      fillOptions();
      choose(list.find(p=>p.id===state.focus)?.id??list[0].id);
    }
    if(a.step){
      const i=list.findIndex(p=>p.id===state.focus);
      choose(list[(i+Number(a.step)+list.length)%list.length].id);
    }
    if(a.orbit)rotate(Number(a.orbit)*Math.PI/6);
  };
  canvas.onpointerdown=e=>{
    if(down||e.button!==0)return;
    down={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:state.yaw,drag:false};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(down?.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>5)down.drag=true;
    if(down.drag){state.yaw=down.yaw+(e.clientX-down.x)*4.4/canvas.clientWidth;draw();}
  };
  canvas.onpointercancel=e=>{if(e.pointerId===down?.id)down=null;};
  canvas.onpointerup=e=>{
    if(down?.id!==e.pointerId)return;
    const drag=down.drag;down=null;
    if(drag)return;
    const r=canvas.getBoundingClientRect(), x=e.clientX-r.left,y=e.clientY-r.top;
    g.save();g.resetTransform();
    const hit=picture.hits.find(t=>{path(g,t.poly,true);return g.isPointInPath(x,y);});
    g.restore();
    const dist=p=>Math.hypot(p.x-x,p.y-y);
    const near=picture.targets.filter(p=>dist(p)<16).sort((a,b)=>dist(a)-dist(b))[0];
    if(hit||near)choose((hit??near).id);
  };
  function resize() {
    host.classList.toggle('sv-tall',host.clientWidth<=670);
    draw();
  }
  const watcher=new ResizeObserver(resize);
  watcher.observe(host);watcher.observe(canvas);resize();
  fillOptions();choose(state.focus);
  if(back)find('[data-back]').focus({preventScroll:true});
  return {
    dispose() {watcher.disconnect();cancelAnimationFrame(frame);host.onclick=null;host.replaceChildren();},
    rotate,
  };
}

