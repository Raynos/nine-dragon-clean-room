// What a save keeps of a building that has come down: one bit a block, and how many blocks there were. A building that was built anew
// since then has another number of blocks or another name, and what was kept of it no longer counts: it stands.
/** e.g. '3541:AAAAH…'. Nothing gone: '' */
export function pack(gone: Uint8Array): string {
  if (!gone.includes(1)) return ''; const bytes = new Uint8Array(Math.ceil(gone.length / 8)); gone.forEach((v, i) => { if (v) bytes[i >> 3] |= 1 << (i & 7); }); let s = ''; for (const b of bytes) s += String.fromCharCode(b); return `${gone.length}:${btoa(s)}`;
}
/** which blocks are gone; null for what does not fit this building, or cannot be read */
export function unpack(kept: unknown, blocks: number): number[] | null {
  if (typeof kept !== 'string') return null; const [n, text] = kept.split(':'); if (Number(n) !== blocks || !text) return null; let s = ''; try { s = atob(text); } catch { return null; } if (s.length !== Math.ceil(blocks / 8)) return null;
  const out: number[] = []; for (let i = 0; i < blocks; i++) if (s.charCodeAt(i >> 3) >> (i & 7) & 1) out.push(i); return out;
}
