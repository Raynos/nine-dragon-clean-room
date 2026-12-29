// The spare gear at the other end of a public shift. +z faces the visitor.
// Feet and hinges are built in metres. A tied-on patch never erases the old damage.
import { P, type Paint, type Shape } from '../../look/hall/paints';
import type { Props } from '../stories/props';
import type { StreetResult } from '../street-life';
import type { Make } from './return-work';
import type { PublicCause } from './sites';
import { bronze, blue, chalk, cream, jade, ochre, red, steel, bench, type Move } from './bench';
import type { VisitTool } from './carried';
import { lining, register, spool } from './service-work';

// A cord crosses each side of the splice before the keeper winds the next turn.
function binding(s: Shape, x: number, y: number, z: number, ink: Paint) {
  for (let i=-1;i<=1;i++) s.tube([[x-.029,y+i*.031,z],[x+.029,y+.018+i*.031,z]],.009,ink,5,true);
}
function knot(s: Shape,x:number,y:number,z:number,ink: Paint) {
  for (const k of [-1,1]) s.tube([[x,y,z],[x+k*.044,y+.039,z],[x+k*.09,y+.028,z],
    [x+k*.074,y+.001,z+.01],[x,y-.015,z+.007],[x-k*.051,y-.098,z+.026]],.013,ink,6,true);
  s.tube([[x,y-.022,z],[x,y+.025,z]],.025,ink,6,true);
}

function bedding(make: Make, result: StreetResult, fixed: boolean, rope: boolean): Move {
  const rack = result==='left', boards = result==='lost';
  make(s => {
    bench(s,.49,.355,rope?jade:P.red);
    if (boards) {
      for (let j=0;j<3;j++) {
        const y=.49+j*.156;
        s.box([-.31,y,-.066],[.31,y+.149,.014],j===1?P.red:P.wood,{bevel:.006});
        for(const k of [-1,1]) s.tube([[k*.266,y+.072,.011],[k*.266,y+.072,.02]],.014,steel,6,true);
      }
      for(const k of [-1,1]) s.box([k*.298-.016,.48,-.113],[k*.298+.016,.964,-.065],P.planks);
      // Both chalk digits stay legible after the boards have been returned.
      s.tube([[-.164,.843,.026],[-.041,.843,.026],[-.117,.606,.026]],.012,chalk,6);
      s.tube([[.017,.836,.026],[.126,.843,.026],[.14,.745,.026],[.032,.687,.026],[.023,.605,.026],[.17,.618,.026]],.012,chalk,6);
    } else if (rack) {
      s.tube([[-.265,.49,0],[-.265,1.144,0],[.23,1.144,0]],.027,P.wood,6,true);
      s.tube([[-.265,.892,0],[-.075,1.142,0]],.019,bronze,6);
      if (fixed) s.box([-.253,.49,-.159],[.32,.607,.157],blue,{bevel:.028});
    } else {
      for (let i=0;i<2;i++) s.box([-.29,.49+i*.118,-.169],[.298,.607+i*.118,.172],i?cream:blue,{bevel:.029});
      s.box([-.207,.727,-.133],[.216,.827,.115],chalk,{bevel:.031});
      s.tube([[0,.791,.103],[0,.791,.184]],.011,bronze,6);
      for (const x of [-.159,.159]) s.tube([[x,.493,-.173],[x,.836,-.141],[x,.836,.125],[x,.50,.183]],.017,red,6);
    }
    if (rope) s.tube([[-.228,.509,.178],[-.209,.336,.22],[-.151,.29,.201],[-.09,.478,.184]],.018,cream,6);
  });
  if(rack) {
    const cage=make(s=>{
      s.tube([[0,0,0],[0,-.095,0]],.014,bronze,6);
      for (const y of [-.41,-.186]) s.tube([[0,y,0],[0,y+.032,0]],.144,red,11,true);
      for(let i=0;i<9;i++) {
        const a=2*Math.PI*i/9,x=.138*Math.cos(a),z=.138*Math.sin(a);
        s.tube([[x,-.395,z],[x,-.158,z],[0,-.091,0]],.007,bronze,5);
      }
      s.tube([[-.134,-.309,0],[.134,-.309,0]],.009,cream,5);
      if(fixed) knot(s,0,-.158,.135,blue);
    },[.057,1.144,0]);
    return (t,h)=>{cage.rotation.z=.061*Math.sin(t*2.7)+.19*h;};
  }
  const key=make(s=>{
    s.tube([[0,0,0],[0,-.062,0]],.011,cream,5);
    s.tube([[0,-.051,0],[0,-.051,.017]],.041,bronze,8,true);
    s.box([-.011,-.193,.003],[.011,-.068,.016],bronze);
    for(const y of [-.191,-.157]) s.box([0,y,.004],[.044,y+.016,.016],bronze);
    if (fixed || !boards) knot(s,0,0,0,fixed?blue:red);
  },[boards ? .207 : 0,boards ? .933 : .791,boards ? .023 : .184]);
  return (t,h)=>{key.rotation.z=.039*Math.sin(t*2.45)+.49*h;};
}

function water(make: Make, result: StreetResult, fixed: boolean): Move {
  const lock = result==='lost', only=result==='left' && !fixed;
  make(s=>{
    bench(s,.355,.364,blue);
    for(const x of [-.302,.302]) s.box([x-.027,.351,-.048],[x+.027,1.022,.009],P.red);
    if(lock) {
      s.tube([[-.047,.87,.044],[-.047,.972,.044],[.047,.972,.044],[.047,fixed ? .942 : .868,.044]],.013,steel,6,true);
      s.box([-.082,.787,.021],[.077,.893,.069],bronze,{bevel:.01});
      s.box([-.013,.816,.067],[.007,.863,.073],P.black);
      if(fixed) binding(s,.043,.901,.076,red);
    } else if (result==='left') {
      s.box([-.068,.36,.121],[.067,.708,.158],steel);
      for(const x of [-.026,.021]) s.tube([[x,.446,.165],[x,.635,.165]],.009,fixed?cream:chalk,5);
    }
    if(result==='won') knot(s,0,.965,.053,red);
  });
  const yoke=make(s=>{
    s.box([-.361,-.027,-.041],[.361,.031,.02],P.wood,{bevel:.011});
    for(const k of (only?[-1]:[-1,1])) {
      const x=k*.171, body=k<0?red:fixed?jade:blue;
      s.tube([[x,-.472,0],[x,-.255,0]],.122,body,12,true);
      for(const y of [-.479,-.277]) s.tube([[x,y,0],[x,y+.025,0]],.13,steel,10,true);
      s.tube([[x,-.252,0],[x,-.248,0]],.112,lock&&!fixed?P.black:{...jade,wet:1},10,true);
      s.tube([[x-.12,-.27,0],[x,-.092,0],[x+.12,-.27,0]],.01,bronze,6);
      s.tube([[x,-.096,0],[x,.036,-.024],[x,.036,.035],[x,-.087,0]],.013,k===1?cream:ochre,5);
      if (fixed && k===1) binding(s,x,-.372,.119,cream);
    }
  },[0,.982,0]);
  return (t,h)=>{yoke.rotation.z=(only ? .172 : .012)+.018*Math.sin(t*2.12)+(lock?-.197 : .154)*h;};
}

function luggage(make: Make, result: StreetResult, fixed: boolean): Move {
  const cases=result==='lost';
  make(s=>{
    bench(s,.393,.327,ochre);
    if(cases) {
      for(let j=0;j<2;j++) s.at([j*.06-.044,.392+j*.197,0],j? -9:5,()=>{
        s.box([-.221,0,-.129],[.221,.197,.13],j?P.red:blue,{bevel:.02});
        for(const x of [-.139,.139]) s.box([x-.019,.003,-.137],[x+.019,.198,.135],bronze);
        s.tube([[-.059,.089,.133],[-.057,.104,.17],[.059,.104,.17],[.059,.089,.133]],.013,P.wood,6);
      });
      if(fixed) s.tube([[-.254,.437,.077],[-.254,.437,.181],[.254,.437,.181],[.254,.437,.077]],.01,bronze,5,true);
      if(fixed) for(let i=0;i<6;i++) s.box([-.242+i*.08,.397,.186],[-.183+i*.08,.483,.194],i%2?cream:jade);
    } else {
      for(const x of [-.147,.147]) {
        s.box([x-.023,.39,-.055],[x+.023,1.151,-.008],P.wood);
        if(fixed) binding(s,x,.719,.001,red);
      }
      for(let i=0;i<5;i++) if(i!==2||fixed) s.tube([[-.147,.48+.149*i,-.027],[.147,.48+.149*i,-.027]],.021,i===2?red:cream,7,true);
    }
  });
  const card=make(s=>{
    s.tube([[0,0,0],[0,-.087,.02]],.01,red,5,true);
    s.box([-.071,-.226,.012],[.076,-.069,.026],fixed?jade:cream,{bevel:.006});
    for(let j=0;j<(fixed?3:1);j++) s.box([-.046,-.113-.037*j,.026],[.019+j*.015,-.097-.037*j,.031],fixed?chalk:blue);
  },[cases ? .171 : .076,cases ? .786 : 1.075,cases ? .147:-.012]);
  return (t,h)=>{card.rotation.z=.071*Math.sin(3.1*t)+.51*h;};
}

function lamps(make: Make, result: StreetResult, fixed: boolean): Move {
  const dog=result==='won', burnt=result==='left';
  make(s=>{
    bench(s,.611,.351,red);
    s.box([-.318,.31,.161],[.318,.564,.19],blue,{bevel:.007});
    for(let i=0;i<(dog?4:burnt?0:2);i++) {
      const x=-.286+.106*i;
      s.tube([[x,.428,.201],[x+.027,.386,.2],[x+.083,.521,.201]],.011,chalk,6);
    }
    if (dog) for (const [x,y,r] of [[0,0,.046],[-.058,.054,.018],[-.015,.084,.019],[.028,.075,.018],[.061,.043,.016]] as const)
      s.tube([[.222+x,.409+y,.189],[.222+x,.409+y,.207]],r,cream,7,true);
    if (burnt) {
      s.box([-.293,.61,-.096],[.114,.641,.157],cream,{bevel:.01});
      for(let i=0;i<4;i++) {
        const x=i*.09-.233;
        s.tube([[x,.64,.031],[x,.746,.031]],.043,steel,7,true);
        s.tube([[x,.744,.031],[x-.015,.834-i*.008,.03]],.011,P.black,5,true);
      }
    }
    s.tube([[.288,.608,-.053],[.288,1.09,-.053],[.028,1.09,-.053]],.022,bronze,6,true);
    if(fixed) binding(s,.283,1.008,-.025,cream);
  });
  const lamp=make(s=>{
    s.tube([[0,0,0],[0,-.087,0]],.014,bronze,6);
    for(const y of [-.111,-.312]) s.tube([[0,y,0],[0,y+.038,0]],.11,P.red,9,true);
    s.tube([[0,-.275,0],[0,-.103,0]],.085,dog||fixed?ochre:steel,9,true);
    for(const k of [-1,1]) s.tube([[k*.095,-.27,0],[k*.095,-.107,0]],.009,bronze,5);
    if(!dog) s.tube([[-.045,-.243,.098],[.051,-.211,.099],[-.033,-.16,.097]],.009,fixed?cream:P.black,5);
    if(fixed) knot(s,0,-.085,.094,jade);
  },[burnt ? .162 : .039,1.088,-.053]);
  return (t,h)=>{lamp.rotation.z=(dog||fixed||burnt?0:-.31)+.054*Math.sin(3.7*t)+.315*h;};
}

function beam(make: Make, result: StreetResult, fixed: boolean): Move {
  const hooks=result==='lost', coils=result==='won';
  make(s=>{
    for(const x of [-.301,.301]) {
      s.box([x-.046,-.019,-.191],[x+.046,.082,.194],steel);
      s.box([x-.027,0,-.041],[x+.027,1.078,.021],P.wood);
      if (fixed) binding(s,x,.786,.023,red);
    }
    s.box([-.351,.212,-.044],[.351,.279,.023],P.planks);
    s.box([-.344,.984,-.056],[.344,1.059,.034],P.red);
    s.tube([[.231,1.021,.014],[.231,1.021,.123]],.011,bronze,6,true);
    if(coils) for(let i=0;i<7;i++) {
      const x=-.235+.078*i;
      s.tube([[x-.014,1.055,0],[x-.014,.587,.071],[x,.534,.065],[x+.024,.572,.063],
        [x+.024,1.067,0],[x-.017,1.062,0]],.018,red,6);
      s.tube([[x-.032,.747,.079],[x+.036,.747,.079]],.014,cream,5);
    }
    if(hooks) for(let i=0;i<4;i++) {
      const x=-.214+.14*i;
      s.tube([[x,1.035,.031],[x,.815,.031],[x+.038,.774,.04],[x+.078,.79,.051],[x+.08,.849,.059]],.015,bronze,6,true);
    }
    if(fixed||!coils&&!hooks) {
      const lean=fixed?0:.162;
      s.tube([[-.311,.588,-.012],[.314,.588-lean,-.012]],.047,fixed?jade:P.wood,4,true);
      if(fixed) knot(s,-.306,.578,.033,cream);
      if(!hooks) for(let i=0;i<8;i++) {
        const y=.602-(i+1)*lean/9;
        s.box([-.257+i*.069,y-.036,.03],[-.245+i*.069,y+.012,.039],cream);
      }
    }
  });
  const bob=make(s=>{
    s.tube([[0,0,0],[0,-.364,0]],.008,cream,5);
    s.tube([[0,-.414,0],[0,-.353,0]],.041,bronze,7,true);
    s.tube([[0,-.433,0],[0,-.41,0]],.022,bronze,7,true);
  },[.231,1.021,.108]);
  return(t,h)=>{bob.rotation.z=.033*Math.sin(3.46*t)-.315*h;};
}

function linings(make: Make, result: StreetResult, fixed: boolean): Move {
  const price=result==='lost', sold=result==='won';
  make(s=>{
    bench(s,.408,.34,jade);
    for(let i=0;i<2;i++) s.box([-.27,.41+i*.092,-.14],[.271,.501+i*.092,.11],i===1?red:blue,{bevel:.021});
    s.tube([[-.293,.403,-.03],[-.293,1.167,-.03],[.293,1.167,-.03],[.293,.403,-.03]],.023,bronze,6);
    if(price){
      s.box([-.209,.669,-.041],[.173,1.145,.021],cream,{bevel:.009});
      s.tube([[-.123,1.073,.023],[-.054,.802,.023],[.06,1.084,.023]],.024,blue,5);
    } else {
      s.box([-.141,.636,-.106],[.141,1.113,.014],sold?blue:jade,{bevel:.011});
      for(const k of [-1,1]) {
        s.tube([[0,1.16,0],[k*.186,1.073,.008],[k*.227,.763,.039]],.059,blue,7,true);
        s.tube([[0,.96,.013],[k*.09,1.126,.027]],.028,cream,4);
      }
      if(!sold) for(let i=0;i<5;i++){
        const x=-.093+.059*(i%3);
        s.box([x,.67+.049*i,.015],[x+.039,.693+.049*i,.023],fixed?jade:red);
      }
    }
    if(fixed) knot(s,.292,.828,-.007,cream);
  });
  const flap=make(s=>{
    if(price) {
      s.box([-.158,-.354,0],[.181,.032,.021],fixed?chalk:ochre,{bevel:.005});
      s.tube([[-.122,-.043,.024],[-.078,-.232,.024],[-.012,-.056,.024]],.011,blue,6);
      s.tube([[.037,-.07,.025],[.113,-.07,.025],[.129,-.236,.025],[.032,-.239,.025],[.037,-.07,.025]],.011,red,6);
      if(fixed) s.tube([[.003,-.272,.034],[.153,-.042,.034]],.01,blue,6);
    } else {
      s.box([-.086,-.323,0],[.086,.023,.017],sold?blue:cream);
      s.box([-.09,-.32,.016],[.09,-.274,.03],sold?red:jade);
      if(sold) s.tube([[.051,-.293,.027],[.051,-.293,.045]],.021,bronze,8,true);
      else for(let i=0;i<5;i++) {
        const x=-.052+.033*(i%3);
        s.tube([[x,-.245+i*.048,.021],[x+.015,-.216+i*.048,.021]],.008,fixed?jade:red,5);
      }
    }
  },[price ? .041 : .061,price?1.072 : 1.021,price ? .024 : .034]);
  return(t,h)=>{flap.rotation.x=-.06-.035*Math.sin(3*t)-(price ? .83 : .61)*h;};
}

function mast(make: Make, result: StreetResult, fixed: boolean, checked: boolean): Move {
  const loose=result==='left', bare=result==='lost';
  make(s=>{
    s.box([-.278,-.012,-.179],[.276,.124,.181],steel,{bevel:.018});
    for(const k of [-1,1]) s.tube([[k*.212,.105,.03],[0,.414,.03]],.018,bronze,6);
    s.tube([[0,.098,0],[0,1.196,0]],.036,P.red,8,true);
    s.tube([[0,1.163,0],[0,1.199,0]],.05,bronze,8,true);
    if(loose) {
      s.tube([[0,.456,.037],[0,.456,.142]],.181,steel,12,true);
      s.tube([[0,.456,.141],[0,.456,.157]],.098,bronze,10,true);
      if(fixed) for(const k of [-1,1]) s.tube([[0,.899,.04],[k*.192,.418,.138],[0,.27,.072]],.017,cream,6);
    } else if(bare) for(const k of [-1,1])
      s.tube([[0,.756,.031],[k*.142,.671,.071],[k*.199,.49,.095]],.012,cream,5,true);
    else {
      s.box([-.07,.218,.034],[.07,.984,.071],cream,{bevel:.011});
      for(let i=0;i<3;i++) binding(s,0,.479+i*.174,.082,blue);
    }
    if(fixed) knot(s,0,.755,.037,red);
    if(checked) {
      s.tube([[0,.186,.028],[0,.186,.122]],.089,bronze,10,true);
      for (const k of [-1,1]) s.box([k*.037-.016,.134,.114],[k*.037+.016,.243,.141],jade);
      s.tube([[-.18,.121,.074],[-.144,.223,.11],[0,.22,.138]],.013,steel,6);
    }
  });
  const flag=make(s=>{
    if(loose||bare&&!fixed) {
      s.tube([[0,0,0],[.098,-.114,.02]],.011,cream,5);
      s.box([.057,-.271,.01],[.164,-.091,.026],loose?ochre:steel);
      binding(s,.111,-.167,.031,loose?blue:cream);
    } else {
      s.tube([[-.044,0,0],[.106,0,0]],.017,bronze,5,true);
      const ink=fixed?ochre:red;
      s.box([.022,-.147,-.011],[.209,.02,.014],ink);
      for (const k of [-1,1]) s.box([.201,-.101+k*.049,-.01],[.368,-.034+k*.049,.014],ink);
      s.box([.066,-.133,.014],[.099,.02,.023],chalk);
    }
  },[0,1.115,.023]);
  return(t,h)=>{flag.rotation.y=.39*Math.sin(3.67*t)+1.15*h;};
}

function nightWatch(make: Make, result: StreetResult, fixed: boolean, freight: boolean, spare: boolean): Move {
  const supper=result==='won', pairs=result==='lost';
  make(s=>{
    bench(s,.581,.351,freight?jade:ochre);
    if(supper) {
      for(const k of [-1,1]) {
        const x=k*.158;
        s.tube([[x,.582,0],[x,.663,0]],.078,cream,10,true);
        s.tube([[x,.661,0],[x,.725,0]],.129,cream,13,true);
        s.tube([[x,.722,0],[x,.729,0]],.108,{...ochre,wet:1},12,true);
        for(const n of [0,.027]) s.tube([[x-.124,.732,n-.024],[x+.139,.746,n+.083]],.007,red,5);
      }
    } else if(pairs) {
      s.box([-.283,.58,-.133],[.284,.937,.1],P.planks,{bevel:.022});
      for(const k of [-1,1]) {
        const x=k*.128;
        s.box([x-.047,.667,.102],[x+.047,.763,.11],cream,{bevel:.01});
        for(let i=0;i<4;i++) s.box([x-.048+.026*i,.738,.103],[x-.03+.026*i,.873-Math.abs(2-i)*.017,.111],cream);
        s.tube([[x,.723,.103],[x-k*.081,.782,.107]],.013,cream,5);
        s.tube([[k*.253,.645,.105],[k*.343,.732,.051],[k*.313,.884,-.017],[k*.247,.914,-.031]],.016,ochre,5);
      }
      if(fixed) for (const x of [-.212,.212]) s.tube([[x,.614,.118],[x,.948,.116],[x,.95,-.122]],.012,jade,5);
    } else {
      s.tube([[-.311,.581,.084],[-.311,.988,.084],[.311,.988,.084],[.311,.581,.084]],.017,bronze,6);
      for(let i=0;i<7;i++){
        const x=(i-3)*.082;
        s.tube([[x,.991,.084],[x,.886,.084]],.008,steel,5,true);
        if(fixed) {
          s.tube([[x,.726,.084],[x,.889,.084]],.033,i%2?ochre:red,7,true);
          s.tube([[x,.859,.084],[x,.888,.084]],.037,steel,7,true);
        } else s.box([x-.026,.797,.079],[x+.026,.892,.091],cream);
      }
    }
    s.tube([[0,.578,-.161],[0,1.066,-.161]],.018,steel,6);
    if(spare) {
      s.tube([[0,.822,-.167],[.139,.822,-.151]],.015,bronze,6);
      s.tube([[.136,.749,-.147],[.136,.943,-.147]],.031,chalk,8,true);
      s.tube([[.136,.903,-.147],[.136,.941,-.147]],.036,red,8,true);
      s.tube([[.136,.745,-.147],[.136,.788,-.147]],.036,bronze,8,true);
      s.tube([[.139,.786,-.111],[.139,.904,-.111]],.007,ochre,5,true);
    }
  });
  const reel=make(s=>{
    if(freight) {
      s.tube([[0,0,-.046],[0,0,.035]],.094,bronze,12,true);
      for(let j=0;j<6;j++) s.tube([[0,0,.036],[.081*Math.cos(j*1.047),.081*Math.sin(j*1.047),.036]],.009,blue,5);
      s.tube([[.071,0,.033],[.071,0,.094]],.012,red,6,true);
    } else {
      s.box([-.141,-.071,-.018],[.141,.059,.018],P.red,{bevel:.014});
      s.box([-.112,-.052,.018],[.116,.036,.023],cream);
      for(let i=0;i<3;i++) s.box([-.081+i*.05,-.046,.023],[-.062+i*.05,.026,.028],red);
    }
  },[0,1.072,-.161]);
  return (t,h)=>{reel.rotation.z=freight ? .061*Math.sin(t*2.7)+2.63*h : .032*Math.sin(t*2.43)+.323*h;};
}

export function keepsake(p: Props, id: PublicCause, result: StreetResult, fixed: boolean, freight: boolean, rope: boolean, tool?:VisitTool) {
  const make: Make = (draw,[x,y,z]=[0,0,0])=>{
    const g=p.add(draw,{x,y,z}); g.visible=true; return g;
  };
  const draw = (): Move => {
    if (tool==='register') return register(make);
    if (tool==='lining') return lining(make);
    if (tool==='spool') return spool(make);
    switch(id) {
      case 'on-the-cart': return bedding(make,result,fixed,rope);
      case 'one-tap': return water(make,result,fixed);
      case 'last-boat-up': return luggage(make,result,fixed);
      case 'lamp-line': return lamps(make,result,fixed);
      case 'the-knot': return beam(make,result,fixed);
      case 'payday': return linings(make,result,fixed);
      case 'runaway': return mast(make,result,fixed,tool==='brake');
      case 'blackout': return nightWatch(make,result,fixed,freight,tool==='fuse');
    }
  };
  const move=draw();
  let time=0, age=2;
  move(0,0);
  return {
    turn(){age=0;},
    tick(dt: number) {
      time+=dt; age+=dt;
      const hand=age<1.3?Math.sin(Math.PI*age/1.3):0;
      move(time,hand);
    },
  };
}
