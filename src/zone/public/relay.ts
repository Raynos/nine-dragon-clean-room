import { streetLife } from '../street-life';
import type { Visit } from '../visit';
import { newSignal } from './away';
import { causes, eventKey, incidents, onFreight, type PublicCause } from './sites';

/** One physical street owns the work. A worker crossing into the bridge's card retains the same occurrence. */
export function daysWork(v: Visit, district: string): PublicCause[] {
  if (district === 'west-market' || district === 'porters-row' || district === 'rope-street') {
    const life = streetLife(v), cut = life.read(eventKey('blackout')), active = cut && !cut.result;
    if (district === 'rope-street') return active && onFreight(cut) ? ['blackout'] : [];
    if (district === 'porters-row') return active && !onFreight(cut) ? [] : ['blackout'];
    if (active && onFreight(cut)) return ['on-the-cart'];
  }
  if (district === 'cloud-gardens') {
    const cage = streetLife(v).read(eventKey('payday'));
    const carrying = ['mend/', 'visit/'].some(key => {
      const job = streetLife(v).read(key + 'payday');
      return job?.step === 'carry' && !job.result;
    });
    return (cage && !cage.result) || carrying ? ['payday'] : [];
  }
  return causes.filter(id => incidents[id].district === district);
}
export const preparatory: Record<PublicCause, string> = {
  'on-the-cart': 'They took the bed into West Market. Follow the cage bell.',
  'one-tap': 'Two queues at the Well. One tap left between them.',
  'last-boat-up': 'A winch below Coffin Row. They’re taking the first boat up.',
  'lamp-line': 'The station searchers took lamps to the river arches.',
  'the-knot': 'The birds are awake. Follow the rope order to Hanging Village.',
  payday: 'New coats by the stair. Watch the cable above Kite Roofs.',
  runaway: 'The mast is howling on the ballroom roof. The keepers need a line.',
  blackout: 'The bamboo sign in West Market is sputtering. Go by the scale.',
};
export function receiver(v: Visit, district: string): PublicCause | undefined {
  return causes.find(id => incidents[id].receives === district && newSignal(v, id)
    && !streetLife(v).read(eventKey(id)) && !streetLife(v).read('heard/' + id));
}
/** Preparations carry no acceptance, deadline, reward or lost state. */
export function prepareShift(v: Visit, id: PublicCause): boolean {
  const life = streetLife(v), key = 'heard/' + id;
  return newSignal(v, id) && !life.read(eventKey(id)) &&
    life.start(key, { step: 'signal', occurrence: 1, where: incidents[id].receives }) &&
    life.finish(key, 1, { result: 'won', choice: 'heard' });
}
