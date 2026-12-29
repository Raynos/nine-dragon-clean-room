import { parentPort, workerData } from 'node:worker_threads';
import './hooks.mjs';
globalThis.location = new URL('http://localhost/assets/shapes-worker-xyz.js');
globalThis.self = { postMessage: (value, transfers) => parentPort.postMessage(value, transfers) };
await import(workerData.url);
parentPort.on('message', (data) => void self.onmessage({ data }));
