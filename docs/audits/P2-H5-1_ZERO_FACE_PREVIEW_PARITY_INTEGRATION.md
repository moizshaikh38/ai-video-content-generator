# P2-H5-1 — Zero-Face Preview Parity Integration Report

## A. Integration Metadata

- **Date/Time:** 2026-11-28 18:07 IST
- **Integration Worktree:** `/Users/moizshaikh/vireo-p2g1-integrate-work`
- **Integration Branch:** `integrate/p2g1-small-face-threshold-fix`
- **Baseline Commit:** `73d4910a199de3fac5368d949085ffd4edd680c2`
- **Source Implementation Commit:** `0bcaccbb980113dec62ddacc9c5c136a80b3c45c` (`p2h5-1/zero-face-preview-parity` in `/Users/moizshaikh/vireo-p2h5-1-work`)
- **Final Integration Commit:** Committed as `Integrate P2-H5-1 zero-face preview parity` on `integrate/p2g1-small-face-threshold-fix` (see `git log -1` for SHA)

---

## B. Integrated Changes

- **Files Integrated:**
  - `server/src/shared/automaticPreviewFallback.ts`
  - `src/components/editor/PreviewCanvas.tsx`
  - `server/src/tests/zeroFacePreviewParity.test.ts`
  - `docs/audits/P2-H5-1_ZERO_FACE_PREVIEW_PARITY_IMPLEMENTATION.md`
  - `docs/audits/P2-H5-1_ZERO_FACE_PREVIEW_PARITY_INTEGRATION.md` (this report)
- **Functional, Preview, & Geometry Changes:**
  - Added `resolveLowConfidencePreviewFallback()` in `server/src/shared/automaticPreviewFallback.ts` to align `PreviewCanvas.tsx` with Quick Export (`ClipRenderService.resolveReframeDecision`) and Pro Export (`ProEditorService.buildSliceCropFilter`) when `detected_face_count === 0` or `dominant_score < 0.3`.
  - Updated `PreviewCanvas.tsx` (`lowConfidenceFallback`, `lowConfidenceAuto43Band`, and `backdropInset`) using existing `FIT_BAND_ASPECT` (`4:3`) and `automaticFitFocusY(project.canvas.aspect_ratio)`.
- **Expected Behavior by Aspect Ratio & Layout Source (Low-Confidence / Zero-Face Track):**
  - `9:16` (`auto`, `genre_recommendation`, `user`): `useBlurredFallback: true, useAuto43Band: false` (blurred backdrop + `contain`, preserved).
  - `1:1`, `4:5`, `16:9` with `layout_mode_source === 'auto'`: `useBlurredFallback: true, useAuto43Band: true` (blurred backdrop + `4:3` foreground band with `automaticFitFocusY`, `objectFit: 'cover'`).
  - `1:1`, `4:5`, `16:9` with `layout_mode_source !== 'auto'` (`genre_recommendation`, `user`): `useBlurredFallback: false, useAuto43Band: false` (center cover crop `50% 50%`, `objectFit: 'cover'`, no blur backdrop).
  - Normal confidence (`dominant_score >= 0.3`): `useBlurredFallback: false, useAuto43Band: false`.

---

## C. Verification

| Test | Result | Evidence |
|---|---|---|
| Frontend TypeScript | **PASS** | `./node_modules/.bin/tsc --noEmit` exited `0` |
| Backend TypeScript | **PASS** | `./server/node_modules/.bin/tsc -p server/tsconfig.json --noEmit` exited `0` |
| P2-H5-1 regression | **PASS** | `server/src/tests/zeroFacePreviewParity.test.ts` — 3/3 passed (`auto`, `genre_recommendation`, `user`; `9:16`, `1:1`, `4:5`, `16:9`; zero-face, `0.2`, `no_ready_track`, `0.85`) |
| Genre parity | **PASS** | `genreLivePreviewParity.test.ts`, `layoutProvenancePrecedence.test.ts`, `contentFramingDecision.test.ts`, `resolvedShotPreviewParity.test.ts` all passed |
| Watch/streaming parity | **PASS** | `watchStreamingGenres.test.ts` passed |
| Export parity | **PASS** | `exportResolution.test.ts` and `non916BlurExportParity.test.ts` passed |
| CV tests | **BLOCKED** | `autoSplitPreviewParity.test.ts` (3/4 pass, 1 CV subtest failed), `smallFaceThresholdFix.test.ts`, `autoLayoutFalseSplitFix.test.ts` failed with `CV_ANALYZER_FAILED: ModuleNotFoundError: No module named 'cv2'` in `/opt/homebrew/bin/python3` (environment limitation, not code regression) |
| FFmpeg renders | **PASS** | Quick & Pro renders for `auto` (`9:16`, `1:1`, `4:5`) and `genre_recommendation` (`1:1`, `4:5`, `16:9`) in `/tmp/p2h5_1_int_renders/` all decoded cleanly (`ffmpeg -v error -i ... -f null -`) |
| FFprobe | **PASS** | Verified exact `h264` dimensions (`1080x1920`, `1080x1080`, `1920x1080`) across all 12 renders |
| Frame inspection | **PASS** | Visually inspected PNG frames (`auto_9x16_quick.png`, `auto_1x1_quick.png`, `auto_4x5_quick.png`, `genre_1x1_quick.png`, `genre_4x5_quick.png`) |

---

## D. Regression Review

- **P2-G1 (small-face threshold fix):** No changes to `TRACK_CONFIDENCE_FLOOR` (`0.3`), `isLowConfidenceTrack`, or small-face thresholds (`smallFaceThresholdFix.test.ts` blocked only by missing `cv2` in local Python).
- **P2-H1 (persisted layout preview/split parity):** `autoSplitPreviewParity.test.ts` non-CV API & precedence tests (3/3) passed; split layout handling in `PreviewCanvas.tsx` untouched.
- **P2-H2 (genre live-preview parity):** `genreLivePreviewParity.test.ts` passed.
- **P2-H3 (watch_party/streaming blur mapping):** `watchStreamingGenres.test.ts` passed.
- **P2-H4-1 (non-9:16 Blur Pro/Quick Export parity):** `non916BlurExportParity.test.ts` passed; Quick Export and Pro Export were not modified.

---

## E. Limitations

- **Browser DOM Rendering:** Actual headless browser DOM rendering of `PreviewCanvas.tsx` was not executed; preview parity is verified via the shared `resolveLowConfidencePreviewFallback` helper, `backdropInset` 4:3 geometry calculations (`FIT_BAND_ASPECT` + `automaticFitFocusY`), and TypeScript compilation.
- **Local Python `cv2`:** `/opt/homebrew/bin/python3` lacks `cv2`, blocking CV-dependent corpus subtests (`autoSplitPreviewParity` B1/B2, `smallFaceThresholdFix`, `autoLayoutFalseSplitFix`).

---

## F. Independent Review

**Verdict:** `APPROVED` (Independent read-only integration reviewer `e1aa380c-79c7-4cde-ac1f-2bc6663c6634`, 2026-11-28)

- Confirmed branch `integrate/p2g1-small-face-threshold-fix`, parent `73d4910a199de3fac5368d949085ffd4edd680c2`, exact 5 integrated files, untouched `main` & `origin/main` (`923d16ab7ae3448782f172a3da7e49b921b92faa`), and preserved untracked audit reports (`P2-H3`, `P2-H4`, `P2-H5`).
- Confirmed integrated diff in `automaticPreviewFallback.ts`, `PreviewCanvas.tsx`, and `zeroFacePreviewParity.test.ts`, plus rendered frames (`auto_1x1_quick.png`, `genre_1x1_quick.png`).

---

## G. Git Safety

- `main` (`923d16ab7ae3448782f172a3da7e49b921b92faa`): untouched.
- `origin/main` (`923d16ab7ae3448782f172a3da7e49b921b92faa`): untouched.
- No push performed.
- Existing untracked audit reports (`P2-H3_WATCH_PARTY_STREAMING_GENRE_MAPPING_AUDIT.md`, `P2-H4_REMAINING_AUTO_LAYOUT_PARITY_AUDIT.md`, `P2-H5_ZERO_FACE_DETECTION_CROP_PARITY_AUDIT.md`) preserved intact.
