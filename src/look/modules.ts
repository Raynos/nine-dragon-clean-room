// The text of a shader goes once the graphics chip has translated it. Whoever holds a WebGPU shader module makes the browser keep its whole syntax tree as well,
// in pieces of 80 KB: 6 for the smallest shader, about 15 for one of ours. three.js holds every module for as long as its shader, so the graphics process held 1 GB of them
// at the second visit to the square (23 December 2026). A finished shader needs its module no more. Should another one be made of the same text, the module is made again.

/** ms: so long it stays after somebody has asked for it. One thing's shadow, depth and colour are asked for one after the other */
const STAYS = 4000;

/** what three keeps of a shader's text, and passes on to the chip */
export interface Stage<M extends object> { readonly module: M; readonly entryPoint: string }

/** The same, but the module is held only while it is needed. `makes` makes it anew */
export function lightStage<M extends object>(first: Stage<M>, makes: () => M): Stage<M> {
  const { entryPoint } = first; let held: M | null = first.module, bell: ReturnType<typeof setTimeout> | undefined; const kept = { is: new WeakRef(held) };
  const rests = (): void => { clearTimeout(bell); bell = setTimeout(() => { held = null; }, STAYS); }; rests();
  return { entryPoint, get module() { let m = held ?? kept.is.deref(); if (!m) kept.is = new WeakRef(m = makes()); held = m; rests(); return m; } };
}

interface Text { stage: string; name: string; code: string }
interface Backend { isWebGPUBackend?: boolean; device?: { createShaderModule(d: { label: string; code: string }): object }; get(program: object): { module?: Stage<object> }; createProgram(program: Text): void }

/** Right after renderer.init(). WebGL2 is left as it is */
export function letsTextsGo(renderer: { backend: unknown }): void {
  const backend = renderer.backend as Backend, was = backend.createProgram; if (!backend.isWebGPUBackend) return;
  backend.createProgram = function (program) {
    was.call(this, program); const is = this.get(program), { stage, name, code } = program; if (!is.module) return;
    is.module = lightStage(is.module, () => this.device!.createShaderModule({ label: name ? `${stage}_${name}` : stage, code }));
  };
}
