# Third-party notices

The hand-drawn terrain, water shaders, streams, mist, and style controls in landscape.js are adapted from 一笔江山 (ink-shan-shui), copyright 臻陌然, MIT License.
Source: https://github.com/zhenmoran/ink-shan-shui
License: vendor/INK-SHAN-SHUI-LICENSE.txt

Three.js r160, OrbitControls, GLTFLoader, and BufferGeometryUtils: copyright Three.js authors, MIT License.
License: vendor/THREE-LICENSE.txt

The vase placement interface, vase models and directed planting are custom additions for 一瓶春山.

The four production tree models are original procedural Blender models created for this project. Their source files, generator scripts, and modeling notes are in `assets/trees/SOURCES.md`.

## WITHIN architecture adaptation

The architecture now ports the actual Qingming house and trade furnishings from [入画 · WITHIN](https://github.com/fatasia/within), copyright (c) 2026 WITHIN contributors, MIT License:

- `architecture/roof.js`: `src/engine/qingmingRoof.ts`.
- `architecture/qingming-house.js`: `house()` and roof/frame construction from `src/engine/qingming.ts`.
- `architecture/qingming-commerce.js`: `src/engine/qingmingCommerce.ts`.
- `architecture/qingming-materials.js`: `createQingmingMaterials()` from `src/engine/qingmingRendering.ts`.
- `architecture/qingming-details.js`: cloth canopy, basket and pottery functions from `src/engine/qingmingDetails.ts`.

Full license: `vendor/WITHIN-LICENSE.txt`. Changes, provenance and standalone-scene adaptations: `architecture/UPSTREAM.md`.

`vendor/BufferGeometryUtils.js` is from the official Three.js r160 package and follows `vendor/THREE-LICENSE.txt`.

Residential rooms, courtyard layout, doors, walls and gate are project compositions using the adapted WITHIN roof and material helpers. `ground.js` adds a persistent buildable bank; water and mountains retain their existing rendering.

## MediaPipe hand input (vaseintro1)

`vendor/mediapipe/` contains Google's MediaPipe Tasks Vision 0.10.21 and the Hand Landmarker full float16 v1 model, distributed under Apache-2.0. Runtime files are unmodified; all project interaction and vase code is separate. Preserve `vendor/mediapipe/LICENSE` and the notices embedded in source bundles. Exact download sources, model license evidence, byte count and SHA-256 checksums are recorded in `vendor/mediapipe/README.md`.

The interaction idea of hand-shaped pottery was reviewed in `Yeeie555/3Dyaozao`. No source code or assets were copied from that repository; no license was found there at the reviewed revision.
