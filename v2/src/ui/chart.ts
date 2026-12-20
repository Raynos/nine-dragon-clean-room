import { changes, elevation, section, SECTIONS, type Detour, type Site } from '../chapter/directions';
import { districtAt, lockReason } from '../chapter/connections';
import type { Game } from '../game/game';
import { DISTRICTS, ORDER, floorNear, type District } from '../ground/atlas';
import { vec } from '../ground/city';
import type { P3 } from '../places/build';
import { citySheet, p3, wayOf, type Ahead } from './map';
import type { View } from './map-draw';
import { drawChart, plans, SIGNS, symbol, tint, type Chart, type Hit } from './chart-draw';
import { closeScreen, type Screen } from './screen';
import plan from '../../../docs/v2/city-plan.json';
import { SLICE } from '../../../docs/v2/stack-plan.slice.mjs';
import { mountSurvey, survey, type MountedSurvey } from './volume.mjs';
import './volume.css';
import './chart.css';

const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(n,max));
const xy=([x,,z]:P3):Pair=>[x,z];
type Pair=[number,number];
const HEIGHTS=['+18 to +80 m','+9 to +16 m','+3 to +8 m','0 m','−4 to −16 m','−17 to −25 m','−26 to −34 m','−35 to −48 m','−49 to −60 m'];
const mark=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const districtName=(d:District)=>DISTRICTS[d].name;

export function chartScreen(ahead:Ahead,game:Game): Screen {
  const dir=game.directions;
  let display: MountedSurvey|undefined;
  let root:HTMLElement, canvas:HTMLCanvasElement, chart:Chart, hits:Hit[]=[], watcher:ResizeObserver;
  let frame=0, dpr=1, reason='', pending:Detour|null=null, scope:'walk'|'district'|'city'|'free'='walk';
  const view:View={w:1,h:1,k:1,u:0,v:0};
  const pointers=new Map<number,Pair>();
  const el=(s:string)=>root.querySelector<HTMLElement>(s)!;
  function ask() {
    frame ||= requestAnimationFrame(()=>{
      frame=0; hits=drawChart(canvas.getContext('2d')!,view,dpr,chart);
    });
  }
  function fit(pts:Pair[], max=11) {
    const a=pts.map(p=>p[0]), b=pts.map(p=>p[1]);
    if(!pts.length) return;
    const l=Math.min(...a),r=Math.max(...a),n=Math.min(...b),s=Math.max(...b);
    view.u=(r+l)/2;view.v=(s+n)/2;
    const rim=view.w>600 ? 106:66;
    view.k=clamp(Math.min((view.w-rim)/(r-l+10),(view.h-64)/(s-n+10)),.75,max);
    ask();
  }
  function refit() {
    if(scope==='free'){ask();return;}
    if(scope==='walk' && chart.goal) {
      fit([chart.me.at,...chart.walk,...chart.ride,chart.goal].map(xy)); return;
    }
    const all=scope==='city', available=chart.floors.filter(f=>f.district && chart.open.has(f.district) && (all || f.district===chart.district));
    const cut=available.filter(f=>f.layer===chart.layer);
    const chosen=cut.length ? cut:available;
    if(!chosen.length) {fit([xy(chart.me.at)]);return;}
    fit(chosen.flatMap(({box:[x,z,X,Z]})=>[[x,z],[X,Z]]));
  }
  function size(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (!w||!h) return;
    dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    Object.assign(view,{w,h});refit();
  }
  function hold(){
    view.u=clamp(view.u,-142,144);view.v=clamp(view.v,-108,146);
    scope='free';ask();
  }
  function zoom(f:number,x=view.w/2,y=view.h/2){
    const old=view.k;
    view.k=clamp(old*f,.75,33);
    view.u+=(x-view.w/2)*(1/old-1/view.k);view.v+=(y-view.h/2)*(1/old-1/view.k);hold();
  }
  function layer(i:number,keep=false){
    chart.layer=clamp(i,0,SECTIONS.length-1);
    if(!keep){scope='city';refit();} else ask();
    captions();
  }
  function home(){
    chart.district=districtAt(vec(chart.me.at))??'square';chart.layer=section(chart.me.at[1]);scope='district';refit();captions();
  }
  function district(d:District) {
    chart.district=d;
    const anchor=chart.sites.find(s=>s.district===d&&s.kind==='board');
    if(anchor)chart.layer=section(anchor.at.y);
    scope=anchor?'district':'city';refit();captions();
  }
  function reveal(p:P3) {
    chart.layer=section(p[1]);chart.district=districtAt(vec(p))??chart.district;
    scope='free';fit([xy(p)],12);captions();
  }
  function normal(){
    chart.choice=null;pending=null;reason='';
    Object.assign(chart,wayOf(citySheet(ahead)!,ahead));
    chart.layer=section(chart.me.at[1]);
    chart.district=districtAt(vec(chart.me.at))??'square';
    scope='walk';refit();captions();
  }
  function preview(s:Site){
    chart.choice=s;chart.district=s.district;
    const attempt=dir.preview(s);
    pending=attempt.path??null;reason=attempt.reason??'';
    chart.walk=pending?.ways.line(game.hero.pos,game.nav)?.map(p3)??[];
    chart.ride=[];chart.goal=p3(pending?.at??s.at);
    chart.layer=section(chart.goal[1]);scope='walk';
    root.classList.remove('listing');refit();captions();
  }
  function captions(){
    const {district:d,layer:i,sites,choice,walk}=chart;
    const words=ahead.words(), route=choice?pending:dir.active;
    const what=choice?.name??words?.what??'Explore the district';
    const pin=dir.active, paused=dir.pinReason;
    const detail=reason || (route?Math.round(route.target.left)+' m on foot':pin&&paused?pin.site.name+' · '+paused:words?.far) || '';
    const menu=el('.places');
    const top=menu.scrollTop;
    const isOpen=chart.open.has(d);
    el('.atlas-district').innerHTML='<span lang="zh-Hant">'+DISTRICTS[d].zh+'</span><strong>'+districtName(d)+'</strong>';
    el('.cut-name').innerHTML='<b>'+SECTIONS[i].name+'</b> <span>'+HEIGHTS[i]+'</span>';
    for(const [cmd,off] of [['up',-1],['down',1]] as const) {
      (el('[data-cmd="'+cmd+'"]') as HTMLButtonElement).disabled=!SECTIONS[i+off];
    }
    const rows=sites.map((s,index)=>({s,index})).filter(({s})=>s.district===d);
    const group=(crossings:boolean)=>rows.filter(({s})=>['crossing','locked'].includes(s.kind)===crossings).map(({s,index})=>{
      const info=s.kind==='locked'?('Shut · '+(floorNear(s.at)?.name??'Gate')):s.kind==='crossing'?s.detail||'Open':SIGNS[s.kind][0];
      return '<button data-site="'+index+'" aria-pressed="'+(s===choice)+'" style="--tint:'+tint(s.kind)+'"><i>'+symbol(s.kind)+'</i><span>'+mark(s.name)+'<small>'+mark(info)+' · '+elevation(s.at.y)+'</small></span></button>';
    }).join('');
    const connections=group(true);
    menu.innerHTML=isOpen?'<h4>Places</h4>'+group(false)+(connections?'<h4>Crossings</h4>'+connections:''):
      '<h4>District closed</h4><p>'+mark(lockReason(d as Exclude<District,'square'>))+'</p>';
    menu.scrollTop=top;
    const turns=changes(walk.map(vec));
    const levels=[...new Set([section(chart.me.at[1]),...turns.map(t=>t.to)])];
    el('.altitude').innerHTML=SECTIONS.map((floor,j)=>'<button data-floor="'+j+'" title="'+floor.name+' · '+HEIGHTS[j]+'" aria-label="'+floor.name+'" aria-pressed="'+(i===j)+'" data-route="'+levels.includes(j)+'"></button>').join('');
    const leg=turns.find(t=>t.from===i);
    const label=choice?'Preview':paused?'Pin paused':pin?'Pinned walk':chart.ride.length?'By train':'Tracked';
    const sub=leg && !reason ? ' · '+(leg.to<i?'Up':'Down')+' via '+leg.name:'';
    el('.itinerary').innerHTML='<div class="trip-label">'+label+'</div><b>'+mark(what)+'</b><span>'+mark(detail+sub)+'</span>'+
      (levels.length>1?'<div class="itinerary-levels">'+levels.map(j=>'<button data-floor="'+j+'" aria-pressed="'+(j===i)+'">'+SECTIONS[j].name+'</button>').join('')+'</div>':'')+
      '<div class="trip-actions">'+(choice?(pending?'<button data-cmd="pin">Follow pin</button>':'')+'<button data-cmd="reset">Back</button>':(dir.active?'<button data-cmd="clear">Clear pin</button>':'')+'<button data-cmd="route">See route</button>')+'</div>';
    el('.brief').innerHTML='<button data-cmd="places" aria-expanded="'+root.classList.contains('listing')+'">'+(root.classList.contains('listing')?'Map':'Places')+'</button><span><b>'+mark(what)+'</b><small>'+mark(detail+sub)+'</small></span>'+
      (choice?(pending?'<button data-cmd="pin">Pin</button>':'')+'<button data-cmd="reset">Back</button>':dir.active?'<button data-cmd="clear">Clear</button>':'<button data-cmd="route">Route</button>');
    const controls=el('.chart-tools');
    controls.querySelectorAll<HTMLElement>('[data-cmd="goal"]').forEach(b=>(b as HTMLButtonElement).disabled=!chart.goal);
    el('.map-key').innerHTML='<span><em>▲</em> You</span><span><em>◆</em> Goal</span><span>⇅ Stairs</span><span>┄ Other floor</span><span>'+symbol('rail')+' Train</span><span>'+symbol('locked')+' Shut</span>';
  }
  function pick(x:number,y:number) {
    const delta=(h:Hit)=>Math.hypot(x-h.x,y-h.y);
    const hit=hits.filter(h=>delta(h)<22).sort((a,b)=>delta(a)-delta(b))[0];
    if(hit?.place) {preview(hit.place);return;}
    if(hit?.to!==undefined){layer(hit.to,true);return;}
    const wx=view.u+(x-view.w/2)/view.k, wz=view.v+(y-view.h/2)/view.k;
    const g=canvas.getContext('2d')!;g.resetTransform();
    const f=[...chart.floors].reverse().find(p=>p.layer===chart.layer && p.district && chart.open.has(p.district) && g.isPointInPath(p.path,wx,wz,'evenodd'));
    if (!f) return;
    const at={x:wx,y:f.y,z:wz};
    preview({kind:'street',district:f.district!,at,name:floorNear(at)?.name??'Street pin'});
  }
  function gestures(){
    let moved=false, start:Pair=[0,0];
    const position=(e:PointerEvent|WheelEvent):Pair=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
    canvas.onpointerdown=e=>{
      canvas.setPointerCapture(e.pointerId);start=position(e);moved=!!pointers.size;pointers.set(e.pointerId,start);
    };
    canvas.onpointermove=e=>{
      const a=pointers.get(e.pointerId), b=position(e);
      if (!a) return;
      const other=[...pointers].find(([k])=>k!==e.pointerId)?.[1];
      if(!moved && Math.hypot(b[0]-start[0],b[1]-start[1])<5)return;
      moved=true;pointers.set(e.pointerId,b);
      const k=view.k*(other?2:1);
      view.u-=(b[0]-a[0])/k;view.v-=(b[1]-a[1])/k;
      if(other){
        const gap=(p:Pair)=>Math.max(1,Math.hypot(p[0]-other[0],p[1]-other[1]));
        zoom(gap(b)/gap(a),(b[0]+other[0])/2,(b[1]+other[1])/2);
      } else hold();
    };
    canvas.onpointerup=e=>{if(pointers.delete(e.pointerId)&&!moved&&!pointers.size)pick(...position(e));};
    canvas.onpointercancel=e=>{pointers.delete(e.pointerId);};
    canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*(e.ctrlKey?.009:.0016)),...position(e));},{passive:false});
  }
  function overview(){
    if(display)return;
    const host=document.createElement('div');
    root.classList.add('surveying');root.append(host);
    function back(){
      display?.dispose();display=undefined;host.remove();
      root.classList.remove('surveying');
      el('[data-cmd="overview"]').focus({preventScroll:true});
      ask();
    }
    display=mountSurvey(host,survey(plan.stack,SLICE),{
      initial:chart.district,me:chart.me.at,open:chart.open,locked:lockReason,back,
      visit(d) {
        if(!chart.open.has(d))return;
        back();root.classList.remove('listing');district(d);el('.places').scrollTop=0;
      },
    });
  }
  function command(cmd:string){
    switch(cmd){
      case 'overview':overview();break;
      case 'prev': case 'next': district(ORDER[(ORDER.indexOf(chart.district)+(cmd==='prev'?-1:1)+ORDER.length)%ORDER.length]);el('.places').scrollTop=0;break;
      case 'plus':zoom(1.5);break;
      case 'minus':zoom(1/1.5);break;
      case 'up':case 'down':layer(chart.layer+(cmd==='up'?-1:1));break;
      case 'me':root.classList.remove('listing');home();break;
      case 'city':root.classList.remove('listing');scope='city';refit();captions();break;
      case 'goal':if(chart.goal)reveal(chart.goal);break;
      case 'places':root.classList.toggle('listing');captions();break;
      case 'pin':if(pending){dir.follow(pending);closeScreen();}break;
      case 'clear':dir.follow(null);normal();break;
      case 'reset':normal();break;
      case 'route':root.classList.remove('listing');scope='walk';chart.layer=section(chart.me.at[1]);refit();captions();break;
    }
  }
  return {
    id:'map',name:'Map',zh:'地圖',key:'map',
    icon:'<path d="M3 6l6-2.5 6 2.5 6-2.5v14.5l-6 2.5-6-2.5-6 2.5zM9 3.5v14.5M15 6v14.5"/>',
    open(body){
      root=body;
      const sheet=citySheet(ahead);
      if(!sheet){body.textContent='No street plan available.';return;}
      chart={atlas:sheet.atlas, floors:plans(sheet.atlas), open:new Set(ORDER.filter(d=>game.connections!.isOpen(d))),
        me:ahead.me(),sites:dir.sites(),district:'square',layer:3,choice:null,goal:null,walk:[],ride:[]};
      body.classList.add('chart');
      body.innerHTML='<section class="directory"><div class="chart-city">Nine Dragon City <i>九龍城</i></div>'+
        '<div class="district-row"><button data-cmd="prev" aria-label="Previous district">‹</button><div class="atlas-district"></div><button data-cmd="next" aria-label="Next district">›</button></div>'+
        '<div class="places"></div><section class="itinerary" role="status"></section></section>'+
        '<div class="draft"><div class="chart-tools"><div><button data-cmd="up" aria-label="Higher floor">↑</button><span class="cut-name"></span><button data-cmd="down" aria-label="Lower floor">↓</button></div>'+
        '<section class="altitude" aria-label="Floors, highest first"></section><div><button data-cmd="city">City</button><button data-cmd="me">Me</button><button data-cmd="goal">Goal</button></div></div>'+
        '<div class="drawing"><canvas aria-label="City floor plan. Select an open street or use Places to preview the walk."></canvas>'+
        '<button data-cmd="overview"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/></svg>City section</button>'+
        '<div class="magnify"><button data-cmd="plus" aria-label="Zoom in">+</button><button data-cmd="minus" aria-label="Zoom out">−</button></div></div>'+
        '<div class="map-key"></div></div><div class="brief" role="status"></div>';
      canvas=body.querySelector('canvas')!;
      body.onclick=e=>{
        const btn=(e.target as Element).closest('button');
        if(!btn)return;
        if(btn.dataset.site!==undefined)preview(chart.sites[+btn.dataset.site]);
        if(btn.dataset.floor!==undefined)layer(+btn.dataset.floor,!btn.closest('.altitude'));
        if(btn.dataset.cmd)command(btn.dataset.cmd);
        if(e.detail===0 && !btn.isConnected && root.isConnected) root.querySelector<HTMLElement>('.trip-actions button, [data-cmd="me"]')?.focus();
      };
      normal();gestures();size();
      watcher=new ResizeObserver(size);watcher.observe(canvas);
    },
    close(){display?.dispose();display=undefined;watcher?.disconnect();if(frame)cancelAnimationFrame(frame);frame=0;pointers.clear();hits=[];},
    press(e){
      if(display) {
        if(e.code==='Escape'){el('[data-back]').click();return true;}
        if(e.target instanceof HTMLSelectElement)return false;
        if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
          display.rotate((e.code==='ArrowRight'?1:-1)*Math.PI/12);
          return true;
        }
        return false;
      }
      const keys:Record<string,string>={Equal:'plus',NumpadAdd:'plus',Minus:'minus',NumpadSubtract:'minus',Home:'me',KeyH:'me',End:'goal',KeyG:'goal',PageUp:'up',PageDown:'down',BracketLeft:'down',BracketRight:'up'};
      if(keys[e.code]){command(keys[e.code]);return true;}
      const movement:Record<string,Pair>={KeyW:[0,-1],KeyA:[-1,0],KeyS:[0,1],KeyD:[1,0],ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
      const by=movement[e.code];if(!by)return false;
      view.u+=by[0]*60/view.k;view.v+=by[1]*60/view.k;hold();return true;
    },
  };
}
