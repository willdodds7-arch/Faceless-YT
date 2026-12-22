"""Download the speech models once and verify them."""
import hashlib
import os
import tarfile
import urllib.request
from pathlib import Path

CACHE = Path(os.environ.get("FACELESS_YT_CACHE", Path.home() / ".cache" / "faceless-yt"))

KOKORO = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
SHERPA = "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/"
PARAKEET = "sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8"

FILES = {
    "kokoro-v1.0.onnx": (KOKORO, "7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5"),
    "voices-v1.0.bin": (KOKORO, "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d"),
    f"{PARAKEET}.tar.bz2": (SHERPA, "6fc4426b54aa549a0019b8a75b8dea59164e71790a37ac56a045ad57f915f714"),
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


def parakeet():
    """Return the folder of the speech recognition model."""
    folder = CACHE / PARAKEET
    if not (folder / "tokens.txt").is_file():
        with tarfile.open(fetch(f"{PARAKEET}.tar.bz2")) as archive:
            archive.extractall(CACHE, filter="data")
    return folder
