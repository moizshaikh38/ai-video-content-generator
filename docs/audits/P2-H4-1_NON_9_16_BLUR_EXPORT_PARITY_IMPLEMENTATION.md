# P2-H4-1 — Non-9:16 Blur Export Parity Implementation Report

## 1. Verified Baseline SHA

`a9064f9f03395140587abef4bb3f25b4bab75a82` (`integrate/p2g1-small-face-threshold-fix`)

## 2. Branch and Worktree

- **Branch:** `p2h4-1/non-9-16-blur-export-parity`
- **Worktree:** `/Users/moizshaikh/vireo-p2h4-1-work`
- **Audit reference:** `docs/audits/P2-H4_REMAINING_AUTO_LAYOUT_PARITY_AUDIT.md` (in `/Users/moizshaikh/vireo-p2g1-integrate-work`)

## 3. Root Cause Evidence

In `server/src/services/proEditorService.ts:1021-1024`, `if (effLayout === 'blur')` unconditionally returned `SmartReframeService.buildBlurBackgroundFilter` regardless of `ratio`. In contrast, `ClipRenderService.resolveReframeDecision` (`clipRenderService.ts:1654, 1719, 1741`) and `SmartReframeService.buildLayoutCropFilter` (`smartReframeService.ts:2963-3005`) gate `layoutMode === 'blur'` to `aspectRatio === '9:16'` only, falling through to `buildSmartCropFilter` (or `centerCrop()` for low-confidence/no-face genre fallback) on `1:1`, `4:5`, and `16:9`.

## 4. Files Changed

- `server/src/services/proEditorService.ts`
- `server/src/tests/non916BlurExportParity.test.ts`
- `docs/audits/P2-H4-1_NON_9_16_BLUR_EXPORT_PARITY_IMPLEMENTATION.md`

## 5. Exact Fix

Gated the `effLayout === 'blur'` branch in `ProEditorService.buildSliceCropFilter` (`server/src/services/proEditorService.ts:1021`) to `if (effLayout === 'blur' && ratio === '9:16')`.

- `9:16` `blur` behavior is preserved (`buildBlurBackgroundFilter`).
- `1:1`, `4:5`, and `16:9` fall through to the standard tracking/confidence-floor crop path (`buildSmartCropFilter` / `buildCropFilter(0.5, 0.5)`), aligning Pro Export with Quick Export.
- Manual `item.crop.mode === 'blur'` (line 949) and non-blur layouts (`track`, `split`) remain unchanged.

## 6. Aspect-Ratio Verification Matrix

| Aspect Ratio | Pro Export (`hasBlur`) | Quick Export (`hasBlur`) | Output Geometry | Parity |
| --- | --- | --- | --- | --- |
| `9:16` | `true` (`boxblur`) | `true` (`boxblur`) | `1080x1920` | Match |
| `1:1` | `false` (`buildSmartCropFilter`) | `false` (`buildSmartCropFilter`) | `1080x1080` | Match |
| `4:5` | `false` (`buildSmartCropFilter`) | `false` (`buildSmartCropFilter`) | `1080x1920` | Match |
| `16:9` | `false` (`buildSmartCropFilter`) | `false` (`buildSmartCropFilter`) | `1920x1080` | Match |

## 7. Test Results & Regression Suites

- **Frontend `npx tsc --noEmit`:** `0` errors (`FRONTEND_TSC_OK`)
- **Server `npx tsc --noEmit`:** `0` errors (`SERVER_TSC_OK`)
- **New P2-H4-1 suite (`server/src/tests/non916BlurExportParity.test.ts`):** **2/2 passed**
- **Regression suites:**
  - `smallFaceThresholdFix.test.ts`: **6/6 passed**
  - `autoSplitPreviewParity.test.ts`: **4/4 passed**
  - `genreLivePreviewParity.test.ts`: **3/3 passed**
  - `watchStreamingGenres.test.ts`: **6/6 passed**
  - `layoutProvenancePrecedence.test.ts`: **24/24 assertions passed**
  - `autoLayoutFalseSplitFix.test.ts`: **9/9 passed**
  - `contentFramingDecision.test.ts`: **4/4 passed**
  - `resolvedShotPreviewParity.test.ts`: **5/5 passed**
  - `exportResolution.test.ts`: **7/7 passed**

## 8. FFmpeg Filter Graph & Actual Render Verification

Rendered deterministic `1920x1080` `testsrc2` media across all 4 aspect ratios for both Quick Export and Pro Export in `/tmp/p2h4_1_renders/`, verified decode (`ffmpeg -v error -i <mp4> -f null -`), probed with `ffprobe`, and visually inspected extracted frames:
- `9x16_quick` & `9x16_pro`: `1080x1920`, `h264`, `yuv420p`, `60` frames, `2.00s`, `hasBlur=true`
- `1x1_quick` & `1x1_pro`: `1080x1080`, `h264`, `yuv420p`, `50` frames, `2.00s`, `hasBlur=false` (visually identical square crop)
- `4x5_quick` & `4x5_pro`: `1080x1920`, `h264`, `yuv420p`, `50` frames, `2.00s`, `hasBlur=false`
- `16x9_quick` & `16x9_pro`: `1920x1080`, `h264`, `yuv420p`, `50` frames, `2.00s`, `hasBlur=false` (sharp full frame)

## 9. Known Limitations

- When `layout_mode_source === 'auto'` and `detected_face_count === 0`, Quick Export's `centerCrop()` helper applies `buildBackdropFitChain` (`autosafe_bgs`), whereas Pro Export's `isLowConfidenceTrack` branch (`proEditorService.ts:1094`) returns `buildCropFilter(ratio, { focusX: 0.5, focusY: 0.5 })`; `P2-H4-1` specifically targets the `effLayout === 'blur'` branch (`proEditorService.ts:1021`).
- `P2H4-2` (mobile label in `PreviewCanvas.tsx:1356`) and `P2H3-2` (`GENRE_SCENES` copy) remain untouched and out of scope.

## 10. Independent Reviewer Verdict

- **Reviewer:** Independent P2-H4-1 Implementation Reviewer (`44243d20-7922-442a-b9ba-7fffa6b2ffab`)
- **Verdict:** **APPROVED**
- **Verified:** Git safety & isolation (`p2h4-1/non-9-16-blur-export-parity`, clean working tree, 3 authorized files only, prohibited scope untouched, integration and `main`/`origin/main` untouched), `proEditorService.ts:1021`, `non916BlurExportParity.test.ts`, and rendered frames in `/tmp/p2h4_1_renders/`.

## 11. Commit SHA

Committed on `p2h4-1/non-9-16-blur-export-parity` (see `git rev-parse HEAD` in `/Users/moizshaikh/vireo-p2h4-1-work`).

## 12. Git Safety Confirmation

- All work isolated in `/Users/moizshaikh/vireo-p2h4-1-work` on `p2h4-1/non-9-16-blur-export-parity`.
- Temporary symlinks removed; clean working tree verified.
- `/Users/moizshaikh/vireo-p2g1-integrate-work`, `main`, and `origin/main` remain untouched; nothing pushed or merged.
