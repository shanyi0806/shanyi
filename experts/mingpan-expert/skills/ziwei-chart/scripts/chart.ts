import * as lunarJS from 'lunar-javascript';
import { astro } from 'iztro';

const HOUR_CN: Record<string, number> = {
  子: 0, 丑: 1, 寅: 2, 卯: 3, 辰: 4, 巳: 5, 午: 6, 未: 7, 申: 8, 酉: 9, 戌: 10, 亥: 11,
};
// 十二宫从命宫起顺时针的标准顺序
const STANDARD = ['命宫', '父母', '福德', '田宅', '官禄', '仆役', '迁移', '疾厄', '财帛', '子女', '夫妻', '兄弟'];

interface Opt {
  cal: 'lunar' | 'solar';
  y: number; m: number; d: number;
  hour: number; gender: 'male' | 'female';
  date?: string; th?: number;
  scope: 'month' | 'day' | 'hour' | 'all';
}

export function parseArgs(argv: string[]): Opt {
  const o: any = { cal: 'solar', hour: 3, gender: 'male', scope: 'all' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--lunar') { o.cal = 'lunar'; o.y = +argv[++i]; o.m = +argv[++i]; o.d = +argv[++i]; }
    else if (a === '--solar') { o.cal = 'solar'; o.y = +argv[++i]; o.m = +argv[++i]; o.d = +argv[++i]; }
    else if (a === '--hour') { const v = argv[++i]; o.hour = HOUR_CN[v] !== undefined ? HOUR_CN[v] : parseInt(v, 10); }
    else if (a === '--gender') { const v = argv[++i]; o.gender = (v === '女' || v === 'female') ? 'female' : 'male'; }
    else if (a === '--date') { o.date = argv[++i]; }
    else if (a === '--th') { const v = argv[++i]; o.th = HOUR_CN[v] !== undefined ? HOUR_CN[v] : parseInt(v, 10); }
    else if (a === '--scope') { o.scope = argv[++i]; }
  }
  if (o.cal === 'lunar' && o.y === undefined) {
    console.error('农历需提供 --lunar Y M D（闰月用负数月，如闰四月=-4）');
    process.exit(1);
  }
  return o;
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

/**
 * 排盘主函数：返回本命盘 + 指定目标时刻下的流月/流日/流时（含流年、大限、小限）结构化数据。
 * 流限系星（月/日/时系星）与四化落宫已按地支映射回本命十二宫。
 */
export function buildChart(o: Opt) {
  const { Lunar } = lunarJS as any;
  let sy: number, sm: number, sd: number;
  if (o.cal === 'lunar') {
    const lu = Lunar.fromYmd(o.y, o.m, o.d);
    const so = lu.getSolar();
    sy = so.getYear(); sm = so.getMonth(); sd = so.getDay();
  } else {
    sy = o.y; sm = o.m; sd = o.d;
  }
  const birthHour = o.hour;
  const a: any = astro.bySolar(`${sy}-${sm}-${sd}`, birthHour, o.gender);

  const dateStr = o.date || todayStr();
  const [ty, tm, td] = dateStr.split('-').map(Number);
  const targetHour = o.th ?? birthHour;
  const h: any = a.horoscope(`${ty}-${tm}-${td}`, targetHour);

  // 本命十二宫
  const natal = a.palaces.map((p: any) => {
    const majors = (p.majorStars || []).map((s: any) => ({ n: s.name, b: s.brightness, m: s.mutagen || null }));
    const minors = (p.minorStars || []).map((s: any) => ({ n: s.name, b: s.brightness || null, m: s.mutagen || null }));
    const adj = (p.adjectiveStars || []).map((s: any) => ({ n: s.name, b: s.brightness || null, m: s.mutagen || null }));
    return { name: p.name, branch: p.earthlyBranch, stem: p.heavenlyStem, majors, minors, adj };
  });
  // 星名 -> 本命宫 映射（用于四化落宫）
  const natalStarMap: any = {};
  natal.forEach((pal: any) => {
    [...pal.majors, ...pal.minors, ...pal.adj].forEach((s: any) => { if (!natalStarMap[s.n]) natalStarMap[s.n] = pal.name; });
  });

  const age = h.age?.nominalAge ?? null;

  // 把某运限（decadal/yearly/monthly/daily/hourly）的系星与四化映射回本命宫
  function scopeToNatal(item: any) {
    if (!item) return null;
    const start = STANDARD.indexOf(item.palaceNames?.[0]);
    const starRows = (item.stars || []).map((arr: any[], i: number) => {
      const palace = start >= 0 ? STANDARD[(start + i) % 12] : `idx${i}`;
      return { palace, stars: (arr || []).map((s: any) => ({ n: s.name, type: s.type })) };
    }).filter((r: any) => r.stars.length);
    const four = item.mutagen || [];
    const fourToNatal = four.map((sn: string) => natalStarMap[sn] || '未知');
    return {
      stem: item.heavenlyStem, branch: item.earthlyBranch,
      fourStars: [four[0] || null, four[1] || null, four[2] || null, four[3] || null],
      fourToNatal, starRows,
    };
  }

  const flow: any = {
    date: dateStr, timeIndex: targetHour, age,
    decadal: scopeToNatal(h.decadal),
    yearly: scopeToNatal(h.yearly),
  };
  if (o.scope === 'month' || o.scope === 'all') flow.monthly = scopeToNatal(h.monthly);
  if (o.scope === 'day' || o.scope === 'all') { flow.monthly = scopeToNatal(h.monthly); flow.daily = scopeToNatal(h.daily); }
  if (o.scope === 'hour' || o.scope === 'all') { flow.monthly = scopeToNatal(h.monthly); flow.daily = scopeToNatal(h.daily); flow.hourly = scopeToNatal(h.hourly); }

  return {
    input: { cal: o.cal, y: o.y, m: o.m, d: o.d, hour: o.hour, gender: o.gender, date: dateStr, th: targetHour, scope: o.scope },
    solar: { y: sy, m: sm, d: sd },
    natal, flow,
  };
}

const isMain = process.argv[1] && /chart\.ts$/.test(process.argv[1]);
if (isMain) {
  const o = parseArgs(process.argv.slice(2));
  console.log(JSON.stringify(buildChart(o), null, 2));
}
