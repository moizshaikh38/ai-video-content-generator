# P2-G1 — Small-Face Tracking Threshold Fix (Implementation)

- **Date:** 2026-11-28
- **Branch:** `p2/small-face-threshold-fix`
- **Worktree:** `/Users/moizshaikh/vireo-p2g1-work`
- **Baseline SHA:** `ba331e6c0548da4592e865bb83f2299260d38330` (`integrate/p2e1-auto-layout-false-split`)
- **P2-G Audit Reference:** `audit/p2g-small-face-tracking-reliability` @ `c379062698607a2cfc20dbf5aca8265b86a6d749`

---

## 1. Exact Production Change

**Modified File:** `server/src/services/smartReframeService.ts` (line `2818`, `TRACK_ANCHOR_MIN_FACE_AREA`):
```ts
private static readonly TRACK_ANCHOR_MIN_FACE_AREA = 0.01; // was 0.02
```

- **Call Sites Verified:**
  1. `determineOptimalLayoutMode` (`server/src/services/smartReframeService.ts:2758`)
  2. `computeContentFramingDecision` (`server/src/services/smartReframeService.ts:2840`)
- **Unchanged:** YuNet/Haar detectors, sampling frequency, `associateTracks`, `selectDominantTrack`, `TRACK_CONFIDENCE_FLOOR` (`0.30`), `TRACK_ANCHOR_MIN_SAMPLE_RATIO` (`0.50`), `evaluateSplitEligibility`, `buildSplitPodcastFilter`, `LayoutPickerService`, `findStaticFacecamTrack`, `SMART_REFRAME_CONTENT_AWARE`, preview/export architecture.

---

## 2. Changed Files

1. `server/src/services/smartReframeService.ts` — `TRACK_ANCHOR_MIN_FACE_AREA`: `0.02` → `0.01` + JSDoc update (`+5 / -6` lines).
2. `server/src/tests/smallFaceThresholdFix.test.ts` — 6 focused regression tests covering `A3`, `F4`, `C3`, `D1–D3`, `D4`, and `F1`.
3. `docs/audits/P2-G1_SMALL_FACE_THRESHOLD_IMPLEMENTATION.md` — this implementation report.

---

## 3. Test Results

- **Focused + Core Reframe Suites (`8` test files, `44` tests):** **44/44 PASSED**
  - `smallFaceThresholdFix.test.ts`: **6/6 PASS** (`A3`, `F4`, `C3`, `D1–D3`, `D4`, `F1`)
  - `autoLayoutFalseSplitFix.test.ts`: **9/9 PASS**
  - `crowdFraming.test.ts`: **4/4 PASS**
  - `layoutProvenancePrecedence.test.ts`: **24/24 PASS**
  - `yunetPrimaryProduction.test.ts`: **1/1 PASS**
  - `splitSpeakerGeometry.test.ts`: **12/12 PASS**
  - `splitLayoutDimensionFix.test.ts`: **7/7 PASS**
  - `contentFramingDecision.test.ts`: **4/4 PASS**
- **Export & Preview Parity Suites (`3` test files, `38` tests):** **37/38 PASSED**
  - `exportResolution.test.ts`: **PASS**
  - `resolvedShotPreviewParity.test.ts`: **PASS**
  - `hypitOpenShortsAutoClipIntegration.test.ts`: **PASS** on all framing/split/layout suites; **1 known baseline failure** in Suite 6 (`COLD_OPEN_TIMING_REVIEW_REQUIRED` at `proEditorService.ts:2557`, unrelated to P2-G1).
- **TypeScript Compilation (`tsc --noEmit` in `server/`):** **0 errors** (`TSC_OK`).

---

## 4. 24-Clip P2-F Corpus Verification & Render Evidence

Ran all 24 P2-F corpus clips (`SMART_REFRAME_CONTENT_AWARE` unset):
- **`A3` (`v3.mp4`, wide indoor):** Recovered `blur` → **`track`** (`score = 0.582`). Rendered `1080×1920`, `h264`, `yuv420p`, `75` frames, `3.000s`, `renMs = 1200.67`, `decode = OK`. Visually verified in `A3_sheet.png`: subject + food prep cleanly centered across all 5 frames.
- **`F4` (`v6+v0+v3`, mixed-shot):** Recovered `blur` → **`track`** (`score = 0.383`, cuts `[3.12, 6]`). Rendered `1080×1920`, `h264`, `yuv420p`, `225` frames, `9.000s`, `renMs = 3461.00`, `decode = OK`. Visually verified in `F4_sheet.png`: each shot's subject is cleanly framed.
- **`C3` (320×180 corner facecam over aerial):** Stayed **`blur`** (`score = 0.639`, `0` regression). Rendered `1080×1920`, `h264`, `yuv420p`, `75` frames, `3.000s`, `renMs = 2145.53`, `decode = OK`. Visually verified in `C3_sheet.png`: full aerial scene + corner facecam preserved.
- **`D1`–`D4` (crowd clips):** All 4 stayed **`blur`** (`0` regression). Rendered `1080×1920`, `h264`, `yuv420p`, `decode = OK` (`D1`: `216`f/`3.604s`, `D2`: `171`f/`5.700s`, `D3`: `174`f/`5.800s`, `D4`: `174`f/`5.800s`). Visually verified in `D2_sheet.png`: full crowd + `@beastland` overlay preserved.
- **`F1` (`v6.mp4` distant basketball):** Stayed **`blur`** (`score = 0.357`). Rendered `1080×1920`, `h264`, `yuv420p`, `75` frames, `3.000s`, `renMs = 2138.10`, `decode = OK`. Visually verified in `F1_sheet.png`: full basketball court preserved.
- **All other 16 corpus clips (`A1, A2, A4, B1–B4, C1, C2, C4, E1–E4, F2, F3`):** Unchanged (`same:*`).

---

## 5. Preview/Export Parity & Performance

- **Preview/Export Parity:** Preview (`clipController.ts`) and export (`clipRenderService.ts`) both consume the persisted `reframe_tracks.layout_mode` produced by `determineOptimalLayoutMode`, so the `0.01` threshold applies identically to both paths.
- **Performance:** `TRACK_ANCHOR_MIN_FACE_AREA` is an in-memory JS comparison (`O(samples)`); CV analysis latencies across the 24 clips remained `290–1420 ms` with identical track counts and zero extra detector work.

---

## 6. Known Limitations & Remaining Issues

- Distant-action sports (`F1`, `0.14%–0.32%` face area) remain on `blur` (requires person/action tracking, not face-area threshold tuning).
- `findStaticFacecamTrack` under `screencast` genre hint and `LayoutPickerService` divergence on `track` vs `blur` (documented in P2-F) remain outside P2-G1 scope.
