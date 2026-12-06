#!/usr/bin/env python3
"""书目侦察：本地书稿扫描 + 歧义判定门。

设计分工：
  - 本脚本负责「确定性」部分：本地文件扫描、候选结构化、歧义规则判定、确认问题生成。
  - 联网收集（WebSearch/WebFetch）、IMA 知识库检索、GitHub 搜索由 Agent 用工具完成，
    把结果填进 scout.json 的 web_candidates / ima_candidates / github_candidates 后调 decide。

子命令：
  scan   --query "书名" [--author "作者"] [--dirs "dir1,dir2"] [--out DIR]
          → 生成 scout.json（本地候选 + 待联网核实清单）

  decide [--scout FILE] [--out DIR]
          → 按规则判定 need_confirm，生成 decision.json + confirmation.md

只读扫描：scan 仅读取文件名与大小，不打开文件内容、不移动/删除任何文件。
"""
import argparse
import json
import re
from datetime import datetime
from pathlib import Path

TEXT_EXTS = {".pdf", ".epub", ".txt", ".md", ".docx", ".doc", ".srt", ".vtt", ".azw3", ".mobi"}

# 默认只扫工作区；个人目录（桌面/文档/下载）需显式 --dirs 传入，避免误扫
DEFAULT_DIRS = [
    r"D:\WorkBuddy\work",
    r"D:\WorkBuddy\skills\book-av-expert\books",
    r"D:\Program Files\workbuddy",
]

# 口语化/不完整书名信号词 —— 触发确认门
VAGUE_PATTERNS = [
    r"那本", r"某个", r"有本", r"一本书", r"讲.{0,6}的书", r"关于.{0,10}的书",
    r"之前.{0,6}书", r"好像", r"大概", r"记不清", r"忘了", r"叫什么来着",
    r"^(这|那)$", r"^书$", r"^这本书$",
]


def normalize(s: str) -> str:
    s = str(s).strip().strip("《》<>\"'“”")
    s = re.sub(r"[\s\-—_:：·]+", "", s)
    return s.lower()


def keywords(q: str) -> list[str]:
    q = normalize(q)
    stops = {"的", "了", "和", "与", "之", "一本", "这本", "那本"}
    parts = re.split(r"[\s\-—_:：]+", q)
    kws = [p for p in parts if p and p not in stops]
    return kws or [q]


def scan_local(dirs: list[str], query: str, author: str) -> list[dict]:
    q = normalize(query)
    kws = keywords(query)
    a = normalize(author) if author else ""
    hits = []
    seen = set()

    for d in dirs:
        root = Path(d)
        if not root.exists():
            continue
        try:
            files = root.rglob("*")
        except (OSError, PermissionError):
            continue
        for f in files:
            try:
                if not f.is_file() or f.suffix.lower() not in TEXT_EXTS:
                    continue
                name = normalize(f.stem)
                if name in seen:
                    continue
                score = 0
                if q and q == name:
                    score = 100
                elif q and q in name:
                    score = 80
                elif all(k in name for k in kws):
                    score = 70
                elif any(k in name for k in kws):
                    score = 40
                if a and a in name:
                    score += 15
                if score == 0:
                    continue
                seen.add(name)
                st = f.stat()
                hits.append({
                    "path": str(f.resolve()),
                    "name": f.name,
                    "ext": f.suffix.lower(),
                    "size_mb": round(st.st_size / 1024 / 1024, 2),
                    "mtime": datetime.fromtimestamp(st.st_mtime).isoformat(timespec="date"),
                    "match_score": score,
                    "source": "local",
                })
            except (OSError, PermissionError):
                continue
    hits.sort(key=lambda x: (-x["match_score"], x["name"]))
    return hits[:30]


def initial_hints(query: str, author: str, local: list[dict]) -> list[str]:
    hints = []
    q = query.strip()
    if any(re.search(p, q) for p in VAGUE_PATTERNS):
        hints.append("书名含口语化/不确定表达（如『那本』『讲…的书』），需用户确认具体书名")
    if len(normalize(q)) < 2:
        hints.append("书名过短，无法唯一定位")
    if not author:
        hints.append("未提供作者，同名书可能撞车，需联网核实作者")
    if len(local) > 1 and len({x["path"] for x in local}) > 1:
        hints.append(f"本地找到 {len(local)} 个疑似书稿文件，需用户确认用哪一份")
    return hints


def cmd_scan(args):
    dirs = [d.strip() for d in args.dirs.split(",") if d.strip()] if args.dirs else DEFAULT_DIRS
    local = scan_local(dirs, args.query, args.author or "")
    scout = {
        "query": args.query,
        "author": args.author or "",
        "scanned_dirs": dirs,
        "scanned_at": datetime.now().isoformat(timespec="seconds"),
        "local_candidates": local,
        # 以下由 Agent 用工具补充（WebSearch / IMA / GitHub）
        "web_candidates": [],
        "ima_candidates": [],
        "github_candidates": [],
        "hints": initial_hints(args.query, args.author or "", local),
        "instruction": (
            "Agent 请补充：① web_candidates（WebSearch 查书名+作者+版本+目录+书评）；"
            "② ima_candidates（知识库检索同名书/读书笔记）；"
            "③ github_candidates（搜书名笔记/解读仓库）。"
            "填完后再运行 decide。"
        ),
    }
    out = Path(args.out) if args.out else Path("scout.json")
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(scout, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({
        "scout": str(out.resolve()),
        "local_found": len(local),
        "hints": scout["hints"],
        "next": "Agent 补充联网候选后运行 decide",
    }, ensure_ascii=False, indent=2))


def distinct_authors(cands: list[dict]) -> set[str]:
    out = set()
    for c in cands:
        a = normalize(c.get("author", ""))
        if a:
            out.add(a)
    return out


def cmd_decide(args):
    scout = json.loads(Path(args.scout).read_text(encoding="utf-8"))
    q = scout.get("query", "")
    author = scout.get("author", "")
    local = scout.get("local_candidates", [])
    web = scout.get("web_candidates", [])
    ima = scout.get("ima_candidates", [])
    gh = scout.get("github_candidates", [])
    reasons = list(scout.get("hints", []))
    selected = None

    all_web = web + gh
    authors = distinct_authors(all_web)
    years = {str(c.get("year", "")) for c in all_web if c.get("year")}

    if any(re.search(p, q) for p in VAGUE_PATTERNS):
        reasons.append("书名不明确，先确认书名再动手")
    if not any([local, web, ima, gh]):
        reasons.append("没有任何来源找到这本书，请用户提供更明确的书名/作者，或直接提供书稿")
    elif len(authors) > 1 and not author:
        reasons.append("检索到多个不同作者的同名书，需用户确认是哪一位作者的版本")
    elif len(authors) > 1 and author and normalize(author) not in authors:
        reasons.append("用户给的作者与检索结果不一致，需确认")
    elif len(years) > 2:
        reasons.append("同名书存在多个版本/出版年，需用户确认版本")
    elif len(local) > 1:
        reasons.append("本地有多份疑似书稿，需用户确认用哪一份")
    else:
        pool = local + web + ima + gh
        if pool:
            selected = pool[0]
            if author and normalize(author) not in normalize(selected.get("author", "")):
                reasons.append("唯一候选的作者与用户输入不一致，需确认")
                selected = None

    need_confirm = bool(reasons)

    decision = {
        "query": q,
        "author": author,
        "need_user_confirm": need_confirm,
        "reasons": reasons,
        "selected": selected,
        "candidate_counts": {
            "local": len(local), "web": len(web), "ima": len(ima), "github": len(gh),
        },
    }

    out_dir = Path(args.out) if args.out else Path(".")
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "decision.json").write_text(
        json.dumps(decision, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    # 给用户看的确认问题（Agent 直接呈现）
    if need_confirm:
        lines = [f"《{q}》这本书我查到几种可能，先跟您确认一下再往下做：", ""]
        idx = 1
        for label, cands in [("本地书稿", local), ("网络资料", web),
                             ("知识库", ima), ("GitHub", gh)]:
            for c in cands[:6]:
                bits = [c.get("title") or c.get("name") or "（无标题）"]
                if c.get("author"):
                    bits.append(f"作者：{c['author']}")
                if c.get("year"):
                    bits.append(f"出版/年份：{c['year']}")
                if c.get("path"):
                    bits.append(f"路径：{c['path']}")
                lines.append(f"{idx}. 【{label}】" + " ｜ ".join(bits))
                idx += 1
        lines += ["", "原因：" + "；".join(reasons),
                  "", "请回复要走哪一条（或告诉我更准确的书名/作者/版本），我再继续。"]
        question = "\n".join(lines)
    else:
        question = (
            f"已确认《{q}》→ {selected.get('title') or selected.get('name')} "
            f"（{selected.get('author', '作者未知')}），开始收集内容。"
        )

    (out_dir / "confirmation.md").write_text(question, encoding="utf-8")
    print(json.dumps({
        "need_user_confirm": need_confirm,
        "reasons": reasons,
        "selected": selected,
        "confirmation_file": str((out_dir / "confirmation.md").resolve()),
    }, ensure_ascii=False, indent=2))


def main():
    ap = argparse.ArgumentParser(description="书目侦察与歧义判定门")
    sub = ap.add_subparsers(dest="cmd", required=True)

    s = sub.add_parser("scan", help="扫描本地书稿 + 生成侦察清单")
    s.add_argument("--query", required=True, help="书名（可含作者）")
    s.add_argument("--author", default="", help="作者（可选，消歧用）")
    s.add_argument("--dirs", default="", help="额外扫描目录，逗号分隔")
    s.add_argument("--out", default="", help="scout.json 输出路径")
    s.set_defaults(func=cmd_scan)

    d = sub.add_parser("decide", help="判定是否需要用户确认")
    d.add_argument("--scout", default="scout.json")
    d.add_argument("--out", default=".", help="decision.json / confirmation.md 输出目录")
    d.set_defaults(func=cmd_decide)

    args = ap.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
