"""contact.py out.jpg in.jpg...: small pictures side by side on one sheet"""
import sys
from PIL import Image
f=sys.argv[2:]; c=2 if len(f)<5 else 3; w=1500//c; h=w*9//16; W=Image.new('RGB',(w*c,h*((len(f)+c-1)//c)))
for i,k in enumerate(f): W.paste(Image.open(k).convert('RGB').resize((w,h)),((i%c)*w,(i//c)*h))
W.save(sys.argv[1],quality=88)
