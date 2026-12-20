import type { District, StackPlan } from '../ground/atlas';
import type { P3 } from '../places/build';
import type plan from '../../../docs/v2/city-plan.json';

interface Survey {
  offset: number[];
  start: number;
  places: Array<{
    id:string; name:string; zh:string; group:string; at:number[]; levels:number[];
    box:{min:number[]; size:number[]}; landmark:string;
  }>;
  links: Array<{a:string; b:string; crossings?:number; how?:string}>;
  floors: Array<[string,number,number,number,number,number,number,number]>;
  rail: number[][];
  stops: Array<[string,number[]]>;
}
export function survey(stack: typeof plan.stack, slice: StackPlan): Survey;
export interface MountedSurvey {
  dispose():void;
  rotate(delta:number):void;
}
export function mountSurvey(host:HTMLElement, data:Survey, options:{
  me:P3;
  open:ReadonlySet<District>;
  initial:District;
  visit(d:District):void;
  locked(d:Exclude<District,'square'>):string;
  back():void;
}):MountedSurvey;
