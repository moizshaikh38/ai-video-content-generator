/**
 * P2-D Regression Tests: Split Layout FFmpeg Dimension Fix
 *
 * Tests actual FFmpeg execution and ffprobe verification across portrait,
 * landscape, square, very narrow, very wide, and odd-dimension sources.
 */

import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { createRequire } from 'node:module';
import { SmartReframeService } from '../services/smartReframeService.js';

const execFileAsync = promisify(execFile);
const require = createRequire(import.meta.url);
const ffmpegPath: string = require('ffmpeg-static') as unknown as string;
const ffprobePath: string = require('ffprobe-static').path;

let tmpDir: string;

before(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vireo-split-dim-test-'));
});

after(() => {
  if (tmpDir && fs.existsSync(tmpDir)) {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

async function generateTestVideo(name: string, width: number, height: number): Promise<string> {
  const outPath = path.join(tmpDir, `${name}_${width}x${height}.mp4`);
  // Use testsrc2 with distinct left/right halves so both split panels have visible content.
  // For odd dimensions, libx264 yuv420p requires even dimensions on raw encode, so encode with
  // yuv444p or test odd dimensions via crop/pad or testsrc2 directly if even.
  // Note: MP4/H.264 yuv420p requires even width/height; yuv444p supports odd dimensions in H.264.
  const isOdd = width % 2 !== 0 || height % 2 !== 0;
  await execFileAsync(ffmpegPath, [
    '-y', '-loglevel', 'error',
    '-f', 'lavfi',
    '-i', `testsrc2=size=${width}x${height}:rate=25:duration=0.4`,
    '-c:v', 'libx264',
    '-pix_fmt', isOdd ? 'yuv444p' : 'yuv420p',
    outPath,
  ]);
  return outPath;
}

async function renderAndVerifySplit(
  label: string,
  srcPath: string,
  sourceWidth: number,
  sourceHeight: number,
  extraOpts: Partial<Parameters<typeof SmartReframeService.buildSplitPodcastFilter>[0]> = {}
) {
  const filter = SmartReframeService.buildLayoutCropFilter({
    layoutMode: 'split',
    aspectRatio: '9:16',
    sourceWidth,
    sourceHeight,
    duration: 0.4,
    speaker1X: 0.2,
    speaker2X: 0.8,
    ...extraOpts,
  });

  const outPath = path.join(tmpDir, `out_${label}.mp4`);
  await execFileAsync(ffmpegPath, [
    '-y', '-loglevel', 'error',
    '-i', srcPath,
    '-filter_complex', filter,
    '-map', '[out]',
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-an',
    outPath,
  ]);

  // Verify decodable output and exact dimensions via ffprobe
  const { stdout } = await execFileAsync(ffprobePath, [
    '-v', 'error',
    '-count_frames',
    '-show_entries', 'stream=codec_type,codec_name,width,height,pix_fmt,nb_read_frames',
    '-of', 'json',
    outPath,
  ]);
  const parsed = JSON.parse(stdout);
  const vStream = parsed.streams.find((s: any) => s.codec_type === 'video');
  assert.ok(vStream, `${label}: missing video stream`);
  assert.equal(Number(vStream.width), 1080, `${label}: width must be 1080`);
  assert.equal(Number(vStream.height), 1920, `${label}: height must be 1920`);
  assert.equal(vStream.pix_fmt, 'yuv420p', `${label}: pix_fmt must be yuv420p`);
  assert.ok(Number(vStream.nb_read_frames) >= 8, `${label}: expected >= 8 decoded frames, got ${vStream.nb_read_frames}`);

  // Also verify full decode completes without error
  await execFileAsync(ffmpegPath, ['-v', 'error', '-i', outPath, '-f', 'null', '-']);

  return { filter, outPath, vStream };
}

const GEOMETRY_CASES: Array<{ label: string; w: number; h: number }> = [
  { label: 'portrait_440x640', w: 440, h: 640 },
  { label: 'landscape_1280x720', w: 1280, h: 720 },
  { label: 'square_640x640', w: 640, h: 640 },
  { label: 'very_narrow_180x640', w: 180, h: 640 },
  { label: 'very_wide_1920x480', w: 1920, h: 480 },
  { label: 'odd_portrait_441x641', w: 441, h: 641 },
  { label: 'odd_landscape_641x361', w: 641, h: 361 },
];

for (const tc of GEOMETRY_CASES) {
  test(`split layout renders valid decodable 1080x1920 for ${tc.label} (${tc.w}x${tc.h})`, async () => {
    const srcPath = await generateTestVideo(tc.label, tc.w, tc.h);
    const { filter } = await renderAndVerifySplit(tc.label, srcPath, tc.w, tc.h);
    assert.ok(filter.includes('vstack[out]'), `${tc.label}: must stack two 1080x960 panels`);
    assert.ok((filter.match(/crop=1080:960/g) || []).length === 2, `${tc.label}: both panels must crop to 1080x960`);
  });
}
