# Existing civil art FAR variants
Five independently generated lower-detail variants of the existing canonical market, cargo bridge, working quay, pipe-drop frame and corrugated screen art families. Zero new distinct design families. No source-game data, exact source fit, placement or installed-game claim.

The variants remove only generic fine geometry density (small round cross-sections and closely sampled cloth/corrugated surface curves). Preserve the true local deck and headroom, vault and maintenance opening, six hollow pipe outlets, all rear screen brace endpoints, broad exterior silhouette, and original PBR image bytes.

Reproduce using Python 3 with NumPy/Pillow: `python create_models.py`, `python verify_models.py`, `python verify_art_roles.py`, `python verify_far_visual.py CANONICAL_GENERIC_PACKAGE_DIR`. The latter reads the exact canonical models and fixed canonical CPU studio rendering implementation; compares 128 and 256 px images with same model camera framing and separate exact actual embedded PBR image bytes. Four fixed-view tests per family, total20. All visual evidence photos intentionally excluded from release.

These are optional static FAR art variants; use only after independently verifying source-fit, actual game LOD policy and performance. No source collision, navigation, native device timing or gameplay claimed.
