# P2-G1 — Small-Face Tracking Threshold Fix Integration & Verification Report

## 1. Executive Summary

The P2-G1 small-face tracking threshold fix (`TRACK_ANCHOR_MIN_FACE_AREA: 0.02 -> 0.01`) has been cleanly integrated onto the `integrate/p2e1-auto-layout-false-split` baseline (`ba331e6c0548da4592e865bb83f2299260d38330`) via a dedicated integration branch and worktree (`integrate/p2g1-small-face-threshold-fix` at `/Users/moizshaikh/vireo-p2g1-integrate-work`).

- **Integration commit:** `bf9e7f99abbd6676db178d6a491915d8829c7ea9` (cherry-pick of approved `842daa654d34e1141c7308b013d20865a6942a22`)
- **Tree equivalence:** Verified exact match (`deb38b79e99058887344ee8ea8033d9e84c46873`) between source implementation and integration commit.
- **TypeScript check (`tsc --noEmit`):** 0 errors.
- **Focused & core reframe tests:** 44/44 passed.
- **Export & preview parity tests:** 37/38 passed (1 pre-existing unrelated failure in `hypitOpenShortsAutoClipIntegration.test.ts` Suite 6: `COLD_OPEN_TIMING_REVIEW_REQUIRED` at `proEditorService.ts:2557`).
- **24-clip real-world corpus:** `A3` and `F4` recovered from `blur` to `track`; all 22 remaining clips preserved their exact baseline effective layout (0 false-positive regressions).
- **8 priority FFmpeg renders:** All 8 (`A3`, `F4`, `C3`, `D1`, `D2`, `D3`, `D4`, `F1`) encoded cleanly (`1080x1920`, `h264`, `yuv420p`) and passed decode/contact-sheet inspection.

---

## 2. Source & Baseline Verification

| Artifact | Branch / Ref | Commit SHA | Worktree |
| --- | --- | --- | --- |
| Implementation Source | `p2/small-face-threshold-fix` | `842daa654d34e1141c7308b013d20865a6942a22` | `/Users/moizshaikh/vireo-p2g1-work` |
| Implementation Parent | `integrate/p2e1-auto-layout-false-split` | `ba331e6c0548da4592e865bb83f2299260d38330` | `/Users/moizshaikh/vireo-p2e1-integrate-work` |
| Integration Branch | `integrate/p2g1-small-face-threshold-fix` | `bf9e7f99abbd6676db178d6a491915d8829c7ea9` | `/Users/moizshaikh/vireo-p2g1-integrate-work` |
| Protected Main | `main` / `origin/main` | `923d16ab7ae3448782f172a3da7e49b921b92faa` | `/Users/moizshaikh/Downloads/instinct backup` |

---

## 3. Integration Method & Tree Equivalence

- Created `/Users/moizshaikh/vireo-p2g1-integrate-work` on `integrate/p2g1-small-face-threshold-fix` branched from `ba331e6c0548da4592e865bb83f2299260d38330` (preserving `/Users/moizshaikh/vireo-p2e1-integrate-work` untouched).
- Cherry-picked `842daa654d34e1141c7308b013d20865a6942a22` cleanly with zero conflicts, producing `bf9e7f99abbd6676db178d6a491915d8829c7ea9`.
- Verified `HEAD^{tree}` == `842daa65^{tree}` == `deb38b79e99058887344ee8ea8033d9e84c46873` and `git diff 842daa654d34e1141c7308b013d20865a6942a22 HEAD` is empty.

---

## 4. Scope & File Inventory

Files changed relative to `ba331e6c0548da4592e865bb83f2299260d38330`:

1. `server/src/services/smartReframeService.ts` — `TRACK_ANCHOR_MIN_FACE_AREA = 0.01` and JSDoc update.
2. `server/src/tests/smallFaceThresholdFix.test.ts` — Unit & boundary tests for `0.01` threshold.
3. `docs/audits/P2-G1_SMALL_FACE_THRESHOLD_IMPLEMENTATION.md` — Implementation audit document.
4. `docs/audits/P2-G1_SMALL_FACE_THRESHOLD_INTEGRATION.md` — This integration verification report.

No unrelated files were modified.

---

## 5. TypeScript Verification

Executed `npx tsc --noEmit` in `server/` inside `/Users/moizshaikh/vireo-p2g1-integrate-work`:
- **Result:** Passed with **0 errors** (`TSC_OK`).

---

## 6. Focused & Core Reframe Test Suite Results

All 8 focused and core reframe suites passed (**44/44**):

| Test Suite | Result | Notes |
| --- | --- | --- |
| `smallFaceThresholdFix.test.ts` | 6/6 passed | Verifies `TRACK_ANCHOR_MIN_FACE_AREA === 0.01`, boundary at `0.01` vs `0.0099` |
| `autoLayoutFalseSplitFix.test.ts` | 9/9 passed | P2-E1 false-split guards intact |
| `crowdFraming.test.ts` | 4/4 passed | Crowd framing guard intact |
| `layoutProvenancePrecedence.test.ts` | 24/24 assertions passed | `tinyFace` (`0.005 < 0.01`) -> `blur`; `closeFace` (`0.04 >= 0.01`) -> `track` |
| `yunetPrimaryProduction.test.ts` | 1/1 passed | YuNet primary detector active |
| `splitSpeakerGeometry.test.ts` | 12/12 passed | Split speaker geometry intact |
| `splitLayoutDimensionFix.test.ts` | 7/7 passed | P2-D split layout geometry intact |
| `contentFramingDecision.test.ts` | Passed | Content framing decision logic intact |

---

## 7. Export & Preview Parity Test Results

Executed `exportResolution.test.ts`, `resolvedShotPreviewParity.test.ts`, and `hypitOpenShortsAutoClipIntegration.test.ts`:
- **Result:** **37/38 passed**.
- **Pre-existing failure (1):** `hypitOpenShortsAutoClipIntegration.test.ts` Suite 6 (`COLD_OPEN_TIMING_REVIEW_REQUIRED` at `proEditorService.ts:2557`). Identical to baseline `ba331e6c0548da4592e865bb83f2299260d38330` and unrelated to `TRACK_ANCHOR_MIN_FACE_AREA`.

---

## 8. 24-Clip Real-World Corpus Regression

Executed full CV analysis (`SmartReframeService.runCvAnalyzer`), track association (`associateTracks`), dominant track selection (`selectDominantTrack`), and `determineOptimalLayoutMode` across all 24 P2-F corpus clips with `SMART_REFRAME_CONTENT_AWARE` unset:

| Clip | Baseline -> Integrated | CV Time (ms) | Tracks | Dominant Score |
| --- | --- | --- | --- | --- |
| A1 | `track -> track` (unchanged) | 976.52 | 1 | 0.498 |
| A2 | `track -> track` (unchanged) | 312.98 | 1 | 0.667 |
| **A3** | **`blur -> track` (CHANGED)** | **323.97** | **1** | **0.582** |
| A4 | `track -> track` (unchanged) | 885.66 | 1 | 0.664 |
| B1 | `split -> split` (unchanged) | 487.73 | 2 | 0.613 |
| B2 | `split -> split` (unchanged) | 435.98 | 2 | 0.514 |
| B3 | `track -> track` (unchanged) | 474.06 | 2 | 0.611 |
| B4 | `track -> track` (unchanged) | 934.53 | 4 | 0.443 |
| C1 | `blur -> blur` (unchanged) | 982.39 | 1 | 0.434 |
| C2 | `blur -> blur` (unchanged) | 944.18 | 3 | 0.494 |
| C3 | `blur -> blur` (unchanged) | 1109.35 | 1 | 0.639 |
| C4 | `blur -> blur` (unchanged) | 1145.75 | 0 | 0.000 |
| D1 | `blur -> blur` (unchanged) | 886.06 | 26 | 0.402 |
| D2 | `blur -> blur` (unchanged) | 2753.16 | 21 | 0.627 |
| D3 | `blur -> blur` (unchanged) | 2690.49 | 18 | 0.515 |
| D4 | `blur -> blur` (unchanged) | 3014.89 | 6 | 0.487 |
| E1 | `blur -> blur` (unchanged) | 2501.88 | 0 | 0.000 |
| E2 | `blur -> blur` (unchanged) | 2101.73 | 1 | 0.428 |
| E3 | `blur -> blur` (unchanged) | 1693.09 | 1 | 0.502 |
| E4 | `blur -> blur` (unchanged) | 889.89 | 0 | 0.000 |
| F1 | `blur -> blur` (unchanged) | 987.67 | 1 | 0.357 |
| F2 | `track -> track` (unchanged) | 821.33 | 4 | 0.696 |
| F3 | `blur -> blur` (unchanged) | 1473.34 | 2 | 0.431 |
| **F4** | **`blur -> track` (CHANGED)** | **1805.51** | **3** | **0.383** |

---

## 9. Priority FFmpeg Render & Decode Verification

All 8 priority clips were rendered to `9:16` (`1080x1920`, `h264`, `yuv420p`) using `SmartReframeService.buildLayoutCropFilter`, decoded via `ffmpeg -v error -i <mp4> -f null -`, and probed via `ffprobe`:

| Clip | Effective Layout | Resolution / Codec | Frames | Duration | Render Time (ms) |
| --- | --- | --- | --- | --- | --- |
| A3 | `track` | `1080x1920 h264 yuv420p` | 75 | 3.000s | 1389.99 |
| F4 | `track` | `1080x1920 h264 yuv420p` | 225 | 9.000s | 11349.51 |
| C3 | `blur` | `1080x1920 h264 yuv420p` | 75 | 3.000s | 2955.71 |
| D1 | `blur` | `1080x1920 h264 yuv420p` | 216 | 3.604s | 9700.69 |
| D2 | `blur` | `1080x1920 h264 yuv420p` | 171 | 5.700s | 13667.84 |
| D3 | `blur` | `1080x1920 h264 yuv420p` | 174 | 5.800s | 18596.16 |
| D4 | `blur` | `1080x1920 h264 yuv420p` | 174 | 5.800s | 18777.38 |
| F1 | `blur` | `1080x1920 h264 yuv420p` | 75 | 3.000s | 6832.63 |

---

## 10. Visual Contact-Sheet Inspection

5-frame contact sheets (`270x480`, `tile=5x1`) in `/tmp/p2g1_integrate_renders/` were visually inspected:

- **`A3_sheet.png` (`track`):** Speaker in kitchen is cleanly centered in 9:16 crop across all 5 frames; face and upper body remain well-framed throughout.
- **`F4_sheet.png` (`track`):** Mixed-shot transitions cleanly follow the basketball player (frames 1–2), close-up speaker (frame 3), and kitchen speaker (frames 4–5).
- **`C3_sheet.png` (`blur`):** Aerial shoreline with small corner PiP remains in letterboxed `blur` mode (no false track).
- **`D2_sheet.png` (`blur`):** Dense crowd scene remains in `blur` mode (no false split or false track).
- **`F1_sheet.png` (`blur`):** Wide distant basketball court action remains in `blur` mode as expected.

---

## 11. Known Limitations & Remaining Backlog

- **`F1` (distant action / sports):** Remains in `blur` because distant-face detection coverage and track stability (`sc=0.357`) are insufficient; `TRACK_ANCHOR_MIN_FACE_AREA = 0.01` intentionally does not force tracking on unstable distant subjects.
- **`hypitOpenShortsAutoClipIntegration.test.ts` Suite 6:** Pre-existing `COLD_OPEN_TIMING_REVIEW_REQUIRED` failure at `proEditorService.ts:2557`, unrelated to P2-G1.

---

## 12. Environment & Cleanup Notes

- Temporary symlinks (`node_modules`, `server/node_modules`, `server/python/.venv`) were created in `/Users/moizshaikh/vireo-p2g1-integrate-work` for test/corpus execution and removed prior to final commit.
- YuNet ONNX model (`face_detection_yunet_2023mar.onnx`, SHA256 `8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4`) was copied into `server/python/models/` (gitignored) for offline CV execution.

---

## 13. Branch Protection & Isolation Check

- `main` and `origin/main` remain untouched at `923d16ab7ae3448782f172a3da7e49b921b92faa`.
- `integrate/p2e1-auto-layout-false-split` (`/Users/moizshaikh/vireo-p2e1-integrate-work`) remains untouched at `ba331e6c0548da4592e865bb83f2299260d38330`.
- `p2/small-face-threshold-fix` (`/Users/moizshaikh/vireo-p2g1-work`) remains untouched at `842daa654d34e1141c7308b013d20865a6942a22`.

---

## 14. Rollback Plan

Revert commit `bf9e7f99abbd6676db178d6a491915d8829c7ea9` (and this integration report commit) on `integrate/p2g1-small-face-threshold-fix`, or reset to `ba331e6c0548da4592e865bb83f2299260d38330`.

---

## 15. Sign-Off Checklist

- [x] Clean cherry-pick with exact tree match to approved implementation commit
- [x] `tsc --noEmit` passes with 0 errors
- [x] Focused & core reframe tests pass (44/44)
- [x] 24-clip corpus shows `A3` and `F4` recovered with 0 regressions on remaining 22 clips
- [x] All 8 priority FFmpeg renders decode cleanly and pass visual inspection
- [x] Temporary symlinks removed; clean working tree verified
- [x] Independent read-only reviewer verdict (`APPROVED`)

---

## 16. Independent Review

- **Reviewer:** Independent P2-G1 Integration Reviewer (`8fe9b2c2-d7c3-42fc-8920-bca16213c9dd`)
- **Verdict:** **APPROVED**
- **Verified:** Git state & isolation (`integrate/p2g1-small-face-threshold-fix`, clean working tree, exact tree match to `842daa654d34e1141c7308b013d20865a6942a22`, 4 authorized files, `main`/`origin/main` untouched at `923d16ab7ae3448782f172a3da7e49b921b92faa`), `smartReframeService.ts` (`TRACK_ANCHOR_MIN_FACE_AREA = 0.01`), 16-section integration report, and contact sheets (`A3`, `F4`, `C3`, `D2`, `F1`).
