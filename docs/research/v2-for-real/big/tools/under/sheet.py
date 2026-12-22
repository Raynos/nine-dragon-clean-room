import sys
from PIL import Image
ks=sys.argv[2:]; im=[Image.open(k+'.jpg') for k in ks]; h=max(i.height for i in im); n=2 if len(im)>1 else 1; W=im[0].width; o=Image.new('RGB',(W*n,h*((len(im)+n-1)//n)))
for i,q in enumerate(im): o.paste(q,((i%n)*W,(i//n)*h))
o.save(sys.argv[1],quality=88)
