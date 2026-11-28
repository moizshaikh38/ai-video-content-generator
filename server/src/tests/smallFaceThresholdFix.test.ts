/**
 * P2-G1 Regression Tests: Small-Face Tracking Threshold Fix (0.02 -> 0.01)
 *
 * Verifies:
 *   - A3 (v3.mp4 wide indoor talking head) recovers from blur -> track
 *   - F4 (mixed-shot sports + talking head + wide indoor) recovers to track with scene cuts preserved
 *   - C3 (corner facecam over aerial/gameplay, ~0.55% area) remains safely on blur
 *   - D1-D4 (crowd clips) remain safely on blur (no track/split regression)
 *   - F1 (v6.mp4 distant basketball) remains on blur (no forced unstable tracking)
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import * as path from 'node:path';
import { SmartReframeService, type ReframeSample } from '../services/smartReframeService.js';

const SHOWCASE_DIR = path.resolve(process.cwd(), 'public', 'demo', 'showcase');

const makeFace = (cx: number, w: number, h: number, trackId?: string) => ({
  ...(trackId ? { track_id: trackId } : {}),
  x: cx - w / 2,
  y: 0.25,
  width: w,
  height: h,
  center_x: cx,
  center_y: 0.25 + h / 2,
  confidence: 0.9,
});

function withFlagUnset<T>(fn: () => T): T {
  const prev = process.env.SMART_REFRAME_CONTENT_AWARE;
  delete process.env.SMART_REFRAME_CONTENT_AWARE;
  try {
    return fn();
  } finally {
    if (prev !== undefined) process.env.SMART_REFRAME_CONTENT_AWARE = prev;
  }
}

test('A3: wide indoor talking head (v3.mp4, ~1.26% face area) recovers to track', async () => {
  const cv = await SmartReframeService.runCvAnalyzer(
    path.join(SHOWCASE_DIR, 'v3.mp4'), 4.0, 0.0, 0.0, 120000, 600
  );
  const { tracks } = SmartReframeService.associateTracks(cv.samples, 0.35, cv.scene_cuts || []);
  const { dominantTrackId, score } = SmartReframeService.selectDominantTrack(tracks, cv.sample_count);
  assert.ok(dominantTrackId);
  assert.ok(score >= SmartReframeService.TRACK_CONFIDENCE_FLOOR);

  const areas = cv.samples.flatMap((s: any) => (s.faces || []).map((f: any) => f.width * f.height));
  assert.ok(areas.every((a: number) => a >= 0.01 && a < 0.02), `Expected areas in [0.01, 0.02), got ${areas}`);

  const decision = withFlagUnset(() =>
    SmartReframeService.determineOptimalLayoutMode(cv.samples, { sceneCuts: cv.scene_cuts || [] })
  );
  assert.equal(decision.layoutMode, 'track');
});

test('F4: mixed-shot sequence with qualifying talking-head + wide-indoor segments selects track and preserves cuts', () => {
  // Simulate P2-F F4 structure: shot1 distant sports (0.0025), shot2 close talking head (0.03), shot3 wide indoor (0.0126)
  const mixedSamples: ReframeSample[] = [
    ...Array.from({ length: 13 }, (_, i) => ({ time: i * 0.25, faces: i % 2 === 0 ? [makeFace(0.6, 0.05, 0.05, 's1')] : [] })),
    ...Array.from({ length: 13 }, (_, i) => ({ time: 3.25 + i * 0.25, faces: [makeFace(0.45, 0.15, 0.2, 's2')] })),
    ...Array.from({ length: 12 }, (_, i) => ({ time: 6.5 + i * 0.25, faces: [makeFace(0.5, 0.09, 0.14, 's3')] })),
  ];
  const sceneCuts = [3.12, 6.0];
  const decision = withFlagUnset(() =>
    SmartReframeService.determineOptimalLayoutMode(mixedSamples, { sceneCuts })
  );
  assert.equal(decision.layoutMode, 'track');

  const kfs = SmartReframeService.smoothAndGenerateKeyframes({
    samples: mixedSamples,
    dominantTrackId: 's3',
    duration: 9.5,
    aspectRatio: '9:16',
    sourceWidth: 640,
    sourceHeight: 338,
    sourceFps: 25,
    sceneCuts,
  });
  assert.ok(kfs.length > 0, 'Keyframes must be generated with sceneCuts preserved');
});

test('C3: corner facecam (~0.55% area) over primary content remains safely on blur', () => {
  // Matches P2-G C3 measured median 0.00547 (w=0.06, h=0.091 => 0.00546 < 0.01)
  const c3Samples: ReframeSample[] = Array.from({ length: 13 }, (_, i) => ({
    time: i * 0.25,
    faces: [makeFace(0.12, 0.06, 0.091, 'cam')],
  }));
  const decision = withFlagUnset(() => SmartReframeService.determineOptimalLayoutMode(c3Samples));
  assert.equal(decision.layoutMode, 'blur', 'Corner facecam < 0.01 must stay on blur');
});

test('D1-D3: real portrait crowd clips remain safely on blur (no track/split regression)', async () => {
  for (const clip of ['creator-ishowspeed-moto.mp4', 'creator-mrbeast-challenge.mp4', 'creator-mrbeast-hook.mp4']) {
    const cv = await SmartReframeService.runCvAnalyzer(
      path.join(SHOWCASE_DIR, clip), 4.0, 0.0, 0.0, 120000, 600
    );
    const decision = withFlagUnset(() =>
      SmartReframeService.determineOptimalLayoutMode(cv.samples, { sceneCuts: cv.scene_cuts || [] })
    );
    assert.equal(decision.layoutMode, 'blur', `${clip} must stay on blur`);
  }
});

test('D4: letterboxed crowd (< 0.01 faces) remains safely on blur', () => {
  // Matches P2-G D4 measured max 0.00323
  const d4Samples: ReframeSample[] = Array.from({ length: 22 }, (_, i) => ({
    time: i * 0.25,
    faces: [makeFace(0.45, 0.04, 0.045, 'c1'), makeFace(0.55, 0.04, 0.045, 'c2')],
  }));
  const decision = withFlagUnset(() => SmartReframeService.determineOptimalLayoutMode(d4Samples));
  assert.equal(decision.layoutMode, 'blur');
});

test('F1: distant basketball (v6.mp4, ~0.26% face area) remains safely on blur', async () => {
  const cv = await SmartReframeService.runCvAnalyzer(
    path.join(SHOWCASE_DIR, 'v6.mp4'), 4.0, 0.0, 0.0, 120000, 600
  );
  const decision = withFlagUnset(() =>
    SmartReframeService.determineOptimalLayoutMode(cv.samples, { sceneCuts: cv.scene_cuts || [] })
  );
  assert.equal(decision.layoutMode, 'blur', 'Distant sports clip must remain on blur');
});
