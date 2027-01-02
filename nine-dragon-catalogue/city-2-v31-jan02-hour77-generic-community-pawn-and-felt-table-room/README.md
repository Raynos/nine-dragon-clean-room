# Complete traditional felt-game and ticketed pawn-counter room

An independently generated complete static local-metre room. Embedded standard PBR base color, normal and occlusion/roughness/metallic textures; actually modeled worn timber, felt and iron/metal relief details.

The central game table is a static empty felt surface; no active game tiles, game logic, actor animation or interactive objects are included. Three freestanding steel stools, a low paneled pawnbroker counter with actual relief brass grating, a full 5-by-7 compartment bank containing raised labeled doors and occasional open cubbies, grounded loaded drink bank and crate, continuous folded wall cloth, anchored clock/extractor/pendant lamps, small mounted red shrine and decorative stationery/vessels compose the room. Four complete opaque walls, ceiling and continuous floor have a real clear front portal; there is intentionally no window.

Run python create_models.py, python verify_models.py, python verify_routes.py, and python verify_supports.py. The checks read the actual written standard GLB, validate binary attributes/material maps/edge parity and local bounds, conservative entry clearance and enclosure rays, grounded fixture contacts and wall/ceiling mounts. Closed assembly components may touch or overlap at joints; edge parity is not global nonintersecting manifold proof.

This is a source-neutral independent visual kit, not game-native, not exact-fit runtime replacement or installed gameplay. Preserve original gameplay, actor, interaction, collision and portal logic. No proprietary original data/IDs/world coordinates or original media included.
