#!/usr/bin/env python3
"""用本地 ffmpeg 把分镜、配音、字幕合成讲解视频（无需调用付费视频模型）。

经济模式：不传 --images，用 PIL 程序化生成信息卡片背景。
精品模式：传 --images 目录，里面放 scene_001.png ... 由 ImageGen 生成的插图。

用法：
  python3 scripts/build_video.py --storyboard books/<slug>/STORYBOARD.json \
      --audio books/<slug>/audio/narration.mp3 \
      --subtitles books/<slug>/subtitles/narration.srt \
      --outdir books/<slug> [--images books/<slug>/images]
"""
import argparse
import json
import math
import re
import shutil
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

FFMPEG_CANDIDATES = [r"D:\qclaw\tools\bin\ffmpeg.exe", r"C:\ffmpeg\bin\ffmpeg.exe"]


def find_ffmpeg() -> str:
    p = shutil.which("ffmpeg")
    if p:
        return p
    for c in FFMPEG_CANDIDATES:
        if Path(c).exists():
            return c
    raise SystemExit("找不到 ffmpeg")


def load_font(size: int):
    for p in [r"C:\Windows\Fonts\msyhbd.ttc", r"C:\Windows\Fonts\msyh.ttc",
              r"C:\Windows\Fonts\simhei.ttf", r"C:\Windows\Fonts\arial.ttf"]:
        if Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def hex_to_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


PALETTES = [
    ("#1B2A4A", "#3A6073"), ("#2D1B4E", "#6B4C9A"),
    ("#0F3443", "#34E89E"), ("#3A1C1C", "#C1440E"),
    ("#1A2A3A", "#4A6FA5"), ("#2B1B34", "#8E5A7A"),
    ("#12232E", "#2074A0"), ("#2F1B2A", "#B56576"),
]


def make_card(out: Path, title: str, chapter: str, idx: int, total: int,
              palette_idx: int, width: int = 1280, height: int = 720) -> Path:
    c1, c2 = PALETTES[palette_idx % len(PALETTES)]
    r1, g1, b1 = hex_to_rgb(c1)
    r2, g2, b2 = hex_to_rgb(c2)
    img = Image.new("RGB", (width, height))
    px = img.load()
    for y in range(height):
        t = y / height
        rr, gg, bb = int(r1 + (r2 - r1) * t), int(g1 + (g2 - g1) * t), int(b1 + (b2 - b1) * t)
        for x in range(width):
            px[x, y] = (rr, gg, bb)

    d = ImageDraw.Draw(img, "RGBA")
    # 装饰几何元素
    for k in range(4):
        rad = 120 + k * 95
        cx, cy = width - 140, 130
        d.ellipse([cx - rad, cy - rad, cx + rad, cy + rad],
                  outline=(255, 255, 255, 22 - k * 4), width=2)
    d.rectangle([80, 90, 92, height - 90], fill=(255, 255, 255, 55))
    d.ellipse([width - 210, height - 190, width - 90, height - 70], fill=(255, 255, 255, 12))

    f_chapter = load_font(30)
    f_title = load_font(64)
    f_foot = load_font(22)
    f_num = load_font(20)

    d.text((115, 110), chapter, font=f_chapter, fill=(255, 255, 255, 190))
    # 标题自动折行
    maxw = width - 240
    lines, cur = [], ""
    for ch in title:
        test = cur + ch
        if d.textlength(test, font=f_title) > maxw and cur:
            lines.append(cur)
            cur = ch
        else:
            cur = test
    if cur:
        lines.append(cur)
    lines = lines[:3]
    y0 = height // 2 - len(lines) * 42
    for line in lines:
        d.text((115, y0), line, font=f_title, fill=(255, 255, 255, 245))
        y0 += 84

    d.text((115, height - 115), "书韵 · 音视频解读", font=f_foot, fill=(255, 255, 255, 145))
    num = f"{idx:02d} / {total:02d}"
    d.text((width - 115 - d.textlength(num, font=f_num), height - 105), num,
           font=f_num, fill=(255, 255, 255, 145))
    out.parent.mkdir(parents=True, exist_ok=True)
    img.save(out, quality=92)
    return out


def probe_duration(path: Path, ffmpeg: str) -> float:
    """读取真实时长（用 ffmpeg，与 tts.py 同一基准）。"""
    r = subprocess.run([ffmpeg, "-i", str(path)], capture_output=True, text=True)
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.\d+)", r.stderr)
    if m:
        return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))
    return round(path.stat().st_size / 1024 / 128, 1)  # 仅在 ffmpeg 也读不出时兜底


def run(cmd: list[str]):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        raise SystemExit(f"ffmpeg 失败:\n{' '.join(cmd)}\n{r.stderr[-1500:]}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--storyboard", required=True)
    ap.add_argument("--audio", required=True, help="narration.mp3")
    ap.add_argument("--subtitles", required=True, help="narration.srt")
    ap.add_argument("--outdir", required=True)
    ap.add_argument("--images", help="可选：ImageGen 生成的插图目录")
    ap.add_argument("--width", type=int, default=1280)
    ap.add_argument("--height", type=int, default=720)
    ap.add_argument("--fps", type=int, default=24)
    args = ap.parse_args()

    ffmpeg = find_ffmpeg()
    sb = json.loads(Path(args.storyboard).read_text(encoding="utf-8"))
    scenes = sb.get("scenes", [])
    outdir = Path(args.outdir)
    work = outdir / "video" / "_work"
    work.mkdir(parents=True, exist_ok=True)
    audio_dir = outdir / "audio"

    # 与 tts.py 共用同一套「真实时长」基准：字幕、画面、音轨才不会各走各的
    manifest_path = outdir / "audio_manifest.json"
    scene_durations: dict[int, float] = {}
    audio_total = None
    if manifest_path.exists():
        try:
            mf = json.loads(manifest_path.read_text(encoding="utf-8"))
            scene_durations = {int(s["id"]): float(s["duration"]) for s in mf.get("scenes", [])}
            audio_total = mf.get("audio_actual_seconds") or mf.get("total_seconds")
        except (ValueError, OSError, KeyError, TypeError):
            pass

    card_dir = work / "cards"
    card_dir.mkdir(parents=True, exist_ok=True)
    image_dir = Path(args.images) if args.images else None

    seg_files = []
    for i, sc in enumerate(scenes, start=1):
        idx = int(sc.get("id", i))
        seg_audio = audio_dir / f"scene_{idx:03d}.mp3"
        if not seg_audio.exists():
            raise SystemExit(f"缺少镜头音频: {seg_audio}，请先运行 tts.py")
        if image_dir:
            candidates = [image_dir / f"scene_{idx:03d}.png",
                          image_dir / f"scene_{idx:03d}.jpg"]
            image = next((c for c in candidates if c.exists()), None)
            if image is None:
                raise SystemExit(f"精品模式缺少插图: scene_{idx:03d}.png")
        else:
            image = make_card(
                card_dir / f"card_{idx:03d}.png",
                title=sc.get("chapter", sb.get("title", "解读")),
                chapter=sb.get("title", "音视频解读"),
                idx=i, total=len(scenes), palette_idx=i - 1,
                width=args.width, height=args.height,
            )

        seg = work / f"seg_{idx:03d}.mp4"
        # zoompan 做缓慢推近，避免静态图呆板
        vf = (f"scale={args.width * 2}:{args.height * 2},"
              f"zoompan=z='min(zoom+0.00035,1.09)':x='iw/2-(iw/zoom/2)':"
              f"y='ih/2-(ih/zoom/2)':d=1:s={args.width}x{args.height}:fps={args.fps},setsar=1")
        cmd = [ffmpeg, "-y", "-loop", "1", "-framerate", str(args.fps), "-i", str(image),
               "-i", str(seg_audio), "-filter_complex", f"[0:v]{vf}[v]",
               "-map", "[v]", "-map", "1:a", "-c:v", "libx264", "-preset", "fast",
               "-pix_fmt", "yuv420p", "-c:a", "aac"]
        if idx in scene_durations:
            # 显式按真实音频时长截断，替代 -shortest 的漂移截断
            cmd += ["-t", f"{scene_durations[idx]:.3f}"]
        else:
            cmd += ["-shortest"]
        cmd.append(str(seg))
        run(cmd)
        seg_files.append(seg)
        print(f"  镜头 {idx:03d} 视频完成（{scene_durations.get(idx, '?')}s）")

    # 拼接镜头
    listfile = work / "concat.txt"
    listfile.write_text("\n".join(
        f"file '{str(f.resolve()).replace(chr(92), '/')}'" for f in seg_files
    ), encoding="utf-8")
    merged = work / "merged.mp4"
    run([ffmpeg, "-y", "-f", "concat", "-safe", "0", "-i", str(listfile),
         "-c", "copy", str(merged)])

    # 用全局音轨替换 + 烧录字幕
    final = outdir / "video" / "final.mp4"
    srt = Path(args.subtitles).resolve()
    # ffmpeg filter 里 Windows 路径要转义盘符冒号与反斜杠
    srt_escaped = str(srt).replace("\\", "/").replace(":", "\\:")
    style = ("FontName=Microsoft YaHei,FontSize=22,PrimaryColour=&H00FFFFFF,"
             "OutlineColour=&H00000000,BorderStyle=1,Outline=2,Shadow=0,"
             "Alignment=2,MarginV=42")
    vf = f"subtitles='{srt_escaped}':force_style='{style}'"
    cmd = [ffmpeg, "-y", "-i", str(merged), "-i", str(Path(args.audio).resolve()),
           "-vf", vf, "-map", "0:v", "-map", "1:a", "-c:v", "libx264",
           "-preset", "fast", "-pix_fmt", "yuv420p", "-c:a", "aac"]
    if audio_total:
        # 成片严格裁到音轨真实长度，杜绝尾部多帧
        cmd += ["-t", f"{audio_total:.3f}"]
    else:
        cmd += ["-shortest"]
    cmd.append(str(final))
    run(cmd)

    # 同步校验：音轨 / 画面 / 字幕终点必须一致（帧级误差 ≤ 0.5s）
    actual_audio = probe_duration(Path(args.audio).resolve(), ffmpeg)
    actual_video = probe_duration(final, ffmpeg)
    srt_text = Path(args.subtitles).read_text(encoding="utf-8")
    stamps = re.findall(r"\d{2}:\d{2}:\d{2},\d{3} --> (\d{2}:\d{2}:\d{2},\d{3})", srt_text)
    subtitle_end = 0.0
    if stamps:
        hh, mm, rest = stamps[-1].split(":")
        ss, ms = rest.split(",")
        subtitle_end = int(hh) * 3600 + int(mm) * 60 + int(ss) + int(ms) / 1000
    v_a = round(actual_video - actual_audio, 3)
    s_a = round(subtitle_end - actual_audio, 3)
    sync = {
        "audio_seconds": round(actual_audio, 2),
        "video_seconds": round(actual_video, 2),
        "subtitle_end_seconds": round(subtitle_end, 2),
        "video_minus_audio": v_a,
        "subtitle_end_minus_audio": s_a,
        "scene_durations": scene_durations,
        "verdict": "OK" if abs(v_a) <= 0.5 and abs(s_a) <= 0.6 else "DRIFT",
    }
    (outdir / "sync_report.json").write_text(
        json.dumps(sync, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print("同步校验:", json.dumps(
        {k: v for k, v in sync.items() if k != "scene_durations"},
        ensure_ascii=False,
    ))

    result = {
        "video": str(final),
        "mode": "premium(images)" if image_dir else "economy(cards)",
        "scenes": len(scenes),
        "seconds": round(actual_video, 1),
        "size_mb": round(final.stat().st_size / 1024 / 1024, 1),
        "sync_verdict": sync["verdict"],
    }
    (outdir / "video_manifest.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
