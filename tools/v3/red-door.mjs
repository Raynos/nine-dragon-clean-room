// Fresh starts on public ground before and after the break. All movement,
// camera and work below use CDP player input. Each route owns one browser.
// node tools/v3/red-door.mjs http://localhost:54102/one/ <fresh output> road portrait
import {mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {ab, browserUrlAsync, closeSession, connect} from '../media/cdp.mjs';
import {hands, walking} from './firstwalk-miss.mjs';
import {stairs} from './red-door-stairs.mjs';

const [base,dir,route='wings',layout='desktop']=process.argv.slice(2);
// The clear lane 1.8 m out from the kitchen wall, behind the theatre.
const kitchen=s=>[168.66-.5123*s+.8588*1.8,192.05,20.71-.8588*s-.5123*1.8];
const visits={
  shutters:{at:kitchen(4),yaw:2.1},
  wings:{at:[163.78,192.05,42.66],yaw:-.82},
  road:{at:[115,250.28,-65.8],yaw:-2.3,from:'m7.lift'},
  roadLater:{at:[115,250.28,-65.8],yaw:-2.3,from:'m9.ride'},
  mask:{at:[135.54,192.10,1.51],yaw:-1.67},
  slit:{at:[134.18,192.1,14.9],yaw:-1.9},
  empty:{at:[134.18,192.1,14.9],yaw:-1.9,from:'m9.ride'},
  lower:{at:[134.18,192.1,14.9],yaw:-1.9,from:'m9.ride'},
  apron:{at:[95.98,64.08,14.83],yaw:-.32,from:'m9.ride'},
  back:{at:[94.23,64.08,25.53],yaw:-2.55,from:'m7.lift'},
};
const visit=visits[route];
const sizes={desktop:[1440,900],portrait:[402,874],landscape:[874,402]};
if (!sizes[layout] || !visit || !dir || !['localhost','127.0.0.1'].includes(new URL(base).hostname))
  throw new Error('Give a local game address, fresh output folder, route and layout.');
const [width,height] = sizes[layout], touch = layout!=='desktop';
const url = new URL(base); url.search = '?city=city&mute=1&stories=all&from='+(visit.from??'m5.meter')+'&stand=' + visit.at.join(',');
const session='nine-dragon-v3-minute';
const busy = async()=>JSON.parse(await ab(session,'session','info','--json')).data?.active;
if (await busy()) throw new Error('Red Door walkthrough is still in use.');
mkdirSync(dir);
const report = { route, layout, width, height, url:url.href, errors:[], warnings:[], trace:[] };
const nap = ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn,secs,reason) {
  for(let end=Date.now()+secs*1000;Date.now()<end;) {
    const q=await fn(); if(q) return q;
    await nap(60);
  }
  throw new Error(reason);
}
let page;
try {
  page=await connect(await browserUrlAsync(session));
  const {send, eval:read}=page;
  page.on(m=>{
    if(m.method==='Runtime.exceptionThrown') report.errors.push(m.params.exceptionDetails.text);
    if(m.method==='Runtime.consoleAPICalled' && ['warning','error'].includes(m.params.type)) {
      const message=m.params.args.map(q=>q.value??q.description).join(' ');
      if(m.params.type==='error'||/street-life|Preparing |not painted, the plain boxes stay|goes on without|cannot be dressed/i.test(message)) report.errors.push(message);
      else report.warnings.push(message);
    }
  });
  const centre=(css,text)=>read(`(() => {
    const e=[...document.querySelectorAll(${JSON.stringify(css)})].find(q=>q.getClientRects().length && !q.disabled && q.innerText.includes(${JSON.stringify(text)}));
    if(!e) return null;
    const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};
  })()`);
  const sample=async()=>{
    const p=await read(`(() => {
      const h=one.game.hero;
      return {...h.pos, hp:h.vital.hp,dead:h.dead,grounded:h.grounded,yaw:one.game.cam.yaw,hook:h.hook?.id};
    })()`);
    report.trace.push(p);return p;
  };

  const state=()=>read(`(() => {
    const g=one.game, story=one.visit.file.mine.live.get('street-life')?.entries??{};
    const props=g.scene.children.flatMap(c=>c.children.filter(p=>p.visible&&p.name.startsWith('Audience / ')).map(p=>({
      name:p.name.slice(11),angle:[p.rotation.x,p.rotation.y,p.rotation.z],height:p.scale.y,
      origin:p.matrixWorld.elements.slice(12,15),
      triangles:p.children.reduce((n,q)=>n+(q.isMesh&&q.visible?(q.geometry.index?.count??q.geometry.getAttribute('position').count)/3:0),0),
    })));
    return {hands:one.playing.hands,prompt:one.playing.prompt?.text,word:one.playing.use?.()?.word,
      body:document.body.innerText,props,story:story['tale/red-door/audience'],programme:story['secret/red-door/programme'],
      mask:story['job/red-door/mask'],job:story['job/red-door/understudy'],
      hour:one.visit.hour,coins:one.visit.earner.person.coins,time:one.visit.city.clock.now,fighting:g.fight.fighting,
      hp:g.hero.vital.hp,pitch:g.cam.pitch,arm:g.cam.arm,phone:g.told?.phone,gpu:!!one.screen.renderer.backend?.isWebGPUBackend,
      camera:{eye:g.camera.position.toArray(),quaternion:g.camera.quaternion.toArray(),
        fov:g.camera.fov,aspect:g.camera.aspect,hub:{...g.cam.hub},shoulder:{...g.cam.shoulder},
        project:g.camera.projectionMatrix.clone().multiply(g.camera.matrixWorldInverse).elements},
      draws:one.draws?.calls,triangles:one.draws?.triangles,inputs:window.redInputs};
  })()`);
  const shot=async name=>{
    report[name]={...await state(),at:await sample()};
    writeFileSync(join(dir,name+'.jpg'),await page.shot(width,height,1,86));
  };
  const press=async p=>{
    if(touch) {await finger('touchStart',p);await nap(116);await finger('touchEnd');}
    else for(const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1});
  };
  const finger=(type,p)=>send('Input.dispatchTouchEvent',{type,touchPoints:p?[{id:1,...p}]:[]});
  const key=(type,k)=>send('Input.dispatchKeyEvent',{type,code:'Key'+k,key:k.toLowerCase(),windowsVirtualKeyCode:k.charCodeAt(0)});
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:touch?2:1,mobile:touch});
  if(touch) await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await page.open(url.href);
  await until(()=>read(`!!window.one?.game?.hero?.grounded && !one.veiled && one.playing?.hands === 'all' &&
    document.body.classList.contains('mmo-on') && !document.body.classList.contains('loading')`),115,'No street after loading');
  await nap(1000);
  const stick=touch&&await until(()=>centre('#touch .ring',''),8,'No stick');
  report.coarse=await read('matchMedia("(pointer: coarse)").matches');
  if(report.coarse!==touch)throw Error('Wrong pointer type');
  const controls={sample,key,finger,touch,stick,nap,centre,until,report,press};

  const { step,pause,steer }=walking(controls,60);
  const face=look({read,send,width,height,touch,nap,finger,until});
  const {use,row,hint}=hands(controls);
  await read(`(() => {
    const counter=window.redInputs={keys:0,mouse:0,touch:0};
    for (const [type,name] of [['keydown','keys'],['mousemove','mouse'],['touchstart','touch']])
      window.addEventListener(type,()=>counter[name]++,true);
  })()`);
  const go=async(x,z)=>{
    // On a cold Vite crossing a long frame can delay the key release.
    // Record the overshoot and steer back, keeping that frame in the trace.
    for(let i=0;i<3;i++){
      await step(x,z,undefined,9100);
      const q=await pause();
      if(q.dead||q.hp<report.arrival.hp)throw Error('Unsafe approach at '+x+', '+z);
      if(Math.hypot(q.x-x,q.z-z)<.62)return;
      (report.overshoots??=[]).push({x,z,stopped:q});
    }
    throw Error('Could not stop near '+x+', '+z);
  };
  const hold=async(word,ms)=>{
    const p=await until(()=>centre('.hint-box',word),4,'No prompt '+word);
    if(touch)await finger('touchStart',p);else await key('keyDown','E');
    try{await nap(ms);}finally{if(touch)await finger('touchEnd');else await key('keyUp','E');}
    await nap(425);
  };
  const view=async(name,yaw,pitch)=>{if(yaw!=null)await face(yaw,pitch);await nap(585);await shot(name);};
  await view('arrival',visit.yaw);
  const [x,y,z]=visit.at,p=report.arrival.at;
  if(p.dead||Math.hypot(p.x-x,p.y-y,p.z-z)>1.8)throw Error('Wrong floor at arrival');
  const menu=async(word,choice,name)=>{
    await use(word);
    if(name) {await until(()=>centre('button.menu-row',choice),5,'No choice '+choice);await shot(name);}
    await row(choice);
  };
  const dial=async(start,done,left=false)=>{
    await use(start);await hint(left?'Left to':'Right to');
    await steer(left?-1:1,0);
    try{await hint(done,6);}finally{await steer(0,0);}
    await shot('aligned');await use(done);
    await until(async()=>(await state()).hands==='all',3,'Dial remained in the player’s hands');
  };
  const bell=async(start,name)=>{
    await use(start);
    await until(async()=>(await state()).hands==='none',3,'No waiting turn');
    await nap(275);await shot(name);
    const p=await hint('',4);
    if(touch)await finger('touchStart',p);else await key('keyDown','E');
    try{await until(async()=>(await state()).hands==='all',7,'Missed the moving latch');}
    finally{if(touch)await finger('touchEnd');else await key('keyUp','E');}
    await nap(580);
  };
  const result=async(id,choice,paid)=>{
    const r=await state(), w=r[id];
    if(w?.choice!==choice||w?.result!=='won'||(w.paid??[]).join()!==paid||w.pending||
       r.hands!=='all'||r.hp!==report.arrival.hp||r.fighting) throw Error('Unexpected receipt for '+id);
  };
  if(['wings','road','roadLater'].includes(route)){
    const late=route!=='wings', lids=route==='roadLater'||!late&&touch;
    const ready=late?'Three loose panels':'Laughter behind the flats';
    if(late){
      await go(122,-59.9);await view('crossing',-2.29,-.13);
      await go(128.5,-54.5);await view('leaves',2.62,-.17);
    }else await view('mirror',-.85,-.21);
    await menu(ready,'Leave it for now','invitation');
    if((await state()).story)throw Error('Reading the invitation accepted the part');
    await menu(ready,late?'Unfold the waiter':'Take the spare part');
    await shot('waiter');
    await dial(late?'Unfold the spoon':'Draw the first screen','Pin here',true);
    if(!late) {await view('actor',-1,.04);await go(165.48,45.5);await view('second',-.65,-.07);}
    await bell(late?'Unfold the umbrella':'Open the second screen','umbrella');
    if(!late) await go(165.985,46.08);
    await menu('Name the other waiter','Fen, in the wings','audition');
    await shot('retry');
    if(report.retry.story?.step!=='waiter'||report.retry.coins!==report.arrival.coins)throw Error('Wrong answer advanced');
    await menu('Name the other waiter','Ah Tim, the cook');
    await menu('Give the neighbours a show',late?(lids?'Polish the lids':'Tie the three leaves'):(lids?'Turn the lids up':'Take the screen'),'final');
    await result('story',lids?'lids':'screen','first');
    await view('after',late?2.61:-.99,-.17);
    if(late){
      await use('Read the tie');
      await go(134,-51.5);await view('steps',.99,-.14);
      await go(128.5,-54.5);await view('back',2.61,-.17);
      const names=report.back.props.map(q=>q.name);
      if(!names.includes(lids?'bright row':'leaf 2')||names.includes('silence')!==(route==='road'))
        throw Error('Missing return or mourning prop');
    }else{
      await use('Try the punch');
      await go(163.79,42.66);await view('back',-.82,.06);
      await view('opposite',2.31,.17);
    }
    if(report.after.coins!==report.back.coins)throw Error('Repeat pay');
  }
  if(route==='mask'){
    await menu('Fit a prop mask','Hang the blank','request');
    await view('shape',-1.74,-.15);
    await menu('Read the silhouette','Use the wide cheeks');
    await shot('wide');
    if(report.wide.mask?.step!=='match')throw Error('Wrong silhouette counted');
    await menu('Read the silhouette','Use the long chin');
    await dial('Adjust the eye band','Knot the band',true);
    await view('dry',2.84,-.18);
    await go(132,13.5);await go(132.52,13.97);
    await view('pin',-Math.PI/2,-.23);
    await hold('Pin the mask',845);
    await result('mask','boat','job');
    await shot('drying');
    await use('Trace the brush');
    await go(134.18,14.9);
  }
  if(['mask','slit','empty','lower'].includes(route)){
    await view('guide',-.96,.03);
    await use('Turn ');
    if((await state()).programme)throw Error('Wrong angle counted');
    // The high sign is seen from the player's shoulder. Keep both
    // observations. With the wide lens take a short step to the left.
    await view('first-rim',-2.275,.783);
    if(width>height)await go(134.594,14.412);
    await view('rings',-2.275,width>height?.783:.856);
    await use('Sight through the flats');
    await shot('directions');
    if(report.directions.programme?.step!=='paper')throw Error('No route from the rings');
    if(route==='slit'||route==='lower') {
      // Follow the public flights to street 158, then down the second
      // stair to 64 after the change. There is no save or travel hop.
      const below=route==='lower';
      const road=stairs(below);
      const photos={ first:[-1.05,-.54], landing:[2.02,-.42], street:[-.87,-.31], door:[.97,-.18],
        middle:[-.86,-.45], foot:[1.1,-.21], trunk:[-2.48,-.37] };
      const cross=async q=>{
        const p=await step(q.x,q.z,undefined,5900);
        if(p.hp!==report.arrival.hp||Math.abs(p.y-q.y)>.73)throw Error('Unsafe stair at '+[q.x,q.y,q.z]);
      };
      await face(3,-.24);
      for(const q of road.slice(1)){
        await cross(q);
        if(!q.view)continue;
        const actual=await pause();
        if(Math.abs(actual.y-q.y)>.45)throw Error('Missed the '+q.view+' landing');
        if(photos[q.view])await view(q.view,...photos[q.view]);
        if(q.view==='door'&&below){
          if(report.door.prompt==='Open the folded paper'||report.door.word==='Open the folded paper')
            throw Error('The programme came back');
          await face(2.37,-.23);
        }
      }
      await hold(below?'Open the prop trunk':'Open the folded paper',883);
      await result('programme','backwards','');
      await shot('reversed');
      if(report.reversed.coins!==report.arrival.coins)throw Error('Second discovery purse');
      if(!below){
        await face(-1.73,.17);
        for(const q of [...road].reverse().slice(1)){
          await cross(q);
          if(q.view)await pause();
        }
        await view('home',-2.275,.783);
        await result('programme','backwards','');
        if(report.home.word==='Sight through the flats'||!report.home.at.grounded)throw Error('Unexpected return to the slit');
      }
    }
  }
  if(route==='apron'){
    await menu('A late understudy','Take the three','cords');
    await view('colour',-.39,-.24);
    await hold('Tie the apron back',182);
    if((await state()).job?.step!=='knot')throw Error('Short hold spent a cord');
    await hold('Tie the apron back',915);
    await shot('raised');
    await face(1.87,-.17);
    await go(80.54,19.25);await view('boat',1.03,-.08);
    await dial('Lead the boat home','Pin the prow');
    await view('moon',1.02,-.12);await face(-1.8,-.2);
    await go(95,22.28);await view('trees',-1.88,-.16);
    await bell('Open the last sight line','branch');
    await result('job','open','job');
    await shot('through');
    await go(94.23,25.53);await view('trunk',-2.47,-.27);
    await go(95,22.28);await view('back',-1.88,-.16);
    const byName=id=>report.back.props.find(q=>q.name===id);
    if(byName('branches')?.angle[2]>-.6||byName('apron')?.height>.5||byName('prow')?.angle[2]!==0)
      throw Error('Lost a sight line');
  }
  if(route==='shutters'){
    for(const [s,sound] of [[5.28,'bowCheck'],[6.96,'bowls'],[8.47,'tinRain']]){
      const [x,,z]=kitchen(s);
      await go(x,z);await face(2.11,-.08);
      await until(async()=>{
        const row=await state();
        return row.props.some(p=>p.name==='moving '+sound)&&
          row.props.some(p=>p.name==='swinging '+sound&&p.angle[1]<1.31);
      },40,'No open window for '+sound);
      await shot(sound);
      if(report[sound].props.some(p=>p.name.startsWith('moving ')&&p.name!=='moving '+sound))
        throw Error('Two windows answered');
    }
    const [x,,z]=kitchen(4);
    await go(x,z);await view('away',.53,-.18);
  }
  if(route==='back'){
    await go(95,22.28);await view('branches',-1.91,-.22);
    await go(80.54,19.25);await view('mourning',.95,-.15);
    await go(95.98,14.83);await view('kitchen',1.03,-.18);
  }
  const end=await state();
  if(end.hp!==report.arrival.hp||end.hands!=='all'||end.fighting||!end.gpu||end.inputs.touch>0!==touch||
      touch&&end.inputs.keys>0)throw Error('Unsafe return or wrong device');
  if(report.errors.length) throw new Error('Reported errors');
  console.log(route,layout,report.arrival.gpu,report.trace.at(-1));
} catch(error) {
  report.failure=error.message; process.exitCode=1;
  if(page) {
    report.visible=await page.eval('document.body.innerText').catch(()=>'');
    await page.shot(width,height,1,84).then(data=>writeFileSync(join(dir,'failure.jpg'),data)).catch(()=>{});
  }
  console.log(route,report.failure,report.trace.at(-1),report.errors);
} finally {

  page?.close();await closeSession(session);
  await until(async()=>!(await busy()),6,'Session stayed open');
  writeFileSync(join(dir,'trace.json'),JSON.stringify(report,null,2)+'\n');
}

function angle(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
function look({read,send,width,height,touch,nap,finger,until}) {
  let x=width-60,y=height*.5;
  const mouse=type=>send('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'?'none':'left',clickCount:1});
  return async (yaw,pitch)=>{
    if(!touch&&!(await read('!!document.pointerLockElement'))){
      x=width-60;y=height*.5;
      for(const type of ['mouseMoved','mousePressed','mouseReleased'])await mouse(type);
      await until(()=>read('!!document.pointerLockElement'),4,'No mouse capture');
    }
    for(let i=0;i<20;i++){
      const p=await read('({yaw:one.game.cam.yaw,pitch:one.game.cam.pitch})');
      const dx=angle(p.yaw-yaw),dy=pitch==null?0:p.pitch-pitch,d=Math.hypot(dx,dy);
      if(d<.057)return;
      if(touch){
        const pixels=d/.0052;
        const k=Math.min(width*.19,height*.23,pixels/1.85>32?pixels/1.85:(Math.sqrt(.75**2+.14*pixels)-.75)/.07)/d;
        const centre={x:width*.58,y:height*.445};
        await finger('touchStart',centre);
        await finger('touchMove',{x:centre.x+dx*k,y:centre.y+dy*k});
        await finger('touchEnd');
      }else{
        const k=Math.min(205/d,1/.0023);
        x+=Math.round(k*dx);y+=Math.round(k*dy);await mouse('mouseMoved');
      }
      await nap(140);
    }
    throw Error('Failed to reach angle '+yaw+' / '+pitch);
  };
}
