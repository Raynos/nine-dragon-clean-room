// White Wards group 4931, surface 80 material-only trial. This is a renderer integration contract,
// not an installed game shader. Render-only bit must be sourced from verified piece ID and the
// exact current coarse fragment; never infer it from paint 80 or global world coordinates alone.
// Call only for outward radial faces, identified in casing-material-addresses.json.gz.
// Evaluate on the opaque wall before glass, rim, existing shade, rails, shutters and lamps. The
// source paint bytes/owner/t.z, room lamp and existing facade routing remain unchanged.
// pY in world metres; a stable sector derived from original source radial angle, NOT fragment row.
export function casingTone(pY:number,sector:number,base:readonly number[]):number[]{
 const t=((pY+1.5)%9.129+9.129)%9.129;
 const belt=t<.68||t>8.66, seam=t<.18||t>8.97;
 const palettes=[[.65,.48,.26],[.12,.30,.26],[.16,.21,.31],[.48,.20,.095]];
 const color=palettes[((sector%4)+4)%4];
 const alpha=seam?.85:belt?.72:.58;
 const mix=base.map((b,i)=>b*(1-alpha)+color[i]*alpha);
 return mix.map(x=>Math.min(.9,Math.max(.005,x*(seam?.43:belt?.64:1.09))));
}
