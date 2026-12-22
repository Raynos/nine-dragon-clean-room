import nave, inspect
src=inspect.getsource(nave.model)
def use(cell): ns=dict(nave.__dict__); exec(src.replace('cell=[5,99,5]',f'cell=[{cell},99,{cell}]'),ns); nave.model=ns['model']
if __name__=='__main__':
    for d,p,al in ((5.,3.2,10.),(6.,3.2,10.),(5.,3.2,8.5),(6.,3.6,8.5)):
        for cell in (5,3.4,2.5):
            use(cell)
            for k in (1,2,3): nave.tell(f'WHOLE deck {d:.0f}, piers {p} every {al}, blocks {cell}, x{k}',deck=d,pier=p,along=al,k=k)
