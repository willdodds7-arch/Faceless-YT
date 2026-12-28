#!/bin/bash
# Gets a fresh machine ready to make an episode. Safe to run again. Takes about ten minutes the first time.
# Usage: source scripts/setup.sh
#
# The private voice stays outside the repository, in HOST_VOICE_DIR. See voices/README.md.
export HOST_VOICE_DIR="${HOST_VOICE_DIR:-/mnt/project-files/private-voice}"
export LOADPATH_VENV="${LOADPATH_VENV:-/tmp/loadpath/venv}"
export QWEN_TTS="${QWEN_TTS:-/tmp/loadpath/qwen}"
export HF_HUB_DISABLE_XET=1  # The faster download route uses a host that cloud sessions cannot reach.

_loadpath_setup() (
  set -e
  cd "$(dirname "${BASH_SOURCE[0]}")/.."
  [ -s "$HOST_VOICE_DIR/recording.wav" ] || { echo "no private voice in $HOST_VOICE_DIR"; exit 1; }
  command -v ffmpeg node > /dev/null || { echo "ffmpeg and node are needed"; exit 1; }
  [ -x "$LOADPATH_VENV/bin/python" ] || python3 -m venv "$LOADPATH_VENV"
  "$LOADPATH_VENV/bin/pip" install -q -e ".[dev,media,voice]"
  npm ci --silent --no-audit --no-fund
  "$LOADPATH_VENV/bin/python" - "$QWEN_TTS" <<'PY'
import sys
import time
from pathlib import Path
from huggingface_hub import snapshot_download
from channel.narrate import QWEN, QWEN_REVISION

# When the site is busy, the download can stop part way, or hand back a half-empty folder as if it had finished.
folder = Path(sys.argv[1])
weights = [folder / "model.safetensors", folder / "speech_tokenizer" / "model.safetensors"]
for wait in (15, 30, 60, 120, 240, 0):
    try:
        snapshot_download(QWEN, revision=QWEN_REVISION, local_dir=folder, max_workers=2)
    except Exception as error:
        print(f"voice model: {error}".splitlines()[0])
    if all(path.is_file() for path in weights):
        break
    time.sleep(wait)
else:
    sys.exit("the voice model did not download")
PY
)

if _loadpath_setup; then
  export PATH="$LOADPATH_VENV/bin:$PATH"
  echo "ready"
else
  echo "setup failed"
fi
