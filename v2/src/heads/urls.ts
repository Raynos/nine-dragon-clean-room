// Where the files of heads are (tools/heads.ts). By itself, because a worker is told: it cannot ask the build.
import phoneFirst from 'virtual:heads.phone.first';
import phoneRest from 'virtual:heads.phone.rest';
import phoneStack from 'virtual:heads.phone.stack';
import phoneSquare from 'virtual:heads.phone.square';
import phoneCleavers from 'virtual:heads.phone.cleavers';
import deskFirst from 'virtual:heads.desktop.first';
import deskRest from 'virtual:heads.desktop.rest';
import type { Part, Screen } from './who';

const URLS: Record<Screen, Record<Part, string>> = {
  phone: { first: phoneFirst, rest: phoneRest, stack: phoneStack, square: phoneSquare, cleavers: phoneCleavers },
  desktop: { first: deskFirst, rest: deskRest, stack: deskFirst, square: deskRest, cleavers: deskRest },
};
/** where a file is, for a worker too: its own address is another */
export const headsUrl = (screen: Screen, part: Part): string => new URL(URLS[screen][part], document.baseURI).href;
