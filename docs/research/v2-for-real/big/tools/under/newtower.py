"""Only the bones of the New Tower, for testing it on the Drum: quick.py '...,u.new*' city=newtower. Its lines are read from the upper city's own upper_g.py, so it is always their tower: feet, ring beam and steel slices, without the dressing."""
import os, re
HERE=os.path.dirname(os.path.abspath(__file__)); L=open(next(f for f in (HERE+'/upper_g.txt',HERE+'/../upper/upper_g.py') if os.path.exists(f))).read().split('\n'); body=L[next(i for i,l in enumerate(L) if l.startswith('def new_tower')):]; out=['from kit import *','import math, random']
for l in body:
    if l.startswith('    def kind'): break
    out.append(l.split('; c,s,yw=ring(45.,45.25')[0] if "add('beam',f'{g}.sill{i}'" in l else l)
steel=next(l for l in body if "pr=add('shell',f'{g}.{q}.{i}'" in l); steel=re.sub(r"mat=0 if kd.*?g=g","mat=9,col=cold,g=g",steel)
out+=['    for i in range(N):',"        pr=f'{g}.sill{i}'; n=crown(i)",'        for q in range(n):','            y0,y1=sill1+H*q,sill1+H*(q+1); c,s,yw=ring(24.,45.,y0,y1,i)',steel,"begin('upper')",'new_tower()']
exec('\n'.join(out),{})
