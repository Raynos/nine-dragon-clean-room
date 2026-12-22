def sub(p,*prs):
    s=open(p).read()
    for a,b in prs:
        n=s.count(a)
        if n==0: print('NOT FOUND in',p,':',a[:90])
        s=s.replace(a,b)
    open(p,'w').write(s)
