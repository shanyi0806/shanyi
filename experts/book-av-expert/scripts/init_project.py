#!/usr/bin/env python3
"""初始化一本书的音视频解读项目目录。"""
import argparse
import json
import re
from pathlib import Path
from datetime import datetime

BASE = Path(__file__).resolve().parent.parent


def slugify(text: str) -> str:
    text = re.sub(r"[《》\s]+", "", text)
    text = re.sub(r"[^\w\u4e00-\u9fff-]", "", text)
    return text[:40] or "book"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--title", required=True, help="书名")
    ap.add_argument("--slug", help="英文短名，省略则从书名生成")
    ap.add_argument("--author", default="", help="作者")
    ap.add_argument("--base", default=str(BASE / "books"), help="项目根目录")
    ap.add_argument("--minutes", type=int, default=10, help="目标时长（分钟）")
    ap.add_argument("--voice", default="zh-CN-YunxiNeural", help="配音音色")
    args = ap.parse_args()

    slug = args.slug or slugify(args.title)
    root = Path(args.base) / slug
    for sub in ["candidates", "audio", "video", "images", "subtitles"]:
        (root / sub).mkdir(parents=True, exist_ok=True)

    meta = {
        "title": args.title,
        "author": args.author,
        "slug": slug,
        "target_minutes": args.minutes,
        "voice": args.voice,
        "created": datetime.now().isoformat(timespec="seconds"),
    }
    (root / "project.json").write_text(
        json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    tmpl = (BASE / "templates" / "DIGEST.md.template").read_text(encoding="utf-8")
    digest = (tmpl.replace("{{书名}}", args.title)
                 .replace("{{作者}}", args.author or "（待补）")
                 .replace("{{时长}}", str(args.minutes))
                 .replace("{{风格}}", "通俗干货"))
    (root / "DIGEST.md").write_text(digest, encoding="utf-8")

    print(json.dumps({
        "root": str(root),
        "dirs": [str(p) for p in root.iterdir() if p.is_dir()],
        "next": "让总编读全文写 BOOK_OVERVIEW.md，再并行跑 5 个拆解 Agent",
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
