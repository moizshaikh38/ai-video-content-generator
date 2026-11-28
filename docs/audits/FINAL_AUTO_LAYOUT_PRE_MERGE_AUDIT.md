# VireoClip — Final Comprehensive Auto Layout Pre-Merge Audit

**Date:** 2026-11-29  
**Audit Mode:** Strictly READ-ONLY (one uniquely named audit report artifact; zero application/test/dependency changes)  
**Overall Merge Recommendation:** **READY WITH NON-BLOCKING NOTES**

---

## 1. Executive Summary

Across **P2-G1**, **P2-H1**, **P2-H2**, **P2-H3**, **P2-H4-1**, and **P2-H5-1**, the accumulated Auto Layout fixes on `integrate/p2g1-small-face-threshold-fix` are well-scoped, mathematically consistent across their target paths, regression-free across all 47 automated tests (including 19 CV-backed tests in `/tmp/p2_cv_venv`), and verified via FFmpeg/ffprobe renders and real headless Chrome (`puppeteer-core`) `PreviewCanvas` E2E execution.

No **P0** or **P1** defects were found. One pre-existing **P2** aspect-dimension gap (`designCanvas('4:5')` returning `1080x1920` instead of `1080x1350` in `server/src/shared/renderResolution.ts:49-53`) and two **P3** non-blocking parity/dormant-branch notes (`proEditorService.ts:1093` dormant `isLowConfidenceTrack` branch; `PreviewCanvas.tsx` explicit `primaryLayoutMode === 'blur'` at non-9:16) are documented below. None block merging the P2 Auto Layout fixes.

---

## 2. Git Baseline

- **Worktree:** `/Users/moizshaikh/vireo-p2g1-integrate-work`
- **Branch:** `integrate/p2g1-small-face-threshold-fix`
- **HEAD (at audit start):** `1cba795ef08c8a3215fc04fbcce1ac848a0b0734` (`Verify P2 Auto Layout CV and browser parity`)
- **`main`:** `923d16ab7ae3448782f172a3da7e49b921b92faa` (untouched)
- **`origin/main`:** `923d16ab7ae3448782f172a3da7e49b921b92faa` (untouched)
- **Worktree Status:** Clean except for the 3 preserved untracked audit reports (`P2-H3_WATCH_PARTY_STREAMING_GENRE_MAPPING_AUDIT.md`, `P2-H4_REMAINING_AUTO_LAYOUT_PARITY_AUDIT.md`, `P2-H5_ZERO_FACE_DETECTION_CROP_PARITY_AUDIT.md`) and this new report. Zero pushes performed.

---

## 3. Integrated Fixes (P2-G1 through P2-H5-1)

| ID | Commit | Summary |
|---|---|---|
| **P2-G1** | `bf9e7f99` (+ report `da61101b`) | Lowered `SmartReframeService.TRACK_ANCHOR_MIN_FACE_AREA` from `0.02` to `0.01` (`smartReframeService.ts:2818`) so wide indoor talking heads (`~1.26%`) recover to `track` without regressing corner facecams (`~0.55%`) or distant crowds (`~0.26%`). |
| **P2-H1** | `a4b4b4e7` (+ report `a0db2e74`) | Exposed persisted `track.layout_mode` in `getClipReframe` (`clipController.ts`) and wired `effectiveContentLayout` / `previewLayoutForResolvedShot` across `EditorShell.tsx` and `PreviewCanvas.tsx` for Auto Split preview/export parity. |
| **P2-H2** | `a207c70a` (+ report `b03ba117`) | Mapped `getGenreLayoutMode()` `'track'` to `'face_track'` in `NewProjectPage.tsx` and supported `'track'` in `LivePreviewPanel.tsx` so genre-derived track layouts render `Face tracking` instead of falling back to `Center`. |
| **P2-H3** | `7611f7a1` (+ report `a9064f9f`) | Added `watch_party: 'blur'` and `streaming: 'blur'` to `src/lib/genreLayoutModes.ts`, aligning frontend live preview with `GENRE_PROFILES` in `genreIntelligenceService.ts`. |
| **P2-H4-1** | `e6b4d640` (+ report `73d4910a`) | Gated `ProEditorService.buildSliceCropFilter` (`proEditorService.ts:1021`) to `effLayout === 'blur' && ratio === '9:16'`, aligning Pro Export non-9:16 (`1:1`, `4:5`, `16:9`) blur fallback with Quick Export. |
| **P2-H5-1** | `e5680a9b` | Added `resolveLowConfidencePreviewFallback()` in `server/src/shared/automaticPreviewFallback.ts` and wired `lowConfidenceFallback` + `lowConfidenceAuto43Band` (`backdropInset` `4:3` band) in `PreviewCanvas.tsx` for zero-face/low-confidence preview/export parity. |

---

## 4. Architecture Map (Source-Grounded)

1. **Media & CV Analysis:** Source video → `SmartReframeService.runCvAnalyzer` (`execFile` invoking `server/python/smart_reframe.py` via `PYTHON_PATH` / `getPythonPath()` at `smartReframeService.ts:3010`) → YuNet/face & person detections → `associateTracks` → `TRACK_ANCHOR_MIN_FACE_AREA = 0.01` (`2818`), `TRACK_ANCHOR_MIN_SAMPLE_RATIO = 0.5` (`2823`), `TRACK_CONFIDENCE_FLOOR = 0.3` (`1656`).
2. **Framing & Provenance:** `computeContentFramingDecision` (`2836`) + `GENRE_PROFILES` (`genreIntelligenceService.ts:229-249`) + `resolveLayoutWithProvenance` (`2843`) → persisted `reframe_tracks.layout_mode` & `clip.crop_config.layout_mode_source` (`auto`, `genre_recommendation`, `user`, `legacy_unknown`).
3. **Live Preview (New Project):** `NewProjectPage.tsx:480-485` → `getGenreLayoutMode()` (`src/lib/genreLayoutModes.ts`) → `LivePreviewPanel.tsx`.
4. **Pro Editor Preview:** `clipController.ts:1430-1474` (`getClipReframe`, `lowConfidenceTrack`, `layoutMode`) → `EditorShell.tsx:324, 2094` → `PreviewCanvas.tsx:534, 704, 799-809, 1279-1294, 1609, 1660, 1670` (`resolveLowConfidencePreviewFallback`, `FIT_BAND_ASPECT`, `automaticFitFocusY`).
5. **Quick Export:** `ClipRenderService.resolveReframeDecision` (`clipRenderService.ts:1596-1785`) → `centerCrop()` (`1609`), zero-face (`1649-1666`), low-confidence (`1710-1740`), `buildLayoutCropFilter` (`1741`).
6. **Pro Export:** `ProEditorService.buildSliceCropFilter` (`proEditorService.ts:899-1138`) → `hasUsableTrack` (`981-989`), `effLayout === 'blur' && ratio === '9:16'` (`1021`), `!hasUsableTrack` fallback (`1134-1135`).

---

## 5. Individual Fix Audit Summary

- **P2-G1:** `0.01` face-area threshold (`>= 50%` samples) cleanly separates talking heads (`1.26%`) from facecams (`0.55%`) and crowds (`0.26%`). Consistent across `determineOptimalLayoutMode` and `computeContentFramingDecision`.
- **P2-H1:** `getClipReframe` exposes persisted `layoutMode` without overriding manual crops, `contentFramingDecision`, or `shotComposition`.
- **P2-H2 & P2-H3:** `NewProjectPage.tsx` maps `'track'` → `'face_track'` and `genreLayoutModes.ts` maps `watch_party` / `streaming` → `'blur'`, matching `GENRE_PROFILES` without leaking into other genres.
- **P2-H4-1:** `proEditorService.ts:1021` (`effLayout === 'blur' && ratio === '9:16'`) preserves `9:16` blur and matches Quick Export on `1:1`, `4:5`, `16:9`.
- **P2-H5-1:** `resolveLowConfidencePreviewFallback()` + `backdropInset` match Quick/Pro Export across `auto` (`1:1`/`4:5`/`16:9` 4:3 band + blur, `9:16` blur+`contain`), `genre_recommendation`/`user` (`1:1`/`4:5`/`16:9` center cover crop, `9:16` blur+`contain`), and normal confidence (`>= 0.3`, fallback inactive).

---

## 6. Cross-Fix Interaction & Geometry Audit

- **Small-face + Zero-face + Genre:** Tracks failing `TRACK_ANCHOR_MIN_FACE_AREA = 0.01` degrade to `blur` (`9:16`) or `centerCrop()` (non-9:16); `PreviewCanvas` matches via `lowConfidenceTrack` + `resolveLowConfidencePreviewFallback`.
- **Manual / User Override Precedence:** `hasManualCrop` (`baseVideoItem?.crop`) and `primaryLayoutMode !== 'track'` (`split`, `screencast`) bypass `lowConfidenceFallback` cleanly; `user` layout source at non-9:16 resolves to center cover crop rather than forced blur.
- **Persisted Split + Low Confidence:** `primaryLayoutMode === 'split'` prevents `lowConfidenceFallback` and `lowConfidenceAuto43Band` from activating.
- **Geometry Consistency:** `FIT_BAND_ASPECT = 4/3` and `automaticFitFocusY(ratio)` (`0.5` for `1:1`/`16:9`, `0.42` for `9:16`/`4:5`) match between `PreviewCanvas.tsx` (`480x360` at `top: 60px` for `1:1`; `384x288` at `top: 80.64px` for `4:5`) and `buildBackdropFitChain`.
- **Pre-existing `4:5` Export Canvas Gap (`AUDIT-1`):** `designCanvas('4:5')` in `server/src/shared/renderResolution.ts:49-53` falls through to `{ width: 1080, height: 1920 }` instead of `1080x1350`, whereas `PreviewCanvas` renders a `4:5` (`384x480`) stage.

---

## 7. Genre & Aspect Ratio Matrix

| Genre / Source | Confidence | `9:16` | `1:1` | `4:5` | `16:9` |
|---|---|---|---|---|---|
| `auto` | Zero-face / Low (`<0.3`) | Blur + `contain` (**Verified**: E2E + FFmpeg) | 4:3 band + blur (**Verified**: E2E + FFmpeg + Test) | 4:3 band (`0.42`) + blur (**Verified**: E2E; Export uses `1080x1920` per `AUDIT-1`) | 4:3/full blur fit (**Verified**: FFmpeg + Test) |
| `genre_recommendation` (`general`, etc.) | Zero-face / Low (`<0.3`) | Blur + `contain` (**Verified**: Test) | Center `cover` crop, no blur (**Verified**: E2E + FFmpeg + Test) | Center `cover` crop, no blur (**Verified**: E2E + FFmpeg + Test) | Center `cover` crop, no blur (**Verified**: FFmpeg + Test) |
| `user` (`layout_mode: 'track'`) | Zero-face / Low (`<0.3`) | Blur + `contain` (**Verified**: Test) | Center `cover` crop, no blur (**Verified**: Test) | Center `cover` crop, no blur (**Verified**: Test) | Center `cover` crop, no blur (**Verified**: Test) |
| `watch_party` / `streaming` | Normal / Live Preview | `Blur bg` live preview + `9:16` blur (**Verified**: Test) | Quick & Pro Export aligned (**Verified**: `non916BlurExportParity`) | Quick & Pro Export aligned (**Verified**: `non916BlurExportParity`) | Quick & Pro Export aligned (**Verified**: `non916BlurExportParity`) |
| `podcast_interview` (`split`) | Normal (2 speakers) | Split stack (**Verified**: CV `autoSplitPreviewParity` 4/4) | Split (**Not E2E tested**) | Split (**Not E2E tested**) | Split (**Not E2E tested**) |
| `auto` (`score = 0.85`) | Normal (`>= 0.3`) | Smart track (**Verified**: CV `smallFaceThresholdFix`) | Smart track `cover` (`15.71% 50%`, no blur) (**Verified**: E2E + Test) | Smart track (**Verified**: Test) | Smart track (**Verified**: Test) |

---

## 8. CV, Browser E2E, Test Quality, Performance & Security

- **CV & Regression Suite (`P2_AUTO_LAYOUT_CV_AND_BROWSER_VERIFICATION.md`):** 47/47 tests passed across all 11 suites (`PYTHON_PATH=/tmp/p2_cv_venv/bin/python3`, `cv2 4.14.0`, `numpy 2.5.5`), plus Root & Server `tsc --noEmit` PASS.
- **Browser E2E (`puppeteer-core` + headless Chrome on `/clips/:clipId/edit`):** All 6 scenarios (`A`–`F`) verified with DOM/computed CSS metrics and visually inspected PNG screenshots in `/tmp/p2_e2e/`.
- **Performance & Stability:** `resolveLowConfidencePreviewFallback` and `backdropInset` are pure O(1) computations with no added effects, timers, or DOM nodes.
- **Security & Data Safety:** `SmartReframeService.runCvAnalyzer` uses `execFile` (no shell injection) with timeouts; numeric dimension clamps remain intact.

---

## 9. Findings (Sorted by Severity)

| ID | Severity | Location | Summary | Blocks Merge? |
|---|---|---|---|---|
| **AUDIT-1** | **P2 (Medium)** | `server/src/shared/renderResolution.ts:49-53` | Pre-existing: `designCanvas('4:5')` returns `{ width: 1080, height: 1920 }` instead of `{ width: 1080, height: 1350 }`, causing `4:5` Quick/Pro exports to emit `9:16` dimensions while `PreviewCanvas` displays `4:5`. Not introduced by P2-G1..P2-H5-1. | **No** (pre-existing; follow-up recommended) |
| **AUDIT-2** | **P3 (Low)** | `server/src/services/proEditorService.ts:1093`; `PreviewCanvas.tsx:1588,1649` | (a) Dormant `isLowConfidenceTrack` branch at `proEditorService.ts:1093` omits `layout_mode_source === 'auto'` check (unreachable in normal flow because `resolveReframeDecision` returns `fallback_center` first). (b) Explicit `primaryLayoutMode === 'blur'` at non-9:16 still renders blur+`contain` in `PreviewCanvas` while exports use center/backdrop fit. | **No** |
| **AUDIT-3** | **P4 (Informational)** | Local Python env; `src/lib/genreLayoutModes.ts` | `/opt/homebrew/bin/python3` lacks `cv2` (requires `PYTHON_PATH` venv); `genreLayoutModes.ts` duplicates `GENRE_PROFILES` keys (guarded by tests). | **No** |

---

## 10. Merge Readiness

**Verdict:** **READY WITH NON-BLOCKING NOTES**

All 6 integrated fixes (**P2-G1**, **P2-H1**, **P2-H2**, **P2-H3**, **P2-H4-1**, **P2-H5-1**) are verified end-to-end with 47/47 passing tests, TypeScript clean, FFmpeg/ffprobe verification, and real headless Chrome `PreviewCanvas` E2E screenshots. The only P2 item (`AUDIT-1`: `designCanvas('4:5')`) is pre-existing and orthogonal to this integration batch; track it as a separate follow-up fix.

---

## 11. Outstanding Verification & Git Safety

- Browser E2E used mocked `/api/clips/:clipId/*` responses and synthetic `testsrc2` media; CV tests used `/tmp/p2_cv_venv`.
- `main` and `origin/main` remain untouched at `923d16ab7ae3448782f172a3da7e49b921b92faa`; no push performed; preserved untracked audit reports intact.

---

## 12. Independent Review Verdict

**Verdict:** `APPROVED` (Independent read-only reviewer `61217486-100d-4cc3-9cff-58fceb30faa6`, 2026-11-29)

- Agrees with **`READY WITH NON-BLOCKING NOTES`** merge recommendation.
- Independently verified Git baseline, preserved untracked audit reports, `renderResolution.ts:49-53` (`AUDIT-1`), `smartReframeService.ts` thresholds, `genreLayoutModes.ts`, `proEditorService.ts:1021, 1093` (`AUDIT-2(a)`), and `automaticPreviewFallback.ts` / `PreviewCanvas.tsx` (`AUDIT-2(b)`).
