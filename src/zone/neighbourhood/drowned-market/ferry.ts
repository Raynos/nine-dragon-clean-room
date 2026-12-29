import type { Work } from '../work';

export const FERRY = 'job/drowned-market/ferry';
export const loads = [
  {who:'mender',what:'reed screen',name:'A net mender’s screen',line:'“It catches the wind on the corners. Hold the crossbar on the two white bends.”'},
  {who:'porter',what:'ice box',name:'A dripping block of ice',line:'“The block can slide. Brace the strap twice where the lines turn white.”'},
  {who:'seller',what:'stack of bowls',name:'The eel seller’s bowls',line:'“Don’t let the foot of the stack lift. Tie it to the rail at both white bends.”'},
] as const;
export const loadOf=(n:number)=>loads[(n-1)%loads.length];
const request=(l:typeof loads[number])=>({
  word:l.name, hint:l.line,
  acts:[{label:'Take a passenger and the '+l.what,next:'cast',who:l.who,load:l.what,
    reply:'Board Tin’s skiff. Brace the load twice where the white ropes cross the water. The passenger can help on a second try.'}],
});
export const ferry:Work={
  id:FERRY,name:'Room for One More',kind:'job',first:'fare',again:180,
  turns:{
    fare:{at:'fare',manual:true,...request(loads[0]),later:loads.slice(1).map(request)},
    cast:{at:'cross',manual:true,word:'Cast off with the load',
      hint:'At the east stair, board Tin’s skiff. Brace at both white bends. A bump puts the load back on the next trip.',
      acts:[
        {label:'Cast off',next:'unload',reply:'“Both of us in one piece. Meet me by the little brass mooring.”'},
        {label:'Hold the load together',next:'help',load:'held',
          reply:'The cargo bumped the rail. “I’ve got the other side. Take me back across. I can hold it at both bends.”'},
      ]},
    help:{at:'tie',manual:true,word:'Try again with a helping hand',
      hint:'Call Tin from either shore. The passenger will brace the load while you make a whole crossing.',
      acts:[
        {label:'Take the passenger back',next:'home',reply:'“Here we are. Lower it onto the striped mat by the east stair.”'},
        {label:'Take the passenger across',next:'unload',reply:'“All the way this time. Help me off at the brass loop.”'},
      ]},
    unload:{at:'tie',manual:true,hold:.42,word:'Unload at the west stair',
      hint:'Step off on the outer side and unload at the brass loop by the west stair.',
      acts:[{label:'Unload',choice:'west',reply:'“Leave my fare with Tin. I can manage from here.”'}]},
    home:{at:'east',manual:true,hold:.42,word:'Unload at the east stair',
      hint:'Step off onto the striped mat by the east stair.',
      acts:[{label:'Unload',choice:'east',reply:'The passenger unties the last strap. “That was better. I’ll take the box from here.”'}]},
  },
};
