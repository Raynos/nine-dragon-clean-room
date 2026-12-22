// Computes the first mission's wind, drums and hums off the main thread (made.ts): the drums alone take half a second, and they begin just as ten men do.
import { MADE, type MadeId } from './made';

const scope = globalThis as unknown as { onmessage: (e: { data: MadeId }) => void; postMessage(m: unknown, give: Transferable[]): void };
scope.onmessage = ({ data }) => { const x = MADE[data](); scope.postMessage({ id: data, x }, [x.buffer]); };
