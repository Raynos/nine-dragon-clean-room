// Six small scenes with their own streaming centres. Lunch Line keeps
// its three existing groups of tins in the district's moving scenery.
import { card as arm, TERRACE } from '../../../districts/kitchen-line-arm/card';
import { TABLES } from '../../../districts/kitchen-line-arm/where';
import { card as dam } from '../../../districts/north-dam/card';
import { HOUSE } from '../../../districts/north-dam/where';
import { card as gardens } from '../../../districts/dam-gardens/card';
import { card as meadow } from '../../../districts/dam-meadow/card';
import { BOAT } from '../../../districts/dam-meadow/where';
import { card as west } from '../../../districts/north-road/card';
import { M, SOUP } from '../../../districts/north-road/where';
import { put, Y } from '../../../districts/north-road/road';
import { card as east } from '../../../districts/north-road-east/card';
import { M as other, STALL } from '../../../districts/north-road-east/where';
import type { Lane } from '../lanes';
import { open } from './supper';

const at=(id:string,[x,z,face]:readonly [number,number,number],y=Y) => ({id,p:{x,y,z},face});
const table=TABLES[2]!;
export const banks={
  dial:at(arm.id,[table.x,table.z,0],TERRACE+.02),
  turn:at(dam.id,[HOUSE.x[0]+7.44,HOUSE.z[1],0]),
  melon:at(gardens.id,[96.3,-181.5,-90],Y+.012),
  paint:at(meadow.id,BOAT,Y+.19),
  soup:at(west.id,put(M,SOUP,-3,180)),
  cup:at(east.id,put(other,STALL,-3.9,180)),
};

export const bankside:Lane[]=(Object.keys(banks) as (keyof typeof banks)[]).map(key=>{
  const {id,p}=banks[key];
  return {
    name:id,work:[],stops:{[key]:p},open,
    async scene(){
      if(key==='turn'||key==='dial') return {show:(await import('./hours'))[key]};
      return {show:(await import('./water'))[key]};
    },
  };
});
