# Limitations and next work

- Benchmark camera movement and peak memory with 500+ distinct, high-resolution images on physical iPhones and integrated GPUs. Current tests cover 550-book layout capacity. The app uses WebP or browser image fallback, shared geometry, texture atlases and on-demand frames. GPU-native compressed textures and streaming large collections remain future work.
- Add placements inside individual bookshelf cubbies, left-wall picture mounts and collision tests on rotated silhouettes. Current placement uses furniture tops, the floor and the back wall, with conservative bounding boxes. Custom models use a normalized footprint. Export before testing large imports.
- Add multi-file glTF packages, animation playback and optional material editing for imported models. The loader currently expects a single self-contained GLB or glTF.
- Add optional batch cover matching for Goodreads imports and camera barcode scanning. Today, Open Library lookup can add a cover in one click, and Change cover handles individual imported titles.
- Exercise the PWA on physical iOS devices and measure eviction under low storage. A browser viewport check cannot reproduce every Safari or home-screen behavior. Cross-tab editing and online sync are outside the current local-first design.
