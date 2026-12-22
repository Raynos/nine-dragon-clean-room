import sys,time,spots,film
t=time.time(); film.film=lambda r,p,**k:(p,None); film.sheet=lambda *a,**k:None
spots.RAILS[:]=['ground','portals']; spots.rail(); print('%.0fs'%(time.time()-t)); spots.square(); print('%.0fs'%(time.time()-t))
