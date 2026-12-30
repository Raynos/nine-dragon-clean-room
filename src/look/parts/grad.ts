import { dFdx, dFdy, texture, vec2 } from '../tsl';
/* eslint-disable @typescript-eslint/no-explicit-any */
/** Call in the enclosing Fn, before If. A plain toVar() can be deferred
 * by the builder until first use, inside the divergent branch. */
export function gradients(at: any): [any, any] {
  const x = vec2(0).toVar(), y = vec2(0).toVar();
  x.assign(dFdx(at));
  y.assign(dFdy(at));
  return [x,y];
}

/** Reads a picture at `at`, as sharp as `smooth` changes across the screen. For places where `at` itself jumps. */
export const grad = (of: any, at: any, smooth: any): any => texture(of, at).grad(dFdx(smooth), dFdy(smooth));
