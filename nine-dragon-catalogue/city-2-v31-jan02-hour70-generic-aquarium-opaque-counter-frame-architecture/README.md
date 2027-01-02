# Historic merchant display frame assemblies

Two independently authored opaque PBR static structures: a built-in double-window merchant counter
front with segmented apron, separate mullions, brass lips and cap; and a genuinely different
freestanding single-pane merchant case with side/rear enclosure, header and two cap sections.
All material textures are locally authored deterministic procedural maps embedded in each GLB.
Both assemblies deliberately exclude glass, pictures, lights, furnishings, collision and placement;
their independent local metre coordinate system has +Y up and open pane rectangles for integration.
Each component forms a closed, independently generated bevelled surface. They are not variants
or recolors of one geometry.

Rebuild with Python 3, NumPy and Pillow: `python build-counter-fronts.py`.
