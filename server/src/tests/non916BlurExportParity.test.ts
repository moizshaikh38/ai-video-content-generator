import test from 'node:test';
import assert from 'node:assert/strict';
import { ProEditorService } from '../services/proEditorService.js';
import { ClipRenderService } from '../services/clipRenderService.js';
import { SmartReframeService } from '../services/smartReframeService.js';

function makeTrack(opts: { detectedFaceCount: number; dominantTrackId: string | null; dominantScore: number; layoutMode: string }) {
  return {
    id: 'trk-1',
    clip_id: 'clip-1',
    project_id: 'proj-1',
    user_id: 'user-1',
    status: 'ready',
    analysis_version: 1,
    source_width: 1920,
    source_height: 1080,
    detected_face_count: opts.detectedFaceCount,
    dominant_track_id: opts.dominantTrackId,
    layout_mode: opts.layoutMode,
    raw_samples: [],
    smoothed_keyframes: [
      { time: 0, centerX: 0.5, centerY: 0.5 },
      { time: 3, centerX: 0.5, centerY: 0.5 },
    ],
    metadata: {
      dominant_score: opts.dominantScore,
      clip_duration: 3,
    },
  };
}

test('P2-H4-1: Pro Export aligns with Quick Export for blur layout across 9:16, 1:1, 4:5, and 16:9', async () => {
  const origGet = SmartReframeService.getReframeTrack;
  try {
    for (const variant of [
      { name: 'confident_blur_auto', detectedFaceCount: 1, dominantTrackId: 's1', dominantScore: 0.5, source: 'auto' },
      { name: 'no_face_blur_genre', detectedFaceCount: 0, dominantTrackId: null, dominantScore: 0, source: 'genre_recommendation' },
    ]) {
      const track = makeTrack({
        detectedFaceCount: variant.detectedFaceCount,
        dominantTrackId: variant.dominantTrackId,
        dominantScore: variant.dominantScore,
        layoutMode: 'blur',
      });
      (SmartReframeService as any).getReframeTrack = async () => track;

      for (const ratio of ['9:16', '1:1', '4:5', '16:9'] as const) {
        const clip: any = {
          id: 'clip-1',
          user_id: 'user-1',
          aspect_ratio: ratio,
          crop_config: { mode: 'smart', layout_mode_source: variant.source },
        };
        const quick = await ClipRenderService.resolveReframeDecision(clip, 3, 1);
        const item: any = {
          id: 'item-1',
          source_start: 0,
          source_end: 3,
          timeline_start: 0,
          timeline_end: 3,
          layout_mode: 'track',
          crop_config: { mode: 'smart', layout_mode_source: 'auto' },
        };
        const proFilter = (ProEditorService as any).buildSliceCropFilter(
          item,
          { aspectRatio: ratio, cropConfig: clip.crop_config, clipStartSec: 0, mode: 'smart', layoutMode: 'blur', track },
          0,
          3
        );

        const quickHasBlur = String(quick.cropFilter).includes('boxblur');
        const proHasBlur = String(proFilter).includes('boxblur');

        if (ratio === '9:16') {
          assert.equal(quickHasBlur, true, `${variant.name} ${ratio}: Quick Export must preserve blur`);
          assert.equal(proHasBlur, true, `${variant.name} ${ratio}: Pro Export must preserve blur`);
        } else {
          assert.equal(quickHasBlur, false, `${variant.name} ${ratio}: Quick Export must not use blur`);
          assert.equal(proHasBlur, false, `${variant.name} ${ratio}: Pro Export must align with Quick Export (no blur)`);
        }
      }
    }
  } finally {
    SmartReframeService.getReframeTrack = origGet;
  }
});

test('P2-H4-1: manual item.crop blur and non-blur layouts (track/split) remain unchanged', () => {
  const track = makeTrack({ detectedFaceCount: 1, dominantTrackId: 's1', dominantScore: 0.5, layoutMode: 'track' });
  const manualBlurItem: any = {
    id: 'item-blur',
    source_start: 0,
    source_end: 3,
    timeline_start: 0,
    timeline_end: 3,
    crop: { mode: 'blur', focusX: 0.5, focusY: 0.5, scale: 1 },
    crop_config: { layout_mode_source: 'user' },
  };
  const manualFilter = (ProEditorService as any).buildSliceCropFilter(
    manualBlurItem,
    { aspectRatio: '1:1', cropConfig: manualBlurItem.crop_config, clipStartSec: 0, mode: 'smart', layoutMode: 'track', track },
    0,
    3
  );
  assert.match(String(manualFilter), /boxblur/, 'Explicit manual item.crop blur must remain preserved');

  const trackItem: any = {
    id: 'item-track',
    source_start: 0,
    source_end: 3,
    timeline_start: 0,
    timeline_end: 3,
    layout_mode: 'track',
    crop_config: { mode: 'smart', layout_mode_source: 'auto' },
  };
  const trackFilter = (ProEditorService as any).buildSliceCropFilter(
    trackItem,
    { aspectRatio: '1:1', cropConfig: trackItem.crop_config, clipStartSec: 0, mode: 'smart', layoutMode: 'track', track },
    0,
    3
  );
  assert.doesNotMatch(String(trackFilter), /boxblur/, 'Non-blur track layout must remain unchanged');
  assert.match(String(trackFilter), /1080:1080/, '1:1 track layout must still scale to 1080x1080');
});
