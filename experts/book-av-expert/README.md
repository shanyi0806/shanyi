# 书韵 · 音视频解读书籍专家团

把一本书拆成结构化解读稿，再编成分镜旁白，最后用本地工具生成配音音频 + 讲解视频。

## 能干什么

```
只给一个书名
   ↓  书目侦察官：本地扫描 + 联网 + IMA + GitHub 收集内容
   ↓  ⚠️ 书名不清/重名/多版本 → 先问你确认，确认后才往下走
   ↓  产出内容包 SOURCE_PACK.md
   ↓  总编整书理解
   ↓  5 个 Agent 并行拆解（框架/原则/案例/反例/术语）
   ↓  总编汇总成解读稿 DIGEST.md
   ↓  编剧编成分镜脚本 STORYBOARD.json
   ↓  神经语音配音 + 词级字幕
   ↓  本地 ffmpeg 合成视频
成品：DIGEST.md + narration.mp3 + final.mp4
```

**只给书名就能开工**，不用您先准备书稿。手头有书稿给路径会更精准。

**确认门**：书名含糊（"那本讲沟通的书")、重名（同书名不同作者）、多版本（如《红楼梦》脂本/程本）、作者冲突——侦察官会把候选列出来问您，得到确认前不会动手拆解。

**全程不调用外部付费视频/配音 API。** 默认经济模式用程序化生成的信息卡片做画面，零额外积分消耗。

## 怎么用

直接对 WorkBuddy 说（**只给书名就行**）：

> 用音视频解读《XXX》，做 10 分钟，云希配音

有书稿想更精准也行：

> 用音视频解读《XXX》，书稿在 D:\xxx.pdf，做 10 分钟，云希配音

如果书名不清楚，它会先反问您，比如：

> 用音视频解读那本讲沟通的书

→ 它会列出几个可能的候选，请您确认是哪一本再继续。

或者先试样片（已备好 3 镜头示例）：

```bash
cd D:\WorkBuddy\skills\book-av-expert
python3 scripts/init_project.py --title "道德经" --slug daodejing --author "老子" --minutes 2
cp examples/demo_storyboard.json books/daodejing/STORYBOARD.json
python3 scripts/tts.py --storyboard books/daodejing/STORYBOARD.json --outdir books/daodejing
python3 scripts/build_video.py --storyboard books/daodejing/STORYBOARD.json \
  --audio books/daodejing/audio/narration.mp3 \
  --subtitles books/daodejing/subtitles/narration.srt \
  --outdir books/daodejing
```

## 目录说明

| 文件 | 作用 |
|---|---|
| `SKILL.md` | 技能入口，定义完整流水线 |
| `prompts/book-scout.md` | 书目侦察官：收集内容 + 歧义确认门 |
| `scripts/book_scout.py` | 本地书稿扫描 + 歧义判定脚本 |
| `prompts/editor.md` | 总编：整书理解 + 汇总解读稿 |
| `prompts/architect.md` | 架构师：框架/模型/流程/排障 |
| `prompts/principle.md` | 精读官：原则/清单/规则/口径 |
| `prompts/story.md` | 故事官：案例/故事/数据/类比 |
| `prompts/critic.md` | 批判官：局限/反例/争议/边界 |
| `prompts/glossary.md` | 术语官：概念词典与口径约定 |
| `prompts/screenwriter.md` | 编剧：解读稿 → 分镜脚本 |
| `templates/DIGEST.md.template` | 解读稿结构模板 |
| `scripts/init_project.py` | 初始化项目目录 |
| `scripts/tts.py` | edge-tts 配音 + 词级对齐字幕 |
| `scripts/build_video.py` | ffmpeg 合成视频（经济/精品双模式） |

## 音色可选

| 音色 | 代号 | 特点 |
|---|---|---|
| 云希（男） | `zh-CN-YunxiNeural` | 默认，年轻清晰 |
| 晓晓（女） | `zh-CN-XiaoxiaoNeural` | 自然亲和 |
| 云健（男） | `zh-CN-YunjianNeural` | 浑厚沉稳 |
| 晓伊（女） | `zh-CN-XiaoyiNeural` | 温柔 |

## 成本与边界

- **积分**：本技能默认零额外积分。精品模式调用 ImageGen 生成插图，每张约 5-10 积分，调用前必须告知用户并获得同意。
- **网络**：edge-tts 需要联网（微软语音服务）；ffmpeg 合成纯本地。
- **版权**：只做解读与评述，不整本朗读、不大段照搬；只收集合法来源，严禁盗版全文。内部/涉密材料不走这条流水线。
- **确认门**：书名模糊/重名/多版本/作者冲突时，专家团会先问您，确认前不行动。这是硬规矩。
- **依赖**：Python 3.10+、edge-tts、pillow、ffmpeg（已配置）。

## 作者

乔立海定制 · 2026-11
