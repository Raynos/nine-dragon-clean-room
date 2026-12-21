// In the two doorways off Covered Road. The gate and the chalk fish
// belong to the evacuation scene. Nothing crosses the plane of the gate,
// its two side tracks, or the open turn at the foot of the train ramp.
import { Geo, NX, NY, NZ, PX, PY, S, V3, xform } from './geo';
import { STREET, STREET_DOORS } from './street-plan';
import type { Look } from './index';
import type { KitChunk } from './kit';

const IRON=0x3d3c37, COPPER=0xa26d3d, RED=0x8c3625, CREAM=0xe7d2a1;
const PINE=0x3c6054, INK=0x212722, BRASS=0xd4a55c, SAFFRON=0xc1933c;
const both=[-1,1], front=NX|NY|NZ|PX|PY;

function chase(g:Geo, w:number, paint:number, slim:boolean){
  // The two low rub rails are polished by the passing handcarts.
  g.hex(IRON).surf(S.bareMetal).box(w,.21,.081,0,.204,.051,NZ);
  for(const y of [.374,.701]){
    g.hex(0x72452f).surf(S.timber).box(w,.107,.107,0,y,.086,NZ);
    g.hex(0xb29562).surf(S.bareMetal).box(w,.027,.021,0,y,.143,NZ);
  }
  for(const end of both){
    const x=(w*.5-.087)*end;
    g.hex(IRON).surf(S.bareMetal).box(.154,3.62,.11,x,1.875,.082,NZ);
    g.hex(paint).surf(S.paintedMetal).box(.08,3.58,.023,x,1.872,.144,NZ);
    for(let j=0;j<8;j++){
      const y=.193+j*.132;
      g.hex(j%2?SAFFRON:INK).box(.169,.128,.027,x,y,.169,NZ);
    }
    if(!slim) for(const y of [1.411,2.003,2.974])
      g.hex(0xbc9c68).surf(S.bareMetal).cyl(.024,.023,.016,6,x,y,.157,'z');
  }
  g.hex(paint).surf(S.paintedMetal).box(w-.21,.195,.047,0,3.434,.061,NZ);
  for(const y of [3.211,3.086]) {
    g.hex(y>3.16?IRON:COPPER).surf(S.bareMetal)
      .cyl(.032,.032,w-.11,6,-w*.5+.055,y,.109,'x',false);
  }
  for(let x=-w*.5+.354;x<w*.5-.2;x+=.95)
    g.hex(COPPER).box(.047,.291,.139,x,3.148,.082,NZ);
}

// The freight hatch is down. Timber shutters cover the lower glass,
// leaving a fanlight, a brass bell and the parcel slips outside.
function hatch(g:Geo,slim:boolean) {
  g.hex(IRON).surf(S.bareMetal).box(3.447,2.11,.057,0,1.927,.053,NZ);
  g.hex(PINE).surf(S.paintedMetal).box(3.308,2.031,.033,0,1.926,.087,NZ);
  g.hex(0x472f22).surf(S.timber).box(3.157,1.17,.026,0,1.618,.116,NZ);
  for(let j=0;j<10;j++){
    const u=(j-4.5)*.303;
    g.hex([0x794a2e,0x653e2b,0x744329][j%3]).box(.298,.893,.018,u,1.502,.139,NZ);
    g.color(1.26,.657,.274).surf(S.emissive).box(.268,.19,.023,u,2.077,.134,NZ);
  }
  g.hex(COPPER).surf(S.bareMetal).box(3.298,.059,.069,0,1.034,.138,NZ);
  for(const d of both) {
    g.hex(IRON).box(.069,.918,.028,d*.101,1.489,.163,NZ);
    g.hex(COPPER).box(.077,.115,.031,d*.102,1.47,.173,NZ);
    for(const y of [1.201,1.823])g.hex(IRON).box(.391,.063,.026,1.378*d,y,.155,NZ);
    if(!slim)for(let j=0;j<3;j++)
      g.hex(BRASS).box(.037,.049,.015,d*(1.264+j*.093),1.83,.175,NZ);
  }
  g.hex(INK).surf(S.bareMetal).box(.173,.068,.033,0,1.466,.172,NZ);
  g.hex(BRASS).surf(S.gold).cyl(.037,.043,.02,8,0,1.394,.174,'z');
  // Catch lamp and the bell box by the jamb.
  const x=1.875;
  g.hex(RED).surf(S.paintedMetal).box(.216,.695,.08,x,1.754,.081,NZ);
  g.hex(IRON).surf(S.bareMetal).cyl(.097,.097,.027,12,x,1.954,.12,'z');
  g.hex(COPPER).surf(S.gold).cyl(.089,.061,.042,12,x,1.954,.145,'z');
  g.hex(CREAM).box(.123,.101,.029,x,1.657,.131,NZ);
  g.hex(INK).box(.049,.037,.039,x,1.657,.153,NZ);
  g.hex(IRON).surf(S.bareMetal).box(2.787,.097,.137,0,3.004,.096,NZ);
  g.color(3.227,2.144,1.029).surf(S.emissive).box(2.591,.039,.044,0,2.941,.139,NZ);
  for(const u of [-1.171,-.507,.507,1.171])
    g.hex(IRON).surf(S.bareMetal).box(.052,.108,.033,u,2.983,.169,NZ);
}

function manifests(g:Geo,slim:boolean) {
  g.hex(0x374642).surf(S.paintedMetal).box(3.419,1.826,.068,0,1.94,.061,NZ);
  g.hex(0x64533d).surf(S.timber).box(3.298,1.668,.032,0,1.94,.107,NZ);
  for(const y of [1.164,1.782,2.393]){
    g.hex(IRON).surf(S.bareMetal).box(3.212,.156,.039,0,y,.159,NZ);
    g.hex(COPPER).box(3.248,.027,.036,0,y+.072,.174,NZ);
  }
  // Packets gathered under each lip. Gaps show which jobs have left.
  for(let j=0;j<3;j++)for(let i=0;i<10;i++){
    const k=i+10*j;
    if(k%5===2 || k===4 || k===13 || k===21)continue;
    const x=(i-4.5)*.307,y=1.207+j*.611,h=.29+.092*Math.sin(k*1.29);
    g.at(x,y,.136,0,0,.108*Math.sin(k*17.31));
    g.hex(k%4===0?0xb59a76:k%2?0xc9ab73:CREAM).surf(S.paper).box(.243,h,.018,0,h*.5,0,NZ);
    g.hex(k%3===0?RED:PINE).box(.131,.037,.011,-.014,h-.059,.014,front);
    if(!slim)for(let row=0;row<3;row++)
      g.hex(0x644426).box(.087+.039*(row===2?0:1),.011,.007,.007,h-.107-row*.031,.015,front);
    g.pop();
  }
  for(const sign of both) {
    g.hex(BRASS).surf(S.gold).box(.029,1.752,.094,sign*1.655,1.92,.128,NZ);
    g.hex(COPPER).surf(S.bareMetal).box(3.38,.035,.077,0,1.92+sign*.851,.115,NZ);
  }
  g.color(1.167,1.768,1.612).surf(S.emissive).box(2.453,.058,.041,0,2.78,.137,NZ);
}

function arrow(g:Geo,x:number,h:number,sign:number) {
  g.at(x,h,.143);
  g.hex(CREAM).surf(S.paintedMetal).box(.535,.087,.023,0,0,0,NZ);
  for(const t of both)g.at(.213*sign,.099*t,0,0,0,-t*sign*.803).box(.321,.086,.022).pop();
  g.pop();
}

function railway(g:Geo, slim:boolean) {
  // The same three small colour tablets continue toward the platform.
  g.hex(0x193e39).surf(S.paintedMetal).box(5.532,1.653,.07,0,1.955,.065,NZ);
  g.hex(BRASS).surf(S.gold).box(5.426,.039,.039,0,2.717,.113,NZ);
  for(let j=0;j<3;j++){
    const y=1.296+j*.137;
    g.hex([0x60a8a0,0xd2963a,0xb64e37][j]).surf(S.paintedMetal)
      .box(5.284,.08,.023,0,y,.115,NZ);
    for(let i=0;i<5;i++){
      const x=(i-2)*1.058;
      g.hex(0x1a3535).box(.153,.119,.021,x,y,.132,NZ);
      g.hex(i===1?0xecca86:CREAM).cyl(.045,.045,.018,8,x,y,.145,'z');
    }
  }
  for(const d of both) {
    arrow(g,d*2.092,2.128,-1);
    g.hex(IRON).surf(S.bareMetal).box(.128,1.96,.079,d*2.906,1.941,.064,NZ);
    g.color(.643,1.763,1.673).surf(S.emissive).box(.055,1.864,.031,d*2.906,1.943,.117,NZ);
    if(!slim) for(let j=0;j<4;j++)
      g.hex(COPPER).surf(S.bareMetal).box(.107,.029,.047,d*2.906,1.232+.464*j,.112,NZ);
  }
}

// Folded channels bolt the enamel names over each street entrance.
function heads(g:Geo,slim:boolean){
  for(const {x0,x1,z,id} of STREET_DOORS){
    const half=(x1-x0)/2-.112;
    g.at((x0+x1)/2,4.63,z,z===STREET.left?0:Math.PI);
    g.hex(IRON).surf(S.bareMetal).box(2*half,.973,.151,0,0,.077,NZ);
    g.hex(id==='s4'?RED:PINE).surf(S.paintedMetal).box(half*2-.061,.896,.031,0,0,.165,NZ);
    g.hex(COPPER).surf(S.bareMetal).box(2*half+.137,.057,.228,0,.511,.103,NZ);
    g.hex(IRON).box(half*2-.31,.065,.192,0,.568,.082,NZ);
    g.color(1.588,1.493,.944).surf(S.emissive).box(1.627,.032,.046,0,.474,.202,NZ);
    for(const d of both){
      const u=(half-.214)*d;
      g.hex(INK).surf(S.paintedMetal).box(.302,1.056,.054,u,0,.164,NZ);
      for(let j=0;j<5;j++) g.hex(j===2?BRASS:0x8e8572).box(.171,.057,.039,u,.139*(j-2),.199,NZ);
      if(!slim){
        for(const t of both)g.hex(BRASS).surf(S.gold).cyl(.033,.029,.026,6,u,.431*t,.195,'z');
        g.hex(IRON).surf(S.bareMetal).box(.084,.198,.217,(half-.647)*d,.507,.102,NZ);
      }
    }
    g.pop();
  }
}

export function gateMetal(g:Geo,slim:boolean) {
  const west=Math.PI/2, east=-west;
  heads(g,slim);
  g.at(-86,0,-35.514,west);
  chase(g,4.492,RED,slim);
  hatch(g,slim);
  g.pop();
  g.at(-80,0,-35.514,east);
  chase(g,4.492,RED,slim);
  manifests(g,slim);
  g.pop();
  g.at(-70,0,-19.96,west);
  chase(g,6.832,PINE,slim);
  railway(g,slim);
  g.pop();
  g.at(-66,0,-21.742,east);
  chase(g,2.841,PINE,slim);
  g.hex(0x345248).surf(S.paintedMetal).box(2.171,1.271,.049,0,2.143,.071,NZ);
  for(const h of [1.557,2.72])g.hex(BRASS).box(2.107,.031,.036,0,h,.11,NZ);
  for(const x of [-.607,.607])arrow(g,x,2.153,1);
  g.pop();
}

export function streetReturns(g:Geo,look:Look,chunk:KitChunk,Y:number){
  gateMetal(g,look.tier.name==='phone');
  look.sign(chunk,'carter',xform(-85.864,Y+2.562,-35.514,Math.PI/2),.634,{depth:.046,lamp:false});
  look.sign(chunk,'trains',xform(-69.866,Y+2.137,-19.96,Math.PI/2),.829,{depth:.049,lamp:false});
  look.lamp({x:-85.417,y:Y+2.895,z:-35.479,r:1,g:.702,b:.413,power:4.23,radius:3.96});
  look.lamp({x:-69.09,y:Y+2.64,z:-20.186,r:.486,g:.85,b:.86,power:6.43,radius:4.62});
}
