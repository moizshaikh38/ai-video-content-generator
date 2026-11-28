# P2-H5-1 — Zero-Face Preview/Export Parity Implementation Report

**Date:** 2026-11-28  
**Baseline SHA:** `73d4910a199de3fac5368d949085ffd4edd680c2`  
**Implementation Worktree:** `/Users/moizshaikh/vireo-p2h5-1-work`  
**Implementation Branch:** `p2h5-1/zero-face-preview-parity`  
**Audit Source:** `docs/audits/P2-H5_ZERO_FACE_DETECTION_CROP_PARITY_AUDIT.md`

---

## 1. Root Cause

`PreviewCanvas.tsx` previously computed `lowConfidenceFallback` whenever `lowConfidenceTrack` was `true` (`primaryLayoutMode === 'track' && primaryVideoCropMode === 'fill'`), without checking `project.canvas.aspect_ratio` or `baseVideoItem.crop_config.layout_mode_source`:

1. For `genre_recommendation` and `user` layouts at non-9:16 ratios (`1:1`, `4:5`, `16:9`), Quick Export (`ClipRenderService.resolveReframeDecision`) and Pro Export (`ProEditorService.buildSliceCropFilter`) fall back to a hard center cover crop (`buildCropFilter(ratio, { focusX: 0.5, focusY: 0.5 })`), whereas `PreviewCanvas.tsx` rendered a blurred-backdrop `objectFit: 'contain'` letterbox.
2. For `layout_mode_source === 'auto'` at `1:1` and `4:5`, Quick Export and Pro Export fall back to a 4:3 foreground band over a blurred backdrop (`buildBackdropFitChain` with `bandAspect: 4/3` and `automaticFitFocusY(ratio)`), whereas `PreviewCanvas.tsx` (`backdropInset`) only applied 4:3 band geometry for `mode === 'fit' || mode === 'blur'` and `fitBandApplies('9:16')`, rendering full-width `objectFit: 'contain'` instead.

---

## 2. Files Modified / Added

- `server/src/shared/automaticPreviewFallback.ts`: Added `resolveLowConfidencePreviewFallback()` pure helper encoding the exact export parity rules across aspect ratio and `layout_mode_source`.
- `src/components/editor/PreviewCanvas.tsx`:
  - Replaced inline `lowConfidenceFallback` boolean with `resolveLowConfidencePreviewFallback(...)` (`lowConfidenceFallback` + `lowConfidenceAuto43Band`).
  - Extended `backdropInset` to apply the `FIT_BAND_ASPECT` (`4:3`) band + `automaticFitFocusY(project.canvas.aspect_ratio)` + `objectFit: 'cover'` when `lowConfidenceAuto43Band` is active (`auto` at non-9:16).
- `server/src/tests/zeroFacePreviewParity.test.ts`: Added focused regression tests covering `auto`, `genre_recommendation`, and `user` across `9:16`, `1:1`, `4:5`, `16:9` for zero-face (`detected_face_count: 0`), low-confidence (`dominant_score = 0.2`), missing/no-ready track, and normal confidence (`dominant_score = 0.85`).
- `docs/audits/P2-H5-1_ZERO_FACE_PREVIEW_PARITY_IMPLEMENTATION.md`: This report.

*(Quick Export and Pro Export were not modified.)*

---

## 3. Exact Behavior Changes

- `9:16` (all `layout_mode_source` values): `useBlurredFallback: true, useAuto43Band: false` — preserves existing `9:16` blurred-backdrop `contain` fallback.
- `1:1`, `4:5`, `16:9` with `layout_mode_source === 'auto'`: `useBlurredFallback: true, useAuto43Band: true` — renders blurred backdrop + 4:3 foreground band (`FIT_BAND_ASPECT`, `automaticFitFocusY(ratio)`, `objectFit: 'cover'`), matching `buildBackdropFitChain`.
- `1:1`, `4:5`, `16:9` with `layout_mode_source !== 'auto'` (`genre_recommendation`, `user`, etc.): `useBlurredFallback: false, useAuto43Band: false` — disables blurred backdrop and renders center cover crop (`objectFit: 'cover'`, `objectPosition: '50.00% 50.00%'`), matching `buildCropFilter`.
- Normal confidence tracks (`dominant_score >= 0.3`): `useBlurredFallback: false, useAuto43Band: false` — fallback does not activate.

---

## 4. TypeScript & Regression Test Results

### TypeScript
- Root (`./node_modules/.bin/tsc --noEmit`): **PASS** (exit 0)
- Server (`./server/node_modules/.bin/tsc -p server/tsconfig.json --noEmit`): **PASS** (exit 0)

### Tests (`./server/node_modules/.bin/tsx --test`)
- `zeroFacePreviewParity.test.ts`: **3/3 PASS**
- `genreLivePreviewParity.test.ts`: **PASS**
- `watchStreamingGenres.test.ts`: **PASS**
- `layoutProvenancePrecedence.test.ts`: **PASS**
- `contentFramingDecision.test.ts`: **PASS**
- `resolvedShotPreviewParity.test.ts`: **PASS**
- `exportResolution.test.ts`: **PASS**
- `non916BlurExportParity.test.ts`: **PASS**
- `autoSplitPreviewParity.test.ts`: **3/4 PASS**; 1 subtest (`P2H-1 Real Corpus B1 & B2`) failed with `CV_ANALYZER_FAILED: ModuleNotFoundError: No module named 'cv2'` in local `/opt/homebrew/bin/python3`.
- `smallFaceThresholdFix.test.ts` & `autoLayoutFalseSplitFix.test.ts`: failed with the same environment `ModuleNotFoundError: No module named 'cv2'` when invoking `server/python/smart_reframe.py`.

---

## 5. Visual Verification (FFmpeg + `ffprobe` + Frame Inspection)

Rendered from `1920x1080` `testsrc2` source in `/tmp/p2h5_1_renders/` for both Quick Export and Pro Export, verified with `ffmpeg -v error -i ... -f null -` (`decode=OK`) and `ffprobe`:

| Case | `ffprobe` | Export Visual | `resolveLowConfidencePreviewFallback` |
|---|---|---|---|
| `auto`, `1:1` | `h264,1080,1080` | 4:3 foreground band (`1080x810`) over blurred backdrop | `{ useBlurredFallback: true, useAuto43Band: true }` |
| `auto`, `4:5` | `h264,1080,1920` | 4:3 foreground band (`1080x810`, `placeY=0.42`) over blurred backdrop | `{ useBlurredFallback: true, useAuto43Band: true }` |
| `genre_recommendation`, `1:1` | `h264,1080,1080` | Hard center cover crop (no blur) | `{ useBlurredFallback: false, useAuto43Band: false }` |
| `genre_recommendation`, `4:5` | `h264,1080,1920` | Hard center cover crop (no blur) | `{ useBlurredFallback: false, useAuto43Band: false }` |
| `genre_recommendation`, `16:9` | `h264,1920,1080` | Full `16:9` center cover crop (no blur) | `{ useBlurredFallback: false, useAuto43Band: false }` |

**Preview limitation:** `PreviewCanvas.tsx` renders via browser DOM/CSS (`<video>` + `<canvas>` CSS blur + `backdropInset`), not FFmpeg; browser DOM rendering was not executed headless here, so preview behavior is verified via the shared `resolveLowConfidencePreviewFallback` helper, `backdropInset` geometry math (`FIT_BAND_ASPECT` + `automaticFitFocusY`), and TypeScript compilation against `PreviewCanvas.tsx`.

---

## 6. Deferred Issues

- Dormant `isLowConfidenceTrack` branch in `server/src/services/proEditorService.ts:1093` (only reachable if `reframe.mode === 'smart'` with a low-confidence track) was left untouched per scope; in practice `resolveReframeDecision` routes low-confidence tracks to `mode: 'fallback_center'` (`proEditorService.ts:1134`).

---

## 7. Git Safety Verification

- Work performed exclusively in `/Users/moizshaikh/vireo-p2h5-1-work` on `p2h5-1/zero-face-preview-parity`.
- Integration worktree (`/Users/moizshaikh/vireo-p2g1-integrate-work`) and `main` / `origin/main` were not modified.
- No push performed.

---

## 8. Independent Review Verdict

**Verdict:** `APPROVED` (Independent read-only reviewer `d8159c3f-bdd3-43af-a134-5287ccfe5163`, 2026-11-28)

- Verified clean git state in `/Users/moizshaikh/vireo-p2h5-1-work` (`p2h5-1/zero-face-preview-parity`) and untouched integration worktree `/Users/moizshaikh/vireo-p2g1-integrate-work` (`73d4910a199de3fac5368d949085ffd4edd680c2`).
- Verified `resolveLowConfidencePreviewFallback`, `PreviewCanvas.tsx` wiring (`lowConfidenceFallback`, `lowConfidenceAuto43Band`, `backdropInset`), `zeroFacePreviewParity.test.ts`, and rendered frames (`auto_1x1_quick.png`, `genre_1x1_quick.png`).
