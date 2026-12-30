from pathlib import Path
import hashlib,re,json
P=Path(__file__).parent
files=['stock.wgsl','phase80.wgsl','phase80-uniform-tag.wgsl','relief-basic.wgsl','relief-procedural.wgsl']
out=[]
for name in files:
 s=(P/name).read_text();stack=[];brace=0;der=[];tag=[]
 for i,l in enumerate(s.splitlines(),1):
  # Three generated if (condition) { and } else { line structure.
  opens=l.count('{');closes=l.count('}')
  if re.search(r'\b(?:fwidth|dpdx|dpdy|textureSample)\s*\(',l):
   item={'line':i,'braceDepth':brace,'ifAncestors':[x['condition'] for x in stack if x['kind']=='if'],'ops':re.findall(r'\b(?:fwidth|dpdx|dpdy|textureSample)\s*(?=\()',l)}
   der.append(item)
   if 'nodeConst78' in item['ifAncestors']:tag.append(item)
  if re.match(r'^\s*}\s*else\s*{',l):
   # retag the branch condition if this was a prior if at the same depth
   if stack and stack[-1]['depth']==brace and stack[-1]['kind']=='if':
    stack[-1]['condition']='ELSE '+stack[-1]['condition'];continue
  for _ in range(closes):
   while stack and stack[-1]['depth']>=brace:stack.pop()
   brace-=1
  for _ in range(opens):
   brace+=1
   m=re.match(r'^\s*if \( (.+) \) \{',l)
   if m:stack.append({'kind':'if','depth':brace,'condition':m.group(1),'line':i})
 def metrics(v):
  return {'lines':len(v),'operatorOccurrences':sum(len(x['ops']) for x in v),'fwidth':sum(x['ops'].count('fwidth') for x in v),'dpdx':sum(x['ops'].count('dpdx') for x in v),'dpdy':sum(x['ops'].count('dpdy') for x in v),'textureSampleImplicit':sum(x['ops'].count('textureSample') for x in v)}
 out.append({'file':name,'sha256':hashlib.sha256(s.encode()).hexdigest(),'lines':s.count('\n')+1,'derivativeDiagnosticDisabled':'diagnostic( off, derivative_uniformity );' in s,'allDerivativeCalls':metrics(der),'insideEmittedIf':metrics([x for x in der if x['ifAncestors']]),'insidePhase80ReliefTagPositive':metrics(tag),'phase80ReliefTagPositiveRepresentativeCalls':tag[:20]})
(P/'shader-branch-audit.json').write_text(json.dumps({'scope':'Actual Three r187 CPU WGSLNodeBuilder with exact source Vite transform, stock vs phase80. Offline mesh/no lights, dummy texture canvas, no GPU or render; not byte-identical full BatchedMesh/PBR capture shader, but exact material graph and evidence of emitted derivative/texture sampling in conditional branches. Diagnostic suppression observed; static branch ancestry does not prove dynamic divergence or GPU cause.', 'cases':out},indent=2)+'\n')
for x in out:print({k:v for k,v in x.items() if k!='phase80ReliefTagPositiveRepresentativeCalls'})
