// Local /one/ work. Cold saves for the work. Only the separate bank
// sight checks can also start at a stated hour.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { hands, walking } from './firstwalk-miss.mjs';
import { see, sights } from './empty-stop-banks.mjs';

const [base, dir, layout='desktop', route='pier'] = process.argv.slice(2);
const size={desktop:[1440,900],portrait:[402,874],landscape:[874,402]}[layout];
const work='tale/kitchen-line/empty-stop', secret='secret/kitchen-line/timetable';
const bank=sights[route];
const start=bank?.[0]??{
  order:[-176.6,250.17,1.12], blank:[-176.6,250.17,1.12], climb:[-181,250.17,-11.9],
  call:[-163.4,269.47,-7.17], covered:[-171.19,250.17,-12.1],
  relay:[-182.51,250.17,-3.27], table:[-182.51,250.17,-3.27],
  hand:[-168.22,250.17,-28.6], ticket:[-168.22,250.17,-28.6],
  resume:[-163.4,269.47,-7.17], miss:[-163.4,269.47,-7.17],
  platform:[-194.77,250.17,-5.31],
  joint:[-171.85,250.16,-5.15],unfold:[-175.14,250.17,-34.48],
  pier:[-176.6,250.17,1.12],roof:[-163.35,269.47,-7.07],yard:[-168.0,250.17,-22.4],
  well:[65.85,211.06,-1.7],gate:[-181,250.17,-11.9],clock:[-191.4,250.17,.3],
}[route];
const url = new URL(base), session='nine-dragon-v3-spar';
if(!size || !start || !dir || !['localhost','127.0.0.1'].includes(url.hostname))
  throw Error('Give a local game address, a new output folder, layout and walk.');
const input=process.argv[6];
const late=!!bank||['order','blank','call','relay','table','covered','hand','ticket','resume','miss','platform','joint','unfold'].includes(route)||!!input;
const active=!bank&&(late||route==='climb');
url.search='?city=city&mute=1&stories=all'+(late?'':'&from=m7.lift&stand='+start.join(','));
const [width,height]=size, touch=layout!=='desktop';
const busy=async()=>JSON.parse(await ab(session,'session','info','--json')).data?.active;
if(await busy()) throw Error('Spar browser is in use.');
mkdirSync(dir);
const report={route,layout,width,height,url:url.href,errors:[],warnings:[],trace:[],shots:{}};
const nap=ms=>new Promise(done=>setTimeout(done,ms));
async function until(fn, seconds, reason) {
  const end=Date.now()+seconds*1000;
  while(Date.now()<end) { const s=await fn(); if(s) return s; await nap(60); }
  throw Error(reason);
}
let page;
try {
  page=await connect(await browserUrlAsync(session));
  const {send, eval:read}=page;
  page.on(m=>{
    if(m.method==='Runtime.exceptionThrown') report.errors.push(m.params.exceptionDetails.text);
    if(m.method==='Runtime.consoleAPICalled' && ['warning','error'].includes(m.params.type)){
      const text=m.params.args.map(a=>a.value??a.description).join(' ');
      if(m.params.type==='error'||/not painted|painter broke|kitchen-line|empty-stop|failed to load|Preparing |cannot be dressed/i.test(text)) report.errors.push(text);
      else report.warnings.push({text,time:m.params.timestamp,at:report.trace.at(-1)});
    }
  });
  const centre=(css,text)=>read(`(() => {
    const e=[...document.querySelectorAll(${JSON.stringify(css)})].find(q=>q.getClientRects().length && !q.disabled && q.innerText.includes(${JSON.stringify(text)}));
    if(!e) return null;
    const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};
  })()`);
  const sample=async()=>{
    const p=await read(`(() => {
      const o=one,g=o.game,h=g.hero,r=o.screen.renderer;
      const dress=window.__city?.dress, house=dress?.all?.get('kitchen-line');
      const train=house?.looks?.things?.find(q=>q?.children?.some(c=>c.name==='Passing train'));
      const cars=train?.children[0], list=Array.from({length:cars?.count??0},(_,i)=>cars.instanceMatrix.array[i*16+12]);
      return {...h.pos, yaw:g.cam.yaw,pitch:g.cam.pitch,eye:g.camera.position.toArray(),
        arm:g.cam.arm,shown:g.cam.heroShown,cramped:g.cam.cramped,hub:{...g.cam.hub},stance:h.st,umbrella:h.umbrella,
        train:train?.visible,cars:list,serving:train?.children[2]?.visible,
        prompt:o.playing?.prompt?.text,word:o.playing?.use?.()?.word,grapple:h.zip?.a?.id,
        jobs:o.visit.file.mine.live.get('street-life')?.entries,
        loaded:dress?.stands('kitchen-line'),street:house?.group?.visible,phone:g.told.phone,
        hp:h.vital.hp,dead:h.dead,grounded:h.grounded,time:g.fight.time,
        calls:r.info?.render?.drawCalls,triangles:r.info?.render?.triangles};
    })()`);
    report.trace.push(p);return p;
  };
  const shot=async name=>{
    const p=await sample();
    report.shots[name]={...p,...await read(`(() => {
      const g=one.game, cam=g.camera, person=one.visit.earner.person;
      return {body:document.body.innerText, word:one.playing?.use?.()?.word,
        hour:one.visit.hour, coins:person.coins,xp:person.xp,level:person.level,heard:g.fight.heard,
        fov:cam.fov, zoom:cam.zoom, gpu:one.screen.renderer.backend?.isWebGPUBackend,
        clock:one.visit.city.clock.hour(),near:cam.near,
        projection:cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).elements,
        items:g.scene.getObjectByName('kitchen/short cord')?.parent?.children.map(c=>[c.name,c.visible,c.position.toArray(),c.rotation.z]),
        relay:g.scene.getObjectByName('kitchen/211 m return')?.visible};
    })()`)};
    writeFileSync(join(dir,name+'.jpg'),await page.shot(width,height,1,87));
  };
  const key=(type,k)=>send('Input.dispatchKeyEvent',{type,code:'Key'+k,key:k.toLowerCase(),windowsVirtualKeyCode:k.charCodeAt(0)});
  const finger=(type,p)=>send('Input.dispatchTouchEvent',{type,touchPoints:p?[{id:1,...p}]:[]});
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:touch?2:1,mobile:touch});
  if(touch) await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  if(late) {
    const {kept}=JSON.parse(readFileSync(input??new URL('../saves/all-over.json',import.meta.url),'utf8'));
    const k='test-one.both-hands.hero.1';
    const hero=typeof kept[k]==='string'?JSON.parse(kept[k]):kept[k];
    const at=hero.parts.spot.at={x:start[0],y:start[1],z:start[2]};
    kept[k]=hero;
    kept['test-one.stood']={place:'city',at,facing:0,name:'Kitchen Line'};
    report.fixture=input??'all-over';
    if(bank) {
      if(input)throw Error('Use a separate sight fixture');
      kept['test-one.both-hands.city.1'].parts.time.t=report.timeSeed=bank[3];
    }
    await page.initScript(`if(location.origin===${JSON.stringify(url.origin)}&&!localStorage.length)
      for(const [key,v] of Object.entries(${JSON.stringify(kept)})) localStorage.setItem(key,typeof v==='string'?v:JSON.stringify(v));`);
  }
  await page.open(url.href);
  let last=0;
  await until(async()=>{
    if(await read(`!!window.one?.game?.hero?.grounded && !one.veiled && one.playing?.hands==='all' &&
      document.body.classList.contains('mmo-on') && !document.body.classList.contains('loading')`)) return true;
    if(late && Date.now()-last>1900) {
      const p=await read(`(() => {
        const e=Array.from(document.querySelectorAll('button')).find(q=>q.getClientRects().length && !q.disabled && /^(Continue|Play)/.test(q.innerText));
        if(!e) return;
        const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};
      })()`);
      if(!p) return;
      last=Date.now();
      if(touch) {await finger('touchStart',p);await nap(120);await finger('touchEnd');}
      else for(const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1});
    }
  },85,'No street after loading');
  await nap(1250);
  const stick=touch&&await until(()=>read(`(() => {
    const b=document.querySelector('#touch .ring')?.getBoundingClientRect();
    return b?.width&&{x:b.x+b.width/2,y:b.y+b.height/2};
  })()`),5,'No touch ring');
  const press=async p=>{
    if(touch) {await finger('touchStart',p);await nap(110);await finger('touchEnd');}
    else for(const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1});
  };
  const controls={sample,key,finger,nap,touch,report,stick,until,press,centre};
  const {face:swipe,hint,use,row}=hands(controls), {steer,step,pause}=walking(controls,start[1]-1);
  let mouse=width-60, mouseY=height*.5;
  const face=async yaw=>{
    if(touch) return swipe(yaw);
    if(!await read('!!document.pointerLockElement')){
      mouse=width-60;mouseY=height*.5;
      for(const type of ['mouseMoved','mousePressed','mouseReleased'])
        await send('Input.dispatchMouseEvent',{type,x:mouse,y:height*.5,button:type==='mouseMoved'?'none':'left',clickCount:1});
      await until(()=>read('!!document.pointerLockElement'),3,'Mouse look did not start');
    }
    for(let i=0;i<16;i++){
      const dx=(await sample()).yaw-yaw;
      const turn=Math.atan2(Math.sin(dx),Math.cos(dx));
      if(Math.abs(turn)<.04) return;
      mouse+=Math.max(-238,Math.min(238,Math.round(turn/.0023)));
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:mouse,y:mouseY});
      await nap(120);
    }
    throw Error('Could not turn the camera');
  };
  const tilt=async pitch=>{
    for(let i=0;i<9;i++){
      const delta=(await sample()).pitch-pitch;
      if(Math.abs(delta)<.035) break;
      if(touch){
        const p={x:width*.55,y:height*.47};
        await finger('touchStart',p);
        await finger('touchMove',{x:p.x,y:p.y+Math.max(-65,Math.min(65,106*delta))});
        await finger('touchEnd');
      }else{
        mouseY+=Math.max(-175,Math.min(175,Math.round(delta/.0023)));
        await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:mouse,y:mouseY,button:'none'});
      }
      await nap(190);
    }
    await nap(390);
  };
  const view=async(name,yaw,pitch)=>{
    await face(yaw);
    if(pitch!==undefined)await tilt(pitch);
    await nap(380);
    await shot(name);
  };
  const go=async (x,z,r=.29,ms=4800)=>step(x,z,p=>Math.hypot(x-p.x,z-p.z)<r,ms);
  await shot('arrival');
  const a=report.shots.arrival;
  if(a.dead || Math.hypot(a.x-start[0],a.y-start[1],a.z-start[2])>1.1) throw Error('Wrong starting floor');
  const half=Math.PI/2;

  const save = async name=>{
    await nap(680);
    const kept=await read("Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('test-one.')))");
    if(!kept['test-one.both-hands.hero.1']) throw Error('No ordinary save for this hero');
    writeFileSync(join(dir,name+'.json'),JSON.stringify({kept})+'\n');
  };
  const phase=async (step,id=work)=>{
    const p=await until(async()=>{
      const p=await sample();
      const q=p.jobs?.[id];
      return (step==='won'?q?.result==='won':q?.step===step)&&p;
    },6,'Missing '+step+' for '+id);
    return p.jobs[id];
  };
  const walk=async (x,z)=>{
    for(let i=0;i<3;i++){
      await go(x,z,.34,9200);
      const q=await pause();
      if(Math.hypot(x-q.x,z-q.z)<.57) return;
    }
    throw Error('Missed '+x+', '+z);
  };
  const down=p=>touch?finger('touchStart',p):key('keyDown','E');
  const up=()=>touch?finger('touchEnd'):key('keyUp','E');
  const choose=async(word,item)=>{
    await use(word);
    await row(item);
  };
  const hold=async(word,next,id=work)=>{
    const p=await hint(word);
    await down(p);
    try{await phase(next,id);}finally{await up();}
    await nap(350);
  };
  const fold=async()=>{
    await use('Turn the boil');
    await hint('Left');
    if(touch){
      await finger('touchStart',stick);await finger('touchMove',{x:stick.x-60,y:stick.y});
    } else await key('keyDown','A');
    try{await hint('Set the flame');}finally{if(touch)await finger('touchEnd');else await key('keyUp','A');}
    await shot('simmer');
    await use('Set the flame');
    await phase('punch');
    await nap(480);await shot('slip');
  };
  const hook=async(x,y,z,minY,id)=>{
    const p=await sample(), dx=p.x-x,dz=p.z-z;
    await face(Math.atan2(dx,dz));
    await tilt(Math.atan2(y-p.y-1.15,Math.hypot(dx,dz)));
    await shot(id);
    if(touch)await press(await until(()=>centre('#touch .button.grapple',''),3,'No hook'));
    else {await key('keyDown','Q');await nap(110);await key('keyUp','Q');}
    const path=[];
    await until(async()=>{
      const q=await sample();if(q.grapple)path.push(q.grapple);
      return q.grounded&&q.y>minY&&(id!=='south'||q.z>4.8);
    },5,'Missed the hook '+id);
    await nap(360);
    await shot('on-'+id);
    (report.hooks??=[]).push({id,actual:path});
  };
  if(bank){
    await see({route,read,until,view,shot,sample,report,nap});
  }else if(['order','blank'].includes(route)){
    await view('wok',-2.65);
    await walk(-178.81,.92);
    await view('counter',Math.PI,-.09);
    await choose('A bowl for','Save him a bowl');
    await phase('flame');
    await fold();
    await walk(-179.08,-.75);
    await walk(-184.94,-.78);
    await walk(-184.97,3.69);
    await view('strip',-2.51,-.042);
    await choose('Lay the slip','The clock');
    await phase('punch');
    await shot('wrong');
    await choose('Lay the slip','The blank');
    await phase('side');
    await choose('Send Yan',route==='order'?'Use the high':'Walk through');
    await phase(route==='order'?'call':'cover');
    await shot('ticket');
    await save('ticket');
  }else if(route==='joint'||route==='climb'){
    if(route==='joint'){
      await view('hiss',.7,.28);
      await choose('A hiss','Follow the paper');
      await phase('high',secret);
      await save('corner');
      await walk(-181.8,-4.42);
      await walk(-184.16,-4.5);
      await walk(-184,-11.9);
      await walk(-181,-11.9);
    }
    await hook(-175.8,258.35,-13.5,256.9,'gate');
    await hook(-174.6,270.75,-11.5,269.3,'roof');
    await tilt(-.2);
    await walk(-171.5,-10.08);
    if(route==='climb'){
      await walk(-163.24,-10.08);
      await walk(-163.24,-7.11);
      await view('cord',Math.PI);
    }else{
      await walk(-171.37,-6.89);
      await view('corner',Math.PI,-.19);
      await hold('Turn the stained','cross',secret);
      await hook(-171.5,271.6,2.6,269.3,'south');
      await walk(-171.4,6.76);
      await view('bars',Math.PI,-.2);
      await choose('Match the rivets','One long');
      await phase('cross',secret);
      await shot('old');
      await choose('Match the rivets','Two short');
      await phase('unfold',secret);
      await save('address');
    }
  }else if(route==='unfold'){
    await phase('unfold',secret);
    await view('fold',0,-.34);
    await hold('Unfold the stained','won',secret);
    await shot('seat');
    await walk(-175.12,-35.68);
    await hint('Open');
    await shot('box');
  }else if(route==='covered'){
    await phase('cover');
    await view('passage',half);
    await hold('Tuck the cloth','window');
    await walk(-169.17,-15.81);
    await walk(-169.14,-19.36);
    await walk(-167.52,-19.52);
    await walk(-167.43,-22.36);
    await walk(-168.62,-22.15);
    await view('window',1.25,-.16);
    await use('Hand it through');
    await hint('Hold for open hand');
    await nap(245);
    await shot('steam');
    await hold('open hand','supper');
    await shot('out');
    await save('supper');
  }else if(['relay','table'].includes(route)){
    await phase('supper');
    await view('leaf',1.55);
    await choose('A place for the runner',route==='relay'?'Send a stack':'Set out the folding');
    const item=await phase('won');
    if(item.choice!==route)throw Error('Wrong kitchen response');
    await nap(1200);
    await shot('choice');
    await save('served');
    await use('See who is sitting');
    await shot('after');
    await walk(-183.42,-1.34);
    await walk(-185.47,-1.46);
    await view('reverse',-1.03);
  }else if(['hand','ticket'].includes(route)){
    const lids='job/kitchen-line/lids', train='job/kitchen-line/window';
    const fit=async(i,word,part)=>{
      await choose('Fit a lid',word);
      await phase('steam-'+i,lids);
      await shot('rim-'+i);
      await use('Lower the '+part);
      await hint('steam draws in');
      await nap(260);
      await hold('steam draws in',i===2?'won':'match-'+(i+1),lids);
      await shot('seated-'+i);
    };
    const move=async (...path)=>{for(const [x,z] of path)await walk(x,z);};
    await view('rack',2.28);
    if(route==='hand'){
      await choose('Three dented lids','Take the three');
      await phase('match-0',lids);
    } else {
      await choose('Next train','Take the slip');
      await phase('pack',train);
    }
    await move([-169.24,-27.49],[-170.18,-24.12],[-168.31,-24.03],[-168.62,-22.15]);
    await view('ladle',1.25);
    if(route==='hand'){
      await choose('Fit a lid','Try two little');
      await phase('match-0',lids);
      await shot('slips');
      await fit(0,'Try a long','broad');
      await move([-168.31,-24.03],[-171.01,-24.08],[-171.22,-22.41],[-172.04,-21.22],
        [-172.23,-20.08],[-169.84,-19.59],[-169.17,-15.81],
        [-171.19,-12.1],[-171.85,-5.15],[-171.8,-.78],[-179.11,-.77],[-178.9,.93]);
      await view('wok',Math.PI);
      await fit(1,'Try a thumbprint','deep');
      await move([-179.08,-.75],[-184.94,-.78],[-184.74,5.53]);
      await view('slip',-2.12,-.1);
      await fit(2,'Try two little','narrow');
      await save('quiet');
    }else{
      await choose('Choose a hot bowl','Steamed rice');
      await phase('pack',train);
      await shot('wrong');
      await choose('Choose a hot bowl','Congee');
      await hold('Wrap the congee','call',train);
      await shot('covered');
      await save('hot');
    }
  }else if(route==='platform'){
    const train='job/kitchen-line/window';
    await phase('late',train);
    await view('porter',1.74);
    await hold('Hand over','won',train);
    const item=await phase('won',train);
    if(item.choice!=='platform')throw Error('Wrong delivery');
    await save('paid');
  }else if(route==='miss'){
    const train='job/kitchen-line/window';
    await phase('call',train);
    await view('cord',Math.PI,-.08);
    await choose('Call the window','Flag down the train');
    await phase('pass',train);
    await until(async()=> (await sample()).serving,51,'No sash');
    await hint('Window open',5);
    await shot('open');
    await until(async()=> (await sample()).jobs[train]?.step==='late',36,'Missed order lost');
    await shot('late');
    await save('late');
    const stopped=report.shots.open.cars[0];
    await until(async()=>Math.abs((await sample()).cars[0]-stopped)>37,9,'Train remained at the stop');
    await shot('gone');
    const run=report.trace.filter(p=>p.time>=report.shots.cord.time && p.cars?.length);
    const direction=Math.sign(run.at(-1).cars[0]-stopped);
    for(const [i,q] of run.entries()){
      if(q.cars.length!==9 || q.cars.some((x,j)=>Math.abs(x-q.cars[0]+direction*j*18.9)>.002))
        throw Error('Extra or misplaced car');
      if(i && (q.cars[0]-run[i-1].cars[0])*direction<-.002)throw Error('Train reversed');
    }
    if(report.shots.gone.serving || report.shots.late.coins!==a.coins) throw Error('Stale hatch or paid before delivery');
  }else if(['call','resume'].includes(route)){
    await phase(route==='resume'?'pass':'call');
    await view('cord',Math.PI);
    if(route==='call')await choose('Signal the blank','Pull the order cord');
    await phase('pass');
    await save('waiting');
    const first=await hint('raise the bowl');
    await down(first);
    try {await until(async()=> (await sample()).prompt?.includes('Hold to lift'),5,'No tray'); await shot('pull');}
    finally {await up();}
    await nap(550);
    await shot('release');
    if(!(await sample()).jobs[work] || (await sample()).jobs[work].step!=='pass')throw Error('A release spent the order');
    await down(await hint('bowl'));
    try {
      await until(async()=>{
        const q=await sample();
        if(q.eye[1]>276 && !report.shots.rise) await shot('rise');
        if(q.prompt?.includes('Wait for the white')&&!report.shots.wait) await shot('wait');
        if(q.prompt?.includes('far hand')&&!report.shots.take) await shot('take');
        const elapsed=q.time-(report.shots.take?.time??Infinity);
        if(elapsed>1.05&&!report.shots.sill)await shot('sill');
        if(elapsed>1.74&&!report.shots.recv)await shot('recv');
        if(q.jobs[work]?.step==='late')throw Error('Missed service');
        return q.jobs[work]?.step==='supper';
      },51,'No open window');
    } finally {await up();}
    await nap(550);await shot('out');await save('supper');
  }else
  if(route==='pier'){
    await view('wok',-2.65);
    await go(-178.81,.92);await pause();await view('counter',Math.PI);
    await go(-179.08,-.66);await pause();await view('round',0);
    await go(-181.03,-.74);await pause();await view('clock',Math.PI/2);
  }else if(route==='yard'){
    await view('stove',1.25);
  }else if(route==='roof'){
    await view('line',Math.PI);
    await tilt(.82);await shot('above');
    await tilt(-.24);await go(-163.69,-9.07);await pause();await view('wide',2.46);
  }else if(route==='well'){
    await view('rack',-.74,-.32);
    if(input){
      const item=await phase('won');
      if(item.choice!=='relay' || !report.shots.rack.relay)throw Error('Missing dishes');
      await use('Read the mark');
      await nap(360);
      await shot('mark');
      await view('behind',.87,-.21);
    }
  }else if(route==='gate'){
    await view('trestle',-1.37);
  }else if(route==='clock')await view('clock',1.55);
  await shot('finish');
  const b=report.shots.finish;
  if(!b.grounded || report.trace.some(p=>p.hp!==a.hp || p.dead)) throw Error('Injury or missed landing');
  if((!active || route==='unfold' || route==='joint') && (b.xp!==a.xp || b.coins!==a.coins)) throw Error('Economy changed');
  if(late) await save('finish');
  if(report.errors.length) throw Error('Unexpected loading or paint errors');
  console.log(layout,route,Object.keys(report.shots).length,'frames',b.x,b.y,b.z,b.hp);
} catch(error) {
  report.failure=error.message;
  if(page) report.body=await page.eval('document.body.innerText').catch(()=>null);
  if(page) await page.shot(width,height,1,85).then(data=>writeFileSync(join(dir,'failure.jpg'),data)).catch(()=>{});
  console.log(route,report.failure,report.trace.at(-1),report.errors);process.exitCode=1;
} finally {
  page?.close();await closeSession(session);
  await until(async()=>!(await busy()),6,'Browser did not close');
  writeFileSync(join(dir,'trace.json'),JSON.stringify(report,null,2)+'\n');
}
