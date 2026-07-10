import asyncio
import uuid
from pathlib import Path
from typing import Any, Callable

from fastapi import HTTPException
from starlette.concurrency import run_in_threadpool
from yt_dlp import YoutubeDL
from yt_dlp.utils import DownloadError

from cleanup import cleanup_old_temp_dirs
from schemas import AudioFormat, DownloadRequest, MediaInfoResponse, VideoFormat
from security import DOWNLOAD_DIR, DOWNLOAD_TIMEOUT_SECONDS, MAX_DURATION_SECONDS, MAX_FILESIZE_MB
from utils import clean_yt_dlp_error, detect_platform, sanitize_filename, validate_media_url

PREFERRED_VIDEO_HEIGHTS = {360, 480, 720, 1080, 1440, 2160}


def _filesize(format_data: dict[str, Any]) -> int | None:
    value = format_data.get("filesize") or format_data.get("filesize_approx")
    if isinstance(value, (int, float)) and value > 0:
        return int(value)
    return None


def _format_score(format_data: dict[str, Any]) -> tuple[int, int, float, int]:
    ext_score = 3 if format_data.get("ext") == "mp4" else 1
    audio_score = 2 if format_data.get("acodec") != "none" else 1
    tbr = float(format_data.get("tbr") or 0)
    size_known = 1 if _filesize(format_data) else 0
    return (ext_score, audio_score, tbr, size_known)


def _build_video_formats(info: dict[str, Any]) -> list[VideoFormat]:
    formats = info.get("formats") or []
    by_height: dict[int, dict[str, Any]] = {}

    for item in formats:
        if item.get("vcodec") == "none":
            continue
        height = item.get("height")
        if not isinstance(height, int) or height < 144:
            continue
        current = by_height.get(height)
        if current is None or _format_score(item) > _format_score(current):
            by_height[height] = item

    result: list[VideoFormat] = []
    for height in sorted(by_height.keys()):
        item = by_height[height]
        has_audio = item.get("acodec") != "none"
        ext = str(item.get("ext") or "mp4")
        format_id = str(item.get("format_id"))

        if not has_audio:
            if ext == "mp4":
                format_id = f"{format_id}+bestaudio[ext=m4a]/{format_id}+bestaudio/best"
            else:
                format_id = f"{format_id}+bestaudio/best"

        result.append(
            VideoFormat(
                format_id=format_id,
                quality=f"{height}p",
                height=height,
                width=item.get("width") if isinstance(item.get("width"), int) else None,
                fps=item.get("fps") if isinstance(item.get("fps"), (int, float)) else None,
                ext=ext,
                filesize=_filesize(item),
                has_audio=has_audio,
                has_video=True,
                label=f"{height}p {ext.upper()}",
            )
        )

    if not result:
        result.append(
            VideoFormat(
                format_id="bestvideo[ext=mp4]+bestaudio[ext=m4a]/bestvideo+bestaudio/best",
                quality="Best",
                height=None,
                width=None,
                fps=None,
                ext="mp4",
                filesize=None,
                has_audio=True,
                has_video=True,
                label="Best available MP4",
            )
        )

    return sorted(result, key=lambda fmt: fmt.height or 0)


def _build_audio_formats(info: dict[str, Any]) -> list[AudioFormat]:
    formats = info.get("formats") or []
    audio_only = [item for item in formats if item.get("acodec") != "none" and item.get("vcodec") == "none"]
    audio_only.sort(key=lambda item: float(item.get("abr") or item.get("tbr") or 0), reverse=True)

    result: list[AudioFormat] = []
    if audio_only:
        best = audio_only[0]
        result.append(
            AudioFormat(
                format_id=str(best.get("format_id") or "bestaudio/best"),
                label="Original best audio",
                ext=str(best.get("ext") or "webm"),
                abr=best.get("abr") if isinstance(best.get("abr"), (int, float)) else best.get("tbr"),
                filesize=_filesize(best),
            )
        )

        for ext_name in ("m4a", "opus"):
            matching = [item for item in audio_only if item.get("ext") == ext_name]
            if matching:
                item = matching[0]
                result.append(
                    AudioFormat(
                        format_id=str(item.get("format_id") or "bestaudio/best"),
                        label=f"{ext_name.upper()} if available",
                        ext=ext_name,
                        abr=item.get("abr") if isinstance(item.get("abr"), (int, float)) else item.get("tbr"),
                        filesize=_filesize(item),
                    )
                )

    return result


def _safe_info_options() -> dict[str, Any]:
    return {
        "quiet": True,
        "no_warnings": True,
        "skip_download": True,
        "noplaylist": True,
        "extract_flat": False,
        "cachedir": False,
        "http_headers": {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
            "Accept-Language": "en-US,en;q=0.9",
        },
    }


def _extract_info_blocking(url: str) -> dict[str, Any]:
    try:
        with YoutubeDL(_safe_info_options()) as ydl:
            return ydl.extract_info(url, download=False)
    except DownloadError as exc:
        raise HTTPException(status_code=400, detail=clean_yt_dlp_error(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=clean_yt_dlp_error(exc)) from exc


def _check_limits(info: dict[str, Any]) -> None:
    duration = info.get("duration")
    if isinstance(duration, (int, float)) and duration > MAX_DURATION_SECONDS:
        raise HTTPException(status_code=400, detail="This video is longer than the allowed limit.")

    max_bytes = MAX_FILESIZE_MB * 1024 * 1024
    filesize = info.get("filesize") or info.get("filesize_approx")
    if isinstance(filesize, (int, float)) and filesize > max_bytes:
        raise HTTPException(status_code=400, detail="The file is too large for the current server limit.")


def get_media_info(url: str) -> MediaInfoResponse:
    normalized_url = validate_media_url(url)
    info = _extract_info_blocking(normalized_url)
    _check_limits(info)

    webpage_url = validate_media_url(info.get("webpage_url") or normalized_url)
    return MediaInfoResponse(
        id=str(info.get("id") or ""),
        title=str(info.get("title") or "Untitled video"),
        thumbnail=info.get("thumbnail"),
        uploader=info.get("uploader") or info.get("channel"),
        duration=int(info["duration"]) if isinstance(info.get("duration"), (int, float)) else None,
        webpage_url=webpage_url,
        video_formats=_build_video_formats(info),
        audio_formats=_build_audio_formats(info),
        platform=detect_platform(webpage_url),
    )


def _find_final_file(job_dir: Path) -> Path:
    files = [path for path in job_dir.iterdir() if path.is_file() and not path.name.endswith(('.part', '.ytdl', '.temp'))]
    if not files:
        raise HTTPException(status_code=500, detail="The server could not prepare the file.")
    return max(files, key=lambda path: path.stat().st_mtime)


def _download_blocking(payload: DownloadRequest, progress_hook: Callable[[dict[str, Any]], None] | None = None, postprocessor_hook: Callable[[dict[str, Any]], None] | None = None) -> tuple[Path, str, Path]:
    normalized_url = validate_media_url(payload.url)
    info = _extract_info_blocking(normalized_url)
    _check_limits(info)

    base_dir = Path(DOWNLOAD_DIR)
    base_dir.mkdir(parents=True, exist_ok=True)
    cleanup_old_temp_dirs(base_dir)

    job_dir = base_dir / str(uuid.uuid4())
    job_dir.mkdir(parents=True, exist_ok=True)

    safe_title = sanitize_filename(str(info.get("title") or "clipfetch-download"))
    outtmpl = str(job_dir / f"{safe_title}-%(id)s.%(ext)s")
    common_options: dict[str, Any] = {
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
        "outtmpl": outtmpl,
        "restrictfilenames": False,
        "windowsfilenames": True,
        "cachedir": False,
        "retries": 3,
        "fragment_retries": 3,
        "socket_timeout": 30,
        "continuedl": False,
        "overwrites": True,
        "http_headers": {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
            "Accept-Language": "en-US,en;q=0.9",
        },
    }

    if progress_hook:
        common_options["progress_hooks"] = [progress_hook]
    if postprocessor_hook:
        common_options["postprocessor_hooks"] = [postprocessor_hook]

    if payload.mode == "video":
        if not payload.format_id:
            raise HTTPException(status_code=400, detail="This format is not available.")
        ydl_options = {
            **common_options,
            "format": payload.format_id,
            "merge_output_format": "mp4",
        }
    else:
        audio_format = payload.audio_format or "mp3"
        requested_format = payload.format_id or "bestaudio/best"

        if audio_format == "original":
            ydl_options = {
                **common_options,
                "format": requested_format,
            }
        else:
            postprocessor: dict[str, Any] = {
                "key": "FFmpegExtractAudio",
                "preferredcodec": audio_format,
            }
            if audio_format == "mp3" and payload.audio_quality:
                postprocessor["preferredquality"] = payload.audio_quality

            ydl_options = {
                **common_options,
                "format": "bestaudio/best",
                "postprocessors": [postprocessor],
            }

    try:
        with YoutubeDL(ydl_options) as ydl:
            ydl.download([normalized_url])
    except DownloadError as exc:
        raise HTTPException(status_code=400, detail=clean_yt_dlp_error(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=clean_yt_dlp_error(exc)) from exc

    final_file = _find_final_file(job_dir)
    if final_file.stat().st_size > MAX_FILESIZE_MB * 1024 * 1024:
        raise HTTPException(status_code=400, detail="The file is too large for the current server limit.")

    friendly_name = sanitize_filename(final_file.stem) + final_file.suffix.lower()
    return final_file, friendly_name, job_dir


async def get_media_info_async(url: str) -> MediaInfoResponse:
    return await asyncio.wait_for(run_in_threadpool(get_media_info, url), timeout=60)


def download_media_with_progress(
    payload: DownloadRequest,
    progress_hook: Callable[[dict[str, Any]], None] | None = None,
    postprocessor_hook: Callable[[dict[str, Any]], None] | None = None,
) -> tuple[Path, str, Path]:
    return _download_blocking(payload, progress_hook=progress_hook, postprocessor_hook=postprocessor_hook)


async def download_media_async(payload: DownloadRequest) -> tuple[Path, str, Path]:
    try:
        return await asyncio.wait_for(run_in_threadpool(_download_blocking, payload), timeout=DOWNLOAD_TIMEOUT_SECONDS)
    except asyncio.TimeoutError as exc:
        raise HTTPException(status_code=504, detail="The server could not prepare the file.") from exc
