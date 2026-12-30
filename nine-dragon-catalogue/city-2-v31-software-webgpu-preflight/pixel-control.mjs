import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join} from 'node:path';
const dir=import.meta.dirname;
const page=`<!doctype html><body style="margin:0;background:black"><canvas id="g" width=64 height=64 style="position:absolute;left:0;top:0"></canvas><canvas id="l" width=64 height=64 style="position:absolute;left:64px;top:0"></canvas><script>
window.test={};
(async()=>{
try {
 const adapter=await navigator.gpu.requestAdapter(); if(!adapter)throw Error('requestAdapter returned null');test.gpuAdapter=adapter.info;
 const dev=await adapter.requestDevice(); const ctx=document.querySelector('#g').getContext('webgpu'); const format=navigator.gpu.getPreferredCanvasFormat();ctx.configure({device:dev,format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC});
 const mod=dev.createShaderModule({code:'@vertex fn v(@builtin(vertex_index) i:u32)->@builtin(position) vec4f { var p=array<vec2f,3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3)); return vec4f(p[i],0,1); } @fragment fn f()->@location(0) vec4f { return vec4f(0.18,0.71,0.36,1.0); }'});
 let pipeline=await dev.createRenderPipelineAsync({layout:'auto',vertex:{module:mod,entryPoint:'v'},fragment:{module:mod,entryPoint:'f',targets:[{format}]},primitive:{topology:'triangle-list'}});
 const tex=ctx.getCurrentTexture();const buffer=dev.createBuffer({size:256*64,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST});const enc=dev.createCommandEncoder();
 const pass=enc.beginRenderPass({colorAttachments:[{view:tex.createView(),clearValue:{r:1,g:0,b:0,a:1},loadOp:'clear',storeOp:'store'}]});pass.setPipeline(pipeline);pass.draw(3);pass.end();
 enc.copyTextureToBuffer({texture:tex},{buffer,bytesPerRow:256},{width:64,height:64});dev.queue.submit([enc.finish()]);await buffer.mapAsync(GPUMapMode.READ);
 test.gpuRenderedPixel=[...new Uint8Array(buffer.getMappedRange()).slice(32*256+32*4,32*256+32*4+4)]; test.format=format; buffer.unmap();
 } catch(e){test.gpuError=String(e)}
 try{const gl=document.querySelector('#l').getContext('webgl2',{preserveDrawingBuffer:true}); if(!gl)throw Error('webgl2 null');const ext=gl.getExtension('WEBGL_debug_renderer_info');test.glRenderer=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
 gl.clearColor(.31,.17,.84,1);gl.clear(gl.COLOR_BUFFER_BIT);const p=new Uint8Array(4);gl.readPixels(32,32,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);test.glRenderedPixel=[...p];
 }catch(e){test.glError=String(e)}
 test.done=true;
})();
</script>`;
const server=createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html'}).end(page)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const profile=mkdtempSync(join(tmpdir(),'nd2-render-control-')),chrome=process.env.CHROME;
let err='';
const child=spawn(chrome,['--headless=new','--remote-debugging-port=0','--no-sandbox',`--user-data-dir=${profile}`,'--no-first-run','--window-size=320,200','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-unsafe-webgpu','--enable-features=Vulkan','--use-vulkan=swiftshader','--use-webgpu-adapter=swiftshader','--disable-dev-shm-usage','about:blank'],{stdio:['ignore','ignore','pipe']});
let ws;
try {
 const addr=await Promise.race([new Promise((ok,no)=>{child.stderr.on('data',b=>{err+=b;const m=err.match(/listening on (ws:\S+)/);if(m)ok(m[1])});child.on('close',()=>no(new Error(err.slice(-2000))))}),new Promise((_,reject)=>setTimeout(()=>reject(Error('launch timeout')),30000))]);
 ws=new WebSocket(addr); await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});let seq=0;const wait=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data),p=wait.get(m.id);if(p){wait.delete(m.id);if(m.error)p[1](new Error(m.error.message));else p[0](m.result)}};
 const send=(method,params={},sessionId)=>new Promise((r,j)=>{const id=++seq;wait.set(id,[r,j]);ws.send(JSON.stringify({id,method,params,sessionId}))});
 const {targetId}=await send('Target.createTarget',{url:'about:blank'});const {sessionId:s}=await send('Target.attachToTarget',{targetId,flatten:true});
 const tab=(method,params)=>send(method,params,s);await tab('Page.enable');await tab('Runtime.enable');await tab('Emulation.setDeviceMetricsOverride',{width:320,height:200,deviceScaleFactor:1,mobile:false});
 await tab('Page.navigate',{url:`http://127.0.0.1:${server.address().port}/`});
 let rec={};for(let i=0;i<90;i++){const m=await tab('Runtime.evaluate',{expression:'window.test',returnByValue:true}).catch(()=>null);rec=m?.result?.value??{};if(rec.done)break;await new Promise(r=>setTimeout(r,500))}
 let shot=await tab('Page.captureScreenshot',{format:'png',fromSurface:true});writeFileSync(join(dir,'pixel-control.png'),Buffer.from(shot.data,'base64'));writeFileSync(join(dir,'pixel-control.json'),JSON.stringify(rec,null,2));console.log(rec);
}finally{ws?.close();child.kill();server.close();writeFileSync(join(dir,'pixel-control-chrome.log'),err);setTimeout(()=>{try{rmSync(profile,{recursive:true,force:true,maxRetries:3})}catch(e){} process.exit(0)},2000)}
