// A roll stays on this device, separate from progress and multiplayer.
// A full roll must never evict a photograph the player chose to keep.
import type { Subject } from './subject';

export const EXPOSURES = 12;
export interface Photograph {
  readonly id: string;
  readonly taken: number;
  readonly place: string;
  readonly width: number;
  readonly height: number;
  readonly blob: Blob;
  readonly subject?: Subject;
}
export type Receipt = 'kept' | 'session' | 'full';

interface Store {
  all(): Promise<Photograph[]>;
  insert(photo: Photograph, space: number): Promise<boolean>;
  remove(id: string): Promise<void>;
}

const usable = (p: Photograph): boolean => p && typeof p.id === 'string' &&
  typeof p.place === 'string' && Number.isFinite(p.taken) && p.width > 0 && p.height > 0 &&
  p.blob instanceof Blob && p.blob.size > 0 && p.blob.type === 'image/jpeg';

export class Album {
  private readonly memory = new Map<string, Photograph>();
  private earlier: Photograph[] = [];
  private pending = Promise.resolve();

  constructor(private readonly store: Store | null) {}

  // The encoder, an open contact sheet and the room may all be finishing
  // a different operation. Even a failed write must release the next one.
  private run<T>(fn: () => Promise<T>): Promise<T> {
    const result = this.pending.then(fn);
    this.pending = result.then(() => {}, () => {});
    return result;
  }

  private async refresh(): Promise<void> {
    if (!this.store) return;
    try { this.earlier = (await this.store.all()).filter(usable); }
    catch { /* Keep the last readable pictures if the browser refuses access. */ }
  }

  read(): Promise<readonly Photograph[]> {
    return this.run(async () => {
      await this.refresh();
      return [...this.memory.values(), ...this.earlier].sort((a,b) => b.taken - a.taken);
    });
  }

  keep(photo: Photograph): Promise<Receipt> {
    return this.run(async () => {
      if (!usable(photo)) throw new Error('Empty photograph');
      if (this.store) {
        try {
          if (!await this.store.insert(photo, EXPOSURES - this.memory.size)) return 'full';
          this.earlier.push(photo);
          return 'kept';
        } catch { await this.refresh(); }
      }
      if (this.earlier.length + this.memory.size >= EXPOSURES) return 'full';
      this.memory.set(photo.id, photo);
      return 'session';
    });
  }

  temporary(id: string): boolean { return this.memory.has(id); }

  remove(id: string): Promise<void> {
    return this.run(async () => {
      if (this.memory.delete(id)) return;
      await this.store?.remove(id);
      this.earlier = this.earlier.filter(p => p.id !== id);
    });
  }
}

const ROLL = 'photographs';

// Only touch IndexedDB when looking at film or taking a picture. Closing
// each handle after its transaction lets a browser clear the site cleanly.
async function transaction<T>(mode: IDBTransactionMode, start: (s: IDBObjectStore) => () => T): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open('nine-dragon-film', 1);
    r.onupgradeneeded = () => r.result.createObjectStore(ROLL, { keyPath: 'id' });
    let blocked = false;
    r.onblocked = () => { blocked = true; reject(new Error('Film store unavailable')); };
    r.onsuccess = () => blocked ? r.result.close() : resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const t = db.transaction(ROLL, mode);
      const result = start(t.objectStore(ROLL));
      t.oncomplete = () => resolve(result());
      t.onabort = () => reject(t.error);
    });
  } finally { db.close(); }
}

export const album = new Album({
  all: () => transaction('readonly', s => {
    const r = s.getAll();
    return () => r.result;
  }),
  insert: (photo, space) => transaction('readwrite', s => {
    // Count and add in the same transaction. Two tabs can race for slot 12.
    const n = s.count();
    n.onsuccess = () => { if (n.result < space) s.add(photo); };
    return () => n.result < space;
  }),
  remove: id => transaction('readwrite', s => {
    s.delete(id);
    return () => {};
  }),
});

export const readRoll = (): Promise<readonly Photograph[]> => album.read();
