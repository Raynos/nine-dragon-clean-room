from patchlib import sub
sub('upper_f.py',("        elif r<weights[0]+weights[1] or narrow:\n","        elif narrow: lean(nm,k,j,a,c,rn,58.,off=3.3) if r<.88 else bare(k,j,a,c,rn)\n        elif r<weights[0]+weights[1]:\n"),
 ("def lean(name,k,j,s0,s1,rn,hmax,dep=11.5):","def lean(name,k,j,s0,s1,rn,hmax,dep=11.5,off=4.6):"),("edge(k,m,j-1)+4.6); f=on_wall","edge(k,m,j-1)+off); f=on_wall"))
