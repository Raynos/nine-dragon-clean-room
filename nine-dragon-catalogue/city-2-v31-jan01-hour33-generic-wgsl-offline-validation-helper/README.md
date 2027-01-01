# Offline WGSL validator helper
Parse and semantically validate the **actual emitted WGSL** before requesting any
native device or browser pipeline. Pinned public Naga compiler, local Node CPU/WASM;
no network requests, WebGPU rendering, GPU initialization or source upload by the
validator. It supports ordinary WGSL and gzip-compressed shader files. It deduplicates
identical actual shader bytes while recording a digest and result per file.
A rejected module exits 2, a bad input exits 3. Compiler diagnostic output may
include source text: keep logs appropriately private. Actual native device pipeline,
material binding, scene, depth, rendering and visual validation remain separate.
No promise that a different compiler/device accepts everything Naga accepts.

    npm install --ignore-scripts
    npm test
    npm run validate -- shaders/

The package dependency is naga-wasm 31.1.0 (Naga compiler). No third-party package
binary or game/project-specific shader included in this helper. The included tests
are synthetic, checking positive syntax, reserved words, invalid types and gzip/
plain byte hashing, not actual project output. Source paths and shaders are caller
supplied only and kept local.
