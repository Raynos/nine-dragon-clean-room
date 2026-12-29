// A patrol pauses for three seconds, then retraces its steps. Positions six seconds apart can be
// identical. Follow both walkers to an end, all the way to the other end and all the way back.
export async function round(w) {
  await w.put([-226.4, 450.12, -165.6], w.NORTH, 1500);
  const read = () => w.p.evaluate(() => window.one.game.fight.dens.of('engine-row.pins')
    .filter(m => m.alive).map(m => ({
      x: m.pos.x, y: m.pos.y, z: m.pos.z, rest: m.round?.rest, awake: m.awake,
    })));
  const ends = [[], []], history = [], names = ['fitter', 'guard'];
  for (let i = 0; i <= 128; i++) {
    const pair = await read(), previous = history.at(-1);
    if (pair.length !== 2 || pair.some((m, j) => m.awake || m.rest === undefined || Math.abs(m.y - 450.1) > .25 ||
        previous && Math.hypot(m.x - previous[j].x, m.z - previous[j].z) > .8)) {
      w.check('the pair stays on the boards and nobody interrupts the round', false, JSON.stringify(pair));
      return;
    }
    history.push(pair);
    for (const [j, m] of pair.entries()) {
      const z = m.z + 1.7 * j; // the guard keeps 1.7 m behind the fitter
      const at = z < -188.8 ? 'grease shed' : z > -171.8 ? 'meter house' : null;
      if (at && ends[j].at(-1) !== at) {
        ends[j].push(at);
        w.say(`   ${i / 2} s, ${names[j]} at ${at}, z ${m.z.toFixed(2)}`);
      }
    }
    if (ends.every(seen => seen.length >= 3) || i === 128) break;
    await w.wait(500);
  }
  for (const [j, name] of names.entries()) {
    const steps = history.slice(1).map((p, n) => Math.abs(p[j].z - history[n][j].z));
    const dz = history.slice(12).map((p, n) => p[j].z - history[n][j].z);
    const out = Math.max(...dz), back = Math.min(...dz);
    const least = Math.min(...dz.map((_, n) => steps.slice(n, n + 12).reduce((a, b) => a + b, 0)));
    w.check(`the ${name} walks more than 2 m every six seconds, including the turns`, least > 2 && out > 2 && back < -2,
      `least ${least.toFixed(2)} m, straight ${out.toFixed(2)} and ${back.toFixed(2)} m`);
    w.check(`the ${name} completes a round`, ends[j].length >= 3, ends[j].join(' to '));
  }
}
