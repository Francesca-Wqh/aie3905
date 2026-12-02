# Self-hosted MediaPipe Hand Landmarker

Retrieved 2026-11-30. Used only after explicit camera opt-in; camera frames are processed locally and never uploaded by this project.

## Runtime

- Package: `@mediapipe/tasks-vision@0.10.21` (pinned, not a claim of latest).
- Source: https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-0.10.21.tgz
- Package integrity was verified against npm's published SHA-512 before extraction.
- Unmodified `vision_bundle.mjs`, its source map, and SIMD / non-SIMD WASM JS + binaries.
- Package license: Apache-2.0, copyright Google LLC / MediaPipe authors. Full text in `LICENSE`, retrieved from https://raw.githubusercontent.com/google-ai-edge/mediapipe/master/LICENSE . Preserve notices embedded in the bundled files.

## Model

- Hand Landmarker full, float16, version 1; 7,819,105 bytes.
- Download source: https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task
- Official documentation: https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker
- Model card linked by that documentation: https://huggingface.co/litert-community/MediaPipe-HandLandmarker-Full
- The linked model card declares `license: apache-2.0`. Its model LFS SHA-256 and byte count were checked against this exact bundled file and match. License text is in `LICENSE`.
- The task archive contains palm detection and hand landmark models. It is not a generative model; project-owned code converts landmarks into bounded vase parameters.

## Integrity (SHA-256)

```text
40f4123dfcd75cfa58add046919cc6f52fde66f009ff582997c09ba54c6ba27c  vision_bundle.mjs
9325eb72c187f2273ae03d4c5931654953f2c359aba8bbe37973506a4e947545  vision_bundle.mjs.map
4a97e2520ba506c680ecd6ba6acfb146888afa0e2746d57f205352bc6ebb82eb  wasm/vision_wasm_internal.js
f00ec4731faa23b3e714d00e88d4d10e2df5c0a427d3a2b4ae6e3526fdd14ef7  wasm/vision_wasm_internal.wasm
927def7b465c51b86e4b3060f93646aca4e27121f4b8fc0483786e407ea9cf1f  wasm/vision_wasm_nosimd_internal.js
3821ea9b1f7fb8c549ef2a064ef5c85750bf375c545a49fd6eea0df44a95f1f4  wasm/vision_wasm_nosimd_internal.wasm
fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1  hand_landmarker.task
```

No files from the reference `Yeeie555/3Dyaozao` project are included. Its interaction concept was studied; vase geometry, input mapping and UI were independently implemented here.

Total vendored payload is about 27 MiB. Serving the complete directory from the same origin avoids runtime CDN dependency. Actual hand tracking still needs real-device validation; automated browser tests use synthetic video, not a person's camera.
