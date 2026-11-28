# P2-H5 — Auto Layout Zero-Face Detection Crop Parity Audit

**Date:** 2026-11-28  
**Scope:** Strictly READ-ONLY audit of VireoClip Auto Layout, Smart Reframe, Quick Export, Pro Export, and Pro Editor Preview when `detected_face_count === 0`, no usable face detections exist, or tracking confidence is below `TRACK_CONFIDENCE_FLOOR` (`0.3`).  
**Baseline:**
- Worktree: `/Users/moizshaikh/vireo-p2g1-integrate-work`
- Branch: `integrate/p2g1-small-face-threshold-fix`
- HEAD: `73d4910a199de3fac5368d949085ffd4edd680c2`
- `main` / `origin/main`: `923d16ab7ae3448782f172a3da7e49b921b92faa` (untouched)

---

## 1. Executive Summary

- **Quick Export vs Pro Export Parity:** After P2-H4-1 (`73d4910a199de3fac5368d949085ffd4edd680c2`), Quick Export (`ClipRenderService.resolveReframeDecision`) and Pro Export (`ProEditorService.buildSliceCropFilter`) **now match** across `9:16`, `1:1`, `4:5`, and `16:9` for zero-face ready tracks, missing/empty tracks (`no_ready_track`), and low-confidence tracks (`dominant_score < 0.3`) under both `layout_mode_source: 'auto'` and `'genre_recommendation'`.
- **Confirmed Remaining Defect (`P2H5-1` — P2 / Medium): Pro Editor Preview (`PreviewCanvas.tsx`) vs Quick/Pro Export Divergence on Zero-Face / Low-Confidence Non-9:16 Ratios:**
  - When `detected_face_count === 0` (`dominant_score = 0`) or `dominant_score < 0.3`, `clipController.ts:1469` sets `lowConfidenceTrack: true`, which `EditorShell.tsx:324, 2094` passes to `PreviewCanvas`.
  - In `PreviewCanvas.tsx:798-804`, `lowConfidenceFallback` activates unconditionally whenever `Boolean(lowConfidenceTrack)` is true (`primaryLayoutMode === 'track' && primaryVideoCropMode === 'fill'`), **without checking `project.canvas.aspect_ratio === '9:16'` or `layout_mode_source === 'auto'`**.
  - Consequently, at non-9:16 ratios (`1:1`, `4:5`, `16:9`):
    1. Under `layout_mode_source === 'genre_recommendation'` (or `'user'` with `layout_mode: 'track'`), **Quick Export** (`clipRenderService.ts:1665`) and **Pro Export** (`proEditorService.ts:1135`) both produce a **hard center cover crop** (`buildCropFilter(ratio, { focusX: 0.5, focusY: 0.5 })`), whereas **`PreviewCanvas.tsx:1588, 1649` renders a blurred-backdrop `objectFit: 'contain'` letterbox**.
    2. Under `layout_mode_source === 'auto'` at `1:1` and `4:5`, **Quick Export** (`clipRenderService.ts:1609`) and **Pro Export** (`proEditorService.ts:1134`) both produce a **4:3-band cover-cropped foreground** over a blurred backdrop (`buildBackdropFitChain` with `bandAspect: 4/3`), whereas `PreviewCanvas.tsx:1276` (`backdropInset`) only triggers for `mode === 'fit' || mode === 'blur'`, so `lowConfidenceFallback` renders `objectFit: 'contain'` (full 16:9 width) instead of the 4:3 band.

---

## 2. Baseline Verification & Environment State

- `git rev-parse --abbrev-ref HEAD`: `integrate/p2g1-small-face-threshold-fix`
- `git rev-parse HEAD`: `73d4910a199de3fac5368d949085ffd4edd680c2`
- `git status --short`: Only preserved untracked audit reports (`docs/audits/P2-H3_WATCH_PARTY_STREAMING_GENRE_MAPPING_AUDIT.md`, `docs/audits/P2-H4_REMAINING_AUTO_LAYOUT_PARITY_AUDIT.md`) plus this new audit report (`docs/audits/P2-H5_ZERO_FACE_DETECTION_CROP_PARITY_AUDIT.md`). No source, test, or config files were modified.
- Prior P2-H4-1 integration verified in `HEAD` (`73d4910a199de3fac5368d949085ffd4edd680c2`) and `docs/audits/P2-H4-1_NON_9_16_BLUR_EXPORT_PARITY_INTEGRATION.md`.

---

## 3. Zero-Face & Low-Confidence Code Path Trace

### 3.1 Quick Export (`server/src/services/clipRenderService.ts`)

1. **`centerCrop()` helper (`clipRenderService.ts:1609`):**
   - If `clip.crop_config?.layout_mode_source === 'auto'`: returns `buildBackdropFitChain(clip.aspect_ratio, 1, { kind: 'blur', bandAspect: 4/3, bandPlaceY: automaticFitFocusY(...) }, 'autosafe', canvasScale)`.
   - Otherwise (`genre_recommendation`, `user`, etc.): returns `buildCropFilter(clip.aspect_ratio, { focusX: 0.5, focusY: 0.5 }, canvasScale)`.
2. **Zero-face ready track (`clipRenderService.ts:1649-1666`):**
   - Triggered when `track` is ready with `smoothed_keyframes.length > 0` and `(track.detected_face_count || 0) === 0 || !track.dominant_track_id`.
   - `targetLayout = cropLayout || 'blur'`.
   - If `targetLayout === 'blur' && (clip.aspect_ratio === '9:16' || !clip.aspect_ratio)`: returns `SmartReframeService.buildBlurBackgroundFilter(...)` with `mode: 'smart', layoutMode: 'blur'`.
   - Otherwise (`1:1`, `4:5`, `16:9`): returns `{ cropFilter: centerCrop(), mode: 'fallback_center', metadata: { reason: 'no_subject_detected', detected_face_count: 0 }, layoutMode: targetLayout, track }`.
3. **Low-confidence track (`clipRenderService.ts:1710-1740`):**
   - Triggered when `targetLayout === 'track' && !groupFrame && SmartReframeService.isLowConfidenceTrack(track)` (`dominant_score < 0.3`).
   - At `9:16`: returns `buildBlurBackgroundFilter` (`mode: 'smart', layoutMode: 'blur'`).
   - At `1:1`, `4:5`, `16:9`: returns `{ cropFilter: centerCrop(), mode: 'fallback_center', metadata: { reason: 'low_tracking_confidence', ... }, layoutMode: 'track', track }`.
4. **No ready track / empty `smoothed_keyframes` (`clipRenderService.ts:1778-1780`):**
   - Returns `{ cropFilter: centerCrop(), mode: 'fallback_center', metadata: { reason: 'no_ready_track' }, layoutMode: 'track', track: null }`.

### 3.2 Pro Export (`server/src/services/proEditorService.ts`)

1. **`hasUsableTrack` gate (`proEditorService.ts:981-989`):**
   - `hasUsableTrack` requires `reframe.mode === 'smart'` AND `track.smoothed_keyframes.length > 0` AND `!track.isStale`.
   - Because Quick Export's `resolveReframeDecision` returns `mode: 'fallback_center'` for non-9:16 zero-face/low-confidence/missing-track cases, `hasUsableTrack` is `false` in `buildSliceCropFilter`.
2. **`!hasUsableTrack` fallback (`proEditorService.ts:1134-1135`):**
   - If `(item as any).crop_config?.layout_mode_source === 'auto'`: returns `buildBackdropFitChain(ratio, 1, { kind: 'blur', bandAspect: 4/3, bandPlaceY: automaticFitFocusY(ratio) }, 'safe...', cs)`.
   - Otherwise: returns `buildCropFilter(ratio, { focusX: 0.5, focusY: 0.5 }, cs)`.
   - **Note on dormant branch (`proEditorService.ts:1086-1094`):** If `hasUsableTrack` were ever `true` while `isLowConfidenceTrack(track)` is `true`, line `1093` calls `buildCropFilter(ratio, { focusX: 0.5, focusY: 0.5 }, cs)` without checking `layout_mode_source === 'auto'`. In normal execution `resolveReframeDecision` catches `isLowConfidenceTrack` first (`mode: 'fallback_center'`), so execution routes to line `1134` instead.

### 3.3 Backend Reframe Metadata (`server/src/controllers/clipController.ts` & `smartReframeService.ts`)

- `SmartReframeService.TRACK_CONFIDENCE_FLOOR = 0.3` (`smartReframeService.ts:1656`).
- `SmartReframeService.isLowConfidenceTrack(track)` (`smartReframeService.ts:1658-1661`): returns `Number.isFinite(score) && score < 0.3`. For zero-face tracks (`dominant_score = 0`), this returns `true`.
- `clipController.ts:1469`: unconditionally sends `lowConfidenceTrack: SmartReframeService.isLowConfidenceTrack(track)` in the reframe API payload.

### 3.4 Pro Editor Preview (`src/components/editor/PreviewCanvas.tsx` & `EditorShell.tsx`)

- `EditorShell.tsx:324, 2094`: forwards `lowConfidenceTrack={Boolean(speakerSplit?.lowConfidenceTrack)}` to `PreviewCanvas`.
- `PreviewCanvas.tsx:798-804`:
  ```ts
  const lowConfidenceFallback =
    !isUsingRenderedPreview &&
    Boolean(lowConfidenceTrack) &&
    !baseVideoItem?.crop &&
    !groupFitView &&
    primaryLayoutMode === 'track' &&
    primaryVideoCropMode === 'fill';
  ```
- `PreviewCanvas.tsx:1588`: renders blurred `<canvas ref={backdropVideoRef} />` whenever `lowConfidenceFallback` is `true` — **regardless of `project.canvas.aspect_ratio` or `layout_mode_source`**.
- `PreviewCanvas.tsx:1649`: sets `objectFit: ... || lowConfidenceFallback ? 'contain' : 'cover'` — **even when Quick Export and Pro Export apply a hard center cover crop (`genre_recommendation` at `1:1`, `4:5`, `16:9`) or a 4:3-band cover crop (`auto` at `1:1`, `4:5`)**.
- `PreviewCanvas.tsx:1276`: `backdropInset` (which approximates the 4:3 band crop) only checks `(mode === 'fit' || mode === 'blur')`, so it does not apply when `lowConfidenceFallback` is active (`primaryVideoCropMode === 'fill'`).

---

## 4. Parity Matrix (Verified via `tsx` + FFmpeg)

### 4.1 Zero-Face Ready Track (`detected_face_count: 0`, `dominant_track_id: null`, `dominant_score: 0`)

| `layout_mode_source` | Aspect Ratio | Quick Export | Pro Export | Quick vs Pro | Pro Editor Preview (`PreviewCanvas.tsx`) | Preview vs Export |
|---|---|---|---|---|---|---|
| `auto` | `9:16` | Blur bg (`legacy_fit_43_review` / `buildBlurBackgroundFilter`) | Blur bg | **MATCH** | Blurred backdrop + `contain` | **MATCH** (approx) |
| `auto` | `1:1` | `autosafe` 4:3 blur-fit (`buildBackdropFitChain`) | `safe` 4:3 blur-fit | **MATCH** | Blurred backdrop + `contain` (16:9 full width, no 4:3 band) | **DIVERGES** (band width) |
| `auto` | `4:5` | `autosafe` 4:3 blur-fit (`buildBackdropFitChain`) | `safe` 4:3 blur-fit | **MATCH** | Blurred backdrop + `contain` (16:9 full width, no 4:3 band) | **DIVERGES** (band width) |
| `auto` | `16:9` | `autosafe` blur-fit (`buildBackdropFitChain`) | `safe` blur-fit | **MATCH** | Blurred backdrop + `contain` | **MATCH** |
| `genre_recommendation` | `9:16` | Blur bg (`legacy_fit_43_review`) | Blur bg | **MATCH** | Blurred backdrop + `contain` | **MATCH** (approx) |
| `genre_recommendation` | `1:1` | **Center cover crop** (`0.5, 0.5`) | **Center cover crop** (`0.5, 0.5`) | **MATCH** | **Blurred backdrop + `contain`** (`lowConfidenceFallback`) | **DIVERGES (P2H5-1)** |
| `genre_recommendation` | `4:5` | **Center cover crop** (`0.5, 0.5`) | **Center cover crop** (`0.5, 0.5`) | **MATCH** | **Blurred backdrop + `contain`** (`lowConfidenceFallback`) | **DIVERGES (P2H5-1)** |
| `genre_recommendation` | `16:9` | **Center cover crop** (`0.5, 0.5`) | **Center cover crop** (`0.5, 0.5`) | **MATCH** | **Blurred backdrop + `contain`** (`lowConfidenceFallback`) | **DIVERGES (P2H5-1)** |

*(Same Quick vs Pro matrix verified across `general`, `podcast_interview`, `gaming`, `watch_party`, `streaming`, and `screencast`, as well as `no_ready_track` and `dominant_score = 0.2 < 0.3`.)*

---

## 5. FFmpeg Render & Visual Frame Verification

Rendered from a synthetic `1920x1080` `testsrc2` H.264 source (`/tmp/p2h5_renders/src_1920x1080.mp4`) using `ffmpeg-static` and verified with `ffmpeg -v error -i ... -f null -` and `ffprobe`:

| Render Case | `ffprobe` Output | Decode Check | Visual Frame Observation |
|---|---|---|---|
| `zero_9x16_auto_quick` | `h264,1080,1920` | `OK` | 4:3 foreground band over blurred 9:16 backdrop |
| `zero_9x16_auto_pro` | `h264,1080,1920` | `OK` | Matches `zero_9x16_auto_quick` |
| `zero_1x1_auto_quick` | `h264,1080,1080` | `OK` | 4:3 foreground band (outer red/cyan clipped) over blurred 1:1 backdrop |
| `zero_1x1_auto_pro` | `h264,1080,1080` | `OK` | Matches `zero_1x1_auto_quick` |
| `zero_1x1_genre_quick` | `h264,1080,1080` | `OK` | Hard 1:1 center cover crop (red & cyan outer bars cropped off, no blur) |
| `zero_1x1_genre_pro` | `h264,1080,1080` | `OK` | Matches `zero_1x1_genre_quick` |

---

## 6. Root Cause & Minimal Recommended Fix Direction (For Future Implementation Task)

- **Root Cause:** `PreviewCanvas.tsx` computes `lowConfidenceFallback` (`lines 798-804`) without accounting for `project.canvas.aspect_ratio` or `layout_mode_source` (`'auto'` vs `'genre_recommendation'` / `'user'`), and `backdropInset` (`line 1276`) does not handle `lowConfidenceFallback` when `layout_mode_source === 'auto'`.
- **Recommended Fix Direction (for a separate scoped implementation task, NOT implemented here):**
  1. Gate `lowConfidenceFallback` in `PreviewCanvas.tsx` so it only applies when `project.canvas.aspect_ratio === '9:16'` OR `layout_mode_source === 'auto'` (matching `ClipRenderService.resolveReframeDecision` and `ProEditorService.buildSliceCropFilter`).
  2. When `lowConfidenceFallback` is active under `layout_mode_source === 'auto'` at `1:1` / `4:5`, apply the same `4:3` `backdropInset` geometry (`FIT_BAND_ASPECT`) as `mode === 'blur'`.
  3. Optionally harden `proEditorService.ts:1093` (`isLowConfidenceTrack` branch) to use `buildBackdropFitChain` when `layout_mode_source === 'auto'` for symmetry with line `1134`.

---

## 7. Independent Review Verdict

**Verdict:** `APPROVED` (Independent read-only reviewer `6efa8cc8-8022-4b0a-a4cf-793c9cc405ff`, 2026-11-28)

- Baseline (`integrate/p2g1-small-face-threshold-fix`, `73d4910a199de3fac5368d949085ffd4edd680c2`, strictly read-only untracked audit reports only) verified.
- All cited code paths and line numbers in `clipRenderService.ts`, `proEditorService.ts`, `smartReframeService.ts`, `clipController.ts`, `EditorShell.tsx`, and `PreviewCanvas.tsx` independently confirmed.
- Rendered frames (`/tmp/p2h5_renders/zero_1x1_auto_quick.png` and `zero_1x1_genre_quick.png`) visually confirmed. No corrections needed.
