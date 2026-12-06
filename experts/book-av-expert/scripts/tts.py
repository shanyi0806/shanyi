#!/usr/bin/env python3
"""按分镜脚本生成配音音轨与词级对齐字幕（edge-tts）。

用法：
  python3 scripts/tts.py --storyboard books/<slug>/STORYBOARD.json \
      --voice zh-CN-YunxiNeural --outdir books/<slug>
"""
import argparse
import asyncio
import json
import re
import shutil
import subprocess
from pathlib import Path

try:
    import edge_tts
except ImportError:
    raise SystemExit("缺少 edge-tts，请先运行: python3 -m pip install edge-tts")

TICK = 1e-7  # edge-tts WordBoundary offset/duration 单位：100 纳秒


def find_tool(name: str) -> str:
    p = shutil.which(name)
    if p:
        return p
    candidates = [
        Path(r"D:\qclaw\tools\bin") / f"{name}.exe",
        Path(r"C:\ffmpeg\bin") / f"{name}.exe",
    ]
    for c in candidates:
        if c.exists():
            return str(c)
    raise SystemExit(f"找不到 {name}，请把它加入 PATH")


def fmt_ts(seconds: float) -> str:
    ms = max(0, int(round(seconds * 1000)))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def split_subtitles(words: list, start_offset: float, max_chars: int = 28) -> list:
    """把词边界合并成适合阅读的字幕条：按中文标点断句。"""
    items = []
    buf, buf_start, buf_end = "", None, None
    for w in words:
        text = w["text"]
        start = w["offset"] * TICK + start_offset
        end = start + w["duration"] * TICK
        if buf_start is None:
            buf_start = start
        buf += text
        buf_end = end
        if re.search(r"[。！？!?；;…]$", text) or len(buf) >= max_chars:
            items.append((buf_start, buf_end, buf))
            buf, buf_start, buf_end = "", None, None
    if buf.strip():
        items.append((buf_start, buf_end, buf))
    return items


async def synth_one(text: str, voice: str, rate: str, out: Path) -> tuple[list, float]:
    """合成单镜头音频，返回 (词边界列表, 时长秒)。"""
    kwargs = {"rate": rate} if rate else {}
    communicate = edge_tts.Communicate(text, voice, **kwargs)
    words = []
    with out.open("wb") as f:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] in ("WordBoundary", "SentenceBoundary"):
                # edge-tts 7.x 中文返回 SentenceBoundary，旧版返回 WordBoundary
                words.append({
                    "text": chunk["text"],
                    "offset": chunk["offset"],
                    "duration": chunk["duration"],
                })
    return words, out.stat().st_size  # 时长稍后用 ffprobe 精确取


def probe_duration(path: Path, ffmpeg: str, words: list | None = None) -> float:
    """读取音频文件的真实时长（用 ffmpeg，不依赖 ffprobe）。

    ⚠️ 不要用「最后一个 SentenceBoundary + 固定留白」估时长：
    edge-tts 的边界时间与 MP3 实际编码时长每段落差约 0.3 秒，
    17 个镜头累积会差近 5 秒，字幕会整体超前于语音。
    字幕、画面、音轨必须共用「MP3 真实时长」这一套基准。
    """
    r = subprocess.run([ffmpeg, "-i", str(path)], capture_output=True, text=True)
    m = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.\d+)", r.stderr)
    if m:
        return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))
    if words:
        last = words[-1]
        return round((last["offset"] + last["duration"]) * TICK + 0.35, 2)
    return 0.0


def concat_audio(files: list[Path], out: Path, ffmpeg: str):
    listfile = out.parent / "_concat.txt"
    lines = []
    for f in files:
        # ffmpeg concat 里用正斜杠绝对路径，单引号转义
        p = str(f.resolve()).replace("\\", "/").replace("'", "'\\''")
        lines.append(f"file '{p}'")
    listfile.write_text("\n".join(lines), encoding="utf-8")
    r = subprocess.run(
        [ffmpeg, "-y", "-f", "concat", "-safe", "0", "-i", str(listfile),
         "-c", "copy", str(out)],
        capture_output=True, text=True,
    )
    listfile.unlink(missing_ok=True)
    if r.returncode != 0:
        raise SystemExit(f"音频拼接失败: {r.stderr[-1000:]}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--storyboard", required=True)
    ap.add_argument("--voice", default="zh-CN-YunxiNeural")
    ap.add_argument("--rate", default="", help="语速，如 +10% / -10%")
    ap.add_argument("--outdir", required=True)
    args = ap.parse_args()

    sb = json.loads(Path(args.storyboard).read_text(encoding="utf-8"))
    scenes = sb.get("scenes", [])
    if not scenes:
        raise SystemExit("分镜脚本里没有 scenes")

    outdir = Path(args.outdir)
    audio_dir = outdir / "audio"
    sub_dir = outdir / "subtitles"
    audio_dir.mkdir(parents=True, exist_ok=True)
    sub_dir.mkdir(parents=True, exist_ok=True)
    ffmpeg = find_tool("ffmpeg")

    async def run_all():
        per_scene = []
        for sc in scenes:
            idx = int(sc.get("id", len(per_scene) + 1))
            text = sc["narration"].strip()
            path = audio_dir / f"scene_{idx:03d}.mp3"
            words, _ = await synth_one(text, args.voice, args.rate, path)
            dur = probe_duration(path, ffmpeg, words)
            per_scene.append({"id": idx, "words": words, "duration": dur, "path": path})
            print(f"  镜头 {idx:03d}: {dur:.1f}s  {text[:24]}...")
        return per_scene

    per_scene = asyncio.run(run_all())

    # 拼接全局音轨 + 生成时间轴对齐的字幕
    all_srt, cursor = [], 0.0
    n = 1
    for sc in per_scene:
        items = split_subtitles(sc["words"], cursor)
        for start, end, text in items:
            all_srt.append(f"{n}\n{fmt_ts(start)} --> {fmt_ts(end)}\n{text.strip()}\n")
            n += 1
        cursor += sc["duration"]

    srt_path = sub_dir / "narration.srt"
    srt_path.write_text("\n".join(all_srt), encoding="utf-8")

    out_audio = audio_dir / "narration.mp3"
    concat_audio([sc["path"] for sc in per_scene], out_audio, ffmpeg)

    # 拼接后的音轨再实测一次：分镜时长之和应与成片音轨一致（帧对齐误差 ≤0.05s）
    concat_seconds = probe_duration(out_audio, ffmpeg)
    drift = round(concat_seconds - cursor, 3)
    if abs(drift) > 0.2:
        print(f"  ⚠ 音轨拼接偏差 {drift:+.3f}s，字幕时间轴可能仍有漂移")

    result = {
        "audio": str(out_audio),
        "subtitles": str(srt_path),
        "scene_count": len(per_scene),
        "total_seconds": round(cursor, 1),
        "audio_actual_seconds": round(concat_seconds, 2),
        "concat_drift_seconds": drift,
        "duration_basis": "ffmpeg measured real MP3 duration",
        "scenes": [{"id": sc["id"], "duration": round(sc["duration"], 2)} for sc in per_scene],
    }
    (outdir / "audio_manifest.json").write_text(
        json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
