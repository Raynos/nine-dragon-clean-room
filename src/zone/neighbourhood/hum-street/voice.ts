import type { Work } from '../work';

export const FAN = 'tale/hum-street/fan';

export const voice: Work = {
  id: FAN, name: 'A Voice in the Fan', kind: 'side', first: 'voice',
  turns: {
    voice: { at: 'radio', word: 'A radio answers late',
      hint: '“Which way does the hook bend?” Sui shuts the lid. “I asked that last winter.” A thin voice answers, “Back on itself.”',
      acts: [{ label: 'Try the spare set', next: 'plug', who: 'sui',
        reply: '“Small one on the left. Lift the red catch. Leave the big set for the customers.”' }] },
    plug: { at: 'radio', word: 'Unplug the spare set', direct: true, hold: .5,
      hint: 'Hold the red catch at the left end of Sui’s radio counter.',
      acts: [{ label: 'Unplug', next: 'vane', load: 'test-paper',
        reply: 'The plug comes away. The voice is still there. “Two short, one long.” Sui passes you a strip of paper. Try it by the green fan.' }] },
    vane: { at: 'vane', word: 'Test the paper vane', direct: true,
      hint: 'At the fan shop next door, hold the paper in the draught until it folds right back.',
      tool: { kind: 'bell', stops: ['first tap', 'second tap', 'long fold'], aim: 2, pace: .83, do: 'Catch' },
      acts: [{ label: 'Catch', next: 'pulse', load: 'hooked-paper',
        reply: 'Two quick taps and one long fold. The meter trembles every time a curled wire strikes the pickup. The curl faces the lamp stall.' }] },
    pulse: { at: 'vane', word: 'Read the three dents',
      hint: 'Feel the strip. Two dots and a hook. Which lead would carry a voice past a loose plug?',
      acts: [
        { label: 'The taut cord to the motor', tryAgain: 'A steady pull. The two short taps come through even when you pinch this one still. Try the loose lead.' },
        { label: 'The swinging copper curl', next: 'clip', load: 'two-short',
          reply: 'The curl catches the draft. Follow its twin to the clip on the outer rail, opposite the lamp seller.' },
      ] },
    clip: { at: 'clip', word: 'Centre the pickup', direct: true,
      hint: 'At the rail across from the lamps, slide the shoe to the middle notch. A paper flag repeats the pattern.',
      tool: { kind: 'dial', stops: ['motor', 'two taps', 'line noise'], aim: 1, do: 'Clamp' },
      acts: [{ label: 'Clamp', next: 'rib', load: 'talkback',
        reply: '“Try it again, Hei.” A second voice. The twin lead runs back under the rail. Follow it north past the radios to the short grating.' }] },
    rib: { at: 'grate', word: 'Answer under the rib', direct: true, hold: .6,
      hint: 'Between the battery shop and the umbrella landing, press the two brass pads on the outside of the short grating.',
      acts: [{ label: 'Knock', next: 'pair', who: 'hei',
        reply: '“Someone can hear us!” A laugh. On the landing, two apprentices lean over the other half of the broken talkback.' }] },
    pair: { at: 'pair', word: 'Share the circuit',
      hint: '“I can do the repair when Kit talks me through it,” Hei says. “Only I freeze in front of a crowd.” Kit hands you both ends. “We could teach. Or we could keep practising.”',
      acts: [
        { label: 'Fit the public bench', note: 'An open lesson here and a repair clue at the Night Market dyers.',
          choice: 'bench', reply: 'A pair of spoons taps along from the stair. “Two short. A hook.” Look for a matching teaching strip at the Night Market dye counter.' },
        { label: 'Loop it under the bridge', note: 'A quiet practice corner. The pair can mark a safe way across the dye works.',
          choice: 'private', reply: 'The speaker goes quiet. Two needles nod to one another. “If you need a guide, ask at the Night Market dyers. We know the back way.”' },
      ] },
  },
};
