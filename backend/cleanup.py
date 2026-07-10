import shutil
import time
from pathlib import Path


def cleanup_folder(path: str | Path) -> None:
    try:
        shutil.rmtree(path, ignore_errors=True)
    except Exception:
        pass


def cleanup_old_temp_dirs(download_dir: str | Path, max_age_seconds: int = 24 * 60 * 60) -> None:
    base = Path(download_dir)
    if not base.exists():
        return

    now = time.time()
    for child in base.iterdir():
        try:
            if child.is_dir() and now - child.stat().st_mtime > max_age_seconds:
                shutil.rmtree(child, ignore_errors=True)
        except Exception:
            continue
