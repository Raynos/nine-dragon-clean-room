import csv, sys
from collections import Counter
from pathlib import Path

source=Path(sys.argv[1])
rows=list(csv.DictReader((source/'locations.csv').open(newline='')))
briefs=[
 ('P0','hanging-village',['tank','turbine','cistern','vent-cowl'],'Test one existing roof-equipment silhouette only; use stock bank form 0 as control. Do not alter skyline, mounts, view, or district budgets.'),
 ('P0','hanging-village',['blown-wash'],'Test readable cloth bunches and negative space in the existing far form, not cloth simulation or an extra row across the gorge.'),
 ('P0','coffin-row',['bed-home-b','bed-home','bed-home-bare'],'Develop three front-edge wear treatments against the same bunk opening; keep bed entry clearance and every authored slot.'),
 ('P1','coffin-row',['bed-curtain','bed-curtain-half','bed-curtain-indigo'],'Art-direct leading edge and folded mass for the stocked curtain poses; keep opening silhouette and occupant clearance.'),
 ('P1','coffin-row',['bunk-lamp','bunk-lamp-bulb'],'Refinish housings and socket join, not lamp function; do not count fixture and existing bulb as duplicate finished lamps.'),
 ('P1','coffin-row',['clip-fan','alarm-clock','rice-cooker','kettle'],'Create a lived-in bunk essentials kit; test one furnished bed with all original offsets before expanding.'),
 ('P1','sparrow-town',['rivet-forge','foot-bellows','plate-stack'],'Polish the existing workshop trio as a cohesive set; preserve workers, spaces, and bellows joints.'),
 ('P1','temple-street',['paper-lantern-white','paper-lantern','offering-house'],'Improve seam silhouette and paper tone without new lights or moving ritual objects.'),
 ('P1','kite-roofs',['paper-line','whirl-wheel','whirl-pole'],'Compare a single existing wind assembly with motion at fixed time; preserve axle and attachment points.'),
 ('P1','cloud-gardens',['carp-bench','stone-planter','kumquat-jar'],'Refine nearby stone, drainage and wear at the existing garden seating.'),
 ('P1','station-road',['case-stack','tied-parcel','sack-truck','platform-cart'],'Create a freight set with hand-painted cargo labels; fit exact footprints, handles and platform clearance.'),
 ('P2','four-towers',['linen-trolley'],'Make a distinct linen silhouette and readable wheelbase for the existing hospital carts; preserve route width.'),
]
# Do not confuse fixed far calls with authored close-and-far variants.
chosen=[]
seen=Counter()
for rank,district,keys,brief in briefs:
 match=[q for q in rows if q['district']==district and q['asset_key'] in keys and
        (district!='hanging-village' or q['selected_forms']=='0')]
 assert match
 for q in match:seen[district,q['asset_key']]+=1
 first=match[0]
 chosen.append({'priority':rank,'district':district,'existing_placements':len(match),
   'confirmed_keys':'; '.join(dict.fromkeys(q['asset_key'] for q in match)),
   'example_bank':first['bank'],'example_key':first['asset_key'],
   'example_origin_m':','.join(first[k] for k in ['x_m','y_m','z_m']),'brief':brief})
with (source/'ranked-briefs.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=list(chosen[0]));w.writeheader();w.writerows(chosen)
far=[q for q in rows if q['district']=='hanging-village' and q['selected_forms']=='0']
with (source/'hanging-village-fixed-far.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(far)
