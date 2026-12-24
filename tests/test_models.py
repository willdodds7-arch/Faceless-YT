"""Downloaded models must match their checksums."""
import hashlib

import pytest

from channel import models


def test_a_changed_download_is_refused(tmp_path):
    source = tmp_path / "source"
    source.write_bytes(b"model")
    target = tmp_path / "cache" / "model"
    with pytest.raises(RuntimeError, match="checksum"):
        models.fetch(source.as_uri(), target, "0" * 64)
    assert not list(target.parent.iterdir())
    assert models.fetch(source.as_uri(), target, hashlib.sha256(b"model").hexdigest()).read_bytes() == b"model"
