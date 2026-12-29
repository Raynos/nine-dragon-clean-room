import type { Work } from '../work';

export const SHOE = 'secret/west-market/shoe';

/** The game's climb and lookout retain their own key and payment. Nothing
 * here pays a second time or requires the lookout to still be unclaimed. */
export const shoe: Work = {
  id: SHOE, name: 'The Other Shoe', kind: 'secret', first: 'knot',
  turns: {
    knot: { at: 'bind', word: 'Turn the bright binding over',
      hint: 'Three reeds dyed yellow. A single heel print under the first.',
      acts: [{ label: 'Follow the thread', next: 'lodge',
        reply: 'A scrap of a tea wrapper. “Past Luk’s red gates. Under the radio mender.” The next yellow binding is on the tea counter.' }] },
    lodge: { at: 'lodge', word: 'Feel for the second knot', direct: true, hold: .39,
      hint: 'At the north tea counter below the radio mender.',
      acts: [{ label: 'Touch', next: 'radio', reply: 'The second knot snags a loose shoelace. It trails up to the tea lodging. Take the line to its roof.' }] },
    radio: { at: 'radio', word: 'Look under the last loop', direct: true, hold: .45,
      hint: 'By the roof edge outside the radio mender’s door.',
      acts: [{ label: 'Lift', next: 'shoe', reply: 'A tiny drawing of a scale. The last line goes north again to the highest house.' }] },
    shoe: { at: 'shoe', word: 'Pick up a spare shoe', direct: true,
      hint: 'Over the market roofs. A single shoe lies by the lookout.',
      acts: [{ label: 'Take it', load: 'shoe', next: 'rack', reply: 'A flat groove in the heel, just the width of a pole. There’s an old rack further back.' }] },
    rack: { at: 'rack', word: 'Slip it under the pole', direct: true, hold: .61,
      hint: 'Fit the shoe against the split foot of the abandoned rack.',
      acts: [{ label: 'Fit', next: 'seat', load: 'wedge', reply: 'The rack stops rocking. “I used the other shoe on this bench. Try it.” The porter makes room.' }] },
    seat: { at: 'seat', word: 'Sit with the porter', manual: true,
      hint: 'Sit down beside the porter on the scale house roof.',
      acts: [{ label: 'Sit', choice: 'together',
        reply: '“Down to the tea lodging first. Use the hatch behind the aerial. The door by the kettle leads back to the low roof.”' }] },
  },
};
