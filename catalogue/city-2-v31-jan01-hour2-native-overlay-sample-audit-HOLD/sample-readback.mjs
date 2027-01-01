// Clearly separate read-only native MSAA sample proof from the resolved source Day display.
// Keeps exact original source render pass sample policy and stores same native target color; optional audit tooling, no shader changes.
export function makeSampleReadback(renderer,day,w,h,digest,assert) {
 const device=renderer.backend.device,queue=device.queue,n=w*h,count=4;
 const sampleBytes=n*count*8;
 const storage=device.createBuffer({size:sampleBytes,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC});
 const read=device.createBuffer({size:sampleBytes,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});
 const shader=device.createShaderModule({code:`
 @group(0) @binding(0) var original: texture_multisampled_2d<f32>;
 @group(0) @binding(1) var<storage, read_write> values: array<vec2<u32>>;
 @compute @workgroup_size(8,8,1) fn main(@builtin(global_invocation_id) id:vec3<u32>){
   if(id.x>=${w}u||id.y>=${h}u){return;}
   let pixel=id.y*${w}u+id.x;let pos=vec2<i32>(id.xy);
   for(var sample=0u;sample<4u;sample++){
     let v=textureLoad(original,pos,i32(sample));
     values[pixel*4u+sample]=vec2<u32>(pack2x16float(v.xy),pack2x16float(v.zw));
   }
 }`});
 const pipeline=device.createComputePipeline({layout:'auto',compute:{module:shader,entryPoint:'main'}});
 let baseline=null,firstHash=null;
 const toB64=bytes=>{const chunks=[];for(let i=0;i<bytes.length;i+=32768)chunks.push(String.fromCharCode(...bytes.subarray(i,i+32768)));return btoa(chunks.join(''));};
 const half1024=0x6400,half1=0x3c00;
 return async mode=>{
   const target=day.dark.scenePass.renderTarget,src=renderer.backend.get(target.texture).msaaTexture;
   assert(src&&src.sampleCount===4&&src.format==='rgba16float'&&src.width===w&&src.height===h&&src.usage&GPUTextureUsage.TEXTURE_BINDING,'actual source native MSAA texture not preserved/readable');
   const bind=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:src.createView()},{binding:1,resource:{buffer:storage}}]});
   const enc=device.createCommandEncoder(),pass=enc.beginComputePass();pass.setPipeline(pipeline);pass.setBindGroup(0,bind);pass.dispatchWorkgroups(Math.ceil(w/8),Math.ceil(h/8));pass.end();enc.copyBufferToBuffer(storage,0,read,0,sampleBytes);queue.submit([enc.finish()]);await read.mapAsync(GPUMapMode.READ);
   const raw=read.getMappedRange(),fullHash=await digest(raw),arr=new Uint16Array(raw);
   const dif=new Uint8Array(n),marker=new Uint8Array(n),ambig=new Uint8Array(n);let changed=0,marked=0,unclassified=0;
   if(!baseline&&mode==='stock'){baseline=arr.slice();firstHash=fullHash;}
   assert(baseline,'source stock raw sample baseline required');
   const audit=mode.startsWith('audit-');
   for(let i=0;i<n;i++)for(let s=0;s<4;s++){
     const j=i*16+s*4,bit=1<<s;
     if(arr[j]!==baseline[j]||arr[j+1]!==baseline[j+1]||arr[j+2]!==baseline[j+2]||arr[j+3]!==baseline[j+3]){dif[i]|=bit;changed++;}
     if(audit){
       const r=arr[j],g=arr[j+1],b=arr[j+2],a=arr[j+3];
       // Exact HDR source-stock eligible = pure green; candidate overlay = pure blue.
       const green=r===0&&g===half1024&&b===0,blue=r===0&&g===0&&b===half1024;
       const hit=mode==='audit-stock'?green:blue;
       if(hit){marker[i]|=bit;marked++;}
       if((r===half1024||g===half1024||b===half1024)&&!(green||blue||(r===half1024&&g===0&&b===0))){ambig[i]|=bit;unclassified++;}
     }
   }
   read.unmap();
   const result={format:'native-gpu-msaa-rgba16float-per-sample-bitmask',sampleCount:4,rawSampleBytes:sampleBytes,rawSampleSHA256:fullHash,stockRawSampleSHA256:firstHash,textureFormat:src.format,textureSampleCount:src.sampleCount,width:w,height:h,changedSampleCount:changed,markerSamples:marked,unclassifiedMarkerSamples:unclassified};
   // Exact compact masks preserve evidence independently in validator; each pixel's low nibble is four actual hardware sample bits.
   result.maskSHA256=await digest(dif.buffer);result.maskBase64=toB64(dif);
   if(audit){result.markerHash=await digest(marker.buffer);result.markerBase64=toB64(marker);result.ambigHash=await digest(ambig.buffer);result.ambigBase64=toB64(ambig);}
   return result;
 };
}
