# Three fitted retail architectural construction modules

Three separately useful generic local GLBs, not recolors or LOD variants:

- Open lighting shop plaster and rolled-shutter shell: a roughly 4.25 m wide by 3.2 m high, 3.3 m deep open envelope, mineral limewash, glazed dado, worn header/iron, physically modeled inward corrugations. Front aperture kept clear.
- Four-panel walnut sales counter and recessed kick: 3.2 m wide, with four genuinely recessed 14 mm fields and aged varnished wood. Preserves original top datum for separate worktop and merchandise.
- Five-tier timber display bank: 4.01 m plank lengths, five shelf courses with routed front relief and twenty iron bearing brackets; continuous top support retained for separate merchandise.

All are intentionally open architectural **replacement skins / assemblies**, not standalone collision hulls or enclosed rooms. They do not include electrical fittings, live wires, lighting instruments, top appliances, furniture or source gameplay actors. Use their local dimensions and separate original fit/fixture authorities when integrating. Each has embedded 512 px base colour and tangent normal textures, roughness and metallic factors; no external texture fetches.

`python build.py` recreates the exact generic GLBs; `python verify.py` independently checks binary structure, finite normals/UV, nondegenerate triangle areas, open aperture and support ray probes. `deterministic-rebuild-proof.json` verifies fresh byte-for-byte asset rebuild. `model-manifest.json` lists exact binary files and triangle counts. Geometry is generic local, no game identifiers or placement data.
