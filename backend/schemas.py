from typing import Literal, Optional

from pydantic import BaseModel, Field


class InfoRequest(BaseModel):
    url: str = Field(min_length=8, max_length=2048)


class VideoFormat(BaseModel):
    format_id: str
    quality: str
    height: Optional[int] = None
    width: Optional[int] = None
    fps: Optional[float] = None
    ext: str
    filesize: Optional[int] = None
    has_audio: bool
    has_video: bool
    label: str


class AudioFormat(BaseModel):
    format_id: str
    label: str
    ext: str
    abr: Optional[float] = None
    filesize: Optional[int] = None


class MediaInfoResponse(BaseModel):
    id: str
    title: str
    thumbnail: Optional[str] = None
    uploader: Optional[str] = None
    duration: Optional[int] = None
    webpage_url: str
    video_formats: list[VideoFormat]
    audio_formats: list[AudioFormat]
    platform: Optional[Literal["youtube", "instagram"]] = None


class DownloadRequest(BaseModel):
    url: str = Field(min_length=8, max_length=2048)
    mode: Literal["video", "audio"]
    format_id: Optional[str] = Field(default=None, max_length=200)
    quality: Optional[str] = Field(default=None, max_length=20)
    audio_format: Optional[Literal["original", "mp3", "m4a", "opus"]] = "mp3"
    audio_quality: Optional[Literal["128", "192", "320"]] = "192"


class DownloadJobResponse(BaseModel):
    job_id: str
    status: Literal["queued", "preparing", "downloading", "converting", "ready", "error"]
    percent: Optional[float] = None
    downloaded_bytes: Optional[int] = None
    total_bytes: Optional[int] = None
    speed: Optional[float] = None
    eta: Optional[int] = None
    message: Optional[str] = None
    filename: Optional[str] = None
    can_download: bool = False
    created_at: Optional[str] = None
    updated_at: Optional[str] = None
