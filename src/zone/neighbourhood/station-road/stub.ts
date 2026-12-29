import type { Life, Work } from '../work';

export const STUB = 'tale/station-road/stub';

export function answer(life: Life) {
  const read = (id:string) => {
    const q=life.read(id);
    return q?.result==='won' ? q.choice : undefined;
  };
  return { tower: read('tale/new-tower/hinge'), family: read(STUB) };
}

export const stub: Work = {
  id: STUB, name: 'The Last Stub', kind: 'side', first: 'halves',
  turns: {
    halves: { at: 'kai', word: 'One ticket, two passengers',
      hint: 'Kai tears a ticket down the middle. “He gets off when his sister clocks in. I carry their supper between trains. Today I think I can carry some good news.”',
      acts: [{ label: 'Take the two halves', next: 'clock', who: 'kai', load: 'stubs',
        reply: '“Ask Lap at the post clock, north past the station steps. He pastes over yesterday’s notices. Catch him before they go into the stove.”' }] },
    clock: { at: 'clock', word: 'The last notice',
      hint: 'Lap peels a wet sheet off the clock post. “My shift ends at six past eight. My sister works upstairs in Moon Yard.” He runs a thumb along the torn edge. “We still split one cake three ways.”',
      acts: [{ label: 'Who gets the third piece?', next: 'paste', who: 'lap', load: 'last-sheet',
        reply: '“Kai. You think he carries all those tins for nothing?” Lap gives you the last sheet. The red stripe fits the old paste marks on the way to the lorries.' }] },
    paste: { at: 'paste', word: 'Match the torn edge', direct: true,
      hint: 'South of the departures board, slide the old notice under the red strip. The notch by the clock cuts through the six-minute line.',
      tool: { kind: 'dial', stops: ['the hour', 'six past', 'twelve past'], aim: 1, do: 'Press flat' },
      acts: [{ label: 'Press flat', next: 'hands', load: 'clock-cut',
        reply: 'Light comes through the first cut at 8.06. A pinwheel is printed beside the other. Walk south past the freight yard to the two neighbours on the pinwheel street.' }] },
    hands: { at: 'hands', word: 'Read the reply',
      hint: 'A woman points to the stub, shows two open hands, then taps two fingers on her wrist. A train drowns out her answer. Ten and two. Which cut fits?',
      acts: [
        { label: 'Two past eight', tryAgain: 'She opens both hands first. Count all the fingers she shows before the two taps.' },
        { label: 'Twelve past eight', next: 'crossing', load: 'second-cut',
          reply: 'A second pinhole at 8.12. She points south to the first bridge, then up to the row of paper moons. Find the split tin at the crossing beyond the bridge.' },
      ] },
    crossing: { at: 'crossing', word: 'Turn the cake tin', direct: true, hold: .45,
      hint: 'Go south past the tower bridge. Opposite the moon cake stall, turn the notched lid at the crossing.',
      acts: [{ label: 'Turn the lid', next: 'tin', load: 'tin-lid',
        reply: 'A crescent in the lid points across the street. Cross into Moon Yard. Pass through Railway, cross to the other house and take the south stair up. The pastry bench overlooks the bridge.' }] },
    tin: { at: 'tin', word: 'Fit the halves to the lid',
      hint: 'Ka-yan turns the lid. “My brother can leave at 8.06. I have to leave for the ovens at 8.12. It takes nine minutes to go round by the platform.” Her knife hovers over the cake.',
      acts: [
        { label: 'Meet here after the platform', tryAgain: 'She cuts a sliver for you. “Six minutes together. Nine minutes to get here. Where could we meet on the way?”' },
        { label: 'Meet halfway on the bridge', next: 'window', who: 'ka-yan', load: 'three-slices',
          reply: 'Three slices in the tin. “Take them down the way you came. The brass flap is on the north rail of the bridge, before the first bench. Kai left a punch on its chain.”' },
      ] },
    window: { at: 'hatch', word: 'Six minutes together',
      hint: 'The hatch still takes their old tickets. The punch can change both routes. Either way, Kai has a piece of cake on his desk tomorrow.',
      acts: [
        { label: 'Open the waiting hatch', note: 'Keep both tickets. The family shares supper with travellers here. A repair set goes to Hum Street.',
          choice: 'hatch', reply: 'The flap becomes a table. Two places and a piece for whoever stops. “Come at six past.” Kai sends the spare radio down for the late shift.' },
        { label: 'Punch a through fare', note: 'Free two seats for the clinic. Open the marked foot route. A courier takes the programme down Hum Stair.',
          choice: 'punch', reply: 'Two half moons drop into the tray. The clinic gets the spare seats. Kai hangs the cut route at the station. Look for a matching mark on Hum Stair.' },
      ] },
  },
};
