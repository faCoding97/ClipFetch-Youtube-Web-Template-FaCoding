import ipaddress
import re
import unicodedata
from urllib.parse import parse_qs, urlencode, urlparse, urlunparse

from fastapi import HTTPException

ALLOWED_HOSTS = {
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "youtu.be",
    "instagram.com",
    "www.instagram.com",
    "m.instagram.com",
}
VIDEO_ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")
INSTAGRAM_SHORTCODE_RE = re.compile(r"^[A-Za-z0-9_-]{5,120}$")
SAFE_FILENAME_RE = re.compile(r"[^A-Za-z0-9._ -]+")
INVALID_LINK_MESSAGE = "I couldn't find a valid YouTube or Instagram public link in your text."
INACCESSIBLE_MESSAGE = "This content is not publicly accessible."


def sanitize_filename(name: str, fallback: str = "clipfetch-download") -> str:
    normalized = unicodedata.normalize("NFKD", name or "").encode("ascii", "ignore").decode("ascii")
    cleaned = SAFE_FILENAME_RE.sub("-", normalized).strip(" .-_")
    cleaned = re.sub(r"\s+", " ", cleaned)
    return (cleaned[:170] or fallback).strip()


def _is_ip_private_or_local(hostname: str) -> bool:
    try:
        ip = ipaddress.ip_address(hostname.strip("[]"))
    except ValueError:
        return False
    return ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast


def _clean_hostname(hostname: str | None) -> str:
    if not hostname:
        return ""
    return hostname.lower().rstrip(".")


def _validate_common(raw_url: str):
    if not raw_url or len(raw_url) > 2048:
        raise HTTPException(status_code=400, detail=INVALID_LINK_MESSAGE)

    if re.search(r"[\x00-\x1f\x7f]", raw_url):
        raise HTTPException(status_code=400, detail=INVALID_LINK_MESSAGE)

    parsed = urlparse(raw_url.strip())
    scheme = parsed.scheme.lower()
    if scheme not in {"http", "https"}:
        raise HTTPException(status_code=400, detail=INVALID_LINK_MESSAGE)

    hostname = _clean_hostname(parsed.hostname)
    if not hostname or _is_ip_private_or_local(hostname):
        raise HTTPException(status_code=400, detail=INVALID_LINK_MESSAGE)

    if hostname not in ALLOWED_HOSTS:
        raise HTTPException(status_code=400, detail=INVALID_LINK_MESSAGE)

    return parsed, hostname


def _normalize_youtube_url(parsed, hostname: str) -> str | None:
    video_id: str | None = None
    path_parts = [part for part in parsed.path.split("/") if part]
    query = parse_qs(parsed.query)

    if hostname == "youtu.be":
        if path_parts:
            video_id = path_parts[0]
    elif path_parts and path_parts[0] == "shorts" and len(path_parts) >= 2:
        video_id = path_parts[1]
    elif parsed.path == "/watch":
        values = query.get("v")
        if values:
            video_id = values[0]

    if not video_id or not VIDEO_ID_RE.match(video_id):
        return None

    normalized_query = urlencode({"v": video_id})
    return urlunparse(("https", "www.youtube.com", "/watch", "", normalized_query, ""))


def _normalize_instagram_url(parsed, hostname: str) -> str | None:
    if hostname not in {"instagram.com", "www.instagram.com", "m.instagram.com"}:
        return None

    path_parts = [part for part in parsed.path.split("/") if part]
    if len(path_parts) < 2:
        return None

    media_type = "reel" if path_parts[0] == "reels" else path_parts[0]
    shortcode = path_parts[1]

    if media_type not in {"p", "reel", "tv"}:
        return None
    if not INSTAGRAM_SHORTCODE_RE.match(shortcode):
        return None

    return urlunparse(("https", "www.instagram.com", f"/{media_type}/{shortcode}/", "", "", ""))


def detect_platform(normalized_url: str) -> str:
    hostname = _clean_hostname(urlparse(normalized_url).hostname)
    if "instagram.com" in hostname:
        return "instagram"
    return "youtube"


def validate_media_url(raw_url: str) -> str:
    parsed, hostname = _validate_common(raw_url)
    normalized = _normalize_youtube_url(parsed, hostname) or _normalize_instagram_url(parsed, hostname)
    if not normalized:
        raise HTTPException(status_code=400, detail=INVALID_LINK_MESSAGE)
    return normalized


def validate_youtube_url(raw_url: str) -> str:
    return validate_media_url(raw_url)


def clean_yt_dlp_error(exc: Exception) -> str:
    text = str(exc).lower()
    inaccessible_markers = [
        "private video",
        "private account",
        "sign in",
        "login",
        "log in",
        "members-only",
        "members only",
        "this video is unavailable",
        "video unavailable",
        "not available",
        "copyright",
        "premieres in",
        "age-restricted",
        "confirm your age",
        "captcha",
        "403 forbidden",
        "401 unauthorized",
        "429 too many requests",
        "requested content is not available",
    ]
    if any(marker in text for marker in inaccessible_markers):
        return INACCESSIBLE_MESSAGE
    if "requested format is not available" in text or "format is not available" in text:
        return "This format is not available."
    if "ffmpeg" in text:
        return "The server could not prepare the file."
    return "The server could not prepare the file."
