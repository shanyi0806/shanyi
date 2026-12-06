---
name: book-av-expert
description: "Turn a book into a structured interpretation draft and then into narrated audio and a video. Given only a book title, the team first gathers the book's content from local files, web search, IMA knowledge base and GitHub; if the title is vague or ambiguous, it asks the user to confirm before proceeding. Use when the user asks to 音视频解读书籍, 把这本书做成音频/视频, 拆书并配音, 说书, book-to-audio/video, book explainer, 生成讲书稿."
description_zh: "音视频解读书籍专家团：只给书名即可，先自动收集书的内容（书名不清或重名会先问您确认），再拆成解读稿、自动分镜配音，产出音频与视频成品"
description_en: "Book-to-audio/video expert team: given just a title, gathers content, confirms ambiguity, then distills into a draft, storyboard, narrated audio and video"
version: 1.1.0
author: 乔立海
allowed-tools: Read,Write,Bash,Glob,Grep,Agent,show_widget,present_files
display_name: "书韵·音视频解读书籍专家团"
visibility: user
---

# 书韵 · 音视频解读书籍专家团

把一本书（或长文、课程、播客转写稿）拆成**结构化解读稿**，再编成分镜旁白，最后用本地工具生成**配音音频 + 讲解视频**。全程不依赖外部付费 API。

> 版权底线：只做**解读与评述**，不整本朗读、不大段照搬原文。引用控制在必要范围内，用自己的话重新组织。涉及内部/涉密材料一律不走这条流水线。

## 何时使用
- "把《XXX》做成音视频解读"
- "帮我拆这本书并配音"
- "用音视频给我讲讲这本书"
- 有书籍文本（PDF/EPUB/TXT/MD/字幕/转写稿）且要产出可听可看的成品

## 输入要求（书名即可，书稿可选）
1. **书名**（必需）：用户给出书名即可，**不必提供书稿**。专家团会自己去收集内容（见阶段 -1）。有作者/版本信息更好，能减少确认往返。
2. **书稿**（可选）：用户手头有 PDF/EPUB/TXT/MD 就更精准，给路径即可；没有也能做，只是深度取决于公开资料的可得性。
3. **成品规格**：时长（默认 8-12 分钟）、风格（默认"通俗干货"）、配音音色（默认 `zh-CN-YunxiNeural` 云希，可选女声 `zh-CN-XiaoxiaoNeural`）。
4. 首次使用建议先跑 1 本短书/样章验证流程。

> **两条铁律**：① 书名不清/重名/多版本/作者不一致 → **必须先问用户确认，得到答复前不进入拆解**；② 只收集合法来源（公开信息、用户自有书稿、知识库笔记、正版试读），**严禁盗版全文**。

## 专家团分工（5 阶段流水线）

```
阶段 -1 书目侦察官      → SOURCE_PACK.md（内容包）＋ 歧义确认门
          ↓ 有疑必问：书名不清/重名/多版本 → 停下来问用户，确认后再走
阶段 0  总编读全书      → BOOK_OVERVIEW.md（主旨/骨架/批判角度）
阶段 1  5 个 Agent 并行 → candidates/*.md（框架/原则/案例/反例/术语）
阶段 2  总编汇总        → DIGEST.md（结构化解读稿）
阶段 3  编剧编排        → STORYBOARD.json（分集旁白 + 分镜画面提示）
阶段 4  制作人合成      → audio/*.mp3 + video/*.mp4
```

### 阶段 -1 — 书目侦察与内容收集（**新增，必做**）
加载 `prompts/book-scout.md`，完整执行。摘要：

1. **本地扫描**：`python3 scripts/book_scout.py scan --query "<书名>" [--author "<作者>"] --out books/<slug>/scout.json`
2. **联网+知识库收集**：Agent 用 WebSearch（书名/作者/版本/目录/书评）、IMA 知识库（用户自有读书笔记）、GitHub（公开读书笔记）补充 `scout.json` 的三个候选字段。
3. **歧义判定**：`python3 scripts/book_scout.py decide --scout books/<slug>/scout.json --out books/<slug>`
4. **确认门（硬门）**：若 `need_user_confirm=true`，把 `confirmation.md` **原样呈现给用户并停下等待**；得到答复（选定项/新书名/"你定"）后再继续。**绝不带着疑问往下拆解。**
5. **产出内容包**：把确认后的素材整理成 `SOURCE_PACK.md`（书目卡片/目录骨架/核心观点/书评/自有素材/取材清单/版权声明），交棒给总编。

**公开资料不足时**：如实告知用户"只能基于公开资料做解读，深度有限"，或请其提供书稿；不要编造书的内容。

### 阶段 0 — 总编整书理解
按 `prompts/editor.md` 执行：读全文（大文件分块），产出 `BOOK_OVERVIEW.md`：
- 一句话主旨、全书骨架（3-7 个部分）、核心术语、批判视角、适合音视频呈现的 3-5 个"钩子"。
- 产出后向用户确认一次骨架和侧重方向；用户确认后再进阶段 1（若用户说"你定"则直接进入）。

### 阶段 1 — 5 个拆解 Agent 并行
**一次调用中发起 5 个 Agent 子任务**（`general-purpose`，可并行）：

| Agent | 读取的提示词 | 产出 |
|---|---|---|
| 架构师 | `prompts/architect.md` | `candidates/framework.md` 决策框架/思维模型/流程 |
| 精读官 | `prompts/principle.md` | `candidates/principle.md` 原则/清单/硬核观点 |
| 故事官 | `prompts/story.md` | `candidates/story.md` 案例/故事/数据 |
| 批判官 | `prompts/critic.md` | `candidates/critic.md` 局限/争议/反例/适用边界 |
| 术语官 | `prompts/glossary.md` | `candidates/glossary.md` 关键概念词典 |

每个 Agent 只 reads 指定文本 + 自己的提示词，独立写自己的产出文件，不互相依赖。
若环境不支持并行，用同样 5 份提示词串行执行，产出格式不变。

### 阶段 2 — 总编汇总成解读稿
总编读取 5 份候选，按 `templates/DIGEST.md.template` 写 `DIGEST.md`：
- 结构：开场钩子 → 这本书解决什么问题 → 3-5 个核心观点（每个配案例+边界） → 批判与局限 → 给听众的 3 条行动建议。
- 语言：说人话、有节奏、适合朗读；每段 80-200 字；不用表格；不堆术语。
- 引用：必要处短引用（≤25 字）并注明出处（章节）。

### 阶段 3 — 编剧分镜
按 `prompts/screenwriter.md` 把 `DIGEST.md` 编成 `STORYBOARD.json`：
- 每个镜头：`id` / `narration`（旁白文本，80-160 字）/ `visual`（画面提示词，中文）/ `duration_hint`（秒）/ `chapter`（章节标记）。
- 目标镜头数 = 目标时长（分钟）× 60 ÷ 35（按每秒约 4 字中文估算）。
- 画面提示要具体、可视、无版权风险（抽象意象/信息图风格，不要复刻书籍封面）。

### 阶段 4 — 制作人合成（脚本，勿手搓）
先初始化项目目录：
```bash
python3 scripts/init_project.py --title "<书名>" --slug <英文短名>
```
产出目录：`books/<slug>/{candidates,audio,video,images,subtitles}/`

**4a. 配音 + 字幕**（edge-tts，需联网微软语音服务；已预装）：
```bash
python3 scripts/tts.py --storyboard books/<slug>/STORYBOARD.json \
  --voice zh-CN-YunxiNeural --outdir books/<slug>
```
输出 `audio/narration.mp3`（合并音轨）+ `subtitles/narration.srt`（句子级精准字幕）+ `audio_manifest.json`（真实时长清单）。

> ⚠️ **同步铁律（勿改）**：字幕时间轴、画面切换点、成片裁剪必须共用**同一套基准**——用 ffmpeg 实测的每段 MP3 **真实时长**。严禁用 `SentenceBoundary 末点 + 固定留白` 估算时长：那会每段多算约 0.3s，17 镜头累积超前近 5 秒，字幕和语音明显错位。脚本已内置 `sync_report.json` 校验，交付前必须确认 `verdict: OK`（音轨/视频/字幕终点偏差 ≤0.5s）。
可选音色：`zh-CN-YunxiNeural`（男·云希，默认）、`zh-CN-XiaoxiaoNeural`（女·晓晓）、`zh-CN-YunjianNeural`（男·云健，浑厚）、`zh-CN-XiaoyiNeural`（女·晓伊，温柔）。

**4b. 配图**（两种模式，二选一）：
- **经济模式（默认，零成本）**：ffmpeg 程序化生成信息卡片背景（渐变+标题+要点），脚本自动完成，无需额外工具。
- **精品模式（有积分消耗，需先告知用户）**：用 `ImageGen` 按每个镜头的 `visual` 提示生成插图。生成前必须明确告诉用户"图片生成会消耗积分（每张约 5-10 积分）"，得到同意再调用。

**4c. 合成视频**（ffmpeg 本地合成，Ken Burns 缓动 + 字幕烧录）：
```bash
python3 scripts/build_video.py --storyboard books/<slug>/STORYBOARD.json \
  --audio books/<slug>/audio/narration.mp3 \
  --subtitles books/<slug>/subtitles/narration.srt \
  --outdir books/<slug> [--images books/<slug>/images]
```
输出 `video/final.mp4`。不传 `--images` 走经济模式。

**4d. 交付**：用 `present_files` 一次性呈现 `DIGEST.md`、`audio/narration.mp3`、`video/final.mp4`。

## 输出目录结构
```
books/<slug>/
├── scout.json            阶段-1 侦察清单（本地+联网+知识库候选）
├── decision.json         阶段-1 歧义判定结果
├── confirmation.md       阶段-1 给用户的确认问题（有疑时）
├── SOURCE_PACK.md        阶段-1 内容包（拆解的原料）
├── BOOK_OVERVIEW.md      阶段0 整书理解
├── DIGEST.md             阶段2 解读稿
├── STORYBOARD.json       阶段3 分镜脚本
├── candidates/           阶段1 五路候选
│   ├── framework.md / principle.md / story.md / critic.md / glossary.md
├── audio/narration.mp3   配音成品
├── subtitles/narration.srt 精准字幕
├── audio_manifest.json   各镜头真实时长清单（同步基准）
├── sync_report.json      音轨/画面/字幕三点同步校验
├── images/               配图（精品模式）
└── video/final.mp4       视频成品
```

## 注意事项
- **书名即开工**：用户只给书名就直接进入阶段 -1 自己收集，不要再问"书稿呢"。有书稿路径更好，没有也能做。
- **确认门是硬规矩**：书名模糊、重名、多版本、作者冲突、检索无结果——任何一种都必须先问用户，确认后再行动。绝不猜、绝不默认选一个。
- **来源可追溯**：SOURCE_PACK 每条素材标注出处；拿不到完整文本就如实说明解读深度受限，不编造内容。
- **版权守线**：只用公开信息、用户自有书稿/笔记、正版试读；严禁盗版全文与整本复制。
- **时长控制**：默认 8-12 分钟；用户要更长则分集（每集一个 `STORYBOARD.json`）。
- **积分提示**：VideoGen/ImageGen 会额外消耗积分。本技能默认用本地 ffmpeg 合成，不主动调用；精品模式必须先告知并获同意。
- **失败处理**：edge-tts 依赖网络，失败时提示检查网络并保留已生成的文字稿；不因此中断整个流程。
- **依赖**：Python 3.10+、edge-tts（已装）、ffmpeg（`D:\qclaw\tools\bin\ffmpeg.exe`）。脚本自动探测 ffmpeg 路径。
