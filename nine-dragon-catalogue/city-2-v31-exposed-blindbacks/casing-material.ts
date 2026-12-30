// Source group1443, exact registered blind-back surfaces only. No production
// shader patch in this art candidate. The Integrator must resolve stable source
// piece + active row + cell + exact center/half/paint id and native face. Never
// infer this scope from paint80 globally or from obsolete source row indices.
// Apply the opaque wall toning before existing source masks; preserve window
// identity, shutters, balcony, glass, rails, lamps, authored source collisions.
// The following CPU material treatment is a stylized review proxy, not the
// production shader's derivative blend.
export function opaqueBandTone(y:number,across:number,stablePiece:number,base: readonly number[]):number[]{
 const phase=((y-177.2)%11.2+11.2)%11.2;
 const seam=phase<.26||phase>10.94, belt=phase<.82||phase>10.38;
 const seamV=across<.07||across>.93;
 const palette=[[.30,.22,.14],[.14,.23,.21],[.30,.24,.17],[.29,.17,.11]];
 const color=palette[stablePiece%4], amount=seam?.85:belt?.72:seamV?.64:.44;
 return base.map((b,i)=>Math.min(.95,Math.max(.004,(b*(1-amount)+color[i]*amount)*(seam?.45:belt?.65:seamV?.68:1.08))));
}
