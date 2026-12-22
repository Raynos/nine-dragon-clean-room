// An arena on plain ground, with plain bodies. ?in=upper the other one  ?lv=6 his level  ?bot=1 somebody plays it  ?eat=beef-noodles
import { SpringCamera } from '../../src/actors/camera';
import { Mover } from '../../src/actors/mover';
import { BodySounds } from '../../src/audio/body-sounds';
import { AudioEngine, listenToPage, wantsSilence } from '../../src/audio/engine';
import { fightCues } from '../../src/audio/fight-cues';
import { Bot } from '../../src/combat/bot';
import { feel } from '../../src/combat/feel';
import { Fight } from '../../src/combat/fight';
import { Framing } from '../../src/combat/framing';
import { Kit } from '../../src/combat/kit';
import { Input } from '../../src/core/input';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { fieldOf } from '../../src/foes/field';
import { OWN } from '../../src/foes/kinds';
import { GridNav } from '../../src/foes/nav';
import { Crowd } from '../../src/foes/plain/crowd';
import { Marks } from '../../src/foes/plain/marks';
import { ARENAS, Bout, WAVES } from '../../src/life/arena';
import { feed } from '../../src/life/fed';
import { DISHES, helped } from '../../src/life/meal';
import { HALF, pit } from '../../src/life/pit';
import { apart } from '../../src/life/shelf';
import { Stage } from '../../src/life/stage';
import { M } from '../../src/metrics';
import { TickClock } from '../../src/render/frames';
import { touchControls } from '../../src/ui/touch';
import { Keeper } from '../../src/zone/keeper';
import arenaPart from '../../src/zone/parts/arena';
import mealPart from '../../src/zone/parts/meal';
import { City, Visit } from '../../src/zone/visit';

const q = new URLSearchParams(location.search), $ = (id: string): HTMLElement => document.getElementById(id)!;
const shelf = await apart('arena'), city = new City(shelf), visit = new Visit(city, shelf), keeper = new Keeper(visit), him = visit.earner.person, meal = visit.file.hero.get(mealPart), saved = visit.file.hero.get(arenaPart);
if (visit.file.isNew || q.has('lv')) him.level = Math.min(20, Math.max(1, Number(q.get('lv')) || 3));
const dish = q.get('eat');
if (dish && dish in DISHES) { meal.dish = dish; meal.until = him.played + DISHES[dish].minutes * 60; }

const data = ARENAS.get(q.get('in') ?? 'lower') ?? [...ARENAS.values()][0], ground = pit(), stage = new Stage($('gl') as HTMLCanvasElement), phys = await Physics.create();
const place = new Place(phys, { solids: [{ tone: 'floor', x: 0, y: -0.5, z: 0, hx: HALF + 1, hy: 0.5, hz: HALF + 1 }, ...ground.solids], anchors: [], updrafts: [], labels: [], spawn: ground.floor.home });
stage.boxes([{ x: 0, y: -0.5, z: 0, hx: HALF + 1, hy: 0.5, hz: HALF + 1 }], 0x8d8c86); stage.boxes(ground.solids, 0x76777a); stage.grid(HALF * 2, 0);
const hero = new Mover(place, ground.floor.home), fight = new Fight({ place, hero, level: him.level, seed: 1, nav: new GridNav(phys, { min: { x: -HALF, y: -1, z: -HALF }, max: { x: HALF, y: 6, z: HALF } }) });
ground.furnish(fieldOf(fight));
const input = new Input(stage.canvas), cam = new SpringCamera(phys), framing = new Framing(cam, fight), kit = new Kit(fight), bot = q.get('bot') === '1' ? new Bot(fight, undefined, 1) : null, crowd = new Crowd(fight), marks = new Marks(fight), clock = new TickClock();
bot?.holds(cam); feel(fight, cam); stage.scene.add(crowd.group, marks.group);
const touch = touchControls(input, matchMedia('(pointer: coarse)').matches);
const audio = new AudioEngine(matchMedia('(pointer: coarse)').matches ? 'phone' : 'desktop'), heard = new BodySounds(hero, audio);
fightCues(fight, audio); if (wantsSilence(q, navigator.webdriver)) audio.setMuted(true); else listenToPage(audio, document, window);

let bout = new Bout(data, fight, ground.floor, saved, visit.earner, city.clock), time = 0;
const button = (text: string, act: () => void): HTMLButtonElement => { const b = document.createElement('button'); b.textContent = text; b.onclick = () => { act(); keeper.soon(); }; return b; };
const leave = button('Take the purse', () => bout.leave()), again = button('Again', () => { if (fight.fighter.down) fight.revive(ground.floor.home); fight.fighter.grow(him.level, fight.fighter.tier); fight.fighter.hp = fight.fighter.maxHp; bout = new Bout(data, fight, ground.floor, saved, visit.earner, city.clock); });
$('acts').append(leave, again);
addEventListener('keydown', (e) => { if (e.code === 'KeyT') bout.leave(); if (e.code === 'Enter' && bout.end) again.click(); });

const count = (ids: readonly string[]): string => [...new Set(ids)].map((id) => { const n = ids.filter((x) => x === id).length; return `${n} ${OWN[id].name.toLowerCase()}${n > 1 ? 's' : ''}`; }).join(', ');
let shown = '';
function say(): void {
  const e = bout.end, p = bout.purse, help = Object.entries(helped(meal, him.played)).filter(([, v]) => v > 0).map(([k, v]) => `${Math.round(v * 100)}% ${k}`).join(', ');
  const head = e ? `${e.how === 'fell' ? 'You fell' : e.how === 'won' ? 'You won' : 'You left'} after ${e.waves} ${e.waves === 1 ? 'wave' : 'waves'}, with ${e.coins} coins.${e.best ? ' Your best yet.' : ''}` : bout.state === 'fight' ? `Wave ${bout.wave + 1}. ${bout.left} left.` : `Wave ${bout.wave + 1} in ${Math.ceil(bout.breath)}: ${count(bout.next)}.`;
  const more = `${data.name}, level ${him.level}. ${WAVES} waves are a win. Purse ${p.coins}. Yours ${him.coins}. Health ${Math.ceil(fight.fighter.hp)} of ${fight.fighter.maxHp}.${help ? ` ${DISHES[meal.dish!].name}: ${help}.` : ''}`;
  if (head + more !== shown) { shown = head + more; $('says').textContent = head; $('more').textContent = more; }
  leave.disabled = bout.state !== 'breath' || !bout.wave; leave.hidden = !!e; again.hidden = !e;
}
const was = { ...hero.pos }, feet = { ...hero.pos }, turned = { x: 0, y: 0 };
function tick(): void {
  Object.assign(was, hero.pos);
  time += M.tick; input.update(time); input.rangedMode = fight.fighter.drawn === 'ranged'; fight.thumb = input.device !== 'desktop';
  feed(fight.fighter, meal, him.played);
  if (bot) { bot.think(); fight.tick(bot.hand, bot.look); } else fight.tick(input, cam);
  const before = bout.state;
  bout.tick(M.tick); city.tick(M.tick); him.played += M.tick; keeper.tick(M.tick);
  if (before !== bout.state) keeper.soon();
  if (fight.fighter.level !== him.level) fight.fighter.grow(him.level, fight.fighter.tier);
}
void stage.run((dt) => {
  input.consumeLook(turned); if (!bot) cam.turn(turned.x, turned.y);
  for (let n = clock.advance(fight.pace(dt)); n > 0; n--) tick();
  for (const a of ['x', 'y', 'z'] as const) feet[a] = Math.abs(hero.pos[a] - was[a]) > 2 ? hero.pos[a] : was[a] + (hero.pos[a] - was[a]) * clock.between;
  framing.update(dt, feet, stage.camera.aspect); cam.update(dt, feet, stage.camera.aspect, fight.fighting ? undefined : { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) }, input.move);
  const c = stage.camera; c.position.set(cam.eye.x, cam.eye.y, cam.eye.z); c.rotation.set(cam.look.pitch, cam.look.yaw, cam.roll, 'YXZ'); c.fov = cam.fov; c.near = cam.near; c.updateProjectionMatrix();
  crowd.draw(fight.slowed(dt), feet, cam.eye); marks.draw(); heard.update(dt); audio.setListener(cam.eye, { x: -Math.sin(cam.look.yaw), y: 0, z: -Math.cos(cam.look.yaw) }); audio.update(dt); stage.shine(feet); touch(hero.hook !== null, kit.now()); say();
});
Object.assign(window, { arena: { fight, visit, get bout() { return bout; }, tick, say } });
