# P2-H1 — Auto Split Preview/Export Parity Implementation Report

## 1. Baseline SHA

`da61101b4badb238ba9b217d36f771119ffcf13c` (`integrate/p2g1-small-face-threshold-fix`)

## 2. Implementation Commit SHA

Committed on `p2h/persisted-layout-preview-parity` (see `git rev-parse HEAD` in `/Users/moizshaikh/vireo-p2h1-work`).

## 3. Branch and Worktree

- **Branch:** `p2h/persisted-layout-preview-parity`
- **Worktree:** `/Users/moizshaikh/vireo-p2h1-work`
- **Audit reference:** `audit/p2h-layoutpicker-decision-parity` (`e9a17564d90926f36087fc727f465dcebf3e277f`)
- **Protected `main` / `origin/main`:** `923d16ab7ae3448782f172a3da7e49b921b92faa` (untouched)

## 4. Defect Reproduction

On Auto Split clips `B1` (`1280x360`, `dominantScore=0.613`) and `B2` (`1280x360`, `dominantScore=0.514`) with `SMART_REFRAME_CONTENT_AWARE` unset:
- `SmartReframeService.analyzeClipFraming` persisted `track.layout_mode = 'split'` and `metadata.content_framing_decision = null`.
- `GET /api/clips/:clipId/reframe` (`getClipReframe`) omitted `track.layout_mode`, and `shotComposition` was `null`.
- `PreviewCanvas` called `effectiveContentLayout(baseVideoItem, null)` -> fell back to `baseVideoItem.layout_mode` (`'track'`) -> rendered `group_fit` (letterboxed horizontal strip).
- Export (`ClipRenderService:1673` & `ProEditorService:1007`) read `track.layout_mode = 'split'` -> rendered a stacked 2-speaker `split`.

## 5. Exact Implementation

1. **`server/src/controllers/clipController.ts` (`getClipReframe`):**
   - Added `layoutMode: track.layout_mode ?? null` to the ready response (`layoutMode: null` on missing-track and stale-transcript responses).
2. **`server/src/shared/contentFramingDecision.ts` (`effectiveContentLayout`):**
   - Added optional 3rd parameter `persistedLayoutMode?: string | null`.
   - When `item` has no manual crop and `layout_mode_source` is `'auto'` or `'genre_recommendation'` (or unset), and `contentFramingDecision` is absent, returns `persistedLayoutMode` before falling back to `item.layout_mode || 'track'`.
3. **`src/services/clipRenderService.ts`, `src/components/editor/EditorShell.tsx`, `src/components/editor/PreviewCanvas.tsx`, `src/components/editor/FramingWorkspacePanel.tsx`, `src/components/editor/UnifiedTimeline.tsx`, `src/components/editor/Timeline.tsx`:**
   - Typed and threaded `layoutMode` / `persistedLayoutMode` from `getClipReframe` into `PreviewCanvas`, `FramingWorkspacePanel`, `UnifiedTimeline`, and `Timeline`.

## 6. API Contract Changes

- `GET /api/clips/:clipId/reframe` now includes optional `layoutMode: string | null` (`track.layout_mode ?? null` when ready, `null` when pending/analyzing/stale). Fully backward-compatible with existing consumers.

## 7. Precedence Behavior

Preserved exact precedence order in `effectiveContentLayout` + `previewLayoutForResolvedShot`:
1. Manual crop (`item.crop.mode !== 'smart'`) -> `item.layout_mode || 'track'`
2. Explicit user / legacy layout (`layout_mode_source` not `'auto'` or `'genre_recommendation'`) -> `item.layout_mode || 'track'`
3. `contentFramingDecision` (when present) -> `decision.source === 'content_candidate' ? decision.layoutMode : stored`
4. `shotComposition` (`activePlanShot` in `previewLayoutForResolvedShot`) -> `shot.split ? 'split' : 'track'`
5. `persistedLayoutMode` (`track.layout_mode` from `reframe_tracks`) -> `'split' | 'track' | 'blur' | 'screencast'`
6. `item.layout_mode || 'track'` fallback

## 8. Tests and Results

- **Frontend `tsc --noEmit`:** `0` errors (`FRONTEND_TSC_OK`)
- **Server `tsc --noEmit`:** `0` errors (`SERVER_TSC_OK`)
- **New regression suite (`server/src/tests/autoSplitPreviewParity.test.ts`):** **4/4 passed** (API `layoutMode`, absent-track `null`, preview precedence, real `B1`/`B2` corpus parity)
- **Existing regression suites:**
  - `layoutProvenancePrecedence.test.ts`: **24/24 assertions passed**
  - `autoLayoutFalseSplitFix.test.ts`: **9/9 passed**
  - `smallFaceThresholdFix.test.ts`: **6/6 passed**
  - `crowdFraming.test.ts`: **4/4 passed**
  - `splitSpeakerGeometry.test.ts`: **12/12 passed**
  - `splitLayoutDimensionFix.test.ts`: **7/7 passed**
  - `contentFramingDecision.test.ts`: **4/4 passed**
  - `exportResolution.test.ts`: **7/7 passed**
  - `resolvedShotPreviewParity.test.ts`: **5/5 passed**
  - `reframeWordPreviewFreshness.test.ts`: **2/2 passed**
  - `explicitFill.test.ts`: **6/6 passed**
  - `framingStrategy.test.ts`: **2/2 passed**
  - `hypitOpenShortsAutoClipIntegration.test.ts`: **25/26 passed**, 1 pre-existing unrelated baseline failure (`COLD_OPEN_TIMING_REVIEW_REQUIRED` at `proEditorService.ts:2557`)

## 9. B1/B2 Parity Results

- `B1`: `preview = split`, `export = split` (parity restored)
- `B2`: `preview = split`, `export = split` (parity restored)

## 10. Actual FFmpeg Render Verification

- `B1`: `1080x1920`, `h264`, `yuv420p`, `75` frames, `3.000s`, decode clean (`ffmpeg -v error -i B1_9x16.mp4 -f null -`)
- `B2`: `1080x1920`, `h264`, `yuv420p`, `75` frames, `3.000s`, decode clean (`ffmpeg -v error -i B2_9x16.mp4 -f null -`)

## 11. Contact-Sheet Inspection

Inspected 5-frame contact sheets (`270x480`, `tile=5x1`):
- `/tmp/p2h1_renders/B1_sheet.png`: Both speakers cleanly framed in top/bottom 9:16 split panels across all 5 frames.
- `/tmp/p2h1_renders/B2_sheet.png`: Both speakers cleanly framed in top/bottom 9:16 split panels across all 5 frames.

## 12. 24-Clip Regression Results

Ran all 24 P2-F corpus clips (`A1`–`F4`):
- `selectionDiffs = 0` (identical layout decisions to P2-G1 / P2-H baselines)
- `previewExportMismatches = 0` (`B1` and `B2` resolved to `split` in both preview and export; all remaining 22 clips unchanged)

## 13. Performance Observations

Zero additional DB queries, CV runs, or FFmpeg work added; `getClipReframe` reads `track.layout_mode` from the already-fetched `reframe_tracks` row.

## 14. Independent Reviewer Verdict

- **Reviewer:** Independent P2H-1 Implementation Reviewer (`4ad08a2a-c1b9-4c8e-b823-a7070c4c3a7c`)
- **Verdict:** **APPROVED**
- **Verified:** Git safety & isolation (`p2h/persisted-layout-preview-parity`, clean working tree, 10 authorized files only, `main`/`origin/main` untouched), `getClipReframe` (`layoutMode`), `effectiveContentLayout` precedence, UI threading, `autoSplitPreviewParity.test.ts`, and `B1`/`B2` contact sheets.

## 15. Known Failures and Limitations

- `hypitOpenShortsAutoClipIntegration.test.ts` Suite 6 (`COLD_OPEN_TIMING_REVIEW_REQUIRED` at `proEditorService.ts:2557`) is a pre-existing baseline failure unrelated to P2H-1.

## 16. Git Safety Confirmation

- All work isolated in `/Users/moizshaikh/vireo-p2h1-work` on `p2h/persisted-layout-preview-parity`.
- Temporary symlinks removed; clean working tree verified.
- `main`, `origin/main`, `integrate/p2g1-small-face-threshold-fix`, and `audit/p2h-layoutpicker-decision-parity` remain untouched; nothing pushed.
