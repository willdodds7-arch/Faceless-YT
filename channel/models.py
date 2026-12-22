"""Download the speech models once and verify them."""
import hashlib
import os
import tarfile
import urllib.request
from pathlib import Path

CACHE = Path(os.environ.get("FACELESS_YT_CACHE", Path.home() / ".cache" / "faceless-yt"))

SHERPA = "https://github.com/k2-fsa/sherpa-onnx/releases/download/"
POCKET = "sherpa-onnx-pocket-tts-2026-01-26"
PARAKEET = "sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8"

FILES = {
    f"{POCKET}.tar.bz2": (SHERPA + "tts-models/", "cb2eab02aa70db813129d6d601cd5134ab0fcf55b557d0ee12460f2332200321"),
    f"{PARAKEET}.tar.bz2": (SHERPA + "asr-models/", "6fc4426b54aa549a0019b8a75b8dea59164e71790a37ac56a045ad57f915f714"),
}


def fetch(name):
    """Return the local path of a model file, downloading it if needed."""
    path = CACHE / name
    if path.is_file():
        return path
    base, expected = FILES[name]
    CACHE.mkdir(parents=True, exist_ok=True)
    partial = path.with_name(path.name + ".part")
    digest = hashlib.sha256()
    with urllib.request.urlopen(base + name) as response, partial.open("wb") as out:
        while chunk := response.read(1 << 20):
            digest.update(chunk)
            out.write(chunk)
    if digest.hexdigest() != expected:
        partial.unlink()
        raise RuntimeError(f"{name}: downloaded file does not match its expected checksum")
    partial.rename(path)
    return path


def _unpacked(name):
    folder = CACHE / name
    if not folder.is_dir():
        with tarfile.open(fetch(f"{name}.tar.bz2")) as archive:
            archive.extractall(CACHE, filter="data")
    return folder


def parakeet():
    """Return the folder of the speech recognition model."""
    return _unpacked(PARAKEET)


def pocket():
    """Return the folder of the speech model."""
    return _unpacked(POCKET)
