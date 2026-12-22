// A browser that can draw neither with WebGPU nor with WebGL2 gets one plain sentence instead of a black page or code. It is
// put into every page that draws when the pages are built (vite.pages.config.ts), so no page has to know of it.
//   node tools/engines.mjs --only firefox --bare climb    opens a page in such a browser and looks for the sentence

export const SENTENCE = "This browser can't draw 3D here. Try another browser, or switch on graphics acceleration in its settings.";

/** What this needs of a browser: the test hands in one of its own. */
export interface Asked {
  gpu?: { requestAdapter(): Promise<unknown> };
  webgl2(): boolean;
}

export async function canDraw({ gpu, webgl2 }: Asked): Promise<boolean> {
  // (WebGPU may be there with no graphics behind it; and the second question costs a drawing context, so it comes second)
  const adapter = gpu ? await gpu.requestAdapter().catch(() => null) : null;
  return Boolean(adapter) || webgl2();
}

/** Lay the sentence over the page. The browser's own words are folded under it, for whoever wants to send them to us. */
export function tell(doc: Document): (words: string) => void {
  const make = (tag: string, style: string, text = ''): HTMLElement => { const el = doc.createElement(tag); el.setAttribute('style', style); el.textContent = text; return el; };
  const over = make('div', 'position:fixed;inset:0;z-index:2147483647;box-sizing:border-box;display:flex;align-items:center;justify-content:center;overflow:auto;padding:max(24px,env(safe-area-inset-top)) 24px max(24px,env(safe-area-inset-bottom));background:#0b0d10;color:#e9e4da;font:20px/1.5 system-ui,sans-serif;text-align:left;pointer-events:auto;user-select:text;-webkit-user-select:text');
  const middle = make('div', 'max-width:32rem;margin:auto'), folded = make('details', 'margin-top:20px;font-size:16px;color:#a9a499'), words = make('pre', 'white-space:pre-wrap;overflow-wrap:anywhere;font:13px/1.5 ui-monospace,monospace');
  over.setAttribute('role', 'alert'); over.id = 'cannot-draw';
  folded.append(make('summary', 'min-height:44px;line-height:44px;cursor:pointer', 'What the browser says'), words);
  middle.append(make('p', 'margin:0', SENTENCE), folded); over.append(middle); doc.body.append(over);
  return (said) => { if (!words.textContent?.includes(said)) words.textContent = `${words.textContent}${said}\n`.slice(0, 2000); };
}

/** For a page, before its own script runs. */
export async function watch(): Promise<void> {
  if (!document.querySelector('canvas')) return;
  const said = [navigator.userAgent]; let add = (words: string): void => { said.push(words); };
  addEventListener('error', (e) => add(e.message)); addEventListener('unhandledrejection', (e) => add(String((e.reason as Error)?.message ?? e.reason)));
  const { gpu } = navigator as unknown as Pick<Asked, 'gpu'>;
  if (await canDraw({ gpu, webgl2: () => { const gl = document.createElement('canvas').getContext('webgl2'); gl?.getExtension('WEBGL_lose_context')?.loseContext(); return Boolean(gl); } })) { add = () => {}; return; }
  add = tell(document); said.forEach(add);
}
if (typeof document !== 'undefined') void watch();
