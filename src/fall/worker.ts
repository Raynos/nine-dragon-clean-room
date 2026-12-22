// The thread that works out what falls next (asker.ts). Between two rounds it listens, so that a new blast is heard at once.
import { Court, type Answer, type Ask } from './asker';

const scope = globalThis as unknown as { onmessage: (e: { data: Ask }) => void; postMessage(a: Answer): void };
const court = new Court((a) => scope.postMessage(a)), turn = new MessageChannel(); let on = false;
const next = (): void => { if (court.busy) { on = true; turn.port2.postMessage(0); } else on = false; };
turn.port1.onmessage = () => { court.step(); next(); };
scope.onmessage = ({ data }) => { court.ask(data); if (!on) next(); };
