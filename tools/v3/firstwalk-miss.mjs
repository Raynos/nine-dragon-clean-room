// A deliberate wrong turn from the fresh start. Walk off the marker, jump the square's west
// rail and find the short way out. This is a scripted input run. The body, camera and clock
// remain entirely in the game's hands. These waypoints are independent of the live tracker.
export async function miss({ sample, key, finger, press, centre, read, shot, touch, stick, send, report, nap }) {
  const held = new Set();
  let thumb = false;
  async function steer(x, z, yaw = 0) {
    const s = Math.sin(yaw), c = Math.cos(yaw);
    const a = x * c - z * s, b = -x * s - z * c;
    if (touch) {
      if (!a && !b) { if (thumb) await finger('touchEnd'); thumb = false; return; }
      if (!thumb) { await finger('touchStart', { x: stick.x, y: stick.y }); thumb = true; }
      const scale = 54 / Math.max(1, Math.hypot(a, b));
      await finger('touchMove', { x: stick.x + a * scale, y: stick.y - b * scale });
    } else {
      for (const [letter, value] of [['A', -a], ['D', a], ['S', -b], ['W', b]]) {
        if (value > .25 && !held.has(letter)) { await key('keyDown', letter); held.add(letter); }
        else if (value <= .25 && held.has(letter)) { await key('keyUp', letter); held.delete(letter); }
      }
    }
  }
  const step = async (x, z, done, deadline = 7500) => {
    const end = Date.now() + deadline;
    for (;;) {
      const p = await sample();
      if (p.dead || p.y < 230 || Date.now() > end) throw new Error(`Lost the way to ${x}, ${z} at ${p.x}, ${p.y}, ${p.z}`);
      if (done ? done(p) : Math.hypot(p.x - x, p.z - z) < .36) return p;
      const d = Math.max(.85, Math.hypot(p.x - x, p.z - z));
      await steer((x - p.x) / d, (z - p.z) / d, p.yaw);
      await nap(32);
    }
  };
  const pause = async () => { await steer(0, 0); await nap(300); return sample(); };
  const text = () => read('document.body.innerText');
  try {
    await step(-10.3, 116.8);
    const at = await pause();
    if (touch) {
      const button = await centre('#touch .button.jump', '');
      if (!button) throw new Error('No Jump button');
      await press(button);
    } else {
      const space = type => send('Input.dispatchKeyEvent', { type, code: 'Space', key: ' ', windowsVirtualKeyCode: 32 });
      await space('keyDown'); await nap(45); await space('keyUp');
    }
    await steer(1, 0, at.yaw);
    await step(0, at.z, p => p.x > -3.5 || p.y < 240, 3000);
    await pause();
    const landed = await step(-2, at.z, p => p.y < 232 && p.grounded, 3000);
    await pause();
    report.onNet = await text();
    await shot('net');
    if (landed.hp < 100 || Math.abs(landed.y - 231.55) > .18) throw new Error('Missed a clean net landing');
    if (!/Cross the net|iron stair/.test(report.onNet)) throw new Error('The tracker did not name a way up');
    report.turns = [];
    const turn = async (x, z) => {
      const p = await step(x, z);
      report.turns.push({ x: p.x, y: p.y, z: p.z, at: Date.now(), hud: await text() });
    };
    await turn(7.35, 119.15);
    await turn(7.35, 121.45);
    await turn(-6.75, 121.45);
    await turn(-6.75, 106.25);
    await turn(8.55, 106.25);
    await turn(8.55, 103);
    const escaped = await pause();
    await shot('out');
    if (escaped.y < 249.9 || escaped.hp < 100) throw new Error('Did not regain the square');
    await turn(8.55, 97);
    await turn(-8.9, 94.6);
    await turn(-8.9, 86.5);
    await pause();
    await shot('gate');
    report.backAt = report.trace.at(-1).ms;
    report.escapeMs = report.backAt - report.trace.find(p => p.y < 232 && p.grounded).ms;
    if (report.escapeMs > 60_000) throw new Error('Recovery took over one minute');
  } finally {
    await steer(0, 0);
  }
}
