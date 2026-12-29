// The street keeps its own time. Wait for the dancers to finish the original circuit,
// then follow both carriers and choose a home. Read the saved decision after the menu.
import { walking, hands } from './firstwalk-miss.mjs';

export async function gate(controls, home) {
  const { sample, until, read, shot, report, nap } = controls;
  const { pause, steer, step } = walking(controls);
  const words = () => read('document.body.innerText');
  const choice = () => read("one.visit.file.mine.live.get('street-life')?.entries?.['tale/dragon-gate/head']");
  const { hint, use, row, face } = hands(controls);
  const visit = async (x, z, view) => {
    await step(x, z);
    const at = await pause();
    if (at.y < 249.8 || !at.grounded) throw new Error('Lost the square at ' + view);
    if (view) { report[view] = { ...at, words: await words() }; await shot(view); }
  };
  try {
    await face(Math.PI);
    await visit(-11.1, 129.8);
    await visit(-3.95, 129.85);
    await visit(-1.8, 130.36);
    await visit(1, 130.6, 'doors');
    await visit(1, 136.4, 'room');
    await face(0);
    await shot('from-room');
    await visit(1, 130.62);
    await visit(-1.85, 130.23);
    await visit(-11.3, 129.88);
    await face(Math.PI);
    await visit(-11.35, 142.8);
    await visit(-10.8, 143.77, 'behind');
    if (await choice()) throw new Error('Another hero already picked up the head');
    await hint('Lift the repaired head', 166);
    await shot('unlocked');
    await use('Lift the repaired head');
    await row('Walk with the two');
    await visit(-11.25, 143.5);
    await face(0);
    await visit(-11.25, 135, 'sideways');
    await nap(2200);
    await visit(-11.3, 129.65);
    await visit(-4.31, 130.46);
    await face(1);
    await hint('Take the short pole', 16);
    await shot('pole');
    await use('Take the short pole');
    await row(home === 'hall' ? 'Rehearse slowly' : 'Turn with the performers');
    await face(Math.PI);
    await visit(-1.87, 130.35);
    await visit(-.3, 130.06);
    await face(2.65);
    await hint('Turn together', 9);
    await shot('shadow');
    await use('Turn now', 12);
    await until(async () => (await choice())?.step === 'keep', 2, 'The crown caught');
    await face(Math.PI);
    await nap(2700);
    await visit(1, 130.61);
    await visit(1, 135.18, 'through');
    await use('Set the head down');
    await row(home === 'hall' ? 'Unpin the crown' : 'Leave him under');
    const accepted = await until(async () => {
      const r = await choice();
      return r?.choice === home && r?.paid?.length === 1 && r;
    }, 5, 'Choice or payment missing');
    report.receipt = accepted;
    await nap(home === 'hall' ? 2900 : 7000);
    if (home === 'hall') {
      await face(Math.PI / 2);
      await visit(-2.85, 136.89, 'teacher');
    } else {
      await visit(1, 130.6);
      await visit(-1.79, 130.35);
      await visit(-5.07, 129.6, 'children');
    }
    report.choice = home;
    if (home === 'hall') {
      await visit(1, 135.18);
      await visit(1, 130.61);
      await visit(-1.89, 130.14);
    }
    await visit(-11.16, 129.85);
    await face(0);
    await visit(-11.44, 101.69);
    await visit(-9.31, 98.55);
    await visit(-9.09, 86.46);
    await face(0);
    report.returned = await sample();
    await shot('gate');
  } finally {
    await steer(0, 0);
    report.lastReceipt = await choice();
  }
}
