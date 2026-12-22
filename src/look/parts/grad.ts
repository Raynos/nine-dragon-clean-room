import { dFdx, dFdy, texture } from '../tsl';
/* eslint-disable @typescript-eslint/no-explicit-any */
/** Reads a picture at `at`, as sharp as `smooth` changes across the screen. For places where `at` itself jumps. */
export const grad = (of: any, at: any, smooth: any): any => texture(of, at).grad(dFdx(smooth), dFdy(smooth));
