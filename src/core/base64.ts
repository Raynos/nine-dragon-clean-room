/** The bytes that a base64 word stands for. (Uint8Array.from with a function for each letter took half a second for the city's light) */
export function bytesOf(word: string): Uint8Array<ArrayBuffer> { const s = atob(word), to = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) to[i] = s.charCodeAt(i); return to; }
