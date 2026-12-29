// A sign names the next call even if this is the first place the player sees.
import type { Line } from './timetable';
import type { Site } from './sites';
import type { Influence } from './ledger';

export function sign(line: Line, site: Site, done: string | undefined, i: Influence): string | undefined {
  if (line.id === 'breakfast') {
    if (done && site === 'east') return done === 'window'
      ? '“The last window’s latched. Three thumbprints on the slip and every bowl accounted for.”'
      : '“The lids came back dry. That covered walk was worth the extra turn.”';
    if (done && site === 'well') return 'The night cook has punched a second hole in the slip. The empty rack goes back to Kitchen Line.';
    if (site === 'stool') {
      if (i.spoon) return '“The stamped spoon came through with the rack. Two blue lines on the bowl mean return to Kitchen Line.”';
      if (i.meal === 'felt') return '“The high hatch is quiet enough now. Two blue lines go back to Kitchen Line.”';
      if (i.meal === 'meal') return '“The night shift eats along that bench. This marked bowl goes back to Kitchen Line.”';
      if (done) return done === 'window' ? '“My bowl came through three pairs of hands. I can still see their prints on it.”' : '“Someone walked this one all the way under cover. The lid’s still warm.”';
    }
    if (done && site === 'kitchen') return 'Empty racks this way. The cook at 211 m sent the marked bowl back.';
  }
  if (line.id === 'bedding') {
    if (done && site === 'shelf') return done === 'held'
      ? '“A clean turn. Ying heard from Coffin Row. The little one’s asleep already.”'
      : done === 'spliced' ? '“We’ve left your splice in the rope. Feel the blue thread when you pass.”'
        : '“Sideways. You could get a wedding bed round that bend and still leave room on the stair.”';
    if (done && site === 'door') return done === 'spliced' ? '“Ying tied her own blue thread over the splice. She lent us the bed too.”'
      : done === 'held' ? '“Ying’s best frame. Tell her the child slept right through the shift.”'
        : '“That old frame was Ying’s wedding bed. We’ve bound the legs so they won’t scrape on the way back.”';
    if (site === 'scale') {
      if (i.bed === 'active') return 'The cart has moved. Follow the shouts up the street. This bundle is safe on the scale.';
      if (i.bed === 'lost') return '“Their own door is boarded up. Keep this loan dry. Ask at the chalked door about lifting the boards.”';
      if (i.bed === 'left') return '“The cage is still swinging. We’ve got a second frame under cover.”';
      if (i.bed === 'mended') return '“The neighbours got the first load under cover. Now Ying can lend the second frame.”';
      if (i.bed === 'won') return '“They’ve got their own bed back upstairs. The next bundle is for the family on Coffin Row.”';
      if (done) return 'A strip of blue cotton marks the empty hook. The family on Coffin Row has signed for the bed.';
    }
  }
  if (line.id === 'light') {
    if (site === 'ward' && done) return done === 'relay' ? '“Pairs down the steps. One hand free for a neighbour.”' : '“They wait by the repaired lamp now. No one has to stand in the doorway.”';
    if (site === 'shelter' && i.reel) return '“The last spool came off at the school landing. The children are racing it through the chalk.”';
    if (i.cut === 'active') return '“The main cut is at West Market. This length of wire is for the ward lamps.”';
    if (i.cut === 'left' || i.cut === 'lost') return '“West Market still needs a hand with the supply. This little spool only feeds the ward lamps.”';
    if (i.cut === 'won' || i.cut === 'mended') return '“The market has current again. Our trolley can go back to tending the ward lamps.”';
    if (done && site === 'copper') return 'The meter is turning again. The signed docket is folded under the glass.';
    if (done && site === 'shelter') return 'A lamp shines through each hole in the empty spool. The docket is on its way back to Hum Street.';
  }
  if (line.id === 'materials' && done) {
    if (site === 'stamp') return done === 'table' ? 'A chalk rubbing of the foundry mark came back from the worktable in Hanging Village.'
      : '“The family sent us the first bent nail from their landing. I keep it by the mould.”';
    if (site === 'anvil') return '“That lump on the scrap cart? It still has our stamp. We’ll melt it down ourselves.”';
    if (site === 'span') return done === 'table' ? '“Feel under the table. That hammer mark came all the way from the Foundry.”'
      : '“The step used to wake the family below us. The new bracket holds.”';
  }
  if (line.id === 'wind' && done) {
    if (site === 'pattern') return done === 'kite' ? 'A paper kite hangs from the shears. Its tail bears the stamp of Goodnight Bridge.'
      : 'The next bolt of shade cloth has a longer hem. A sketch of the shelter shows where to fold it.';
    if (site === 'sail') return done === 'kite' ? '“Right over the bridge. I knew that sail by the clipped corner.”'
      : '“Kam got it through on foot. There’s a dry patch on the bridge wide enough for a whole shift.”';
    if (site === 'bridge' && i.kite) return '“I fly the old one from the west end. You can still see the split in the cloth.”';
    if (site === 'bridge') return done === 'kite' ? '“That clipped patch was a sunshade in Cloud Gardens.”'
      : '“This shelter used to be a sail. The runner brought it down before the line closed.”';
    if (site === 'stitch') return '“The keeper at Engine Row sent cloth clipped just like the shade above the tea beds.”';
  }
}
