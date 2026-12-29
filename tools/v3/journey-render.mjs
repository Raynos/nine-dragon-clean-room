// In the running page, attribute each renderer entry to its scene and material.
// One visible mesh may have several listings (e.g. a shadow and a colour pass).
import { appendFileSync } from 'node:fs';
import { join } from 'node:path';

export function inventory() {
  const one = window.one, list = one.screen.renderer._objects?._renderObjects;
  if (!list) return null;
  const top = (map, count = 10) => Object.fromEntries([...map].sort((a,b) => b[1] - a[1]).slice(0,count));
  const add = (map,key) => map.set(key,(map.get(key) ?? 0) + 1);
  const owners = new Map(), materials = new Map(), hiddenBy = new Map(), types = new Map(), scenes = new Map();
  let visible = 0, hidden = 0, gone = 0, elsewhere = 0;
  for (const item of list) {
    let obj = item.object, shut = null;
    if (!obj) continue;
    const what = obj.name || obj.type;
    while (obj && !obj.isScene) {
      if (obj.visible === false) shut = obj;
      if (!obj.parent || obj.parent.isScene) break;
      obj = obj.parent;
    }
    if (!obj?.parent && !obj?.isScene) { gone++; continue; }
    const scene = obj.isScene ? obj : obj.parent;
    if (scene !== one.game.scene) elsewhere++;
    add(scenes, scene.name || scene.id);
    if (!shut) { visible++; continue; }
    hidden++;
    const name = obj.name || obj.type;
    add(owners,name);
    add(hiddenBy,name + ' ' + obj.id);
    add(materials,item.material?.name || item.material?.type || what);
    add(types,shut.name || shut.type);
  }
  return { total:list.size, visible, hidden, gone, elsewhere, scenes:top(scenes),
    hiddenOwners:top(owners), hiddenMaterials:top(materials), hiddenGroups:top(hiddenBy), hiddenRoots:top(types) };
}

// Listener counts can spike legitimately while foes are in the scene. Record the
// owners and the recurring callbacks to separate them from abandoned listeners.
export function listeners() {
  const fight = window.one.game.fight, total = fight.heard, by = new Map();
  for (const ear of fight.ears) {
    const kind = !ear.of ? 'all' : fight.foes.includes(ear.of) ? 'foe' : 'stale';
    const key = kind + ' ' + String(ear.f).slice(0, 120);
    by.set(key, (by.get(key) ?? 0) + 1);
  }
  const groups = Object.fromEntries([...by].sort(([,a],[,b]) => b - a).filter(([,c]) => c > 1));
  return { total, groups, foes: fight.foes.length };
}

export async function census(w, n, name) {
  const path = process.env.NINE_EVIDENCE;
  if (!path) return;
  const draws = await w.p.evaluate(inventory);
  const ears = await w.p.evaluate(listeners);
  const line = { n, name, ears, ...draws };
  appendFileSync(join(path, 'draws.jsonl'), JSON.stringify(line) + '\n');
  if (draws?.total >= 2300) w.say('Render entries', draws.total, 'hidden', draws.hidden, 'detached', draws.gone);
}
