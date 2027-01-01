import os
import shutil
import zipfile
from pathlib import Path

ROOT = Path.cwd()
TARGET_DIR = ROOT / "NEXUS_PROJECT"
EXPORTS_DIR = ROOT / "public" / "exports"
ZIP_PATH = EXPORTS_DIR / "NEXUS_PROJECT.zip"

ROOT_FILES = [
    "package.json",
    "bun.lock",
    "tsconfig.json",
    "vite.config.ts",
    "index.html",
    "server.ts",
    "metadata.json",
    ".env.example",
    ".gitignore",
]

README_TEXT = """================================================================
NEXUS GAME STUDIO / DANCE STUDIO / AI FILM / 3D MOVIE
TRỌN BỘ DỰ ÁN TRONG 1 THƯ MỤC (NEXUS_PROJECT)
================================================================

Cấu trúc bên trong thư mục này:
- src/                 Toàn bộ mã nguồn React, TypeScript, CSS, Three.js 3D & ảnh nhân vật
- public/assets/       Toàn bộ 12 video phân cảnh MP4 & tài nguyên đính kèm
- scripts/             Các script hỗ trợ xuất bản và dựng video
- exports/             Bản gộp mã nguồn (nexus_all_code.txt) & bản 1 file (nexus_all_in_one.html)
- server.ts            Máy chủ Express (dev & production)
- package.json         Danh sách thư viện & lệnh chạy

Cách chạy lại trên máy tính:
1. Mở Terminal / PowerShell ngay trong thư mục NEXUS_PROJECT
2. Cài thư viện:  npm install
3. Chạy ứng dụng: npm run dev
4. Mở trình duyệt tại: http://localhost:3000

(Lưu ý: nếu chỉ muốn xem toàn bộ code gộp trong 1 file, mở exports/nexus_all_code.txt)
"""


def main() -> None:
    EXPORTS_DIR.mkdir(parents=True, exist_ok=True)

    # Rebuild clean NEXUS_PROJECT folder
    if TARGET_DIR.exists():
        shutil.rmtree(TARGET_DIR)
    TARGET_DIR.mkdir(parents=True, exist_ok=True)

    # Copy root config & server files
    for name in ROOT_FILES:
        src = ROOT / name
        if src.is_file():
            shutil.copy2(src, TARGET_DIR / name)

    # Copy src/ (excluding any nested junk)
    src_dir = ROOT / "src"
    if src_dir.is_dir():
        shutil.copytree(src_dir, TARGET_DIR / "src")

    # Copy scripts/
    scripts_dir = ROOT / "scripts"
    if scripts_dir.is_dir():
        shutil.copytree(scripts_dir, TARGET_DIR / "scripts")

    # Copy public/assets/
    assets_dir = ROOT / "public" / "assets"
    if assets_dir.is_dir():
        shutil.copytree(assets_dir, TARGET_DIR / "public" / "assets")

    # Copy previously exported single-file bundles (exclude any zip to avoid recursion)
    out_exports = TARGET_DIR / "exports"
    out_exports.mkdir(parents=True, exist_ok=True)
    for fname in ("nexus_all_code.txt", "nexus_all_in_one.html"):
        fpath = EXPORTS_DIR / fname
        if fpath.is_file():
            shutil.copy2(fpath, out_exports / fname)

    # Add README
    (TARGET_DIR / "README_HUONG_DAN.txt").write_text(README_TEXT, encoding="utf-8")

    # Build downloadable ZIP containing the single top-level folder NEXUS_PROJECT/
    tmp_zip = EXPORTS_DIR / "NEXUS_PROJECT.tmp.zip"
    if tmp_zip.exists():
        tmp_zip.unlink()

    file_count = 0
    with zipfile.ZipFile(tmp_zip, mode="w", allowZip64=True) as zf:
        for path in sorted(TARGET_DIR.rglob("*")):
            if path.is_file():
                arcname = Path("NEXUS_PROJECT") / path.relative_to(TARGET_DIR)
                # Store already-compressed media files without wasting CPU
                ext = path.suffix.lower()
                compress_type = (
                    zipfile.ZIP_STORED
                    if ext in {".mp4", ".jpg", ".jpeg", ".png", ".webp", ".zip"}
                    else zipfile.ZIP_DEFLATED
                )
                zf.write(path, arcname.as_posix(), compress_type=compress_type)
                file_count += 1

    if ZIP_PATH.exists():
        ZIP_PATH.unlink()
    tmp_zip.rename(ZIP_PATH)

    zip_mb = ZIP_PATH.stat().st_size / (1024 * 1024)
    print(f"Packed {file_count} files into NEXUS_PROJECT/ and {ZIP_PATH.relative_to(ROOT)} ({zip_mb:.2f} MB)")


if __name__ == "__main__":
    main()
