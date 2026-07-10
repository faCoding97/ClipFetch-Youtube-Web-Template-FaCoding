from fastapi import BackgroundTasks, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from starlette.status import HTTP_429_TOO_MANY_REQUESTS

from cleanup import cleanup_folder
from downloader import download_media_async, get_media_info_async
from schemas import DownloadRequest, InfoRequest
from security import FRONTEND_ORIGIN, RATE_LIMIT_PER_MINUTE, limiter

app = FastAPI(
    title="ClipFetch API",
    version="1.0.0",
    description="Public-video-only media info and download API for ClipFetch.",
)

app.state.limiter = limiter
app.add_middleware(SlowAPIMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN, "http://localhost:3852", "http://127.0.0.1:3852", "http://localhost:3852", "http://127.0.0.1:3852"],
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
    return {"name": "ClipFetch API", "status": "ok"}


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
