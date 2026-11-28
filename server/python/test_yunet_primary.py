"""Regression and native inference tests for YuNet as VireoClip primary face detector.

Clearly separates mocked/unit tests from native OpenCV YuNet inference tests.
"""
import os
import tempfile
import unittest
from unittest.mock import patch

import cv2
import numpy as np

from smart_reframe import analyze_video
from yunet_model import (
    DEFAULT_YUNET_MODEL_PATH,
    YUNET_MODEL_SHA256,
    load_yunet_detector,
    resolve_face_detector_mode,
    resolve_yunet_model_path,
    verify_yunet_model_checksum,
)
from yunet_pyramid import detect_candidates

SHOWCASE_DIR = os.environ.get('VIREO_SHOWCASE_DIR') or os.path.abspath(
    os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'demo', 'showcase')
)
HAS_PROVISIONED_MODEL = os.path.isfile(DEFAULT_YUNET_MODEL_PATH)
HAS_SHOWCASE_CORPUS = all(
    os.path.isfile(os.path.join(SHOWCASE_DIR, f'v{i}.mp4')) for i in (0, 1, 6, 7)
)


class YuNetUnitAndConfigTests(unittest.TestCase):
    """Unit & mocked tests (no external media corpus required)."""

    def test_runtime_configuration_defaults_to_yunet(self):
        with patch.dict(os.environ, {}, clear=False):
            os.environ.pop('SMART_REFRAME_FACE_DETECTOR', None)
            os.environ.pop('SMART_REFRAME_YUNET_MODEL', None)
            self.assertEqual(resolve_face_detector_mode(), 'yunet')
            self.assertEqual(resolve_yunet_model_path(), DEFAULT_YUNET_MODEL_PATH)

    def test_invalid_detector_mode_rejected(self):
        with patch.dict(os.environ, {'SMART_REFRAME_FACE_DETECTOR': 'invalid_mode'}):
            with self.assertRaises(ValueError):
                resolve_face_detector_mode()

    def test_missing_model_behavior_raises_file_not_found(self):
        with self.assertRaises(FileNotFoundError):
            load_yunet_detector(cv2, '/nonexistent/yunet_missing.onnx', (320, 240))

    def test_checksum_validation_rejects_corrupt_model(self):
        with tempfile.NamedTemporaryFile(suffix='.onnx') as tmp:
            tmp.write(b'corrupt-onnx-bytes')
            tmp.flush()
            with self.assertRaises(ValueError):
                verify_yunet_model_checksum(tmp.name)
            with self.assertRaises(ValueError):
                load_yunet_detector(cv2, tmp.name, (320, 240))

    def test_mocked_yunet_normalization_and_bounding_box_coordinates(self):
        class MockYuNet:
            def setInputSize(self, _size):
                pass

            def detect(self, _frame):
                # x, y, w, h, 5 landmarks (10 values), score
                return 1, np.array([[40.0, 20.0, 80.0, 100.0, 60.0, 50.0, 95.0, 50.0, 78.0, 72.0, 62.0, 95.0, 92.0, 95.0, 0.92]], dtype=np.float32)

        frame = np.zeros((200, 400, 3), dtype=np.uint8)
        candidates = detect_candidates(MockYuNet(), frame, enabled=False)
        self.assertEqual(len(candidates), 1)
        cand = candidates[0]
        self.assertEqual(cand['rect'], (40, 20, 80, 100))
        self.assertEqual(cand['confidence'], 0.92)
        ev = cand['face_evidence']
        self.assertEqual(ev['detector'], 'opencv-yunet')
        self.assertEqual(ev['coordinate_space'], 'source-pixels')
        self.assertEqual(ev['source_width'], 400)
        self.assertEqual(ev['source_height'], 200)
        self.assertEqual(len(ev['landmarks']), 5)


class YuNetNativeInferenceTests(unittest.TestCase):
    """Native OpenCV YuNet inference tests on provisioned model and real MP4s."""

    @unittest.skipUnless(HAS_PROVISIONED_MODEL, 'Provisioned YuNet model not present')
    def test_provisioned_model_loads_and_matches_sha256(self):
        digest = verify_yunet_model_checksum(DEFAULT_YUNET_MODEL_PATH)
        self.assertEqual(digest, YUNET_MODEL_SHA256)
        det = load_yunet_detector(cv2, DEFAULT_YUNET_MODEL_PATH, (320, 240), 0.6)
        ok, faces = det.detect(np.zeros((240, 320, 3), dtype=np.uint8))
        self.assertIsNotNone(ok)
        self.assertTrue(faces is None or len(faces) == 0)

    @unittest.skipUnless(HAS_PROVISIONED_MODEL and HAS_SHOWCASE_CORPUS, 'Provisioned model or showcase corpus missing')
    def test_native_talking_head_v0_and_track_association(self):
        with patch.dict(os.environ, {}, clear=False):
            os.environ.pop('SMART_REFRAME_FACE_DETECTOR', None)
            os.environ.pop('SMART_REFRAME_YUNET_MODEL', None)
            res = analyze_video(os.path.join(SHOWCASE_DIR, 'v0.mp4'), sample_fps=4.0, duration_sec=3.0)
        self.assertEqual(res['measured_capabilities']['face_detector'], 'opencv-yunet')
        self.assertEqual(len(res['face_resolution_passes']), 1)  # No pyramid mode
        face_samples = sum(1 for s in res['samples'] if s['faces'])
        self.assertEqual(face_samples, res['sample_count'])
        f0 = res['samples'][0]['faces'][0]
        for key in ('x', 'y', 'width', 'height', 'center_x', 'center_y', 'area', 'confidence', 'mouth_score', 'face_evidence'):
            self.assertIn(key, f0)
        self.assertGreaterEqual(f0['x'], 0.0)
        self.assertGreaterEqual(f0['y'], 0.0)
        self.assertLessEqual(f0['x'] + f0['width'], 1.0)
        self.assertLessEqual(f0['y'] + f0['height'], 1.0)

    @unittest.skipUnless(HAS_PROVISIONED_MODEL and HAS_SHOWCASE_CORPUS, 'Provisioned model or showcase corpus missing')
    def test_native_aerial_scenery_v1_zero_false_positives(self):
        with patch.dict(os.environ, {}, clear=False):
            os.environ.pop('SMART_REFRAME_FACE_DETECTOR', None)
            os.environ.pop('SMART_REFRAME_YUNET_MODEL', None)
            res = analyze_video(os.path.join(SHOWCASE_DIR, 'v1.mp4'), sample_fps=4.0, duration_sec=3.0)
        self.assertEqual(res['measured_capabilities']['face_detector'], 'opencv-yunet')
        total_faces = sum(len(s['faces']) for s in res['samples'])
        self.assertEqual(total_faces, 0)

    @unittest.skipUnless(HAS_PROVISIONED_MODEL and HAS_SHOWCASE_CORPUS, 'Provisioned model or showcase corpus missing')
    def test_native_distant_basketball_v6_detects_faces(self):
        with patch.dict(os.environ, {}, clear=False):
            os.environ.pop('SMART_REFRAME_FACE_DETECTOR', None)
            os.environ.pop('SMART_REFRAME_YUNET_MODEL', None)
            res = analyze_video(os.path.join(SHOWCASE_DIR, 'v6.mp4'), sample_fps=4.0, duration_sec=3.0)
        self.assertEqual(res['measured_capabilities']['face_detector'], 'opencv-yunet')
        face_samples = sum(1 for s in res['samples'] if s['faces'])
        self.assertGreaterEqual(face_samples, 5)

    @unittest.skipUnless(HAS_PROVISIONED_MODEL and HAS_SHOWCASE_CORPUS, 'Provisioned model or showcase corpus missing')
    def test_native_cuts_v7_preserves_scene_cut_handling(self):
        with patch.dict(os.environ, {}, clear=False):
            os.environ.pop('SMART_REFRAME_FACE_DETECTOR', None)
            os.environ.pop('SMART_REFRAME_YUNET_MODEL', None)
            res = analyze_video(os.path.join(SHOWCASE_DIR, 'v7.mp4'), sample_fps=4.0, duration_sec=3.0)
        self.assertEqual(res['measured_capabilities']['face_detector'], 'opencv-yunet')
        self.assertGreaterEqual(len(res['scene_cuts']), 1)
        face_samples = sum(1 for s in res['samples'] if s['faces'])
        self.assertGreaterEqual(face_samples, 10)


if __name__ == '__main__':
    unittest.main()
