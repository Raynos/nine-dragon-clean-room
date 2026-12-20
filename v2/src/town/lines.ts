// What the street says, in the form of quests/lines.ts: [notes for the actor] are in English and not spoken. Mandarin,
// the way people talk and not the way they write; Traditional characters. `sub` is what the screen says. Short: you walk
// past it. Nobody explains anything: each has seen one small thing, and none of them puts two together.
// Keep this graph readable directly by the voice tools. Who says what where is TALK, at the end.
import { NEIGHBOURS, type Landing } from './neighbours.ts';

/** `voice`: for whoever casts it. The names are what the subtitles call them */
export const STREET_VOICES = {
  bun: { name: 'Bun seller', voice: 'Woman, fifties. Big carrying market voice, warm, quick, always busy with her hands.' },
  skewer: { name: 'Skewer man', voice: 'Man, thirties. Bright, cheeky patter over a hot grill, a little hoarse from shouting.' },
  tout: { name: "Dentist's tout", voice: 'Man, forties. Smooth and confiding, a salesman; sounds as if every word is a favour to you.' },
  granny: { name: 'Granny', voice: 'Woman, late seventies. Dry, small, slow voice. Misses nothing and is surprised by nothing.' },
  tiles: { name: 'Mahjong player', voice: 'Man, sixties. Lazy baritone, half his mind on the tiles. Sure there is a simple reason for everything.' },
  shop: { name: 'Shop girl', voice: 'Woman, early twenties. Quick and light, likes a story, lowers her voice for the good part.' },
  porter: { name: 'Porter', voice: 'Man, late twenties. Out of breath, good-natured, plain. Always carrying something heavy.' },
  station: { name: 'Station', voice: 'Woman, recorded announcement. Clear, even and polite; every word the same size. Says it once.' },
} as const;
export type StreetVoiceId = keyof typeof STREET_VOICES;

export interface StreetLine {
  who: StreetVoiceId; lang: 'cmn'; kind: 'street'; text: string; sub: string; takes: readonly string[];
  /** the player should get this one: it is written from farther off (scene/subtitles.ts) */
  matters?: boolean;
  /** what it is heard through. The game adds that sound; the recording is clean */
  through?: 'speaker';
}

/** the recordings, beside the others under ~/.cache/nine-dragon-voices */
const two = (id: string) => [`street/${id}__t1`, `street/${id}__t2`] as const;

type LocalLine = {
  [D in Landing]: `street-${D}-${keyof (typeof NEIGHBOURS)[D]['yard'] & string}-${0 | 1}`
}[Landing];
const LOCAL = {} as Record<LocalLine, StreetLine>;
const CHATS: { when: 'local'; landing: Landing; result: string; say: LocalLine[] }[] = [];
for (const landing of Object.keys(NEIGHBOURS) as Landing[]) {
  const { voices, yard } = NEIGHBOURS[landing];
  for (const [result, lines] of Object.entries(yard)) {
    const say: LocalLine[] = [];
    for (const [i, [note, han, sub]] of lines.entries()) {
      const id = `street-${landing}-${result}-${i}` as LocalLine;
      LOCAL[id] = { who: voices[i], lang: 'cmn', kind: 'street', text: `[${note}] ${han}`, sub, takes: two(id) };
      say.push(id);
    }
    CHATS.push({ when: 'local', landing, result, say });
  }
}

export const STREET_LINES = {
  ...LOCAL,
  // ---- selling
  'bun.hot': { who: 'bun', lang: 'cmn', kind: 'street', text: '[calling down the street, lifting a lid] 包子！剛出籠的包子！小心燙！', sub: 'Buns! Fresh out of the steamer! Careful, hot!', takes: two('bun.hot') },
  'bun.rain': { who: 'bun', lang: 'cmn', kind: 'street', text: '[coaxing, to somebody hurrying by in the rain] 下這麼大的雨，吃個熱的再走嘛！', sub: 'In this rain? Eat something hot before you go!', takes: two('bun.rain') },
  'bun.three': { who: 'bun', lang: 'cmn', kind: 'street', text: '[bargaining, enjoying it] 兩個算你便宜點。三個？三個我就虧了！', sub: 'Two, I can go cheaper. Three? Three, I lose money!', takes: two('bun.three') },
  'skewer.fresh': { who: 'skewer', lang: 'cmn', kind: 'street', text: '[fast patter over a sizzling grill] 烤串烤串！羊肉、魷魚，都是現烤的！', sub: 'Skewers! Lamb, squid, straight off the grill!', takes: two('skewer.fresh') },
  'skewer.spicy': { who: 'skewer', lang: 'cmn', kind: 'street', text: '[mock serious, then grinning] 要不要辣？不辣的話，不好吃別怪我！', sub: "Spicy? If it's not spicy, don't blame me for the taste!", takes: two('skewer.spicy') },
  'skewer.last': { who: 'skewer', lang: 'cmn', kind: 'street', text: '[calling, he says this all night] 最後五串！賣完就收攤了！', sub: 'Last five! Then I pack up!', takes: two('skewer.last') },
  'tout.teeth': { who: 'tout', lang: 'cmn', kind: 'street', text: '[calling, polished] 看牙、補牙！裝新的也行，裝好就能吃飯！', sub: "Teeth! Fillings! New ones too. You can eat the moment they're in!", takes: two('tout.teeth') },
  'tout.wait': { who: 'tout', lang: 'cmn', kind: 'street', text: '[confiding, to somebody holding their jaw] 牙疼別忍著。越忍越貴。', sub: "Don't put up with a toothache. The longer you wait, the more it costs.", takes: two('tout.wait') },
  'shop.deliver': { who: 'shop', lang: 'cmn', kind: 'street', text: '[calling from a doorway, bright] 雨傘、燈泡、電線！樓上樓下都送！', sub: 'Umbrellas, bulbs, cable! We deliver, upstairs and down!', takes: two('shop.deliver') },
  'porter.through': { who: 'porter', lang: 'cmn', kind: 'street', text: '[out of breath, coming through with a load] 借過借過！東西重，別碰著了！', sub: "Coming through! It's heavy, mind yourself!", takes: two('porter.through') },

  // ---- passing the time
  'granny.quilt': { who: 'granny', lang: 'cmn', kind: 'street', text: '[flat, looking at the rain] 這雨下了三天了。我的被子到現在還沒乾。', sub: "Three days of this rain. My quilt still isn't dry.", takes: two('granny.quilt') },
  'granny.thin': { who: 'granny', lang: 'cmn', kind: 'street', text: '[looking somebody up and down] 吃飯了沒有？怎麼瘦成這樣？', sub: 'Have you eaten? Look how thin you are.', takes: two('granny.thin') },
  'tiles.pung': { who: 'tiles', lang: 'cmn', kind: 'street', text: '[slaps down a tile, triumphant, then doubt] 碰！哎，等一下……我看看。', sub: 'Pung! Wait... let me look.', takes: two('tiles.pung') },
  'granny.hurry': { who: 'granny', lang: 'cmn', kind: 'street', text: '[across a mahjong table, not looking up] 你快一點行不行？茶都涼了。', sub: "Could you hurry up? The tea's gone cold.", takes: two('granny.hurry') },
  'shop.late': { who: 'shop', lang: 'cmn', kind: 'street', text: '[sighing, to a friend] 車又晚點了。算了，我還是走路回去吧。', sub: "Train's late again. Never mind, I'll walk home.", takes: two('shop.late') },
  'porter.floors': { who: 'porter', lang: 'cmn', kind: 'street', text: '[sitting down at last, proud and worn out] 電梯又停了。二十七樓，我一層一層背上去的。', sub: "Lift's out again. Twenty-seven floors. I carried it up on my back.", takes: two('porter.floors') },
  'shop.roofs': { who: 'shop', lang: 'cmn', kind: 'street', text: '[nudging a friend, half whispering] 你看，又是那個送貨的。人家走屋頂的。', sub: 'Look, that courier again. The one who goes by the roofs.', takes: two('shop.roofs') },
  'tiles.in': { who: 'tiles', lang: 'cmn', kind: 'street', text: '[calling to somebody out in the wet] 進來躲一躲吧，雨大了！', sub: "Come in out of it, it's getting heavy!", takes: two('tiles.in') },

  // ---- something happens
  'shop.falling': { who: 'shop', lang: 'cmn', kind: 'street', text: '[alarmed, pointing up] 快看上面！有人掉下來了！', sub: "Look up there! Somebody's falling!", takes: two('shop.falling'), matters: true },
  'granny.heads': { who: 'granny', lang: 'cmn', kind: 'street', text: '[sharp, not loud, she has seen it before] 小心頭上。', sub: 'Mind your heads.', takes: two('granny.heads'), matters: true },
  'porter.run': { who: 'porter', lang: 'cmn', kind: 'street', text: '[urgent, already moving] 打起來了！快走，快走！', sub: "They're fighting! Go, go!", takes: two('porter.run'), matters: true },
  'bun.stall': { who: 'bun', lang: 'cmn', kind: 'street', text: '[furious rather than afraid] 要打去別的地方打！別碰我的攤子！', sub: "Fight somewhere else! Don't touch my stall!", takes: two('bun.stall') },
  'tiles.over': { who: 'tiles', lang: 'cmn', kind: 'street', text: '[after a fight, peering out, hopeful] 打完了沒有？打完了我們接著打牌。', sub: "Are they done? Then let's get on with the game.", takes: two('tiles.over') },

  // ---- gossip, from the start
  'granny.cup': { who: 'granny', lang: 'cmn', kind: 'street', text: '[mildly curious] 我桌上的杯子，老是往一邊跑。', sub: 'The cup on my table. It keeps sliding to one side.', takes: two('granny.cup') },
  'tiles.paper': { who: 'tiles', lang: 'cmn', kind: 'street', text: '[settling it] 桌子不平嘛。墊張紙就好了。', sub: "The table's not level. Put some paper under it.", takes: two('tiles.paper') },

  // ---- gossip, after Every Lantern Leans
  'shop.lanterns': { who: 'shop', lang: 'cmn', kind: 'street', text: '[lowering her voice, this is the good part] 西市那個做燈籠的老師傅，他的燈籠全往一邊歪。', sub: 'That old lantern-maker in West Market? His lanterns all lean the same way.', takes: two('shop.lanterns') },
  'tiles.wind': { who: 'tiles', lang: 'cmn', kind: 'street', text: '[bored, sure of himself] 人家工程師說了，是風吹的。', sub: "The engineer said so herself: it's the wind.", takes: two('tiles.wind') },
  'shop.indoors': { who: 'shop', lang: 'cmn', kind: 'street', text: '[incredulous] 屋子裡面，哪來的風？', sub: 'Wind? Indoors?', takes: two('shop.indoors') },
  'granny.lit': { who: 'granny', lang: 'cmn', kind: 'street', text: '[softer than usual] 上面多了一盞燈籠，晚上一直亮著。挺好看的。', sub: "There's a new lantern up there. It stays lit all night. It's pretty.", takes: two('granny.lit') },

  // ---- gossip, after The Nineteenth Step
  'granny.extra': { who: 'granny', lang: 'cmn', kind: 'street', text: '[matter of fact] 十八梯那邊的樓梯，多了一級。', sub: 'That stair at Eighteen Steps. It has one step more.', takes: two('granny.extra') },
  'tiles.grow': { who: 'tiles', lang: 'cmn', kind: 'street', text: '[laughing at her] 樓梯還會自己長出來？你數錯了吧。', sub: 'Stairs grow now, do they? You counted wrong.', takes: two('tiles.grow') },
  'granny.nineteen': { who: 'granny', lang: 'cmn', kind: 'street', text: '[unmoved] 那你自己去數。我數了三遍，十九。', sub: 'Then go and count. I did, three times. Nineteen.', takes: two('granny.nineteen') },
  'porter.glass': { who: 'porter', lang: 'cmn', kind: 'street', text: '[a friendly warning] 牆上黏的那些玻璃片，你別碰。有人專門來看的。', sub: 'Those bits of glass glued to the wall, leave them be. Somebody comes to check them.', takes: two('porter.glass') },

  // ---- gossip, after Weighing the Kitchen
  'bun.number': { who: 'bun', lang: 'cmn', kind: 'street', text: '[indignant] 不知道是誰，半夜在我門上寫了個數字，擦都擦不掉。', sub: "Somebody wrote a number on my door in the night. It won't rub off.", takes: two('bun.number') },
  'skewer.lucky': { who: 'skewer', lang: 'cmn', kind: 'street', text: '[cheerful] 是八就留著，吉利！', sub: "If it's an eight, keep it. It's lucky!", takes: two('skewer.lucky') },

  // ---- gossip, after Rats Go Up
  'porter.rats': { who: 'porter', lang: 'cmn', kind: 'street', text: '[still a little shaken] 昨天夜裡，老鼠一隻接一隻往樓上跑，看見人也不躲。', sub: "Last night the rats went upstairs, one after another. They didn't even run from me.", takes: two('porter.rats') },
  'shop.flood': { who: 'shop', lang: 'cmn', kind: 'street', text: '[worried, wanting to be told no] 老鼠搬家……是不是要淹水了？', sub: 'Rats moving house... is there a flood coming?', takes: two('shop.flood') },
  'granny.know': { who: 'granny', lang: 'cmn', kind: 'street', text: '[dry] 連老鼠都知道往上走。', sub: 'Even the rats know to go up.', takes: two('granny.know') },

  // ---- gossip, after Everyone Looks Up
  'granny.knocking': { who: 'granny', lang: 'cmn', kind: 'street', text: '[very quiet, listening] 電梯裡還有人。你聽，在敲門。', sub: 'There are still people in the lift. Listen. They are knocking.', takes: two('granny.knocking'), matters: true },
  'bun.told': { who: 'bun', lang: 'cmn', kind: 'street', text: '[angry and frightened] 什麼都不告訴我們，就叫我們走樓梯！', sub: 'They tell us nothing. Just: take the stairs!', takes: two('bun.told') },

  // ---- stations: each thing once
  'station.square': { who: 'station', lang: 'cmn', kind: 'street', text: '[recorded announcement] 龍門廣場站，到了。下車請小心腳下。', sub: 'Dragon Gate Square. Please mind your step.', takes: two('station.square'), through: 'speaker' },
  'station.tower': { who: 'station', lang: 'cmn', kind: 'street', text: '[recorded announcement] 穿樓站，到了。車門開啟較慢，請稍候。', sub: 'Through-Tower Station. The doors are slow to open. Please wait.', takes: two('station.tower'), through: 'speaker' },
  'station.market': { who: 'station', lang: 'cmn', kind: 'street', text: '[recorded announcement] 西市站，到了。前往夜市的乘客，請在本站下車。', sub: 'West Market. For the night market, please leave the train here.', takes: two('station.market'), through: 'speaker' },
  'station.steps': { who: 'station', lang: 'cmn', kind: 'street', text: '[recorded announcement] 十八梯站，到了。樓梯濕滑，請扶好扶手。', sub: 'Eighteen Steps. The stairs are wet. Please hold the rail.', takes: two('station.steps'), through: 'speaker' },
  'station.arriving': { who: 'station', lang: 'cmn', kind: 'street', text: '[recorded announcement] 列車即將進站，請站在黃線後面。', sub: 'A train is arriving. Please stand behind the yellow line.', takes: two('station.arriving'), through: 'speaker' },
} as const satisfies Record<string, StreetLine>;
export type StreetLineId = keyof typeof STREET_LINES;

/**
 * Who says what when. One line is somebody calling or talking to themselves; more are a conversation, in turn, so the
 * people who say it stand or sit together.
 */
export interface Talk {
  say: readonly StreetLineId[];
  /** call: a hawker at their stall. chat: people together. pass: somebody walking. wave: somebody at a rail who waves to the hero. The others answer what happens */
  when: 'local' | 'call' | 'chat' | 'pass' | 'falling' | 'fight' | 'after-fight' | 'rain' | 'hero' | 'wave' | 'greet';
  /** Only the two people from this landing can tell its story. */
  landing?: Landing; result?: string;
  /** only once this quest is done, and only until that one is (quests/main.ts) */
  after?: string; until?: string;
  /** only in these Districts. Left out: anywhere */
  at?: readonly string[];
}
export const TALK: readonly Talk[] = [
  ...CHATS,
  { when: 'call', say: ['bun.hot'] }, { when: 'call', say: ['bun.three'] }, { when: 'call', say: ['skewer.fresh'] }, { when: 'call', say: ['skewer.spicy'] }, { when: 'call', say: ['skewer.last'] },
  { when: 'call', say: ['shop.deliver'] }, { when: 'call', say: ['tout.teeth'], at: ['taiping-ward'] }, { when: 'call', say: ['tout.wait'], at: ['taiping-ward'] },
  { when: 'pass', say: ['porter.through'] }, { when: 'rain', say: ['bun.rain'] }, { when: 'rain', say: ['tiles.in'] }, { when: 'hero', say: ['shop.roofs'] }, { when: 'hero', say: ['granny.thin'] },
  { when: 'greet', say: ['granny.thin'] }, { when: 'greet', say: ['bun.hot'] },
  { when: 'wave', say: ['granny.thin'] }, { when: 'wave', say: ['shop.deliver'] }, { when: 'wave', say: ['bun.hot'] },

  { when: 'rain', say: ['granny.quilt'] }, { when: 'chat', say: ['tiles.pung', 'granny.hurry'] }, { when: 'chat', say: ['shop.late'] }, { when: 'chat', say: ['porter.floors', 'granny.thin'] },

  { when: 'falling', say: ['shop.falling'] }, { when: 'falling', say: ['granny.heads'] },
  { when: 'fight', say: ['porter.run'] }, { when: 'fight', say: ['bun.stall'] }, { when: 'after-fight', say: ['tiles.over'] },

  { when: 'chat', say: ['granny.cup', 'tiles.paper'], until: 'the-nineteenth-step' },
  { when: 'chat', say: ['shop.lanterns', 'tiles.wind', 'shop.indoors'], after: 'every-lantern-leans', until: 'rats-go-up' },
  { when: 'chat', say: ['granny.lit'], after: 'every-lantern-leans', at: ['west-market'] },
  { when: 'chat', say: ['granny.extra', 'tiles.grow', 'granny.nineteen'], after: 'the-nineteenth-step' },
  { when: 'chat', say: ['porter.glass'], after: 'the-nineteenth-step' },
  { when: 'chat', say: ['bun.number', 'skewer.lucky'], after: 'weighing-the-kitchen' },
  { when: 'chat', say: ['porter.rats', 'shop.flood', 'granny.know'], after: 'rats-go-up' },
  { when: 'chat', say: ['granny.knocking'], after: 'everyone-looks-up' },
  { when: 'chat', say: ['bun.told'], after: 'everyone-looks-up' },
];
/** what each monorail stop says as a train comes in, and what any of them says before it */
export const STATIONS: Readonly<Record<string, StreetLineId>> = {
  'monorail/dragon-gate-square': 'station.square', 'monorail/through-tower-station': 'station.tower', 'monorail/west-market': 'station.market', 'monorail/eighteen-steps': 'station.steps',
};
export const ARRIVING: StreetLineId = 'station.arriving';
