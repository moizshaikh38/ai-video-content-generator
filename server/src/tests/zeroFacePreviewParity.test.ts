import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveLowConfidencePreviewFallback } from '../shared/automaticPreviewFallback.js';
import { ClipRenderService } from '../services/clipRenderService.js';
import { ProEditorService } from '../services/proEditorService.js';
import { SmartReframeService } from '../services/smartReframeService.js';
import { automaticFitFocusY } from '../shared/automaticFitGeometry.js';
import { FIT_BAND_ASPECT } from '../shared/fitBand.js';

function makeTrack(opts: {
  detectedFaceCount: number;
  dominantTrackId: string | null;
  dominantScore: number;
  layoutMode?: string;
  smoothedKeyframes?: Array<{ time: number; centerX: number; centerY: number }>;
}) {
  return {
    id: 'trk-p2h5-1',
    clip_id: 'clip-p2h5-1',
    project_id: 'proj-p2h5-1',
    user_id: 'user-p2h5-1',
    status: 'ready',
    analysis_version: 1,
    source_width: 1920,
    source_height: 1080,
    detected_face_count: opts.detectedFaceCount,
    dominant_track_id: opts.dominantTrackId,
    layout_mode: opts.layoutMode ?? 'track',
    raw_samples: [],
    smoothed_keyframes: opts.smoothedKeyframes ?? [
      { time: 0, centerX: 0.5, centerY: 0.5 },
      { time: 2, centerX: 0.5, centerY: 0.5 },
    ],
    metadata: {
      dominant_score: opts.dominantScore,
      clip_duration: 2,
    },
  };
}

function classifyFilter(filter: string | null): 'blur_9_16' | 'auto_43_blur_fit' | 'center_cover_crop' | 'tracked_crop' {
  if (!filter) return 'center_cover_crop';
  if (filter.includes('boxblur')) {
    if (filter.includes('1.33333') || filter.includes('autosafe') || filter.includes('safe')) {
      return 'auto_43_blur_fit';
    }
    return 'blur_9_16';
  }
  if (filter.includes('if(lte(t')) return 'tracked_crop';
  return 'center_cover_crop';
}

test('P2-H5-1: Preview fallback matches Quick Export and Pro Export for zero-face and low-confidence tracks across auto, genre_recommendation, and user', async () => {
  const origGet = SmartReframeService.getReframeTrack;
  const resolveReframeDecision = (ClipRenderService as any).resolveReframeDecision.bind(ClipRenderService);
  const buildSliceCropFilter = (ProEditorService as any).buildSliceCropFilter.bind(ProEditorService);

  const ratios = ['9:16', '1:1', '4:5', '16:9'] as const;
  const sources = ['auto', 'genre_recommendation', 'user'] as const;
  const trackStates = [
    { name: 'zero_face', track: makeTrack({ detectedFaceCount: 0, dominantTrackId: null, dominantScore: 0 }) },
    { name: 'low_confidence', track: makeTrack({ detectedFaceCount: 1, dominantTrackId: 's1', dominantScore: 0.2 }) },
    { name: 'no_ready_track', track: null },
  ];

  try {
    for (const state of trackStates) {
      SmartReframeService.getReframeTrack = (async () => state.track) as any;

      for (const source of sources) {
        for (const ratio of ratios) {
          const clip: any = {
            id: `clip-${state.name}-${source}-${ratio}`,
            user_id: 'user-p2h5-1',
            aspect_ratio: ratio,
            crop_config: {
              mode: 'smart',
              layout_mode: 'track',
              layout_mode_source: source,
            },
          };

          const quick = await resolveReframeDecision(clip, 2, 1);
          const pro = buildSliceCropFilter(
            { id: `item-${state.name}-${source}-${ratio}`, crop_config: { layout_mode: 'track', layout_mode_source: source } } as any,
            {
              aspectRatio: ratio,
              canvasScale: 1,
              mode: quick.mode,
              layoutMode: quick.layoutMode,
              track: quick.track,
              cropConfig: clip.crop_config,
              clipStartSec: 0,
            } as any,
            0,
            2
          );

          const quickKind = classifyFilter(quick.cropFilter);
          const proKind = classifyFilter(pro);
          assert.equal(quickKind, proKind, `${state.name}/${source}/${ratio}: Quick vs Pro mismatch`);

          const isLowConf = state.track ? SmartReframeService.isLowConfidenceTrack(state.track) : true;
          const preview = resolveLowConfidencePreviewFallback({
            isUsingRenderedPreview: false,
            lowConfidenceTrack: isLowConf,
            hasManualCrop: false,
            hasGroupFitView: false,
            primaryLayoutMode: 'track',
            primaryVideoCropMode: 'fill',
            aspectRatio: ratio,
            layoutModeSource: source,
          });

          if (ratio === '9:16') {
            assert.equal(preview.useBlurredFallback, true, `${state.name}/${source}/9:16 should use blurred fallback`);
            assert.equal(preview.useAuto43Band, false, `${state.name}/${source}/9:16 should not use non-portrait 4:3 band`);
          } else if (source === 'auto') {
            assert.equal(preview.useBlurredFallback, true, `${state.name}/auto/${ratio} should use blurred fallback`);
            assert.equal(preview.useAuto43Band, true, `${state.name}/auto/${ratio} should use 4:3 band`);
            assert.equal(quickKind, 'auto_43_blur_fit', `${state.name}/auto/${ratio} export should use auto_43_blur_fit`);
          } else {
            assert.equal(preview.useBlurredFallback, false, `${state.name}/${source}/${ratio} must NOT use blurred fallback`);
            assert.equal(preview.useAuto43Band, false, `${state.name}/${source}/${ratio} must NOT use 4:3 band`);
            assert.equal(quickKind, 'center_cover_crop', `${state.name}/${source}/${ratio} export should use center_cover_crop`);
          }
        }
      }
    }
  } finally {
    SmartReframeService.getReframeTrack = origGet;
  }
});

test('P2-H5-1: Normal confidence track does not activate lowConfidenceFallback', () => {
  const normalTrack = makeTrack({ detectedFaceCount: 1, dominantTrackId: 's1', dominantScore: 0.85 });
  assert.equal(SmartReframeService.isLowConfidenceTrack(normalTrack), false);

  for (const ratio of ['9:16', '1:1', '4:5', '16:9']) {
    for (const source of ['auto', 'genre_recommendation', 'user']) {
      const preview = resolveLowConfidencePreviewFallback({
        isUsingRenderedPreview: false,
        lowConfidenceTrack: SmartReframeService.isLowConfidenceTrack(normalTrack),
        hasManualCrop: false,
        hasGroupFitView: false,
        primaryLayoutMode: 'track',
        primaryVideoCropMode: 'fill',
        aspectRatio: ratio,
        layoutModeSource: source,
      });
      assert.deepEqual(preview, { useBlurredFallback: false, useAuto43Band: false });
    }
  }
});

test('P2-H5-1: 4:3 band geometry for auto 1:1 and 4:5 matches automaticFitFocusY and FIT_BAND_ASPECT', () => {
  // 1:1 on 1080x1080
  const bw11 = 1080;
  const bh11 = Math.min(bw11 / FIT_BAND_ASPECT, 1080);
  const top11 = (1080 - bh11) * automaticFitFocusY('1:1');
  assert.equal(bh11, 810);
  assert.equal(top11, 135);

  // 4:5 on 1080x1350
  const bw45 = 1080;
  const bh45 = Math.min(bw45 / FIT_BAND_ASPECT, 1350);
  const top45 = (1350 - bh45) * automaticFitFocusY('4:5');
  assert.equal(bh45, 810);
  assert.ok(Math.abs(top45 - 226.8) < 1e-6);
});
