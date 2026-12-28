from PIL import Image,ImageDraw,ImageFont
F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s)
im=Image.new('RGB',(1440,1060),(23,26,32));d=ImageDraw.Draw(im)
d.text((25,18),'GOLD STREET / EXISTING REAR FAÇADES',fill='#f4ede1',font=F(34))
d.text((26,69),'Two existing walls seen from Hanging Village · geometry study only, not gameplay',fill='#cdc9bf',font=F(20))
for i,(a,title) in enumerate([('stock','01 / STOCK'),('trial','02 / RAISED JADE AND OCHRE DRIP COURSES')]):
 x=720*i
 d.text((x+25,105),title,fill='#e8c58e',font=F(18))
 for j in range(2):im.paste(Image.open(f'{a}-{j}.png').convert('RGB'),(x,135+j*450))
d.text((26,1036),'All 87 original windows retained. Two matched cameras; scan-mean color and simplified window material.',fill='#d7cbc0',font=F(16))
im.save('matched.webp',quality=92)
