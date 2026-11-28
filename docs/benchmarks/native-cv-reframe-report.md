# VireoClip P1-H — Native CV Real-Video Benchmark Report

- **Generated:** 2026-11-25T21:05:54.167Z
- **Architecture:** arm64
- **Python:** Python 3.14.0 (`server/python/.venv/bin/python`)
- **CV Stack:** cv2=4.14.0, numpy=2.5.5
- **FFmpeg:** ffmpeg version 9.0.2 Copyright (c) 2000-2026 the FFmpeg developers
- **Runtime Probe:** `{"available":true,"base":"available","face":{"kind":"haar","status":"available"},"person":{"kind":"nanodet","status":"not-configured"},"scope":"local-face-person-load-and-blank-inference-only"}`

## Reproducible Execution Command

```bash
cd server && python/.venv/bin/python -m pip install -r python/requirements.txt
cd server && npx tsx src/tests/benchmarks/runNativeCvReframeBenchmark.ts
```

## Real MP4 Native CV Inference Results (`public/demo/showcase/v0.mp4..v9.mp4`)

| ID | Resolution | Duration | Samples | Face Samples (%) | Tracks | Scene Cuts | Layout | Keyframes | Py CV (ms) | TS (ms) |
|---|---|---|---|---|---|---|---|---|---|---|
| showcase-v0 | 640x338 | 3s | 13 | 13 (100%) | 1 | [] | track | 6 | 973.93 | 2.6 |
| showcase-v1 | 640x360 | 2.986s | 12 | 6 (50%) | 2 | [] | track | 9 | 1154.55 | 1.07 |
| showcase-v2 | 640x338 | 3s | 13 | 13 (100%) | 2 | [] | track | 4 | 835.94 | 0.73 |
| showcase-v3 | 640x338 | 3s | 13 | 13 (100%) | 2 | [] | blur | 4 | 969.58 | 0.38 |
| showcase-v4 | 640x360 | 3s | 12 | 9 (75%) | 3 | [] | blur | 8 | 1050.43 | 0.28 |
| showcase-v5 | 640x338 | 3s | 13 | 2 (15.4%) | 1 | [] | blur | 9 | 1003.12 | 0.18 |
| showcase-v6 | 640x360 | 3s | 13 | 0 (0%) | 0 | [] | blur | 4 | 1077.11 | 0.11 |
| showcase-v7 | 640x360 | 3s | 12 | 12 (100%) | 5 | [0.066667,2.9] | track | 6 | 894.64 | 0.35 |
| showcase-v8 | 640x338 | 3s | 13 | 13 (100%) | 4 | [] | track | 5 | 942.06 | 0.41 |
| showcase-v9 | 640x338 | 3s | 13 | 13 (100%) | 1 | [] | track | 5 | 802.53 | 0.22 |

## Measured CV Fixtures Results (`server/src/tests/fixtures/*.json`)

| ID | Resolution | Duration | Samples | Tracks | Layout | Facecam | Keyframes | TS (ms) |
|---|---|---|---|---|---|---|---|---|
| fixture-podcast-pair-normal-cv | 910x480 | 12.01s | 50 | 2 | split | true | 12 | 1.64 |
| fixture-interview-pair-to-closeup-cv | 1280x720 | 6.01s | 25 | 2 | split | false | 8 | 0.57 |
| fixture-long-interview-fragmented-pair | 1280x720 | 23.294s | 97 | 0 | blur | false | 21 | 0.16 |
| fixture-two-person-tail-single-face-gap | 1280x720 | 26.423s | 17 | 2 | split | true | 6 | 0.2 |
| fixture-photoreal-game-yunet-nanodet | 1280x720 | 20.25s | 81 | 10 | blur | true | 22 | 1.04 |
| fixture-basketball-body-only-normal-cv | 960x540 | 10.09s | 42 | 0 | blur | false | 10 | 0.08 |
| fixture-walking-sands-detections | 1280x720 | 11.983s | 45 | 2 | blur | false | 17 | 0.32 |
| fixture-maganda-motion-detections | 1280x720 | 11.983s | 45 | 7 | split | false | 14 | 0.78 |

## End-to-End FFmpeg Render Verification

- Source: `public/demo/showcase/v0.mp4` -> Output: `1080x1920`, `75` frames, codec `h264`.

## Limitations & Defect Classification

- **Native Haar Face Detection Active:** `opencv-python-headless 4.14.0` + `numpy 2.5.5` ran natively on all 10 real MP4 showcase clips.
- **Environment Limitation (YuNet / NanoDet `.onnx` models absent):** `SMART_REFRAME_YUNET_MODEL` and `SMART_REFRAME_PERSON_MODEL` are not configured (`person: not-configured`), so real MP4 runs exercised Haar cascade face detection + luma histogram + FFmpeg `discover_dense_scene_cuts`, while YuNet/NanoDet coverage came from measured CV fixtures.
- **Confirmed Production Defects:** None observed in the executed native CV + TypeScript orchestration + FFmpeg render pipeline.
