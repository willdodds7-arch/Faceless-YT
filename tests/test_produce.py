import http.client
import io
import urllib.error

import pytest

from channel import produce


class Reply(io.BytesIO):
    headers = type("Headers", (), {"get_content_type": lambda self: "image/jpeg"})()


class CutOff(Reply):
    def read(self, *_):
        raise http.client.IncompleteRead(b"half", 4)


def refused(code):
    return urllib.error.HTTPError("https://example.com/a.jpg", code, "no", {}, None)


def serve(monkeypatch, *replies):
    """Answer each request with the next reply, and return the list of waits between tries."""
    waiting, waits = list(replies), []

    def opened(*_, **__):
        reply = waiting.pop(0)
        if isinstance(reply, Exception):
            raise reply
        return reply

    monkeypatch.setattr(produce.urllib.request, "urlopen", opened)
    return waits


def test_a_download_that_is_cut_off_is_tried_again(monkeypatch):
    waits = serve(monkeypatch, CutOff(), refused(503), Reply(b"whole"))
    assert produce._download("https://example.com/a.jpg", sleep=waits.append) == ("image/jpeg", b"whole")
    assert waits == [5, 10]


def test_a_download_that_never_finishes_stops_the_build(monkeypatch):
    waits = serve(monkeypatch, *[CutOff() for _ in range(4)])
    with pytest.raises(http.client.IncompleteRead):
        produce._download("https://example.com/a.jpg", sleep=waits.append)
    assert len(waits) == 3


def test_a_missing_picture_is_not_asked_for_again(monkeypatch):
    waits = serve(monkeypatch, refused(404))
    with pytest.raises(urllib.error.HTTPError):
        produce._download("https://example.com/a.jpg", sleep=waits.append)
    assert waits == []
