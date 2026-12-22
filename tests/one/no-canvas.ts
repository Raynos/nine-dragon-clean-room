/** A canvas that draws nothing, for parts of a picture that are made as their class is made. Only in the test that calls it */
export function noCanvas(): void {
  const g = globalThis as { document?: unknown }; if (g.document) return;
  const pen: object = new Proxy({}, {
    get: (_, k) => (k === 'getImageData' || k === 'createImageData' ? (...a: number[]) => { const [w, h] = a.slice(-2); return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; } : k === 'measureText' ? () => ({ width: 10 }) : () => pen), set: () => true,
  });
  g.document = { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => pen }), /* a picture that never comes (three's ImageLoader) */ createElementNS: () => ({ style: {}, addEventListener: () => {}, removeEventListener: () => {} }) };
}
