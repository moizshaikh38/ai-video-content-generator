"""Official OpenCV Zoo YuNet model resolution, checksum verification, and loading."""
import hashlib
import os

YUNET_MODEL_FILENAME = 'face_detection_yunet_2023mar.onnx'
YUNET_MODEL_SHA256 = '8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4'
DEFAULT_YUNET_MODEL_PATH = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    'models',
    YUNET_MODEL_FILENAME,
)


def resolve_face_detector_mode():
    mode = os.environ.get('SMART_REFRAME_FACE_DETECTOR', 'yunet').strip().lower()
    if mode not in ('yunet', 'haar'):
        raise ValueError(
            f"Unsupported SMART_REFRAME_FACE_DETECTOR: {mode!r} (expected 'yunet' or 'haar')"
        )
    return mode


def resolve_yunet_model_path():
    configured = os.environ.get('SMART_REFRAME_YUNET_MODEL', '').strip()
    return configured if configured else DEFAULT_YUNET_MODEL_PATH


def sha256_file(file_path):
    digest = hashlib.sha256()
    with open(model_open_path(file_path), 'rb') as f:
        for chunk in iter(lambda: f.read(65536), b''):
            digest.update(chunk)
    return digest.hexdigest()


def model_open_path(file_path):
    return os.fspath(file_path)


def verify_yunet_model_checksum(model_path):
    digest = sha256_file(model_path)
    if digest != YUNET_MODEL_SHA256:
        raise ValueError(
            f"YuNet model checksum mismatch for {model_path}: expected {YUNET_MODEL_SHA256}, got {digest}"
        )
    return digest


def load_yunet_detector(cv2_mod, model_path, input_size, score_threshold=0.6):
    if not hasattr(cv2_mod, 'FaceDetectorYN_create'):
        raise RuntimeError(
            'OpenCV build lacks cv2.FaceDetectorYN_create (requires opencv-python >= 4.5.4).'
        )
    if not os.path.isfile(model_path):
        raise FileNotFoundError(
            f'YuNet model file not found: {model_path}. Run `npm run setup:models` in server/ or set SMART_REFRAME_YUNET_MODEL.'
        )
    verify_yunet_model_checksum(model_path)
    return cv2_mod.FaceDetectorYN_create(
        model_path, '', input_size, float(score_threshold), 0.3, 5000
    )
