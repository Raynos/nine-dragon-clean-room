"""One middle pier gone, at the real 10 m spacing. The deck is cut into blocks of different sizes and the hall is made longer,
to see whether the answer depends on how the model is cut up."""
import nave, inspect
src=inspect.getsource(nave.model)
for cell in (5,3.4,2.5):
    ns=dict(nave.__dict__); exec(src.replace('cell=[5,99,5]',f'cell=[{cell},99,{cell}]'),ns); nave.model=ns['model']
    for bays in (4,6):
        for who in ((1,6.5),(bays//2,6.5),(1,15.6),(0,6.5)):
            for k in (1,2): nave.tell(f'blocks {cell} m, {bays} bays, pier {who} gone, x{k}',deck=5.,along=10.,bays=bays,lose=[who],k=k)
