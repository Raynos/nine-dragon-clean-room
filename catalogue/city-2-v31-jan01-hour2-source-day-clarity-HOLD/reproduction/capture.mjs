import {spawn} from 'node:child_process';import {createServer} from 'node:http';import {readFileSync,writeFileSync,mkdtempSync,rmSync,existsSync} from 'node:fs';import {join,resolve,extname} from 'node:path';import {tmpdir} from 'node:os';import {createHash} from 'node:crypto';
const [dist,out]=process.argv.slice(2).map(x=>resolve(x)),chrome=process.env.CHROME;if(!chrome)throw Error('CHROME required');
const w=Number(process.env.WIDTH??640),h=Number(process.env.HEIGHT??400),query=process.env.ND2_QUERY??'',budget=Number(process.env.PATIENCE??180000);
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.gz':'application/gzip','.png':'image/png','.wasm':'application/wasm','.ktx2':'image/ktx2'};
const server=createServer((req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),p=resolve(dist,'.'+(pathname==='/'?'/index.html':pathname));if(!p.startsWith(dist+'/')||!existsSync(p)){res.writeHead(404).end();return;}res.writeHead(200,{'content-type':mime[extname(p)]??'application/octet-stream','cache-control':'no-store'}).end(readFileSync(p));}catch(e){res.writeHead(500).end(String(e));}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const address='http://127.0.0.1:'+server.address().port+'/?w='+w+'&h='+h+query;
const profile=mkdtempSync(join(tmpdir(),'nd2-native-shader-')),child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader','--disable-dev-shm-usage','--no-first-run',`--user-data-dir=${profile}`,`--window-size=${w},${h}`,'about:blank'],{stdio:['ignore','ignore','pipe']});
let err='',ws,receipt={status:'pending',images:[],events:[],query,address,scope:'Actual current source original Whole/Joined/BatchedMesh single-sample WebGPU baseline, full original authored source projection; exact source geometry, current source cityWalls; selectable fixed diagnostic illumination or original packed-light Day context. No gameplay.'},exit=1;
const deadline=Number(process.env.ND2_DEADLINE_UTC_MS??0),shouldStop=()=>existsSync(join(out,'.stop'))||(deadline>0&&Date.now()>=deadline);
const time=(p,ms)=>{let timer,poll;const rejector=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout '+ms+' ms')),ms);poll=setInterval(()=>{if(shouldStop())reject(Error('coordinated lane stop/deadline'));},250);timer.unref();poll.unref();});return Promise.race([p,rejector]).finally(()=>{clearTimeout(timer);clearInterval(poll)});};
const checkpoint=()=>writeFileSync(join(out,'shader-capture-incremental.json'),JSON.stringify(receipt,null,2));
try{
 const url=await time(new Promise((ok,no)=>{child.stderr.on('data',b=>{err+=b;const m=err.match(/listening on (ws:\S+)/);if(m)ok(m[1])});child.on('close',()=>no(Error('Chrome closed')))}),30000);
 ws=new WebSocket(url);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});let seq=0;const waiting=new Map();
 ws.onmessage=e=>{const m=JSON.parse(e.data),p=waiting.get(m.id);if(p){waiting.delete(m.id);if(m.error)p[1](Error(m.error.message));else p[0](m.result);}else if(m.method==='Runtime.exceptionThrown'||m.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(m.params?.type)||m.method==='Log.entryAdded'&&m.params.entry.level==='error')receipt.events.push({method:m.method,message:m.params.exceptionDetails?.exception?.description??m.params.args?.map(a=>a.value??a.description).join(' ')??m.params.entry?.text??''});};
 const send=(method,params={},sessionId)=>new Promise((r,j)=>{const id=++seq;waiting.set(id,[r,j]);ws.send(JSON.stringify({id,method,params,sessionId}))});const {targetId}=await send('Target.createTarget',{url:'about:blank'}),{sessionId:s}=await send('Target.attachToTarget',{targetId,flatten:true}),tab=(m,p)=>send(m,p,s);
 for(const domain of ['Page','Runtime','Log'])await tab(domain+'.enable');await tab('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});
 await tab('Page.navigate',{url:address});const start=Date.now();let state={};
 while(Date.now()-start<budget){const x=await time(tab('Runtime.evaluate',{expression:'window.preview',returnByValue:true}),30000).catch(e=>({failure:String(e)}));state=x.result?.value??{failure:x.failure??x.exceptionDetails?.text};console.log(Date.now()-start,state.stage,state.backend,state.failure);receipt.state=state;checkpoint();if(shouldStop())throw Error('coordinated lane deadline');if(state.stage==='ready'||state.stage==='failed')break;await new Promise(r=>setTimeout(r,1000));}
 if(state.stage!=='ready'){
   if(state.stage==='failed'&&state.firstNativeFrameCompleted===true&&process.env.ND2_ALLOW_RENDERED_HOLD==='1'){
     const p=await time(tab('Page.captureScreenshot',{format:'png',fromSurface:true}),45000);const bytes=Buffer.from(p.data,'base64');writeFileSync(join(out,'rendered-proof-hold.png'),bytes);receipt.images.push({name:'rendered-proof-hold.png',sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length});
     receipt.hold='Native first frame submitted and GPU queue completed. Subsequent proof failed. Actual rendered image retained as HOLD diagnostic, not strict proof/gameplay.';
   }
   throw Error('stock native subset not ready '+JSON.stringify(state).slice(0,1200));
 }
 if(query.includes('backend=webgl')?state.backend!=='WebGL2':state.backend!=='WebGPU')throw Error('unexpected renderer backend '+state.backend);
 async function capture(name){const p=await time(tab('Page.captureScreenshot',{format:'png',fromSurface:true}),45000);const b=Buffer.from(p.data,'base64');writeFileSync(join(out,name),b);receipt.images.push({name,sha256:createHash('sha256').update(b).digest('hex'),bytes:b.length});}
 const waitForFont=await time(tab('Runtime.evaluate',{expression:'document.fonts.ready.then(()=>true)',awaitPromise:true,returnByValue:true}),30000);
 await new Promise(r=>setTimeout(r,250));if(process.env.ND2_INITIAL_CAPTURE==='1'){receipt['initial-ready']=state.returns?.at(-1);await capture('initial-ready.png');checkpoint();}let a;
 const modes=process.env.ND2_TAGS?JSON.parse(process.env.ND2_TAGS):[['stock','stock-a'],['stock','stock-b']];
 for(const [mode,tag] of modes){
  if(shouldStop())throw Error('coordinated lane stop before '+tag);
  a=await time(tab('Runtime.evaluate',{expression:`window.previewFrame('${mode}')`,awaitPromise:true,returnByValue:true}),budget);if(a.exceptionDetails)throw Error(a.exceptionDetails.text);
  receipt[tag]=a.result.value;
  const rawLinear=receipt[tag].linear;
  if(rawLinear?.rawBase64){const raw=Buffer.from(rawLinear.rawBase64,'base64'),digest=createHash('sha256').update(raw).digest('hex');if(digest!==rawLinear.sha256||raw.length!==rawLinear.bytes)throw Error('native source Day RGBA16F transport proof mismatch '+tag);writeFileSync(join(out,tag+'.rgba16f'),raw);delete rawLinear.rawBase64;rawLinear.rawFile=tag+'.rgba16f';}
  const resolved=receipt[tag].linear?.resolve;
  if(resolved?.rgbBase64){const raw=Buffer.from(resolved.rgbBase64,'base64');const sha=createHash('sha256').update(raw).digest('hex');if(sha!==resolved.rgbSha256||raw.length!==resolved.displayWidth*resolved.displayHeight*3)throw Error('fixed readback resolve byte/hash mismatch '+tag);writeFileSync(join(out,tag+'.resolved.rgb'),raw);delete resolved.rgbBase64;resolved.rgbFile=tag+'.resolved.rgb';}
  checkpoint();if(mode!=='clarity-audit')await capture(tag+'.png');checkpoint();
 }
 receipt.status='rendered';checkpoint();exit=0;
}catch(e){receipt.error=String(e?.stack??e);receipt.status='failed';console.error(receipt.error);}
finally{writeFileSync(join(out,'shader-capture-receipt.json'),JSON.stringify(receipt,null,2));ws?.close();child.kill();server.close();setTimeout(()=>{try{rmSync(profile,{recursive:true,force:true,maxRetries:3})}catch{}process.exit(exit)},1000);}
