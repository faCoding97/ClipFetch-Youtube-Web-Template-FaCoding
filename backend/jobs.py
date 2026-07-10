from __future__ import annotations

import threading
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Literal

from fastapi import HTTPException

from cleanup import cleanup_folder
from downloader import download_media_with_progress
from schemas import DownloadRequest

JobStatus = Literal["queued", "preparing", "downloading", "converting", "ready", "error"]

_executor = ThreadPoolExecutor(max_workers=2)
_jobs: dict[str, dict[str, Any]] = {}
_jobs_lock = threading.Lock()


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _public_job(job_id: str, job: dict[str, Any]) -> dict[str, Any]:
    return {
        "job_id": job_id,
        "status": job.get("status", "queued"),
        "percent": job.get("percent"),
        "downloaded_bytes": job.get("downloaded_bytes"),
        "total_bytes": job.get("total_bytes"),
        "speed": job.get("speed"),
        "eta": job.get("eta"),
        "message": job.get("message"),
        "filename": job.get("filename"),
        "can_download": job.get("status") == "ready",
        "created_at": job.get("created_at"),
        "updated_at": job.get("updated_at"),
    }


def _set_job(job_id: str, **updates: Any) -> None:
    with _jobs_lock:
        job = _jobs.get(job_id)
        if not job:
            return
        job.update(updates)
        job["updated_at"] = _now_iso()


def _progress_hook(job_id: str):
    def hook(data: dict[str, Any]) -> None:
        status = data.get("status")
        if status == "downloading":
            downloaded = data.get("downloaded_bytes")
            total = data.get("total_bytes") or data.get("total_bytes_estimate")
            percent = None
            if isinstance(downloaded, (int, float)) and isinstance(total, (int, float)) and total > 0:
                percent = max(0, min(100, round((downloaded / total) * 100, 1)))

            _set_job(
                job_id,
                status="downloading",
                percent=percent,
                downloaded_bytes=int(downloaded) if isinstance(downloaded, (int, float)) else None,
                total_bytes=int(total) if isinstance(total, (int, float)) else None,
                speed=float(data.get("speed")) if isinstance(data.get("speed"), (int, float)) else None,
                eta=int(data.get("eta")) if isinstance(data.get("eta"), (int, float)) else None,
                message="Downloading",
            )
        elif status == "finished":
            _set_job(job_id, status="converting", percent=100, message="Converting")
    return hook


def _postprocessor_hook(job_id: str):
    def hook(data: dict[str, Any]) -> None:
        status = data.get("status")
        if status in {"started", "processing"}:
            _set_job(job_id, status="converting", percent=100, message="Converting")
        elif status == "finished":
            _set_job(job_id, status="converting", percent=100, message="Finalizing")
    return hook


def _run_job(job_id: str, payload: DownloadRequest) -> None:
    try:
        _set_job(job_id, status="preparing", percent=0, message="Preparing")
        final_file, filename, job_dir = download_media_with_progress(
            payload,
            progress_hook=_progress_hook(job_id),
            postprocessor_hook=_postprocessor_hook(job_id),
        )
        _set_job(
            job_id,
            status="ready",
            percent=100,
            message="Ready",
            filename=filename,
            final_file=str(final_file),
            job_dir=str(job_dir),
        )
    except HTTPException as exc:
        _set_job(job_id, status="error", percent=None, message=str(exc.detail))
    except Exception:
        _set_job(job_id, status="error", percent=None, message="The server could not prepare the file.")


def create_download_job(payload: DownloadRequest) -> dict[str, Any]:
    job_id = str(uuid.uuid4())
    with _jobs_lock:
        _jobs[job_id] = {
            "status": "queued",
            "percent": 0,
            "message": "Queued",
            "created_at": _now_iso(),
            "updated_at": _now_iso(),
            "payload_mode": payload.mode,
        }
    _executor.submit(_run_job, job_id, payload)
    return get_download_job(job_id)


def get_download_job(job_id: str) -> dict[str, Any]:
    with _jobs_lock:
        job = _jobs.get(job_id)
        if not job:
            raise HTTPException(status_code=404, detail="The server could not prepare the file.")
        return _public_job(job_id, dict(job))


def get_ready_file(job_id: str) -> tuple[Path, str, Path]:
    with _jobs_lock:
        job = _jobs.get(job_id)
        if not job:
            raise HTTPException(status_code=404, detail="The server could not prepare the file.")
        if job.get("status") != "ready":
            raise HTTPException(status_code=409, detail="The server could not prepare the file.")
        final_file = Path(str(job.get("final_file")))
        filename = str(job.get("filename") or "clipfetch-download")
        job_dir = Path(str(job.get("job_dir")))

    if not final_file.exists() or not final_file.is_file():
        raise HTTPException(status_code=404, detail="The server could not prepare the file.")
    return final_file, filename, job_dir


def forget_job(job_id: str) -> None:
    with _jobs_lock:
        job = _jobs.pop(job_id, None)
    if job and job.get("job_dir"):
        cleanup_folder(Path(str(job["job_dir"])))
