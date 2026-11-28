# P2-D — Split Layout FFmpeg Dimension Crash Fix

- **Date:** 2026-11-26
- **Branch:** `p2/split-layout-dimension-fix`
- **Worktree:** `/Users/moizshaikh/vireo-p2d-split-work`
- **Baseline:** `integrate/p2b1-yunet-primary` @ `cb1791a7797c5264c1395e34be6e72224101be33`
- **P2-C2 Audit Reference:** `audit/p2c2-expanded-reframe-corpus` @ `5cd8ad1b`

---

## 1. Root Cause & Geometry Analysis

P2-C2 identified 4 reproducible FFmpeg render crashes when `split` layout was selected on portrait (`440×640`) sources:
- `creator-ishowspeed-moto`
- `creator-mrbeast-challenge`
- `creator-mrbeast-hook`
- `c24` (`c24_portrait_creator_ishowspeed.mp4`)

### Exact Failing Filter & FFmpeg Error
In `SmartReframeService.buildSplitPodcastFilter` (`server/src/services/smartReframeService.ts`), the default (`!geometry`) `panelChain` previously emitted:
```text
[0:v]split=2[spk1][spk2];
[spk1]scale=-1:960:force_original_aspect_ratio=increase,crop=1080:960:'min(max(in_w*0.1-out_w/2\,0)\,in_w-out_w)':(in_h-out_h)/2[v_top];
[spk2]scale=-1:960:force_original_aspect_ratio=increase,crop=1080:960:'min(max(in_w*0.9-out_w/2\,0)\,in_w-out_w)':(in_h-out_h)/2[v_bot];
[v_top][v_bot]vstack[out]
```
FFmpeg failed with exit code `1`:
```text
[Parsed_crop_2 @ ...] Invalid too big or non positive size for width '1080' or height '960'
[Parsed_crop_2 @ ...] Failed to configure input pad on Parsed_crop_2
Error reinitializing filters!
Failed to inject frame into filter network: Invalid argument
```

### Geometry Failure Mechanism
- Target output for each split panel is `canvasWidth × halfHeight` (`1080 × 960`, aspect ratio `1080 / 960 = 1.125`).
- In FFmpeg, `scale=-1:960:force_original_aspect_ratio=increase` sets `out_h = 960` and computes `out_w` proportionally (`-1`). Because width is `-1`, `force_original_aspect_ratio=increase` has no target width constraint to satisfy and acts as a no-op.
- Therefore, for **any source narrower than the panel aspect ratio** (`sourceWidth / sourceHeight < 1080 / 960 = 1.125` — including all portrait sources such as `440×640` = `0.6875`, all `1:1` square sources, and `4:5` sources), the intermediate width is `< 1080` (for `440×640`: `440 × 960 / 640 = 660 < 1080`), causing `crop=1080:960` to fail immediately.

---

## 2. Minimal Fix Details

**Modified Production File:** `server/src/services/smartReframeService.ts` (`buildSplitPodcastFilter`, lines 2504–2517)

```ts
const isWiderThanPanel = sourceWidth * halfHeight >= canvasWidth * sourceHeight;
const scaleFilter = isWiderThanPanel
  ? `scale=-1:${halfHeight}:force_original_aspect_ratio=increase`
  : `scale=${canvasWidth}:${halfHeight}:force_original_aspect_ratio=increase`;
return (
  `[${inputLabel}]${scaleFilter},` +
  `crop=${canvasWidth}:${halfHeight}:'${cropXExpr(spkXClamped)}':(in_h-out_h)/2` +
  (outputLabel ? `[${outputLabel}]` : '')
);
```

- **Landscape / panel-wider sources (`sourceWidth / sourceHeight >= canvasWidth / halfHeight`, including default `1920×1080`):** Preserves `scale=-1:${halfHeight}:force_original_aspect_ratio=increase` unchanged.
- **Portrait / square / narrower sources (`sourceWidth / sourceHeight < canvasWidth / halfHeight`):** Uses `scale=${canvasWidth}:${halfHeight}:force_original_aspect_ratio=increase`, scaling `440×640` cleanly to `1080×1571` (`>= 1080×960`) with zero aspect-ratio distortion before `crop=1080:960`.
- **Unchanged:** Layout selection (`determineOptimalLayoutMode`), detector thresholds, YuNet, face tracking, crop interpolation, `buildBlurBackgroundFilter`, `buildSmartCropFilter`, `buildScreencastFilter`.

---

## 3. Regression Tests & Verification

### New FFmpeg Geometry Test Suite (`server/src/tests/splitLayoutDimensionFix.test.ts`)
Generates real synthetic MP4s via `ffmpeg-static`, builds the filter via `SmartReframeService.buildLayoutCropFilter({ layoutMode: 'split', ... })`, executes FFmpeg, validates `ffprobe` metadata (`1080×1920`, `yuv420p`, frame count), and verifies full decode (`ffmpeg -v error -i <out> -f null -`):

| Case | Dimensions | Before Fix | After Fix |
|---|---|---|---|
| `portrait_440x640` | 440×640 | FAIL (FFmpeg crop error) | **PASS** (1080×1920, decodable) |
| `landscape_1280x720` | 1280×720 | PASS | **PASS** (1080×1920, decodable) |
| `square_640x640` | 640×640 | FAIL (FFmpeg crop error) | **PASS** (1080×1920, decodable) |
| `very_narrow_180x640` | 180×640 | FAIL (FFmpeg crop error) | **PASS** (1080×1920, decodable) |
| `very_wide_1920x480` | 1920×480 | PASS | **PASS** (1080×1920, decodable) |
| `odd_portrait_441x641` | 441×641 | FAIL (FFmpeg crop error) | **PASS** (1080×1920, decodable) |
| `odd_landscape_641x361` | 641×361 | PASS | **PASS** (1080×1920, decodable) |

### Existing Suites & TypeScript Check
- `server/src/tests/splitSpeakerGeometry.test.ts`: **PASS**
- `server/src/tests/exportResolution.test.ts`: **PASS**
- `server/src/tests/yunetPrimaryProduction.test.ts`: **PASS**
- `server/src/tests/crowdFraming.test.ts`: **4/4 PASS**
- `server/src/tests/layoutProvenancePrecedence.test.ts`: **24/24 PASS**
- `server/src/tests/hypitOpenShortsAutoClipIntegration.test.ts`: Suite 1 (split/blur/layout selection) **PASS**; 1 pre-existing unrelated failure in Suite 6 (`COLD_OPEN_TIMING_REVIEW_REQUIRED` in `proEditorService.ts:2557`)
- `tsc --noEmit` (`server/`): **0 errors**

---

## 4. Before / After Render Evidence (4 Original P2-C2 Failing Clips)

| Clip | Source | Before Fix | After Fix (`ffprobe` + full FFmpeg decode) |
|---|---|---|---|
| `creator-ishowspeed-moto` | 440×640 | FAIL (exit 1) | **PASS** — `1080×1920`, `h264`, `yuv420p`, `19001/317` fps, `216` frames, `3.604s`, `decode=OK` |
| `creator-mrbeast-challenge` | 440×640 | FAIL (exit 1) | **PASS** — `1080×1920`, `h264`, `yuv420p`, `30/1` fps, `171` frames, `5.700s`, `decode=OK` |
| `creator-mrbeast-hook` | 440×640 | FAIL (exit 1) | **PASS** — `1080×1920`, `h264`, `yuv420p`, `30/1` fps, `174` frames, `5.800s`, `decode=OK` |
| `c24` | 440×640 | FAIL (exit 1) | **PASS** — `1080×1920`, `h264`, `yuv420p`, `19001/317` fps, `216` frames, `3.604s`, `decode=OK` |

All 26 non-`split` clips (`v0`–`v9`, `creator-ronaldo-a/b`, `c10`–`c23`) were also verified for filter generation with zero regressions.

---

## 5. Visual Inspection & Limitations

- Inspected 5-frame contact sheets and full-resolution (`1080×1920`) midpoint frames from all 4 repaired renders.
- **Confirmed:** Both top and bottom `1080×960` panels are visible, sharp, aspect-ratio preserved (no stretching), free of black/empty panels, and cleanly aligned at `y = 960`.
- **Limitation (Out of Scope for This Fix):** When a `440×640` portrait source is scaled to `1080×1571`, `in_w === out_w === 1080`, so horizontal panning (`speaker1X` vs `speaker2X`) has `0px` slack and both panels display the same horizontal region. Preventing crowd-scene portrait videos from selecting `split` in `determineOptimalLayoutMode` belongs to a separate layout-selection milestone.
