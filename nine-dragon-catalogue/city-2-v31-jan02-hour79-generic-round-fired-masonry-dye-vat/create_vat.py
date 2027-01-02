from vat_geometry import *
from pathlib import Path
D=Path(__file__).parent
r=generic_vat().export('round-fired-masonry-dye-vat-and-timber-collar')
(D/'manifest.json').write_text(json.dumps({'scope':'One independent closed complete low masonry work-vat design. Local source-free model, no characters, dynamic liquids, steam, runtime anchors or collision.','distinctDesignFamilies':1,'triangles':r['triangles'],'bytes':r['bytes'],'models':[r]},indent=2)+'\n')
(D/'pbr-material-repeat-validation.json').write_text(json.dumps(QA,indent=2)+'\n')
print(r)
