// A deliberate wrong turn from the fresh start. Walk off the marker, jump the square's west
// rail and find the short way out. This is a scripted input run. The body, camera and clock
// remain entirely in the game's hands. These waypoints are independent of the live tracker.
export function walking({ sample, key, finger, touch, stick, nap }, low = 230) {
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
      if (p.dead || p.y < low || Date.now() > end) throw new Error(`Lost the way to ${x}, ${z} at ${p.x}, ${p.y}, ${p.z}`);
      if (done ? done(p) : Math.hypot(p.x - x, p.z - z) < .36) return p;
      const d = Math.max(.85, Math.hypot(p.x - x, p.z - z));
      await steer((x - p.x) / d, (z - p.z) / d, p.yaw);
      await nap(32);
    }
  };
  const pause = async () => { await steer(0, 0); await nap(300); return sample(); };
  return { steer, step, pause };
}

export function hands({ centre, key, until, touch, press, nap, sample, report, finger }) {
  const hint = (text, seconds = 7) => until(() => centre('.hint-box', text), seconds, 'No prompt for ' + text);
  const use = async (text, seconds) => {
    const p = await hint(text, seconds);
    if (touch) await press(p);
    else { await key('keyDown', 'E'); await nap(60); await key('keyUp', 'E'); }
    await nap(150);
  };
  const row = async text => {
    const p = await until(() => centre('button.menu-row', text), 5, 'No menu entry for ' + text);
    await press(p); await nap(380);
  };
  const face = async (yaw) => {
    if (!touch) return;
    const { width, height } = report;
    for (let i = 0; i < 14; i++) {
      const a = (await sample()).yaw - yaw;
      const gap = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(gap) < .08) break;
      // A third line by a travel post makes the journal panel taller in landscape.
      const x = width * .56, y = height * .46, dx = Math.sign(gap) * Math.min(width * .23, Math.abs(gap) * 108);
      await finger('touchStart', { x, y }); await finger('touchMove', { x: x + dx, y }); await finger('touchEnd');
      await nap(150);
    }
  };
  return { hint, use, row, face };
}

export async function miss(controls, mode = 'miss') {
  const market = mode === 'market';
  const { sample, press, centre, read, shot, touch, send, report, nap } = controls;
  const { steer, step, pause } = walking(controls, market ? 225 : 230);
  const { use, row, face } = hands(controls);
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
    if (market) {
      await turn(4.38, 118.35);
      await pause();
      await face(-Math.PI);
      await shot('lai');
      await use('Catch the loose fruit');
      await row('Carry the bruised oranges');
    }
    await turn(7.35, 119.15);
    await turn(7.35, 121.45);
    if (market) {
      await turn(8.8, 121.45);
      await pause();
      await face(0);
      await shot('down');
      await turn(8.8, 108.65);
      await pause();
      await shot('counter');
      await use('Trade the tray');
      await row('A hot supper for Lai');
      report.fruit = await controls.until(async () => {
        const r = await read("one.visit.file.mine.live.get('street-life')?.entries?.['job/dragon-gate/oranges']");
        return r?.choice === 'supper' && r?.paid?.length === 1 && r;
      }, 5, 'Missing fruit receipt');
      await face(2.22);
      await shot('market');
      await turn(8.8, 121.45);
      await pause();
      await face(0);
      await turn(7.35, 121.45);
    }
    await turn(-6.75, 121.45);
    // Release the west key before turning up the next stair. It is possible
    // to walk onto the open gallery here, then meet the far side of the rail.
    if (mode === 'gallery') {
      await turn(-8.43, 121.45);
      await turn(-8.43, 115.65);
      await pause();
      report.gallery = await text();
      if (!report.gallery.includes('Follow the gallery')) throw new Error('The tracker did not name the way back');
      await shot('gallery');
      await turn(-8.43, 121.45);
    }
    let corner = await pause();
    if (corner.x < -7.35) {
      await turn(-6.75, 121.45);
      corner = await pause();
    }
    report.corner = corner;
    await turn(-6.75, 106.25);
    await turn(8.55, 106.25);
    await turn(8.55, 103);
    const escaped = await pause();
    await shot('out');
    if (escaped.y < 249.9 || escaped.hp < 100) throw new Error('Did not regain the square');
    // Pass between the tree seat and the map board, then cross the inlay.
    // At z=97 the keyboard held west into the east carp bench.
    await turn(8.55, 101.35);
    await turn(6.15, 101.35);
    await turn(6.15, 95);
    await turn(-8.9, 95);
    await turn(-8.9, 86.5);
    await pause();
    await shot('gate');
    report.backAt = report.trace.at(-1).ms;
    report.escapeMs = report.backAt - report.trace.find(p => p.y < 232 && p.grounded).ms;
    if (!market && report.escapeMs > 60_000) throw new Error('Recovery took over one minute');
  } finally {
    await steer(0, 0);
  }
}
