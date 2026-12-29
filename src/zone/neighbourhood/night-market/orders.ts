import cityHours from '../../../../story/city-hours.json';
// A colour that lies under the tubes. Every decision is legible from the stitching too.
import { settledBy } from '../../city/district';
import type { Lane } from '../lanes';
import type { Work } from '../work';

const at = (x: number, z: number, y = 226) => ({ x, y: y + .04, z });
export const stops = {
  tailor: at(-15.5, 91), white: at(17.5, 99), print: at(29, 98),
  basket: at(27.5, 127, 211), rinse: at(8.5, 114, 211), light: at(-28.5, 119, 211),
  flag: at(-12.5, 96), ticket: at(-5, 99), lamp: at(-14.5, 107),
  case: at(-17, 118, 178.02), strap: at(-11, 118, 178.02),
  sack: at(4, 99, 211), winch: at(-30.5, 108.5, 211),
  beam: at(-37, 107, 64.02), string: at(-38, 96, 64.02), broth: at(-36.5, 101.5, 64.02),
  button: at(-3.5, 101.5, 220.35), faces: at(-7, 101.5, 220.35),
};

export const SLEEVE = 'tale/night-market/sleeve', CASE = 'job/night-market/oilskin';
export const RINSE = 'job/night-market/linen', FACES = 'secret/night-market/portraits';

const sleeve: Work = {
  id: SLEEVE, name: 'One Sleeve Blue', kind: 'side', first: 'pin',
  turns: {
    pin: { at: 'tailor', word: 'Compare the sleeves', hint: '“This pair matches under the tubes. In my wedding picture one arm is blue.” Kit-ling offers two scraps on the same pin.',
      acts: [{ label: 'Borrow both scraps', next: 'air', load: 'swatches', who: 'kit-ling' }] },
    air: { at: 'white', word: 'Lift the pin clear of the tubes', direct: true, hold: .4,
      hint: 'Stand in the east opening where the light changes, on the way to the hanging stair.',
      acts: [{ label: 'Turn it over', next: 'trail', reply: 'Two running stitches stay white. The patch with a hooked stitch goes blue. Damp crescents lead east.' }] },
    trail: { at: 'print', word: 'Follow the wet crescents', direct: true, hint: 'Look just short of the outer stair for the heel with a nail missing.',
      acts: [{ label: 'Trace the heel', next: 'tag', reply: 'A thread caught on the rail. The baskets at the bottom of the long stair have the same blue binding.' }] },
    tag: { at: 'basket', word: 'Check the dye tags', hint: 'Below the hanging stair, the top washer has already marked the good batch. Keep the suspect run separate.',
      acts: [{ label: 'Two running stitches', tryAgain: 'That one stayed white in daylight. Check the other end of the pin.' },
        { label: 'The hooked stitch', next: 'drum', load: 'hook-stitch', who: 'wai-ling', reply: 'Wai-ling cuts the string. “Turn the rinse gate to the hook. The rest can stay in.”' }] },
    drum: { at: 'rinse', word: 'Work the rinse gate', direct: true, hint: 'Use the small brass drum on the east side of the great vat. Turn it to the hook and latch.',
      tool: { kind: 'dial', stops: ['bar', 'two dots', 'hook', 'star'], aim: 2, do: 'Clamp the hooked roll' },
      acts: [{ label: 'Draw it out', next: 'dry', load: 'wet-pair', reply: 'The old thread has bled into the new. Dry both on the western gorge rail.' }] },
    dry: { at: 'light', word: 'Peg both strips in open light', direct: true, hold: .66,
      hint: 'Across the vats to the western rim. Clip the two strips into clean light, away from the coloured lamps.',
      acts: [{ label: 'Hang the pair', next: 'settle', load: 'matched-pair', reply: 'A hooked edge shows on six more bolts. The customer has two good sleeves. Kit-ling needs to know about the rest.' }] },
    settle: { at: 'tailor', word: 'Give Kit-ling the pair', hint: 'The stallholders bought from the same run. Rain will bring the blue out again. The mender holds up the account book.',
      acts: [
        { label: 'Name the batch at the till', hold: .6, note: 'Refund the row. The awnings need piecing and the dyer loses a week of sales.',
          choice: 'credit', reply: 'Six names struck through. By evening the awnings wear a row of narrow, mismatched seams.' },
        { label: 'Mark and sell seconds', hold: .6, note: 'Keep the awnings. Kitchen Line gets cheap aprons, the buyers keep the old cloth.',
          choice: 'seconds', reply: 'A hook goes on every cut end. A cook is already trying one against her waist.' },
      ] },
  },
};

const lost: Work = {
  id: CASE, name: 'The Scuff on the Right', kind: 'job', first: 'claim',
  turns: {
    claim: { at: 'ticket', word: 'Read the damp receipt', hint: '“The oilskin case was a gift. I carry it on the right. The handle wears through at my thumb.”',
      acts: [{ label: 'Take the matching half', next: 'sole', load: 'half-ticket' }] },
    sole: { at: 'lamp', word: 'Compare the damp outline', direct: true, hint: 'Look for the print of a long case by the lamp south of the goldfish.',
      acts: [{ label: 'Measure', next: 'packer', reply: 'Narrow at the top, brass foot missing. A porter saw the packer take it below for wrapping.' }] },
    packer: { at: 'case', word: 'Unfold the oilskin', hint: 'Under the market at the wash rack, the packer offers three cases. Which one fits the damp outline?',
      acts: [{ label: 'Broad lid and four clean feet', tryAgain: 'Four feet would leave four clean spots.' },
        { label: 'Narrow lid, leather on one foot', next: 'tie', reply: 'A brass button has been sewn into the grip on the right. Check the string against the receipt.' },
        { label: 'Narrow lid, worn left grip', tryAgain: 'The thumb polish would face the other way.' }] },
    tie: { at: 'strap', word: 'Fit the receipt round the string', direct: true, hold: .46,
      hint: 'Carry the case across to the rope bench under the market.',
      acts: [{ label: 'Fit both halves', next: 'home', load: 'oilskin', reply: 'The torn teeth meet. The owner is still up by the fish stalls.' }] },
    home: { at: 'ticket', word: 'Return the wrapped case', direct: true, hint: 'Back to the owner by the goldfish and the folding table.',
      acts: [{ label: 'Give it back', choice: 'matched', reply: 'The packer has worked a soft piece of hide into the grip. The old cut still fits his thumb.' }] },
  },
};

const load: Work = {
  id: RINSE, name: 'What the Wet Cloth Weighs', kind: 'job', again: 420, first: 'cart',
  turns: {
    cart: { at: 'sack', word: 'A wash for the quay', hint: 'Three long towels hold twice their dry weight. Kin-on is one hand short at the gorge hoist.',
      acts: [{ label: 'Shoulder the towels', next: 'lock', load: 'three-towels' }],
      later: [{ hint: 'A light sack of apron strings is going down to the noodle stall.',
        acts: [{ label: 'Take the short bundle', next: 'lock', load: 'strings' }] }] },
    lock: { at: 'winch', word: 'Set the locking bar', direct: true, hint: 'Secure the load at the west lift sill. The bar keeps the hatch clear while the dockers argue.',
      tool: { kind: 'bell', stops: ['too low', 'rising', 'the notch', 'the stop'], aim: 2, do: 'Engage the bar' },
      acts: [{ label: 'Lower the load', next: 'weigh' }] },
    weigh: { at: 'beam', word: 'Move the counterweight', direct: true, hint: 'Descend to the 64 m quay. Let the pointer balance the wet towels at the third mark.',
      tool: { kind: 'dial', stops: ['empty', 'one', 'two', 'three'], aim: 3, do: 'Unload the towels' },
      later: [{ hint: 'Carry the dry strings down to the quay. Balance on the first mark.',
        tool: { kind: 'dial', stops: ['empty', 'one', 'two', 'three'], start: 3, aim: 1, do: 'Unload the strings' } }],
      acts: [{ label: 'Unload', next: 'hand' }] },
    hand: { at: 'string', word: 'Spread the towels', direct: true, hold: .38, hint: 'Take the towels north to the string seller by the water.',
      acts: [{ label: 'Shake them out', choice: 'towels', reply: 'Three damp flags go up over the quay. Kin-on gives you the price of the trip.' }],
      later: [{ at: 'broth', word: 'Tie an apron', hint: 'The noodle seller just north of the lift needs clean strings.',
        acts: [{ label: 'Tie', choice: 'strings', reply: 'The seller ties the last knot with an elbow. Kin-on has left your pay under the counter.' }] }] },
  },
};

const wall: Work = {
  id: FACES, name: 'The Dry Paddle', kind: 'secret', first: 'ratchet',
  turns: {
    ratchet: { at: 'button', word: 'One paddle is dry', hint: 'A small iron pawl stands above the hall. Beneath it one footrest shows through the damp.',
      acts: [{ label: 'Test the catch', next: 'hold' }] },
    hold: { at: 'button', word: 'Lock the wheel', direct: true, hint: 'Stop at the dry paddle.',
      tool: { kind: 'bell', stops: ['drip', 'spray', 'the dry paddle', 'spray'], aim: 2, do: 'Drop the catch' },
      acts: [{ label: 'Set the pawl', next: 'step', reply: 'The line stops shivering. Four paces west on the wheel walk, somebody is looking back.' }] },
    step: { at: 'faces', word: 'Look behind the cloth', direct: true, hint: 'Walk to the far end of the dry board.',
      acts: [{ label: 'Draw it back', choice: 'seen', reply: 'These are portraits. Every time a washer leaves, someone stitches their face into a length of cloth.' }] },
  },
};

const after: Lane['clues'] = [
  { at: 'flag', word: 'Read the hem', read: (life) => {
    const s = life.read(SLEEVE);
    if (!s?.result) return 'Three white stitches under the tubes. The last one curls round on itself.';
    return s.choice === 'credit' ? 'Each coloured patch on the awning names one refunded customer.' : 'The hook marks seconds. The first roll has already gone to Kitchen Line.';
  } },
  { at: 'light', word: 'Listen at the railing', read: (life, hour) => {
    if (!life.read(SLEEVE)?.result) return;
    return hour < 6 || hour > 19 ? 'Wind in the hems. A bell sounds far below, where the weight passes under the tin.' : 'Two scraps, the same shade at last. A dry paddle glints above the vat.';
  } },
  { at: 'case', word: 'Watch the packer', read: (life) => life.read(CASE)?.result ? 'The next case gets a strip of leather on both ends. No more wet feet.' : undefined },
];

export default { name: 'Night Market', open: () => settledBy().includes(cityHours.rent), scene: () => import('./scene'), stops,
  work: [sleeve, lost, load, wall], clues: after } satisfies Lane;
