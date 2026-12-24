// What a street of coffin makers and mourners needs out of Temple Street's set, and no more: coffins, the joiners' benches, paper offerings, wreaths, altars and the burner.
// Cut out by   node tools/look/catalogue/some.mjs temple-street mourning <names>   ; where each came from stands in temple-street.ts. The page of pictures is that set's own file.
import { opener, type PropFacts } from './catalogue';
import binUrl from './mourning.bin?url';
import list from './mourning.json';
import pageUrl from './temple-street.ktx2?url';

export type MourningName = keyof typeof list.props;
export const MOURNING = list.props as unknown as Readonly<Record<MourningName, PropFacts>>;
export const openMourning = opener(MOURNING, binUrl, pageUrl);
