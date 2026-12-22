// three's shader words, untyped: its node types are stricter about widths than the shader builder is.
import * as TSL from 'three/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
export type N = any;
export const t = TSL as unknown as Record<string, N>;
