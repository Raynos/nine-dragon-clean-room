/** Optional generic WebGPU texture-array upload. No source-world mapping or renderer assumptions. */
export function validateFarMaterialLayout(manifest, files) {
  if (manifest.width !== 96 || manifest.height !== 96 ||
      manifest.layerCount !== 8 || manifest.mipLevelCount !== 7 ||
      manifest.formats.length !== 3) throw Error("unexpected material layout");
  const names = [["far-albedo.rgba8", "rgba8unorm-srgb"], ["far-normal.rgba8", "rgba8unorm"], ["far-orm.rgba8", "rgba8unorm"]];
  const sizes = [96,48,24,12,6,3,1];
  for (let k=0;k<3;k++) {
    const f=manifest.formats[k], data=files[f.file];
    if (f.file!==names[k][0] || f.textureFormat!==names[k][1] || !(data instanceof Uint8Array) || data.length!==f.bytes || f.mips.length!==sizes.length) throw Error("unexpected format or byte length");
    let offset=0;
    for (let level=0;level<sizes.length;level++) {
      const m=f.mips[level], s=sizes[level], pitch=Math.ceil(s*4/256)*256;
      if (m.level!==level || m.width!==s || m.height!==s || m.offset!==offset ||
          m.bytesPerRow!==pitch || m.rowsPerImage!==s || m.bytesPerLayer!==s*pitch ||
          m.byteLength!==s*pitch*manifest.layerCount) throw Error("unexpected mip layout");
      offset+=m.byteLength;
    }
    if (offset!==data.length) throw Error("unconsumed input data");
  }
  return true;
}
/** Call only with a valid device and verified immutable files; caller owns source family/lighting and lifetime. */
export function uploadFarMaterialArrays(device, manifest, files, usage = globalThis.GPUTextureUsage) {
  validateFarMaterialLayout(manifest, files);
  if (!usage || !Number.isInteger(usage.TEXTURE_BINDING) || !Number.isInteger(usage.COPY_DST)) throw Error("WebGPU usage unavailable");
  const result = {};
  try {
    for (const f of manifest.formats) {
      const texture=device.createTexture({label:f.file,dimension:"2d",
        size:{width:manifest.width,height:manifest.height,depthOrArrayLayers:manifest.layerCount},
        mipLevelCount:manifest.mipLevelCount,format:f.textureFormat,
        usage:usage.TEXTURE_BINDING|usage.COPY_DST});
      result[f.file]=texture;
      for(const m of f.mips) {
        device.queue.writeTexture({texture,mipLevel:m.level,origin:{x:0,y:0,z:0}},
          files[f.file],{offset:m.offset,bytesPerRow:m.bytesPerRow,rowsPerImage:m.rowsPerImage},
          {width:m.width,height:m.height,depthOrArrayLayers:manifest.layerCount});
      }
    }
  } catch(e) {
    for (const texture of Object.values(result)) texture.destroy();
    throw e;
  }
  return result;
}
