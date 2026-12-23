// 靜態資料：勢力、城池、道路、兵種、政令、變法、年號、奏摺
export const MAP_W = 2160, MAP_H = 1340;
export const SEASONS = ['春', '夏', '秋', '冬'];
export const ERAS = ['承璽', '永和', '靖平', '昭明', '天授', '景寧', '大同', '太初', '長慶', '萬安', '同璽', '安瀾', '景曜', '熙載', '歸一'];
export const ROLE = { chancellor: '相國', general: '大將軍' };
export const other = r => (r === 'chancellor' ? 'general' : 'chancellor');

// style: 敵國 AI 風格
export const NATIONS = {
  jing: { name: '靖', full: '靖國', color: '#2f6b4f', ruler: '幼主' },
  shuo: { name: '朔', full: '朔國', color: '#5b6d8c', ruler: '朔可汗', title: '北方騎國', style: 'cavalry', aggro: 0.8, prefer: { cav: 5, inf: 2, arc: 2 }, hint: '騎兵強、糧食少。據城堅守，拖到其糧盡。', rel: -30 },
  lan: { name: '瀾', full: '瀾國', color: '#3c84a8', ruler: '瀾水女君', title: '南方水國', style: 'rich', aggro: 0.25, prefer: { navy: 5, arc: 3, inf: 2 }, hint: '水軍強、商業富。先通商賺錢，再斷其商路。', rel: 10 },
  yan: { name: '巖', full: '巖國', color: '#7a6a55', ruler: '巖王', title: '西方山國', style: 'turtle', aggro: 0.1, prefer: { inf: 5, arc: 4 }, hint: '易守難攻。宜外交勸服、離間。', rel: 0 },
  cang: { name: '滄', full: '滄國', color: '#2e8f86', ruler: '滄海君', title: '東方海國', style: 'trader', aggro: 0.35, prefer: { navy: 5, inf: 3, arc: 2 }, hint: '海上貿易霸主。結盟得利，或攔截海路。', rel: 5 },
  yao: { name: '曜', full: '曜國', color: '#a23b32', ruler: '曜帝', title: '中原強國', style: 'empire', aggro: 0.55, prefer: { inf: 4, cav: 3, arc: 3, siege: 1 }, hint: '全面強大。合縱連橫，莫要單獨硬拼。', rel: -10 },
  xuan: { name: '玄', full: '玄國', color: '#4a4f6a', ruler: '玄王', title: '東北雪國', style: 'empire', aggro: 0.45, prefer: { inf: 4, cav: 3, arc: 2, siege: 1 }, hint: '重甲鐵騎、城堅糧少。冬季莫攻，斷其南下之路。', rel: -5 },
  ling: { name: '翎', full: '翎國', color: '#b0562a', ruler: '翎女王', title: '南疆林國', style: 'raider', aggro: 0.5, prefer: { inf: 4, arc: 4, cav: 1 }, hint: '山林險阻、弓弩精良。重恩招撫，勝於深入瘴林。', rel: -5 },
  xi: { name: '汐', full: '汐國', color: '#3f6fae', ruler: '汐老', title: '東南群島', style: 'trader', aggro: 0.2, prefer: { navy: 6, arc: 2, inf: 2 }, hint: '全是島嶼，非水軍不能至。通商結盟最划算。', rel: 15 },
  man: { name: '獠', full: '獠部', color: '#96702c', ruler: '獠酋', title: '邊陲部族', style: 'raider', aggro: 0.6, prefer: { cav: 3, inf: 4, arc: 2 }, hint: '游擊騷擾。宜招撫，重恩不重威。', rel: -15 },
};

// id, name, nation, x, y, terrain(plain/mountain/water/desert), pop(千), wall, flags
const C = (id, name, nation, x, y, terrain, pop, wall, o = {}) => ({ id, name, nation, x, y, terrain, pop, wall, capital: !!o.cap, port: terrain === 'water' || !!o.port, isle: !!o.isle });
export const CITIES = [
  C('yongning', '雍寧', 'jing', 565, 415, 'plain', 130, 3, { cap: 1 }), C('pinggao', '平皋', 'jing', 450, 335, 'plain', 80, 1), C('qinghe', '青禾', 'jing', 490, 500, 'plain', 100, 1),
  C('yanhui', '雁回關', 'jing', 585, 300, 'mountain', 60, 3), C('jinyang', '津陽', 'jing', 665, 480, 'water', 90, 1),
  C('liaoya', '獠牙寨', 'man', 175, 280, 'mountain', 60, 2, { cap: 1 }), C('heishui', '黑水', 'man', 325, 250, 'plain', 45, 0), C('chisha', '赤沙', 'man', 175, 430, 'desert', 35, 0), C('fengming', '風鳴', 'man', 325, 405, 'plain', 45, 1), C('kuquan', '枯泉', 'man', 245, 165, 'desert', 30, 0),
  C('shuoting', '朔庭', 'shuo', 755, 90, 'plain', 100, 2, { cap: 1 }), C('tiechuan', '鐵川', 'shuo', 560, 170, 'mountain', 60, 1), C('canglang', '蒼狼', 'shuo', 680, 225, 'plain', 65, 1), C('baicao', '白草', 'shuo', 420, 110, 'plain', 50, 0), C('shuangyuan', '霜原', 'shuo', 890, 185, 'plain', 60, 1), C('hanling', '寒嶺', 'shuo', 1035, 120, 'mountain', 45, 2),
  C('yaojing', '曜京', 'yao', 850, 450, 'plain', 180, 4, { cap: 1 }), C('huju', '虎踞關', 'yao', 740, 360, 'mountain', 80, 3), C('chengtian', '承天', 'yao', 965, 385, 'plain', 140, 2), C('liuyun', '留雲', 'yao', 750, 570, 'plain', 110, 1), C('fengyi', '豐邑', 'yao', 935, 555, 'plain', 130, 1), C('luye', '鹿野', 'yao', 855, 305, 'plain', 90, 1),
  C('cangming', '滄溟', 'cang', 1370, 425, 'water', 130, 3, { cap: 1 }), C('langyu', '琅玉', 'cang', 1210, 270, 'mountain', 75, 2), C('fusang', '扶桑津', 'cang', 1395, 255, 'water', 80, 1), C('bidao', '碧島', 'cang', 1500, 590, 'water', 60, 1, { isle: 1 }), C('linhai', '臨海', 'cang', 1265, 565, 'water', 100, 1), C('wangchao', '望潮', 'cang', 1120, 430, 'plain', 85, 1),
  C('landu', '瀾都', 'lan', 960, 785, 'water', 150, 3, { cap: 1 }), C('lianzhu', '蓮渚', 'lan', 800, 700, 'water', 100, 1), C('yunze', '雲澤', 'lan', 1090, 680, 'water', 95, 1), C('jingpu', '荊浦', 'lan', 665, 775, 'plain', 90, 1), C('zhupu', '珠浦', 'lan', 1195, 830, 'water', 80, 1), C('guiling', '桂嶺', 'lan', 820, 880, 'mountain', 60, 2),
  C('tianzhu', '天柱', 'yan', 345, 720, 'mountain', 100, 5, { cap: 1 }), C('jianbi', '劍壁', 'yan', 480, 625, 'mountain', 65, 4), C('yunzhan', '雲棧', 'yan', 285, 575, 'mountain', 55, 3), C('jinsha', '金沙', 'yan', 180, 720, 'desert', 45, 2), C('jingu', '錦谷', 'yan', 505, 770, 'plain', 100, 2), C('shimen', '石門', 'yan', 385, 875, 'mountain', 55, 3),
  // ── 擴張地圖：東北玄國、南疆翎國、東南汐國（只在「大局」劇本登場）──
  C('xuanque', '玄闕', 'xuan', 1820, 170, 'plain', 150, 4, { cap: 1 }), C('binghe', '冰河', 'xuan', 1330, 110, 'plain', 55, 1), C('xueling', '雪嶺', 'xuan', 1560, 110, 'mountain', 60, 3), C('heisong', '黑松', 'xuan', 1650, 280, 'mountain', 70, 2),
  C('dongming', '東溟', 'xuan', 1990, 310, 'water', 80, 1), C('bailuan', '白巒', 'xuan', 2030, 95, 'mountain', 50, 2), C('liuchuan', '柳川', 'xuan', 1800, 420, 'plain', 100, 1),
  C('lingjing', '翎京', 'ling', 980, 1140, 'plain', 140, 3, { cap: 1 }), C('wuling', '梧嶺', 'ling', 620, 1020, 'mountain', 70, 2), C('xiangyuan', '象原', 'ling', 800, 1070, 'plain', 90, 1), C('chiya', '赤崖', 'ling', 1150, 1010, 'water', 80, 1),
  C('danxi', '丹溪', 'ling', 1420, 1020, 'water', 70, 1), C('nanming', '南溟', 'ling', 1230, 1240, 'water', 75, 1), C('zhanglin', '瘴林', 'ling', 720, 1250, 'mountain', 55, 2),
  C('xidu', '汐都', 'xi', 1850, 770, 'water', 120, 3, { cap: 1, isle: 1 }), C('shanhu', '珊瑚嶼', 'xi', 1680, 660, 'water', 70, 1, { isle: 1 }), C('mingyue', '明月嶼', 'xi', 2040, 630, 'water', 60, 1, { isle: 1 }),
  C('jingwan', '鯨灣', 'xi', 2000, 910, 'water', 80, 1, { isle: 1 }), C('luozhou', '螺洲', 'xi', 1720, 910, 'water', 75, 1, { isle: 1 }), C('tianya', '天涯', 'xi', 1880, 1060, 'water', 50, 2, { isle: 1 }),
];
export const CITY = Object.fromEntries(CITIES.map(c => [c.id, c]));
// 道路；~ 表示水路（無水軍者渡水戰力大減）
export const ROADS = `yongning-pinggao yongning-qinghe yongning-yanhui yongning-jinyang pinggao-qinghe pinggao-yanhui qinghe-jinyang
pinggao-heishui pinggao-fengming qinghe-fengming yanhui-tiechuan yanhui-canglang jinyang-huju jinyang~liuyun qinghe-jianbi
heishui-fengming heishui-kuquan heishui-liaoya fengming-chisha liaoya-chisha liaoya-kuquan heishui-baicao chisha-yunzhan
baicao-tiechuan tiechuan-canglang canglang-shuoting baicao-shuoting shuoting-shuangyuan shuangyuan-hanling shuoting-hanling canglang-shuangyuan shuangyuan-luye canglang-huju hanling-langyu
huju-luye huju-yaojing luye-chengtian yaojing-chengtian yaojing-liuyun yaojing-fengyi chengtian-fengyi huju-liuyun chengtian-wangchao fengyi-wangchao liuyun~lianzhu fengyi-yunze liuyun-jianbi
wangchao-langyu wangchao-linhai langyu-fusang langyu-cangming linhai~cangming fusang~cangming cangming~bidao linhai~bidao linhai-yunze bidao~zhupu
lianzhu~landu lianzhu-jingpu landu~yunze landu~zhupu yunze~zhupu landu-guiling jingpu-guiling jingpu-jingu
jianbi-yunzhan jianbi-tianzhu jianbi-jingu tianzhu-yunzhan tianzhu-jingu tianzhu-jinsha yunzhan-jinsha tianzhu-shimen jingu-shimen
hanling-binghe binghe-xueling binghe-langyu xueling-xuanque xueling-heisong heisong-fusang heisong-xuanque heisong-liuchuan xuanque-bailuan xuanque-dongming dongming-liuchuan bailuan-dongming liuchuan~bidao
guiling-wuling shimen-wuling wuling-xiangyuan xiangyuan-guiling xiangyuan-lingjing lingjing-chiya chiya~zhupu chiya-danxi danxi~zhupu lingjing-nanming nanming-danxi zhanglin-xiangyuan zhanglin-lingjing wuling-zhanglin
bidao~shanhu shanhu~xidu xidu~mingyue xidu~jingwan xidu~luozhou luozhou~tianya jingwan~tianya shanhu~luozhou liuchuan~mingyue danxi~luozhou nanming~tianya`
  .split(/\s+/).map(s => { const w = s.includes('~'); const [a, b] = s.split(w ? '~' : '-'); return { a, b, water: w }; });
export const ADJ = {};
for (const c of CITIES) ADJ[c.id] = [];
for (const r of ROADS) { ADJ[r.a].push({ to: r.b, water: r.water }); ADJ[r.b].push({ to: r.a, water: r.water }); }

// 國都位置：玩家可改從別國的疆域起家（s.swap = 該國）。靖國與該國互換領土，其餘不變
export const homeOf = (s, id) => { const n = CITY[id].nation, w = s?.swap; return !w ? n : n === 'jing' ? w : n === w ? 'jing' : n; };
// 各起始位置的概況：城數、人口、接壤國數。難度 = 人口（百千）− 接壤國數：接壤少、人口多就好打。
// 以 AI 對 AI 模擬校對過（標準局普通難度 8 局勝場：瀾 8、曜 7、滄 6、巖 4、靖 3、獠 1、朔 1）
export function startSpots(scenario) {
  const ns = SCENARIOS[scenario]?.nations || []; if (scenario === 'tutorial') return {};
  return Object.fromEntries(ns.map(n => { const cs = CITIES.filter(c => c.nation === n), nb = new Set(); for (const c of cs) for (const e of ADJ[c.id]) { const m = CITY[e.to].nation; if (m !== n && ns.includes(m)) nb.add(m); }
    return [n, { id: n, capital: cs.find(c => c.capital).name, cities: cs.length, pop: cs.reduce((a, c) => a + c.pop, 0), borders: nb.size, level: (v => (v >= 2 ? '簡單' : v >= 0 ? '普通' : '困難'))(cs.reduce((a, c) => a + c.pop, 0) / 100 - nb.size) }]; }));
}
export const TERRAIN = {
  plain: { name: '平原', food: 1.15, def: 1 }, mountain: { name: '山地', food: 0.75, def: 1.3 },
  water: { name: '水域', food: 1.0, def: 1.1 }, desert: { name: '沙漠', food: 0.5, def: 1.05 },
};
export const UNITS = {
  inf: { name: '步兵', g: '步', cost: 2, atk: 10, def: 13, hp: 10, spd: 34, range: 26, beats: 'cav' },
  cav: { name: '騎兵', g: '騎', cost: 5, atk: 16, def: 10, hp: 11, spd: 70, range: 26, beats: 'arc' },
  arc: { name: '弓兵', g: '弓', cost: 3, atk: 12, def: 7, hp: 8, spd: 32, range: 190, beats: 'inf' },
  navy: { name: '水軍', g: '舟', cost: 4, atk: 11, def: 10, hp: 10, spd: 36, range: 90, beats: null },
  siege: { name: '攻城器械', g: '械', cost: 6, atk: 14, def: 4, hp: 7, spd: 18, range: 230, beats: null },
};
export const TAX = { low: { name: '薄賦', mul: 0.6, warm: 3 }, normal: { name: '常賦', mul: 1, warm: 0 }, high: { name: '重賦', mul: 1.45, warm: -4 }, harsh: { name: '橫徵', mul: 2, warm: -9 } };
export const BUILD = {
  farm: { name: '開墾農田', cost: 30, max: 5, desc: '糧產 +18%' }, water: { name: '興修水利', cost: 40, max: 3, desc: '糧產 +10%，抗旱' },
  market: { name: '興建市集', cost: 35, max: 5, desc: '每季商稅 +5 金' }, town: { name: '擴建城坊', cost: 40, max: 4, desc: '人口上限 +20%，成長加快' },
};
export const EDICTS = {
  quannong: { name: '勸農令', cost: 6, desc: '糧產 +15%；每季 6 金' }, keju: { name: '開科舉', cost: 10, desc: '各城歸心每季 +1.5；每季 10 金' },
  jinjiu: { name: '禁酒令', cost: 0, desc: '糧產 +8%；溫飽每季 −1' }, junshu: { name: '均輸令', cost: 4, desc: '商稅 +25%；每季 4 金' },
  baojia: { name: '保甲法', cost: 5, desc: '治安每季 +4；每季 5 金' },
  // 第 23 版：常平倉（相國的荒年保險）、勵武令（將軍的士氣與駐防）
  changping: { name: '常平倉', cost: 3, desc: '冬春溫飽每季 +1.5；糧倉見底的損失減半；每季 3 金' }, liwu: { name: '勵武令', cost: 6, desc: '各軍士氣每季 +3；駐軍之城治安每季 +3；每季 6 金' },
};
export const REFORMS = {
  jiufa: { name: '承天舊法', desc: '先王舊制，無特殊效果' }, juntian: { name: '均田制', desc: '糧產 +12%、溫飽每季 +2、賦稅 −10%' },
  zhongshang: { name: '重商制', desc: '商稅 +45%、糧產 −10%' }, tuntian: { name: '屯田制', desc: '駐城之軍每千人每季自產 0.35 糧' },
  jungong: { name: '軍功爵制', desc: '練兵加倍、戰力 +10%、歸心每季 −0.5' },
  // 第 25 版：察舉制（舉孝廉、薦賢才）
  chaju: { name: '察舉制', desc: '延攬群英只花一半、名士來得更快、歸心每季 +0.5、商稅 −10%' },
};
export const POLICY = {
  huairou: { name: '懷柔施恩', desc: '花 25 金 15 糧，歸心 +22、溫飽 +10' }, junguan: { name: '設官軍管', desc: '治安 +25，歸心 +4，此後兩季不會暴動' },
  qianmin: { name: '遷民實都', desc: '三成人口遷往都城，歸心 −15' },
};
export const DISCIPLINE = { strict: { name: '秋毫無犯' }, normal: { name: '尋常軍紀' }, plunder: { name: '縱兵劫掠' } };
export const STRATAGEM = {
  none: { name: '無', desc: '' }, grain: { name: '急調糧草', desc: '花 12 糧，此戰我軍士氣 +20' }, sow: { name: '離間計', desc: '花 25 金，敵軍戰力 −15%' },
  letter: { name: '勸降書', desc: '花 8 威望，敵軍士氣低時可能不戰而降' }, comfort: { name: '安撫戰區', desc: '花 15 金，戰後民心損失減半' },
  // 第 24 版：火攻（只在我軍攻城時用；城破後城中人口與存糧受損）
  fire: { name: '火攻', desc: '花 18 金 8 糧，我軍攻城時守軍戰力 −20%；城破後人口 −8%、存糧減半' },
};
export const MEMO = {
  need_food: { icon: '糧', text: '此處糧盡，速運糧草！', req: 1 }, need_troops: { icon: '兵', text: '此地危急，請發兵救援！', req: 1 }, need_men: { icon: '徵', text: '兵力不足，請放寬徵兵上限', req: 1 },
  need_gold: { icon: '金', text: '軍費不足，請撥錢糧', req: 1 }, pacify: { icon: '撫', text: '新附之地，請速安撫', req: 1 }, garrison: { icon: '駐', text: '請派軍駐守此城', req: 1 },
  enemy: { icon: '敵', text: '敵軍主力在此！' }, attack: { icon: '攻', text: '我意取此城' }, defend: { icon: '守', text: '宜固守此地' }, bandit: { icon: '匪', text: '此城盜匪橫行', req: 1 },
  stop: { icon: '止', text: '暫停用兵，先養民力' }, agree: { icon: '可', text: '善，依卿所言' }, refuse: { icon: '否', text: '此議不妥' }, good: { icon: '賀', text: '有勞了！' },
};
export const GENERALS = ['陸景行', '韓照', '沈破雲', '謝長纓', '顧北辰', '秦霜', '霍青崖', '衛無咎', '裴定遠', '杜寒', '孟懸弓', '寧策', '薛重山', '鍾離烈', '岳清河', '白起雲', '高牧野', '葉驚鴻', '石敢', '林若虛'];
export const SCENARIOS = {
  tutorial: { name: '教學・初受遺詔', nations: ['jing', 'man'], desc: '10 城、1 個敵國。一步步學會兩個職位與雙璽合印。', limit: 24, time: '約 20 分鐘' },
  short: { name: '短局・三邊之爭', nations: ['jing', 'man', 'shuo'], desc: '16 城、2 個敵國。', limit: 28, time: '約 60–90 分鐘' },
  grand: { name: '大局・萬里山河', nations: ['jing', 'man', 'shuo', 'yan', 'yao', 'cang', 'lan', 'xuan', 'ling', 'xi'], desc: '10 國 60 城，擴張後的全地圖。', limit: 120, time: '約 5–8 小時，可隨時存檔' },
  standard: { name: '標準・九州歸一', nations: ['jing', 'man', 'shuo', 'yan', 'yao', 'cang', 'lan'], desc: '7 國 40 城，完整戰役。', limit: 80, time: '約 3–5 小時，可隨時存檔' },
};
export const DIFFICULTY = { easy: { name: '簡單', foe: 0.75, inc: 1.2 }, normal: { name: '普通', foe: 1, inc: 1 }, hard: { name: '困難', foe: 1.15, inc: 0.95 } };
export const PERSONA = { loyal: { name: '忠臣型', desc: '盡力配合你的方針與請求' }, cautious: { name: '保守型', desc: '重民生與守備，反對冒險' }, bold: { name: '激進型', desc: '主張擴軍征伐，常提議宣戰' } };
export const ENDINGS = {
  sheng: { name: '盛世明君', art: 'end_sheng', text: '四海歸一，路不拾遺。雙璽並置於太廟，史官只寫了八個字：「將相同心，天下大治。」' },
  wu: { name: '武功赫赫', art: 'end_wu', text: '鐵騎踏平九州，武璽之印遍及天下。百姓敬畏大將軍之名，文璽卻久未沾朱。' },
  fu: { name: '富國安民', art: 'end_fu', text: '列國不戰而服，使節絡繹於道。相國以錢糧與信義，織成一張無人願意掙脫的網。' },
  ba: { name: '霸業初成', art: 'end_ba', text: '天下一統，然瘡痍未平。幼主登高遠望，知道更長的路，還在後頭。' },
  capital: { name: '都城陷落', art: 'end_fail', text: '雍寧城破，雙璽墜入火海。靖國之名，止於此日。', fail: 1 },
  revolt: { name: '民變亡國', art: 'end_fail', text: '得土地而失人心。揭竿者眾，宮門自開。', fail: 1 },
  suspicion: { name: '君臣猜忌', art: 'end_fail', text: '讒言成獄，一杯毒酒賜下。雙璽自此只剩其一，國亦不國。', fail: 1 },
  time: { name: '天命已逝', art: 'end_fail', text: '期限已至，天下仍裂。新君長成，卻再無先王所託之人。', fail: 1 },
};
