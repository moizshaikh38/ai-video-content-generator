# P2-H3 Audit — Watch Party & Streaming Genre Preview / Layout Parity

## 1. Executive Summary

This strictly read-only audit traced `watch_party` and `streaming` across VireoClip's frontend genre selector, live preview, backend genre registry, framing/reframe services, editor project initialization, and export pipeline.

**Key findings:**
1. **Confirmed Defect (`P2H3-1`, P2 — Medium):** `src/lib/genreLayoutModes.ts` (`GENRE_LAYOUT_MODES`, lines 10–22) omits `watch_party` and `streaming`. `getGenreLayoutMode('watch_party')` and `getGenreLayoutMode('streaming')` fall back to `'track'` (line 26), causing `NewProjectPage` -> `LivePreviewPanel` to display `"FACE TRACKING EXAMPLE"` and the `"Face tracking"` spec chip instead of `"Blur bg"` (`'blur'`), contradicting backend `GENRE_PROFILES` (`recommendedLayoutMode: 'blur'`), `chooseContentFraming` (`policy: 'screen_content' -> 'blur'`), and `ClipPreferencesControl`'s own safeguard text (`"Auto layout starts safely"`).
2. **Confirmed Minor / Cosmetic Issue (`P2H3-2`, P3 — Low):** `LivePreviewPanel.tsx` (`GENRE_SCENES`, lines 21–66) lacks `watch_party` and `streaming` scene entries, falling back to `GENRE_SCENES.default` (`"this changes everything about how we work"`).
3. **Working as Designed — Backend & Editor/Export Parity:** Both genres are first-class across `src/types/index.ts`, `ClipPreferencesControl.tsx`, `SceneLayoutMenu.tsx`, `server/src/types/index.ts`, `GenreIntelligenceService.GENRE_PROFILES`, `contentFramingDecision.ts`, `panelLayouts.ts`, `directorPlanBuilder.ts`, `proEditorService.ts`, and `watchStreamingGenres.test.ts` (6/6 passed).

**Only this audit report file was created; zero source, test, config, or fixture files were modified and no commits were made.**

---

## 2. Baseline SHA and Branch

- **Branch:** `integrate/p2g1-small-face-threshold-fix`
- **Worktree:** `/Users/moizshaikh/vireo-p2g1-integrate-work`
- **Baseline HEAD:** `b03ba117b10a7191bc919d3024a9b861e41353d5`
- **Protected `main` / `origin/main`:** `923d16ab7ae3448782f172a3da7e49b921b92faa` (untouched)

---

## 3. Worktree Status

- Clean before audit (`git status --short` empty).
- After audit: only `docs/audits/P2-H3_WATCH_PARTY_STREAMING_GENRE_MAPPING_AUDIT.md` created as an untracked audit report; zero tracked files modified, zero commits created.

---

## 4. Pipeline Trace for `watch_party`

1. **Genre Selection UI:** `ClipPreferencesControl.tsx:107-111` defines `id: 'watch_party'`, `label: 'Watch Party'`, `safeguardBadge: 'Keeps the watched event and commentary in context. Auto layout starts safely. Optional facecam-top template uses the Gaming ratio; set both views in the editor. Automatic region detection is not verified.'`
2. **Frontend Layout Mapping:** `src/lib/genreLayoutModes.ts:10-27` omits `watch_party` -> `getGenreLayoutMode('watch_party')` returns `'track'` (line 26 fallback).
3. **Live Preview:** `NewProjectPage.tsx:480-485` maps `'track'` -> `'face_track'` -> `LivePreviewPanel.tsx` renders `"FACE TRACKING EXAMPLE"` and `"Face tracking"` chip.
4. **Backend Profile & Normalization:** `GenreIntelligenceService.GENRE_PROFILES.watch_party` (`genreIntelligenceService.ts:229-239`) sets `recommendedLayoutMode: 'blur'`, `captionSafePlacement: 'bottom'`, `defaultGoal: 'shareable_moments'`, `targetDuration: { min: 20, max: 60, optimal: 40 }`. `semanticGenreEvidence.ts:3` and `effectiveClipGenre.ts:2` include `'watch_party'`.
5. **Clip Analysis:** `clipAnalysisService.ts:1238-1242` stamps `layout_mode: 'blur'`, `layout_mode_source: 'genre_recommendation'`.
6. **Reframe / Content Framing:**
   - With `SMART_REFRAME_CONTENT_AWARE === '1'`: `chooseContentFraming` (`contentFramingDecision.ts:22, 30-37`) sets `policy: 'screen_content'`, `layoutMode: 'blur'`.
   - With `SMART_REFRAME_CONTENT_AWARE` unset: `resolveLayoutWithProvenance` (`smartReframeService.ts:2843-2881`) treats `genre_recommendation` as a fallback hint when `samples.length === 0` (`'blur'`), and runs measured CV detection when samples exist (working as designed per P2-B provenance rules).
7. **Editor Initialization & Export:**
   - With `framingDefaults` present (standard `NewProjectPage` / `ClipPreferencesControl` flow at `ClipPreferencesControl.tsx:203`): `gamingTemplateDefault` (`proEditorService.ts:2675`) is `false`, `clipCrop.layout_mode_source` is `'auto'`, and Preview (`getClipReframe` -> `PreviewCanvas`) + Export (`ClipRenderService` / `ProEditorService`) consume the same persisted `track.layout_mode` (P2-H1 parity).
   - Without `framingDefaults`: `proEditorService.ts:2675-2688` seeds an unassigned `watch_party` panel template (`PANEL_RECTS.watch_party` = `[0,0,1,0.3]` + `[0,0.3,1,0.7]`, export-gated until both views are set).

---

## 5. Pipeline Trace for `streaming`

1. **Genre Selection UI:** `ClipPreferencesControl.tsx:113-117` defines `id: 'streaming'`, `label: 'Streaming'`, `safeguardBadge: 'Preserves live-stream setup and payoff across gaming, chat, IRL and events. Auto layout starts safely. Optional facecam-top template uses the Gaming ratio; set both views in the editor. Automatic region detection is not verified.'`
2. **Frontend Layout Mapping:** `src/lib/genreLayoutModes.ts:10-27` omits `streaming` -> `getGenreLayoutMode('streaming')` returns `'track'`.
3. **Live Preview:** `NewProjectPage.tsx:480-485` maps `'track'` -> `'face_track'` -> `LivePreviewPanel.tsx` renders `"FACE TRACKING EXAMPLE"` and `"Face tracking"` chip.
4. **Backend Profile & Normalization:** `GenreIntelligenceService.GENRE_PROFILES.streaming` (`genreIntelligenceService.ts:241-251`) sets `recommendedLayoutMode: 'blur'`, `captionSafePlacement: 'bottom'`, `defaultGoal: 'shareable_moments'`, `targetDuration: { min: 20, max: 60, optimal: 40 }`. `semanticGenreEvidence.ts:3` and `effectiveClipGenre.ts:2` include `'streaming'`.
5. **Clip Analysis, Reframe, Editor & Export:** Identical to `watch_party` (`'blur'` recommended, `screen_content -> 'blur'` under `chooseContentFraming`, `PANEL_RECTS.streaming === PANEL_RECTS.gameplay`).

---

## 6. Backend vs Frontend Mapping Comparison

| Layer | `watch_party` | `streaming` | Parity |
| --- | --- | --- | --- |
| `src/types/index.ts` (`ContentGenre`) | Present (`189`) | Present (`190`) | Match |
| `server/src/types/index.ts` (`ContentGenre`) | Present (`372`) | Present (`373`) | Match |
| `GenreIntelligenceService.GENRE_PROFILES` | `recommendedLayoutMode: 'blur'` (`232`) | `recommendedLayoutMode: 'blur'` (`244`) | Match |
| `contentFramingDecision.ts` (`chooseContentFraming`) | `screen_content` -> `'blur'` (`22, 33`) | `screen_content` -> `'blur'` (`22, 33`) | Match |
| `panelLayouts.ts` (`PANEL_RECTS`) | `[0,0,1,0.3]`, `[0,0.3,1,0.7]` (`29`) | `[0,0,1,0.3]`, `[0,0.3,1,0.7]` (`30`) | Match |
| `src/lib/genreLayoutModes.ts` (`GENRE_LAYOUT_MODES`) | **Missing** -> `'track'` (`26`) | **Missing** -> `'track'` (`26`) | **MISMATCH (`P2H3-1`)** |
| `LivePreviewPanel.tsx` (`GENRE_SCENES`) | **Missing** -> `default` (`108`) | **Missing** -> `default` (`108`) | **Minor (`P2H3-2`)** |

---

## 7. Preview Behavior

Read-only reproduction (`tsx` + `renderToStaticMarkup`):
- `watch_party`: `uiMode=track | backendRecommended=blur | contentFraming=screen_content:blur | livePreviewChip=Face tracking`
- `streaming`: `uiMode=track | backendRecommended=blur | contentFraming=screen_content:blur | livePreviewChip=Face tracking`

Expected preview behavior: `getGenreLayoutMode` returns `'blur'`, and `LivePreviewPanel` renders the blurred-background illustration (`"BLURRED BACKGROUND EXAMPLE"`) and `"Blur bg"` spec chip.

---

## 8. Export Behavior and Parity Evidence

- Backend `watchStreamingGenres.test.ts` passed **6/6**:
  - `GenreIntelligenceService.getGenreProfile` returns `recommendedLayoutMode: 'blur'`.
  - `chooseContentFraming` returns `policy: 'screen_content'`, `layoutMode: 'blur'` (even when `measuredMode === 'split'`).
  - `ProEditorService.buildInitialProject` (without `framingDefaults`) creates export-gated `watch_party` / `streaming` panels (`PANEL_RECTS` verified with `buildPanelsFilter`).
- Under `framingDefaults` (`NewProjectPage`), Editor Preview (`getClipReframe` + `PreviewCanvas`) and Export (`ClipRenderService` / `ProEditorService`) share `track.layout_mode` parity (via P2-H1), while the New Project wizard preview diverges due to `P2H3-1`.

---

## 9. Confirmed Defects

### `P2H3-1` — Missing `watch_party` and `streaming` entries in `src/lib/genreLayoutModes.ts`
- **Severity:** **P2 — Medium**
- **File / Function / Lines:** `src/lib/genreLayoutModes.ts`, `GENRE_LAYOUT_MODES` / `getGenreLayoutMode` (lines 10–27)
- **Observed:** Both genres fall back to `'track'`, causing `NewProjectPage.tsx:480-485` -> `LivePreviewPanel.tsx` to display `"FACE TRACKING EXAMPLE"` and `"Face tracking"`.
- **Expected:** Both genres map to `'blur'`, matching `GENRE_PROFILES` (`recommendedLayoutMode: 'blur'`) and `chooseContentFraming` (`screen_content -> 'blur'`), so `LivePreviewPanel` displays `"Blur bg"`.
- **Root Cause:** `GENRE_LAYOUT_MODES` was not updated when `watch_party` and `streaming` were added to `GENRE_PROFILES`.
- **Minimal Fix:** Add `watch_party: 'blur'` and `streaming: 'blur'` to `GENRE_LAYOUT_MODES` in `src/lib/genreLayoutModes.ts`.
- **Tests Needed:** Verify `getGenreLayoutMode('watch_party') === 'blur'` and `getGenreLayoutMode('streaming') === 'blur'`, and verify `LivePreviewPanel` renders `"Blur bg"` (not `"Face tracking"`) for both.

### `P2H3-2` — Missing `watch_party` and `streaming` entries in `LivePreviewPanel.tsx` `GENRE_SCENES`
- **Severity:** **P3 — Low** (Cosmetic)
- **File / Function / Lines:** `src/components/newProject/LivePreviewPanel.tsx`, `GENRE_SCENES` (lines 21–66)
- **Observed:** Falls back to `GENRE_SCENES.default` (`"this changes everything about how we work"`).
- **Expected:** Genre-appropriate sample copy/gradient (optional polish).

---

## 10. Potential Risks

- **Regression Risk of Adding `watch_party: 'blur'` & `streaming: 'blur'` to `GENRE_LAYOUT_MODES`:** Very low. `getGenreLayoutMode` is only called by `NewProjectPage.tsx:480` for live preview display; it does not affect backend `SmartReframeService`, `ClipRenderService`, `ProEditorService`, `split`, `face_track`, or persisted user choices.
- **Note on `src/lib/genreLayoutModes.ts:5` comment:** Mentions `phaseSpeakerFraming.test.ts + phaseClipDirector.test.ts` keeping it in sync, yet neither caught the omission of `watch_party` and `streaming`.

---

## 11. Test Coverage Gaps

- `src/lib/__tests__/genreLivePreviewParity.test.ts` tests the 6 `'track'` genres (`P2-H2`), not `watch_party` or `streaming`.
- `server/src/tests/watchStreamingGenres.test.ts` tests backend profiles, `chooseContentFraming`, and `ProEditorService` panels, but does not test `src/lib/genreLayoutModes.ts` or `LivePreviewPanel`.

---

## 12. Minimal Proposed Implementation Plan

1. Add `watch_party: 'blur'` and `streaming: 'blur'` to `GENRE_LAYOUT_MODES` in `src/lib/genreLayoutModes.ts`.
2. (Optional `P2H3-2`) Add `watch_party` and `streaming` entries to `GENRE_SCENES` in `src/components/newProject/LivePreviewPanel.tsx`.
3. Add regression tests in `src/lib/__tests__/genreLivePreviewParity.test.ts` (or a dedicated test) verifying `getGenreLayoutMode` returns `'blur'` and `LivePreviewPanel` renders `"Blur bg"` for `watch_party` and `streaming`, plus frontend `tsc --noEmit` and visual check.

---

## 13. Priority Levels

- **`P2H3-1`:** P2 — Medium (implement in `P2-H3` fix phase)
- **`P2H3-2`:** P3 — Low (optional polish)

---

## 14. Independent Reviewer Verdict

- **Reviewer:** Independent P2-H3 Audit Reviewer (`3a796447-d42c-4a08-bfbf-e4490752dd4e`)
- **Verdict:** **APPROVED**
- **Verified:** Read-only compliance (`?? docs/audits/P2-H3_WATCH_PARTY_STREAMING_GENRE_MAPPING_AUDIT.md` only, `main`/`origin/main` untouched), all line-level evidence across `genreLayoutModes.ts`, `NewProjectPage.tsx`, `LivePreviewPanel.tsx`, `genreIntelligenceService.ts`, `contentFramingDecision.ts`, and `watchStreamingGenres.test.ts`, and severity classifications (`P2H3-1` P2, `P2H3-2` P3).

---

## 15. Final Safety Verification

- Read-only audit: `docs/audits/P2-H3_WATCH_PARTY_STREAMING_GENRE_MAPPING_AUDIT.md` is the **only** file created.
- Zero application source, test, config, or fixture files modified.
- Zero commits, pushes, or changes to `main` / `origin/main` (`923d16ab7ae3448782f172a3da7e49b921b92faa`).
