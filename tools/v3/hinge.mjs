// Real desktop, portrait and landscape hands on the outer ring.
// Pass the local /one/ address, a new output directory, layout and route.
// The late-story fixture sets a public starting point and city hour only.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { turning } from './camera/turn.mjs';
import { hands, walking } from './firstwalk-miss.mjs';
import { streetFights } from './hinge-toll.mjs';

const [site, out, layout='desktop', route='table'] = process.argv.slice(2);
const sizes = { desktop:[1440,900], portrait:[402,874], landscape:[874,402] };
const starts = { table:[63.88,250.07,143.31], shelf:[63.88,250.07,143.31],
  chute:[106.247,250.09,95.02], kite:[67.82,238.07,104.65], nine:[63.88,250.07,143.31],
  brass:[63.88,250.07,143.31] };
const url = new URL(site);
if (!['127.0.0.1','localhost'].includes(url.hostname) || !sizes[layout] || !starts[route])
  throw Error('Give a local /one/, a known layout and table, shelf, chute, kite, nine or brass');
const [width,height] = sizes[layout], touch=layout!=='desktop', start=starts[route];
const fixture=route==='nine'||route==='brass';
url.search = '?city=city&mute=1&stories=all' + (fixture?'':'&from=m7.lift&stand=' + start.join(','));
const session='nine-dragon-v3-breath';
const busy=async()=>JSON.parse(await ab(session,'session','info','--json')).data?.active;
if (await busy()) throw Error('Browser already in use');
mkdirSync(out);
const report={route,layout,width,height,url:url.href,trace:[],errors:[],warnings:[]};
const nap=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(task,secs,reason) {
  const end=Date.now()+secs*1000;
  while(Date.now()<end) {
    const ok=await task();
    if (ok) return ok;
    await nap(65);
  }
  throw Error(reason);
}
let page;
try {
  page=await connect(await browserUrlAsync(session));
  const {send, eval:read}=page;
  page.on(m=>{
    if(m.method==='Runtime.exceptionThrown') report.errors.push(m.params.exceptionDetails.text);
    if(m.method==='Runtime.consoleAPICalled' && ['warning','error'].includes(m.params.type)) {
      const message=m.params.args.map(a=>a.value??a.description).join(' ');
      if(m.params.type==='error'||/street-life|Preparing |goes on without|cannot be dressed/i.test(message)) report.errors.push(message);
      else report.warnings.push(message);
    }
  });
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:touch?2:1,mobile:touch});
  if(touch) await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  if(fixture) {
    // The late save has finished the story and the clock reads 00:41.
    const {kept}=JSON.parse(readFileSync(new URL('../saves/all-over.json',import.meta.url),'utf8'));
    const k='test-one.both-hands.hero.1';
    const hero=typeof kept[k]==='string'?JSON.parse(kept[k]):kept[k];
    const at=hero.parts.spot.at={x:start[0],y:start[1],z:start[2]};
    kept[k]=hero;
    kept['test-one.stood']={place:'city',at,facing:0,name:'The New Tower'};
    report.fixture='all-over';
    kept['test-one.both-hands.city.1'].parts.time.t=report.timeSeed=route==='nine'?287:2160;
    await page.initScript(`if(location.origin===${JSON.stringify(url.origin)}&&!localStorage.length)
      for(const [key,v] of Object.entries(${JSON.stringify(kept)})) localStorage.setItem(key,typeof v==='string'?v:JSON.stringify(v));`);
  }
  await page.open(url.href);
  const centre=(css,word)=>read(`(() => {
    const e=[...document.querySelectorAll(${JSON.stringify(css)})].find(q=>q.getClientRects().length && !q.disabled && q.innerText.includes(${JSON.stringify(word)}));
    if(!e) return null;
    const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};
  })()`);
  const finger=(type,p)=>send('Input.dispatchTouchEvent',{type,touchPoints:p?[{id:1,...p}]:[]});
  const press=async p=>{
    if(touch) {await finger('touchStart',p);await nap(120);await finger('touchEnd');}
    else for(const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1});
  };
  let last=0;
  await until(async()=>{
    if(await read(`!!window.one?.game?.hero?.grounded && !one.veiled && one.playing?.hands === 'all' &&
      document.body.classList.contains('mmo-on') && !document.body.classList.contains('loading')`)) return true;
    if(fixture && Date.now()-last>1900) {
      const row=await centre('button','Continue') || await centre('button','Play');
      if(row) { last=Date.now(); await press(row); }
    }
  },100,'No live street');
  await nap(1200);
  const sample=async()=>{
    const p=await read(`(() => {
      const {hero:h,cam,camera:c}=one.game, r=one.screen.renderer, t=one.visit.city.clock.now;
      return {...h.pos,hp:h.vital.hp,dead:h.dead,grounded:h.grounded,st:h.st,umbrella:h.umbrella,
        fighting:!!one.game.fight?.fighting,yaw:cam.yaw,pitch:cam.pitch,eye:c.position.toArray(),
        time:t,viewYaw:c.rotation.y,viewPitch:c.rotation.x,fov:c.fov,calls:r.info?.render?.drawCalls,triangles:r.info?.render?.triangles};
    })()`);
    report.trace.push(p);return p;
  };
  const key=(type,k)=>send('Input.dispatchKeyEvent',{type,code:'Key'+k,key:k.toLowerCase(),windowsVirtualKeyCode:k.charCodeAt(0)});
  const stick=touch&&await until(()=>centre('#touch .ring',''),8,'No thumb stick');
  const controls={sample,read,key,finger,press,centre,touch,stick,report,nap,until};

  const {step,pause}=walking(controls,235), {use,hint,row,face:swipe}=hands(controls);
  const face=touch?swipe:turning(page,width,height,false);
  const crew=!touch&&(route==='kite'||route==='brass')&&streetFights({read,send,face,nap});
  const state=()=>read(`(() => {
    const entries=one.visit.file.mine.live.get('street-life')?.entries??{};
    return {word:one.playing?.use?.()?.word??one.playing?.prompt?.text, body:document.body.innerText,
      time:one.visit.city.clock.now, hour:one.visit.hour, coins:one.visit.earner.person.coins,
      hinge:entries['tale/new-tower/hinge'], chute:entries['job/new-tower/chute'],
      folds:entries['job/new-tower/folds'], rubbing:entries['secret/new-tower/rubbing'],
      phone:one.game.told?.phone, gpu:!!one.screen.renderer?.backend?.isWebGPUBackend};
  })()`);
  const shot=async name=>{
    report[name]={...await state(),at:await sample()};
    report[name].paint=await read(`(() => {
      const root=one.game.scene.getObjectByName('Trial leaf')?.parent;
      let visible=0, triangles=0;
      const pieces={};
      if(root) for(const p of root.children) if(p.visible) {
        if(p.name) pieces[p.name]={at:p.position.toArray(),turn:p.rotation.y,scale:p.scale.toArray()};
        p.traverseVisible(m=>{
          if(!m.isMesh) return;
          visible++;
          triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
        });
      }
      return {active:!!root,visible,triangles,pieces};
    })()`);
    writeFileSync(join(out,name+'.jpg'),await page.shot(width,height,1,90));
  };
  const hold=async(word,ms=890)=>{
    const q=await hint(word);
    if (touch) await finger('touchStart',q); else await key('keyDown','E');
    try { await nap(ms); }
    finally { if(touch) await finger('touchEnd');else await key('keyUp','E'); }
    await nap(350);
  };
  const choose=async text=>{
    const p=await until(()=>centre('button.menu-row',text),5,'Missing choice '+text);
    const mouse=type=>send('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1});
    if(touch) await finger('touchStart',p); else await mouse('mousePressed');
    await nap(840);
    if(touch) await finger('touchEnd'); else await mouse('mouseReleased');
    await nap(580);
  };
  let afterFight;
  const walk=async(x,z,yaw,name)=>{
    // A frame or a key release can be delayed after reaching the mark.
    // Keep the overrun and the real walk back in the same trace.
    for(let i=0;i<3;i++) {
      const reached=await step(x,z,p=>Math.hypot(x-p.x,z-p.z)<.36||(crew&&p.fighting),10500), p=await pause();
      if(crew&&p.fighting) {
        const bout=await crew.fight(25);
        const end=await pause();
        (report.fights??=[]).push({x,z,bout,end});
        if(!bout.won||end.dead||!end.grounded) throw Error('Street fight at '+x+', '+z);
        afterFight=end.hp;
        continue;
      }
      if(p.dead||!p.grounded||p.hp<(afterFight??report.arrival.at.hp)) throw Error('Unsafe approach to '+x+', '+z);
      if(Math.hypot(x-p.x,z-p.z)>.52) {
        (report.overruns??=[]).push({x,z,reached,stopped:p});
        continue;
      }
      if(yaw!=null) await face(yaw);
      if(name) { await nap(200); await shot(name); }
      return;
    }
    throw Error('Unable to stop at '+x+', '+z);
  };
  const phase=async(id,step)=>{
    await until(async()=>{const q=(await state())[id];return step==='won'?q?.result===step:q?.step===step;},
       4,'Missing '+id+' step '+step);
  };
  const work=async(id,word,next,delay,action=use)=>{
    for(let lap=0;lap<14;lap++) {
      await action(word);
      const q=(await state())[id];
      if(next==='won'?q?.result===next:q?.step===next) return;
      await nap(delay);
    }
    throw Error('Unable to finish '+word);
  };
  await face(route==='chute'?.291:route==='kite'?-Math.PI/2:Math.PI);
  await nap(900); await shot('arrival');
  const first=report.arrival.at;
  if(Math.hypot(first.x-start[0],first.y-start[1],first.z-start[2])>1.8) throw Error('Wrong starting floor');
  const ring = n=> {
    const a=(n+.5)*Math.PI/16;
    return [120+48*Math.cos(a),140+48*Math.sin(a)];
  };
  const rounded = async (from,to)=>{
    const side=from>to?-1:1;
    for(let n=from; n!==to+side; n+=side) {
      const [x,z]=ring(n);
      await walk(x,z);
    }
  };
  if(route==='nine') {
    await until(async()=>(await state()).hour>21.01,23,'Nine missed');
    await shot('still');
    if(Math.abs((report.still.paint.pieces['Trial leaf']?.turn??0)+Math.PI/4)>.015 || report.still.paint.pieces['Six bowls'])
      throw Error('The hands kept working at nine');
    await walk(63.68,145.67,null,'hours');
    await use('working hours');
    await until(async()=>(await state()).hour>21.16,26,'Not stacked');
    await walk(64.15,143.64,Math.PI,'stacked');
    if((report.stacked.paint.pieces['Trial leaf']?.at[0]??0)<63.8) throw Error('No sample on the blocks');
  } else if(route==='chute') {
    await walk(107.86,92.11,.3,'arch');
    await use('letter in the slot'); await row('Ease the chute');
    await phase('chute','slide'); await shot('sliding');
    await work('chute','brass tongue','won',390); await shot('posted');
    await walk(104.78,94.12);
    await walk(99.44,95.11,.534,'drawing');
    await use('tag without a name'); await row('Take the fan');
    await phase('folds','carry');await shot('address');
    await rounded(21,19);
    await walk(75.63,118.08,1.02,'tea');
    await hold('Match the fan');
    await phase('folds','won'); await shot('delivered');
  } else if(route==='kite') {
    await walk(68.73,104.51,-1.67,'chip');
    await use('caught kite'); await row('Turn up the tail');
    await phase('rubbing','up');
    await walk(66,106.8,Math.PI);
    await walk(66,119.3,1.57,'landing');
    await walk(58.67,119.3);
    await walk(58.67,123.37,-1.57,'mark');
    const jump=async()=>{
      const j=touch&&await centre('#touch .button.jump','');
      if(touch&&!j) throw Error('Missing Jump');
      const space=type=>send('Input.dispatchKeyEvent',{type,code:'Space',key:' ',windowsVirtualKeyCode:32});
      if(touch) await finger('touchStart',j); else await space('keyDown');
      await nap(65);
      if(touch) await finger('touchEnd'); else await space('keyUp');
      await step(60.49,123.37,p=>p.x>=60.09);
      await pause(); await nap(850);
    };
    await jump(); await shot('lid');
    await use('mark on the lid'); await phase('rubbing','finger');
    await walk(60.5,120);
    await walk(66,120);
    await walk(66,134.5);
    await rounded(16,20);
    await walk(99.44,95.11,.532,'tracing');
    await use('drawing finger'); await phase('rubbing','wash');
    await rounded(22,25);
    await walk(139.71,94.26,-2.04,'stair');
    await walk(146.73,98.01);
    await walk(146.13,99.14,1.09,'turn');
    await walk(139.13,95.4);
    await walk(133.71,94.81);
    await walk(124.63,93.01);
    await walk(115.37,92.95);
    await walk(108.17,92.94,.297,'wash');
    await work('rubbing','Rub the exposed','won',640,hold);await shot('folded');
    if(!report.folded.paint.pieces['Folded rubbing']) throw Error('No map');
  } else {
    await walk(63.75,145.68,Math.PI,'bench');
    await use('Watch Yuen'); await shot('terms');
    await row('Borrow a stub'); await phase('hinge','start');
    await walk(61.95,146.985,null,'lip');
    await hold('Chalk the stair'); await phase('hinge','sweep');
    await walk(62.87,146.155,null,'pin');
    await hold('Sweep in'); await phase('hinge','ask');
    await walk(60.32,145.34,-2.22,'porter');
    await use('loaded turn'); await phase('hinge','pin');
    await nap(2100); await shot('tray');
    await walk(63.14,145.99,Math.PI,'register');
    await work('hinge','Seat the hinge','fit',395);
    await shot('cut');
    await walk(63.75,145.65);
    await use('Put the sample'); await nap(230); await shot('choice');
    const shelf=route==='shelf';
    await choose(shelf?'A shelf for':'A folding table');
    await phase('hinge','won'); await shot('fit');
    if(report.fit.hinge.choice!==(shelf?'shelf':'table')) throw Error('Wrong choice');
    await walk(...(shelf?[67.5,141.12,0]:[55.3,146.03,Math.PI]),'kept');
    if(!report.kept.paint.pieces[shelf?'Saan’s shelf':'Spare seat chart']) throw Error('Missing result');
    await use(shelf?'Saan’s parcels':'spare chart'); await shot('after');
    if(route==='brass') {
      await walk(75.02,141.3);
      await walk(74.98,136.3,1.27);
      await walk(71.94,134.71);
      await rounded(17,30);
      await walk(166.27,135.39);
      await walk(166.9,139.68,1.59,'door');
      await walk(162.86,139.41,-1.28,'hinges');
      if(!report.hinges.paint.pieces['Three witness cuts']) throw Error('No fitted hinge');
      await use('fitter’s hand'); await shot('repair');
    }
  }
  if(report.errors.length) throw Error('Browser error');
  const points=report.trace;
  report.stats={distance:points.slice(1).reduce((d,p,i)=>d+Math.hypot(p.x-points[i].x,p.z-points[i].z),0),
    calls:Math.max(...points.map(p=>p.calls)),triangles:Math.max(...points.map(p=>p.triangles)),
    minHp:Math.min(...points.map(p=>p.hp),...(report.fights??[]).map(f=>f.bout.low)), touched:touch};
  console.log(route,layout,report.stats);
} catch(error) {
  process.exitCode=1;report.failure=error.message;
  if(page) {
    report.body=await page.eval('document.body.innerText').catch(()=>'');
    await page.shot(width,height,1,85).then(bytes=>writeFileSync(join(out,'failure.jpg'),bytes)).catch(()=>{});
  }
  console.log(report.failure,report.trace.at(-1),report.errors);
} finally {
  page?.close();
  await closeSession(session);
  await until(async()=>!(await busy()),6,'Browser stayed open');
  writeFileSync(join(out,'trace.json'),JSON.stringify(report,null,2)+'\n');
}
