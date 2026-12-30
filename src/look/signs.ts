// Signs: real Chinese words drawn at load into one atlas from the CJK fonts in
// package.json (the one allowed asset), then shown on instanced boards.
//   neon   outlined tube characters on a dark board, the light itself
//   box    a lit acrylic lightbox
//   paint  a painted board, lit by the scene
import * as THREE from 'three/webgpu';
import { attribute, uv, texture, vec2, vec3, float, step, abs, mix, sin, normalGeometry, positionWorld, normalWorldGeometry, hash, uniform } from './tsl';
import type { LookCtx } from './surface';
import { priceCard } from './price';

export type SignStyle = 'neon' | 'box' | 'paint';

export interface SignSpec {
  id: string;
  text: string;
  /** the same in English, under it: on the boards that tell a stranger where they are (lying, painted boards only) */
  en?: string;
  /** what it says, for the docs and for anyone checking the words */
  gloss: string;
  style: SignStyle;
  vertical?: boolean;
  /** tube or ink colour */
  fg: string;
  /** board colour (box and paint) */
  bg?: string;
  font?: 'song' | 'kai';
  /** Brush numeral on a fruit seller's card, in dollars. */
  cost?: 1 | 2 | 3 | 4;
}

/** The city's sign vocabulary. Traditional characters, as Hong Kong writes them. */
export const SIGNS: SignSpec[] = [
  { id: 'radio-repair', text: '電器維修', gloss: 'electrical repairs', style: 'box', fg: '#ddf9fc', bg: '#17435b' },
  { id: 'goods-yard', text: '貨場', en: 'Goods Yard', gloss: 'Goods Yard', style: 'paint', fg: '#ffdb7e', bg: '#641811', font: 'kai' },
  { id: 'transformer', text: '配電房', en: 'Switch House', gloss: 'electric switch room', style: 'paint', fg: '#232520', bg: '#d79c3e' },
  { id: 'carter', text: '九龍貨運', en: 'Nine Dragon Freight', gloss: 'the freight office in the Goods Yard', style: 'paint', fg: '#e0d6ad', bg: '#175047', font: 'kai' },
  { id: 'freight', text: '貨運', gloss: 'goods transport', style: 'box', fg: '#333027', bg: '#e5a537' },

  { id: 'couplet-a', text: '風調雨順', gloss: 'fair winds and timely rain (temple couplet, first line)', style: 'paint', vertical: true, fg: '#f3cf62', bg: '#7a140e', font: 'kai' },
  { id: 'couplet-b', text: '國泰民安', gloss: 'the land at peace, the people safe (temple couplet, second line)', style: 'paint', vertical: true, fg: '#f3cf62', bg: '#7a140e', font: 'kai' },
  { id: 'dragon-gate', text: '龍門', gloss: 'Dragon Gate (the board on the gate of Dragon Gate Square)', style: 'paint', fg: '#f3cf62', bg: '#4a100b', font: 'kai' },
  { id: 'poster-reward', text: '懸賞', gloss: 'reward offered (poster heading)', style: 'paint', fg: '#161210', bg: '#d8cfae', font: 'kai' },
  { id: 'poster-wanted', text: '通緝', gloss: 'wanted (poster heading)', style: 'paint', fg: '#a3150f', bg: '#d8cfae', font: 'kai' },
  { id: 'poster-silver', text: '賞銀百兩', gloss: 'reward: a hundred taels of silver', style: 'paint', fg: '#161210', bg: '#d8cfae', font: 'kai' },
  { id: 'poster-missing', text: '尋人', gloss: 'missing person (poster heading)', style: 'paint', fg: '#161210', bg: '#b9ab82', font: 'kai' },
  { id: 'kowloon-wide', text: '九龍城', gloss: 'Kowloon City (the big lying board over a street)', style: 'box', fg: '#ffd98a', bg: '#9c1c16', font: 'kai' },
  { id: 'canteen', text: '茶餐廳', gloss: 'tea restaurant (a Hong Kong diner)', style: 'box', fg: '#b3201a', bg: '#f1e4bd', font: 'kai' },
  { id: 'teahouse-neon', text: '茶館', gloss: 'teahouse', style: 'neon', vertical: true, fg: '#ff4fb0' },
  { id: 'kowloon-cyan', text: '九龍城', gloss: 'Kowloon City', style: 'neon', vertical: true, fg: '#35f0e0' },
  { id: 'kowloon-red', text: '九龍城', gloss: 'Kowloon City', style: 'neon', vertical: true, fg: '#ff3a2a' },
  { id: 'own-name', text: '任濤', gloss: 'Ren Tao, his own name over the Night Market (what Complaint Number One pays)', style: 'neon', vertical: true, fg: '#ff3a2a' },
  { id: 'temple', text: '福德廟', gloss: 'Fook Tak temple (the Earth God)', style: 'paint', fg: '#f2c14a', bg: '#3a0d08', font: 'kai' },
  { id: 'bounty', text: '懸賞榜', gloss: 'bounty board', style: 'paint', fg: '#f0e2b8', bg: '#7a1410', font: 'kai' },
  { id: 'tea', text: '茶', gloss: 'tea', style: 'box', fg: '#f4f1e0', bg: '#1f7a4c' },
  { id: 'wanhinglung', text: '萬興隆', gloss: 'Man Hing Lung, a shop name: ten thousand prosperities', style: 'box', vertical: true, fg: '#f6c544', bg: '#a8160f', font: 'kai' },
  { id: 'taiping', text: '太平坊', gloss: 'Taiping Ward', style: 'paint', fg: '#8a1a12', bg: '#d8d2bf' },
  { id: 'wonton', text: '雲吞麵', gloss: 'wonton noodles', style: 'neon', vertical: true, fg: '#ffb02e' },
  { id: 'roast', text: '燒臘', gloss: 'roast meats', style: 'neon', fg: '#ff4a30' },
  { id: 'congee', text: '粥粉麵飯', gloss: 'congee, rice noodles, noodles, rice', style: 'box', fg: '#b01810', bg: '#f1e9c9' },
  { id: 'herbal', text: '涼茶', gloss: 'herbal tea', style: 'box', vertical: true, fg: '#f3ecd2', bg: '#5a3418', font: 'kai' },
  { id: 'pharmacy', text: '藥房', gloss: 'pharmacy', style: 'neon', vertical: true, fg: '#3fff8a' },
  { id: 'dentist-yi', text: '牙醫', gloss: 'dentist (the wall of a hundred in Taiping Ward)', style: 'box', vertical: true, fg: '#c2140e', bg: '#f4f2ea' },
  { id: 'dentist-yi-green', text: '牙醫', gloss: 'dentist', style: 'box', vertical: true, fg: '#0f6a3a', bg: '#eef3ea' },
  { id: 'dentist-yi-neon', text: '牙醫', gloss: 'dentist', style: 'neon', vertical: true, fg: '#7af0ff' },
  { id: 'dentist-wide', text: '牙科', gloss: 'dentistry (a lying board on the dentists\' wall)', style: 'box', fg: '#c2140e', bg: '#f4f2ea' },
  { id: 'dentist-teeth', text: '鑲牙補牙', gloss: 'false teeth fitted, teeth filled', style: 'box', fg: '#0f6a3a', bg: '#eef3ea' },
  { id: 'dentist-painless', text: '無痛脫牙', gloss: 'teeth pulled without pain', style: 'box', fg: '#f6f2e2', bg: '#b8201a' },
  { id: 'dentist-blue', text: '牙醫', gloss: 'dentist', style: 'box', fg: '#f4f4f0', bg: '#2a5aa8' },
  { id: 'dentist-tooth', text: '牙', gloss: 'tooth (on the giant tooth of Taiping Ward)', style: 'paint', fg: '#c2140e', bg: '#f1ecdc', font: 'kai' },
  { id: 'ho-noodles', text: '何記麵家', gloss: "Ho's noodle house (Mr. Ho's stall in Taiping Ward)", style: 'paint', fg: '#f3cf62', bg: '#7a140e', font: 'kai' },
  { id: 'fortunes-told', text: '算命', gloss: 'fortunes told', style: 'paint', vertical: true, fg: '#f3cf62', bg: '#3a1458', font: 'kai' },
  { id: 'dentist', text: '牙科', gloss: 'dentist', style: 'box', vertical: true, fg: '#c2140e', bg: '#f4f2ea' },
  { id: 'bonesetter', text: '跌打', gloss: 'bone-setter', style: 'paint', vertical: true, fg: '#101010', bg: '#d9c98f', font: 'kai' },
  { id: 'mahjong', text: '麻雀館', gloss: 'mahjong parlour', style: 'neon', vertical: true, fg: '#ff4fd0' },
  { id: 'pawn', text: '押', gloss: 'pawn shop', style: 'neon', fg: '#ff2f22' },
  { id: 'cafe', text: '冰室', gloss: 'ice cafe', style: 'neon', fg: '#55d8ff' },
  { id: 'restaurant', text: '酒家', gloss: 'restaurant', style: 'neon', vertical: true, fg: '#ffcf3a' },
  { id: 'barber', text: '理髮', gloss: 'barber', style: 'box', fg: '#1d3fa8', bg: '#f2f0e6' },
  { id: 'inn', text: '旅館', gloss: 'inn', style: 'neon', vertical: true, fg: '#ff8a2a' },
  { id: 'dyers', text: '染', gloss: 'dyeing (the dyers\' hall under the Night Market)', style: 'neon', fg: '#ff5a8a' },
  { id: 'cloth', text: '布', gloss: 'cloth (on the columns of the dyers\' hall)', style: 'neon', fg: '#ff5a8a' },
  { id: 'goldsmith', text: '金行', gloss: 'goldsmith', style: 'box', vertical: true, fg: '#f8d560', bg: '#8f120d' },
  { id: 'store', text: '士多', gloss: 'corner store', style: 'box', fg: '#f6f2e2', bg: '#c4281c' },
  { id: 'day-teahouse', text: '茶館', gloss: 'teahouse (painted board, for the streets in the sun)', style: 'paint', vertical: true, fg: '#1c1713', bg: '#dedbd2', font: 'kai' },
  { id: 'day-roast', text: '燒臘', gloss: 'roast meats (painted board)', style: 'paint', vertical: true, fg: '#1d1210', bg: '#c4626a', font: 'kai' },
  { id: 'day-pharmacy', text: '藥房', gloss: 'pharmacy (painted board)', style: 'paint', vertical: true, fg: '#191512', bg: '#dad8d0', font: 'kai' },
  { id: 'day-restaurant', text: '酒家', gloss: 'restaurant (the board on the red palace)', style: 'paint', vertical: true, fg: '#ecd9a0', bg: '#8c1c18', font: 'kai' },
  { id: 'teahouse', text: '七姨茶館', en: 'Auntie Seven: Tea', gloss: "Auntie Seven's teahouse", style: 'paint', fg: '#f0c95a', bg: '#1c1410', font: 'kai' },
  { id: 'kowloon-plaque', text: '九龍城', gloss: 'Kowloon City (the turning sign of West Market, by day)', style: 'paint', vertical: true, fg: '#f3cf62', bg: '#8a1711', font: 'kai' },
  { id: 'dragon-vein', text: '龍脈', en: 'Dragon Vein', gloss: 'Dragon Vein (on its pipe gate, and at the head of the stair down to it)', style: 'paint', fg: '#f3cf62', bg: '#4a100b', font: 'kai' },
  { id: 'gas', text: '煤氣', gloss: 'gas (the gasmen\'s board)', style: 'paint', vertical: true, fg: '#f3ecd2', bg: '#263a52' },
  { id: 'oil', text: '機油', gloss: 'machine oil (the oiler\'s board)', style: 'paint', vertical: true, fg: '#2a1a10', bg: '#e2b53c' },
  { id: 'hot-soup', text: '熱湯', gloss: 'hot soup', style: 'paint', fg: '#f3cf62', bg: '#7a160c', font: 'kai' },
  { id: 'cobbler', text: '補鞋', gloss: 'shoes mended', style: 'paint', vertical: true, fg: '#f3ecd2', bg: '#7a160c', font: 'kai' },
  { id: 'soup', text: '老火湯', gloss: 'slow-boiled soup', style: 'paint', vertical: true, fg: '#f3cf62', bg: '#7a160c', font: 'kai' },
  { id: 'rice', text: '米舖', gloss: 'rice shop', style: 'paint', fg: '#2a1a10', bg: '#e2b53c', font: 'kai' },
  { id: 'tailor', text: '洋服', gloss: 'tailor', style: 'paint', fg: '#7a160c', bg: '#e2b53c', font: 'kai' },
  { id: 'cakes', text: '餅家', gloss: 'cake shop', style: 'paint', fg: '#2a1a10', bg: '#e2b53c', font: 'kai' },
  { id: 'incense', text: '香燭', gloss: 'incense and candles', style: 'paint', vertical: true, fg: '#f3cf62', bg: '#8a1711', font: 'kai' },
  { id: 'incense-coils', text: '香', gloss: 'incense (the coil maker of Temple Street)', style: 'paint', fg: '#f3cf62', bg: '#5a130c', font: 'kai' },
  { id: 'gold-leaf', text: '金箔', gloss: 'gold leaf', style: 'paint', fg: '#f0c04a', bg: '#1a130d', font: 'kai' },
  { id: 'paper-offerings', text: '紙紮', gloss: 'paper offerings, to be burnt for the dead', style: 'paint', fg: '#7a160c', bg: '#d9c9a0', font: 'kai' },
  { id: 'coffins', text: '長生店', gloss: 'coffin shop, the polite old word: shop of long life', style: 'paint', fg: '#e9e4d2', bg: '#14100d', font: 'kai' },
  { id: 'seafood', text: '海鮮', gloss: 'seafood', style: 'neon', fg: '#40e8ff' },
  { id: 'bathhouse', text: '浴室', gloss: 'baths', style: 'box', fg: '#0d4a5c', bg: '#e6f2ee' },
  { id: 'gym', text: '拳館', gloss: 'boxing school', style: 'paint', fg: '#f3cf62', bg: '#5a120d', font: 'kai' },
  { id: 'pigeons', text: '白鴿', gloss: 'pigeons', style: 'paint', fg: '#2a2620', bg: '#b9c6c4', font: 'kai' },
  { id: 'clinic', text: '診所', gloss: 'clinic', style: 'box', vertical: true, fg: '#0f6a3a', bg: '#f1f1ea' },
  { id: 'hardware', text: '五金', gloss: 'hardware', style: 'paint', fg: '#e8e2cf', bg: '#263a52' },
  { id: 'laundry', text: '洗衣', gloss: 'laundry', style: 'box', fg: '#f4f4f0', bg: '#2a66b8' },
  { id: 'tolet', text: '招租', gloss: 'to let', style: 'paint', vertical: true, fg: '#b3140f', bg: '#e9e3cf' },
  { id: 'square', text: '龍門廣場', gloss: 'Dragon Gate Square', style: 'paint', fg: '#e9e4d2', bg: '#1b2b3a' },
  { id: 'station', text: '穿樓站', en: 'Through-Tower Station', gloss: 'Through-Tower Station (over its hole, and under its platform)', style: 'paint', fg: '#f0c95a', bg: '#12332a', font: 'kai' },
  { id: 'to-station', text: '東崖站', en: 'Station Road', gloss: 'East Cliff station, and in English the road to it (the boards on the New Tower\'s bridge, with an arrow)', style: 'paint', fg: '#f0c95a', bg: '#12332a' },
  { id: 'steps-stop', text: '十八梯站', en: 'Eighteen Steps', gloss: 'Eighteen Steps stop (the boards at its station)', style: 'paint', fg: '#f0c95a', bg: '#12332a' },
  { id: 'herbalist', text: '藥材舖', gloss: 'herbalist: a shop of medicinal materials', style: 'paint', fg: '#f3ecd2', bg: '#5a3418', font: 'kai' },
  { id: 'car-shed', text: '車廠', en: 'Car Shed', gloss: 'the maintenance depot below Train Street', style: 'paint', fg: '#fae5c2', bg: '#234e4b' },
  { id: 'train-street', text: '火車街', en: 'Train Street', gloss: 'Train Street (the board on its gate)', style: 'paint', fg: '#f3ecd2', bg: '#7a160c', font: 'kai' },
  { id: 'customs', text: '海關', gloss: 'customs', style: 'paint', fg: '#e9e4d2', bg: '#1b2b3a' },
  { id: 'tickets', text: '售票', gloss: 'tickets (a booth)', style: 'paint', fg: '#f0c95a', bg: '#12332a' },
  { id: 'bridge-closed', text: '此路不通', en: 'Bridge Closed', gloss: 'no way through (on the barrier before a bridge that is shut)', style: 'paint', fg: '#f3ecd2', bg: '#a3150f' },
  { id: 'no-way', text: '此路不通', gloss: 'no way through (the board on a shut gate)', style: 'paint', fg: '#f3ecd2', bg: '#a3150f' },
  // (the notice under the New Tower in the words the script has for it)
  { id: 'no-phones', text: '樓上尚未接通電話，', en: 'No telephones up there yet.', gloss: 'no telephones up there yet (at the way in to the letter walk, its first half)', style: 'paint', fg: '#232520', bg: '#d8cfae', font: 'kai' },
  { id: 'please-write', text: '請寫信。', en: 'You have to write.', gloss: 'please write (the second half, on a board under it)', style: 'paint', fg: '#8a1a12', bg: '#d8cfae', font: 'kai' },
  { id: 'paper-string', text: '紙 繩', en: 'Paper and string', gloss: 'paper, string (over the shop at the New Tower\'s foot, for whoever sends something up) (?)', style: 'paint', fg: '#e9d9a8', bg: '#3a1a10', font: 'kai' },
  { id: 'letters-in', text: '收信處', en: 'Letters for upstairs', gloss: 'letters are taken in here (over the counter at the New Tower\'s foot) (?)', style: 'paint', fg: '#f0c95a', bg: '#12332a', font: 'kai' },
  { id: 'closed-collapse', text: '危樓封路', en: 'Closed: collapse', gloss: 'unsafe building, way closed (on a shut gate towards what fell in mission 6)', style: 'paint', fg: '#f3ecd2', bg: '#a3150f' },
  // the names a quest sends a stranger to look for: the box says the same words
  { id: 'west-market', text: '西市', en: 'West Market', gloss: 'West Market (over the train, and on its platform)', style: 'paint', fg: '#f3ecd2', bg: '#12332a', font: 'kai' },
  { id: 'trains', text: '電車', en: 'Trains', gloss: 'trains (over each place where one gets on)', style: 'paint', fg: '#f3ecd2', bg: '#12332a', font: 'kai' },
  { id: 'night-market', text: '夜市', en: 'Night Market', gloss: 'night market (at the head of the stair down to it)', style: 'paint', fg: '#f3cf62', bg: '#8a1711', font: 'kai' },
  { id: 'riverside', text: '河岸', en: 'Riverside', gloss: 'the river\'s bank (at the head of the dyers\' lift down to it)', style: 'paint', fg: '#f3ecd2', bg: '#1f4a6b', font: 'kai' },
  { id: 'foundry', text: '鑄造廠', en: 'The Foundry', gloss: 'the foundry (at the head of the dyers\' lift, and on the gate at its foot)', style: 'paint', fg: '#ffdb7e', bg: '#4a1c0c', font: 'kai' },
  { id: 'sail-loft', text: '帆布', en: 'Sail Loft', gloss: 'sailcloth (over the wheel makers\' loft)', style: 'paint', fg: '#f3cf62', bg: '#7a160c', font: 'kai' },
  { id: 'winding-shop', text: '繞線', en: 'Winding Shop', gloss: 'coils wound (over the wheel makers\' winding shop)', style: 'paint', fg: '#ffdb7e', bg: '#4a1c0c', font: 'kai' },
  { id: 'count-house', text: '賬房', en: 'Count House', gloss: 'the room where the accounts are kept (over the wheel makers\' count house)', style: 'paint', fg: '#f3ecd2', bg: '#1b2b3a', font: 'kai' },
  { id: 'last-stair', text: '天梯', en: 'The Last Stair', gloss: 'the stair to the sky (over the way in to it from the wheel makers\' street)', style: 'paint', fg: '#f3cf62', bg: '#8a1711', font: 'kai' },
  { id: 'red-door', text: '紅門大廈', en: 'Red Door', gloss: 'the Red Door block (at the head of the stair to it; never 紅門 alone, which sounds like a secret society)', style: 'paint', fg: '#f3cf62', bg: '#4a100b', font: 'kai' },
  { id: 'goldfish-steps', text: '金魚階', en: 'Goldfish Steps', gloss: 'Goldfish Steps (at the foot of them)', style: 'paint', fg: '#fff4d8', bg: '#c2470c', font: 'kai' },
  { id: 'kites', text: '紙鳶', en: 'Kites', gloss: 'paper kites (on the kite-seller’s wall)', style: 'paint', fg: '#f3ecd2', bg: '#1f4a6b', font: 'kai' },
  { id: 'chalk-31', text: '31', gloss: 'Covered Road, the tailor named on the eviction tape', style: 'paint', fg: '#f4f2ea', bg: '#2b2422' },
  { id: 'chalk-208', text: '208', gloss: 'a number in chalk on a door that has been counted', style: 'paint', fg: '#f4f2ea', bg: '#2b2422' },
  { id: 'chalk-163', text: '163', gloss: 'a number in chalk on a door that has been counted', style: 'paint', fg: '#f4f2ea', bg: '#2b2422' },
  { id: 'chalk-121', text: '121', gloss: 'a number in chalk on a door that has been counted', style: 'paint', fg: '#f4f2ea', bg: '#2b2422' },
  { id: 'chalk-84', text: '84', gloss: 'a number in chalk on a door that has been counted', style: 'paint', fg: '#f4f2ea', bg: '#2b2422' },
  { id: 'chalk-52', text: '52', gloss: 'a number in chalk on a door that has been counted', style: 'paint', fg: '#f4f2ea', bg: '#2b2422' },
  { id: 'chalk-31', text: '31', gloss: 'a number in chalk on a door that has been counted', style: 'paint', fg: '#f4f2ea', bg: '#2b2422' },
  { id: 'chalk-19', text: '19', gloss: 'a number in chalk on a door that has been counted', style: 'paint', fg: '#f4f2ea', bg: '#2b2422' },
  { id: 'the-rim', text: '崖邊', en: 'The Rim', gloss: 'the cliff’s edge (at the foot of its stair)', style: 'paint', fg: '#f3cf62', bg: '#7a160c', font: 'kai' },
  { id: 'tower-yard', text: '樓下場', en: 'Tower Yard', gloss: 'the yard under the tower (on its gate)', style: 'paint', fg: '#f3cf62', bg: '#4a100b', font: 'kai' },
  { id: 'eighteen-steps', text: '十八梯', en: 'Eighteen Steps', gloss: 'Eighteen Steps (on the arch at its head, and at its station)', style: 'paint', fg: '#f3cf62', bg: '#7a160c', font: 'kai' },
  { id: 'noodle', text: '麵', gloss: 'noodles', style: 'neon', fg: '#ffd23a' },
  { id: 'wine', text: '酒', gloss: 'wine, liquor', style: 'neon', fg: '#ff5a3a' },
  { id: 'peace', text: '出入平安', gloss: 'safe coming and going (a door blessing)', style: 'paint', fg: '#f0c64e', bg: '#a3150f', font: 'kai' },
  { id: 'electric', text: '電器', gloss: 'electrical goods', style: 'neon', vertical: true, fg: '#7aa8ff' },
  { id: 'watch', text: '鐘錶', gloss: 'clocks and watches', style: 'box', vertical: true, fg: '#101418', bg: '#f0d64a' },
  { id: 'fortune', text: '福', gloss: 'good fortune', style: 'paint', fg: '#f3c84c', bg: '#b01610', font: 'kai' },
  { id: 'tray-oranges', text: '鮮橙', gloss: 'fresh oranges', style: 'paint', fg: '#c3211a', bg: '#f8df9b', font: 'kai', cost: 2 },
  { id: 'tray-melons', text: '西瓜', gloss: 'watermelon', style: 'paint', fg: '#161925', bg: '#ff9c63', font: 'kai', cost: 3 },
  { id: 'tray-greens', text: '菜心', gloss: 'choy sum', style: 'paint', fg: '#c22924', bg: '#fbf4cb', font: 'kai', cost: 1 },
  { id: 'tray-tomatoes', text: '番茄', gloss: 'tomatoes', style: 'paint', fg: '#271b20', bg: '#fccc59', font: 'kai', cost: 2 },
  { id: 'tray-mangoes', text: '芒果', gloss: 'mangoes', style: 'paint', fg: '#c62920', bg: '#fffbd9', font: 'kai', cost: 4 },
  { id: 'tray-garlic', text: '蒜頭', gloss: 'garlic', style: 'paint', fg: '#2c2226', bg: '#fbca92', font: 'kai', cost: 3 },
  { id: 'tray-bowls', text: '瓷碗', gloss: 'china bowls', style: 'paint', fg: '#d62624', bg: '#ffe98f', font: 'kai', cost: 3 },
];

export interface SignRect { u: number; v: number; du: number; dv: number; aspect: number; spec: SignSpec; r: number; g: number; b: number }

const CELL = 94;
/** how wide a character stands: a number's are narrow */
const advance = (s: SignSpec): number => (/^\d+$/.test(s.text) ? CELL * 0.6 : CELL);
/** the English line under the characters: its letters, its room */
const EN = 66, EN_ROOM = 74, EN_FONT = `700 ${EN}px Georgia, "Times New Roman", serif`;

const CJK_FALLBACK = '"Songti TC", "PingFang TC", "Noto Serif CJK TC", "Microsoft JhengHei", serif';

/** The atlas is also used for the loading street. A slow or missing range
 * must never prevent entry. Repaint once the preferred faces catch up.
 * The layout uses fixed Chinese cells, so a repaint keeps the UVs valid. */
export async function signLetters(
  specs: readonly Pick<SignSpec, 'font'|'text'>[],
  load: (font: string, text: string) => Promise<unknown>,
  paint: () => void,
  patience = 2000,
): Promise<void> {
  const song = new Set<string>(), kai = new Set<string>();
  for (const s of specs) {
    const letters = s.font === 'kai' ? kai : song;
    for (const ch of s.text) letters.add(ch);
  }
  const jobs: Promise<unknown>[] = [];
  if (song.size) jobs.push(load(`900 ${CELL}px "Nine Dragon Song"`, [...song].join('')));
  if (kai.size) jobs.push(load(`700 ${CELL}px "Nine Dragon Kai"`, [...kai].join('')));
  const fonts = Promise.allSettled(jobs);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<null>(resolve => { timer = setTimeout(() => resolve(null), patience); });
  const ready = await Promise.race([fonts, limit]);
  clearTimeout(timer);
  paint();
  if (!ready) void fonts.then(results => {
    if (results.some(r => r.status === 'fulfilled')) paint();
  });
}

const FACES = [{ name: 'Nine Dragon Song', weight: '900', file: () => new URL('./letters/song.woff2', import.meta.url) }, { name: 'Nine Dragon Kai', weight: '700', file: () => new URL('./letters/kai.woff2', import.meta.url) }];
/** A face of the style sheet that broke off on its way is never fetched again by the browser, and all signs stayed in some other hand. So it comes by `fetch`, which asks up to four times (pages/one/index.html) */
export function faceAgain(font: string): Promise<void> {
  const is = FACES.find((f) => font.includes(f.name)); if (!is) return Promise.resolve();
  let p = again.get(is.name); if (!p) { again.set(is.name, (p = fetches(is))); p.catch(() => { again.delete(is.name); }); } return p;
}
/** (once for all the sheets that wait for it) */ const again = new Map<string, Promise<void>>();
async function fetches(is: typeof FACES[number]): Promise<void> {
  const answer = await fetch(is.file()); if (!answer.ok) throw new Error(`${is.name}: ${answer.status}`);
  document.fonts.add(await new FontFace(is.name, await answer.arrayBuffer(), { weight: is.weight }).load());
}

interface Box { s: SignSpec; /** its margin */ m: number; w: number; h: number; x: number; y: number }
export class SignAtlas {
  readonly canvas: HTMLCanvasElement;
  readonly texture: THREE.CanvasTexture;
  readonly rects = new Map<string, SignRect>();
  loadMs = 0;
  /** how large the words are drawn: 1 while they all fit the sheet */
  scale = 1;

  /** `size`: px along a side, at the most */
  constructor(readonly size = 2048) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = size;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
    this.texture.generateMipmaps = true;
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
  }

  /** Load the font slices the words need, then draw every sign. */
  async load(specs: SignSpec[] = SIGNS): Promise<void> {
    const t0 = performance.now();
    // (here and not at the top: whoever only wants the list, such as a worker, has no page to put the letters on)
    await import('./letters/signs.css');
    await signLetters(specs, (font, text) => document.fonts.load(font, text).catch(() => faceAgain(font)), () => this.paint(specs));
    this.loadMs = performance.now() - t0;
  }

  /** Where every board lies on the sheet. A late letter paints it once more, and by then the places are in the shapes of the boards: so they are worked out once */
  private laid: { specs: SignSpec[]; k: number; wide: number; high: number; boxes: Box[] } | null = null;
  private lays(specs: SignSpec[], ctx: CanvasRenderingContext2D): { k: number; wide: number; high: number; boxes: Box[] } {
    const pad = 6;
    // (by height, tallest first, and of those the widest: shelves of boards of one height waste least)
    ctx.font = EN_FONT;
    const boxes = specs.map(s => {
      if (s.cost) return { s, m: 0, w: 118, h: 84, x: 0, y: 0 };
      const n = [...s.text].length;
      const m = s.style === 'neon' ? 34 : 22; // margin for the glow or the border
      const w = (s.vertical ? CELL : Math.max(advance(s) * n, s.en ? Math.ceil(ctx.measureText(s.en).width) : 0)) + m * 2;
      const h = (s.vertical ? CELL * n : CELL + (s.en ? EN_ROOM : 0)) + m * 2;
      return { s, m, w, h, x: 0, y: 0 };
    }).sort((p, q) => q.h - p.h || q.w - p.w);
    // The sheet is drawn at full size while the words fit it. When there are more words than
    // that, all of them are drawn a little smaller: a new sign must never stop the city opening.
    let k = 1, side = this.size;
    // each board goes on the first shelf with room for it: tried with shelves that take any lower board, and with
    // shelves that take only boards near their own height (which of the two wastes less depends on the boards)
    const lay = (loose: boolean): boolean => {
      const shelves: { x: number; y: number; h: number }[] = [];
      let floor = 0;
      for (const b of boxes) {
        let on = shelves.find((q) => q.h >= b.h && (loose || q.h <= b.h * 1.2) && q.x + b.w <= side);
        if (!on) { if (floor + b.h > side) return false; shelves.push((on = { x: 0, y: floor, h: b.h })); floor += b.h + pad; }
        b.x = on.x; b.y = on.y;
        on.x += b.w + pad;
      }
      return true;
    };
    for (; ; k *= 0.98) {
      side = this.size / k;
      if (lay(false) || lay(true) || k < 0.4) break;
    }
    this.scale = k;
    // The sheet ends where the last board ends. (Round Dragon Gate Square eleven sheets of 1024 x 1024 lay on the graphics chip, most of them with two or three boards and all black below: 60 MB, 24 December 2026)
    const ends = (far: number): number => Math.min(this.size, Math.max(4, Math.ceil(far * k / 4) * 4)), wide = ends(Math.max(0, ...boxes.map((b) => b.x + b.w))), high = ends(Math.max(0, ...boxes.map((b) => b.y + b.h)));
    this.laid = { specs, k, wide, high, boxes }; return this.laid;
  }

  private paint(specs: SignSpec[]): void {
    const ctx = this.canvas.getContext('2d')!, { k, wide, high, boxes } = this.laid?.specs === specs ? this.laid : this.lays(specs, ctx);
    if (this.canvas.width !== wide || this.canvas.height !== high) { this.canvas.width = wide; this.canvas.height = high; }
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, wide, high);
    ctx.save();
    ctx.scale(k, k);
    for (const b of boxes) {
      const { s, x, y, w, h } = b;
      this.draw(ctx, s, x, y, w, h, b.m);
      const rgb = new THREE.Color(s.style === 'box' ? (s.bg ?? '#fff') : s.fg);
      this.rects.set(s.id, { u: x * k / wide, v: 1 - (y + h) * k / high, du: w * k / wide, dv: h * k / high, aspect: w / h, spec: s, r: rgb.r, g: rgb.g, b: rgb.b });
    }
    ctx.restore();
    this.texture.needsUpdate = true;
  }

  private draw(ctx: CanvasRenderingContext2D, s: SignSpec, x: number, y: number, w: number, h: number, m: number): void {
    const chars = [...s.text];
    const font = s.font === 'kai' ? `700 ${CELL * 0.92}px "Nine Dragon Kai"` : `900 ${CELL * 0.9}px "Nine Dragon Song"`;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.font = font + ', ' + CJK_FALLBACK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    if (s.cost) {
      priceCard(ctx, x, y, s.text, s.cost, s.fg, s.bg!, CJK_FALLBACK);
      ctx.restore();
      return;
    }
    const each = (fn: (ch: string, cx: number, cy: number) => void) => chars.forEach((ch, i) => {
      const cx = s.vertical ? x + w / 2 : x + w / 2 + advance(s) * (i + 0.5 - chars.length / 2);
      const cy = s.vertical ? y + m + CELL * (i + 0.5) : y + (h - (s.en ? EN_ROOM : 0)) / 2;
      fn(ch, cx, cy + CELL * 0.03);
    });
    if (s.style === 'neon') {
      ctx.fillStyle = '#060607';
      ctx.fillRect(x, y, w, h);
      // a border tube, then outlined characters: the way the old neon was bent
      for (const pass of [0, 1, 2]) {
        ctx.shadowColor = s.fg;
        ctx.shadowBlur = pass === 0 ? 30 : pass === 1 ? 10 : 0;
        ctx.strokeStyle = pass === 2 ? '#ffffff' : s.fg;
        ctx.globalAlpha = pass === 2 ? 0.85 : 1;
        ctx.lineWidth = pass === 2 ? 2.2 : 6;
        ctx.strokeRect(x + 14, y + 14, w - 28, h - 28);
        ctx.lineWidth = pass === 2 ? 1.8 : 5;
        each((ch, cx, cy) => ctx.strokeText(ch, cx, cy));
      }
      ctx.globalAlpha = 0.16;
      ctx.shadowBlur = 0;
      ctx.fillStyle = s.fg;
      each((ch, cx, cy) => ctx.fillText(ch, cx, cy));
    } else if (s.style === 'box') {
      ctx.fillStyle = s.bg ?? '#eee';
      ctx.fillRect(x, y, w, h);
      // tubes behind acrylic: brighter bands, darker toward the frame
      const g = ctx.createLinearGradient(x, y, x + (s.vertical ? w : 0), y + (s.vertical ? 0 : h));
      g.addColorStop(0, 'rgba(0,0,0,0.38)'); g.addColorStop(0.3, 'rgba(255,255,255,0.12)'); g.addColorStop(0.7, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0.38)');
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = s.fg;
      each((ch, cx, cy) => ctx.fillText(ch, cx, cy));
      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.lineWidth = 8;
      ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
    } else {
      ctx.fillStyle = s.bg ?? '#333';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = s.fg;
      ctx.globalAlpha = 0.8;
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 9, y + 9, w - 18, h - 18);
      ctx.globalAlpha = 1;
      ctx.fillStyle = s.fg;
      each((ch, cx, cy) => ctx.fillText(ch, cx, cy));
      if (s.en) { ctx.font = EN_FONT; ctx.fillText(s.en, x + w / 2, y + m + CELL + EN_ROOM * 0.45); }
    }
    ctx.restore();
  }

  rect(id: string): SignRect {
    const r = this.rects.get(id);
    if (!r) throw new Error(`no sign "${id}"`);
    return r;
  }
}

type N = any;

/** A unit box; scale x and y to the board, z to its depth. Both broad faces read the right way round. */
export function signBox(): THREE.BufferGeometry {
  return new THREE.BoxGeometry(1, 1, 1);
}

/** aData = atlas rect (u, v, du, dv); aTint = (emissive gain, lit by the scene 0..1, flicker 0..1). */
/** every sign's light, times this: the neon dial */
export const signGain = uniform(1);

export function makeSignMaterial(ctx: LookCtx, atlas: SignAtlas): THREE.MeshStandardNodeMaterial {
  const mat = new THREE.MeshStandardNodeMaterial();
  const rect = attribute('aData', 'vec4'), par = attribute('aTint', 'vec3'), seed = attribute('aSeed', 'float');
  const face = step(0.5, abs(normalGeometry.z));
  const tex = texture(atlas.texture, rect.xy.add(uv().mul(rect.zw))).rgb;
  // weather on the board: streaks and a film, from world position
  const P = positionWorld;
  const n = texture(ctx.noise, vec2(P.x.add(P.z).mul(0.9), P.y.mul(0.12))).b;
  const n2 = texture(ctx.noise, vec2(P.x.add(P.z), P.y).mul(1.7)).r;
  const dirt = mix(float(1), float(0.45), n.mul(n2.mul(0.6).add(0.4)));
  const frame: N = vec3(0.05, 0.05, 0.055);
  const painted = tex.mul(dirt);
  const dayP = ctx.day.at(P);
  // a tube or a light box that is off shows its own colours in daylight
  const col: N = mix(frame, mix(tex.mul(mix(float(0.08), float(0.5), dayP)), painted, par.y), face);
  mat.colorNode = col;
  mat.roughnessNode = mix(float(0.5), mix(float(0.18), n2.mul(0.4).add(0.35), par.y), face);
  mat.metalnessNode = mix(float(0.6), float(0), face);
  // a tired tube: a slow buzz, and now and then a dropout
  const t = ctx.time;
  const buzz = sin(t.mul(13).add(seed.mul(70))).mul(sin(t.mul(31.3).add(seed.mul(19)))).mul(0.06).add(0.96);
  const drop = step(0.985, hash(t.mul(8).floor().add(seed.mul(977)))).mul(par.z);
  const fl = mix(buzz, float(0.25), drop);
  const fill = ctx.lamps.fill(P, normalWorldGeometry);
  mat.emissiveNode = tex.mul(tex.mul(0.5).add(0.5)).mul(par.x).mul(signGain).mul(fl).mul(face).mul(ctx.day.kept(P, 0.3)).add(col.mul(fill).mul(ctx.day.lamps(P)));
  (mat as N).receivedShadowNode = ctx.day.received;
  return mat;
}
