// Source-independent glTF image-content reuse audit. This is NOT an automatic GLB loader,
// runtime texture cache, source integration, performance claim, or material-authority change.
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
export const sha256 = data => createHash('sha256').update(data).digest('hex');
const UINT = v => Number.isInteger(v) && v >= 0;
const DEFAULT_SAMPLER = {wrapS:10497,wrapT:10497,minFilter:9987,magFilter:9729};
export const canonical = obj => JSON.stringify(obj, Object.keys(obj).sort());
export function normalizedSampler(gltf, texture) {
  const s = gltf.samplers?.[texture.sampler] ?? {};
  const out = {...DEFAULT_SAMPLER};
  for (const k of Object.keys(DEFAULT_SAMPLER)) if (s[k] !== undefined) out[k] = s[k];
  for (const k of ['wrapS','wrapT']) assert([10497,33071,33648].includes(out[k]),k);
  assert([9728,9729,9984,9985,9986,9987].includes(out.minFilter));assert([9728,9729].includes(out.magFilter));
  // Explicit consumer policy: unsupplied glTF filter is trilinear/linear here. A different
  // renderer default MUST use its own effective sampler normalization/key, not this key.
  return out;
}
const rolesForMaterial = m => [
 ['baseColor','srgb',m.pbrMetallicRoughness?.baseColorTexture],
 ['emissive','srgb',m.emissiveTexture],
 ['normal','linear',m.normalTexture],
 ['metallicRoughness','linear',m.pbrMetallicRoughness?.metallicRoughnessTexture],
 ['occlusion','linear',m.occlusionTexture]
].filter(x=>x[2]);
export function readGlb(raw) {
 assert(Buffer.isBuffer(raw));assert(raw.length>=20 && raw.readUInt32LE(0)===0x46546c67 && raw.readUInt32LE(4)===2 && raw.readUInt32LE(8)===raw.length);
 const n=raw.readUInt32LE(12);assert(n%4===0 && raw.readUInt32LE(16)===0x4e4f534a);assert(20+n+8<=raw.length);
 const g=JSON.parse(raw.subarray(20,20+n).toString('utf8')), sz=raw.readUInt32LE(20+n);assert(raw.readUInt32LE(24+n)===0x004e4942 && 28+n+sz===raw.length);
 const bin=raw.subarray(28+n);return {g,bin};
}
export function embeddedPng(gltf,bin,imageIndex){
 const i=gltf.images?.[imageIndex];if(!i||i.uri||i.mimeType!=='image/png')throw new Error('Only embedded ordinary PNG images supported');
 const v=gltf.bufferViews?.[i.bufferView];assert(v && v.buffer===0 && UINT(v.byteOffset??0) && UINT(v.byteLength));const a=v.byteOffset??0,b=a+v.byteLength;assert(b<=bin.length);
 const data=bin.subarray(a,b);assert(data.length>=33 && data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) && data.subarray(12,16).toString()==='IHDR');
 return {payloadSha256:sha256(data),bytes:data.length,width:data.readUInt32BE(16),height:data.readUInt32BE(20)};
}
export function glbTextureUseAudit(raw,decode={format:'rgba8',flipY:false,premultiplyAlpha:false,mipPolicy:'engine-default',normalConvention:'gltf+Y'}){
 const {g,bin}=readGlb(raw);if(g.extensionsRequired?.length||g.extensionsUsed?.some(x=>!['KHR_texture_transform'].includes(x)))throw new Error('Unsupported extension semantics; explicit renderer handling required');
 for(const k of ['format','mipPolicy','normalConvention'])assert(typeof decode[k]==='string'&&decode[k].length>0,'Explicit decode policy '+k);
 for(const k of ['flipY','premultiplyAlpha'])assert(typeof decode[k]==='boolean','Explicit decode policy '+k);
 const result=[];
 for(let i=0;i<(g.materials??[]).length;i++)for(const [role,colorSpace,info] of rolesForMaterial(g.materials[i])){
  assert(UINT(info.index));const tex=g.textures?.[info.index];assert(tex && UINT(tex.source) && !tex.extensions);const image=embeddedPng(g,bin,tex.source),sampler=normalizedSampler(g,tex);
  // Content/interpretation key for sampled image: color-space and decode behavior remain
  // separate; content hash alone is intentionally not a safe renderer texture cache key.
  const textureKey=sha256(canonical({...image,colorSpace,format:decode.format,flipY:decode.flipY,premultiplyAlpha:decode.premultiplyAlpha,mipPolicy:decode.mipPolicy,normalConvention:role==='normal'?decode.normalConvention:'na'}));
  const samplerKey=sha256(canonical(sampler));
  result.push({materialIndex:i,role,colorSpace,sourceImageIndex:tex.source,...image,textureKey,samplerKey});
 }
 return result;
}
