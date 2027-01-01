import fs from "node:fs";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {uploadFarMaterialArrays,validateFarMaterialLayout} from "./upload-far-material-array.mjs";
const dir=new URL("./",import.meta.url), m=JSON.parse(fs.readFileSync(new URL("manifest.json",dir),"utf8"));
const files={};for(const f of m.formats){const b=fs.readFileSync(new URL(f.file,dir));assert.equal(createHash("sha256").update(b).digest("hex"),f.sha256);files[f.file]=b}
assert(validateFarMaterialLayout(m,files));let created=[],written=[];
const device={createTexture:d=>{created.push(d);return{desc:d,destroy(){this.destroyed=true}}},queue:{writeTexture:(dst,src,layout,size)=>{
  const f=m.formats.find(x=>x.file===dst.texture.desc.label);const level=f.mips[dst.mipLevel];assert(src===files[f.file]);assert.equal(layout.offset,level.offset);
  assert.equal(layout.bytesPerRow,level.bytesPerRow);assert.equal(size.width,level.width);assert.equal(size.height,level.height);
  assert.equal(size.depthOrArrayLayers,8);assert(layout.offset+level.byteLength<=src.length);written.push({dst,layout,size})
}}}
const result=uploadFarMaterialArrays(device,m,files,{TEXTURE_BINDING:4,COPY_DST:2});assert.equal(Object.keys(result).length,3);assert.equal(created.length,3);assert.equal(written.length,21);
const bad=structuredClone(m);bad.formats[0].mips[2].offset++;assert.throws(()=>validateFarMaterialLayout(bad,files));
console.log("3 correct generic texture descriptors, 21 exact aligned mock writes, malformed layout rejected; actual GPU not executed.")
