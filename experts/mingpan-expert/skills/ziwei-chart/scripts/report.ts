import * as fs from 'fs';
import { buildChart, parseArgs } from './chart';

// ---------- 含义库 ----------
const PALACE: Record<string, string> = {
  命宫: '自身状态与气场', 父母: '长辈/父母/文书学历', 福德: '内心/精神/财库', 田宅: '家宅/房产/根基',
  官禄: '事业/工作', 仆役: '朋友/同事/合作', 迁移: '外出/变动/人际', 疾厄: '健康/身体',
  财帛: '钱财/收入', 子女: '子女/晚辈/创意', 夫妻: '感情/配偶', 兄弟: '同辈/现金',
};
const SIHUA: Record<string, string> = { 禄: '进、得、机会', 权: '掌、主动、有冲劲', 科: '名、贵、化解', 忌: '阻、执、留意' };

// 四化+宫位 重点定制句（接地气）。key = 化@宫
const CUSTOM: Record<string, (star: string, label: string) => string> = {
  '禄@财帛': (s, l) => `${s}化禄落在财帛宫：${l}钱来找你，正偏财都有机会，靠人脉、社交、点子生财最顺——但别贪心上头。`,
  '禄@福德': (s, l) => `${s}化禄入福德宫：${l}内心富足、想得开，吃喝玩乐/精神消费顺，钱花得舒服。`,
  '禄@夫妻': (s, l) => `${s}化禄入夫妻宫：${l}感情有甜头，配偶或合作方给力，关系升温。`,
  '禄@子女': (s, l) => `${s}化禄入子女宫：${l}子女/晚辈有喜，或你带的项目、创意开花结果。`,
  '禄@迁移': (s, l) => `${s}化禄入迁移宫：${l}出门遇贵、动中得财，出差旅行谈事都顺。`,
  '禄@兄弟': (s, l) => `${s}化禄入兄弟宫：${l}同辈、兄弟姐妹或现金周转有助力。`,
  '禄@官禄': (s, l) => `${s}化禄入官禄宫：${l}事业有进账、表现被看见，业绩易亮眼。`,
  '权@迁移': (s, l) => `${s}化权入迁移宫：${l}外出掌主动权，谈事有底气，但别太刚。`,
  '权@官禄': (s, l) => `${s}化权入官禄宫：${l}事业有冲劲、能扛事，适合主导项目，注意别跟人顶牛。`,
  '权@命宫': (s, l) => `${s}化权入命宫：${l}你气场强、说了算，想做的事能推得动。`,
  '权@财帛': (s, l) => `${s}化权入财帛宫：${l}理财有主见、敢决断，但别在钱上太较劲。`,
  '科@命宫': (s, l) => `${s}化科入命宫：${l}贵人随身，遇事有人搭手，名声不错，小误会易化解。`,
  '科@官禄': (s, l) => `${s}化科入官禄宫：${l}工作靠才艺/名声加分，考试、文书、技术表现利。`,
  '科@夫妻': (s, l) => `${s}化科入夫妻宫：${l}感情得名声/贵人调和，关系体面稳妥。`,
  '科@迁移': (s, l) => `${s}化科入迁移宫：${l}外出得名声、遇贵人，形象加分。`,
  '忌@仆役': (s, l) => `${s}化忌入仆役宫：${l}朋友/同事/合作易生变、易有误会，签合同白纸黑字留痕，口头承诺当耳边风。`,
  '忌@疾厄': (s, l) => `${s}化忌入疾厄宫：${l}身体要上点心，别透支熬夜，有小毛病早查早调。`,
  '忌@福德': (s, l) => `${s}化忌入福德宫：${l}心里易堵、想太多，琐碎烦恼多，需自己排解。`,
  '忌@夫妻': (s, l) => `${s}化忌入夫妻宫：${l}感情易有摩擦/执念，沟通别硬碰硬。`,
  '忌@财帛': (s, l) => `${s}化忌入财帛宫：${l}钱财易有破耗、算计，花钱留个心眼，别冲动。`,
  '忌@官禄': (s, l) => `${s}化忌入官禄宫：${l}事业易遇阻力/反复，做事留痕、别抢功。`,
  '忌@命宫': (s, l) => `${s}化忌入命宫：${l}自身状态易纠结、被小事缠，宜静不宜躁。`,
  // —— 补齐常见宫位，避免通用模板生硬 ——
  '禄@命宫': (s, l) => `${s}化禄入命宫：${l}自身气场顺、容易得，想做的事有底气。`,
  '禄@疾厄': (s, l) => `${s}化禄入疾厄宫：${l}身体底子有补给，小毛病易缓解，但别仗着底子好就熬夜。`,
  '权@疾厄': (s, l) => `${s}化权入疾厄宫：${l}身体你说了算，有掌控力，但别忙过头透支，注意作息。`,
  '科@疾厄': (s, l) => `${s}化科入疾厄宫：${l}健康有调理运，体检、养生、看中医正当时。`,
  '禄@田宅': (s, l) => `${s}化禄入田宅宫：${l}家宅有喜、或房产/装修小利，根基更稳。`,
  '权@田宅': (s, l) => `${s}化权入田宅宫：${l}家里你说了算，购置/整顿房产有主见，注意别为家事较劲。`,
  '科@田宅': (s, l) => `${s}化科入田宅宫：${l}居家环境得美化或长辈关照，氛围温和。`,
  '忌@田宅': (s, l) => `${s}化忌入田宅宫：${l}家宅/房产易有操心、琐事，安稳为先、少折腾。`,
  '禄@父母': (s, l) => `${s}化禄入父母宫：${l}长辈/文书给力，学习、考证、办手续都顺。`,
  '权@父母': (s, l) => `${s}化权入父母宫：${l}与上辈/权威沟通有底气，但别硬顶。`,
  '科@父母': (s, l) => `${s}化科入父母宫：${l}得长辈名声护持，文书名声利。`,
  '忌@父母': (s, l) => `${s}化忌入父母宫：${l}长辈健康或文书易有波折，多沟通少误会。`,
  '权@兄弟': (s, l) => `${s}化权入兄弟宫：${l}同辈中你做主，钱财往来有主见，留痕防误会。`,
  '科@兄弟': (s, l) => `${s}化科入兄弟宫：${l}得同辈名声/贵人，关系体面。`,
  '忌@兄弟': (s, l) => `${s}化忌入兄弟宫：${l}同辈/现金往来易有算计，借钱要慎重。`,
  '禄@仆役': (s, l) => `${s}化禄入仆役宫：${l}朋友/同事带来机会或资源，人脉生财。`,
  '权@仆役': (s, l) => `${s}化权入仆役宫：${l}在团队里说了算，但别压人太狠。`,
  '科@仆役': (s, l) => `${s}化科入仆役宫：${l}合作中得名声/贵人，团队和谐。`,
  '权@子女': (s, l) => `${s}化权入子女宫：${l}对子女/项目掌控强，但别管太死。`,
  '科@子女': (s, l) => `${s}化科入子女宫：${l}子女才艺/名声出彩，或你带的项目得名。`,
  '忌@子女': (s, l) => `${s}化忌入子女宫：${l}与子女/晚辈易有执念或沟通卡点，多些耐心。`,
  '权@福德': (s, l) => `${s}化权入福德宫：${l}内心有主见、想得开，但别太固执己见。`,
  '科@福德': (s, l) => `${s}化科入福德宫：${l}精神得滋养、名声好，心态稳。`,
  '权@夫妻': (s, l) => `${s}化权入夫妻宫：${l}感情里你更有主导，注意别太强势。`,
  '禄@迁移': (s, l) => `${s}化禄入迁移宫：${l}出门遇贵、动中得财，出差旅行谈事都顺。`,
  '忌@迁移': (s, l) => `${s}化忌入迁移宫：${l}外出易有波折或设想落空，远行多准备、留后路。`,
  '忌@财帛': (s, l) => `${s}化忌入财帛宫：${l}钱财易有破耗、算计，花钱留个心眼，别冲动。`,
};

function starKind(type?: string) {
  switch (type) {
    case 'soft': return { tag: '贵人', good: true, desc: '得人助、名声佳' };
    case 'lucun': return { tag: '进财', good: true, desc: '小财入库' };
    case 'tianma': return { tag: '变动', good: true, desc: '走动、机会' };
    case 'flower': return { tag: '喜庆', good: true, desc: '喜事、桃花' };
    case 'tough': return { tag: '小煞', good: false, desc: '小是非、宜耐心' };
    default: return { tag: '星', good: true, desc: '' };
  }
}

const LABEL: Record<string, string> = { monthly: '本月', daily: '今日', hourly: '此刻' };
const SCOPE_NAME: Record<string, string> = { monthly: '流月', daily: '流日', hourly: '流时' };

function sihuaRow(hua: string, star: string | null, pal: string, label: string) {
  if (!star) return null;
  const good = hua !== '忌';
  const key = `${hua}@${pal}`;
  let line: string;
  if (CUSTOM[key]) line = CUSTOM[key](star, label);
  else line = `${star}化${hua}入${pal}（${PALACE[pal] || pal}）：${SIHUA[huo(hua)]}之象，${label}在此方面${good ? '有利、可顺势而为' : '需留意、宜保守'}。`;
  return { good, line };
}
function huo(h: string) { return h; }

function buildYiJi(item: any, label: string) {
  const yi: string[] = [], ji: string[] = [];
  const f = item.fourStars, p = item.fourToNatal;
  if (f[0]) yi.push(`在「${p[0]}」主动进取（${f[0]}化禄）`);
  if (f[2]) yi.push(`借「${p[2]}」贵人/名声（${f[2]}化科）`);
  if (f[1]) yi.push(`在「${p[1]}」主动掌局（${f[1]}化权）`);
  if (f[3]) ji.push(`在「${p[3]}」保守、留痕（${f[3]}化忌·雷区）`);
  (item.starRows || []).forEach((r: any) => r.stars.forEach((s: any) => {
    if (s.type === 'tianma') yi.push(`在「${r.palace}」相关事务上多走动/变动`);
    if (s.type === 'soft') yi.push(`找「${r.palace}」的贵人/前辈帮忙`);
    if (s.type === 'flower') yi.push(`「${r.palace}」有喜事可把握`);
    if (s.type === 'tough') ji.push(`「${r.palace}」有小波折，宜耐心、多留痕`);
  }));
  return { yi, ji };
}

function renderScope(scope: string, item: any) {
  if (!item) return '';
  const label = LABEL[scope];
  const rows = (['禄', '权', '科', '忌'] as const).map((h, i) => sihuaRow(h, item.fourStars[i], item.fourToNatal[i], label)).filter(Boolean);
  const fourNames = ['禄', '权', '科', '忌'];
  const fourTable = `<table><tr><th>四化</th><th>星</th><th>落本命宫</th><th>解读</th></tr>${
    fourNames.map((h, i) => {
      const r = rows[i]; if (!r) return '';
      return `<tr><td class="${r.good ? 'j' : 'x'}">${h}</td><td>${item.fourStars[i]}</td><td>${item.fourToNatal[i]}</td><td>${r.line}</td></tr>`;
    }).join('')
  }</table>`;

  const starCards = (item.starRows || []).map((r: any) => {
    const list = r.stars.map((s: any) => ({ ...starKind(s.type), name: s.n }));
    const bad = list.some((x: any) => !x.good);
    const good = list.some((x: any) => x.good);
    const cls = bad && !good ? 'w' : (good ? 'g' : '');
    const summary = list.map((x: any) => `${x.name}(${x.tag})`).join('、');
    const note = list.map((x: any) => x.desc).filter(Boolean).join('；');
    return `<div class="mini"><div class="t ${cls}">${r.palace}宫</div><p>${summary}${note ? '<br>' + note : ''}</p></div>`;
  }).join('');

  const yiji = buildYiJi(item, label);
  const summaryTxt = `${SCOPE_NAME[scope]}${item.stem}${item.branch}：利好在「${item.fourToNatal[0]}」（${item.fourStars[0]}禄）、「${item.fourToNatal[2]}」（${item.fourStars[2]}科），可顺势；雷区在「${item.fourToNatal[3]}」（${item.fourStars[3]}忌），需谨慎。`;

  return `
  <div class="card">
    <h2><span class="dot"></span>${SCOPE_NAME[scope]} ${item.stem}${item.branch}</h2>
    <p class="rate">${summaryTxt}</p>
    <h3 class="sub">四化落宫</h3>${fourTable}
    <h3 class="sub">${SCOPE_NAME[scope]}星曜落宫</h3>
    <div class="grid">${starCards || '<p style="color:#8a7d6e">本层无流曜落宫。</p>'}</div>
    <div class="yijie">
      <div class="col"><div class="t g" style="font-weight:700">宜</div><ul class="yi">${yiji.yi.map(x => `<li>${x}</li>`).join('') || '<li>平稳无特别宜忌</li>'}</ul></div>
      <div class="col"><div class="t w" style="font-weight:700">忌</div><ul class="ji">${yiji.ji.map(x => `<li>${x}</li>`).join('') || '<li>无特别忌讳</li>'}</ul></div>
    </div>
  </div>`;
}

function natalBrief(data: any) {
  const ming = data.natal.find((p: any) => p.name === '命宫');
  const major = ming.majors.map((s: any) => `${s.n}${s.b}`).join('、');
  const spouse = data.natal.find((p: any) => p.name === '夫妻');
  const sp = spouse.majors.map((s: any) => `${s.n}${s.b}${s.m ? '(' + s.m + ')' : ''}`).join('、');
  const wealth = data.natal.find((p: any) => p.name === '财帛');
  const wl = wealth.majors.map((s: any) => `${s.n}${s.b}`).join('、');
  return { major, sp, wl };
}

function render(data: any) {
  const inp = data.input;
  const birthStr = inp.cal === 'lunar' ? `农历 ${inp.y}年${inp.m}月${inp.d}日` : `公历 ${inp.y}-${inp.m}-${inp.d}`;
  const hourName = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'][inp.hour];
  const b = natalBrief(data);
  const flow = data.flow;
  const y = flow.yearly, d = flow.decadal;
  const scopes = (['monthly', 'daily', 'hourly'] as const).filter(s => flow[s]);

  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0"><title>紫微斗数流月/流日/流时运势</title>
<style>
:root{--bg:#fdf6ee;--card:#fff;--line:#f0e2d2;--text:#3a3a3a;--muted:#8a7d6e;--accent:#e8743b;--good:#2e9e6b;--warn:#d9534f;--gold:#c89b3c;}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;line-height:1.7;padding:18px}
.wrap{max-width:780px;margin:0 auto}
header{background:linear-gradient(135deg,#e8743b,#f0a35e);color:#fff;border-radius:18px;padding:24px;box-shadow:0 8px 24px rgba(232,116,59,.25)}
header h1{margin:0 0 6px;font-size:21px}.sub{opacity:.95;font-size:13.5px}
.tag{display:inline-block;margin-top:10px;background:rgba(255,255,255,.22);padding:4px 12px;border-radius:20px;font-size:12.5px}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:18px 20px;margin-top:16px;box-shadow:0 2px 10px rgba(0,0,0,.03)}
.card h2{margin:0 0 8px;font-size:17px;color:var(--accent);display:flex;align-items:center;gap:8px}
.card h2 .dot{width:8px;height:8px;border-radius:50%;background:var(--accent)}
.sub{font-size:14px;color:var(--accent);margin:14px 0 6px;font-weight:700}
.rate{font-size:14px;color:var(--muted);margin:0 0 4px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin-top:4px}
.mini{background:#fffaf3;border:1px solid var(--line);border-radius:12px;padding:12px}
.mini .t{font-weight:700;margin-bottom:4px;font-size:14.5px}.mini .t.g{color:var(--good)}.mini .t.w{color:var(--warn)}.mini p{margin:0;font-size:13.5px;color:#5a5249}
table{width:100%;border-collapse:collapse;font-size:13px;margin-top:4px}
th,td{border:1px solid var(--line);padding:8px 9px;text-align:left;vertical-align:top}
th{background:#fff3e6;color:#a85a2c;font-weight:700}
.j{color:var(--good);font-weight:700}.x{color:var(--warn);font-weight:700}
.yijie{display:flex;gap:14px;flex-wrap:wrap;margin-top:10px}
.yijie .col{flex:1;min-width:230px}.yijie ul{margin:6px 0;padding-left:18px;font-size:13.5px}.yijie .yi li{color:var(--good)}.yijie .ji li{color:var(--warn)}
.note{font-size:12px;color:var(--muted);margin-top:16px;text-align:center;border-top:1px dashed var(--line);padding-top:10px}
.bg{font-size:13.5px;color:#5a5249}.bg b{color:var(--accent)}
</style></head><body><div class="wrap">
<header><h1>紫微斗数 · 流月 / 流日 / 流时运势</h1>
<div class="sub">${birthStr} ${hourName}时 · ${inp.gender === 'female' ? '女' : '男'} · 目标时刻 ${flow.date}（${hourName}时）· 虚岁约 ${flow.age}</div>
<span class="tag">命宫：${b.major} ｜ 夫妻：${b.sp} ｜ 财帛：${b.wl}</span></header>

<div class="card"><h2><span class="dot"></span>运限背景</h2>
<p class="bg">当前<b>大限</b>：${d.stem}${d.branch}（四化 ${d.fourStars.filter(Boolean).join('、')}）｜<b>流年</b>：${y.stem}${y.branch}（四化 ${y.fourStars.filter(Boolean).join('、')}）。以下为 ${scopes.map(s => SCOPE_NAME[s]).join(' / ')} 细化运势。</p></div>

${scopes.map(s => renderScope(s, flow[s])).join('')}

<div class="note">命理分析基于紫微斗数传统体系，由本地开源引擎（iztro）推算，仅供传统文化研究与娱乐参考，<b>不构成任何投资、健康或人生决策依据</b>。<br>
排盘：${birthStr} ${hourName}时 · 目标 ${flow.date} ${hourName}时 · 视角 ${inp.scope}。</div>
</div></body></html>`;
}

const o = parseArgs(process.argv.slice(2));
const data = buildChart(o);
const html = render(data);
const birthTag = o.cal === 'lunar' ? `l${o.y}${o.m}${o.d}` : `s${o.y}${o.m}${o.d}`;
const fname = `D:/WorkBuddy/work/ziwei_flow_${o.scope}_${birthTag}_${o.hour}时_${data.flow.date}.html`;
fs.writeFileSync(fname, html);
console.log('REPORT -> ' + fname);
