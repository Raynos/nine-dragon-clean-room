# Architectural strata
An engine-independent shader-art building material for existing façade and roof surfaces. The caller supplies normalized face coordinates, conservative derivatives, color preferences, and relief strength. Broad base, middle and crown treatments and roof center/perimeter treatment are filtered by projected pixel footprint. This avoids thin details turning into unstable far-distance stripes.

Use the returned multiplier solely with already-computed opaque reflected radiance. Leave scene-defined openings, emission, transmission, alpha, depth, geometry and collision unchanged; the caller must decide which surfaces may receive the treatment. The module does not include scene data, bindings, assets or an integration. It is a reusable art prototype.

The functions deliberately contain no resource declarations or entry points, making it straightforward to import into an arbitrary WGSL shading pipeline.
