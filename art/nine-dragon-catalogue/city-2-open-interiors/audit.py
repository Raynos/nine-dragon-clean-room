"""Join the new source inventory to the earlier authored cards and emit a ranked reuse queue."""
import csv, json, math, pathlib, sys
root=pathlib.Path(sys.argv[1])
before=pathlib.Path(sys.argv[2])
def read(f):
    with f.open(newline='') as h:
        return list(csv.DictReader(h))
old={r['id']:r for r in read(before)}
fixtures=read(root/'fixture-slots.csv')
assert len(fixtures)==len({r['id'] for r in fixtures})
overlap=set(old).intersection(p['id'] for p in fixtures)
for p in fixtures:
    if p['id'] in overlap:
        prior=old[p['id']]
        assert p['kind']=='card' and prior['key']==p['raw_look']
        assert math.dist(json.loads(prior['world_xyz']),json.loads(p['world_draw_xyz']))<0.000012
        assert math.dist(json.loads(prior['size_wdh']),json.loads(p['size_wdh']))<0.000012
assert len(overlap)==24
new=[p for p in fixtures if p['id'] not in overlap]
groups={p['raw_look'] for p in new}
result=json.loads((root/'summary.json').read_text())
result.update(priorCardSlots=len(old),overlappingAuthoredSlots=len(overlap),additionalSlots=len(new),
              combinedDistinctFixtureSlots=len(old)+len(new),newRooms=53,
              combinedDistinctRoomRecords=134+53,roomCardOnlyAdditions=len(new)-result['nonCardProps'])
(root/'summary.json').write_text(json.dumps(result,indent=2)+'\n')
recipes=[
 ('ice-ledge','P0','fish on ice','goods.ice','Replace flat stock read with a sloped bed of crushed ice, clear gutters and three fish silhouettes. Test first at the 0 m ring front.'),
 ('mender-crt','P0','shelves of televisions','goods.sets','Keep shelf widths and front access; add missing-control and intact casings, recessed glass and rear vents. Screen lit areas must not become scene lights.'),
 ('mender-bench','P0','bench of a mender','goods.workbench','Splintered work surface, rosin marks and distinct repair tools. Keep the authored working plane and purchaser anchor.'),
 ('tailor-cut','P0','cutting table','goods.cutting','Give fabric offcuts, tailor’s shears and paper patterns readable silhouettes without changing the working height.'),
 ('tailor-rail','P1','clothes on hangers','goods.gowns','Keep existing rail lengths; author thin folded panels, distinctive collars and closer hanger hooks.'),
 ('tailor-rolls','P1','shelves of cloth','goods.rolls','Make folded selvage and fabric color blocks do the work; retain all shelf fronts and dimensions.'),
 ('tea-set','P1','teapot and cups','look/things (shared LOOKS)','One placeable service with paired vessel, rim and glazed clay variants; test an exact tea room first, not a global swap.'),
 ('shelf-stock','P1','full shelves','goods.stocked','Split tins, jars, books and bakery stock into legible stock families. Do not replace every shelf with a single kit.'),
 ('baked-display','P1','steps of cakes','goods.pastry','Different silhouette and liner for steamed buns versus printed pastries. Preserve display slopes.'),
 ('herb-counter','P1','baskets of remedies','goods.remedies','Replace ambiguous stock with distinct paper packets, mesh weights and lidded drawers. Preserve the buying position.'),
 ('hardware-counter','P1','steps of iron wares','goods.bins','Worn dividers and readable nested fasteners, with dither-safe broad shapes rather than visible individual screws at a distance.'),
 ('clinic-shelves','P1','full shelves','open/card-room.ts::medicine','Differentiate dressings and chemical jars in the two clinics. This row excludes trade-stock shelves.')
]
with (root/'replacement-queue.csv').open('w',newline='') as h:
    w=csv.writer(h);w.writerow(['design_id','priority','look','source_symbol','affected_source_slots','room_count','example_slot','dimensions_metres','target'])
    for ident,priority,look,fn,design in recipes:
        scope=[p for p in new if p['raw_look']==look and ((p['kind']=='card') == (ident=='clinic-shelves'))]
        assert scope,(ident,look)
        sample=next((p for p in scope if p['room'].endswith(' 0')),scope[0])
        w.writerow([ident,priority,look,fn,len(scope),len({p['room'] for p in scope}),sample['id'],sample['size_wdh'],design])
print(json.dumps(result,indent=2))
