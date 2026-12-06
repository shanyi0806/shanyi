---
name: ziwei-chart
description: Cast and interpret Ziwei Doushu (Purple Star Astrology) birth charts from a birth date (lunar or solar), birth hour, and gender. Use when the user provides a Chinese birth date and asks for 紫微斗数排盘, 命盘, 八字, 斗数解读, 看盘, or Chinese astrology reading.
description_zh: "紫微斗数排盘与命盘解读：输入出生日期（农历或公历）、出生时辰、性别，输出十二宫星曜盘并给出格局、四化、大限、流年、流月、流日、流时解读"
description_en: "Ziwei Doushu (Purple Star Astrology) chart casting and interpretation"
version: 1.0.0
homepage: https://github.com/Renhuai123/ziwei-doushu
allowed-tools: Read,Bash,Grep,Write,show_widget
display_name: "紫微斗数排盘"
display_name_en: "ziwei-chart"
visibility: "user"
---

# 紫微斗数排盘与解读

基于 Renhuai123/ziwei-doushu 开源排盘引擎（已本地实跑验证，本命盘与 iztro 排盘结果完全一致）。引擎闭包干净（仅依赖 iztro + lunar-javascript），适合作为可复用的排盘底座。

## 何时使用
- 用户提供出生日期（公历或农历）、出生时辰、性别，要求排盘、看紫微斗数命盘、八字、斗数解读、算命、看运程等。
- 需要对比多个八字、或批量排盘时，直接用本技能的脚本，不要重新推导排盘规则。

## 排盘（必做）
在技能目录内运行脚本（依赖已预装在 node_modules，首次若缺失则 `npm install`）：

```bash
# 农历（含闰月用负数月，如闰四月 = -4）
npx tsx scripts/chart.ts --lunar 1971 3 13 --hour 卯 --gender 男
# 公历
npx tsx scripts/chart.ts --solar 1971 4 8 --hour 3 --gender male
# 带流年（如 2026）
npx tsx scripts/chart.ts --solar 1971 4 8 --hour 3 --gender male --year 2026
```

参数说明：
- `--lunar Y M D` 或 `--solar Y M D`：生日（农历须为真实农历，闰月用负数月）
- `--hour`：出生时辰，中文（子丑…亥）或序号（0-11，子=0，卯=3）
- `--gender`：男 / 女
- `--date YYYY-M-D`：要看运程的**目标公历日期**（流月/流日/流时都基于它推算）。省略则用系统当天。
- `--th`：目标时辰（流时用），默认同 `--hour`
- `--scope`：`month`（流月）/ `day`（流日）/ `hour`（流时）/ `all`（默认，三层都排）。流年、大限、小限始终作为背景附在 `flow` 里。

脚本输出 JSON：`input`、`solar`、`natal`（本命十二宫：宫名/地支/宫干/主星+亮度+生年四化/辅星）、`flow`（含 `decadal`/`yearly` 背景，及按 `--scope` 展开的 `monthly`/`daily`/`hourly`）。每层含 `stem`/`branch`（干支）、`fourStars`（禄权科忌对应的四化星名）、`fourToNatal`（四化飞入的本命宫，顺序=禄/权/科/忌）、`starRows`（流月/日/时系星按地支映射回的本命宫与星名）。

### 流月 / 流日 / 流时 一键报告
排盘 + 人话解读可直接用 `report.ts`（与 `chart.ts` 同参数），自动生成自包含 HTML 报告（运限背景 + 每层四化落宫表 + 流曜落宫卡 + 宜忌 + 免责声明）：

```bash
# 看 2026-10 整月运势（含流日、流时细化）
npx tsx scripts/report.ts --lunar 1994 9 14 --hour 申 --gender 女 --date 2026-10-15 --scope all
# 只看某一天
npx tsx scripts/report.ts --lunar 1994 9 14 --hour 申 --gender 女 --date 2026-10-15 --scope day
# 看某个时辰
npx tsx scripts/report.ts --lunar 1994 9 14 --hour 申 --gender 女 --date 2026-10-15 --th 申 --scope hour
```

报告落盘到 `D:\WorkBuddy\work\ziwei_flow_<scope>_<生日>_<时>_<date>.html`。

`chart.palaces` 按地支序号 0-11 顺序排列（index0=寅宫父母 … index11=丑宫命宫），每宫含 `name / branch / stem / stars[]（name, brightnessRaw, siHua）/ isEmpty / borrowedFromName / isMingGong / isShenGong / daXianAge / isCurrentDaXian`。`daXians` 为大限列表（startAge/endAge/palaceName）。

## 解读框架（拿到 JSON 后按此结构输出）
1. **命局总览**：五行局、阴阳男女、命宫地支、身宫地支、命主/身主、紫微落宫、四柱（节气柱）。
2. **三方四正**（命·财·官·迁）：核心格局，命宫主星与四化是灵魂。
3. **十二宫逐宫**：每宫主星 + 亮度（庙/旺/得/利/平/不/陷 七档，"不"=不得地）+ 四化 + 简评。空宫（isEmpty=true）需借对宫星（borrowedFromName 标出借自何宫）。
4. **四化**（生年四化，依年干起）：禄/权/科/忌落宫与含义，定位用神。
5. **大限走势**：当前大限所在宫与星曜，以及未来几步大限。
6. **流年**（若给定 --year）：双视角交叉——太岁入卦法（流年命宫 = 生年命宫地支 + 流年支 - 生年支，mod 12）与 iztro 叠加体系（flow.four 流年四化落宫），给出吉凶侧重。
7. **格局与用神结论** + 三点提示（短板 / 风险点 / 需长期管理的项）。
8. **流月 / 流日 / 流时**（若用户要看）：在已排的 `monthly/daily/hourly` 上分层解读——
   - 四化落宫：`fourToNatal` 顺序即禄/权/科/忌飞入的本命宫，结合该宫性质说人话（财帛禄=进财、仆役忌=合作雷区、夫妻禄/科=感情甜、疾厄权=身体掌控但别透支）。
   - 流曜落宫：`starRows` 里 soft=贵人、lucun=小财、tianma=变动、flower=喜庆、tough=小煞，按本命宫义组合点评。
   - 每层给一句总评（最大吉 vs 雷区）+ 宜忌；`all` 时以流月为纲、流日/流时作细化。
   - `report.ts` 已内置常见宫位×四化的接地气模板，可直接产出，或在其上润色得更贴合用户语气。

## 呈现建议
- 用 `show_widget` 画一张十二宫地支盘面 SVG（命宫/身宫高亮，四化按 禄绿/权红/科蓝/忌紫 着色），直观展示。
- 复杂逐宫解读可整理成一份自包含 HTML 报告（盘面 + 表格 + 解读），用 `present_files` 给用户存档。

## 注意事项（引擎口径）
- 亮度默认《斗数全书》七档；"不"=不得地。
- 飞星派字段已下线（倪师不主张宫干自化），解读以生年四化 + 星曜庙旺为主，不要做自化飞星推演。
- 夏令时引擎只判定不自动扣除，农历 1986–1991 出生者需提醒用户确认是否夏令时。
- 命理内容仅供传统文化研究与娱乐，**输出中必须明确标注"不构成任何决策依据"**。
