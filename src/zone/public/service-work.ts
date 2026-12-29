import { P } from '../../look/hall/paints';
import { bronze, blue, chalk, cream, jade, ochre, red, steel, bench, type Move } from './bench';
import type { Make } from './return-work';

// The incident can close before this hero ever hears its alarm. These pieces
// show just the subsequent errand. No prow, win flag or paid price is inferred.
export function register(make:Make):Move {
  make(s=>{
    bench(s,.718,.319,blue);
    s.box([-.227,.718,-.161],[.227,.766,.16],jade,{bevel:.012});
    for(const k of [-1,1]) {
      const x=k*.107;
      s.box([x-.104,.764,-.147],[x+.103,.802,.147],cream);
      for(let j=0;j<6;j++) {
        const z=-.11+j*.043;
        s.box([x-.081,.802,z],[x+.061+(j%3)*.01,.805,z+.008],blue);
      }
    }
    s.tube([[0,.801,-.16],[0,.801,.166]],.012,bronze,6,true);
    s.tube([[-.266,.718,.127],[-.266,.826,.127]],.034,blue,8,true);
    s.tube([[-.266,.817,.127],[-.215,.985,.101]],.008,cream,5,true);
  });
  const leaf=make(s=>{
    s.box([.002,0,-.139],[.206,.008,.14],chalk);
    for(let i=0;i<6;i++) {
      const z=-.11+i*.043;
      s.box([.021,.008,z],[.144+.019*(i%3),.012,z+.009],blue);
      s.box([.176,.008,z],[.19,.013,z+.014],red);
      s.box([.033,-.003,z],[.123+.027*(i%2),0,z+.008],blue);
    }
  },[0,.806,0]);
  return (time,hand)=>{leaf.rotation.z=.062+.024*Math.sin(2*time)+2.21*hand;};
}

export function lining(make:Make):Move {
  make(s=>{
    bench(s,.464,.341,blue);
    s.tube([[-.283,.461,-.061],[-.283,1.186,-.061],[.283,1.186,-.061],[.283,.461,-.061]],.019,bronze,6);
    s.tube([[-.232,.997,-.06],[0,1.165,-.062],[.232,.997,-.06]],.022,P.wood,6);
    s.box([-.171,.571,-.077],[.171,1.108,-.022],blue,{bevel:.012});
    for(let i=0;i<6;i++) {
      const x=Math.sin(i*1.33)*.1;
      s.tube([[x,.626+.068*i,-.016],[x-.039,.653+.068*i,-.016]],.008,ochre,6);
    }
    const eye=.247;
    s.tube([[eye,.469,0],[eye,.62,0]],.046,red,9,true);
    for(const y of [.474,.613]) s.tube([[eye,y,0],[eye,y+.013,0]],.061,cream,8,true);
    s.tube([[eye,.58,0],[eye,.745,.019],[.172,.88,-.017]],.004,red,5);
  });
  const pattern=make(s=>{
    s.box([-.165,-.461,0],[.165,.025,.012],cream);
    for(let i=0;i<10;i++) {
      const x=Math.sin(i*.71)*.09,y=-.417+i*.041;
      s.tube([[x,y,.017],[x+.009,y+.023,.017]],.005,blue,6);
      s.tube([[x,y,-.004],[x+.009,y+.023,-.004]],.005,red,6);
    }
  },[0,1.024,-.009]);
  return(t,h)=>{pattern.rotation.x=-.056-.022*Math.sin(t*2.8)-.958*h;};
}

export function spool(make:Make):Move {
  make(s=>{
    bench(s,.567,.345,P.red);
    for(const x of [-.266,.266]) {
      s.tube([[x,.571,-.161],[x,.836,0],[x,.571,.161]],.029,steel,6);
      s.tube([[x,.836,0],[0,.836,0]],.026,bronze,7);
    }
    s.box([-.203,.569,.091],[.199,.603,.161],blue);
  });
  const roll=make(s=>{
    s.tube([[-.167,0,0],[.167,0,0]],.147,red,12,true);
    for(const x of [-.166,.166]) {
      s.tube([[x-.014,0,0],[x+.014,0,0]],.18,P.wood,12,true);
      for(let i=0;i<4;i++) {
        const u=i*Math.PI/2;
        s.tube([[x*1.1,0,0],[x*1.1,.152*Math.cos(u),.152*Math.sin(u)]],.012,bronze,5);
      }
    }
    for(const x of [-.099,.092]) s.tube([[x-.012,0,0],[x+.012,0,0]],.151,cream,12,true);
    s.box([-.046,-.113,.13],[.054,.027,.152],ochre);
    s.box([-.046,-.13,.129],[-.022,-.108,.152],ochre);
    s.box([.021,-.13,.129],[.054,-.108,.152],ochre);
  },[0,.836,0]);
  return(t,h)=>{roll.rotation.x=.028*Math.cos(t*2.1)+2.32*h;};
}
