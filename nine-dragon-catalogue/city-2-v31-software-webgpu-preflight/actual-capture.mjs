/* Stock unsuppressed Chromium game capture. No NO_PICTURE, no shader / render override. */
import {spawn} from 'node:child_process';import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join,resolve} from 'node:path';import {pathToFileURL} from 'node:url';
const [root,folder,saveName='night-market']=process.argv.slice(2),d=import.meta.dirname;
const {serve,WEBGPU}=await import(pathToFileURL(join(root,'tools/built-page.mjs')).href);
let save=JSON.parse(readFileSync(join(root,'tools/saves',saveName+'.json'),'utf8'));if(save.like)save={...JSON.parse(readFileSync(join(root,'tools/saves',save.like+'.json'),'utf8')),...save};
const server=await serve(folder);const url=`http://127.0.0.1:${server.address().port}/`;
const profile=mkdtempSync(join(tmpdir(),'nd2-actual-')),chrome=process.env.CHROME; const events=[],timeline=[];let err='',ws,child,shot;
const width=Number(process.env.ND2_CAPTURE_W??480),height=Number(process.env.ND2_CAPTURE_H??300);const budget=Number(process.env.PATIENCE??240000);
try{
 child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--no-sandbox',`--user-data-dir=${profile}`,'--no-first-run','--mute-audio','--disable-dev-shm-usage',`--window-size=${width},${height}`,'--use-angle=swiftshader','--enable-unsafe-swiftshader',...WEBGPU,'about:blank'],{stdio:['ignore','ignore','pipe']});
 const addr=await Promise.race([new Promise((ok,no)=>{child.stderr.on('data',b=>{err+=b;const m=err.match(/listening on (ws:\S+)/);if(m)ok(m[1])});child.on('close',()=>no(new Error(err.slice(-2000))))}),new Promise((_,j)=>setTimeout(()=>j(Error('launch timeout')),30000))]);
 ws=new WebSocket(addr);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});let seq=0;const wait=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data),p=wait.get(m.id);if(p){wait.delete(m.id);if(m.error)p[1](new Error(m.error.message));else p[0](m.result)}else if(m.method==='Runtime.exceptionThrown'||m.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(m.params?.type)||m.method==='Log.entryAdded'&&m.params.entry.level==='error'){events.push({at:new Date().toISOString(),method:m.method,message:m.params.exceptionDetails?.exception?.description??m.params.args?.map(a=>a.value??a.description).join(' ')??m.params.entry?.text??''});}};
 const send=(method,params={},sessionId)=>new Promise((r,j)=>{const id=++seq;wait.set(id,[r,j]);ws.send(JSON.stringify({id,method,params,sessionId}))});
 const {targetId}=await send('Target.createTarget',{url:'about:blank'});const {sessionId:s}=await send('Target.attachToTarget',{targetId,flatten:true});const tab=(method,params)=>send(method,params,s);
 for(const domain of ['Page','Runtime','Log'])await tab(domain+'.enable');
 await tab('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});await tab('Emulation.setFocusEmulationEnabled',{enabled:true});
 const data=Object.fromEntries(Object.entries(save.kept).map(([k,v])=>[k,typeof v==='string'?v:JSON.stringify(v)]));await tab('Page.addScriptToEvaluateOnNewDocument',{source:`if (location.protocol!=='about:'&&!sessionStorage.getItem('stock-capture')){sessionStorage.setItem('stock-capture','1');for (const[k,v] of Object.entries(${JSON.stringify(data)}))localStorage.setItem(k,v)}`});
 await tab('Page.navigate',{url});const started=Date.now(); let status={};
 const expr=`()=>{const o=window.one,p=o?.game?.hero?.pos,c=o?.screen?.renderer?.domElement,rows=[...document.querySelectorAll('button')],mine=document.body?.classList.contains('titled')&&rows.find(b=>b.textContent.trim().startsWith(${JSON.stringify(save.row)}));if(mine)mine.click();return {pressed:!!mine,step:document.documentElement.dataset.step??'',classes:document.body?.className,says:document.getElementById('wait')?.textContent??'',first:!!document.getElementById('first'),town:!!o?.town,pos:p&&{x:p.x,y:p.y,z:p.z},backend:o?.screen?.renderer?.backend?.isWebGPUBackend===true?'WebGPU':o?.screen?.renderer?.backend?.isWebGLBackend===true?'WebGL':null,pictures:o?.screen?.pictures??null,canvas:c&&{width:c.width,height:c.height},shaderMissing:o?.screen?.shaders?.missing??null}}`;
 while(Date.now()-started<budget){
  let m=await Promise.race([tab('Runtime.evaluate',{expression:`(${expr})()`,returnByValue:true}),new Promise((_,j)=>setTimeout(()=>j(Error('evaluate timeout')),60000))]).catch(e=>({failure:String(e)}));status=m.result?.value??{failure:m.failure??m.exceptionDetails?.text};timeline.push({...status,elapsedMs:Date.now()-started}); console.log(JSON.stringify(timeline.at(-1)));
  if(status.town && status.backend==='WebGPU' && status.canvas && status.pictures>=1 && !status.first && !/loading|titled/.test(status.classes??'')) {shot=await tab('Page.captureScreenshot',{format:'png',fromSurface:true});writeFileSync(join(d,'stock-game.png'),Buffer.from(shot.data,'base64'));break}
  if(/does not load|could not start/.test(status.says??''))break;
  await new Promise(r=>setTimeout(r,1000));
 }
 // Save final fallback frame separately, explicitly not accepted unless all above criteria passed.
 if(!shot){const fallback=await Promise.race([tab('Page.captureScreenshot',{format:'png',fromSurface:true}),new Promise(r=>setTimeout(()=>r(null),20000))]).catch(()=>null);if(fallback)writeFileSync(join(d,'stock-game-fallback.png'),Buffer.from(fallback.data,'base64'))}
 writeFileSync(join(d,'stock-render-receipt.json'),JSON.stringify({actualUnmodifiedRenderAccepted:!!shot,saveName,url,root,folder,width,height,renderDrawSuppression:false,status,events,timeline},null,2));
}finally{ws?.close();child?.kill();server.close();writeFileSync(join(d,'stock-chrome.log'),err);setTimeout(()=>{try{rmSync(profile,{recursive:true,force:true,maxRetries:3})}catch{}process.exit(shot?0:1)},1000)}
