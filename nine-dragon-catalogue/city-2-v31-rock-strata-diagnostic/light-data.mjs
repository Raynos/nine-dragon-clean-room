import {city,mod,currentHashes,nativeInfo} from './native.mjs';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
const {Day}=await mod('pages/city/day.ts'),{HOURS,SUNS}=await mod('pages/city/hours.ts');
assert(city.light);const light=city.light;const day=new Day(light);
const {low,n,cell}=light, out=process.argv[4];const info={nativeInfo,sourceHashes:currentHashes(),low,n,cell,lamps:light.lamps,HOURS,SUNS,palette:city.palette,textures:{}};
for(const name of ['light','suns','streets']){
 const {data,width,height,depth}=day[name].image;const buf=Buffer.from(data);const hash=createHash('sha256').update(buf).digest('hex');
 info.textures[name]={width,height,depth,channels:data.length/(width*height*depth),sha256:hash};
 writeFileSync(join(out,name+'.bin'),buf);
}
const {bakeNoise}=await mod('src/look/noise.ts');const texture=bakeNoise();const noise=Buffer.from(texture.image.data);info.noise={width:texture.image.width,height:texture.image.height,sha256:createHash('sha256').update(noise).digest('hex')};writeFileSync(join(out,'noise.bin'),noise);info.sourceHashes=currentHashes();writeFileSync(join(out,'light.json'),JSON.stringify(info));
console.log({low,n,cell,lamps:light.lamps,tex:info.textures});
