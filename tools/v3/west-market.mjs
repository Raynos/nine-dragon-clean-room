// Start at a street address on an old save. From then on press ordinary
// buttons, walk the street and leave the same run through Continue.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ab, browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';
import { turning } from './camera/turn.mjs';
import { walking, hands } from './firstwalk-miss.mjs';

const [address, out, route='brass',layout='desktop'] = process.argv.slice(2), session = 'nine-dragon-v3-save';
const {hostname,origin,protocol}=new URL(address);
if (protocol!=='http:' || !['localhost','127.0.0.1'].includes(hostname)) throw Error('Local city only');
if (JSON.parse(await ab(session,'session','info','--json')).data?.active) throw Error('Save session busy');
const touch=layout==='portrait', [width,height]=touch?[393,852]:[1280,720];
const id='tale/west-market/basket', towel='job/west-market/towel', pole='job/west-market/pole';
const signs={
  brass:{id,x:-222.948,y:250.05,z:136.682,yaw:1.38},
  quiet:{id,x:-222.948,y:250.05,z:136.682,yaw:1.38},
  linen:{id:towel,x:-234.45,y:250.05,z:182.46,yaw:-1.57},
};
const start=signs[route];
if(!start || !out || !['desktop','portrait'].includes(layout))throw Error('Choose brass, quiet or linen, then desktop or portrait');
const {kept}=JSON.parse(readFileSync(new URL('../saves/after-mission-6.json',import.meta.url),'utf8'));
const {city}=JSON.parse(readFileSync(new URL('../../pages/city/now.json',import.meta.url),'utf8'));
const mine='test-one.both-hands.mine.1', hero='test-one.both-hands.hero.1';
const {x,y,z,yaw}=start;
kept['test-one.both-hands.city.1'].parts.time.t=2100;
kept[hero].parts.spot={on:'city',at:{x,y,z},facing:yaw+Math.PI,ride:null,shape:city};
mkdirSync(out);
const log={city,route,width,height,trace:[],frames:[],errors:[]},sleep=ms=>new Promise(done=>setTimeout(done,ms));
async function wait(test,why,ms=7500){
  const end=Date.now()+ms;
  do{if(await test())return;await sleep(160);}while(Date.now()<end);
  throw Error(why);
}
let page;
try {
  page=await connect(await browserUrlAsync(session));
  const {send,eval:read}=page;
  page.on(m=>{
    if (m.method==='Runtime.exceptionThrown') log.errors.push(m.params.exceptionDetails.exception?.description??m.params.exceptionDetails.text);
    if (m.method==='Runtime.consoleAPICalled' && m.params.type==='error') log.errors.push(m.params.args.map(a=>a.description??a.value).join(' '));
  });
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:touch});
  if(touch) await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    if(window===top && location.origin===${JSON.stringify(origin)} && !sessionStorage.getItem('began')) {
      if(localStorage.getItem('${mine}')!==null)throw Error('Use a clean profile');
      sessionStorage.setItem('began','yes');
      for(const [k,v] of Object.entries(${JSON.stringify(kept)}))localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));
    }`});
  const sample=async()=>{
    const p=await read(`(()=>{const h=one.game.hero;return{...h.pos, grounded:h.grounded,
      dead:h.dead, yaw:one.game.cam.yaw, mode:h.st, weight:h.kilos}})()`);
    log.trace.push(p);return p;
  };
  const state=()=>read(`(()=>{
    const g=window.one?.game,v=window.one?.visit;
    const mine=v?.file.mine.live.get('street-life')?.entries;
    const kept=JSON.parse(localStorage.getItem('${mine}')??'{}').parts?.['street-life']?.entries;
    const props=g?.scene.children.flatMap(p=>p.children.filter(q=>q.name.startsWith('market/')&&q.visible))??[];
    const hand=document.querySelector('.hint-box:not([hidden])');
    return {ready:!!g?.hero&&!one.veiled&&!document.body.classList.contains('loading'),
      props:props.map(p=>p.name),needle:props.find(p=>p.name==='market/needle')?.rotation.z,
      district:window.one?.town?.inner?.id,pos:g?.hero?.pos,
      job:mine?.['${start.id}'],saved:kept?.['${start.id}'],pole:mine?.['${pole}'],
      story:v?.quests.step('m7')?.id,coins:v?.earner.person.coins, hand:hand?.innerText,
      prompt:window.one?.playing?.prompt?.text,words:document.querySelector('.mmo-log .reply')?.innerText};
  })()`);
  const frame=async name=>{
    const s=await state();log.frames.push({name,...s});
    console.log(name,s.district,s.job?.step,s.pos,s.hand,s.words);
    writeFileSync(join(out,name+'.jpg'),await page.shot(width,height,1,91));
    return s;
  };
  const key=(type,k)=>send('Input.dispatchKeyEvent',{type,code:'Key'+k,key:k.toLowerCase(),windowsVirtualKeyCode:k.charCodeAt(0)});
  const finger=(type,p)=>send('Input.dispatchTouchEvent',{type,touchPoints:p?[{id:1,...p}]:[]});
  const tap=async p=>{await finger('touchStart',p);await sleep(126);await finger('touchEnd');};
  const enter=async()=>{
    let last=0;
    await wait(async()=>{
      if((await state()).ready) return true;
      if(Date.now()-last<2000) return false;
      const button=await read(`[...document.querySelectorAll('button')].filter(b=>b.getClientRects().length&&/Play|Continue/.test(b.innerText)).map(b=>{
        const r=b.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};
      })[0]`);
      if(button){
        last=Date.now();
        if(touch) await tap(button);
        else for(const type of ['mousePressed','mouseReleased']) await send('Input.dispatchMouseEvent',{type,...button,button:'left',clickCount:1});
      }
    },'No title return',86000);

    await sleep(1320);
  };
  const centre=(css,text)=>read(`(() => {
    const e=[...document.querySelectorAll(${JSON.stringify(css)})].find(q=>q.getClientRects().length && !q.disabled && q.innerText.includes(${JSON.stringify(text)}));
    if(!e) return null;
    const b=e.getBoundingClientRect();return {x:b.x+b.width/2,y:b.y+b.height/2};
  })()`);
  const press=async p=>{
    if(touch)return tap(p);
    for(const type of ['mousePressed','mouseReleased'])
      await send('Input.dispatchMouseEvent',{type,...p,button:'left',clickCount:1});
  };
  const until=async(fn,secs,why)=>{
    let value;
    await wait(async()=>!!(value=await fn()),why,secs*1000);
    return value;
  };
  await page.open(address);await enter();
  const face=turning(page,width,height,touch);
  const stick=touch&&await until(()=>centre('#touch .ring',''),8,'No stick');
  const controls={sample,read,key,finger,press,centre,touch,stick,report:log,nap:sleep,until};
  const {step,pause}=walking(controls,231),{use,row,hint}=hands(controls);
  async function reach(x,z,r=.52){
    try{await step(x,z,p=>Math.hypot(p.x-x,p.z-z)<r,11500);}
    finally{await pause();}
    const p=await sample();
    if(p.dead || !p.grounded)throw Error('Lost the floor');
  }
  const atStep=(name,ms=6500)=>wait(async()=> (await state()).job?.step===name,'No step '+name,ms);
  async function hold(word,next){
    const pos=await hint(word);
    if(touch)await finger('touchStart',pos);else await key('keyDown','E');
    try {if(next==='won')await wait(async()=>(await state()).job?.result==='won','No finish');else await atStep(next);}
    finally{if(touch)await finger('touchEnd');else await key('keyUp','E');}
    await sleep(360);
  }
  async function dial(word,goal,dir,next){
    await use(word);
    await wait(async()=>!!(await state()).prompt,'The scale did not engage');
    await sleep(300);
    if(touch){
      await finger('touchStart',stick);
      await finger('touchMove',{x:stick.x+(dir==='A'?-54:54),y:stick.y});
    }else await key('keyDown',dir);
    try{
      await wait(async()=>(await state()).prompt?.includes(goal)&&Math.abs((await state()).needle??1)<.001,
        'No balance on '+goal,4800);
    }finally{if(touch)await finger('touchEnd');else await key('keyUp',dir);}
    await frame(next+'-balanced');
    await use('Read the mark');await atStep(next);
  }
  await face(yaw);await sleep(500);
  const first=await frame('approach');
  if(first.job||first.story!=='lift')throw Error('Wrong save on entry');
  if(route==='linen'){
    await use('A gap on the towel line');await row('Hold Chai');
    await use('Take the waiting load');await atStep('snag');
    await reach(-229.51,182.36,.44);await frame('towel');
    await hold('Catch the towel','back');
    await reach(-234.45,182.46,.44);
    await hold('Hang it after','won');
  }else{
    await use('Why the pebble');await row('Try the empty rice basket');
    await hold('Lift by the pale reed','short');
    await dial('Slide the brass','short zero','A','right');
    await hold('Turn the basket','long');
    await dial('Balance the dark','long zero','D','wrap');
    await reach(-221.73,131.2);await reach(-223.415,128.859,.65);
    await face(1.35);await hold('Steam the binding','spoon');
    await frame('spoon');await use('Who sees');
    if(route==='brass'){
      await row('Hand it back in public');await atStep('brass');
      await reach(-221.38,129.959);await reach(-222.96,136.55);
      await hold('Nail up','threat');await frame('brass');
      await reach(-222.371,141.429);await reach(-217.113,142.125,.92);await reach(-216.393,144.98,.95);
      await face(-1.73);await use('Keep the toll');await row('Call the witnesses');
      await use('Swing the witness');await sleep(520);
      await frame('bell');
      await hold('Hold for','won');
    }else{
      await row('Ask for a second weighing');await atStep('gate');await frame('private');
    }
  }
  await wait(async()=>route==='quiet'?(await state()).saved?.step==='gate':(await state()).saved?.result==='won','No settlement',12500);
  const settle=await frame('paid');
  await send('Page.reload');await sleep(1050);await enter();
  const second=await frame('returned');
  if(second.story!==first.story||second.coins!==settle.coins||second.job?.choice!==settle.job?.choice)
    throw Error('A changed payment, result or story on Continue');
  if(log.errors.length)throw Error('Page errors');
} catch(e) {
  log.failure=e.message;
  log.visible=await page?.eval('document.body.innerText',4000).catch(()=>'');
  const shot=await page?.shot(width,height,1,91).catch(()=>null);
  if(shot)writeFileSync(join(out,'stopped.jpg'),shot);
  console.error(log.failure,log.visible?.slice(-560),log.errors.slice(0,2));process.exitCode=1;
} finally {
  page?.close();await closeSession(session);
  writeFileSync(join(out,'diagnostic.json'),JSON.stringify(log,null,2));
}
