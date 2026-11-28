import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LivePreviewPanel } from '../../components/newProject/LivePreviewPanel.js';
import { getGenreLayoutMode } from '../genreLayoutModes.js';

const TRACK_GENRES = [
  'motivation',
  'business_finance',
  'news_politics',
  'comedy_entertainment',
  'storytelling',
  'general',
] as const;

test('P2-H2: genre-derived track mode renders Face tracking illustration (not Center) across all 6 track genres', () => {
  for (const genre of TRACK_GENRES) {
    const derived = getGenreLayoutMode(genre);
    assert.equal(derived, 'track', `${genre} should map to track`);

    for (const mode of ['track', 'face_track'] as const) {
      const html = renderToStaticMarkup(
        React.createElement(LivePreviewPanel, {
          aspectRatio: '9:16',
          genre,
          genreLabel: genre,
          durationLabel: '30-60s',
          goalLabel: 'Viral',
          layoutMode: mode,
        })
      );
      assert.match(html, /not source analysis/, `${genre} (${mode}) must show illustrative disclaimer`);
      assert.match(html, /Face tracking example/, `${genre} (${mode}) must render face-tracking illustration`);
      assert.match(html, /Face tracking/, `${genre} (${mode}) spec chip must say Face tracking`);
      assert.doesNotMatch(html, />Center</, `${genre} (${mode}) must not fall through to Center`);
    }
  }
});

test('P2-H2: explicit preview modes and Center fallback remain preserved', () => {
  const cases = [
    { mode: 'split', expectedChip: 'Split view' },
    { mode: 'screencast', expectedChip: '60/40 split' },
    { mode: 'gameplay', expectedChip: 'Gameplay template - review views' },
    { mode: 'blur', expectedChip: 'Blur bg' },
    { mode: 'center', expectedChip: 'Center' },
    { mode: 'unknown_mode' as any, expectedChip: 'Center' },
  ];

  for (const c of cases) {
    const html = renderToStaticMarkup(
      React.createElement(LivePreviewPanel, {
        aspectRatio: '9:16',
        genre: 'general',
        genreLabel: 'General',
        durationLabel: '30-60s',
        goalLabel: 'Viral',
        layoutMode: c.mode as any,
      })
    );
    assert.ok(html.includes(c.expectedChip), `mode=${String(c.mode)} should render chip "${c.expectedChip}"`);
  }
});

test('P2-H3: watch_party and streaming map to blur and render Blur bg preview (not Face tracking)', () => {
  for (const genre of ['watch_party', 'streaming'] as const) {
    const derived = getGenreLayoutMode(genre);
    assert.equal(derived, 'blur', `${genre} must map to blur`);

    const html = renderToStaticMarkup(
      React.createElement(LivePreviewPanel, {
        aspectRatio: '9:16',
        genre,
        genreLabel: genre,
        durationLabel: '20-60s',
        goalLabel: 'Shareable',
        layoutMode: derived,
      })
    );
    assert.match(html, /BLURRED BACKGROUND EXAMPLE/i, `${genre} must render blurred background example`);
    assert.ok(html.includes('Blur bg'), `${genre} spec chip must say Blur bg`);
    assert.doesNotMatch(html, /FACE TRACKING EXAMPLE/i, `${genre} must not render face tracking example`);
    assert.ok(!html.includes('Face tracking'), `${genre} spec chip must not say Face tracking`);
  }
});
