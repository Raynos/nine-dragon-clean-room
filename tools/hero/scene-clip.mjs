// Records the proof scene as a clip with its voices.
//   node tools/hero/scene-clip.mjs <tag> [width] [height]
// The page draws the scene frame by frame at a fixed step (main.ts, ?cap=scene) and posts each frame as it is
// drawn; ffmpeg then lays the voice lines over them at the times the scene gave. Frames and the clip land in
// ~/.cache/nine-dragon-hero/<tag>/, outside the repo. The rain under the voices is made here, by ffmpeg.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve } from 'node:path';

const [tag = 'scene', w = '1280', h = '720'] = process.argv.slice(2);
const here = import.meta.dirname, dir = resolve(homedir(), '.cache/nine-dragon-hero', tag), voices = resolve(homedir(), '.cache/nine-dragon-voices/en-acted');
execFileSync('node', [resolve(here, 'capture.mjs'), 'scene', tag, `scene=1&w=${w}&h=${h}`], { stdio: 'inherit' });
const { fps, length, cues } = JSON.parse(readFileSync(resolve(dir, 'cues.json'), 'utf8'));
const args = ['-y', '-hide_banner', '-loglevel', 'error', '-framerate', String(fps), '-i', resolve(dir, 'f-%04d.jpg')];
for (const c of cues) args.push('-i', resolve(voices, c.file));
args.push('-f', 'lavfi', '-t', String(length), '-i', 'anoisesrc=color=pink:amplitude=0.5:sample_rate=44100:seed=7');
const mix = cues.map((c, i) => `[${i + 1}:a]adelay=${Math.round(c.at * 1000)}:all=1,volume=1.5[v${i}]`);
mix.push(`[${cues.length + 1}:a]highpass=f=500,lowpass=f=5000,volume=0.05[rain]`);
mix.push(`${cues.map((_c, i) => `[v${i}]`).join('')}[rain]amix=inputs=${cues.length + 1}:normalize=0:duration=longest,alimiter=limit=0.8:level=false[a]`);
const out = resolve(dir, `dont-go-up-there-${w}x${h}.mp4`);
args.push('-filter_complex', mix.join(';'), '-map', '0:v', '-map', '[a]', '-t', String(length), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', '-preset', 'slow', '-c:a', 'aac', '-b:a', '112k', '-movflags', '+faststart', out);
execFileSync('ffmpeg', args, { stdio: 'inherit' });
// a black frame means a capture went wrong: say so
const seen = spawnSync('ffmpeg', ['-hide_banner', '-i', out, '-vf', 'blackdetect=d=0.05:pix_th=0.06', '-an', '-f', 'null', '-'], { encoding: 'utf8' }).stderr.match(/black_start:\S+ black_end:\S+/g);
console.log(seen ? 'BLACK FRAMES: ' + seen.join('; ') : 'no black frames');
console.log(out);
