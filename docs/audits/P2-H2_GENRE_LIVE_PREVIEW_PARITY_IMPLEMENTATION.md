# P2-H2 — NewProjectPage -> LivePreviewPanel Genre Layout Parity Implementation Report

## 1. Baseline SHA

`a0db2e747ed1d71f7753e00d4a3f706ed355cb87` (`integrate/p2g1-small-face-threshold-fix`)

## 2. Implementation Commit

Committed on `p2h2/genre-live-preview-parity` (see `git rev-parse HEAD` in `/Users/moizshaikh/vireo-p2h2-work`).

## 3. Branch and Worktree

- **Branch:** `p2h2/genre-live-preview-parity`
- **Worktree:** `/Users/moizshaikh/vireo-p2h2-work`
- **Audit reference:** `audit/p2h-layoutpicker-decision-parity` (`e9a17564d90926f36087fc727f465dcebf3e277f`)
- **Protected `main` / `origin/main`:** `923d16ab7ae3448782f172a3da7e49b921b92faa` (untouched)

## 4. Confirmed Reproduction

Before the fix, rendering `LivePreviewPanel` with `layoutMode={getGenreLayoutMode(genre)}` for all 6 `'track'` genres (`motivation`, `business_finance`, `news_politics`, `comedy_entertainment`, `storytelling`, `general`) produced:
- `derived = 'track'`
- `hasOverlay = false` (no `"Face tracking example"` overlay)
- `chip = 'Center'`

## 5. Root Cause

1. `getGenreLayoutMode(genre)` (`src/lib/genreLayoutModes.ts:10-27`) returns `'track' | 'split' | 'screencast' | 'blur'`, matching `GenreIntelligenceService.GENRE_PROFILES` (`recommendedLayoutMode: 'track'` for all 6 genres).
2. `NewProjectPage.tsx:480-483` passed `getGenreLayoutMode(clipPreferences.genre) as any` directly to `LivePreviewPanel`, bypassing TypeScript type checking.
3. `LivePreviewPanel.tsx:71, 199, 268` only handled `'face_track'` (not `'track'`), causing `'track'` to fall through to the `'center'` / fallback branch.

## 6. Correct Behavior for Each Affected Genre

All 6 genres (`motivation`, `business_finance`, `news_politics`, `comedy_entertainment`, `storytelling`, `general`) have `recommendedLayoutMode: 'track'` in `GENRE_PROFILES`. `LivePreviewPanel` already labels its preview `"Layout illustration"` / `"not source analysis"` with `"Face tracking example"` and `"Sample only"`, accurately communicating an illustrative face-tracking simulation rather than real source analysis.

## 7. Exact Implementation

1. **`src/components/newProject/LivePreviewPanel.tsx`:**
   - Added `'track'` to `PreviewLayoutMode`: `'face_track' | 'track' | 'split' | 'screencast' | 'gameplay' | 'blur' | 'center'`.
   - Updated the face-tracking illustration overlay and `"Face tracking"` spec chip to match `layoutMode === 'face_track' || layoutMode === 'track'`.
   - Preserved `'split'`, `'screencast'`, `'gameplay'`, `'blur'`, and `'center'` (and unknown fallback -> `'Center'`).
2. **`src/pages/NewProjectPage.tsx`:**
   - Removed the `as any` cast on `previewLayout`, explicitly mapping `derivedGenreLayout === 'track' ? 'face_track' : derivedGenreLayout`.
3. **`src/lib/__tests__/genreLivePreviewParity.test.ts`:**
   - Added regression tests covering all 6 `'track'` genres, both `'track'` and `'face_track'` modes, explicit modes, and `'center'`/unknown fallback.

## 8. Regression Tests

- `src/lib/__tests__/genreLivePreviewParity.test.ts`: **2/2 passed**
- `src/lib/__tests__/explicitFill.test.ts`: **6/6 passed**
- `src/lib/__tests__/framingStrategy.test.ts`: **2/2 passed**
- `server/src/tests/phase3bGenreReframe.test.ts`: **10/10 passed**
- `server/src/tests/contentFramingDecision.test.ts`: **4/4 passed**
- `server/src/tests/autoSplitPreviewParity.test.ts`: **4/4 passed**

## 9. TypeScript Results

- Frontend `npx tsc --noEmit`: **0 errors** (`FRONTEND_TSC_OK`)

## 10. Visual Verification

Rendered `LivePreviewPanel` for all 6 affected genres (`motivation`, `business_finance`, `news_politics`, `comedy_entertainment`, `storytelling`, `general`) via headless Google Chrome (`/tmp/p2h2_visual/preview_grid.png`) and visually inspected the screenshot:
- All 6 cards display `"Layout illustration"` + `"NOT SOURCE ANALYSIS"`, `"FACE TRACKING EXAMPLE"` overlay, `"SAMPLE ONLY"` badge, and `"Face tracking"` spec chip.

## 11. Independent Reviewer Verdict

- **Reviewer:** Independent P2-H2 Implementation Reviewer (`5b3b18cd-f50a-4544-9a8d-814aa10d3c1f`)
- **Verdict:** **APPROVED**
- **Verified:** Git safety & isolation (`p2h2/genre-live-preview-parity`, clean working tree, 4 authorized files only, `main`/`origin/main` untouched), `LivePreviewPanel.tsx`, `NewProjectPage.tsx`, `genreLivePreviewParity.test.ts`, and `/tmp/p2h2_visual/preview_grid.png`.

## 12. Known Limitations

- `src/lib/genreLayoutModes.ts` still omits `watch_party` and `streaming` (`P2-H3`, intentionally out of scope for `P2-H2`).

## 13. Git Safety Confirmation

- All work isolated in `/Users/moizshaikh/vireo-p2h2-work` on `p2h2/genre-live-preview-parity`.
- Temporary symlinks removed; clean working tree verified.
- `main`, `origin/main`, `integrate/p2g1-small-face-threshold-fix`, `audit/p2h-layoutpicker-decision-parity`, and `/Users/moizshaikh/vireo-p2h1-work` remain untouched; nothing pushed or integrated.
