// Memory given back at once. A large array that nobody holds any more stays until the browser clears up, and it sees little reason to: 30 s after a phone's city stood there 700 MB of its 1,170 MB of arrays
// were dead ones (25 December 2026), and a phone closes a page by what it holds, not by what it needs. Handing a buffer over to one of no length frees it there and then.
//
//   frees(array);      // nobody reads this again, whoever still has it. Only on a phone, and only where the array is all there is in its buffer
/** said once, by the page (pages/one/page.ts) */ export const FREES = { phone: false };
export function frees(a: ArrayBufferView | ArrayBuffer): void {
  if (!FREES.phone) return; const own = a instanceof ArrayBuffer ? a : a.byteLength === a.buffer.byteLength ? a.buffer as ArrayBuffer : null;
  /* (Safari has it since 17.4, Chrome since 114. Elsewhere it is cleared up later, as ever) */ try { (own as { transfer?(n: number): ArrayBuffer } | null)?.transfer?.(0); } catch { /* it is somebody else's just now */ }
}
