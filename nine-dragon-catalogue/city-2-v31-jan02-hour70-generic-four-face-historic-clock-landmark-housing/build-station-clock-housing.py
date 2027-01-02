from pathlib import Path
from fixture_common import Mesh,mat
import json,math,numpy as np
D=Path(__file__).resolve().parent;O=D/'models';O.mkdir(exist_ok=True)
mat('slate_mineral_plinth',[.31,.33,.29],'ceramic',.83)
mat('deep_oxide_lacquer',[.34,.105,.071],'wood',.54)
mat('warm_red_enamel',[.42,.155,.079],'enamel',.48)
mat('antique_dark_brass',[.43,.27,.105],'metal',.53,.63)
mat('worn_gilt_cornice',[.61,.41,.165],'metal',.40,.62)
mat('patinated_dark_iron',[.19,.27,.23],'metal',.47,.6)
mat('smoked_brown_oak',[.27,.175,.10],'wood',.64)
q=Mesh();components=[]
def b(m,lo,hi,be=.014):
 q.box(m,lo,hi,be);components.append({'material':m,'region':'box','minimum':list(lo),'maximum':list(hi)})
def square(m,w,a,b0,be=.014):b(m,[-w,a,-w],[w,b0,w],be)
# Monumental stone footing and bronze shoe: source-neutral closed, disjoint body.
square('slate_mineral_plinth',1.64,.004,.115,.024)
square('patinated_dark_iron',1.61,.117,.155,.011)
square('slate_mineral_plinth',1.63,.157,.296,.023)
# Twelve-faceted pillar itself carries a turned foot, column taper, and small recessed ring
# features within an architectural envelope; no separate dial geometry.
shaft=[(.301,.248),(.326,.261),(.36,.261),(.39,.236),(.47,.233),(.50,.255),(.53,.255),(.57,.232),(.63,.232),(1.10,.227),(1.14,.252),(1.19,.252),(1.23,.225),(3.3,.225),(3.34,.247),(3.39,.247),(3.43,.225),(4.48,.225),(4.52,.256),(4.57,.256),(4.61,.241),(4.83,.241),(4.87,.255),(4.895,.255)]
q.lathe('patinated_dark_iron',0,0,shaft,N=12);components.append({'material':'patinated_dark_iron','region':'shaft','minimum':[-.261,.301,-.261],'maximum':[.261,4.895,.261]})
# Projecting lower capital supporting all four clock faces; original existing dial assets excluded.
square('antique_dark_brass',1.24,4.903,4.953,.013)
square('warm_red_enamel',1.27,4.955,5.006,.017)
square('worn_gilt_cornice',1.24,5.008,5.098,.019)
# Four face housings are separate disjoint interlocking solid volumes.
square('smoked_brown_oak',1.075,5.112,7.787,.016)
for d in (-1,1):
 a,c=(1.08,1.115)if d>0 else(-1.115,-1.08)
 b('deep_oxide_lacquer',[-1.075,5.118,a],[1.075,7.782,c],.008)
 b('deep_oxide_lacquer',[a,5.118,-1.075],[c,7.782,1.075],.008)
# The outside corners form aged bronze vertical stiles; the dial face is still independent.
for x in (-1,1):
 for z in (-1,1):
  X=sorted([x*1.078,x*1.112]);Z=sorted([z*1.078,z*1.112]);b('antique_dark_brass',[X[0],5.131,Z[0]],[X[1],7.769,Z[1]],.007)
# Upper cornice in three stepped bands not oversized or clipped.
square('antique_dark_brass',1.35,7.803,7.866,.019)
square('warm_red_enamel',1.37,7.868,7.934,.021)
square('worn_gilt_cornice',1.35,7.936,8.047,.022)
for i,a in enumerate(components):
 for c in components[i+1:]:
  hi=np.minimum(a['maximum'],c['maximum']);lo=np.maximum(a['minimum'],c['minimum']);assert (hi-lo<=1e-8).any(),(a,c)
name='monumental-four-face-station-clock-pole-and-case'
m=q.export(O/(name+'.glb'),'Monumental four-face station timepiece housing and pole, stone footing and stacked metal cornices. Independent opaque shell; dials excluded.');m.update(designFamily=name,closedDisjointComponents=len(components))
(D/'generic-model-manifest.json').write_text(json.dumps({'scope':'One independently modelled static full monumental clock support and housing. No source data, dial art or placement.','models':[m]},indent=2)+'\n')
(D/'component-envelopes.json').write_text(json.dumps({'scope':'Independent local disjoint author component reserved bounds','components':components},indent=2)+'\n')
print(m)
