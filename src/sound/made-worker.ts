// Computes the city's music off the main thread, layer by layer (made.ts): no picture waits for it.
import { render } from './made';

const scope = globalThis as unknown as { onmessage: (e: { data: readonly [name: string, layer: string] }) => void; postMessage(m: unknown, give: Transferable[]): void };
scope.onmessage = ({ data: [name, layer] }) => { const x = render(name, layer); scope.postMessage({ id: `${name} ${layer}`, x }, [x.buffer]); };
