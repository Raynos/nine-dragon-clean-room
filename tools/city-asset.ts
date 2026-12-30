// The release name and length are written by city-page.mjs. A partially
// downloaded file in the developer cache must not become the playable city.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

interface CityFile { city: string; file: string; bytes: number }

export async function cityAsset(now: CityFile, cache: string, download: (url: string) => Promise<Buffer>): Promise<Buffer> {
  const name = basename(now.file), path = join(cache, name);
  const matches = (b: Buffer): boolean => b.length === now.bytes &&
    name === `${now.city}-${createHash('sha256').update(b).digest('hex').slice(0, 8)}.city.gz`;
  if (existsSync(path)) {
    const local = readFileSync(path);
    if (matches(local)) return local;
  }
  const bytes = await download(now.file);
  if (!matches(bytes)) throw new Error(`The downloaded city does not match ${name}`);
  mkdirSync(cache, { recursive: true });
  writeFileSync(path, bytes);
  return bytes;
}
