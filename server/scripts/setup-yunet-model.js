import crypto from 'node:crypto';
import fs from 'node:fs';
import https from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverDir = path.resolve(__dirname, '..');

export const YUNET_MODEL_FILENAME = 'face_detection_yunet_2023mar.onnx';
export const YUNET_MODEL_URL =
  'https://github.com/opencv/opencv_zoo/raw/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx';
export const YUNET_MODEL_SHA256 =
  '8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4';
export const DEFAULT_YUNET_MODEL_PATH = path.join(
  serverDir,
  'python',
  'models',
  YUNET_MODEL_FILENAME,
);

export function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function downloadFile(url, destPath, redirects = 0) {
  if (redirects > 5) {
    return Promise.reject(new Error('Too many redirects while downloading YuNet model'));
  }
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          return downloadFile(res.headers.location, destPath, redirects + 1)
            .then(resolve)
            .catch(reject);
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`YuNet download failed with HTTP ${res.statusCode}`));
        }
        const stream = fs.createWriteStream(destPath);
        res.pipe(stream);
        stream.on('finish', () => stream.close(() => resolve(destPath)));
        stream.on('error', (err) => {
          try {
            fs.unlinkSync(destPath);
          } catch {}
          reject(err);
        });
      })
      .on('error', reject);
  });
}

export async function ensureYuNetModel(destPath = DEFAULT_YUNET_MODEL_PATH) {
  if (fs.existsSync(destPath)) {
    const existingHash = sha256File(destPath);
    if (existingHash === YUNET_MODEL_SHA256) {
      return { status: 'verified', path: destPath, sha256: existingHash };
    }
    console.warn(
      `[Setup Models] Existing YuNet model checksum mismatch (${existingHash}); re-downloading...`,
    );
  }

  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  const tmpPath = `${destPath}.tmp-${process.pid}`;
  try {
    await downloadFile(YUNET_MODEL_URL, tmpPath);
    const downloadedHash = sha256File(tmpPath);
    if (downloadedHash !== YUNET_MODEL_SHA256) {
      throw new Error(
        `YuNet checksum verification failed: expected ${YUNET_MODEL_SHA256}, got ${downloadedHash}`,
      );
    }
    fs.renameSync(tmpPath, destPath);
    return { status: 'downloaded', path: destPath, sha256: downloadedHash };
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {}
    throw err;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  ensureYuNetModel()
    .then((res) => {
      console.log(
        `[Setup Models] YuNet model ${res.status}: ${res.path} (sha256=${res.sha256})`,
      );
    })
    .catch((err) => {
      console.error(`[Setup Models] ERROR: ${err.message}`);
      process.exitCode = 1;
    });
}
