import type { Kite } from '../chapter/kite';
import './wind-print.css';

export class WindPrint {
  private readonly glass=document.createElement('aside');
  private status='';
  constructor(){
    this.glass.className='wind-print';
    this.glass.hidden=true;
    document.body.append(this.glass);
  }
  frame(view:ReturnType<Kite['finder']>){
    const on=!!view;
    if(on===this.glass.hidden){
      this.glass.hidden=!on;
      document.body.classList.toggle('finding-train',on);
    }
    if(!view)return;
    const {status,wind,line}=view, key=[status,wind,line].join('/');
    if(this.status===key)return;
    this.status=key;
    const reading=status==='trim'?'Match the reel · '+wind:
      status==='armed'?'Shutter armed':status==='ready'?'Train in frame':'Waiting for the train';
    this.glass.dataset.mode=status;
    this.glass.innerHTML='<div class="hood"><span>西市　/　Kite 02</span><b>'+reading+'</b></div>'+
      '<div class="crop"></div><span class="spool">Line · '+line+'</span>';
  }
}
