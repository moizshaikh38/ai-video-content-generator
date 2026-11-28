# VireoClip P2-H4 — Full Remaining Auto Layout Parity Audit (READ-ONLY)

## 1. Audit Baseline & Environment Status

- **Worktree:** `/Users/moizshaikh/vireo-p2g1-integrate-work`
- **Branch:** `integrate/p2g1-small-face-threshold-fix`
- **Baseline HEAD SHA:** `a9064f9f03395140587abef4bb3f25b4bab75a82`
- **Recent commit history:**
  - `a9064f9f` (`docs(audit): add P2-H3 watch party & streaming preview integration report`)
  - `7611f7a1` (`fix(preview): map watch_party and streaming genres to blur in genreLayoutModes (P2-H3)`)
  - `b03ba117` (`docs(audit): add P2-H2 genre live preview parity integration report`)
  - `a207c70a` (`fix(preview): support genre-derived track mode in LivePreviewPanel and NewProjectPage (P2-H2)`)
  - `a0db2e74` (`docs(audit): add P2-H1 auto split preview parity integration report`)
  - `a4b4b4e7` (`fix(reframe): expose persisted layout_mode in preview endpoint for Auto Split parity (P2H-1)`)
- **Preserved pre-existing file:** `docs/audits/P2-H3_WATCH_PARTY_STREAMING_GENRE_MAPPING_AUDIT.md` (untouched)
- **Protected refs:** `main` and `origin/main` untouched at `923d16ab7ae3448782f172a3da7e49b921b92faa`

---

## 2. Pipeline Architecture Map

1. **New Project Wizard (`NewProjectPage.tsx:480-485`, `ClipPreferencesControl.tsx`, `src/lib/genreLayoutModes.ts`, `LivePreviewPanel.tsx`)** -> derives preview `layoutMode` from `getGenreLayoutMode(genre)` (`track` -> `face_track`, `watch_party`/`streaming`/`sports` -> `blur`, `podcast_interview` -> `split`, `education_tutorial`/`product_marketing` -> `screencast`, `gaming` -> `gameplay` in 9:16).
2. **Clip Analysis & Reframe (`clipAnalysisService.ts:1238-1242`, `smartReframeService.ts:2705-3460`)** -> stamps `genre_recommendation` hint, runs CV analysis (`runCvAnalyzer`), associates tracks, selects dominant track, resolves `track.layout_mode` via `resolveLayoutWithProvenance`, and persists to `reframe_tracks`.
3. **Editor Preview (`clipController.ts:1373-1489`, `EditorShell.tsx`, `PreviewCanvas.tsx:506-535, 1356, 1429, 1588, 1649`)** -> `getClipReframe` returns `layoutMode: track.layout_mode`, `contentFramingDecision`, `shotComposition`, `groupFrame`, `splitGeometry`, `lowConfidenceTrack`; `effectiveContentLayout` + `previewLayoutForResolvedShot` resolve `primaryLayoutMode`.
4. **Quick Export (`clipRenderService.ts:1630-1765`) & Pro Export (`proEditorService.ts:900-1137`)** -> resolve effective layout and emit FFmpeg filter graphs (`buildBlurBackgroundFilter`, `buildSplitPodcastFilter`, `buildScreencastFilter`, `buildGroupFitFilter`, `buildSmartCropFilter`, or `buildShotCompositionFilter`).

---

## 3. Genre / Layout Parity Matrix

All 13 concrete genres + `'auto'` in `ClipPreferencesControl.tsx` (`GENRE_OPTIONS`) were verified against `GENRE_PROFILES.recommendedLayoutMode` and `LivePreviewPanel`:

| Genre | `GENRE_PROFILES` | `getGenreLayoutMode` | `LivePreviewPanel` Chip | `contentFramingDecision` Policy | Status |
| --- | --- | --- | --- | --- | --- |
| `auto` | N/A | N/A (`face_track`) | `Face tracking` | N/A | WAD |
| `podcast_interview` | `split` | `split` | `Split view` | `conversation` | WAD |
| `education_tutorial` | `screencast` | `screencast` | `60/40 split` | `screen_content` (`blur`) | WAD |
| `motivation` | `track` | `track` | `Face tracking` | `speaker_context` (`track`) | WAD (P2-H2) |
| `business_finance` | `track` | `track` | `Face tracking` | `speaker_context` (`track`) | WAD (P2-H2) |
| `gaming` | `screencast` | `screencast` (9:16 `gameplay`) | `Gameplay template - review views` | `screen_content` (`blur`) | WAD |
| `watch_party` | `blur` | `blur` | `Blur bg` | `screen_content` (`blur`) | WAD (P2-H3) |
| `streaming` | `blur` | `blur` | `Blur bg` | `screen_content` (`blur`) | WAD (P2-H3) |
| `sports` | `blur` | `blur` | `Blur bg` | `action_context` (`blur`) | WAD |
| `news_politics` | `track` | `track` | `Face tracking` | `speaker_context` (`track`) | WAD (P2-H2) |
| `comedy_entertainment` | `track` | `track` | `Face tracking` | `speaker_context` (`track`) | WAD (P2-H2) |
| `storytelling` | `track` | `track` | `Face tracking` | `scene_context` (`blur`) | WAD (P2-H2) |
| `product_marketing` | `screencast` | `screencast` | `60/40 split` | `screen_content` (`blur`) | WAD |
| `general` | `track` | `track` | `Face tracking` | `measured_auto` | WAD (P2-H2) |

---

## 4. Regression Verification of P2-G1, P2-H1, P2-H2, and P2-H3

All 4 prior fixes remain 100% intact:
- **P2-G1 (`smallFaceThresholdFix.test.ts`):** 6/6 passed (`TRACK_ANCHOR_MIN_FACE_AREA = 0.01`).
- **P2-H1 (`autoSplitPreviewParity.test.ts`):** 4/4 passed (`B1`/`B2` preview & export `split` parity).
- **P2-H2 & P2-H3 (`genreLivePreviewParity.test.ts`, `watchStreamingGenres.test.ts`):** 3/3 and 6/6 passed.
- **Core provenance & parity (`layoutProvenancePrecedence.test.ts`, `autoLayoutFalseSplitFix.test.ts`, `contentFramingDecision.test.ts`, `resolvedShotPreviewParity.test.ts`):** 24/24 assertions, 9/9, 4/4, 5/5 passed.
- **TypeScript (`tsc --noEmit`):** Frontend 0 errors (`FRONTEND_TSC_OK`), Server 0 errors (`SERVER_TSC_OK`).

---

## 5. Confirmed Defects

### `P2H4-1` — Non-9:16 (`1:1`, `4:5`, `16:9`) `blur` Layout Divergence Between Pro Export and Quick Export
- **Finding ID:** `P2H4-1`
- **Severity:** **Medium**
- **Confidence:** High (source + `tsx` reproduction verified)
- **Exact File & Line References:**
  - `server/src/services/proEditorService.ts:1021-1024`
  - `server/src/services/clipRenderService.ts:1654, 1719, 1741`
  - `server/src/services/smartReframeService.ts:2963-3005`
- **Source-Level Explanation:**
  In `ProEditorService.buildSliceCropFilter` (`proEditorService.ts:1021-1024`), `if (effLayout === 'blur')` unconditionally calls `SmartReframeService.buildBlurBackgroundFilter` regardless of `ratio`. In contrast, `ClipRenderService.resolveReframeDecision` (`clipRenderService.ts:1654, 1719`) and `SmartReframeService.buildLayoutCropFilter` (`smartReframeService.ts:2963-2986`) gate `layoutMode === 'blur'` (along with `split` and `screencast`) to `aspectRatio === '9:16'` only, falling back to `centerCrop()` or `buildSmartCropFilter()` for `1:1`, `4:5`, and `16:9`.
- **Expected Behavior:** Pro Export (`ProEditorService`) and Quick Export (`ClipRenderService` / `SmartReframeService`) produce consistent layout behavior for `1:1`, `4:5`, and `16:9` clips with `track.layout_mode = 'blur'`.
- **Actual Behavior:** Pro Export applies `boxblur` (`buildBlurBackgroundFilter`) on `1:1`, `4:5`, and `16:9` (even blurring/re-scaling a `16:9` source on a `16:9` canvas), while Quick Export (`buildLayoutCropFilter`) does not apply `boxblur` for non-9:16 ratios.
- **Reproduction Steps:** Call `ProEditorService.buildSliceCropFilter` and `SmartReframeService.buildLayoutCropFilter` with `layoutMode: 'blur'` and `aspectRatio: '1:1' | '4:5' | '16:9'`.
- **Verification Evidence (`tsx` output):**
  - `9:16 | proIsBlur=true | quickIsBlur=true`
  - `1:1  | proIsBlur=true | quickIsBlur=false`
  - `4:5  | proIsBlur=true | quickIsBlur=false`
  - `16:9 | proIsBlur=true | quickIsBlur=false`
- **User Impact:** Users exporting `1:1`, `4:5`, or `16:9` clips with `track.layout_mode = 'blur'` (e.g., `watch_party`, `streaming`, `sports`, or small-face/no-face fallback) receive different framing depending on whether the clip goes through Quick Export vs Pro Editor Export.
- **Why Previous Tests Failed to Catch It:** Existing parity tests (`autoSplitPreviewParity.test.ts`, `resolvedShotPreviewParity.test.ts`) test `9:16` only.
- **Minimal Proposed Fix Scope:** Gate `if (effLayout === 'blur' && ratio === '9:16')` in `ProEditorService.buildSliceCropFilter` (`proEditorService.ts:1021`) (and align `PreviewCanvas.tsx:1588, 1649` if `blur` is `9:16`-only), matching `ClipRenderService` and `SmartReframeService.buildLayoutCropFilter`.
- **Explicitly Excluded Scope:** Do not alter `9:16` blur behavior, `buildBlurBackgroundFilter`, manual `item.crop.mode === 'blur'`, or `SmartReframeService.determineOptimalLayoutMode`.

### `P2H4-2` — Mobile Framing Summary Label Omits `primaryLayoutMode === 'blur'` and `'screencast'`
- **Finding ID:** `P2H4-2`
- **Severity:** **Low**
- **Confidence:** High (source verified)
- **Exact File & Line References:** `src/components/editor/PreviewCanvas.tsx:1356` vs `1429`
- **Source-Level Explanation:** Desktop toolbar (`1429`) checks `primaryLayoutMode === 'blur' ? 'Blur' : primaryLayoutMode === 'screencast' ? 'Screencast' : ...`, whereas mobile summary (`1356`) only checks `primaryLayoutMode === 'split' ? 'Split' : ...`, falling back to `'Fill'` when `automaticLayoutLabel` is undefined and `primaryLayoutMode` is `'blur'` or `'screencast'`.
- **Minimal Proposed Fix Scope:** Add `primaryLayoutMode === 'blur' ? 'Blur' : primaryLayoutMode === 'screencast' ? 'Screencast' :` at `PreviewCanvas.tsx:1356`.

---

## 6. Likely Defects / Test Coverage Gaps / Cosmetic / WAD

- **Likely Defects:** None unverified.
- **Test Coverage Gaps:** Lack of non-9:16 (`1:1`, `4:5`, `16:9`) `ProEditorService` vs `ClipRenderService` parity tests for `track.layout_mode === 'blur'`.
- **Cosmetic:** `P2H3-2` (`GENRE_SCENES` missing `watch_party` / `streaming` sample copy in `LivePreviewPanel.tsx:21-66`).
- **WAD (Working as Designed):**
  - All 13 concrete genres + `'auto'` in `ClipPreferencesControl.tsx` match `GENRE_PROFILES` and `LivePreviewPanel`.
  - `PreviewCanvas` handles `primaryLayoutMode === 'blur'` (`1588`, `1649`, `1429`) when `persistedLayoutMode === 'blur'`.
  - Temporal/scene overrides (`applySceneLayout`, `expandSceneLayoutItem`, `resolveSceneLayoutItem`) preserve per-scene precedence.

---

## 7. Prioritized Findings & Recommended Next Candidate

1. **`P2H4-1` (Medium):** Non-9:16 `blur` parity divergence (`proEditorService.ts:1021` vs `clipRenderService.ts` / `smartReframeService.ts:2963`). **Recommended next implementation candidate.**
2. **`P2H4-2` (Low):** Mobile framing summary label omission (`PreviewCanvas.tsx:1356`).
3. **Explicitly Deferred:** `P2H3-2` cosmetic `GENRE_SCENES` copy; dormant `LayoutPickerService` (`P2H-4`).

---

## 8. Files Inspected & Commands Run

- **Inspected:** `src/types/index.ts`, `src/components/clips/ClipPreferencesControl.tsx`, `src/lib/genreLayoutModes.ts`, `src/pages/NewProjectPage.tsx`, `src/components/newProject/LivePreviewPanel.tsx`, `src/components/editor/PreviewCanvas.tsx`, `src/lib/itemLayout.ts`, `server/src/services/genreIntelligenceService.ts`, `server/src/services/smartReframeService.ts`, `server/src/services/clipRenderService.ts`, `server/src/services/proEditorService.ts`, `server/src/controllers/clipController.ts`, `server/src/shared/contentFramingDecision.ts`.
- **Commands & Results:**
  - `npx tsc --noEmit` (frontend): 0 errors; `cd server && npx tsc --noEmit`: 0 errors.
  - `genreLivePreviewParity.test.ts` (3/3), `watchStreamingGenres.test.ts` (6/6), `smallFaceThresholdFix.test.ts` (6/6), `autoSplitPreviewParity.test.ts` (4/4), `layoutProvenancePrecedence.test.ts` (24/24 assertions), `autoLayoutFalseSplitFix.test.ts` (9/9), `contentFramingDecision.test.ts` (4/4), `resolvedShotPreviewParity.test.ts` (5/5).
  - Read-only `tsx` reproduction of `ProEditorService.buildSliceCropFilter` vs `SmartReframeService.buildLayoutCropFilter` across `9:16`, `1:1`, `4:5`, `16:9`.

---

## 9. Independent Reviewer Verdict

- **Reviewer:** Independent P2-H4 Audit Reviewer (`be122ff7-4eb7-4b3c-afe3-b9aae91384a6`)
- **Verdict:** **APPROVED**
- **Verified:** Git safety & read-only compliance (`main`/`origin/main` untouched), `P2H4-1` (`proEditorService.ts:1021-1024` vs `clipRenderService.ts:1654, 1719, 1741` & `smartReframeService.ts:2963-3005`), `P2H4-2` (`PreviewCanvas.tsx:1356` vs `1429`), and the 14-entry genre/layout parity matrix.

---

## 10. Git Safety Confirmation

- Strictly read-only audit; `docs/audits/P2-H4_REMAINING_AUTO_LAYOUT_PARITY_AUDIT.md` is the only new file created.
- `docs/audits/P2-H3_WATCH_PARTY_STREAMING_GENRE_MAPPING_AUDIT.md` preserved untouched.
- Zero tracked files modified; zero commits; `main` and `origin/main` untouched at `923d16ab7ae3448782f172a3da7e49b921b92faa`.
