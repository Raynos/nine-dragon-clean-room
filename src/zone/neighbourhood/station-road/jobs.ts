import type { Turn, Work } from '../work';

export const BOARD = 'job/station-road/shadow', SLIP = 'job/station-road/slip';
export const PUNCH = 'secret/station-road/punch';

export const board: Work = {
  id: BOARD, name: 'The Crooked Arrow', kind: 'job', again: 720, first: 'brass',
  turns: {
    brass: { at: 'steps', word: 'A loose shadow board',
      hint: 'A porter catches a brass arrow by its last screw. “It fell off the first square post inside. Nobody can find my stair. Feel that long slot under the point?”',
      acts: [{ label: 'Carry the arrow inside', next: 'socket', load: 'arrow',
        reply: 'Up the granite steps. Face the square post. The pale patch is on your right. Set the long slot over the matching stud.' }],
      later: [{ word: 'A rattle in the post', hint: 'A porter holds up a spare pin. “The next train will shake that sign loose again. Will you put this one in crosswise?”',
        acts: [{ label: 'Take the cross pin', next: 'socket', load: 'pin',
          reply: 'On the square post just inside, brace the point on the right. Look for the longer slot.' }] }] },
    socket: { at: 'jamb', word: 'Fit the brass arrow', direct: true,
      hint: 'Inside the station entrance. Slide the brass arrow to the right side of the square post, over the long stud.',
      tool: { kind:'dial', stops:['left stud','centre seam','right stud'], aim:2, start:1, do:'Fasten' },
      acts: [{ label: 'Fasten', next: 'back',
        reply: 'The shadow makes a flight of steps. Take the right-hand side of the post, cross the hall and duck under the brass tip above the back door.' }] },
    back: { at: 'back', word: 'Test the stair rail', direct: true, hold: .38,
      hint: 'Go round the post to the back door. The rail at the foot of the porters’ stair should be steady under your weight.',
      acts: [{ label: 'Test the rail', choice:'fixed',
        reply: 'A knock from above answers yours. “Go straight through here for the platform. Put your sack down on the landing if your arms get tired. There’s one at every turn.”' }] },
  },
};

const marks = ['two short bars','one clock hand','three tall cuts'];
const slips = [
  { who:'The tailor', piece:'a sleeve of new needles', at:'seats', label:'The departures board', path:'the big dark board by the waiting line', why:'The tailor folds a sleeve back to show a stitched pair of stripes.' },
  { who:'A boy in a paper hat', piece:'a clock spring', at:'clock', label:'The clock post', path:'the round clock, north past the steps', why:'He taps the glass and watches the minute hand pull the light round.' },
  { who:'The binder', piece:'a bundle of wet notices', at:'paste', label:'The red poster', path:'the torn paper on the low wall south of the steps', why:'She presses a sheet against the cuts. Three thin bars of sun.' },
] as const;
export function passenger(n: number) { return (n-1)%slips.length; }

function order(index: number): Record<'line'|'match'|'lead', Turn> {
  const s=slips[index]!, mark=marks[index]!;
  return {
    line: { at:'queue', word:'Someone off the train',
      hint:s.who+' steps out of the queue with '+s.piece+'. “I can’t read the name of my stop. Can we tell by the stamp?”',
      acts:[{ label:'Hold the slip up', next:'match', load: 'stamp-'+index,
        reply:'Cut into the stub, '+mark+'. Step west of the waiting line, where you can see all three signs.' }] },
    match: { at:'point', word:'Point out the stop',
      hint:'The slip has '+mark+'. The passenger looks past your shoulder. Which sign has the same mark?',
      acts:slips.map((p,i)=> i===index
        ? { label:p.label, next:'lead', load:'lead-'+index, reply:'There. Walk the passenger to '+s.path+'.' }
        : { label:p.label, tryAgain:'That sign has '+marks[i]+'. Turn the ticket over again. You can feel '+mark+'.' }) },
    lead: { at:s.at, word:'Match the stub to the sign', direct:true, hold:.32,
      hint:'Take the slip to '+s.path+'. Find '+mark+'.',
      acts:[{ label:'Compare the cuts', choice:s.at, reply:s.why+' “There it is. I can find my way back now.”' }] },
  };
}
const first=order(0), second=order(1), third=order(2);
const rotate = (step:keyof ReturnType<typeof order>):Turn=>({
  ...first[step], later:[second[step],third[step]],
});

export const slip: Work = {
  id: SLIP, name:'The Next Visible Stop', kind:'job', again:300, first:'line',
  turns:{line:rotate('line'), match:rotate('match'), lead:rotate('lead')},
};

export const punch: Work = {
  id:PUNCH, name:'A Stop of Your Own', kind:'secret', first:'stamp',
  turns:{ stamp:{ at:'punch', word:'Try the old roof punch',
    hint:'A punch is bolted to the name sign. Three travellers have left their stops picked out in brass. A clean ticket hangs below them. Where would you get off?',
    acts:[
      {label:'East Cliff',choice:'cliff',reply:'A square window in the ticket. The road curves away beneath your shoes. A lookout is a few steps north, and beyond it, something red.'},
      {label:'Hum Street',choice:'fan',reply:'Four vanes turn on a central pin. You can hear the workshops from here. Walk north along the roof to look down.'},
      {label:'Moon Yard',choice:'moon',reply:'A crescent of paper lifts off on the draught. The punch leaves a moon. Follow the roof north for the view.'},
    ],
  }},
};
