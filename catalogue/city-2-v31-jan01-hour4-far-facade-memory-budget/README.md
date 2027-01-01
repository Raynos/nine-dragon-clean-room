# Distant facade data and memory budget

An existing city of this scale should not allocate a unique high-resolution image per building face. A compact semantic record per original window/balcony plus shared material/trim motifs can preserve the authored identity while supporting visual upgrades. Stream or cache only the visible portion; keep normal/roughness motifs shared across districts.

For the current reconciled register (186,708 canonical original aperture addresses), a compact 32-byte record per aperture is about 5.70 MiB before lookup overhead; 64 bytes gives 11.40 MiB. This is a rough design budget, not a measured GPU implementation. A global unique mipmapped RGBA8 texture for every aperture-bearing face grows ~190 MiB at 4 texels/m, ~752 MiB at 8 texels/m, and ~2.92 GiB at 16 texels/m before page padding, additional channels and staging. Block compression lowers resident storage but not every renderer/platform supports the same format; neither compression nor atlas streaming performance is yet verified.

Use true original semantic address records for plan, window type, shutter or balcony subtype, household and light identity, known source aperture dimensions, and original face coordinates. Appearance comes from material parameters/motifs rather than one arbitrary texture per address. Fine near meshes retain priority; preserve source LOD switch hysteresis and original fallback. Test high-screen original cameras, exact identity guards, memory/texture upload budget and transition stability before production. No duplicate unique geometry claims.

This is a capacity estimate based on the source register, not production integration, a new geometry count or actual installed windows. Detailed original source records remain private.
