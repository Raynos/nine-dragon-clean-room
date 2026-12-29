// Market evidence. Walk from Play with keys or a thumb, down the iron stair,
// through the hanging aisle and up to a working cook. Reopen the real save.
// Read the scene without changing it. A projected point does not prove
// visibility through walls or a face looking our way. Check the pictures too.
import assert from 'node:assert/strict';

function sample() {
  const { game: { hero, camera, cam, scene } } = window.one, p = hero.pos, eye = camera.position;
  const rows = [], v = eye.clone(), round = x => Math.round(x * 1000) / 1000;
  const add = (x, y, z, facing, mesh, mine) => {
    const player = Math.hypot(p.x - x, p.z - z, p.y - y), lens = Math.hypot(eye.x - x, eye.z - z, eye.y - y - 1.52);
    if (Math.abs(y - p.y) > 1.1 || Math.min(lens, player) > 8) return;
    v.set(x, y + 1.52, z).project(camera);
    const inFrame = Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1 && Math.abs(v.z) <= 1;
    const front = ((eye.x - x) * Math.sin(facing) + (eye.z - z) * Math.cos(facing)) / (Math.hypot(eye.x - x, eye.z - z) || 1);
    rows.push({ x: round(x), y: round(y), z: round(z), player: round(player), lens: round(lens), front: round(front), inFrame,
      kind: mesh.name, material: mesh.material.name, row: mine?.row, texture: mine?.face?.version, image: mine?.face?.image?.width });
  };
  for (const group of scene.children) {
    if (!group.visible || !group.children.some(o => o.name === 'figures')) continue;
    for (const o of group.children) {
      if (!o.visible) continue;
      if (o.name === 'figures') {
        const { instanceCount, attributes: { iAt, iHow } } = o.geometry;
        // iHow.z is one for a body's shadow or reflection.
        for (let i = 0; i < instanceCount; i++) if (!iHow.getZ(i)) add(iAt.getX(i), iAt.getY(i), iAt.getZ(i), iAt.getW(i), o);
      } else {
        const b = o.children.find(m => m.visible && m.userData.mine);
        if (b) add(o.position.x, o.position.y, o.position.z, o.rotation.y, b, b.userData.mine);
      }
    }
  }
  return { ms: Math.round(performance.now()), x: round(p.x), y: round(p.y), z: round(p.z), dead: hero.dead, yaw: cam.yaw, pitch: cam.pitch, rows };
}

const stairs = [[12.6, 90.6], [19.2, 90.6], [19.2, 87.4], [12.6, 87.4]];
const into = [[-8.9, 94.6], [-8.9, 90.7], [3, 90.7], [9.5, 90.7], ...stairs, ...stairs, ...stairs, ...stairs];
const at = (row, x, z) => Math.hypot(row.x - x, row.z - z) < .24;
const cook = row => at(row, 5.85, 95.5);
const body = row => row.kind !== 'figures' && row.texture > 0 && row.image >= 256;
const detailed = row => body(row) && row.kind === 'resident' && row.material === 'crowd, near';
const near = r => r.inFrame && (r.player <= 1.5 || r.lens <= 1.5);
const staff = [[5.85, 95.5], [3.45, 92.25], [6.9, 92.2], [2.05, 97.9]];
const angle = r => Math.atan2(Math.sin(r), Math.cos(r));

export async function market({ send, read, frame, finger, nap, touch, width, height }, visit, report, check) {
  const trace = report[visit] = [], held = new Set();
  let stick, thumb = false;
  const sampleNow = async label => {
    const v = await read('(' + sample + ')()');
    if (label) v.label = label;
    trace.push(v);
    return v;
  };
  const shot = async label => {
    const p = await sampleNow(label);
    await frame(visit + '-' + label);
    return p;
  };
  const steer = async (dx = 0, dz = 0, yaw = 0) => {
    const d = Math.max(.8, Math.hypot(dx, dz));
    const a = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / d, b = (-dx * Math.sin(yaw) - dz * Math.cos(yaw)) / d;
    if (touch) {
      if (!a && !b) { if (thumb) await finger('touchEnd'); thumb = false; return; }
      if (!thumb) { await finger('touchStart', stick); thumb = true; }
      await finger('touchMove', { x: stick.x + a * 54, y: stick.y - b * 54 });
      return;
    }
    for (const [c, v] of [['W', b], ['S', -b], ['D', a], ['A', -a]]) {
      const on = v > .28;
      if (held.has(c) === on) continue;
      await send('Input.dispatchKeyEvent', { type: on ? 'keyDown' : 'keyUp', code: 'Key' + c, key: c.toLowerCase(), windowsVirtualKeyCode: c.charCodeAt(0) });
      if (on) held.add(c); else held.delete(c);
    }
  };
  const walk = async route => {
    for (const [x, z] of route) {
      const expires = Date.now() + 11000;
      for (;;) {
        const p = await sampleNow();
        if (p.dead || p.y < 224 || Date.now() > expires) throw new Error('Lost the way to ' + [x, z] + ' at ' + [p.x, p.y, p.z]);
        if (Math.hypot(p.x - x, p.z - z) < .42) break;
        await steer(x - p.x, z - p.z, p.yaw);
        await nap(34);
      }
    }
    await steer();
  };
  let mouse = width - 50;
  const turn = async yaw => {
    if (!touch && !(await read('!!document.pointerLockElement'))) {
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased'])
        await send('Input.dispatchMouseEvent', { type, x: mouse, y: height * .5, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: 1 });
      await nap(250);
      assert(await read('!!document.pointerLockElement'), 'Mouse look was not enabled');
    }
    for (let i = 0; i < 16; i++) {
      const p = await sampleNow(), dx = angle(p.yaw - yaw);
      if (Math.abs(dx) < .065) return;
      if (!touch) {
        mouse += Math.max(-238, Math.min(238, Math.round(dx / .0023)));
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: mouse, y: height * .5 });
      } else {
        const x = width * .6, y = height * .4;
        await finger('touchStart', { x, y });
        await finger('touchMove', { x: x + Math.max(-width * .22, Math.min(width * .22, dx / .0052)), y });
        await finger('touchEnd');
      }
      await nap(130);
    }
    throw new Error('Could not turn to ' + yaw);
  };
  try {
    if (visit === 'first') {
      await nap(3100);
      await sampleNow('square');
      const start = await frame('square');
      if (touch) {
        const [b] = start.boxes['#touch .ring'];
        stick = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
      }
      await walk(into);
      await nap(300);
      const bottom = await shot('stair');
      assert(Math.abs(bottom.y - 226) < .3, 'Did not reach the hall');
      await turn(Math.PI / 2);
      await walk([[9, 88.5], [7.4, 88.6]]);
      await nap(200);
      await shot('aisle');
      await walk([[1.5, 89.8], [1.5, 92.6], [5.65, 93.4]]);
      await turn(Math.PI);
    }
    const arrived = await shot('counter');
    assert(Math.abs(arrived.y - 226) < .35 && Math.hypot(arrived.x - 5.8, arrived.z - 93.4) < 1.1, 'Missing saved counter');
    if (Math.abs(angle(arrived.yaw - Math.PI)) >= .065) await turn(Math.PI);
    for (const [ms, label] of [[450, 'serve'], [1500, 'ladle'], [2100, 'later']]) {
      while (trace.at(-1).ms - arrived.ms < ms) { await nap(50); await sampleNow(); }
      await shot(label);
    }
    // The hat can overlap the cook at the straight-on angle. Turn to the
    // open side of the counter and stay for the return to the work.
    if (visit === 'return' || check) {
      await turn(Math.PI - .52);
      await nap(550);
      await shot('angle');
      await nap(730);
      await shot('stir');
    }
    const reached = trace.filter(s => s.ms >= arrived.ms);
    const resolved = reached.find(s => s.rows.some(r => cook(r) && r.inFrame && body(r)));
    const close = reached.find(s => s.rows.some(r => cook(r) && r.inFrame && detailed(r)));
    const blanks = trace.filter(s => s.rows.some(r => near(r) && !body(r)));
    const ready = trace.find(s => s.label === 'ladle');
    const summary = report[visit + 'Result'] = { samples: trace.length, arm: trace.filter(s => s.rows.some(near)).length,
      projectedFiguresWithinReach: blanks.length, cookMs: resolved ? resolved.ms - arrived.ms : null,
      detailedMs: close ? close.ms - arrived.ms : null,
      staff: staff.map(([x, z]) => ready.rows.find(r => at(r, x, z))?.row ?? null) };
    console.log(visit, summary);
    if (check) {
      assert(resolved && summary.cookMs <= 2000, 'No textured cook within two seconds');
      assert(close && summary.detailedMs <= 2000, 'No detailed working face within two seconds');
      assert(ready.rows.some(r => cook(r) && r.inFrame && r.front > .7 && detailed(r)), 'The cook turned away or lost detail');
      assert.equal(blanks.length, 0, 'A nearby resident stayed a figure');
      // The roster gives these four people distinct permanent bodies. The
      // tea seller can be culled farther down the aisle behind the stove.
      const rows = [4, 5, 14, 2];
      for (let i = 0; i < staff.length; i++) {
        if (i === 3 && summary.staff[i] == null) continue;
        assert.equal(summary.staff[i], rows[i], 'Different seller at ' + staff[i]);
      }
      for (const s of reached) for (const r of s.rows) {
        if (cook(r) && r.inFrame && r.player < 3) assert(detailed(r) && r.row === rows[0], 'Cook changed in sight');
      }
    }
  } finally { await steer(); }
}
