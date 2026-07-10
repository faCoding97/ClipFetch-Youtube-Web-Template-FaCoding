# ClipFetch

ClipFetch is a complete Next.js + FastAPI application that lets a user paste a public YouTube or Instagram link, or any text containing one, detect the first supported media URL, inspect available video/audio formats, and download a selected video or audio file.

## Legal notice

Only use this tool for public videos you own, have permission to download, or are legally allowed to download.

ClipFetch is intentionally designed for public, permitted content only. It does not support DRM bypass, private videos, paid videos, login-protected videos, cookies, account login, CAPTCHA bypass, proxy bypass, age-restricted bypass, region-lock bypass, or playlist bulk downloading.

## Supported links

ClipFetch accepts public links from:

```txt
https://www.youtube.com/watch?v=...
https://youtu.be/...
https://www.youtube.com/shorts/...
https://www.instagram.com/reel/...
https://www.instagram.com/p/...
https://www.instagram.com/tv/...
```

Private Instagram posts, private accounts, login-required posts, and restricted content are rejected with a clean public-access message.

## Tech stack

- Frontend: Next.js 14 App Router, React 18, TypeScript, Tailwind CSS
- Backend: Python FastAPI
- Downloader: yt-dlp
- Media processing: FFmpeg
- Deployment: Docker / VPS
- Reverse proxy: Nginx-ready

The frontend pins Next.js to `14.2.10` and ESLint to `8.57.0`. If Next.js prints an outdated-version warning, it is only a warning for this pinned project and can be ignored unless you intentionally want to upgrade and test the dependency set.

## Project structure

```txt
clipfetch/
├─ frontend/
├─ backend/
├─ Dockerfile.frontend
├─ Dockerfile.backend
├─ docker-compose.yml
├─ .env.example
├─ .gitignore
└─ README.md
```

## Environment variables

Copy `.env.example` to `.env` for your own deployment values.

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
MAX_DURATION_SECONDS=7200
MAX_FILESIZE_MB=1000
DOWNLOAD_DIR=/tmp/clipfetch
FRONTEND_ORIGIN=http://localhost:3852
RATE_LIMIT_PER_MINUTE=10
DOWNLOAD_TIMEOUT_SECONDS=1800
```

### Variable notes

- `NEXT_PUBLIC_API_URL`: backend URL used by the browser.
- `MAX_DURATION_SECONDS`: maximum allowed video duration.
- `MAX_FILESIZE_MB`: maximum final file size.
- `DOWNLOAD_DIR`: temporary backend download folder.
- `FRONTEND_ORIGIN`: frontend origin allowed by CORS.
- `RATE_LIMIT_PER_MINUTE`: per-IP API rate limit.
- `DOWNLOAD_TIMEOUT_SECONDS`: maximum backend processing time for a download request.

## Local setup without Docker

### 1. Install FFmpeg

Ubuntu:

```bash
sudo apt update
sudo apt install ffmpeg
```

macOS with Homebrew:

```bash
brew install ffmpeg
```

Windows:

Install FFmpeg and make sure `ffmpeg` is available in your system PATH.

### 2. Run the backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Backend health check:

```bash
curl http://localhost:8000/health
```

### 3. Run the frontend

Open a second terminal:

```bash
cd frontend
npm install
NEXT_PUBLIC_API_URL=http://localhost:8000 npm run dev
```

Open:

```txt
http://localhost:3852
```

## Docker setup

From the project root:

```bash
docker compose up --build
```

Then open:

```txt
http://localhost:3852
```

Backend runs on:

```txt
http://localhost:8000
```

## VPS deployment

1. Install Docker and Docker Compose on the VPS.
2. Upload the project folder to the server.
3. Create a production `.env` from `.env.example`.
4. Set `FRONTEND_ORIGIN` to your real frontend domain.
5. Set `NEXT_PUBLIC_API_URL` to your public backend URL, or use an Nginx `/api/` proxy and set it to your frontend domain.
6. Start the app:

```bash
docker compose up --build -d
```

View logs:

```bash
docker compose logs -f
```

Update yt-dlp:

```bash
docker compose build --no-cache backend
docker compose up -d
```

Temporary files are stored in `DOWNLOAD_DIR`. The app deletes per-request folders after each response and also includes fallback cleanup for old folders.

## Nginx reverse proxy example

This example serves the frontend on the main domain and proxies backend API requests under `/api/`.

```nginx
server {
    listen 80;
    server_name clipfetch.example.com;

    client_max_body_size 50m;

    location / {
        proxy_pass http://127.0.0.1:3852;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }

    location /api/ {
        proxy_pass http://127.0.0.1:8000/api/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 1800s;
        proxy_send_timeout 1800s;
        send_timeout 1800s;
        proxy_buffering off;
    }

    location /health {
        proxy_pass http://127.0.0.1:8000/health;
        proxy_set_header Host $host;
    }
}
```

For HTTPS, install Certbot and add a certificate for your domain.

## How the app handles safety

- Only YouTube and Instagram public media URLs are accepted.
- Only HTTP/HTTPS URLs are accepted.
- Localhost, private IPs, internal hosts, non-web protocols, and unsupported URLs are rejected.
- Playlist bulk downloading is disabled with `noplaylist`.
- Cookies, cookie files, username/password options, proxy bypass, browser cookie import, login, and account access are not implemented.
- Inaccessible content returns a clean message: `This content is not publicly accessible.`

## Troubleshooting

### Backend offline

Check:

```bash
curl http://localhost:8000/health
```

If Docker is used:

```bash
docker compose logs backend
```

### FFmpeg missing

Install FFmpeg manually or rebuild the backend Docker image. The backend Dockerfile installs FFmpeg automatically.

### Content unavailable

The YouTube or Instagram link may be private, login-protected, region-limited, age-restricted, removed, or otherwise not publicly accessible. ClipFetch will not bypass these restrictions.

### Format unavailable

The selected quality may not exist for that media. Refresh the page, paste the link again, and select another quality.

### File too large

Increase `MAX_FILESIZE_MB` if your VPS has enough storage and bandwidth.

### Video too long

Increase `MAX_DURATION_SECONDS` if your server can safely process longer media.

### CORS issue

Set `FRONTEND_ORIGIN` to the exact frontend URL, for example:

```env
FRONTEND_ORIGIN=https://clipfetch.example.com
```

Then restart the backend.

### Docker permissions

Make sure Docker can write to the temp volume or the configured `DOWNLOAD_DIR`.

### yt-dlp needs updating

YouTube and Instagram change frequently. Rebuild the backend image without cache:

```bash
docker compose build --no-cache backend
docker compose up -d
```

## Production notes

- Do not deploy this to Vercel serverless for downloading or conversion. Large media responses and FFmpeg processing are better suited for a VPS or container server.
- Place the service behind Nginx and HTTPS.
- Keep disk space monitored.
- Keep yt-dlp updated.
- Keep the legal notice visible and clear.
