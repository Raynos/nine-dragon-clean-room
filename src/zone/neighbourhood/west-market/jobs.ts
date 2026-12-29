import type { Life, Turn, Work } from '../work';

export const TOWEL = 'job/west-market/towel';
export const POLE = 'job/west-market/pole';

/** Give the player time to follow Chai to the stairs. If they leave him
 * waiting, he goes back to work until they take an end of the next load. */
export function onStair(life: Life, time: number) {
  const job=life.read(POLE);
  if(job)return !job.result;
  const row=life.read(TOWEL);
  return row?.result==='won' && time-row.updated<90;
}

export const towel: Work = {
  id: TOWEL, kind: 'job', name: 'Who Was Here First?', first: 'lost',
  turns: {
    lost: { at: 'hook', word: 'A gap on the towel line',
      hint: '“We hang our towels in order. Someone stole mine to jump the queue. My rice is already waiting. Can you hold it while I catch him?”',
      acts: [{ label: 'Hold Chai’s place', next: 'lift', who: 'chai', load: 'rice',
        reply: 'Lift the rice. Walk along the towels towards the stair. Find the stolen one with red checks.' }] },
    lift: { at: 'hook', word: 'Take the waiting load', manual: true,
      hint: 'At the freight hall, lift the rice from the fork under the gap in the towel line.',
      acts: [{ label: 'Lift', next: 'snag', reply: 'Walk under the line to the red checks. Keep the rice on your arms.' }] },
    snag: { at: 'towel', word: 'Catch the towel on the rim', manual: true, hold: .45,
      hint: 'Keep the rice up and catch the red checks at the end of the queue nearest the stair.',
      acts: [{ label: 'Catch', next: 'back', load: 'checks', reply: '“That’s mine! Back to the gap. The white one was just ahead of me.”' }] },
    take: { at: 'towel', word: 'Pick up the rice and towel', manual: true,
      hint: 'Both are safe on the fork nearest the stair. Pick them up and return to the gap.',
      acts: [{ label: 'Lift', next: 'back', reply: 'No rush. Follow the line back to the white towel.' }] },
    back: { at: 'hook', word: 'Hang it after the white one', manual: true, hold: .52,
      hint: 'Set down at the first fork by the freight hall. Put Chai back in the queue.',
      acts: [{ label: 'Hang', choice: 'checks',
        reply: '“I can see who came first again. Meet me at the top of the stair when you have two hands free.”' }] },
  },
};

export const landings = ['sling', 'lip', 'first', 'second', 'third', 'fourth', 'foot'] as const;
export const objects = ['shutter', 'rail', 'yoke'] as const;
export const goods = (occurrence: number) => objects[(occurrence - 1) % objects.length];
const messages = [
  '“Down past the red boards. I’ll call the corner.”',
  '“Blind turn! The wall is close. Come round by the cut in the bench.”',
  '“Feel it lighten here? I’ve got the weight. Rest a moment.”',
  '“Halfway. Mind the rope on the outside.”',
  '“Short steps here. Come round the white scar on the rail.”',
  '“Last one. Take it across to the kettle.”',
];
const turns: Record<string, Turn> = {
  pair: {
    at: 'sling', word: 'Take an end of the shutter',
    hint: '“A new shutter for the low house. Six flights, five rests. I’ll duck into the turn as you come round. Which end?”',
    acts: [
      { label: 'Upper end · I follow', next: 'lift0', who: 'upper', reply: 'Chai takes the lower end. “Good. I’ll go first.”' },
      { label: 'Lower end · I lead', next: 'lift0', who: 'lower', reply: '“Leave me room on the inside. I’ll carry the top.”' },
    ],
    later: [
      { word: 'A bed rail for Fook', hint: '“Walnut. A little heavier than that shutter. Shall I walk backwards?”' },
      { word: 'Two lamps and a yoke', hint: '“A spare yoke for a cut. The lamps both work. Let’s keep it that way.”' },
    ],
  },
};
for (let i = 0; i < landings.length - 1; i++) {
  turns['lift' + i] = {
    at: landings[i], word: i ? 'Lift from the worn board' : 'Shoulder the shutter', manual: true,
    hint: i ? 'Rest on the worn ledge. Take your end again to continue down the next flight.' : 'Lift from the top of the stair.',
    later: i ? undefined : [{ word: 'Shoulder the bed rail' }, { word: 'Shoulder the lamp yoke' }],
    acts: [{ label: 'Lift together', next: 'go' + i, reply: messages[i] }],
  };
  turns['go' + i] = {
    at: landings[i + 1], word: i === 5 ? 'Set down by the kettle' : 'Rest on the ledge', manual: true, hold: .35,
    hint: i === 5 ? 'Come out by the stove. Lower your end onto the final fork.' :
      'Walk down one flight. Chai takes the bend. Set down on the worn board before the next turn.',
    acts: i === 5 ? [{ label: 'Lower it', choice: 'delivered',
      reply: 'Chai waits for you to let go first. “I had the easy end.” He said that on the last trip too.' }] :
      [{ label: 'Rest', next: 'lift' + (i + 1), reply: 'The ledge holds the load. Let your arms rest as long as you like.' }],
  };
}
export const pole: Work = {
  id: POLE, kind: 'job', name: 'The Blind Turn', first: 'pair', requires: TOWEL, again: 180, turns,
};
