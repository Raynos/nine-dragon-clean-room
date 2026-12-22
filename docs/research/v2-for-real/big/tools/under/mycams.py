"""The under city's own views."""
import math
from cams import *
import cams
from ground import B,TOPS,FLOOR,LEAN
def front(k,s,y,dep=12.5): T=TOPS[k]; j=next((q for q,t in enumerate(T) if y<=t+.01),len(T)-1); lo=T[j-1] if j else FLOOR; return B[k].p(s,j)-(T[j]-lo)*LEAN-dep
def on(k,s,y,d,h=1.7): x,z=B[k].at(s,front(k,s,y+.6)+d); return (float(x),y+h,float(z))
RA=math.radians(132.8); rd=lambda u,v,y:(172.7+u*math.cos(RA)+v*math.sin(RA),y,38.9-u*math.sin(RA)+v*math.cos(RA))
W,E=16,9
J.update(coffin=((-44,-136,-172),(-84,-122,-112),78,'dusk',{},W,E), coffinup=((-60,-183.5,-150),(-80,-90,-96),84,'dusk',{},W,E),
 door=(rd(26,-11.5,-56.),rd(-8,-6,-50),80,'dusk',{},W,E), reddoor=(rd(4,-62,-44),rd(0,0,-40),66,'dusk',{},W,E),
 court=(on('W',1249,-139.4,-4.),on('W',1290,-139.4,1.,6),80,'dusk',{},W,E), last=(on('W',1188,-160,1.8),on('W',1216,-160,3.,3),84,'dusk',{},W,E),
 hearth=((-78,-183.6,-52),(-98,-172,-22),80,'dusk',{},W,E), switch=(on('E',1112,-186,-10),on('E',1084,-186,4.,14),80,'dusk',{},W,E),
 black=((-62,-236.5,128),(-66,-212,78),84,'dusk',{},W,E), quay=((-56.5,-184.2,-20),(-50,-172,-90),84,'dusk',{},W,E),
 sparrow=((101,-184,247),(116,-160,196),78,'dusk',{},W,E), kitchen=((-128,-20,34),(-160,14,-8),78,'dusk',{},W,E),
 market=((-29,-37.3,109),(6,-37.,109),84,'dusk',{},W,E), sump=((104,-183.4,128),(132,-172,150),88,'dusk',{},W,E),
 bowl=((60,-60,60),(170,-80,30),70,'dusk',{},W,E), nave=((900,-205,-60),(-53,-205,-60),30,'flat',dict(ortho=72,cut=-53,axis=0,haze=0),16,9),
 all=((60,-20,215),(-20,-120,-60),76,'dusk',{},W,E))
