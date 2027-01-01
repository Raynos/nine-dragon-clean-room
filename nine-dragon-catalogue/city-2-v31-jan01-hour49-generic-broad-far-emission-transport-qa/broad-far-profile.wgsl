// Generic source-neutral math; caller proves actual role and preserves original stock.
fn dry_path_ratio(distance: f32, eye_y:f32, dir_y:f32)->f32 {
 if(distance<=45.0){return 1.0;}
 var old:f32=0.0;
 var next:f32=0.0;
 for(var i:u32=0u;i<16u;i++){
  let h=eye_y+dir_y*(45.0+(distance-45.0)*(f32(i)+0.5)/16.0);
  let a=max(0.0,h-120.0);
  old+=max(0.0006,0.004*exp(-a*log(2.0)/130.0));
  next+=max(0.00035,0.004*exp(-a*log(2.0)/42.0)*(1.0-0.50*smoothstep(85.0,180.0,h)));
 }
 return clamp(next/max(old,1e-9),0.32,1.0);
}
fn broad_far_exponent(distance:f32,eye_y:f32,dir_y:f32,amount:f32,peak:f32,eligible:bool)->f32 {
 if(!eligible || amount<=0.0 || distance<=170.0){return 1.0;}
 let w=smoothstep(170.0,240.0,distance)*clamp(amount,0.0,1.0)*(1.0-smoothstep(2.99,3.01,peak));
 return mix(1.0,dry_path_ratio(distance,eye_y,dir_y),w);
}
fn effective_transmission(base:f32,burn:f32)->f32 {
 return mix(base,sqrt(base),clamp(burn,0.0,1.0));
}
fn preserve_source_emission(stock:vec4f,original_output:vec3f,original_e:vec3f,air0:vec3f,air1:vec3f,t0:f32,t1:f32,eligible:bool,amount:f32)->vec4f {
 if(!eligible || amount<=0.0 || t0==t1){return stock;}
 let reflected=original_output-original_e;
 if(any(reflected<vec3f(0.0)) || any(original_e<vec3f(0.0))){return stock;}
 let delta=air1*(1.0-t1)+reflected*t1-air0*(1.0-t0)-reflected*t0;
 let candidate=stock.rgb+delta;
 if(any(candidate<vec3f(0.0))){return stock;}
 return vec4f(candidate,stock.a);
}
