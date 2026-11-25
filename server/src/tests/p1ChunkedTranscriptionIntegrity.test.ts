import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assertChunkSeamCoverage,
  mergeChunkTranscripts,
  planAudioChunks,
} from '../services/transcription/chunkedTranscription.js';
import { runTranscriptionWindows } from '../services/transcription/settleTranscriptionWindows.js';

test('P1-D: preserves legitimate repeated words across a chunk seam without dropping the second occurrence', () => {
  const plans = planAudioChunks(600);
  const boundary = plans[1].ownStartSec;
  const shift = plans[1].startSec;

  const left = {
    plan: plans[0],
    result: {
      text: 'No, no.',
      language: 'en',
      durationSeconds: plans[0].durationSec,
      segments: [{ start: boundary - 0.4, end: boundary + 0.3, text: 'No, no.' }],
      words: [
        { word: 'No,', start: boundary - 0.4, end: boundary - 0.15 },
        { word: 'no.', start: boundary + 0.05, end: boundary + 0.3 },
      ],
    },
  };
  const right = {
    plan: plans[1],
    result: {
      text: 'No, no, wait.',
      language: 'en',
      durationSeconds: plans[1].durationSec,
      segments: [{ start: boundary - shift - 0.4, end: boundary - shift + 0.7, text: 'No, no, wait.' }],
      words: [
        { word: 'No,', start: boundary - shift - 0.4, end: boundary - shift - 0.15 },
        { word: 'no,', start: boundary - shift + 0.05, end: boundary - shift + 0.3 },
        { word: 'wait.', start: boundary - shift + 0.4, end: boundary - shift + 0.7 },
      ],
    },
  };
  const rest = plans.slice(2).map((plan) => ({
    plan,
    result: { text: '', language: 'en', durationSeconds: plan.durationSec, segments: [], words: [] },
  }));

  const merged = mergeChunkTranscripts([left, right, ...rest], 600);
  assert.deepEqual(
    merged.words.map((w) => w.word),
    ['No,', 'no,', 'wait.']
  );
  assert.equal(merged.text, 'No, no, wait.');
});

test('P1-D: tolerates compound/hyphenated split words and modest ASR timing drift at seam', () => {
  const plans = planAudioChunks(600);
  const boundary = plans[1].ownStartSec;
  const shift = plans[1].startSec;

  const left = {
    plan: plans[0],
    result: {
      text: 'At twenty-five.',
      language: 'en',
      durationSeconds: plans[0].durationSec,
      segments: [{ start: boundary - 0.6, end: boundary + 0.5, text: 'At twenty-five.' }],
      words: [
        { word: 'At', start: boundary - 0.6, end: boundary - 0.3 },
        { word: 'twenty-five.', start: boundary + 0.1, end: boundary + 0.5 },
      ],
    },
  };
  const right = {
    plan: plans[1],
    result: {
      text: 'At twenty five.',
      language: 'en',
      durationSeconds: plans[1].durationSec,
      segments: [{ start: boundary - shift - 1.5, end: boundary - shift + 0.6, text: 'At twenty five.' }],
      words: [
        // 0.9s ASR drift in the overlap window (> 0.75s)
        { word: 'At', start: boundary - shift - 1.5, end: boundary - shift - 1.2 },
        { word: 'twenty', start: boundary - shift + 0.1, end: boundary - shift + 0.3 },
        { word: 'five.', start: boundary - shift + 0.32, end: boundary - shift + 0.6 },
      ],
    },
  };
  const rest = plans.slice(2).map((plan) => ({
    plan,
    result: { text: '', language: 'en', durationSeconds: plan.durationSec, segments: [], words: [] },
  }));

  assert.doesNotThrow(() => assertChunkSeamCoverage([left, right, ...rest]));
  const merged = mergeChunkTranscripts([left, right, ...rest], 600);
  assert.deepEqual(
    merged.words.map((w) => w.word),
    ['At', 'twenty', 'five.']
  );
});

test('P1-D: out-of-order chunk completion still produces ordered transcript and fails fast on chunk error', async () => {
  const plans = planAudioChunks(600);
  const completedOrder: number[] = [];

  const parts = await runTranscriptionWindows(
    plans.map((plan) => async () => {
      // Chunk 0 takes longer than Chunk 1
      await new Promise((r) => setTimeout(r, plan.index === 0 ? 25 : 5));
      completedOrder.push(plan.index);
      return {
        plan,
        result: {
          text: `word${plan.index}`,
          language: 'en',
          durationSeconds: plan.durationSec,
          segments: [{ start: plan.ownStartSec - plan.startSec + 0.1, end: plan.ownStartSec - plan.startSec + 0.4, text: `word${plan.index}` }],
          words: [{ word: `word${plan.index}`, start: plan.ownStartSec - plan.startSec + 0.1, end: plan.ownStartSec - plan.startSec + 0.4 }],
        },
      };
    })
  );

  assert.equal(completedOrder[0], 1, 'chunk 1 completed before chunk 0');
  const merged = mergeChunkTranscripts(parts, 600);
  assert.deepEqual(
    merged.words.map((w) => w.word),
    plans.map((p) => `word${p.index}`)
  );

  await assert.rejects(
    runTranscriptionWindows([
      async () => 'ok',
      async () => {
        throw Object.assign(new Error('Provider 503'), { statusCode: 503 });
      },
    ]),
    /Provider 503/
  );
});

test('P1-D: genuinely missing seam word still raises TRANSCRIPTION_SEAM_REVIEW_REQUIRED', () => {
  const plans = planAudioChunks(600);
  const boundary = plans[1].ownStartSec;
  const shift = plans[1].startSec;

  const left = {
    plan: plans[0],
    result: {
      text: 'Hello.',
      language: 'en',
      durationSeconds: plans[0].durationSec,
      segments: [{ start: boundary - 0.5, end: boundary - 0.1, text: 'Hello.' }],
      words: [{ word: 'Hello.', start: boundary - 0.5, end: boundary - 0.1 }],
    },
  };
  const right = {
    plan: plans[1],
    result: {
      text: 'Different.',
      language: 'en',
      durationSeconds: plans[1].durationSec,
      segments: [{ start: boundary - shift - 0.5, end: boundary - shift + 0.5, text: 'Different.' }],
      words: [{ word: 'Different.', start: boundary - shift - 0.5, end: boundary - shift - 0.1 }],
    },
  };
  const rest = plans.slice(2).map((plan) => ({
    plan,
    result: { text: '', language: 'en', durationSeconds: plan.durationSec, segments: [], words: [] },
  }));

  assert.throws(
    () => assertChunkSeamCoverage([left, right, ...rest]),
    (err: any) => err?.code === 'TRANSCRIPTION_SEAM_REVIEW_REQUIRED'
  );
});
