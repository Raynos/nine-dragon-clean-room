#!/usr/bin/env python3
import csv,json,pathlib,sys
base,out=map(pathlib.Path,sys.argv[1:3])
rows=list(csv.DictReader(base.open()));assert len(rows)==100
# Only mark validated coverage that overlaps the stated commission; never mark whole commission complete.
# Paths are relative to nine-dragon-catalogue; integration gates apply to every linked candidate.
status={
1:('staged candidate; partial conditional fits','city-2-v31-new-tower-roofs; city-2-v31-new-tower-far-architecture','Native owner 2700 near-only rib/floor/crown restoration; 178 segments clear both native and stock painted masks, 640 conditional, not deployed. 170 Terrace raw samples and 37 Cube.'),
2:('staged candidate; live view unresolved','city-2-v31-current-vista-priority; city-2-v31-housing-1963; city-2-v31-new-tower-far-architecture; city-2-v31-round-tower-architecture','Exact housing register and current coarse ray recheck; multiple fitted shell kits; no live matched comparison.'),
3:('staged candidate; current source contexts only','city-2-v31-white-wards-exteriors; city-2-v31-drowned-market-exteriors; city-2-v31-well-tower-architecture','Native structural relief/large bands; White Wards housing cutaway is NOT the far casing view.'),
5:('staged candidate; aperture gates held','city-2-v31-housing-1963; city-2-v31-drowned-market-exteriors; city-2-v31-white-wards-exteriors','Existing worker trim fit, exact apertures and near structures respected; do not enable globally.'),
6:('staged candidate; actual silhouettes','city-2-v31-new-tower-roofs; city-2-v31-hanging-village-exterior; city-2-v31-round-tower-architecture; city-2-v31-new-tower-far-architecture','Existing roofs and authentic missing far crown; no new standalone skyline.'),
7:('staged render/material candidates; narrow gates','city-2-v31-facade-identity-audit; city-2-v31-night-market-identity; city-2-v31-white-wards-exteriors','32 seed bytes changed on two existing Night Market fragments; white casing material proxy only. No triangles added by identity patch.'),
8:('staged candidate; native fit','city-2-v31-hanging-village-exterior','27 real existing cliff houses, far/near representations checked offline.'),
9:('staged candidate; native span retained','city-2-v31-station-road-bridge; city-2-v31-black-streets-gorge','Solid-backed original bridge and gorge arches; not new layout or fake traversable cutouts.'),
10:('staged candidate; transport appearance only','city-2-v31-station-road-bridge; city-2-v31-engine-row-silhouettes','Existing span/engines; not full active train/cable integration.'),
12:('staged candidate; actual shells','city-2-v31-drowned-market-exteriors; city-2-v31-new-tower-far-architecture; city-2-v31-round-tower-architecture','Casing and native architecture kits, actual masks and current geometry proofs.'),
13:('staged candidate; mover authority required','city-2-v31-engine-row-silhouettes','Five original wind engines; far rotors restored offline, not active runtime.'),
15:('staged candidate; existing roofs','city-2-v31-new-tower-roofs; city-2-v31-round-tower-architecture','Nine existing source roof rows and existing crown components, no real gameplay validation.'),
17:('staged render-only candidate','city-2-v31-night-market-identity','Exact far owner seed and per-source span, preserve physical collider. Worker occupancy overrides not solved globally.'),
18:('source test passed; live handoff pending','city-2-v31-night-market-identity; city-2-v31-current-vista-priority','Current dirty hold, near hide and demolition behavior exercised. Live camera approach test still necessary.'),
21:('staged candidate; local block inspection','city-2-v31-drowned-market-exteriors; city-2-v31-housing-1963','Drowned 561 modules; actual local OBB sightline test, zero qualified fixed-camera sample hits.'),
25:('staged candidate; scene scale relief','city-2-v31-black-streets-gorge; city-2-v31-hanging-village-exterior','Actual suspended galleries and under-gorge fit, no gameplay integration.'),
27:('staged candidate; White Wards casing material trial','city-2-v31-white-wards-facades; city-2-v31-white-wards-exteriors','Current direct ray hits all blind-backs. Material-only candidate separately scoped 652 actual radial casing faces. Housing cutaway held out of far proof.'),
39:('staged candidate; original silhouettes','city-2-v31-engine-row-silhouettes','Five wind engine restoration model systems; no runtime moving state proof.'),
43:('staged candidate; select native structural rows','city-2-v31-well-tower-architecture; city-2-v31-round-tower-architecture','Existing casing, galleries, shaft structure and crowns; windows untouched.'),
44:('staged candidate; conditional mask fit','city-2-v31-new-tower-far-architecture','223 source near-only rows; 640 segments held from live rollout until packed/worker continuity.'),
45:('staged candidate; existing source fragments','city-2-v31-riverside-shells','50 actual waterfront shell fragments; neighboring apertures retained.'),
46:('staged candidate; scope partial','city-2-v31-riverside-shells; city-2-v31-black-streets-gorge','Current pier/gallery relief models on original source structures.'),
48:('staged candidate; offline native','city-2-v31-first-station-wheels','25 collision records and sampled transforms unchanged; no live integration.'),
49:('staged candidate; offline native','city-2-v31-hanging-village-exterior','Two real streets and 27 houses.'),
58:('staged candidate; nearby identity and bands','city-2-v31-white-wards-facades; city-2-v31-white-wards-exteriors','Structural casing vs worker housing separated; no global implementation.'),
95:('partial native art and audit','city-2-v31-housing-register; city-2-v31-current-vista-priority; city-2-v31-new-tower-roofs; city-2-v31-hanging-village-exterior','Current inventory and exact source maps; many still to model and review.'),
97:('fresh native ray audit; live matrix blocked','city-2-v31-current-vista-priority','12,960 native coarse fixed-camera rays and 14,054 projected address-camera pairs; no live GPU test.'),
99:('upstream comparison read; workload gate unresolved','city-2-v31-current-vista-priority','Updated upstream matched median boarding metrics, no measured callback improvement. Candidate performance unverified.'),
100:('revalidated native stock data; still requires visibility','city-2-v31-housing-register; city-2-v31-current-vista-priority','All 22 shards verified; 8,857 housing blocks, 186,708 closed views, current source group rank and aperture projection.'),
}
fields=list(rows[0])+['hour3_status','candidate_packages','hour3_evidence']
for row in rows:
 r=int(row['rank']);state,packages,evidence=status.get(r,('open; not yet addressed in these batches','','No verified current implementation for this commission.'))
 row.update(hour3_status=state,candidate_packages=packages,hour3_evidence=evidence)
with out.open('w') as f:
 w=csv.DictWriter(f,fieldnames=fields);w.writeheader();w.writerows(rows)
print('commission rows',len(rows),'partial or diagnostic updates',len(status),'production completed',0)
