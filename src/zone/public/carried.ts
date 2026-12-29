// This is a receipt for the job that was actually completed. Visiting after
// the story can never create an old victory or open the third boat.
import { streetLife } from '../street-life';
import type { Visit } from '../visit';
import { aftermath } from './away';
import { eventKey, type PublicCause } from './sites';

export const visitWords = {
  register:['Turn the boat register','Six columns and a clean sheet. The old register made it over the flood doors.','“We wax the pages now. Give it a wipe and you can read through the rain.”'],
  lining:['Lift the old lining','Green tacking beside the red. A discarded coat carries the whole journey across the bridge.','“The stitch doubles back where the cage used to turn.”'],
  spool:['Turn the pennant reel','A keeper has furled his colours. The tail of the old pennant still sticks out below the drum.','“That was the last flag up there. You can let the rope go.”'],
  brake:['Check the brass brake','The keepers stamped the catch after the test. Even with the flag out the line holds.','“Feel that second tooth. It takes the weight while we change the first.”'],
  fuse:['Count the spare fuse','A new glass tube tied next to the bowls. The porter saved it for the next break in the line.','“There’s a strip of copper inside. The red end goes up.”'],
} as const;
export type VisitTool = keyof typeof visitWords;

export function carried(v:Visit,id:PublicCause){
  const event=aftermath(v,id), life=streetLife(v), visit=life.read('visit/'+id);
  if(visit?.result==='won' && !visit.pending && visit.paid.includes('job')) {
    if(visit.choice==='late' && !event && !life.read(eventKey(id))){
      const tool:VisitTool|undefined=id==='last-boat-up'?'register':id==='payday'?'lining':id==='runaway'?'spool':undefined;
      if(tool) return {entry:visit,tool};
    }
    if(event?.result==='won' && visit.occurrence===event.occurrence && visit.choice==='service'){
      const tool:VisitTool|undefined=id==='runaway'?'brake':id==='blackout'?'fuse':undefined;
      if(tool) return {entry:event,tool};
    }
  }
  return {entry:event,tool:undefined};
}
