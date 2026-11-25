import importlib.util
import math
import os
import sys
import tempfile
import types
import unittest


def _install_cv_stubs_if_missing():
    """Minimal deterministic stubs for cv2/numpy when OpenCV is absent in CI/local host."""
    try:
        import cv2  # noqa: F401
        import numpy  # noqa: F401
        return False
    except ImportError:
        pass

    class FakeArray:
        def __init__(self, data, shape=None):
            self.data = data
            if shape is not None:
                self.shape = shape
            elif isinstance(data, list) and data and isinstance(data[0], list):
                self.shape = (len(data), len(data[0]))
            elif isinstance(data, list):
                self.shape = (len(data),)
            else:
                self.shape = ()
            self.size = 1
            for d in self.shape:
                self.size *= d

        def __getitem__(self, key):
            if isinstance(key, tuple) and len(key) == 2 and isinstance(key[0], slice) and isinstance(key[1], slice):
                rows = self.data[key[0]]
                sliced = [r[key[1]] for r in rows]
                return FakeArray(sliced)
            return self.data[key]

        def astype(self, _dtype):
            return self

        def __sub__(self, other):
            out = [[self.data[r][c] - other.data[r][c] for c in range(len(self.data[r]))] for r in range(len(self.data))]
            return FakeArray(out, self.shape)

    np_mod = types.ModuleType('numpy')
    np_mod.float32 = float
    np_mod.uint8 = int
    np_mod.hypot = lambda dx, dy: (dx * dx + dy * dy) ** 0.5
    np_mod.abs = lambda arr: FakeArray([[abs(v) for v in row] for row in arr.data], arr.shape)
    np_mod.mean = lambda arr: (
        sum(sum(row) for row in arr.data) / max(1, arr.size)
        if isinstance(arr.data, list) and arr.data and isinstance(arr.data[0], list)
        else 0.0
    )
    np_mod.clip = lambda val, lo, hi: max(lo, min(hi, val))
    np_mod.isfinite = math.isfinite

    class FakeCascade:
        def empty(self):
            return False

        def detectMultiScale3(self, gray, **_kwargs):
            faces = getattr(gray, 'faces', [])
            if not faces:
                return [], [], []
            return faces, [1] * len(faces), [10.0] * len(faces)

        def detectMultiScale(self, gray, **_kwargs):
            return getattr(gray, 'faces', [])

    class FakeVideoCapture:
        frames = []

        def __init__(self, _path):
            self.idx = 0

        def isOpened(self):
            return True

        def get(self, prop):
            if prop == 5:  # CAP_PROP_FPS
                return 4.0
            if prop == 7:  # CAP_PROP_FRAME_COUNT
                return float(len(self.frames))
            if prop == 3:  # CAP_PROP_FRAME_WIDTH
                return 200.0
            if prop == 4:  # CAP_PROP_FRAME_HEIGHT
                return 200.0
            return 0.0

        def set(self, prop, val):
            if prop == 1:  # CAP_PROP_POS_FRAMES
                self.idx = int(val)

        def read(self):
            if 0 <= self.idx < len(self.frames):
                return True, self.frames[self.idx]
            return False, None

        def release(self):
            pass

    cv2_mod = types.ModuleType('cv2')
    cv2_mod.CAP_PROP_FPS = 5
    cv2_mod.CAP_PROP_FRAME_COUNT = 7
    cv2_mod.CAP_PROP_FRAME_WIDTH = 3
    cv2_mod.CAP_PROP_FRAME_HEIGHT = 4
    cv2_mod.CAP_PROP_POS_FRAMES = 1
    cv2_mod.COLOR_BGR2GRAY = 6
    cv2_mod.COLOR_BGR2HSV = 40
    cv2_mod.NORM_MINMAX = 32
    cv2_mod.HISTCMP_CORREL = 0
    cv2_mod.CASCADE_SCALE_IMAGE = 2
    cv2_mod.CV_32F = 5
    cv2_mod.data = types.SimpleNamespace(haarcascades='/fake/')
    cv2_mod.CascadeClassifier = lambda _p: FakeCascade()
    cv2_mod.VideoCapture = FakeVideoCapture

    def cvtColor(frame, code):
        if code == cv2_mod.COLOR_BGR2GRAY:
            arr = FakeArray(frame['gray'], (200, 200))
            arr.faces = frame.get('faces', [])
            arr.hist = frame['hist']
            return arr
        return frame

    def calcHist(imgs, *_args):
        return getattr(imgs[0], 'hist', [1.0, 0.0])

    def normalize(hist, *_args, **_kwargs):
        return hist

    def compareHist(h1, h2, _method):
        dot = sum(a * b for a, b in zip(h1, h2))
        n1 = sum(a * a for a in h1) ** 0.5 or 1.0
        n2 = sum(b * b for b in h2) ** 0.5 or 1.0
        return dot / (n1 * n2)

    def resize(arr, dsize):
        w, h = dsize
        src_h = len(arr.data)
        src_w = len(arr.data[0]) if src_h else 1
        out = [
            [float(arr.data[min(src_h - 1, int(r * src_h / h))][min(src_w - 1, int(c * src_w / w))]) for c in range(w)]
            for r in range(h)
        ]
        return FakeArray(out, (h, w))

    def sobel(arr, *_args, **_kwargs):
        return FakeArray([[0.0 for _ in row] for row in arr.data], arr.shape)

    cv2_mod.cvtColor = cvtColor
    cv2_mod.calcHist = calcHist
    cv2_mod.normalize = normalize
    cv2_mod.compareHist = compareHist
    cv2_mod.resize = resize
    cv2_mod.Sobel = sobel
    cv2_mod.equalizeHist = lambda g: g
    cv2_mod.flip = lambda arr, _axis: FakeArray([], arr.shape)

    sys.modules['numpy'] = np_mod
    sys.modules['cv2'] = cv2_mod
    return True


_USING_STUBS = _install_cv_stubs_if_missing()

spec = importlib.util.spec_from_file_location(
    'smart_reframe_under_test',
    os.path.join(os.path.dirname(__file__), 'smart_reframe.py'),
)
smart_reframe = importlib.util.module_from_spec(spec)
spec.loader.exec_module(smart_reframe)


def _make_frame(hist, mouth_val, forehead_val, faces):
    grid = [[10.0 for _ in range(200)] for _ in range(200)]
    for (x, y, w, h) in faces:
        for r in range(int(y + 0.12 * h), int(y + 0.42 * h)):
            for c in range(int(x + 0.22 * w), int(x + 0.78 * w)):
                grid[r][c] = float(forehead_val)
        for r in range(int(y + 0.58 * h), int(y + 0.92 * h)):
            for c in range(int(x + 0.22 * w), int(x + 0.78 * w)):
                grid[r][c] = float(mouth_val)
    return {'gray': grid, 'hist': hist, 'faces': faces}


class CutBoundaryStateTests(unittest.TestCase):
    def setUp(self):
        self._orig_face_detector = os.environ.get('SMART_REFRAME_FACE_DETECTOR')
        os.environ['SMART_REFRAME_FACE_DETECTOR'] = 'haar'
        os.environ['SMART_REFRAME_DUMP_MOUTH_COMPONENTS'] = '1'
        self._tmp = tempfile.NamedTemporaryFile(suffix='.mp4', delete=False)
        self._tmp.close()
        self._orig_load_cascades = smart_reframe.load_cascades
        if _USING_STUBS:
            import cv2
            smart_reframe.load_cascades = lambda: (cv2.CascadeClassifier('f'), cv2.CascadeClassifier('p'))

    def tearDown(self):
        smart_reframe.load_cascades = self._orig_load_cascades
        if self._orig_face_detector is None:
            os.environ.pop('SMART_REFRAME_FACE_DETECTOR', None)
        else:
            os.environ['SMART_REFRAME_FACE_DETECTOR'] = self._orig_face_detector
        os.environ.pop('SMART_REFRAME_DUMP_MOUTH_COMPONENTS', None)
        if os.path.exists(self._tmp.name):
            os.unlink(self._tmp.name)

    def test_cut_resets_prev_gray_and_prev_face_boxes_before_mouth_scoring(self):
        if not _USING_STUBS:
            self.skipTest('Stub-driven VideoCapture test')
        import cv2

        face_box = (40, 40, 100, 100)
        # Shot A (frames 0, 1): hist [1, 0], mouth=20, forehead=20
        # Shot B (frames 2, 3): hist [0, 1] -> hard cut (correl=0.0 < 0.50), mouth=180, forehead=20
        # Frame 3 in Shot B: mouth changes 180 -> 220 (real speech within Shot B)
        cv2.VideoCapture.frames = [
            _make_frame([1.0, 0.0], mouth_val=20.0, forehead_val=20.0, faces=[face_box]),
            _make_frame([1.0, 0.0], mouth_val=20.0, forehead_val=20.0, faces=[face_box]),
            _make_frame([0.0, 1.0], mouth_val=180.0, forehead_val=20.0, faces=[face_box]),
            _make_frame([0.0, 1.0], mouth_val=220.0, forehead_val=20.0, faces=[face_box]),
        ]

        result = smart_reframe.analyze_video(self._tmp.name, sample_fps=4.0)
        samples = result['samples']
        self.assertEqual(len(samples), 4)
        self.assertIn(0.5, result['scene_cuts'])

        # Frame 2 is the first frame of Shot B (cut frame): must NOT compare against Shot A's prev_gray/prev_face_boxes.
        self.assertEqual(
            samples[2]['faces'][0]['mouth_temporal'],
            0.0,
            'First frame after hard cut must reset prev_gray and prev_face_boxes so temporal mouth diff is 0.0',
        )
        # Frame 3 is within Shot B (no cut): temporal tracking resumes cleanly.
        self.assertGreater(
            samples[3]['faces'][0]['mouth_temporal'],
            0.0,
            'Second frame in new shot must preserve temporal mouth tracking',
        )

    def test_face_disappearance_and_appearance_across_cut_does_not_leak_state(self):
        if not _USING_STUBS:
            self.skipTest('Stub-driven VideoCapture test')
        import cv2

        face_box = (40, 40, 100, 100)
        cv2.VideoCapture.frames = [
            _make_frame([1.0, 0.0], mouth_val=30.0, forehead_val=30.0, faces=[face_box]),
            _make_frame([0.0, 1.0], mouth_val=0.0, forehead_val=0.0, faces=[]),
            _make_frame([0.0, 1.0], mouth_val=200.0, forehead_val=30.0, faces=[face_box]),
        ]

        result = smart_reframe.analyze_video(self._tmp.name, sample_fps=4.0)
        samples = result['samples']
        self.assertEqual(samples[1]['faces'], [])
        self.assertEqual(samples[2]['faces'][0]['mouth_temporal'], 0.0)

    def test_separate_analyze_video_calls_do_not_leak_state(self):
        if not _USING_STUBS:
            self.skipTest('Stub-driven VideoCapture test')
        import cv2

        face_box = (40, 40, 100, 100)
        cv2.VideoCapture.frames = [
            _make_frame([1.0, 0.0], mouth_val=20.0, forehead_val=20.0, faces=[face_box]),
        ]
        r1 = smart_reframe.analyze_video(self._tmp.name, sample_fps=4.0)
        self.assertEqual(r1['samples'][0]['faces'][0]['mouth_temporal'], 0.0)

        cv2.VideoCapture.frames = [
            _make_frame([1.0, 0.0], mouth_val=200.0, forehead_val=20.0, faces=[face_box]),
        ]
        r2 = smart_reframe.analyze_video(self._tmp.name, sample_fps=4.0)
        self.assertEqual(r2['samples'][0]['faces'][0]['mouth_temporal'], 0.0)

    def test_early_cut_and_left_to_right_subject_cut_reset_state(self):
        if not _USING_STUBS:
            self.skipTest('Stub-driven VideoCapture test')
        import cv2

        left_face = (10, 40, 80, 80)
        right_face = (110, 40, 80, 80)
        # Early cut at t=0.25s (<= 0.4s), then another cut at t=0.5s
        cv2.VideoCapture.frames = [
            _make_frame([1.0, 0.0], mouth_val=20.0, forehead_val=20.0, faces=[left_face]),
            _make_frame([0.0, 1.0], mouth_val=190.0, forehead_val=20.0, faces=[left_face]),
            _make_frame([1.0, 0.0], mouth_val=200.0, forehead_val=20.0, faces=[right_face]),
        ]
        result = smart_reframe.analyze_video(self._tmp.name, sample_fps=4.0)
        self.assertEqual(result['samples'][1]['faces'][0]['mouth_temporal'], 0.0)
        self.assertEqual(result['samples'][2]['faces'][0]['mouth_temporal'], 0.0)


if __name__ == '__main__':
    unittest.main()
