/**
 * P2-E1 Regression Tests: Auto Layout False Split Reliability Fix
 *
 * Covers:
 *   A. Production-default crowd behavior (SMART_REFRAME_CONTENT_AWARE unset) on real CV output
 *   B. Three-face subcrowd (3 concurrent faces)
 *   C. Brief bystander (25% samples with small background face, flag unset & '1')
 *   D. Positive two-speaker case (persistent, separated, comparable size)
 *   E. Alternating speakers across cuts (1 face per shot)
 *   F. Portrait crowd & Forced Split separation
 *   G. Secondary classifier (layoutPickerService.classifyWithOpenCvHeuristics)
 *   H. Feature flag matrix (unset, '0', 'false', '1') without env leaks
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import * as path from 'node:path';
import { SmartReframeService, type ReframeSample } from '../services/smartReframeService.js';
import { LayoutPickerService } from '../services/layoutPickerService.js';

const SHOWCASE_DIR = path.resolve(process.cwd(), 'public', 'demo', 'showcase');

const makeFace = (
  cx: number,
  w = 0.16,
  h = 0.22,
  trackId?: string
) => ({
  ...(trackId ? { track_id: trackId } : {}),
  x: cx - w / 2,
  y: 0.2,
  width: w,
  height: h,
  center_x: cx,
  center_y: 0.2 + h / 2,
  confidence: 0.92,
});

function withEnvFlag<T>(val: string | undefined, fn: () => T): T {
  const prev = process.env.SMART_REFRAME_CONTENT_AWARE;
  if (val === undefined) delete process.env.SMART_REFRAME_CONTENT_AWARE;
  else process.env.SMART_REFRAME_CONTENT_AWARE = val;
  try {
    return fn();
  } finally {
    if (prev === undefined) delete process.env.SMART_REFRAME_CONTENT_AWARE;
    else process.env.SMART_REFRAME_CONTENT_AWARE = prev;
  }
}

async function withEnvFlagAsync<T>(val: string | undefined, fn: () => Promise<T>): Promise<T> {
  const prev = process.env.SMART_REFRAME_CONTENT_AWARE;
  if (val === undefined) delete process.env.SMART_REFRAME_CONTENT_AWARE;
  else process.env.SMART_REFRAME_CONTENT_AWARE = val;
  try {
    return await fn();
  } finally {
    if (prev === undefined) delete process.env.SMART_REFRAME_CONTENT_AWARE;
    else process.env.SMART_REFRAME_CONTENT_AWARE = prev;
  }
}

// ── A & F: Production-default crowd behavior on real YuNet CV output ──────────
for (const clipName of [
  'creator-ishowspeed-moto.mp4',
  'creator-mrbeast-challenge.mp4',
  'creator-mrbeast-hook.mp4',
]) {
  test(`A/F: ${clipName} does NOT auto-select split when SMART_REFRAME_CONTENT_AWARE is unset`, async () => {
    const clipPath = path.join(SHOWCASE_DIR, clipName);
    const cv = await SmartReframeService.runCvAnalyzer(clipPath, 4.0, 0.0, 0.0, 120000, 600);
    const decision = withEnvFlag(undefined, () =>
      SmartReframeService.determineOptimalLayoutMode(cv.samples)
    );
    assert.notEqual(decision.layoutMode, 'split', `${clipName} must not select split on crowd footage`);
  });
}

// ── B: Three-face subcrowd ────────────────────────────────────────────────────
test('B: three simultaneous faces do NOT trigger split regardless of flag', () => {
  const threeFaces: ReframeSample[] = Array.from({ length: 12 }, (_, i) => ({
    time: i * 0.25,
    faces: [makeFace(0.15, 0.14, 0.2, 't1'), makeFace(0.5, 0.14, 0.2, 't2'), makeFace(0.85, 0.14, 0.2, 't3')],
  }));
  for (const flag of [undefined, '0', 'false', '1']) {
    const d = withEnvFlag(flag, () => SmartReframeService.determineOptimalLayoutMode(threeFaces));
    assert.notEqual(d.layoutMode, 'split', `flag=${flag}: 3 concurrent faces must not trigger split`);
  }
});

// ── C: Brief bystander probe (25% samples with small background face) ─────────
test('C: brief bystander (25% frames, small background face) does NOT trigger split', () => {
  const briefBystander: ReframeSample[] = Array.from({ length: 12 }, (_, i) => ({
    time: i * 0.25,
    faces: i < 3
      ? [makeFace(0.25, 0.16, 0.22, 'primary'), makeFace(0.75, 0.04, 0.06, 'bystander')]
      : [makeFace(0.25, 0.16, 0.22, 'primary')],
  }));
  for (const flag of [undefined, '0', 'false', '1']) {
    const d = withEnvFlag(flag, () => SmartReframeService.determineOptimalLayoutMode(briefBystander));
    assert.notEqual(d.layoutMode, 'split', `flag=${flag}: brief bystander must not trigger split`);
    assert.equal(d.layoutMode, 'track', `flag=${flag}: should stay on primary speaker track`);
  }
});

// ── D: Positive two-speaker case ──────────────────────────────────────────────
test('D: two persistent, separated, comparable-size subjects select split across all flag states', () => {
  const twoSpeakers: ReframeSample[] = Array.from({ length: 12 }, (_, i) => ({
    time: i * 0.25,
    faces: [makeFace(0.25, 0.16, 0.22, 'spk1'), makeFace(0.75, 0.15, 0.21, 'spk2')],
  }));
  for (const flag of [undefined, '0', 'false', '1']) {
    const d = withEnvFlag(flag, () => SmartReframeService.determineOptimalLayoutMode(twoSpeakers));
    assert.equal(d.layoutMode, 'split', `flag=${flag}: valid two-speaker setup must select split`);
    assert.equal(d.speaker1X, 0.25);
    assert.equal(d.speaker2X, 0.75);
  }
});

// ── E: Alternating speakers across cuts (1 face per shot) ─────────────────────
test('E: alternating 1-face-per-shot across cuts is NOT treated as simultaneous split', () => {
  const alternating: ReframeSample[] = Array.from({ length: 12 }, (_, i) => ({
    time: i * 0.25,
    faces: [makeFace(i < 6 ? 0.25 : 0.75, 0.16, 0.22)],
  }));
  const d = withEnvFlag(undefined, () =>
    SmartReframeService.determineOptimalLayoutMode(alternating, { sceneCuts: [1.5] })
  );
  assert.notEqual(d.layoutMode, 'split', 'alternating 1-face-per-shot must not select split');
});

// ── F: Forced Split separation ────────────────────────────────────────────────
test('F: Forced Split (preferredMode: split) remains unaffected even on portrait crowd', () => {
  const crowd: ReframeSample[] = Array.from({ length: 12 }, (_, i) => ({
    time: i * 0.25,
    faces: [makeFace(0.1, 0.1, 0.15, 'c1'), makeFace(0.4, 0.1, 0.15, 'c2'), makeFace(0.7, 0.1, 0.15, 'c3'), makeFace(0.9, 0.1, 0.15, 'c4')],
  }));
  const d = withEnvFlag(undefined, () =>
    SmartReframeService.determineOptimalLayoutMode(crowd, { preferredMode: 'split' })
  );
  assert.equal(d.layoutMode, 'split', 'explicit user Forced Split must always be honored');
});

// ── G: Secondary classifier (layoutPickerService.classifyWithOpenCvHeuristics) ─
test('G: layoutPickerService rejects crowd on real portrait MP4 when flag is unset', async () => {
  const clipPath = path.join(SHOWCASE_DIR, 'creator-mrbeast-challenge.mp4');
  const res = await withEnvFlagAsync(undefined, () =>
    LayoutPickerService.classifyWithOpenCvHeuristics(clipPath, 5.7, [])
  );
  assert.notEqual(res.layout, 'split', 'secondary classifier must not select split on crowd footage');
});
