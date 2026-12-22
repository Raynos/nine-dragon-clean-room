"""Streets to be joined by a footbridge, by name; links.py looks for the place at every build. Found by walking the city without them. First the ways to the places of the missions, then those that bring the most streets to the start's ground. No bridge from one dead end to another.
STAIRS: a stair of its own (height one starts from, the higher street, the end of it to prefer)."""
MAIN=[                                                      # 4 m wide. Where the cross street of the main tower stops at the cliff on both sides, on to the wall stairs; and a way out of the start block far below
 ('rise.Ebowl2.0.1.street', 'land.cross E.top'),
 ('rise.Wbowl2.1.2.street', 'land.cross W.top'),
]
PAIRS=[
 ('d.spam3.0.7.deck', 'land.drum E-54.top'),            # the flooded hall (mission 4)
 ('land.gauge E-102.top', 'd.humm3.0.2.deck'),          # Hum Street, the cable galleries (5)
 ('d.slot6.2.0.road', 'rise.Earm0.1.2.street'),
 ('land.drum E-147.top', 'd.slot6.2.1.road'),
 ('rise.Earm0.0.2.street', 'd.spa0.6.3.street'),        # the baths' upper streets, 86 homes
 ('rise.Earm0.0.1.street', 'd.spa0.6.2.street'),
 ('rise.Earm0.0.0.st_l4p', 'd.spa0.6.1.street'),
 ('rise.Warm1.1.3.st_fin2', 'd.foum3.0.7.deck'),        # the foundry's top deck
 ('land.low W.top', 'd.courtup0.0.2.street'),           # and from its far end to the Upper Court, 72 homes
 ('d.courtup0.5.2.street', 'd.temn0.0.5.street'),       # from there on to the new temple row, 42 homes
 ('drum S-124', 'drum.out2.15.14.gallery'),             # the Drum's gallery, 2 m beside its bridge
 ('drum.out2.15.13.gallery', 'd.spr0.0.5.street'),      # and down to the lower row, 72 homes
 ('well W-150', 'well.out2.12.13.gallery'),             # the Well's gallery, 1.7 m beside its bridge
 ('well.out2.12.14.gallery', 'd.temb0.5.3.street'),     # and through the arch of the temple's lower row, 47 homes
 ('land.gauge E-35.top', 'd.humu2.2.1.deck'),           # Hum Street's first street, the rib at -35: from the wall stair to its end
 ('d.humu2.0.1.deck', 'd.humu1.1.1.deck'),              # and over the gap between its two halves
 ('land.drum S-28.top', 'd.spru0.0.3.deck'),            # the first of the hung decks under Sparrow Town, 5 m
 ('land.well W-108.top', 'd.foum0.0.2.deck'),           # the foundry's hung decks, 7 m
 ('land.gauge W-44.top', 'd.medyard0.deck'),            # the medicine yard over Coffin Row, 1.6 m
 ('rise.Egorge2.1.2.street', 'd.humu1.0.3.deck'),       # down 0.7 m to Hum Street's third street, 9 m
 ('rise.Warm0.0.1.street', 'd.fou0.1.1.street'),        # down 1.3 m to the foundry's lowest row, 11 m
 ('lantern.3.16', 'low W.0'),                           # ring 4 of the main tower to Low Road West, 11 m; the court and both temple rows hang on it
 ('land.low W.top', 'd.tem0.1.5.street'),               # from the road's far end to the lower temple row, 2 m
]
WIDTH={('rise.Warm1.1.3.st_fin2','d.foum3.0.7.deck'):(1.7,),     # not as wide as there is room: the two beams under the foundry's deck are near their limit
 ('d.courtup0.5.2.street','d.temn0.0.5.street'):(1.7,1.3), ('drum.out2.15.13.gallery','d.spr0.0.5.street'):(1.7,1.3), ('well W-150','well.out2.12.13.gallery'):(1.7,1.3), ('well.out2.12.14.gallery','d.temb0.5.3.street'):(1.3,)}
ARCH={('well.out2.12.14.gallery','d.temb0.5.3.street'):'d.temb0.5.3.arch'}
HALF={('land.low W.top','d.tem0.1.5.street'), ('lantern.3.16','low W.0'), ('rise.Warm0.0.1.street','d.fou0.1.1.street'), ('rise.Egorge2.1.2.street','d.humu1.0.3.deck'), ('land.gauge W-44.top','d.medyard0.deck'), ('land.well W-108.top','d.foum0.0.2.deck'), ('land.drum S-28.top','d.spru0.0.3.deck'), ('land.gauge E-35.top','d.humu2.2.1.deck'),('d.humu2.0.1.deck','d.humu1.1.1.deck'),
 ('land.low W.top','d.courtup0.0.2.street'),('d.courtup0.5.2.street','d.temn0.0.5.street'),('drum.out2.15.13.gallery','d.spr0.0.5.street'),('well W-150','well.out2.12.13.gallery'),('well.out2.12.14.gallery','d.temb0.5.3.street')}
FREE=HALF|{('drum S-124','drum.out2.15.14.gallery')}      # pairs whose rails hold on to the bridge alone
# which of its two streets a level bridge is bolted to (0 or 1), and what its far end does. Held at both ends it would be a strut between two houses that sway apart: up to 3,000 kN, three to five times what its bolts stand. 'loose': it lies on the other street. 'short': it stops 4 cm before it, because even its weight there is too much for the brackets of that row
HOLD={('land.low W.top','d.tem0.1.5.street'):(0,'loose'), ('land.gauge W-44.top','d.medyard0.deck'):(0,'loose'), ('land.well W-108.top','d.foum0.0.2.deck'):(0,'loose'), ('land.drum S-28.top','d.spru0.0.3.deck'):(0,'loose'), ('d.humu2.0.1.deck','d.humu1.1.1.deck'):(0,'loose'), ('land.low W.top','d.courtup0.0.2.street'):(1,'loose'), ('d.courtup0.5.2.street','d.temn0.0.5.street'):(0,'short'), ('well.out2.12.14.gallery','d.temb0.5.3.street'):(0,'loose')}
LOOSE={('rise.Warm1.1.3.st_fin2','d.foum3.0.7.deck')}     # bolted to its first street only. Its far end lies loose on the deck: held there too, wind would bend the feet of the deck's two beams (98% of what they stand)
STAIRS=[
 (145.05, 'u.gardenA.f1.0.0', (210.7, -113.3)),         # the ballroom (17), and with it the footbridge and the last lawn
 (145.05, 'u.staff.roof', None),                        # the changing room (7)
 (-186., 'd.pit.n', (-28.0, -113.0)),                    # the pump pit (11): from outside up to its wall
]
TUNNEL=False
GROUND=[                                                    # steps from the bare ground: the first of these decks where there is room
 [f'd.lid.deck{i}.3' for i in (3,2,1,0,4,8,9,10)],         # the Lid's own street, a metre above the river street: at its west end
 [f'd.lid.deck{i}.0' for i in (8,9,7,10,4,3,2,1)],        # and at its east end
]
