import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { createRequire } from 'node:module';

const execFileAsync = promisify(execFile);
const require = createRequire(import.meta.url);
const ffmpegPath: string = require('ffmpeg-static') as unknown as string;

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = 'http://127.0.0.1:5998';
process.env.SUPABASE_SECRET_KEY = 'fixture';

const { SmartReframeService } = await import('../services/smartReframeService.js');

test('Production SmartReframeService.runCvAnalyzer invokes YuNet by default and preserves fallback', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'p2b1-prod-yunet-'));
  const clip = path.join(dir, 'synthetic.mp4');
  const savedDetector = process.env.SMART_REFRAME_FACE_DETECTOR;
  const savedModel = process.env.SMART_REFRAME_YUNET_MODEL;
  delete process.env.SMART_REFRAME_FACE_DETECTOR;
  delete process.env.SMART_REFRAME_YUNET_MODEL;

  try {
    await execFileAsync(ffmpegPath, [
      '-y', '-loglevel', 'error',
      '-f', 'lavfi', '-i', 'testsrc=size=320x240:rate=10:duration=2',
      '-pix_fmt', 'yuv420p', '-c:v', 'libx264', clip,
    ]);

    const cvResult: any = await SmartReframeService.runCvAnalyzer(clip, 4, 0, 2, 120000, 20);
    assert.equal(cvResult.measured_capabilities?.face_detector, 'opencv-yunet');
    assert.deepEqual(cvResult.face_resolution_passes, [[320, 240]]);

    const layout = SmartReframeService.determineOptimalLayoutMode(cvResult.samples);
    assert.equal(layout.layoutMode, 'blur');
  } finally {
    if (savedDetector === undefined) delete process.env.SMART_REFRAME_FACE_DETECTOR;
    else process.env.SMART_REFRAME_FACE_DETECTOR = savedDetector;
    if (savedModel === undefined) delete process.env.SMART_REFRAME_YUNET_MODEL;
    else process.env.SMART_REFRAME_YUNET_MODEL = savedModel;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
