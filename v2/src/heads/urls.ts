// Where the files of heads are (tools/heads.ts). By itself, because a worker is told: it cannot ask the build.
import phoneFirst from 'virtual:heads.phone.first';
import phoneRest from 'virtual:heads.phone.rest';
import deskFirst from 'virtual:heads.desktop.first';
import deskRest from 'virtual:heads.desktop.rest';

const URLS = { phone: { first: phoneFirst, rest: phoneRest }, desktop: { first: deskFirst, rest: deskRest } };
/** where a file is, for a worker too: its own address is another */
export const headsUrl = (screen: 'phone' | 'desktop', part: 'first' | 'rest'): string => new URL(URLS[screen][part], document.baseURI).href;
