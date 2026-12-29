// Stage only a story start and a public street in a fresh local profile. After
// arrival every walk, press and purchase is an ordinary input. Keep the game clock live.
// node tools/v3/street.mjs http://127.0.0.1:54100/one/ <new output> tailor portrait
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { repair, repairs } from './repair.mjs';
import { station, travel } from './station.mjs';
import { hands, walking } from './firstwalk-miss.mjs';


const [base,dir,route='tailor',layout='portrait'] = process.argv.slice(2);
const testSet={ at:[74.32,215.05,-157.61], yaw:-Math.PI/2, word:'A radio answers late', act:'Try the spare set', id:'tale/hum-street/fan', next:'plug' };
const visits = {
  ...repairs, ...station,
  screen:{ at:[146.5,192.04,14.5], yaw:-2.6 },
  'screen-guard':{ at:[146.5,192.04,14.5], yaw:-2.6 },
  'screen-return':{ at:[141.71,192.04,25.68], yaw:-2.1 },
  fan: testSet, 'fan-quiet': testSet,
  soap: { at: [-127.26,226.4,-37.94], yaw: Math.atan2(.7057,-.7085), closer: [-129.28,-39.95] },
  papers: { at: [129.63,198.26,-38.33], yaw: Math.atan2(.7498,.6617), closer: [131.65,-40.61] },
  rib: { at: [73.94,215.05,-155.62], yaw: -Math.PI/2 },
  bell: { at: [25.63,214.49,-3.43], yaw: 1.963495, word: 'A bag comes round again', act: 'Count it past the window', id:'tale/the-well/window', next:'third' },
  terrace: { at: [-24.52,211.05,30.52], yaw: -2.11 },
  school: { at: [24.89,214.49,-3.07], yaw: 1.963495 },
  tailor: { at: [-15.5,226.06,91], word: 'Compare the sleeves', act: 'Borrow both scraps', id:'tale/night-market/sleeve', next:'air' },
  ticket: { at: [-5,226.06,99], word: 'Read the damp receipt', act:'Take the matching half', id:'job/night-market/oilskin', next:'sole' },
  cook: { at: [61.3,211.05,-1.8], word: 'One extra bowl', act:'Follow the full bowl', id:'tale/well/bowl', next:'brake' },
  case: { at: [-16.91,178.05,117.07], yaw: Math.PI/2+.18 },
  quay: { at: [-37.8,64.08,108.4], yaw: -Math.PI/2 },
  ratchet: { at: [-3.5,220.4,101.5], yaw: .19, word:'One paddle is dry',act:'Test the catch',id:'secret/night-market/portraits',next:'hold' },
};
const visit=visits[route];
const sizes={desktop:[1440,900],portrait:[402,874],landscape:[874,402]};
if (!sizes[layout] || !visit || !dir || !['localhost','127.0.0.1'].includes(new URL(base).hostname))
  throw new Error('Give a local game address, fresh output folder, route and layout.');
const [width,height] = sizes[layout], touch = layout!=='desktop';
const url = new URL(base); url.search = '?city=city&mute=1&stories=all&from=m7.lift&stand=' + visit.at.join(',');
const session=process.env.STREET_SESSION || 'nine-dragon-v3-street';
const busy = async()=>JSON.parse(await ab(session,'session','info','--json')).data?.active;
if (await busy()) throw new Error('Street walk is still in use.');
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
      if(m.params.type==='error'||/street-life|Preparing |not painted, the plain boxes stay/i.test(message)) report.errors.push(message);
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
      const g=one.game,h=g.hero,c=g.cam;
      const p={...h.pos, hp:h.vital.hp,dead:h.dead,grounded:h.grounded,yaw:c.yaw};
      if(!${route.startsWith('screen')})return p;
      return {...p,pitch:c.pitch,eye:g.camera.position.toArray(),turn:g.camera.quaternion.toArray(),
        near:g.camera.near,arm:c.arm,hub:{...c.hub},behind:c.behind,shown:c.heroShown,cramped:c.cramped,
        stance:h.st,time:g.fight.time,foes:g.fight.foes.filter(m=>m.alive&&m.awake&&!m.gone&&!m.yielded)
          .map(m=>({id:m.id,at:{...m.pos},hp:m.hp,d:Math.hypot(m.pos.x-h.pos.x,m.pos.z-h.pos.z),
            left:m.act&&!m.act.tell.struck?m.act.tell.strikeAt-g.fight.time:null})).filter(m=>m.d<9)};

    })()`);
    report.trace.push(p);return p;
  };
  const state=()=>read(`(() => {
    const job=one.visit.file.mine.live.get('street-life')?.entries?.[${JSON.stringify(visit.id??'')}];
    return {word:one.playing?.use?.()?.word, body:document.body.innerText, time:one.visit.city.clock.now,
      coins:one.visit.earner.person.coins, job, hp:one.game.hero.vital.hp, scene:one.game.scene.children.length};
  })()`);
  const shot=async name=>{
    report[name]={...await state(), at:await sample()};
    writeFileSync(join(dir,name+'.jpg'),await page.shot(width,height,1,85));
  };
  const finger=(type,p)=>send('Input.dispatchTouchEvent',{type,touchPoints:p?[{id:1,...p}]:[]});
  const key=(type,k)=>send('Input.dispatchKeyEvent',{type,code:'Key'+k,key:k.toLowerCase(),windowsVirtualKeyCode:k.charCodeAt(0)});
  const press=async p=>{
    if(touch) {await finger('touchStart',p);await nap(110);await finger('touchEnd');}
    else for(const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1});
  };
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:touch?2:1,mobile:touch});
  if(touch) await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
  await page.open(url.href);
  await until(()=>read(`!!window.one?.game?.hero?.grounded && !one.veiled && one.playing?.hands === 'all' &&
    document.body.classList.contains('mmo-on') && !document.body.classList.contains('loading')`),150,'No street after loading');
  await nap(1000);
  const stick=touch&&await until(()=>centre('#touch .ring',''),8,'No stick');
  const controls={sample,read,shot,key,finger,press,centre,touch,stick,report,nap,until};
  const { step,pause }=walking(controls,60), { use,row,face,hint }=hands(controls);
  const hold=async(word,ms=880)=>{
    const q=await hint(word);
    if(touch) await finger('touchStart',q); else await key('keyDown','E');
    await nap(ms);
    if(touch) await finger('touchEnd'); else await key('keyUp','E');
    await nap(500);
  };
  if(visit.yaw!=null) await face(visit.yaw);
  await nap(1600); await shot('arrival');
  report.paint=await read(`(() => {
    const scene=one.game.scene, r=one.screen.renderer;
    const names=['fronts','the cars of the lifts','signs of the city','tarpaulins and stalls of the city'];
    const parts = names.map(name=>{
      const group=scene.getObjectByName(name);
      if(!group) return {name,missing:true};
      let visible=0,meshes=0,instances=0;
      group.traverse(g=>{ if(g.isMesh) {meshes++; if(g.visible) visible++;
        const count = g.geometry?.instanceCount ?? g.count;
        if(Number.isFinite(count)) instances+=count;
      }});
      return {name,visible,meshes,instances};
    });
    return {phone:one.game.told?.phone, gpu:!!r.backend?.isWebGPUBackend, parts,
      js:performance.memory?.usedJSHeapSize, memory:r.info?.memory, calls:r.info?.render?.drawCalls};
  })()`);
  const [x,y,z]=visit.at, p=report.arrival.at;
  if(Math.hypot(p.x-x,p.y-y,p.z-z)>2.4 || p.dead) throw new Error('Wrong floor at arrival');
  if(visit.word) {
    if(report.arrival.job) throw new Error('Already accepted before the first press');
    await use(visit.word,9);
    await shot('offer'); await row(visit.act);
    await shot('accepted');
    if(report.accepted.job?.step!==visit.next || report.accepted.coins!==report.arrival.coins)
      throw new Error('Order or payment mismatch');
    const play=Object.hasOwn(station,route)?travel:Object.hasOwn(repairs,route)?repair:null;
    if(play)await play(route,{...controls,use,row,send,width,height,hint,step,pause,state,face});
    if(route==='fan'||route==='fan-quiet') {
      const check=async step=>until(async()=>(await state()).job?.step===step,8,'Missed '+step);
      const go=async(x,z,yaw)=>{ await step(x,z); await pause(); if(yaw!=null) await face(yaw); await nap(330); };
      await hold('Unplug the spare set',1050); await check('vane'); await shot('plug');
      await go(74.37,-152.07,-Math.PI/2); await shot('paper');
      await use('Test the paper vane');
      await nap(370);
      const q=await hint('Hold for',5);
      if(touch) await finger('touchStart',q); else await key('keyDown','E');
      try { await check('pulse'); }
      finally { if(touch) await finger('touchEnd'); else await key('keyUp','E'); }
      await nap(550); await use('Read the three dents'); await row('The swinging copper curl'); await check('clip');
      await go(73.28,-148.25,Math.PI/2); await shot('pickup');
      await use('Centre the pickup'); await hint('Right');
      if(touch){ await finger('touchStart',stick); await finger('touchMove',{x:stick.x+58,y:stick.y}); }
      else await key('keyDown','D');
      try { await hint('Clamp'); }
      finally { if(touch) await finger('touchEnd'); else await key('keyUp','D'); }
      await shot('dial'); await use('Clamp'); await check('rib');
      for(const z of [-151,-156,-160.3]) await go(74,z,0);
      await go(73.35,-162.15,1.92); await shot('pads');
      await hold('Answer under the rib',1200); await check('pair');
      await go(73.92,-164.5); await go(72.37,-165.29,Math.PI-.5); await shot('pair');
      await use('Share the circuit'); await shot('choice');
      const bench=route==='fan';
      await row(bench?'Fit the public bench':'Loop it under the bridge');
      await nap(880); await shot('finished');
      const {job,coins}=report.finished;
      if(job?.choice!==(bench?'bench':'private') || job?.pending || coins<=report.arrival.coins)
        throw new Error('Missing result or pay at the talkback');
      await go(73.92,-164.5); await go(74.29,-160.02,-1.62);
      await use('Rest a hand on the grille'); await nap(350); await shot('answer');
      if(report.answer.coins!==coins || report.answer.hp!==report.arrival.hp) throw new Error('Repeat pay or injury');
    }
    if(route==='bell') {
      await use('Watch for the ink stain');
      await nap(420); await shot('turn');
      if(touch) await finger('touchStart',await hint('Hold for',5));
      else await key('keyDown','E');
      try { await until(async()=> (await state()).job?.step==='in',13,'Missed the buckle'); }
      finally { if(touch) await finger('touchEnd'); else await key('keyUp','E'); }
      await nap(560); await shot('caught');
    }
    if(route==='ratchet') {
      await use('Lock the wheel');
      await nap(430); await shot('turn');
      if(touch) {
        const q=await hint('Hold for',5);
        await finger('touchStart',q);
      } else await key('keyDown','E');
      try { await until(async()=> (await state()).job?.step==='step',10,'The catch did not close'); }
      finally { if(touch) await finger('touchEnd'); else await key('keyUp','E'); }
      await nap(600); await shot('latched');
      await step(-7,101.5); await pause(); await face(-.12); await shot('portraits');
      await use('Look behind the cloth'); await nap(600); await shot('seen');
      if(report.seen.job?.choice!=='seen') throw new Error('Portraits missed');
    }
    if(route==='tailor') {
      for(const [x,z] of [[-10.4,97.2],[-5,103],[10,102.5],[17.5,99]]) {await step(x,z);await pause();}
      await shot('leaving');
      await hold('Lift the pin clear'); await shot('daylight');
      if(report.daylight.job?.step!=='trail') throw new Error('Did not turn the pin');
      for(const [x,z] of [[22.5,99.35],[27,99.35],[29,98.5]]) {await step(x,z);await pause();}
      await use('Follow the wet crescents'); await nap(410); await shot('trail');
      if(report.trail.job?.step!=='tag' || report.trail.coins!==report.arrival.coins) throw new Error('Missing mark or early payment');
    }
  }
  if(route==='screen-return'){
    for(const [i,yaw] of [-1.84,-1.38,-2.12,-1.79].entries()){
      await face(yaw); await shot('awning-'+i);
    }
  }
  if(route==='screen'||route==='screen-guard') {
    const fight=route==='screen-guard';
    const answer=async()=>{
      if(!fight)return;
      let cuts=0;
      for(let i=0;i<60;i++){
        const p=await sample(), enemies=p.foes.filter(m=>Math.abs(p.y-m.at.y)<1.8&&m.d<3.7);
        if(p.dead||!p.grounded||Math.abs(p.y-192)>.16)throw Error('Lost the bridge in combat');
        if(!enemies.length)return;
        const danger=enemies.some(m=>m.d<3&&m.left>0&&m.left<.29);
        const button=danger?'parry':'attack', code=danger?'X':'C';
        if(touch)await press(await until(()=>centre('#touch .button.'+button,''),2,'No '+button));
        else{await key('keyDown',code);await nap(55);await key('keyUp',code);}
        if(!danger)cuts++;
        await nap(86);
      }
      throw Error('Still fighting after '+cuts+' cuts');
    };
    const walk=async(x,z)=>{
      await step(x,z,p=>Math.hypot(p.x-x,p.z-z)<.237);
      const q=await pause();
      if(!q.grounded||Math.abs(q.y-192)>.16)throw Error('Off the roof bridge');
    };
    await walk(148.43,17.49);await shot('tin');await answer();
    await walk(149.23,19.52);await walk(147.59,21.32);
    await answer();await face(1.03);await walk(143.12,24.38);await shot('mask');await answer();
    await face(-2.1);await nap(500);await shot('reverse');
    await walk(147.65,21.32);await walk(149.19,19.64);
    await face(.52);await walk(149,17.5);await walk(146.5,14.5);await shot('return');
    if(fight && !(report.return.hp>0&&!report.return.at.dead))throw Error('Lost in the tower toll');
    if(!fight&&(report.return.hp!==report.arrival.hp||report.return.coins!==report.arrival.coins))
      throw Error('Lost health or changed purse on the roof bridge');
  }
  if(route==='rib') {
    for(const [x,z,yaw,name] of [
      [73.96,-151.7,-Math.PI/2,'vane'], [74.42,-147.52,Math.PI/2,'reverse'],
      [73.76,-143.42,-Math.PI/2,'counter'], [74.15,-135.4,-2.85,'grating'],
    ]) {
      await step(x,z); await pause(); await face(yaw); await nap(700); await shot(name);
    }
  }
  if(visit.closer) {
    const sheet=()=>read(`(() => {
      const m=one.game.scene.getObjectByName('papers on the walls'), r=one.screen.renderer;
      if (!m?.triangles) return null;
      let found;
      m.material.colorNode.traverse(n=>{
        if (!n.isTextureNode || n.value?.image?.width!==2048 || n.value.image.height!==1536) return;
        const image=r.backend.get(n.value)?.texture;
        if (image?.width===2048 && image.height===1536) found={sheet:n.value.id, triangles:m.triangles};
      });
      return found;
    })()`);
    report.posters={};
    for (const [label,point] of [['opening',null],['closer',visit.closer],['back',[x,z]]]) {
      if(point) { await step(...point); await pause(); await face(visit.yaw); await nap(700); }
      const ink=await until(sheet,8,'The published print never reached the card');
      if(point && ink.sheet!==report.posters.opening.sheet) throw new Error('Replaced the print atlas on the walk');
      report.posters[label]=ink;
      await shot(label);
    }
  }
  if(report.errors.length) throw new Error('Reported errors');
  console.log(route, report.arrival.word, report.accepted?.job?.step, report.trace.at(-1));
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
