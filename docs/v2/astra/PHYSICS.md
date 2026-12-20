# Continuous physics journey

## Reproduce

Build and serve one production snapshot. The browser tool uses the game’s Stranger pilot from the opening frame. The driver supplies ordinary movement axes, the same action inputs as the game, and its usual camera controls. The journey lets dialogue lines finish, steers explicitly at boarding and broadcast prompts, and continues by train and on foot after the ending if it reaches the credits before 30 minutes. It runs until both the browser and the game clock have advanced by 1,800 seconds and the main story is complete.

```bash
pnpm exec vite build --config v2/vite.config.ts --bypass-lock --outDir /tmp/nd-physics-production
pnpm exec vite preview --config v2/vite.config.ts --bypass-lock --outDir /tmp/nd-physics-production --host 127.0.0.1 --port 47863 --strictPort
```

In another shell, use a Playwright installation with Chrome. Set `PLAYWRIGHT_MODULE` to the installation path when Playwright is outside the repository. Use an empty output directory per run. Set `PHYSICS_OTHER=1` to drive the opposite choices or `PHYSICS_PHONE=1` for the phone-tier WebGL2 renderer.

```bash
node v2/tools/physics-journey.mjs http://127.0.0.1:47863/ /tmp/nd-physics-route
node v2/tools/physics-journey-report.mjs /tmp/nd-physics-route > /tmp/nd-physics-report.json
pnpm v2:test tests/stack-rail-art.test.ts tests/chapter/broadcast-lens.test.ts \
  tests/physics.test.ts tests/never-stuck.test.ts --maxWorkers=1
```

## Reading the evidence

- Each rendered frame records the feet, the selected lens, action state and physics queries. The body check narrows the Courier’s actual capsule by 4 cm and lifts it by 6 cm, matching the safe-ground clearance test. Fixed world, moving platforms and foe capsules have independent counts. These are collider contacts. The test samples the player’s capsule and the selected lens, while authored meshes, cloth and the residents’ visual poses need visual inspection.
- The selected lens is probed after the train art has updated. A 4.5 cm lens probe reports static solids, ordinary platform solids, train walls or partitions culled in that car’s draw call, and the cabin bench movement envelopes separately. The platform query uses the physics pose while the picture interpolates the moving cars. Contact at a cut-away collider and an opaque wall in the rendered frame are distinct observations.
- Directional stalls count grounded movement requests with less than 0.18 m/s of actual displacement. Sustained episodes are listed from 0.2 seconds with positions and objective context. The pilot’s `lost` reports are kept separately with its displacement over the preceding ticks. A long frame gap can widen a wall-clock episode without an equivalent pause in simulation.
- The airborne report measures descent from the last grounded point to the lowest sampled point before landing. It includes the movement states along the way. The death and safe-recovery checks are also exercised directly in the focused tests.
