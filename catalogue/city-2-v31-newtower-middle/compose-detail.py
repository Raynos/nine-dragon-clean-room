import pathlib,json,sys,gzip
from PIL import Image,ImageDraw,ImageFont
P=pathlib.Path(sys.argv[1]);W=pathlib.Path(sys.argv[2]);reps=json.load(open(P/'representatives.json'));rs=json.load(gzip.open(P/'placements.json.gz'))
receipt=json.load(open(P/'fit-receipt.json'));nfaces=sum(x['changedFaces'] for x in receipt['designs'].values());pocketCount=sum(x['pockets'] for x in receipt['designs'].values());pocketArea=sum(x['pocketAreaM2'] for x in receipt['designs'].values())
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',19);title=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',31)
canvas=Image.new('RGB',(1820,1792),(17,24,35));d=ImageDraw.Draw(canvas)
d.text((22,22),'NEW TOWER / FIVE REAL MIDDLE-COURSE FACADE PROFILES',font=title,fill='#f1dfb4')
d.text((24,65),'Matched source plane (left) vs candidate relief (right)  •  same local dimensions  •  OFFLINE MODEL QA, NOT GAMEPLAY',font=font,fill='#c6d4df')
for i,r in enumerate(reps):
 a=next(q for q in rs if q['source']==r['source'] and q['design']==r['design'])
 x=20+(i%2)*902;y=113+(i//2)*544
 d.text((x+6,y),r['design'].replace('-',' ').upper()+f"  /  source {r['source']['piece']}",font=font,fill='#e6d3a8')
 im=Image.open(W/f'detail-pair-{i}.png').convert('RGB');im=im.resize((890,502),Image.Resampling.LANCZOS);canvas.paste(im,(x,y+32))
 d.text((x+12,y+43),'STOCK',font=font,fill='#cadbe3');d.text((x+465,y+43),'RELIEF',font=font,fill='#cadbe3')
 d.text((x+14,y+500),f"True pocket depth {a['maxInwardDepth']:.2f}m · {len(a['pockets'])} pockets · {r['triangles']} tri",font=font,fill='#e5d8bd')
d.text((934,1298),'FIVE GLBs  /  source 2700',font=title,fill='#e8d7ab')
d.text((934,1350),f'{nfaces} actual geometry faces',font=title,fill='#e8d7ab')
d.text((934,1412),f'{pocketCount} disjoint guarded pockets',font=title,fill='#e8d7ab')
d.text((934,1474),f'{pocketArea:.2f} m² opaque geometry footprint',font=font,fill='#c6d4df')
d.text((934,1518),'Window and lamp identity retained.',font=font,fill='#c6d4df')
d.text((20,1750),'Each view is an isolated representative model from the actual pinned source. No game integration, lighting or performance claim.',font=font,fill='#aebdc8')
canvas.save(P/'02-newtower-middle-profile-inspection.jpg',quality=91,optimize=True)
