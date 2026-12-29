import type { Turn, Work } from '../work';

export const SANDAL='tale/drowned-market/sandal';
export const taps = ['reed','iron','tile'] as const;
const posts:Record<string,Turn>={};
const where = ['by the sandals','under the black stripe','beside the mooring'];

/** Every unstruck post remains available. The save also names the last
 * strike. Two bright rings and a reply can leave that post after Continue. */
for(let mask=0;mask<7;mask++){
  const first=taps.findIndex((_,i)=>!(mask&(1<<i)));
  const ready=taps.flatMap((_,i)=>mask&(1<<i)?[]:[where[i]]);
  posts['knock'+mask]={
    at:taps[first],word:'Tap an upright',manual:true,
    hint:'Tap the banded posts outside the stair, '+ready.join(', ')+'. Listen for two answers.',
    acts:taps.map((post,i)=>{
      const bit=1<<i,next=mask|bit;
      if(mask&bit)return {label:'Listen again',tryAgain:'The mark is already wet. Try the next post.'};
      const left=taps.findIndex((_,k)=>!(next&(1<<k)));
      return {
        label:'Tap the '+post,next:next===7?'cross':'knock'+next,load:post,
        reply:next===7?'Two knocks. A third voice. “You’re standing on my roof.” Step into Tin’s boat by the striped post.':
          'Two knocks answer under the water. Try the post '+where[left]+'.',
      };
    }),
  };
}
export const sandal: Work = {
  id:SANDAL,name:'The Dry Sandal',kind:'side',first:'shoe',
  turns:{
    shoe:{at:'shoe',word:'Why is one sandal dry?',manual:true,
      hint:'“I heard somebody under the boards. The diving team laughed and hung up my shoes. You can still hear it, if you tap here.”',
      acts:[{label:'Take Ting-ting’s mallet',next:'knock0',who:'ting-ting',
        reply:'Three banded uprights. Tap them in any order, starting beside the shoes or round the pier.'}]},
    ...posts,
    cross:{at:'cross',word:'Pole round the back',manual:true,
      hint:'Step aboard Tin’s skiff beside the striped post. Cross to the other stair with her.',
      acts:[{label:'Cast off',next:'tie',load:'rope',
        reply:'“My paddle’s free. Tie us to the brass loop before you lift the boards.”'}]},
    tie:{at:'tie',word:'Tie off the skiff',manual:true,hold:.51,
      hint:'At the second stair, step off the outer side and tie the skiff to the brass loop.',
      acts:[{label:'Moor',next:'lift',load:'line',
        reply:'Someone has pushed a wedge through the boards. Stand on the dry end of the white plank.'}]},
    lift:{at:'hatch',word:'Lift the board from the dry end',direct:true,hold:.82,
      hint:'Follow the little white plank to a bronze eye under the stair. Lift from the dry end.',
      acts:[{label:'Lift',next:'shop',load:'open',
        reply:'“One air float or a dozen? We trade up through the floor. You found us with your feet.”'}]},
    shop:{at:'counter',word:'Ask the float makers',hint:'“Ting-ting was right. Nobody could see our hatch. Would you take orders down through the floor, or send our sign up?”',
      acts:[
        {label:'Give them a speaking pipe',next:'pipe',load:'tube',
          reply:'Fit the copper horn to the dry board. A long voice for a very short shop.'},
        {label:'Float a sign to the shared stall',next:'sign',load:'blank',
          reply:'Wind the pale line over the blue one. Let the sign rise until both chains take its weight.'},
      ]},
    pipe:{at:'hatch',word:'Seat the speaking pipe',direct:true,hold:.87,
      hint:'Set the copper mouth through the dry board at the little hatch.',
      acts:[{label:'Seat it',choice:'pipe',reply:'“Two red floats and a cork.” An answer comes up through the floor. “Ting-ting, fetch your hose. You can dive with us.”'}]},
    sign:{at:'counter',word:'Wind the sign up',direct:true,
      hint:'Wind the pale end until both lengths hold the sign, at the stall by the hatch.',
      tool:{kind:'dial',stops:['water','rail','hook','both chains'],aim:3,do:'Set the catch',pace:.41},
      acts:[{label:'Latch',choice:'sign',reply:'Two customers wave from Tin’s bow. “I can read it from the stairs!” Ting-ting puts both shoes back on.'}]},
  },
};
