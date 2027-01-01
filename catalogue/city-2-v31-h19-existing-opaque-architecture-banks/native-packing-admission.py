from pathlib import Path
import gzip,json
P=Path(__file__).parent
fits=json.load(gzip.open(P/'placements.json.gz'));data=json.load(gzip.open(P/'candidate-scene.json.gz'))
offsetV=offsetT=0;ad=[];held=[]
for r in fits:
 n=r['candidateVertices'];t=r['candidateTriangles']
 item={k:r[k] for k in ['group','piece','cell','center','half','rot','paint','nativeHash','candidateTriangles','candidateVertices']}
 item.update(positionScalarOffset=offsetV*3,indexScalarOffset=offsetT*3,linearColorScalarOffset=offsetV*4,triangleOffset=offsetT)
 ix=data['indices'][offsetT*3:(offsetT+t)*3];assert min(ix)>=offsetV and max(ix)<offsetV+n
 # Existing native concrete depends on high-bit interpolation for p.y/fwidth(high),
 # not merely opaque colour. Short 0.8m slabs are held until exact source height
 # phase is independently demonstrated; no false runtime candidate claim.
 if r['piece']=='23741':
  item['reason']='actual homes shell code16; retain stock until exact source concrete shell height/phase contract independently demonstrated';held.append(item)
 elif r['paint']['as']==38:
  item['reason']='code38 stock structural shading; retain stock until native material contract independently demonstrated';held.append(item)
 elif r['paint']['as']==16 and 2*r['half'][1]<1.2:
  item['reason']='short-code16 source concrete height phase; prospective native packing must preserve original high bit/height slope or remain stock'
  held.append(item)
 elif r['paint']['as'] in (16,18,19):
  item['reason']='provisional source opaque geometry range; exact original material source fields mandatory, native runtime validation not yet attempted'
  ad.append(item)
 else:raise ValueError(r['paint'])
 offsetV+=n;offsetT+=t
assert offsetV*3==len(data['positions']) and offsetT*3==len(data['indices'])
result={'source':'76438c94347052e73e1384f053cf29a1f3a42646','geometryOwners':len(fits),'provisionalNativePackingEligible':len(ad),'heldForNativePaintSemantics':len(held),'positions':offsetV,'triangles':offsetT,'scope':'Provisional typed-array ranges from exact current native source geometry. Native shader/renderer not changed. Code38 structural, homes shell code16 and short concrete code16 historical height-phase risk cases held; all other provisional candidates require separate material/GPU/runtime admission. No game integration.','admission':ad,'held':held}
(P/'native-packing-admission.json').write_text(json.dumps(result,indent=2)+'\n')
print({k:v for k,v in result.items() if k not in ['admission','held']})
