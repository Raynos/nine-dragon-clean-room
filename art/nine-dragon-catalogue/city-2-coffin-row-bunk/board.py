from PIL import Image,ImageDraw,ImageFont
F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s)
can=Image.new('RGB',(1440,1060),(25,30,31));d=ImageDraw.Draw(can)
d.text((25,18),'COFFIN ROW / UPPER ROAD',fill='#eee7dd',font=F(37))
d.text((26,67),'Rack 45 · middle row, right cell · isolated models from the game atlas, not gameplay',fill='#c8c1b3',font=F(20))
for i,(a,title) in enumerate([('stock','STOCK: 378 TRIANGLES'),('trial','TRIAL: 982 TRIANGLES')]):
    x=720*i
    d.text((x+25,104),title,fill='#d7c09c',font=F(19))
    for j in range(2):can.paste(Image.open(f'{a}-{j}.png').convert('RGB'),(x,135+j*440))
d.text((26,1026),'Same fixture and cameras. Trial rounds the pleats, adds a stitched hem and recesses the existing wood sill.',fill='#d5cab8',font=F(18))
can.save('matched.webp',quality=91)
