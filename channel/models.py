"""Download the speech models once and verify them."""
import hashlib
import os
import tarfile
import urllib.request
from pathlib import Path

CACHE = Path(os.environ.get("FACELESS_YT_CACHE", Path.home() / ".cache" / "faceless-yt"))

POCKET = "sherpa-onnx-pocket-tts-2026-01-26"
POCKET_URL = f"https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/{POCKET}.tar.bz2"
POCKET_SHA = "cb2eab02aa70db813129d6d601cd5134ab0fcf55b557d0ee12460f2332200321"

# Fetched at a fixed revision, because the makers replaced the release file of the same name on 24 December 2026.
PARAKEET = "sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8"
PARAKEET_URL = f"https://huggingface.co/csukuangfj/{PARAKEET}/resolve/84b478d541cdbf0c296a7ab5f1e20a6f8f998114/"
PARAKEET_FILES = {
    "encoder.int8.onnx": "92a10bd9c23936ea0566c29f963bc57c2a5df4261b6a8921c39abea66557ca8b",
    "decoder.int8.onnx": "4d097bae3bac5c96018d5293ba39f1b657296102b142affda40378f38b020f41",
    "joiner.int8.onnx": "77a29f3e5ac7d37074e0af465391b80f314015d5b97f0f90c6c7767f1d56f428",
    "tokens.txt": "ec182b70dd42113aff6c5372c75cac58c952443eb22322f57bbd7f53977d497d",
}


def fetch(url, path, expected):
    """Download a file unless it is already there. Refuse it if its checksum is not the expected one."""
    if path.is_file():
        return path
    path.parent.mkdir(parents=True, exist_ok=True)
    partial = path.with_name(path.name + ".part")
    digest = hashlib.sha256()
    with urllib.request.urlopen(url) as response, partial.open("wb") as out:
        while chunk := response.read(1 << 20):
            digest.update(chunk)
            out.write(chunk)
    if digest.hexdigest() != expected:
        partial.unlink()
        raise RuntimeError(f"{path.name}: downloaded file does not match its expected checksum")
    partial.rename(path)
    return path


def parakeet():
    """Return the folder of the speech recognition model."""
    for name, expected in PARAKEET_FILES.items():
        fetch(PARAKEET_URL + name, CACHE / PARAKEET / name, expected)
    return CACHE / PARAKEET


def pocket():
    """Return the folder of the speech model."""
    folder = CACHE / POCKET
    if not folder.is_dir():
        with tarfile.open(fetch(POCKET_URL, CACHE / f"{POCKET}.tar.bz2", POCKET_SHA)) as archive:
            archive.extractall(CACHE, filter="data")
    return folder
