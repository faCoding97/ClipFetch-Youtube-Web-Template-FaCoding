# ClipFetch 2.0

ClipFetch is a Docker-ready web app for downloading **public** YouTube and Instagram media that the user owns, has permission to download, or is legally allowed to download.

Version 2.0 adds:

- Real download progress with job tracking
- Professional Video and Audio selection cards
- Smart recommended quality labels
- Download history saved in browser localStorage
- PWA install support and Web Share Target support
- Better public Instagram link support

## Legal Notice

Only use this tool for public videos you own, have permission to download, or are legally allowed to download.

ClipFetch does **not** support:

- DRM bypass
- private video access
- paid video access
- login-protected video access
- cookie-based access
- browser cookie import
- YouTube or Instagram account login
- CAPTCHA bypass
- proxy bypass
- age-restricted content bypass
- region-lock bypass
- playlist bulk downloading

If content is not publicly accessible, the app shows a clean error message.

## Tech Stack

- Frontend: Next.js 14 App Router, TypeScript, Tailwind CSS
- Backend: Python FastAPI
- Downloader: yt-dlp
- Media processing: FFmpeg
- Deployment: Docker / VPS

## Supported Public Links

YouTube:

```txt
https://www.youtube.com/watch?v=...
https://youtube.com/watch?v=...
https://youtu.be/...
https://youtube.com/shorts/...
```

Instagram public posts/reels:

```txt
https://www.instagram.com/reel/...
https://instagram.com/reel/...
https://www.instagram.com/p/...
https://instagram.com/p/...
https://www.instagram.com/tv/...
```

Private/login-required Instagram content is intentionally not supported.

## Version 2.0 Download Flow

The frontend no longer waits on one long `/api/download` request. It now uses a job flow:

```txt
POST /api/jobs              Create download job
GET  /api/jobs/{job_id}     Poll live progress
GET  /api/jobs/{job_id}/file Download final file when ready
```

The old `/api/download` endpoint is still available for compatibility.

## Local Setup Without Docker

### Backend

Install FFmpeg first.

Ubuntu:

```bash
sudo apt update
sudo apt install ffmpeg
```

Windows: install FFmpeg and make sure `ffmpeg` is available in PATH.

Then run:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Backend health check:

```txt
http://localhost:8000/health
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The local dev frontend runs on:

```txt
http://localhost:3852
```

## Docker Setup

From the project root:

```bash
docker compose up --build
```

Open:

```txt
http://localhost:3852
```

Backend:

```txt
http://localhost:8000/health
```

Stop containers:

```bash
docker compose down
```

Run in background:

```bash
docker compose up -d --build
```

View logs:

```bash
docker compose logs -f
```

## Environment Variables

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
MAX_DURATION_SECONDS=7200
MAX_FILESIZE_MB=1000
DOWNLOAD_DIR=/tmp/clipfetch
FRONTEND_ORIGIN=http://localhost:3852
RATE_LIMIT_PER_MINUTE=10
DOWNLOAD_TIMEOUT_SECONDS=1800
```

## PWA Support

The frontend includes:

- `manifest.webmanifest`
- service worker shell cache
- install prompt support
- Web Share Target support

On mobile, users can install ClipFetch and share a public YouTube/Instagram link into the app.

## VPS Deployment Notes

For production, deploy the backend on a VPS because yt-dlp and FFmpeg need long-running server resources. Vercel is fine for the frontend, but not for the media-processing backend.

Recommended setup:

```txt
Frontend: Vercel or VPS static/Next service
Backend: VPS + Docker + Nginx
```

Update `NEXT_PUBLIC_API_URL` in the frontend build to your backend domain, for example:

```env
NEXT_PUBLIC_API_URL=https://api.example.com
```

Update backend CORS:

```env
FRONTEND_ORIGIN=https://your-frontend-domain.com
```

## Example Nginx Reverse Proxy

```nginx
server {
    listen 80;
    server_name clipfetch.example.com;

    location / {
        proxy_pass http://127.0.0.1:3852;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

server {
    listen 80;
    server_name api.clipfetch.example.com;

    client_max_body_size 50m;
    proxy_read_timeout 3600s;
    proxy_send_timeout 3600s;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

## Troubleshooting

### `localhost:3852` shows an old site

This project maps the frontend to port `3852`:

```txt
http://localhost:3852
```

Check running containers:

```bash
docker ps
```

Stop everything if needed:

```bash
docker stop $(docker ps -q)
```

### Backend offline

Check:

```txt
http://localhost:8000/health
```

View logs:

```bash
docker compose logs -f backend
```

### FFmpeg missing

Install FFmpeg or use Docker. The backend Docker image installs FFmpeg automatically.

### Instagram link fails

Only public posts, reels, and TV links are supported. Private posts, login-required content, and blocked content are rejected.

### YouTube or Instagram changes break downloads

Update yt-dlp:

```bash
pip install -U yt-dlp
```

In Docker, rebuild:

```bash
docker compose build --no-cache backend
docker compose up -d
```

### File too large or video too long

Adjust:

```env
MAX_DURATION_SECONDS=
MAX_FILESIZE_MB=
```

### CORS issue

Make sure backend has the real frontend URL:

```env
FRONTEND_ORIGIN=http://localhost:3852
```

or production domain:

```env
FRONTEND_ORIGIN=https://your-domain.com
```

## Development Notes

- Client components that use hooks or browser APIs are named `.client.tsx`.
- The app does not use cookies, login, or authentication bypass.
- Temporary download folders are created under `DOWNLOAD_DIR` and cleaned after downloads.
- Browser download history is stored locally in the user's browser only.
