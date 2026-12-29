// A second neighbourhood keeps a physical trace of the crossing. No reading or visiting pays the event again.
import type { Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { on } from '../../districts/coffin-row/where';
import { storyHolds } from '../big';
import { onPhone, stands } from '../city/now';
import type { Offer, Running, Zone } from '../open';
import { Cast } from '../stories/cast';
import { Props } from '../stories/props';
import { streetLife } from '../street-life';
import { answer, type Word } from './afterwords';
import { keepsake } from './keepsakes';
import { carried, visitWords } from './carried';
import { worker } from './cast';
import { hatch } from './hatch';
import { causes, freightReport, incidents, onFreight, type PublicCause } from './sites';
import { distance } from './work';
import * as art from './props';

export function landing(district: string): PublicCause | undefined {
  return district === 'rope-street' ? 'on-the-cart' : causes.find(id => incidents[id].receives === district);
}

type Tale = { spot: string; won: Word; lost: Word; left: Word };
const tales: Record<PublicCause, Tale> = {
  'on-the-cart': {
    spot: 'hall',
    won: ['Show the porter the bed knot', '“Two turns and a tuck. We got that bed past twelve corners without waking her.”'],
    lost: ['Read the chalk number', 'Seventy-two in a square. The porter has the boards ready to come off.'],
    left: ['Tighten the birdcage strap', '“Listen for the bell at the foot of West Market. The bed still needs a dry place.”'],
  },
  'one-tap': {
    spot: 'head',
    won: ['Follow the red bucket', 'Two colours of cord on one handle. Both queues leave their cups at one bench now.'],
    lost: ['Lift the double yoke', '“Water weighs twice as much two rings down. Don’t let them keep that padlock.”'],
    left: ['Read the chalk on the tin', '“Evens go first tomorrow. Nobody has to take turns if we can get a second draw.”'],
  },
  'last-boat-up': {
    spot: 'noodles',
    won: ['Buy noodles from the third boat', '“I kept the stock boiling all the way up.”'],
    lost: ['Trace a name on the baggage', 'Behind the shut flood doors, six painted prows. The families here still need the names.'],
    left: ['Read the ladder tally', 'One ladder short. A painter still swings beside the burial stair.'],
  },
  'lamp-line': {
    spot: 'view',
    won: ['Count the white strokes', 'Four strokes on the station table. A wet paw print beside the last.'],
    lost: ['Turn the broken search lamp', '“We marked the turning point twice. Take the next search light there first.”'],
    left: ['Count the burnt wicks', 'The searchers brought the wicks back in a cloth. Their empty tins are still in the lane.'],
  },
  'the-knot': {
    spot: 'camp',
    won: ['Check the red rope order', 'Seven coils in red, all going to one street in Hanging Village.'],
    lost: ['Count the unused hooks', '“All four hooks came back. Now we need good beams where they’re moving.”'],
    left: ['Unroll the plank measure', 'One end is marked a storey down. The other is marked a hand too low.'],
  },
  payday: {
    spot: 'gate',
    won: ['Turn out a sleeve for sale', 'An unpaid guard left a brass button in the hem. The rest of the coat went for rice.'],
    lost: ['Compare the two prices', 'Fresh paste and an extra zero. The old slip is still under there.'],
    left: ['Look inside a new coat', '“They stitched the delivery route right through this lining. Take it to the bridge.”'],
  },
  runaway: {
    spot: 'lip',
    won: ['Match the keeper’s flag', '“See it on the high roof? The blade holds. It hasn’t turned an engine since.”'],
    lost: ['Feel the cut line', 'Every end has snapped in the same gust. There’s a place for a marker at the bare mast.'],
    left: ['Read the broken hub tag', '“We lost a blade and its hub. Meet the clear-up crew by the lone pine after dawn.”'],
  },
  blackout: {
    spot: 'tea',
    won: ['Read the night meal ticket', 'The porters have put out an extra setting by the public scale.'],
    lost: ['Find the two handprints', '“One of us on each end. We took every parcel down by hand.”'],
    left: ['Count the lanterns on loan', 'Seven lanterns went to the gate. The high stalls lost the last trade of the night.'],
  },
};

const thirds = [-115.41, -109.46, -103.52, -97.58, -85.79, -74.32];
const third = on('low', thirds[2]!, 1.67, .05);
const cook = on('low', thirds[2]! + 1.24, 4.13, -.4);
function flotilla(p: Props): void {
  thirds.forEach((z, i) => {
    const at = on('low', z, 4.17, i === 2 ? -.4 : -2.48 - (i % 2) * .48);
    const g = p.add(art.boat(i), at); g.name = 'boat/' + (i + 1); g.visible = true;
    const line = p.add(art.davit(150 - at.y), at); line.visible = true;
  });
  const tray = p.add(art.meal, on('low', thirds[2]!, 2.5, .37), Math.PI / 2);
  tray.name = 'third-boat-counter'; tray.visible = true;
}
// Before the turn into a receiving street the cargo is already on its floor.
// The shop and its loading crew belong only to the record for this circuit.
const moorings = [thirds[0]!, thirds[5]!].map(z=>on('low',z,4.17,-2.48));
// The marked approach stays clear. Leave the counter to the visitor's right.
export const besideMark = (anchor:Mark):Vec => ({
  x:anchor.at.x+.64*Math.cos(anchor.facing), y:anchor.at.y-.035, z:anchor.at.z-.64*Math.sin(anchor.facing),
});
export function receiving(o: Zone, id: PublicCause, district = o.ground.id, send?: (offer?: Offer) => void): Running {
  const life=streetLife(o.visit), road=district==='rope-street', account=tales[id];
  const [comes,goes] = onPhone() ? [18,24] as const : [28,36] as const;
  const name=road?'road':account.spot;
  const mount=send ?? (hand=>o.offers(hand?[hand]:[]));
  const boat=id==='last-boat-up' ? hatch(o,{id:'third-boat',at:third,by:cook,reach:1.8,stand:null},
    'The third boat','Hot from the winch road',['beef-noodles','wonton-soup']) : undefined;
  let refresh=0, last='', ended=false, props:Props|undefined, keeper: Cast|undefined;
  let moving: ReturnType<typeof keepsake>|undefined;
  const clear=():void=>{
    last=''; moving=undefined; props?.stop(); props=undefined;
    keeper?.stop(); keeper=undefined;
    mount();
  };
  const show=():void=>{
    const anchor=o.game.marks[o.inside?name:district+'/'+name];
    const range=props?goes:comes;
    if (!anchor || !stands(district) || !o.near(anchor.at,range) &&
        !(boat && (o.near(third,range) || moorings.some(p=>o.near(p,range))))) {
      if(props) clear();
      return;
    }
    const {entry:event,tool}=carried(o.visit,id), how=event?.result;
    if(!event||!how) { if(props) clear(); return; }
    const fixed=!!event.repaired, stamp=event.occurrence+'/'+how+'/'+fixed+'/'+tool;
    const market=!!boat && how==='won' && !tool;
    if (boat && !market && !o.near(anchor.at,range)) { if(props) clear(); return; }
    if(stamp===last) return;
    if(props) clear();
    const at=market ? third : besideMark(anchor);
    const fromHall=id==='blackout' && onFreight(event);
    const p=props=new Props(o.game);
    last=stamp;
    const current=():boolean=>{
      if(ended || props!==p || !stands(district)) return false;
      const fresh=carried(o.visit,id);
      return fresh.tool===tool && fresh.entry?.occurrence===event.occurrence &&
        fresh.entry.result===how && !!fresh.entry.repaired===fixed;
    };
    const source=(tool?'witness/visit/':'witness/')+id, n=event.occurrence;
    if(market) {
      flotilla(p);
      // Cast owns a scene node as soon as it is constructed. A crossing
      // during its outfit load must retire both that node and the late body.
      const next=keeper=new Cast(o.game);
      void next.makes('soup',worker('last-boat-up',false),async()=>{}).then(()=>{
        if(!current()) { next.stop(); return; }
        next.put('soup',{...cook,facing:-Math.PI/2,hangs:true});
      }).catch((e:unknown)=>{next.stop();if(current()) console.warn('The third boat',e);});
    } else {
      p.group.name=source+'/'+(tool??how);
      p.group.position.set(at.x,at.y,at.z); p.group.rotation.y=anchor.facing;
      moving=keepsake(p,id,how,fixed,fromHall,road,tool);
    }
    void p.readies().catch((e:unknown)=>{ if(current()) console.warn('Receiving street',e); });
    const accountWord=account[how];
    const [word,words,again]=tool ? visitWords[tool] : answer(id,how,fixed,fromHall,road,fromHall?[accountWord[0],freightReport[how]]:accountWord);
    mount({id:source+'/'+district, word, at, waits:3, reach:1.65, press(){
      if(!o.calm || storyHolds(o) || o.mmo.shop || distance(at,o.game.hero.pos)>1.8 || !current()) return;
      const first=life.read(source);
      const key=first?.occurrence===n && first.where && first.where!==district ? source+'/'+district : source;
      const old=life.read(key), seen=old?.occurrence===n && (!fixed || old.repaired);
      let changed=false;
      if(life.start(key,{occurrence:n,step:'seen',where:district})) changed=life.finish(key,n,{result:how,choice:tool});
      if(event.repaired && life.mend(key,n,event.repaired)) changed=true;
      if(changed) o.soon();
      const thanks=id==='blackout' && how!=='won' && (event.progress??0)>0 ? ' They counted your help on the lower shift.' : '';
      o.mmo.note({type:'say',text:seen?again:words+thanks});
      moving?.turn();
      const sound=market || id==='one-tap' || (id==='blackout' && !fromHall) ? 'cup'
        : id==='payday' || tool==='register' ? 'table_tap'
        : fromHall || id==='runaway' || id==='lamp-line' ? 'lever' : 'block';
      o.game.sound(sound,at);
      if(market) boat?.open(current);
    }});
  };
  return {
    tick(dt) {
      if(ended) return;
      boat?.tick();
      if((refresh-=dt)<=0 || props&&!stands(district)) { refresh=.125; show(); }
      moving?.tick(dt);
    },
    end(){ if(ended)return; ended=true; boat?.end(); clear(); },
  };
}

export function receipts(o:Zone):Running {
  const hands=new Map<string,Offer>();
  const parts=[...causes.map(id=>incidents[id].receives),'rope-street'].map(district=>{
    const id=landing(district)!;
    return receiving(o,id,district,offer=>{
      if(offer) hands.set(district,offer); else hands.delete(district);
      o.offers([...hands.values()]);
    });
  });
  return {
    tick(dt) {for(const part of parts) part.tick?.(dt);},
    end(){for(const part of parts) part.end?.();},
  };
}
