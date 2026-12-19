// ?live=1: the page Jake reads on the phone. Fps now, over 10 s, and the worst frame, as really drawn.
import { FrameStats } from '../render/frames';

export function livePanel(fps: number, info: () => string): (now: number) => void {
  const q = new URLSearchParams(location.search);
  const box = document.createElement('div'), text = document.createElement('div'), row = document.createElement('div');
  box.id = 'live';
  const link = (label: string, set: Record<string, string>) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = () => { for (const [k, v] of Object.entries(set)) q.set(k, v); location.search = q.toString(); };
    row.append(b);
  };
  link('WebGPU', { gl: '0' });
  link('WebGL2', { gl: '1' });
  link('Yard', { course: '0' });
  link('Course', { course: '1' });
  box.append(text, row);
  document.body.append(box);

  const stats = new FrameStats(fps);
  document.addEventListener('visibilitychange', () => stats.reset());
  let shown = 0;
  return (now) => {
    stats.add(now);
    if (now - shown < 500) return;
    const r = stats.read();
    if (!r) return;
    shown = now;
    text.textContent = `${r.now.toFixed(0)} fps now, ${r.avg.toFixed(1)} over ${r.span.toFixed(0)} s (held to ${fps})\n`
      + `worst frame ${r.worst.toFixed(0)} ms, late frames ${r.late}\n${info()}`;
  };
}
