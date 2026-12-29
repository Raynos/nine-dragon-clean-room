// What the keeper can put in your hand. No tickets for the brake, the lift or the campaign.
import { RELAY, CLASP } from '../engine-watch/orders';
import type { Lane } from '../lanes';
import type { Turn, Work } from '../work';
import { stations, stops } from './places';

export const GAPS = 'tale/engine-row/gaps', LINKS = 'job/engine-row/links';
export const MEAL = 'job/engine-row/tray', SPOKE = 'secret/engine-row/spoke';

export const breath: Work = {
  id: GAPS, name: 'The Breath Between', kind: 'side', first: 'cup',
  turns: {
    cup: { at: 'tea', word: 'One cup runs over',
      hint: '“I can pour right up to the lip while Five is turning. Then one blade hangs still and look. Tea in my shoes.”',
      acts: [{ label: 'Take a stick of chalk', next: 'chalk', who: 'oi', load: 'chalk',
        reply: '“Try the tall cup on the end. My brother is tired of washing the floor.”' }] },
    chalk: { at: 'tea', word: 'Chalk the waterline', hint: 'Hold at the tea board facing the kettles. Mark the tall cup just below the lip.',
      direct: true, hold: .61, acts: [{ label: 'Mark', next: 'first', load: 'waterline',
        reply: 'The tea leaves a crescent above the chalk. Find the striped sights along the rail, starting opposite the stove.' }] },
    first: { at: 'first', word: 'Catch the first shadow', manual: true,
      hint: 'By the railing across from the stove. Work the sight with one stripe. Hold until the shadow passes.',
      acts: [{ label: 'Catch', next: 'second', load: 'short', reply: 'A thumb of shade. The next sight has two stripes, south along the same rail.' }] },
    second: { at: 'second', word: 'Catch the second shadow', manual: true,
      hint: 'Follow the rail south to the sight with two stripes, level with the forge yard.',
      acts: [{ label: 'Catch', next: 'third', load: 'two-short', reply: 'Another thumb. Follow the rail past the brake to the sight with three stripes.' }] },
    third: { at: 'third', word: 'Time the still blade', manual: true,
      hint: 'Follow the rail to the third striped sight just past the brake. Stay on the boards before the gust.',
      acts: [{ label: 'Catch', next: 'weave', load: 'long',
        reply: 'Three thumbs. The sail hangs slack, then snaps. Turn back into the yard. Oi keeps the samples by the big gear.' }] },
    weave: { at: 'cloth', word: 'Match the sailcloth',
      hint: 'Oi lays two hems together by the harness rack. The edges meet. The old cloth lets the lamplight through. The new one keeps it all out.',
      acts: [{ label: 'Trim a finger off the width', tryAgain: '“Put your nail at the edge. See? Both the same. Hold the cloth up to the light.”' },
        { label: 'Open the tight weave', next: 'method', who: 'man', load: 'open-weave', reply: 'Man loosens a cross thread. Light comes through in little squares. Now to tension the sample.' }] },
    method: { at: 'cloth', word: 'Choose a way to tension it',
      hint: '“It takes two turns. Catch the hush under each blade or pin my test wheel here. Either way the board lift keeps running.”',
      acts: [{ label: 'Turn in the gaps', next: 'turn', load: 'spanner', reply: 'One step left to the red handle. Hold through two quiet gaps.' },
        { label: 'Ask Oi to dog the test wheel', next: 'pin', load: 'service-pin', reply: 'Oi lowers the pawl. Seat the brass pin in the big gear to the left.' }] },
    turn: { at: 'hub', word: 'Work the tension screw', manual: true,
      hint: 'At the red handle by the gear. Hold for two sheltered turns. You can stop between them.',
      acts: [{ label: 'Tension', next: 'fit', load: 'tight', reply: 'Two turns. A loose tail on one side or matching cloth on both? Pick at the harness rack.' }] },
    pin: { at: 'hub', word: 'Seat the service pin', direct: true, hold: .76,
      hint: 'At the gear just left of the harness rack, press the pin home to hold Oi’s test wheel still.',
      acts: [{ label: 'Pin', next: 'set', load: 'pinned' }] },
    set: { at: 'hub', word: 'Turn the screw to chalk', direct: true,
      hint: 'At the pinned gear beside the harness rack, turn the screw two flats. Stop on the white line.',
      tool: { kind: 'dial', stops: ['slack', 'one flat', 'chalk', 'too tight'], aim: 2, do: 'Seat the screw' },
      acts: [{ label: 'Seat', next: 'fit', load: 'tight', reply: 'Oi lifts the pin. Back to the rack on your right. There’s enough cloth to do this two ways.' }] },
    fit: { at: 'cloth', word: 'Fit the new sail', hint: 'Man cuts the last thread. “Who gets the good of it? The families at the tea board or the runners up on the roofs?”',
      acts: [{ label: 'Leave a loose edge', note: 'Longer quiet gaps at tea. The sail yard takes the stitch.', choice: 'edge', hold: .54,
        reply: 'The cups settle. “Come back at sunset. Bring somebody.” Man folds the pattern for the sail yard.' },
        { label: 'Balance a pair', note: 'A steadier push at the glide gate. Kite makers take the lane.', choice: 'pair', hold: .54,
          reply: 'Two tails stretch out together. The first delivery lifts. A copy of the pattern goes to the kite makers.' }] },
  },
};

export const links: Work = {
  id: LINKS, name: 'The Bright Links', kind: 'job', first: 'borrow',
  turns: {
    borrow: { at: 'order', word: 'A keeper’s measuring cord', hint: 'Fung knots her cord every two fingers. Lai takes the line when she’s on deck. A link has slipped. The shiny ones show where they put their hands.',
      acts: [{ label: 'Take the cord', who: 'keeper-fung', next: 'test', load: 'two-fingers',
        reply: 'Walk south from the rope stall. Look for three loops on the rail before the travel stop.' }] },
    test: { at: 'links', word: 'Compare the polished links', hint: 'Just north of the travel stop. Lay the knots over the three loops. Two fingers, four fingers, two fingers. Which pair has slipped?',
      acts: [{ label: 'The first pair', tryAgain: 'Two fingers. Both knots sit square on the bright metal.' },
        { label: 'The middle pair', next: 'draw', reply: 'One knot hangs between two bright links. Take it in until it meets the brass.' },
        { label: 'The last pair', tryAgain: 'That pair sits across two fingers. Look for the extra knot.' }] },
    draw: { at: 'links', word: 'Draw in the long loop', direct: true,
      hint: 'Just north of the travel stop, wind the sliding ring left until the two bright links span two fingers.',
      tool: { kind: 'dial', stops: ['one', 'two fingers', 'three', 'four'], start: 3, aim: 1, do: 'Catch the ring' },
      acts: [{ label: 'Catch', next: 'tug', load: 'joined', reply: 'Follow the cord south past the cake stall. A red flag hangs above the fruit.' }] },
    tug: { at: 'knot', word: 'Send a tug to Six', direct: true, hold: .58,
      hint: 'Under the red flag on the rail opposite the fruit. Hold to raise it, then watch the answering line.',
      acts: [{ label: 'Tug', choice: 'joined', reply: 'The red flag goes up. Two firm pulls come back. The keeper can feel every knot again.' }] },
  },
};

const putDown: Record<string, Turn> = Object.fromEntries(stations.map(site => ['rest-' + site, {
  at: site, word: 'Lift the covered tray', manual: true, hold: .42,
  hint: 'The tray is safe on the ' + ({ kitchen: 'cake stall', drum: 'drum by the gangway', door: 'rack opposite the travel stop',
    five: 'shelf in Five’s yard', three: 'shelf south of the meter house' }[site]) + '. Lift it when you’re ready.',
  acts: [{ label: 'Take the tray', next: 'carry', load: 'covered' }],
} satisfies Turn]));

export const meal: Work = {
  id: MEAL, name: 'Supper Under Cover', kind: 'job', first: 'order', again: 480,
  turns: {
    order: { at: 'kitchen', word: 'A meal for the next shift', hint: '“Five has the shelter today. Walk south past the fruit. The stand by the drum will take the tray if the lid lifts.”',
      acts: [{ label: 'Carry the hot rice to Five', next: 'carry', load: 'covered' }],
      later: [{ hint: '“Three has the shelter. North past the travel stop. Put the tray down on any blue shelf if the lid lifts.”',
        acts: [{ label: 'Take the soup to Three', next: 'carry', load: 'covered' }] }] },
    carry: { at: 'five', word: 'Pass in the rice', manual: true,
      hint: 'South to Five’s yard just past the tea board. Set the tray down on any blue shelf if the lid lifts. Hand it over between gusts.',
      acts: [{ label: 'Hand over the rice', choice: 'five', reply: 'They share the rice off the lid. Someone draws a five in the steam with a thumb.' }],
      later: [{ at: 'three', word: 'Pass in the soup', hint: 'North past the tea stall. Three’s blue shelf stands just before the meter house. Serve between gusts. Rest at any blue shelf.',
        acts: [{ label: 'Hand over the soup', choice: 'three', reply: 'A spoon goes in. A cold hand curls round the warm bowl. Someone leaves the spoon in for the next keeper.' }] }] },
    ...putDown,
  },
};

export const spoke: Work = {
  id: SPOKE, name: 'Where the Spoke Points', kind: 'secret', first: 'sight',
  turns: {
    sight: { at: 'hoop', word: 'Sight through Tam’s hoop', hint: 'True-It Tam is watching a single spoke. It has a little mirror on the end. “Look where the light goes when that one points up.”',
      acts: [{ label: 'Take the sight', next: 'turn', who: 'tam' }] },
    turn: { at: 'hoop', word: 'Raise the mirror spoke', direct: true, hint: 'Point the nick in the brass hoop straight up.',
      tool: { kind: 'dial', stops: ['down', 'side', 'up', 'past'], aim: 2, do: 'Mark the spoke' },
      acts: [{ label: 'Mark', next: 'climb', reply: 'A flash in the east corner of the yard. Take the outside stair under the tower. Count three flights.' }] },
    climb: { at: 'outside', word: 'Read the third reflector', direct: true, hold: .37,
      hint: 'Look west at the third turn of the outside stair, 431 m.',
      acts: [{ label: 'Turn', next: 'high', reply: 'Another flash. Three more flights to the east landing with a forked mirror.' }] },
    high: { at: 'high', word: 'Line up the fork', direct: true, hold: .37,
      hint: 'On the eastern turn of the sixth flight, under the Last Roof.',
      acts: [{ label: 'Sight', next: 'top', reply: 'Three more flights. At the top turn left, past the west drum. The whole row fits inside one little hoop.' }] },
    top: { at: 'top', word: 'Frame all five wheels', hint: 'A line along five hubs. A smudge on the ring smells of hot copper and leather.',
      acts: [{ label: 'Rub the glass clear', choice: 'reflected', reply: 'A glove drying under the vent. The stoker keeps a key on the bench through the open door.' }] },
  },
};

export default {
  name: 'Engine Row', stops, work: [breath, links, meal, spoke], scene: () => import('./scene'),
  clues: [
    { at: 'rise', word: 'Follow the glint', read: life => life.read(SPOKE)?.step === 'climb'
      ? 'Keep to the outside of the tower. At the third turn a little mirror faces west.' : undefined },
    { at: 'top', word: 'Watch the vent', read: life => {
      if (!life.read(SPOKE)?.result) return;
      if (life.read(CLASP)?.result) return 'Five wheels in Tam’s glass. Five copper vanes on your hat.';
      return life.read(RELAY)?.result ? 'Under the spare sheave at the foot of the top flight. A copper curl.' : 'The stoker left a signed slip through the open door.';
    } },
    { at: 'bench', word: 'Look in on the family', read: (life, hour) => {
      const fit = life.read(GAPS)?.choice;
      if (fit === 'edge') return hour >= 17 && hour < 21 ? 'The youngest pours first. It takes two hands to lift the pot. There isn’t a drop on the wood.'
        : '“We leave the lids off now. There’s room for one more here at sunset.”';
      if (fit === 'pair') return 'A folded delivery slip under a saucer. The red streamers on the kite roofs are on the route now.';
    } },
    { at: 'flag', word: 'Keeper Fung’s signal', read: (life, hour) => {
      const report = life.read('street-record/runaway');
      if (report?.repaired) return 'A fresh splice, where the keepers slung a hub after the runaway at Four Towers.';
      if (report?.result === 'won') return 'An upright blade stitched in white. The flag from the mast saved at Four Towers.';
      if (report?.result) return 'A torn pennant from Four Towers. The keepers have sewn the date into the edge.';
      if (hour >= 22 || hour < 5) return 'A mitten hangs on the line. The day watch starts at five. Lai stands in when Fung is on deck.';
      return life.read(LINKS)?.result ? 'Fung’s mark. A double knot means the line pulled clean.' : 'One lift asks a question. Two firm pulls mean the keeper felt it.';
    } },
  ],
} satisfies Lane;
