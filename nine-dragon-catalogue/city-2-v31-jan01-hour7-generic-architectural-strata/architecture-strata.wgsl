// Original reusable procedural architectural material. Normalized surface coordinates.
// No scene binding, geometry, textures, engine source, catalogue records or camera data.
// Integrator should feed only opaque reflected radiance. Do not apply to emission,
// transmission, alpha, collision, or surfaces reserved by the scene author.
struct ArchitecturalStyle {
  wall_tint: vec3f,
  plinth_tint: vec3f,
  crown_tint: vec3f,
  roof_center: vec3f,
  roof_perimeter: vec3f,
  bay_count: f32,
  upper_band: f32,
  lower_band: f32,
  roof_border: f32,
  relief_strength: f32,
};

fn soft_bounded_band(v: f32, lo: f32, hi: f32, footprint: f32) -> f32 {
  let f = max(0.001, footprint);
  return smoothstep(lo - f, lo + f, v) * (1.0 - smoothstep(hi - f, hi + f, v));
}

// uv.x spans the existing façade from side to side, uv.y from base to top.
// footprint is the caller-computed conservative normalized projected pixel width.
fn architectural_wall_grade(uv: vec2f, footprint: vec2f, st: ArchitecturalStyle) -> vec3f {
  let q = clamp(uv, vec2f(0.0), vec2f(1.0));
  let f = clamp(footprint, vec2f(0.002), vec2f(2.0));
  let lower = clamp(st.lower_band, 0.08, 0.40);
  let upper = clamp(st.upper_band, 0.60, 0.94);
  let wt = clamp(st.wall_tint, vec3f(0.05), vec3f(3.0));
  let pt = clamp(st.plinth_tint, vec3f(0.05), vec3f(3.0));
  let ct = clamp(st.crown_tint, vec3f(0.05), vec3f(3.0));
  let p0 = 1.0 - smoothstep(lower - f.y, lower + f.y, q.y);
  let c0 = smoothstep(upper - f.y, upper + f.y, q.y);
  let overlap_norm = max(1.0, p0 + c0);
  let plinth = p0 / overlap_norm;
  let crown = c0 / overlap_norm;
  let middle = max(0.0, 1.0 - plinth - crown);
  let fine_y = 1.0 - smoothstep(0.05, 0.18, f.y);
  let reveal_base = soft_bounded_band(q.y, lower - 0.022, lower + 0.014, f.y) * fine_y;
  let reveal_crown = soft_bounded_band(q.y, upper - 0.038, upper + 0.012, f.y) * fine_y;
  let pitch = clamp(round(st.bay_count), 1.0, 12.0);
  let v = fract(q.x * pitch) - 0.5;
  let visible = 1.0 - smoothstep(0.15, 0.42, f.x * pitch);
  let inset = soft_bounded_band(v, -0.31, 0.15, f.x * pitch) * visible;
  let edge = smoothstep(0.31, 0.47, abs(v)) * visible;
  let scale = clamp(st.relief_strength, 0.0, 1.0);
  let tier = wt * middle + pt * plinth + ct * crown;
  let shade = 1.0 - clamp(scale * (inset * 0.28 + reveal_base * 0.20 + reveal_crown * 0.27), 0.0, 0.60);
  let highlight = 1.0 + edge * scale * 0.15;
  return tier * shade * highlight;
}

// uv covers the existing roof footprint, not a new roof or silhouette.
fn architectural_roof_grade(uv: vec2f, footprint: vec2f, st: ArchitecturalStyle) -> vec3f {
  let q = clamp(uv, vec2f(0.0), vec2f(1.0));
  let d = min(q.x, min(1.0 - q.x, min(q.y, 1.0 - q.y)));
  let f = clamp(max(footprint.x, footprint.y), 0.002, 2.0);
  let border = clamp(st.roof_border, 0.05, 0.40);
  let rim = 1.0 - smoothstep(border - f, border + f, d);
  let ledge = soft_bounded_band(d, border - 0.015, border + 0.025, f) * (1.0 - smoothstep(0.04, 0.18, f));
  let interior = smoothstep(border + 0.03 - f, border + 0.03 + f, d);
  let axis = (1.0 - smoothstep(0.10, 0.22, abs(q.x - 0.5))) * (1.0 - smoothstep(0.04, 0.18, f));
  let strength = clamp(st.relief_strength, 0.0, 1.0);
  let raw = mix(clamp(st.roof_center, vec3f(0.05), vec3f(3.0)), clamp(st.roof_perimeter, vec3f(0.05), vec3f(3.0)), rim);
  return raw * (1.0 + ledge * strength * 0.18) * (1.0 - axis * interior * strength * 0.21);
}
