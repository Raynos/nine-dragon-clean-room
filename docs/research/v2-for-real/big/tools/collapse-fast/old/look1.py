import core, game_city, film, numpy as np
b=game_city.city('mega'); c=core.City(b.d); r=core.Run(c,log=lambda s:None,max_rounds=1).go()
sh=np.isin(c.kinds,['shell'])[c.pc]&np.array([p['id'][0]=='m' for p in c.pieces])[c.pc]; street=~sh&~c.isground
print('street extent',c.pos[street].min(0),c.pos[street].max(0))
only=street|(sh&(c.pos[:,2]<-20)&(np.abs(c.pos[:,0])<140))
film.still(r,'out/g1.jpg','natural',(1280,800),['the present decks, near side cut away'],only=street,eye=(60,330,190),look=(-10,232,0),fov=50)
film.still(r,'out/g2.jpg','natural',(1280,800),['mass behind'],only=only,eye=(60,330,190),look=(-10,232,0),fov=50)
film.still(r,'out/g3.jpg','load',(1280,800),['load'],only=street,eye=(-30,215,110),look=(-30,215,0),fov=50)
film.still(r,'out/g4.jpg','natural',(1280,800),['whole present mass'],eye=(700,700,700),look=(60,180,-45),fov=45)
film.sheet(['out/g1.jpg','out/g2.jpg','out/g3.jpg','out/g4.jpg'],'out/g.jpg')
