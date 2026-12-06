import * as lunarJS from 'lunar-javascript';
const { Solar, Lunar } = lunarJS as any;

// ============ 基础数据 ============
const GANGS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const GAN_WX: Record<string, string> = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };
const GAN_YY: Record<string, string> = { 甲: '阳', 乙: '阴', 丙: '阳', 丁: '阴', 戊: '阳', 己: '阴', 庚: '阳', 辛: '阴', 壬: '阳', 癸: '阴' };
const ZHI_WX: Record<string, string> = { 子: '水', 丑: '土', 寅: '木', 卯: '木', 辰: '土', 巳: '火', 午: '火', 未: '土', 申: '金', 酉: '金', 戌: '土', 亥: '水' };
const ZHI_CANG: Record<string, string[]> = {
  子: ['癸'], 丑: ['己', '癸', '辛'], 寅: ['甲', '丙', '戊'], 卯: ['乙'], 辰: ['戊', '乙', '癸'],
  巳: ['丙', '戊', '庚'], 午: ['丁', '己'], 未: ['己', '丁', '乙'], 申: ['庚', '壬', '戊'], 酉: ['辛'],
  戌: ['戊', '辛', '丁'], 亥: ['壬', '甲'],
};
const HOUR_HH: Record<number, number> = { 0: 0, 1: 2, 2: 4, 3: 6, 4: 8, 5: 10, 6: 12, 7: 14, 8: 16, 9: 18, 10: 20, 11: 22 };
const HOUR_CN: Record<string, number> = { 子: 0, 丑: 1, 寅: 2, 卯: 3, 辰: 4, 巳: 5, 午: 6, 未: 7, 申: 8, 酉: 9, 戌: 10, 亥: 11 };

const SHENG: Record<string, string> = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
const KE: Record<string, string> = { 木: '土', 火: '金', 土: '水', 金: '木', 水: '火' };

// ============ 十神 ============
function shishen(dm: string, g: string): string {
  const dw = GAN_WX[dm], ow = GAN_WX[g], dy = GAN_YY[dm], oy = GAN_YY[g];
  if (dw === ow) return dy === oy ? '比肩' : '劫财';
  if (SHENG[dw] === ow) return dy === oy ? '食神' : '伤官';
  if (SHENG[ow] === dw) return dy === oy ? '偏印' : '正印';
  if (KE[dw] === ow) return dy === oy ? '偏财' : '正财';
  if (KE[ow] === dw) return dy === oy ? '七杀' : '正官';
  return '未知';
}

// ============ 神煞查表 ============
const GUIREN: Record<string, string[]> = { 甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'], 乙: ['子', '申'], 己: ['子', '申'], 丙: ['亥', '酉'], 丁: ['亥', '酉'], 壬: ['卯', '巳'], 癸: ['卯', '巳'], 辛: ['午', '寅'] };
const WENCHANG: Record<string, string> = { 甲: '巳', 乙: '午', 丙: '申', 丁: '酉', 戊: '申', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯' };
const TAOHUA: Record<string, string> = { 寅: '卯', 午: '卯', 戌: '卯', 申: '酉', 子: '酉', 辰: '酉', 亥: '子', 卯: '子', 未: '子', 巳: '午', 酉: '午', 丑: '午' };
const YIMA: Record<string, string> = { 申: '寅', 子: '寅', 辰: '寅', 寅: '申', 午: '申', 戌: '申', 亥: '巳', 卯: '巳', 未: '巳', 巳: '亥', 酉: '亥', 丑: '亥' };
const YANGREN: Record<string, string> = { 甲: '卯', 乙: '辰', 丙: '午', 丁: '未', 戊: '午', 己: '未', 庚: '酉', 辛: '戌', 壬: '子', 癸: '丑' };
const HUAGAI: Record<string, string> = { 寅: '戌', 午: '戌', 戌: '戌', 申: '辰', 子: '辰', 辰: '辰', 亥: '未', 卯: '未', 未: '未', 巳: '丑', 酉: '丑', 丑: '丑' };
const JIANGXING: Record<string, string> = { 寅: '午', 午: '午', 戌: '午', 申: '子', 子: '子', 辰: '子', 亥: '卯', 卯: '卯', 未: '卯', 巳: '酉', 酉: '酉', 丑: '酉' };
const JIESHA: Record<string, string> = { 申: '巳', 子: '巳', 辰: '巳', 亥: '申', 卯: '申', 未: '申', 寅: '亥', 午: '亥', 戌: '亥', 巳: '寅', 酉: '寅', 丑: '寅' };
const ZAISHA: Record<string, string> = { 申: '午', 子: '午', 辰: '午', 亥: '子', 卯: '子', 未: '子', 寅: '酉', 午: '酉', 戌: '酉', 巳: '卯', 酉: '卯', 丑: '卯' };
const GUCHEN: Record<string, string> = { 寅: '巳', 卯: '巳', 辰: '巳', 巳: '申', 午: '申', 未: '申', 申: '亥', 酉: '亥', 戌: '亥', 亥: '寅', 子: '寅', 丑: '寅' };
const GUASHU: Record<string, string> = { 寅: '丑', 卯: '丑', 辰: '丑', 巳: '辰', 午: '辰', 未: '辰', 申: '未', 酉: '未', 戌: '未', 亥: '戌', 子: '戌', 丑: '戌' };

const MEAN: Record<string, string> = {
  天乙贵人: '解危救难、逢凶化吉的贵人星，遇事易得外力相助',
  文昌贵人: '聪明、喜文书学问，带"笔头/学霸"气',
  桃花: '异性缘、人情味，外缘灵动',
  驿马: '主变动、远行、奔波，宜动中得机遇',
  羊刃: '刚烈有魄力也易冲动，行动力强但防过刚',
  华盖: '聪慧孤高、喜玄学艺术，带独处思考/灵性气质',
  将星: '有威望、能掌事，主中年后具组织力',
  劫煞: '暗藏突发变动/损耗，大运转到需注意',
  灾煞: '防意外小灾，与羊刃同位时略需注意',
  孤辰: '内心偶感疏离，不喜凑热闹，非凶只是清高',
  寡宿: '内心偶感疏离，不喜凑热闹，非凶只是清高',
};

function zhiIdx(z: string): number { return ZHI.indexOf(z); }

// ============ 参数解析 ============
interface Opt { cal: 'lunar' | 'solar'; y: number; m: number; d: number; hour: number; gender: 'male' | 'female'; year?: number; }
function parseArgs(argv: string[]): Opt {
  const o: any = { cal: 'solar', hour: 3, gender: 'male' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--lunar') { o.cal = 'lunar'; o.y = +argv[++i]; o.m = +argv[++i]; o.d = +argv[++i]; }
    else if (a === '--solar') { o.cal = 'solar'; o.y = +argv[++i]; o.m = +argv[++i]; o.d = +argv[++i]; }
    else if (a === '--hour') {
      const v = argv[++i];
      o.hour = HOUR_CN[v] !== undefined ? HOUR_CN[v] : parseInt(v, 10);
    }
    else if (a === '--gender') { const v = argv[++i]; o.gender = (v === '女' || v === 'female') ? 'female' : 'male'; }
    else if (a === '--year') { o.year = +argv[++i]; }
  }
  if (o.cal === 'lunar' && o.y === undefined) { console.error('农历需提供 --lunar Y M D（闰月用负数月）'); process.exit(1); }
  return o;
}

function main() {
  const o = parseArgs(process.argv.slice(2));
  let sy: number, sm: number, sd: number;
  if (o.cal === 'lunar') {
    const lu = Lunar.fromYmd(o.y, o.m, o.d);
    const so = lu.getSolar();
    sy = so.getYear(); sm = so.getMonth(); sd = so.getDay();
  } else { sy = o.y; sm = o.m; sd = o.d; }

  const hh = HOUR_HH[o.hour] ?? o.hour * 2;
  const solar = Solar.fromYmdHms(sy, sm, sd, hh, 0, 0);
  const lu = solar.getLunar();
  const ec = lu.getEightChar();

  const YG = ec.getYear()[0], YZ = ec.getYear()[1];
  const MG = ec.getMonth()[0], MZ = ec.getMonth()[1];
  const DG = ec.getDay()[0], DZ = ec.getDay()[1];
  const HG = ec.getTime()[0], HZ = ec.getTime()[1];
  const DM = DG;
  const dm_wx = GAN_WX[DM];

  // 节气边界（用于起运）
  const prevJie = lu.getPrevJie(true);
  const nextJie = lu.getNextJie(true);
  const prevStr = prevJie.getSolar().toYmd();
  const nextStr = nextJie.getSolar().toYmd();
  const birthStr = `${sy}-${String(sm).padStart(2, '0')}-${String(sd).padStart(2, '0')}`;
  const daysBetween = (a: string, b: string) => (new Date(a).getTime() - new Date(b).getTime()) / 86400000;

  // ============ 天干十神 ============
  const pillars: any[] = [
    { pos: '年柱', g: YG, z: YZ }, { pos: '月柱', g: MG, z: MZ },
    { pos: '日柱', g: DG, z: DZ }, { pos: '时柱', g: HG, z: HZ },
  ];
  const tg_ss = pillars.map((p) => ({
    pos: p.pos, gan: p.g, zhi: p.z,
    ss: p.pos === '日柱' ? '日主' : shishen(DM, p.g),
  }));

  // ============ 地支藏干十神 ============
  const dz_ss = pillars.map((p) => ({
    pos: p.pos, zhi: p.z,
    cang: ZHI_CANG[p.z].map((c, i) => ({
      gan: c, level: i === 0 ? '本气' : (i === 1 ? '中气' : '余气'),
      wx: GAN_WX[c], ss: shishen(DM, c),
    })),
  }));

  // ============ 五行加权统计 ============
  const wx: Record<string, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  [YG, MG, DG, HG].forEach((g) => { wx[GAN_WX[g]] += 1.0; });
  const W = [1.0, 0.6, 0.3];
  [YZ, MZ, DZ, HZ].forEach((z) => { ZHI_CANG[z].forEach((c, i) => { wx[GAN_WX[c]] += W[i]; }); });

  // ============ 强弱 ============
  const month_base = ZHI_CANG[MZ][0];
  const month_base_wx = GAN_WX[month_base];
  const de_ling = (month_base_wx === dm_wx) || (SHENG[month_base_wx] === dm_wx);
  let root = 0;
  [YZ, MZ, DZ, HZ].forEach((z) => ZHI_CANG[z].forEach((c) => { if (GAN_WX[c] === dm_wx) root++; }));
  let help = 0, hurt = 0;
  [YG, MG, HG].forEach((g) => { const s = shishen(DM, g); if (['正印', '偏印', '比肩', '劫财'].includes(s)) help += 1; else hurt += 1; });
  [YZ, MZ, DZ, HZ].forEach((z) => ZHI_CANG[z].forEach((c, i) => { const s = shishen(DM, c); if (['正印', '偏印', '比肩', '劫财'].includes(s)) help += W[i]; else hurt += W[i]; }));
  const score = (de_ling ? 1 : 0) + root * 0.5 + help - hurt;
  let strength = '中和';
  if (score > 1.5) strength = '偏强';
  else if (score < -1.0) strength = '偏弱';

  const yin_wx = SHENG[dm_wx];
  let xiyong = '';
  if (strength === '偏弱') xiyong = `身弱喜「${dm_wx}（比劫）、${yin_wx}（印星）」，忌金水（财官杀）与土（食伤泄身）`;
  else if (strength === '偏强') xiyong = `身强喜「克泄耗」——金水（财官）或土（食伤）`;
  else xiyong = '中和，喜用随运流转';

  // 调候简述（按月支五行）
  let tiaohou = '';
  const mz_wx = ZHI_WX[MZ];
  if (['辰', '戌', '丑', '未'].includes(MZ) || mz_wx === '土') tiaohou = '月令土重，局偏燥，调候喜水润局（水为官杀，需配合印星化解）';
  else if (mz_wx === '金' || mz_wx === '水') tiaohou = '月令金水寒湿，调候喜火暖局（火为比劫帮身）';
  else if (mz_wx === '木') tiaohou = '月令木旺，春生木火通明，喜火泄秀';
  else if (mz_wx === '火') tiaohou = '月令火炎，喜水调候、金来生水';

  // ============ 大运 ============
  const year_yy = GAN_YY[YG];
  const isForward = ((year_yy === '阳' && o.gender === 'male') || (year_yy === '阴' && o.gender === 'female'));
  const direction = isForward ? '顺排' : '逆排';
  const qiyun_days = isForward ? daysBetween(nextStr, birthStr) : daysBetween(birthStr, prevStr);
  const qi_yun_age = Math.max(1, Math.round(qiyun_days / 3));
  const m_gi = GANGS.indexOf(MG), m_zi = zhiIdx(MZ);
  const dayuns = [];
  for (let i = 1; i <= 10; i++) {
    const gi = isForward ? (m_gi + i) % 10 : (m_gi - i + 10) % 10;
    const zi = isForward ? (m_zi + i) % 12 : (m_zi - i + 12) % 12;
    const gg = GANGS[gi], zz = ZHI[zi];
    const start = qi_yun_age + (i - 1) * 10;
    dayuns.push({
      step: i, gan: gg, zhi: zz, age_range: `${start}-${start + 9}岁`, start_age: start,
      gan_ss: shishen(DM, gg), zhi_base_ss: shishen(DM, ZHI_CANG[zz][0]), zhi_cang: ZHI_CANG[zz].map((c, k) => ({ gan: c, level: k === 0 ? '本气' : (k === 1 ? '中气' : '余气'), ss: shishen(DM, c) })),
    });
  }

  const curYear = o.year ?? new Date().getFullYear();
  const actualAge = curYear - sy;
  const curDy = dayuns.find((d) => actualAge >= d.start_age && actualAge <= d.start_age + 9) ?? dayuns[dayuns.length - 1];

  // ============ 神煞（动态 + 落点） ============
  const zs = [YZ, MZ, DZ, HZ];
  const pillarOf = (z: string): string => { const idx = zs.indexOf(z); return idx < 0 ? '' : ['年支', '月支', '日支', '时支'][idx]; };
  const shenList: any[] = [];
  const addShen = (name: string, targets: string[]) => {
    const hit = targets.filter((t) => zs.includes(t));
    shenList.push({ name, targets, meaning: MEAN[name] || '', located: hit.map((t) => pillarOf(t)).filter(Boolean) });
  };
  addShen('天乙贵人', GUIREN[DM] || []);
  addShen('文昌贵人', [WENCHANG[DM]]);
  addShen('桃花', [TAOHUA[DZ]]);
  addShen('驿马', [YIMA[DZ]]);
  addShen('羊刃', [YANGREN[DM]]);
  addShen('华盖', [HUAGAI[DZ]]);
  addShen('将星', [JIANGXING[YZ]]);
  addShen('劫煞', [JIESHA[YZ]]);
  addShen('灾煞', [ZAISHA[YZ]]);
  addShen('孤辰', [GUCHEN[YZ]]);
  addShen('寡宿', [GUASHU[YZ]]);

  // ============ 地支关系 ============
  const rel: any = { 三合: [], 六合: [], 冲: [], 刑: [], 害: [] };
  const has = (a: string, b: string) => zs.includes(a) && zs.includes(b);
  if (has('申', '子') && zs.includes('辰')) rel['三合'].push('申子辰合水局(全)');
  else if (has('申', '辰')) rel['三合'].push('申辰半合水局(拱子)');
  if (has('亥', '卯') && zs.includes('未')) rel['三合'].push('亥卯未合木局(全)');
  else if (has('亥', '未')) rel['三合'].push('亥未半合木(拱卯)');
  if (has('寅', '午') && zs.includes('戌')) rel['三合'].push('寅午戌合火局(全)');
  else if (has('寅', '戌')) rel['三合'].push('寅戌半合火(拱午)');
  if (has('巳', '酉') && zs.includes('丑')) rel['三合'].push('巳酉丑合金局(全)');
  else if (has('巳', '丑')) rel['三合'].push('巳丑半合金(拱酉)');
  [['子', '丑'], ['寅', '亥'], ['卯', '戌'], ['辰', '酉'], ['巳', '申'], ['午', '未']].forEach(([a, b]) => { if (has(a, b)) rel['六合'].push(`${a}${b}合`); });
  [['子', '午'], ['丑', '未'], ['寅', '申'], ['卯', '酉'], ['辰', '戌'], ['巳', '亥']].forEach(([a, b]) => { if (has(a, b)) rel['冲'].push(`${a}${b}冲`); });
  if (zs.filter((z) => z === '辰').length >= 2) rel['刑'].push('辰辰自刑');
  if (zs.filter((z) => z === '午').length >= 2) rel['刑'].push('午午自刑');
  if (zs.filter((z) => z === '酉').length >= 2) rel['刑'].push('酉酉自刑');
  if (zs.filter((z) => z === '亥').length >= 2) rel['刑'].push('亥亥自刑');
  if (has('丑', '戌') && zs.includes('未')) rel['刑'].push('丑戌未三刑');
  if (has('寅', '巳') && zs.includes('申')) rel['刑'].push('寅巳申三刑');
  if (has('子', '卯')) rel['刑'].push('子卯刑');
  [['子', '未'], ['丑', '午'], ['寅', '巳'], ['卯', '辰'], ['申', '亥'], ['酉', '戌']].forEach(([a, b]) => { if (has(a, b)) rel['害'].push(`${a}${b}害`); });

  // ============ 宫位十神 ============
  const GONG = [
    { pillar: '年柱', period: '幼年/祖上(1-16岁左右)', tiangan_ss: shishen(DM, YG), dz_base: shishen(DM, ZHI_CANG[YZ][0]), note: '祖上根基、幼年环境、父母长辈的先天影响' },
    { pillar: '月柱', period: '青年/父母兄弟(17-32岁左右)', tiangan_ss: shishen(DM, MG), dz_base: shishen(DM, ZHI_CANG[MZ][0]), note: '父母家庭、成长环境、同辈关系与事业起点' },
    { pillar: '日柱', period: '中年/自身与配偶', tiangan_ss: '日主', dz_base: shishen(DM, ZHI_CANG[DZ][0]), note: '自身心性、婚姻配偶、核心合作关系' },
    { pillar: '时柱', period: '晚年/子女(33岁后)', tiangan_ss: shishen(DM, HG), dz_base: shishen(DM, ZHI_CANG[HZ][0]), note: '子女缘分、晚年归宿、事业成果的外显' },
  ];

  // ============ 近年流年 ============
  const fyYears = [curYear - 2, curYear - 1, curYear, curYear + 1, curYear + 2];
  const flow = fyYears.map((y) => {
    let fg: string, fz: string;
    if (y === curYear && false) { /* placeholder */ }
    const fyEc = Solar.fromYmdHms(y, 6, 1, 12, 0, 0).getLunar().getEightChar();
    fg = fyEc.getYear()[0]; fz = fyEc.getYear()[1];
    const like = (GAN_WX[fg] === yin_wx || GAN_WX[fg] === dm_wx || ZHI_WX[fz] === yin_wx || ZHI_WX[fz] === dm_wx);
    const chongRi = (fz === ZHI[(zhiIdx(DZ) + 6) % 12]);
    return {
      year: y, age: y - sy, gan: fg, zhi: fz,
      gan_ss: shishen(DM, fg), zhi_base_ss: shishen(DM, ZHI_CANG[fz][0]),
      is_like: like, is_current: y === curYear, chong_day_zhi: chongRi,
    };
  });

  const out = {
    input: { cal: o.cal, y: o.y, m: o.m, d: o.d, hour_cn: GANGS[o.hour] ? undefined : Object.keys(HOUR_CN).find((k) => HOUR_CN[k] === o.hour), gender: o.gender, hour_index: o.hour },
    solar: { y: sy, m: sm, d: sd },
    lunar: { y: lu.getYear(), m: Math.abs(lu.getMonth()), d: lu.getDay(), leap: lu.getMonth() < 0 },
    current_year: curYear,
    actual_age: actualAge,
    four_pillars: { 年: YG + YZ, 月: MG + MZ, 日: DG + DZ, 时: HG + HZ },
    day_master: DM, day_master_wx: dm_wx,
    solar_terms: { prev_jie: prevJie.getName() + ' ' + prevStr, next_jie: nextJie.getName() + ' ' + nextStr },
    tg_ss, dz_ss,
    wuxing_weight: Object.fromEntries(Object.entries(wx).map(([k, v]) => [k, Math.round(v * 10) / 10])),
    strength: { 判定: strength, 得令: de_ling, 地支根数: root, 生助值: Math.round(help * 10) / 10, 克泄耗值: Math.round(hurt * 10) / 10, score: Math.round(score * 10) / 10 },
    xiyong: xiyong, tiaohou,
    dayun: { direction, qiyun_age: qi_yun_age, sequence: dayuns, current: { ...curDy, is_current: true } },
    shen_sha: shenList,
    zhi_relation: rel,
    gongwei: GONG,
    flow_years: flow,
  };
  console.log(JSON.stringify(out, null, 2));
}

main();
