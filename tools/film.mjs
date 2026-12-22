// Put a film online as a release file. Films never go into the repository's history.
//
//   node tools/film.mjs <film.mp4> <name>        such as: node tools/film.mjs /my/scratch/fall.mp4 b10c-tower-falls
//
// It takes the film's notes off (they can hold machine paths), makes it start playing before it has
// all arrived, uploads it, fetches it back to compare, and prints the address for a file in project/looks/.
// Anyone can open that address. Nothing made from Epic's person may go up this way.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const RELEASE = 'films', LONGEST = 60, BIGGEST = 100e6;
const [source, name] = process.argv.slice(2);
const stop = (why) => { console.error(why); process.exit(1); };
if (!source || !/^[a-z]+\d+[a-z]?-[a-z0-9-]+$/.test(name ?? '')) {
  stop('usage: node tools/film.mjs <film.mp4> <row-and-name>, such as b10c-tower-falls');
}
const read = (command, ...args) => execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');

const { format, streams } = JSON.parse(read('ffprobe', '-v', 'error', '-show_format', '-show_streams', '-of', 'json', source));
const picture = streams.find((stream) => stream.codec_type === 'video');
if (!picture) stop(`${source}: no picture in it.`);
if (picture.codec_name !== 'h264' || picture.pix_fmt !== 'yuv420p') {
  stop(`${source}: ${picture.codec_name} ${picture.pix_fmt} does not play in every browser. Save it with: ffmpeg -i in -c:v libx264 -pix_fmt yuv420p -crf 20 out.mp4`);
}
if (Number(format.duration) > LONGEST) stop(`${source}: ${Math.round(format.duration)} s. A film the owner is shown is under a minute.`);

const work = mkdtempSync(join(tmpdir(), 'film-'));
try {
  const film = join(work, `${name}.mp4`);
  execFileSync('ffmpeg', ['-v', 'error', '-i', source, '-map', '0:v:0', '-map', '0:a:0?', '-map_metadata', '-1', '-map_chapters', '-1',
    '-fflags', '+bitexact', '-c', 'copy', '-movflags', '+faststart', film]);
  const bytes = readFileSync(film);
  if (bytes.length > BIGGEST) stop(`${source}: ${(bytes.length / 1e6).toFixed(0)} MB. The limit is ${BIGGEST / 1e6} MB.`);
  if (/\/(?:Users|home)\/\w/.test(bytes.toString('latin1'))) stop(`${source}: still holds a machine path.`);

  const repo = read('gh', 'repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner');
  if (spawnSync('gh', ['release', 'view', RELEASE]).status !== 0) {
    read('gh', 'release', 'create', RELEASE, '--latest=false', '--title', 'Films', '--notes', 'Films of the build. They are kept here because they are too big for the history. The looks page plays them.');
  }
  const there = read('gh', 'release', 'view', RELEASE, '--json', 'assets', '--jq', '.assets[].name').split('\n');
  if (there.includes(`${name}.mp4`)) stop(`${name}.mp4 is online already. Give the new one its own name, so that old links keep showing what was judged.`);
  read('gh', 'release', 'upload', RELEASE, film);

  const address = `https://github.com/${repo}/releases/download/${RELEASE}/${name}.mp4`;
  const back = await fetch(address);
  if (!back.ok || sha(Buffer.from(await back.arrayBuffer())) !== sha(bytes)) stop(`${address} does not give the same film back.`);
  console.log(`${address}\n${(bytes.length / 1e6).toFixed(1)} MB, ${Number(format.duration).toFixed(0)} s, ${picture.width} x ${picture.height}, sha256 ${sha(bytes).slice(0, 16)}`);
} finally { rmSync(work, { recursive: true, force: true }); }
