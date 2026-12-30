"""Visually inspect unpromoted actual raw experiment. Does not claim complete controls."""
import pathlib,json,sys
from PIL import Image,ImageDraw,ImageFont
D=pathlib.Path(sys.argv[1]);R=json.loads((D/'partial-raw-source-containment.json').read_text()); i=R['compared']['noop__candidate']['total']; inc=R['compared']['h19__candidate']['total']
im=Image.new('RGB',(1980,760),(19,28,35));dr=ImageDraw.Draw(im);font='/usr/share/fonts/truetype/dejavu/DejaVuSans';f=ImageFont.truetype(font+'.ttf',24);bold=ImageFont.truetype(font+'-Bold.ttf',30)
dr.text((18,12),'NINE DRAGON / SQUARE FROM ABOVE — CURRENT NATIVE FAR MATERIAL',font=bold,fill='white')
dr.text((18,52),'111 existing exact source owners | 64 native FAR cells | 344,564 original triangles | NOT gameplay',font=f,fill='#b4c8d9')
for j,(t,name) in enumerate([('stock-a','01 ORIGINAL STOCK'),('candidate','02 H20 STOREY-ALIGNED MATERIAL CANDIDATE — HOLD')]):
 x=18+j*978;dr.text((x,87),name,font=f,fill='white');im.paste(Image.open(D/(t+'.png')).convert('RGB'),(x,119))
dr.text((18,726),f'H20 vs no-op: {i["atLeast8"]:,} significant pixels | H20 vs H19: {inc["atLeast8"]:,} | strict source replay HOLD; no promotion',font=f,fill='#e5ae84')
im.save(D/'source-macro-raw-hold.jpg',quality=93)
