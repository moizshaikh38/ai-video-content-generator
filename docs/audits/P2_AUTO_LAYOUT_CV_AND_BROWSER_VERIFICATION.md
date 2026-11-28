# P2 Auto Layout — CV Environment Recovery & Browser E2E Verification Report

**Date:** 2026-11-29  
**Scope:** Verification-only task (zero application code or dependency file modifications)

---

## A. Git Safety

- **Repository Root:** `/Users/moizshaikh/vireo-p2g1-integrate-work`
- **Branch:** `integrate/p2g1-small-face-threshold-fix`
- **Starting Commit:** `e5680a9bba6cf5cee056e93c668d2af259e2b35c` (`Integrate P2-H5-1 zero-face preview parity`, parent `73d4910a199de3fac5368d949085ffd4edd680c2`)
- **Ending Commit:** Verification report committed on `integrate/p2g1-small-face-threshold-fix` (`Verify P2 Auto Layout CV and browser parity`)
- **`main` SHA:** `923d16ab7ae3448782f172a3da7e49b921b92faa` (untouched)
- **`origin/main` SHA:** `923d16ab7ae3448782f172a3da7e49b921b92faa` (untouched)
- **Worktree Status:** Zero application/dependency files modified; preserved untracked audit reports (`docs/audits/P2-H3_WATCH_PARTY_STREAMING_GENRE_MAPPING_AUDIT.md`, `docs/audits/P2-H4_REMAINING_AUTO_LAYOUT_PARITY_AUDIT.md`, `docs/audits/P2-H5_ZERO_FACE_DETECTION_CROP_PARITY_AUDIT.md`).
- **Push Status:** No push performed.

---

## B. CV Environment

- **Base Interpreter:** `/opt/homebrew/bin/python3` (`Python 3.14.0`, lacked `cv2`)
- **Recovered Isolated Environment:** Temporary venv outside repository at `/tmp/p2_cv_venv` (`/tmp/p2_cv_venv/bin/python3`)
- **Installed Packages (matching `server/python/requirements.txt` constraints `opencv-python-headless>=4.10,<5`, `numpy>=2.0`):**
  - `cv2` (`opencv-python-headless`): `4.14.0`
  - `numpy`: `2.5.5`
- **Test Harness Mechanism:** `SmartReframeService.getPythonPath()` (`server/src/services/smartReframeService.ts:3011`) honors `process.env.PYTHON_PATH`, invoked via `PYTHON_PATH=/tmp/p2_cv_venv/bin/python3`.

---

## C. CV Test Results

Executed with `PYTHON_PATH=/tmp/p2_cv_venv/bin/python3 ./server/node_modules/.bin/tsx --test`:

| Test | Result | Details |
|---|---|---|
| `smallFaceThresholdFix.test.ts` | **PASS** (6/6) | A3 wide talking head recovers to `track`, F4 mixed-shot sequence preserves cuts, C3 corner facecam stays on `blur`, D1-D3 real portrait crowd stays on `blur`, D4 letterboxed crowd stays on `blur`, F1 distant basketball stays on `blur` |
| `autoLayoutFalseSplitFix.test.ts` | **PASS** (9/9) | A/F creator clips do not auto-select split without flag, B/C/E/F/G split rejection & D two-speaker split selection all pass |
| `autoSplitPreviewParity.test.ts` | **PASS** (4/4) | API `layoutMode` exposure, absent track, preview precedence, and P2H-1 Real Corpus B1 & B2 CV analysis + export split parity all pass |

**Total CV-suite run:** 19/19 passed, 0 failed, 0 skipped.

---

## D. Browser Test Results

Executed against real Vite dev server (`http://127.0.0.1:5199/clips/:clipId/edit`) in headless Google Chrome (`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` via `puppeteer-core`, viewport `1440x900`) with deterministic `1920x1080` `testsrc2` MP4 (`/tmp/p2h5_1_int_renders/src.mp4`) and mocked `/api/clips/:clipId/*` responses:

| Scenario | Result | Evidence |
|---|---|---|
| A — Auto 1:1 low-confidence | **PASS** | `hasBlurBackdrop: true`, `480x360` (`4:3`) band at `top: 60px`, `objectFit: cover`, `objectPosition: 50% 50%` |
| B — Auto 4:5 low-confidence | **PASS** | `hasBlurBackdrop: true`, `384x288` (`4:3`) band at `top: 80.64px` (`0.42`), `objectFit: cover`, `objectPosition: 50% 50%` |
| C — Genre 1:1 | **PASS** | `hasBlurBackdrop: false`, `videoRect: 456x456`, `objectFit: cover`, `objectPosition: 50% 50%` |
| D — Genre 4:5 | **PASS** | `hasBlurBackdrop: false`, `videoRect: 364.8x456`, `objectFit: cover`, `objectPosition: 50% 50%` |
| E — 9:16 preservation | **PASS** | `hasBlurBackdrop: true`, `videoRect: 256.5x456`, `objectFit: contain`, `objectPosition: 50% 50%` |
| F — Normal confidence (`0.85`, `1:1`) | **PASS** | `hasBlurBackdrop: false`, `videoRect: 456x456`, `objectFit: cover`, `objectPosition: 15.71% 50%` (smart-track active, fallback not triggered) |

---

## E. Visual Evidence

Screenshots stored outside repo in `/tmp/p2_e2e/` (viewport `1440x900`), all visually inspected:

| Scenario | Screenshot Path | Computed `object-fit` / `object-position` | Backdrop & Band Geometry | Expected vs Actual | Status |
|---|---|---|---|---|---|
| A (Auto `1:1`) | `/tmp/p2_e2e/scenario_A_auto_1x1.png` | `cover` / `50% 50%` | Blur `<canvas>` present (`blur(14.6285px)`); `<video>` `480x360`, `top: 60px` | Expected `4:3` band + blur; observed `480x360` sharp band centered over blurred top/bottom | **PASS** |
| B (Auto `4:5`) | `/tmp/p2_e2e/scenario_B_auto_4x5.png` | `cover` / `50% 50%` | Blur `<canvas>` present (`blur(11.7028px)`); `<video>` `384x288`, `top: 80.64px` | Expected `4:3` band at `0.42` + blur; observed `384x288` band at `top: 80.64px` over blur | **PASS** |
| C (Genre `1:1`) | `/tmp/p2_e2e/scenario_C_genre_1x1.png` | `cover` / `50% 50%` | No blur `<canvas>`; `<video>` `456x456` | Expected center cover crop, no blur; observed full `1:1` cover crop (outer red/cyan clipped) | **PASS** |
| D (Genre `4:5`) | `/tmp/p2_e2e/scenario_D_genre_4x5.png` | `cover` / `50% 50%` | No blur `<canvas>`; `<video>` `364.8x456` | Expected center cover crop, no blur; observed full `4:5` cover crop, no blur | **PASS** |
| E (Auto `9:16`) | `/tmp/p2_e2e/scenario_E_auto_9x16.png` | `contain` / `50% 50%` | Blur `<canvas>` present (`blur(10.9713px)`); `<video>` `256.5x456` | Expected `9:16` blur + `contain`; observed `9:16` letterboxed foreground over blur | **PASS** |
| F (Normal `1:1`, `0.85`) | `/tmp/p2_e2e/scenario_F_normal_1x1.png` | `cover` / `15.71% 50%` | No blur `<canvas>`; `<video>` `456x456` | Expected normal smart-track pan (`centerX=0.35`); observed left-shifted cover crop, no blur | **PASS** |

---

## F. Regression Tests

1. **Frontend TypeScript:** `./node_modules/.bin/tsc --noEmit` → **PASS** (exit `0`)
2. **Backend TypeScript:** `./server/node_modules/.bin/tsc -p server/tsconfig.json --noEmit` → **PASS** (exit `0`)
3. **Combined 11-Suite Regression Run:**
   `PYTHON_PATH=/tmp/p2_cv_venv/bin/python3 ./server/node_modules/.bin/tsx --test server/src/tests/zeroFacePreviewParity.test.ts server/src/tests/genreLivePreviewParity.test.ts server/src/tests/watchStreamingGenres.test.ts server/src/tests/layoutProvenancePrecedence.test.ts server/src/tests/contentFramingDecision.test.ts server/src/tests/resolvedShotPreviewParity.test.ts server/src/tests/exportResolution.test.ts server/src/tests/non916BlurExportParity.test.ts server/src/tests/autoSplitPreviewParity.test.ts server/src/tests/smallFaceThresholdFix.test.ts server/src/tests/autoLayoutFalseSplitFix.test.ts`
   → **PASS: 47/47 tests passed, 0 failed, 0 skipped** (exit `0`).

---

## G. Defects Discovered

None. All 6 browser scenarios, all 19 CV tests, and all 47 combined regression tests passed without defects.

---

## H. Verification Limitations

- Browser E2E tests used a local mock API server (`http://127.0.0.1:5198/api`) and deterministic `testsrc2` MP4 rather than a live Supabase/backend instance, specifically to isolate `PreviewCanvas` rendering in the real `ClipEditorPage` UI.
- `cv2` verification used an isolated temporary venv outside the repository (`/tmp/p2_cv_venv`) via `PYTHON_PATH` rather than modifying `/opt/homebrew/bin/python3` or repo files.

---

## I. Independent Review Verdict

**Verdict:** `APPROVED` (Independent read-only verification reviewer `9896b48f-09b7-45df-a3ba-abda0a5afc7c`, 2026-11-29)

- Confirmed branch `integrate/p2g1-small-face-threshold-fix`, zero application/dependency files modified, `main` & `origin/main` untouched (`923d16ab7ae3448782f172a3da7e49b921b92faa`), and preserved untracked audit reports (`P2-H3`, `P2-H4`, `P2-H5`).
- Confirmed `/tmp/p2_cv_venv/bin/python3` (`cv2 4.14.0`, `numpy 2.5.5`) compatibility with `server/python/requirements.txt` and visually verified browser E2E screenshots (`scenario_A_auto_1x1.png`, `scenario_B_auto_4x5.png`, `scenario_C_genre_1x1.png`, `scenario_F_normal_1x1.png`).
