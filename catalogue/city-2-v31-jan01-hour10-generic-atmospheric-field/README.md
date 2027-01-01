# Continuous optical depth field

Standalone source-neutral numerical atmospheric transmission helper. Artistic dry-air hypothesis, not meteorological observations. Preserves exact near transmission and amount-zero path; requires renderer-side scattering reevaluation, source bindings, camera/geometry checks and native acceptance before integration. Tests cover 202,878 bounds/no-op combinations and 5,292 independent high-resolution quadrature comparisons. No source world data, textures or model count.
