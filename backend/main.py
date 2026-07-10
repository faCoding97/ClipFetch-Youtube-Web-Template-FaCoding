from fastapi import BackgroundTasks, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from starlette.status import HTTP_429_TOO_MANY_REQUESTS

from cleanup import cleanup_folder
from downloader import download_media_async, get_media_info_async
from jobs import create_download_job, get_download_job, get_ready_file, forget_job
from schemas import DownloadJobResponse, DownloadRequest, InfoRequest
from security import FRONTEND_ORIGIN, RATE_LIMIT_PER_MINUTE, limiter

app = FastAPI(
    title="ClipFetch API",
    version="2.0.0",
    description="Public-video-only media info, job progress, and download API for ClipFetch.",
)

app.state.limiter = limiter
app.add_middleware(SlowAPIMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        FRONTEND_ORIGIN,
        "http://localhost:3852",
        "http://127.0.0.1:3852",
        "http://localhost:3852",
        "http://127.0.0.1:3852",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)


@app.exception_handler(RateLimitExceeded)
async def rate_limit_handler(request: Request, exc: RateLimitExceeded):
    return JSONResponse(
        status_code=HTTP_429_TOO_MANY_REQUESTS,
        content={"detail": "Too many requests. Please try again shortly."},
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})


@app.get("/")
async def root():
    return {"name": "ClipFetch API", "status": "ok", "version": "2.0.0"}


@app.get("/health")
async def health():
    return {"status": "healthy"}


@app.post("/api/info")
@limiter.limit(f"{RATE_LIMIT_PER_MINUTE}/minute")
async def api_info(request: Request, payload: InfoRequest):
    return await get_media_info_async(payload.url)


@app.post("/api/download")
@limiter.limit(f"{RATE_LIMIT_PER_MINUTE}/minute")
async def api_download(request: Request, payload: DownloadRequest, background_tasks: BackgroundTasks):
    final_file, filename, job_dir = await download_media_async(payload)
    background_tasks.add_task(cleanup_folder, job_dir)
    return FileResponse(
        path=final_file,
        filename=filename,
        media_type="application/octet-stream",
        background=background_tasks,
    )


@app.post("/api/jobs", response_model=DownloadJobResponse)
@limiter.limit(f"{RATE_LIMIT_PER_MINUTE}/minute")
async def api_create_job(request: Request, payload: DownloadRequest):
    return create_download_job(payload)


@app.get("/api/jobs/{job_id}", response_model=DownloadJobResponse)
@limiter.limit(f"{RATE_LIMIT_PER_MINUTE * 12}/minute")
async def api_get_job(request: Request, job_id: str):
    return get_download_job(job_id)


@app.get("/api/jobs/{job_id}/file")
@limiter.limit(f"{RATE_LIMIT_PER_MINUTE}/minute")
async def api_get_job_file(request: Request, job_id: str, background_tasks: BackgroundTasks):
    final_file, filename, job_dir = get_ready_file(job_id)
    background_tasks.add_task(forget_job, job_id)
    return FileResponse(
        path=final_file,
        filename=filename,
        media_type="application/octet-stream",
        background=background_tasks,
    )
