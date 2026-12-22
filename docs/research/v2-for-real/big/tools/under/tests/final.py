import whole, nave, lid
H=dict(deck=6.,pier=3.6,along=8.5)
for cell in (5,3.4,2.5,2.):
    whole.use(cell)
    for k in (1,2): nave.tell(f'HALL deck 6, piers 3.6 every 8.5, blocks {cell}, x{k}',k=k,**H)
    if cell==2.: continue
    for who in ((1,6.5),(1,15.6),(0,6.5)):
        for k in (1,2): nave.tell(f'  pier {who} gone, blocks {cell}, x{k}',k=k,lose=[who],**H)
for cell in (4.,2.6):
    for k in (1,2): lid.tell(f'LID rib 4 x 3, rise 9, middle rib gone, blocks {cell}, x{k}',rib=(4.,3.),lose=1,cell=cell,k=k)
