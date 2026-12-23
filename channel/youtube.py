"""A small YouTube client: sign in with a stored refresh token, send files, read back what YouTube holds."""
import json
import os
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime
from pathlib import Path

API = "https://www.googleapis.com/youtube/v3/"
UPLOAD = "https://www.googleapis.com/upload/youtube/v3/"
TOKEN = "https://oauth2.googleapis.com/token"
STATS = "https://youtubeanalytics.googleapis.com/v2/"
SCOPES = {"uploads": "https://www.googleapis.com/auth/youtube.force-ssl", "stats": "https://www.googleapis.com/auth/yt-analytics.readonly"}
SECRETS = ("YOUTUBE_CLIENT_ID", "YOUTUBE_CLIENT_SECRET", "YOUTUBE_REFRESH_TOKEN")
RETRY = (500, 502, 503, 504)


class YouTubeError(RuntimeError):
    pass


def _explain(error):
    """YouTube's own reason for a refusal, without the request that caused it."""
    try:
        body = json.loads(error.read())
    except (ValueError, OSError):
        return f"HTTP {error.code}"
    detail = body.get("error")
    if isinstance(detail, dict):
        reasons = ", ".join(e.get("reason", "") for e in detail.get("errors", []))
        return f"HTTP {error.code}: {detail.get('message', '')} ({reasons})"
    return f"HTTP {error.code}: {detail} {body.get('error_description', '')}"


class YouTube:
    def __init__(self, env=os.environ, opener=urllib.request.urlopen, sleep=time.sleep):
        missing = [name for name in SECRETS if not env.get(name)]
        if missing:
            raise YouTubeError(f"missing secrets: {', '.join(missing)}. See docs/youtube-setup.md")
        self._secrets = [env[name].strip() for name in SECRETS]
        self._open, self._sleep = opener, sleep
        self._token, self._expires, self._scopes = None, 0, []

    def _send(self, method, url, data=None, headers=None):
        request = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
        with self._open(request, timeout=300) as response:
            return response.headers, response.read()

    def _auth(self):
        if time.time() > self._expires - 120:
            client, secret, refresh = self._secrets
            form = {"client_id": client, "client_secret": secret, "refresh_token": refresh, "grant_type": "refresh_token"}
            try:
                _, body = self._send("POST", TOKEN, urllib.parse.urlencode(form).encode())
            except urllib.error.HTTPError as error:
                raise YouTubeError(f"sign-in failed, so the access may need renewing: {_explain(error)}") from None
            answer = json.loads(body)
            self._scopes = answer.get("scope", "").split()
            self._token, self._expires = answer["access_token"], time.time() + answer["expires_in"]
        return {"Authorization": f"Bearer {self._token}"}

    def call(self, method, resource, body=None, base=None, content_type="application/json; charset=UTF-8", **query):
        """One request. Only reads are repeated after a server fault, because a repeated write could act twice."""
        url = f"{base or API}{resource}?{urllib.parse.urlencode(query)}"
        data = json.dumps(body).encode() if isinstance(body, dict) else body
        for attempt in range(4):
            headers = self._auth() | ({"Content-Type": content_type} if data else {})
            try:
                _, answer = self._send(method, url, data, headers)
                return json.loads(answer) if answer else {}
            except urllib.error.HTTPError as error:
                if method != "GET" or error.code not in RETRY or attempt == 3:
                    raise YouTubeError(f"{method} {resource}: {_explain(error)}") from None
            self._sleep(2 ** attempt)

    def upload_video(self, path, body):
        """Send a video file, continuing from the last byte YouTube received if the connection drops."""
        path = Path(path)
        size = path.stat().st_size
        headers = self._auth() | {"Content-Type": "application/json; charset=UTF-8",
                                  "X-Upload-Content-Length": str(size), "X-Upload-Content-Type": "video/mp4"}
        query = urllib.parse.urlencode({"uploadType": "resumable", "part": ",".join(body)})
        try:
            answer, _ = self._send("POST", f"{UPLOAD}videos?{query}", json.dumps(body).encode(), headers)
        except urllib.error.HTTPError as error:
            raise YouTubeError(f"could not start the upload: {_explain(error)}") from None
        session = answer["Location"]
        content = path.read_bytes()
        sent = 0
        for attempt in range(8):
            try:
                if attempt:
                    self._sleep(min(60, 2 ** attempt))
                    _, done = self._send("PUT", session, b"", self._auth() | {"Content-Range": f"bytes */{size}"})
                else:
                    _, done = self._send("PUT", session, content, self._auth() | {"Content-Type": "video/mp4"})
                return json.loads(done)["id"]
            except urllib.error.HTTPError as error:
                if error.code == 308:
                    held = error.headers.get("Range")
                    sent = int(held.rsplit("-", 1)[1]) + 1 if held else 0
                elif error.code in RETRY:
                    continue
                else:
                    raise YouTubeError(f"upload refused: {_explain(error)}") from None
            except OSError:
                continue
            try:
                part = {"Content-Type": "video/mp4", "Content-Range": f"bytes {sent}-{size - 1}/{size}"}
                _, done = self._send("PUT", session, content[sent:], self._auth() | part)
                return json.loads(done)["id"]
            except urllib.error.HTTPError as error:
                if error.code != 308 and error.code not in RETRY:
                    raise YouTubeError(f"upload refused: {_explain(error)}") from None
            except OSError:
                pass
        raise YouTubeError("the upload kept failing, so it was stopped")

    def channel(self):
        found = self.call("GET", "channels", part="snippet,contentDetails", mine="true").get("items", [])
        if not found:
            raise YouTubeError("this Google account has no YouTube channel")
        return found[0]

    def account(self):
        """Test the stored access without changing anything. Returns (title, list of problems)."""
        found = self.channel()
        problems = [f"the sign-in does not allow {use}: {scope} is missing" for use, scope in SCOPES.items() if scope not in self._scopes]
        if self.call("GET", "channels", part="status", mine="true")["items"][0]["status"].get("longUploadsStatus") != "allowed":
            problems.append("the channel's phone number is not verified, so long videos and custom thumbnails would be refused")
        try:
            self.recent_uploads()
        except YouTubeError as error:
            problems.append(f"uploads cannot be listed: {error}")
        today = time.strftime("%Y-%m-%d", time.gmtime())
        try:
            self.call("GET", "reports", base=STATS, ids="channel==MINE", startDate="2026-01-01", endDate=today, metrics="views")
        except YouTubeError as error:
            problems.append(f"stats cannot be read: {error}")
        return found["snippet"]["title"], problems

    def recent_uploads(self):
        """The newest 50 uploads, private ones included."""
        playlist = self.channel()["contentDetails"]["relatedPlaylists"]["uploads"]
        try:
            items = self.call("GET", "playlistItems", part="contentDetails", playlistId=playlist, maxResults=50)["items"]
        except YouTubeError as error:
            if "playlistNotFound" in str(error):  # A channel with no uploads yet.
                return []
            raise
        if not items:
            return []
        ids = ",".join(item["contentDetails"]["videoId"] for item in items)
        return self.call("GET", "videos", part="snippet,status,processingDetails", id=ids, maxResults=50)["items"]

    def wait_until_processed(self, video_id, minutes=60):
        for _ in range(minutes * 2):
            found = self.call("GET", "videos", part="processingDetails,status", id=video_id)["items"]
            status = found[0]["processingDetails"]["processingStatus"] if found else "missing"
            if status == "succeeded":
                return
            if status != "processing":
                raise YouTubeError(f"YouTube could not process video {video_id}: {status}")
            self._sleep(30)
        raise YouTubeError(f"YouTube was still processing video {video_id} after {minutes} minutes")

    def wait_until_scheduled(self, video_id, publish_at, tries=6):
        """YouTube can take a few seconds to show a time it has just accepted. None waits until there is no time."""
        for attempt in range(tries):
            if attempt:
                self._sleep(10)
            found = self.call("GET", "videos", part="status", id=video_id)["items"]
            seen = found[0]["status"].get("publishAt") if found else "missing"
            if found and (seen and datetime.fromisoformat(seen)) == (publish_at and datetime.fromisoformat(publish_at)):
                return
        raise YouTubeError(f"YouTube did not confirm the schedule for video {video_id}: {seen}")
