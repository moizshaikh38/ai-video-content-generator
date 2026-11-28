import test from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { getClipReframe } from '../controllers/clipController.js';
import { SmartReframeService } from '../services/smartReframeService.js';
import { dataRepository } from '../db/repositories/dataRepository.js';
import { effectiveContentLayout, type ContentFramingDecision } from '../shared/contentFramingDecision.js';
import { previewLayoutForResolvedShot } from '../shared/automaticPreviewFallback.js';

const P2F_CORPUS_DIR = '/Users/moizshaikh/vireo-p2f-audit-work/docs/audits/p2f_corpus';
const P2F_MANIFEST = '/Users/moizshaikh/vireo-p2f-audit-work/docs/audits/p2f_qualification_results.json';

function mockRes() {
  let statusCode = 0;
  let body: any = null;
  const res: any = {
    status(n: number) {
      statusCode = n;
      return res;
    },
    json(b: any) {
      body = b;
      return res;
    },
  };
  return { res, getStatus: () => statusCode, getBody: () => body };
}

test('P2H-1 API: getClipReframe exposes persisted track.layout_mode for Auto Split when contentFramingDecision is null', async () => {
  const origGet = SmartReframeService.getReframeTrack;
  const origFrom = dataRepository.from;
  try {
    const track: any = {
      id: 'trk-1',
      clip_id: '11111111-1111-4111-8111-111111111111',
      project_id: '22222222-2222-4222-8222-222222222222',
      user_id: 'owner',
      status: 'ready',
      analysis_version: 1,
      source_width: 1280,
      source_height: 360,
      detected_face_count: 2,
      dominant_track_id: 'subject_1',
      layout_mode: 'split',
      raw_samples: [
        { time: 0, faces: [{ center_x: 0.22, center_y: 0.45, width: 0.08, height: 0.25, confidence: 0.9 }, { center_x: 0.78, center_y: 0.45, width: 0.08, height: 0.25, confidence: 0.9 }] },
        { time: 0.5, faces: [{ center_x: 0.22, center_y: 0.45, width: 0.08, height: 0.25, confidence: 0.9 }, { center_x: 0.78, center_y: 0.45, width: 0.08, height: 0.25, confidence: 0.9 }] },
      ],
      smoothed_keyframes: [{ time: 0, centerX: 0.22, centerY: 0.45 }, { time: 0.5, centerX: 0.22, centerY: 0.45 }],
      metadata: {
        dominant_score: 0.613,
        clip_duration: 3,
        speaker1X: 0.22,
        speaker2X: 0.78,
        content_framing_decision: null,
        analyzed_source_sha256: 'a'.repeat(64),
        analyzed_source_start: 0,
        analyzed_source_end: 3,
      },
      sourceObjectVerified: true,
    };
    (SmartReframeService as any).getReframeTrack = async () => track;
    (dataRepository as any).from = (table: string) => {
      const row = table === 'clips'
        ? { id: track.clip_id, user_id: 'owner', aspect_ratio: '9:16', crop_config: { mode: 'smart', layout_mode_source: 'auto' } }
        : { tracks: [{ type: 'VIDEO', items: [{ id: 'item-1', layout_mode: 'track', crop_config: { mode: 'smart', layout_mode_source: 'auto' } }] }], canvas: { aspect_ratio: '9:16' } };
      const q: any = { select: () => q, eq: () => q, maybeSingle: async () => ({ data: row, error: null }) };
      return q;
    };

    const { res, getStatus, getBody } = mockRes();
    await getClipReframe({ user: { id: 'owner' }, params: { clipId: track.clip_id }, query: {} } as any, res);
    assert.equal(getStatus(), 200);
    assert.equal(getBody().layoutMode, 'split');
    assert.equal(getBody().contentFramingDecision, null);
  } finally {
    SmartReframeService.getReframeTrack = origGet;
    dataRepository.from = origFrom;
  }
});

test('P2H-1 API: getClipReframe returns layoutMode=null when track is absent', async () => {
  const origGet = SmartReframeService.getReframeTrack;
  try {
    (SmartReframeService as any).getReframeTrack = async () => null;
    const { res, getStatus, getBody } = mockRes();
    await getClipReframe({ user: { id: 'owner' }, params: { clipId: '11111111-1111-4111-8111-111111111111' }, query: {} } as any, res);
    assert.equal(getStatus(), 200);
    assert.equal(getBody().layoutMode, null);
  } finally {
    SmartReframeService.getReframeTrack = origGet;
  }
});

test('P2H-1 Preview precedence: persisted split resolves to split without overriding decision, shotComposition, or manual overrides', () => {
  const autoItem = { layout_mode: 'track', crop_config: { mode: 'smart', layout_mode_source: 'auto' } };
  const genreItem = { layout_mode: 'track', crop_config: { mode: 'smart', layout_mode_source: 'genre_recommendation' } };

  // Audited fallback: contentFramingDecision=null, shot=undefined, persistedLayoutMode='split' -> 'split'
  assert.equal(previewLayoutForResolvedShot(effectiveContentLayout(autoItem, null, 'split'), undefined, false, false), 'split');
  assert.equal(previewLayoutForResolvedShot(effectiveContentLayout(genreItem, null, 'split'), undefined, false, false), 'split');
  assert.equal(effectiveContentLayout(autoItem, null, 'track'), 'track');
  assert.equal(effectiveContentLayout(autoItem, null, 'blur'), 'blur');

  // contentFramingDecision (content_candidate) retains precedence over persistedLayoutMode
  const decision: ContentFramingDecision = {
    version: 1,
    genre: 'general',
    policy: 'measured_auto',
    layoutMode: 'blur',
    source: 'content_candidate',
    stableFrameSize: true,
    evidence: { sampleCount: 10, crowd: false, twoPersonView: false, possibleEmbeddedCamera: false, hasAnchorableFace: false },
    reasons: [],
    uncertainties: [],
  };
  assert.equal(effectiveContentLayout(autoItem, decision, 'split'), 'blur');

  // shotComposition retains precedence over persistedLayoutMode
  assert.equal(previewLayoutForResolvedShot(effectiveContentLayout(autoItem, null, 'split'), { split: undefined }, false, false), 'track');

  // Explicit user overrides retain precedence over persistedLayoutMode='split'
  const userFill = { layout_mode: 'track', crop: { mode: 'fill', focusX: 0.5, focusY: 0.5, scale: 1 }, crop_config: { layout_mode: 'track', layout_mode_source: 'user' } };
  const userFit = { layout_mode: 'track', crop: { mode: 'fit', focusX: 0.5, focusY: 0.5, scale: 1 }, crop_config: { layout_mode: 'track', layout_mode_source: 'user' } };
  const userBlur = { layout_mode: 'track', crop: { mode: 'blur', focusX: 0.5, focusY: 0.5, scale: 1 }, crop_config: { layout_mode: 'track', layout_mode_source: 'user' } };
  const userTrack = { layout_mode: 'track', crop_config: { layout_mode: 'track', layout_mode_source: 'user' } };
  assert.equal(effectiveContentLayout(userFill, null, 'split'), 'track');
  assert.equal(effectiveContentLayout(userFit, null, 'split'), 'track');
  assert.equal(effectiveContentLayout(userBlur, null, 'split'), 'track');
  assert.equal(effectiveContentLayout(userTrack, null, 'split'), 'track');
});

test('P2H-1 Real Corpus B1 & B2: preview and export both resolve split', async () => {
  if (!fs.existsSync(P2F_MANIFEST)) return;
  const manifest = JSON.parse(fs.readFileSync(P2F_MANIFEST, 'utf8'));
  for (const id of ['B1', 'B2']) {
    const entry = manifest.clips.find((c: any) => c.id === id);
    const clipPath = path.join(P2F_CORPUS_DIR, entry.file);
    const cv: any = await SmartReframeService.runCvAnalyzer(clipPath, 4.0, 0, 0, 120000, 600);
    const optimal = SmartReframeService.determineOptimalLayoutMode(cv.samples, { sceneCuts: cv.scene_cuts || [] });
    assert.equal(optimal.layoutMode, 'split', `${id} must resolve to split`);

    const autoItem = { layout_mode: 'track', crop_config: { mode: 'smart', layout_mode_source: 'auto' } };
    const previewResolved = previewLayoutForResolvedShot(effectiveContentLayout(autoItem, null, optimal.layoutMode), undefined, false, false);
    assert.equal(previewResolved, 'split', `${id} preview must match export split`);

    const splitGeo = SmartReframeService.computeSplitSpeakerGeometry({
      rawSamples: cv.samples,
      sourceWidth: cv.source_width,
      sourceHeight: cv.source_height,
      speaker1X: optimal.speaker1X,
      speaker2X: optimal.speaker2X,
    });
    const filter = SmartReframeService.buildLayoutCropFilter({
      layoutMode: 'split',
      aspectRatio: '9:16',
      sourceWidth: cv.source_width,
      sourceHeight: cv.source_height,
      duration: cv.duration,
      speaker1X: optimal.speaker1X,
      speaker2X: optimal.speaker2X,
      splitGeometry: splitGeo,
    });
    assert.match(filter, /vstack/, `${id} export filter must build split vstack`);
  }
});
