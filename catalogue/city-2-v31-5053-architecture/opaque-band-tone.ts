// Review-only CPU art recipe, sourced by exact row+piece+cell+native face.
// Source native wall UV, not inferred from group/palette/own alone.
// This function MUST NOT be used on any aperture/fixture protected pixel.
// The production derivative mask, admission state and near/far handoff still need testing.
export function facadeOpaqueBand5053(y:number, across:number, base:readonly number[], signature:{piece:string,cell:string,row:number,face:number}, verified:ReadonlySet<string>, protectedPixel:boolean): readonly number[] {
 const key=[signature.piece,signature.cell,signature.row,signature.face].join('|');
 if(!verified.has(key)||protectedPixel||base.length!==3) return base;
 const phase=((y-191.8)%19.333+19.333)%19.333;
 const head=phase<1.5||phase>17.833, belt=phase>6.2&&phase<8.1, side=across<.18||across>.82,stripe=phase>12.5&&phase<16.5;
 let c=[.48,.34,.18];
 if(side)c=[.10,.22,.24]; if(stripe)c=[.26,.145,.075];if(belt)c=[.05,.105,.11];if(head)c=[.11,.13,.12];
 const amount=(head||belt) ? .96 : side ? .92 : .69;
 return base.map((v,i)=>Math.min(.95,Math.max(.004,v*(1-amount)+amount*c[i])));
}
