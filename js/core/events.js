// 事件：cond 觸發條件、ctx 決定對象、a/b 兩個選項；aud 指定只通知其中一方
import { CITY, GENERALS, NATIONS } from './data.js';
import { HEROES } from './heroes.js';
const inOffice = s => (s.heroes ? [...s.heroes.chancellor, ...s.heroes.general] : []), away = s => (s.heroes ? Object.keys(HEROES).filter(k => !s.heroes.pool.includes(k) && !inOffice(s).includes(k)) : []);
const pick = (h, arr) => arr[Math.floor(h.rnd() * arr.length)];
const name = id => CITY[id].name;
const all = (h, k, v) => h.mine().forEach(c => h.mor(c, k, v));
// 選項花費：從說明文字讀「金 −N」「（國庫）糧 −N」，付不起的選項不能選（反饋 #53）
export const optCost = d => { const g = /(?:^|[；，、（])金 −(\d+)/.exec(d || ''), f = /(?:^|[；，、（])(?:國庫)?糧 −(\d+)/.exec(d || ''); return { gold: g ? +g[1] : 0, food: f ? +f[1] : 0 }; };
export const canPay = (s, d) => { const c = optCost(d); return s.gold >= c.gold && s.food >= c.food; };
const anyCity = h => { const l = h.mine(); return l.length ? { city: pick(h, l).id } : null; };

export const EVENTS = {
  // 聖誕活動（w: 0 不進隨機池；開局帶 xmas 時由 startCouncil 第二季送出一次，兩個選項都是賀禮）
  xmas: { title: '雪夜狐仙送禮', w: 0, ctx: () => ({}), text: (c, s) => s && s.turn % 4 !== 3 ? '夜裡，一隻戴著紅帽的白狐不知從哪座雪山趕來，肩上還沾著未化的雪，到宮門前放下一只繫著金繩的錦盒，便消失在燈影裡。盒中金帛糧券俱全，附箋寫著：「遠方正逢雪夜佳節，願二位同心。」' : '大雪封城的夜裡，一隻戴著紅帽的白狐踏雪來到宮門，放下一只繫著金繩的錦盒便消失在燈影裡。盒中金帛糧券俱全，附箋寫著：「瑞雪兆豐年，願二位同心。」',
    a: { t: '分贈百姓，共賀佳節', d: '各城溫飽 +6、歸心 +5', fx: (s, c, h) => { all(h, 'warm', 6); all(h, 'loyal', 5); } },
    b: { t: '收入國庫，以備來年', d: '金 +40，國庫糧 +30', fx: (s, c, h) => { h.gold(40); h.food(30); } } },
  // 聖誕活動第二件（第 16 版）：收過賀禮（s.xmas === 2）後第一個冬季，由 startCouncil 送出；兩個選項都划算
  xlantern: { title: '雪夜燈市', w: 0, ctx: () => ({}), text: () => '冬至過後連下三日大雪，都城百姓在雪中張燈結綵，坊間傳說那隻紅帽白狐也混在燈市裡。宮中來問：今夜，二位要往哪裡去？',
    a: { t: '開燈市，與民同樂', d: '金 −10；各城歸心 +6、安定 +4', fx: (s, c, h) => { h.gold(-10); all(h, 'loyal', 6); all(h, 'calm', 4); } },
    b: { t: '燈下犒軍，共守寒夜', d: '國庫糧 −10；各軍士氣 +10', fx: (s, c, h) => { h.food(-10); h.myArmies().forEach(a => a.morale = Math.min(100, a.morale + 10)); } } },
  drought: { title: '大旱', w: 10, cond: s => s.turn % 4 === 1 && s.turn > 2, ctx: (s, h) => { const l = h.mine().filter(c => c.water < 2); return l.length ? { city: pick(h, l).id } : null; },
    text: c => `${name(c.city)}一帶赤地千里，秋收恐怕減半。百姓聚於倉前，等朝廷一句話。`,
    a: { t: '開倉賑災', d: '國庫糧 −25；全國溫飽 +6、歸心 +4', fx: (s, c, h) => { h.food(-25); all(h, 'warm', 6); all(h, 'loyal', 4); s.cities[c.city].harvest *= 0.75; } },
    b: { t: '糧草先供前線', d: '該城溫飽 −25，全國溫飽 −6、歸心 −5', fx: (s, c, h) => { h.mor(s.cities[c.city], 'warm', -25); all(h, 'warm', -6); all(h, 'loyal', -5); s.cities[c.city].harvest *= 0.6; } } },
  flood: { title: '河水暴漲', w: 6, cond: s => s.turn % 4 === 1, ctx: (s, h) => { const l = h.mine().filter(c => CITY[c.id].terrain === 'water' || c.water > 0); return l.length ? { city: pick(h, l).id } : null; },
    text: c => `${name(c.city)}堤防告急。調軍民搶修，或任其淹沒下游。`,
    a: { t: '軍民合力搶修', d: '金 −20；駐軍士氣 −5；該城安定 +10、水利 +1', fx: (s, c, h) => { h.gold(-20); const x = s.cities[c.city]; h.mor(x, 'calm', 10); x.water = Math.min(3, x.water + 1); h.armiesAt(c.city).forEach(a => a.morale = Math.max(5, a.morale - 5)); } },
    b: { t: '遷民避水', d: '該城農田 −1，人口 −10%', fx: (s, c) => { const x = s.cities[c.city]; x.farm = Math.max(0, x.farm - 1); x.pop = Math.round(x.pop * 0.9); } } },
  locust: { title: '蝗災', w: 5, cond: s => s.turn % 4 === 1 && s.turn > 4, ctx: () => ({}), text: () => '飛蝗蔽日，諸郡請命。將士可助農捕蝗，但操練便要停下。',
    a: { t: '令將士助農', d: '各軍士氣 −6；保住收成，歸心 +3', fx: (s, c, h) => { h.myArmies().forEach(a => a.morale = Math.max(5, a.morale - 6)); all(h, 'loyal', 3); } },
    b: { t: '各安其職', d: '今年各城收成 −20%', fx: (s, c, h) => h.mine().forEach(x => x.harvest *= 0.8) } },
  harvest: { title: '五穀豐登', w: 7, cond: s => s.turn % 4 === 2, ctx: () => ({}), text: () => '今秋大熟，倉廩將滿。多出來的糧，是藏於民，還是藏於國？',
    a: { t: '藏富於民', d: '各城溫飽 +8、歸心 +2', fx: (s, c, h) => { all(h, 'warm', 8); all(h, 'loyal', 2); } }, b: { t: '和糴入庫', d: '金 −10，國庫糧 +45', fx: (s, c, h) => { h.gold(-10); h.food(45); } } },
  refugees: { title: '流民叩關', w: 9, cond: () => true, ctx: (s, h) => anyCity(h), text: (c, s) => (s && Object.values(s.nations || {}).some(N => N.status === 'war') ? `戰火之下，數千流民抵達${name(c.city)}城下，扶老攜幼。` : `鄰境歲饑，數千流民抵達${name(c.city)}城下，扶老攜幼。`),
    a: { t: '開門收容', d: '糧 −12；該城人口 +10（千），治安 −10，歸心 +6', fx: (s, c, h) => { h.food(-12); const x = s.cities[c.city]; x.pop += 10; x.order = Math.max(0, x.order - 10); h.mor(x, 'loyal', 6); } },
    b: { t: '擇壯丁入伍', d: '最近的軍隊 +4 千步兵；該城歸心 −8', fx: (s, c, h) => { const a = h.nearest(c.city); if (a) a.units.inf = (a.units.inf || 0) + 4; h.mor(s.cities[c.city], 'loyal', -8); } } },
  talent: { title: '名將來投', w: 7, cond: s => s.prestige >= 25, ctx: (s, h) => { const used = new Set([...Object.values(s.armies).map(a => a.name), ...(s.captives || []).map(x => x.who)]), l = GENERALS.filter(g => !used.has(g)); return l.length ? { who: pick(h, l) } : null; }, text: c => `${c.who}單騎來奔，自言曾為敵國上將。朝中有人說，此人目光太亮。`,
    a: { t: '委以重任', d: '一支軍隊換由良將統領（能力 5）；有叛變風險', fx: (s, c, h) => { const a = h.myArmies().sort((x, y) => x.skill - y.skill)[0]; if (a) { a.name = c.who; a.skill = 5; a.risky = true; } } },
    b: { t: '厚禮婉拒', d: '金 −10，威望 +4', fx: (s, c, h) => { h.gold(-10); h.pres(4); } } },
  granary: { title: '敵糧所在', w: 8, cond: (s, h) => h.atWar().length > 0, ctx: (s, h) => ({ nation: pick(h, h.atWar()) }), text: (c, s) => `商人密報：${NATIONS[c.nation].name}軍囤糧之處，守備空虛。`,
    a: { t: '輕騎奇襲', d: '將軍出兵：我軍一部損失 1 千；敵國各軍士氣 −20', fx: (s, c, h) => { const a = h.myArmies().sort((x, y) => (y.units.cav || 0) - (x.units.cav || 0))[0]; if (a) { const k = Object.keys(a.units).find(k => a.units[k] > 1); if (k) a.units[k]--; } h.armiesOf(c.nation).forEach(a => a.morale = Math.max(10, a.morale - 20)); h.pres(3); } },
    b: { t: '轉賣給第三國', d: '金 +35', fx: (s, c, h) => h.gold(35) } },
  petition: { title: '降城請願', w: 14, cond: (s, h) => h.mine().some(c => c.occupied), ctx: (s, h) => ({ city: pick(h, h.mine().filter(c => c.occupied)).id }), text: c => `${name(c.city)}父老跪於道旁，請免賦稅三年，以養瘡痍。`,
    a: { t: '減免三年賦稅', d: '該城 12 季免稅；歸心 +20、溫飽 +10', fx: (s, c, h) => { const x = s.cities[c.city]; x.exempt = 12; h.mor(x, 'loyal', 20); h.mor(x, 'warm', 10); } },
    b: { t: '照常徵收', d: '金 +8；該城歸心 −10', fx: (s, c, h) => { h.gold(8); h.mor(s.cities[c.city], 'loyal', -10); } } },
  merchants: { title: '胡商入境', w: 7, cond: () => true, ctx: () => ({}), text: () => '遠方商隊攜良馬與奇貨而來，願與朝廷做一筆大買賣。',
    a: { t: '購入良馬', d: '金 −25；一支軍隊 +5 千騎兵', fx: (s, c, h) => { h.gold(-25); const a = h.myArmies().sort((x, y) => (y.units.cav || 0) - (x.units.cav || 0))[0]; if (a) a.units.cav = (a.units.cav || 0) + 5; } },
    b: { t: '開市抽稅', d: '金 +22', fx: (s, c, h) => h.gold(22) } },
  plague: { title: '時疫流行', w: 5, cond: s => s.turn > 5, ctx: (s, h) => anyCity(h), text: c => `${name(c.city)}疫氣漸起，軍營與坊市相鄰，再遲便難收拾。`,
    a: { t: '封坊施藥', d: '金 −25；該城溫飽 +5、安定 +5', fx: (s, c, h) => { h.gold(-25); const x = s.cities[c.city]; h.mor(x, 'warm', 5); h.mor(x, 'calm', 5); } },
    b: { t: '聽天由命', d: '該城人口 −12%，駐軍 −10%，安定 −12', fx: (s, c, h) => { const x = s.cities[c.city]; x.pop = Math.round(x.pop * 0.88); h.mor(x, 'calm', -12); h.armiesAt(c.city).forEach(a => h.lose(a, 0.1)); } } },
  deserters: { title: '逃卒成群', w: 6, cond: (s, h) => h.myArmies().some(a => a.morale < 55), ctx: () => ({}), text: () => '營中逃卒被擒數十人。軍法當斬，然而他們說，家中田地無人耕種。',
    a: { t: '赦其還鄉', d: '各軍士氣 −3；歸心 +5、溫飽 +2', fx: (s, c, h) => { h.myArmies().forEach(a => a.morale = Math.max(5, a.morale - 3)); all(h, 'loyal', 5); all(h, 'warm', 2); } },
    b: { t: '斬以徇眾', d: '各軍士氣 +8；歸心 −5', fx: (s, c, h) => { h.myArmies().forEach(a => a.morale = Math.min(100, a.morale + 8)); all(h, 'loyal', -5); } } },
  heir: { title: '幼主問政', w: 5, cond: () => true, ctx: () => ({}), text: () => '幼主問：「朕的天下，是打下來的，還是養出來的？」兩位重臣對視一眼。',
    a: { t: '「養出來的。」', d: '全國歸心 +3，威望 −2', fx: (s, c, h) => { all(h, 'loyal', 3); h.pres(-2); } }, b: { t: '「打下來的。」', d: '各軍士氣 +8', fx: (s, c, h) => h.myArmies().forEach(a => a.morale = Math.min(100, a.morale + 8)) } },
  // ── 群英 ──
  debate: { title: '群英廷辯', w: 6, cond: s => !!s.heroes?.chancellor.length && !!s.heroes.general.length, ctx: (s, h) => (s.heroes?.chancellor.length && s.heroes.general.length ? { wen: pick(h, s.heroes.chancellor), wu: pick(h, s.heroes.general) } : null),
    text: c => `${HEROES[c.wen].name}請減戍卒以省錢糧，${HEROES[c.wu].name}拍案而起：「兵可百年不用，不可一日無備！」滿朝看向兩位重臣。`,
    a: { t: '從文臣之議', d: '金 +25；各軍士氣 −4', fx: (s, c, h) => { h.gold(25); h.myArmies().forEach(a => a.morale = Math.max(5, a.morale - 4)); } }, b: { t: '從武將之議', d: '各軍士氣 +6；金 −15', fx: (s, c, h) => { h.gold(-15); h.myArmies().forEach(a => a.morale = Math.min(100, a.morale + 6)); } } },
  poach: { title: '重金禮聘', w: 5, cond: (s, h) => inOffice(s).length > 0 && h.atWar().length > 0, ctx: (s, h) => (inOffice(s).length && h.atWar().length ? { hero: pick(h, inOffice(s)), nation: pick(h, h.atWar()) } : null),
    text: (c, s) => `${NATIONS[c.nation].name}國遣人夜訪${HEROES[c.hero].name}，許以三倍俸祿。${HEROES[c.hero].name}未應，卻也未逐客。`,
    a: { t: '加俸厚賜，以國士待之', d: '金 −20；威望 +2', fx: (s, c, h) => { h.gold(-20); h.pres(2); } }, b: { t: '去留隨意', d: '半數機會掛冠而去（日後或許再來）', fx: (s, c, h) => { if (h.rnd() < 0.5 && s.heroes) { for (const r of ['chancellor', 'general']) s.heroes[r] = s.heroes[r].filter(k => k !== c.hero); h.log(`${HEROES[c.hero].name}掛冠而去。`); } } } },
  recommend: { title: '名士薦賢', w: 6, cond: s => inOffice(s).length > 0 && away(s).length > 0, ctx: (s, h) => (inOffice(s).length && away(s).length ? { by: pick(h, inOffice(s)), hero: pick(h, away(s)) } : null),
    text: c => `${HEROES[c.by].name}進言：「${HEROES[c.hero].title}${HEROES[c.hero].name}，才十倍於臣，今隱於野。若備禮往聘，必肯出山。」`,
    a: { t: '備禮往聘', d: '金 −15；此人即來都城，可再延攬', fx: (s, c, h) => { h.gold(-15); if (s.heroes && away(s).includes(c.hero)) s.heroes.pool.push(c.hero); } }, b: { t: '容後再議', d: '無事發生', fx: () => {} } },
  // ── 第 16 版 ──
  exam: { title: '開科取士', w: 6, cond: s => s.turn > 3, ctx: () => ({}), text: () => '禮部奏請開科取士：天下寒門讀書人都盼著這一天。將門舊族卻說，打天下靠的是刀，不是筆。',
    a: { t: '廣開科場，不問出身', d: '金 −20；全國歸心 +4，威望 +3', fx: (s, c, h) => { h.gold(-20); all(h, 'loyal', 4); h.pres(3); } },
    b: { t: '只取將門子弟', d: '各軍士氣 +5；全國歸心 −3', fx: (s, c, h) => { h.myArmies().forEach(a => a.morale = Math.min(100, a.morale + 5)); all(h, 'loyal', -3); } } },
  rhyme: { title: '童謠四起', w: 6, cond: s => s.suspicion >= 20, ctx: () => ({}), text: () => '市井小兒拍手唱道：「東一璽，西一璽，兩璽相爭幼主啼。」不知是誰教的，三日之內傳遍都城。',
    a: { t: '兩位重臣同遊市井', d: '金 −10；猜忌 −8', fx: (s, c, h) => { h.gold(-10); h.susp(-8); } },
    b: { t: '查拿造謠之人', d: '猜忌 −3；全國安定 +4、歸心 −4', fx: (s, c, h) => { h.susp(-3); all(h, 'calm', 4); all(h, 'loyal', -4); } } },
  comet: { title: '彗星見於西方', w: 4, cond: s => s.turn > 4, ctx: () => ({}), text: () => '欽天監急報：彗星見於西方，其尾如帚，連夜不去。民間議論紛紛，說是天象示警。',
    a: { t: '下詔罪己，大赦天下', d: '威望 −3；全國歸心 +5、安定 +3', fx: (s, c, h) => { h.pres(-3); all(h, 'loyal', 5); all(h, 'calm', 3); } },
    b: { t: '宣稱敵國將亡之兆', d: '各軍士氣 +8，威望 +2；全國安定 −4', fx: (s, c, h) => { h.myArmies().forEach(a => a.morale = Math.min(100, a.morale + 8)); h.pres(2); all(h, 'calm', -4); } } },
  // ── 第 38 版 ──
  blizzard: { title: '大雪封路', w: 6, cond: s => s.turn % 4 === 3 && s.turn > 3, ctx: () => ({}), text: () => '入冬以來連下七日大雪，驛道斷絕，屋舍多有壓塌。郡縣請開倉發炭；兵部卻說，路不通，糧就到不了邊關。',
    a: { t: '開倉發炭，賑濟寒戶', d: '金 −15、糧 −10；全國溫飽 +6、歸心 +4', fx: (s, c, h) => { h.gold(-15); h.food(-10); all(h, 'warm', 6); all(h, 'loyal', 4); } },
    b: { t: '令將士掃雪通路', d: '各軍士氣 −4；全國安定 +5，威望 +2', fx: (s, c, h) => { h.myArmies().forEach(a => a.morale = Math.max(5, a.morale - 4)); all(h, 'calm', 5); h.pres(2); } } },
  salt: { title: '鹽商請引', w: 6, cond: s => s.turn > 2, ctx: () => ({}), text: () => '幾家大鹽商聯名上書：願先繳一筆重金，換取專賣鹽引。戶部算過，國庫立時充盈；只是往後鹽價，就由他們說了算。',
    a: { t: '發給鹽引', d: '金 +35；全國溫飽 −4、歸心 −2', fx: (s, c, h) => { h.gold(35); all(h, 'warm', -4); all(h, 'loyal', -2); } },
    b: { t: '官鹽平價，不許專賣', d: '金 −10；全國溫飽 +4、歸心 +3', fx: (s, c, h) => { h.gold(-10); all(h, 'warm', 4); all(h, 'loyal', 3); } } },
  hunt: { title: '幼主秋狩', w: 5, cond: s => s.turn % 4 === 2 && s.turn > 1, ctx: () => ({}), text: () => '秋高馬肥，幼主想出城圍獵，看一看他的將士。太傅說天子年幼，不宜輕出；大營裡卻早已有人擦亮了弓。',
    a: { t: '大閱三軍，陪駕圍獵', d: '金 −15；各軍士氣 +8，威望 +3', fx: (s, c, h) => { h.gold(-15); h.myArmies().forEach(a => a.morale = Math.min(100, a.morale + 8)); h.pres(3); } },
    b: { t: '從太傅之議，留宮讀書', d: '全國歸心 +3；各軍士氣 −2', fx: (s, c, h) => { all(h, 'loyal', 3); h.myArmies().forEach(a => a.morale = Math.max(5, a.morale - 2)); } } },
  peace: { title: '敵國求和', w: 0, text: (c, s) => `${NATIONS[c.nation].name}國遣使求和，願送公主和親，獻金 40。`,
    a: { t: '接受和親', d: '停戰 8 季，關係 +25，金 +40', fx: (s, c, h) => { h.truce(c.nation, 8); h.rel(c.nation, 25); h.gold(40); } },
    b: { t: '拒絕，乘勝追擊', d: '戰爭繼續；各軍士氣 +6，該國關係 −10', fx: (s, c, h) => { h.rel(c.nation, -10); h.myArmies().forEach(a => a.morale = Math.min(100, a.morale + 6)); } } },
  slander: { title: '讒言入耳', w: 0, text: () => '近侍日夜在幼主耳邊低語：「兩位重臣，各有私兵。」幼主已三日不臨朝。',
    a: { t: '同赴宮中請罪', d: '威望 −8；猜忌 −15', fx: (s, c, h) => { h.pres(-8); h.susp(-15); } }, b: { t: '各自上表自辯', d: '金 −20；猜忌 −4，全國安定 −4', fx: (s, c, h) => { h.gold(-20); h.susp(-4); all(h, 'calm', -4); } } },
  traitor: { title: '奸臣當道', w: 0, text: () => '中常侍矯詔，截留軍餉、私賣官爵。朝堂上無人敢言。',
    a: { t: '雙璽聯名誅之', d: '猜忌 −25；金 −30；全國安定 −5', fx: (s, c, h) => { h.susp(-25); h.gold(-30); all(h, 'calm', -5); } },
    b: { t: '虛與委蛇', d: '金 −60、糧 −30；各軍士氣 −12；全國歸心 −8', fx: (s, c, h) => { h.gold(-60); h.food(-30); h.myArmies().forEach(a => a.morale = Math.max(5, a.morale - 12)); all(h, 'loyal', -8); } } },
  // ── 密報：只有一方知道 ──
  spy: { title: '密報：太守通敵', aud: 'chancellor', w: 8, cond: (s, h) => h.atWar().length > 0, ctx: (s, h) => { const l = h.mine().filter(c => c.id !== s.capital); return l.length ? { city: pick(h, l).id } : null; },
    text: c => `門客密報：${name(c.city)}太守與敵國書信往來，約定冬前獻城。此事將軍尚不知情。`,
    a: { t: '密捕太守', d: '該城安定 −8，歸心 −5；除去隱患', fx: (s, c, h) => { h.mor(s.cities[c.city], 'calm', -8); h.mor(s.cities[c.city], 'loyal', -5); } },
    b: { t: '將計就計', d: '六成機會重創敵軍士氣；失敗則該城城防 −2、將軍起疑（猜忌 +8）', fx: (s, c, h) => { if (h.rnd() < 0.6) { h.atWar().forEach(n => h.armiesOf(n).forEach(a => a.morale = Math.max(10, a.morale - 18))); h.log('將計就計成功，敵軍中伏，士氣大落。', 'both'); } else { s.cities[c.city].wall = Math.max(0, s.cities[c.city].wall - 2); h.susp(8); h.log(`${name(c.city)}太守獻圖於敵，城防受損。大將軍事後才得知此事。`, 'both'); } } },
    share: '告知大將軍，共同處置（猜忌 −4，並除去隱患）', sfx: (s, c, h) => { h.susp(-4); h.mor(s.cities[c.city], 'calm', -3); } },
  embezzle: { title: '密報：倉吏虧空', aud: 'chancellor', w: 6, cond: s => s.turn > 2, ctx: () => ({}), text: () => '查帳發現軍糧短少，牽涉到大將軍的舊部。',
    a: { t: '依法嚴辦', d: '糧 +20；猜忌 +5', fx: (s, c, h) => { h.food(20); h.susp(5); } }, b: { t: '按下不表', d: '糧 −10', fx: (s, c, h) => h.food(-10) },
    share: '私下告知大將軍，由他清理門戶（糧 +15，猜忌 −3）', sfx: (s, c, h) => { h.food(15); h.susp(-3); } },
  bribe: { title: '密報：敵使夜訪', aud: 'general', w: 7, cond: (s, h) => h.atWar().length > 0, ctx: (s, h) => ({ nation: pick(h, h.atWar()) }), text: (c, s) => `${NATIONS[c.nation].name}國密使夜入大營，奉上黃金，只求你緩兵一季。`,
    a: { t: '收下充作軍餉', d: '金 +40；若事洩（四成），猜忌 +14', fx: (s, c, h) => { h.gold(40); if (h.rnd() < 0.4) { h.susp(14); h.log('大將軍私會敵使一事傳入宮中，朝野譁然。', 'both'); } } },
    b: { t: '斬使祭旗', d: '各軍士氣 +8；該國關係 −15', fx: (s, c, h) => { h.myArmies().forEach(a => a.morale = Math.min(100, a.morale + 8)); h.rel(c.nation, -15); } },
    share: '縛使送交相國審問（敵軍動向盡知，猜忌 −5）', sfx: (s, c, h) => { h.susp(-5); h.reveal(c.nation); } },
  mutiny: { title: '密報：軍中怨言', aud: 'general', w: 6, cond: (s, h) => h.myArmies().length > 1, ctx: (s, h) => ({ army: pick(h, h.myArmies()).id }), text: (c, s) => `${s.armies[c.army]?.name || '某將'}部下抱怨糧餉遲發，罵的是相國。`,
    a: { t: '自掏軍資安撫', d: '金 −15；該軍士氣 +12', fx: (s, c, h) => { h.gold(-15); const a = s.armies[c.army]; if (a) a.morale = Math.min(100, a.morale + 12); } },
    b: { t: '放任他們去罵', d: '該軍士氣 +4；猜忌 +6', fx: (s, c, h) => { const a = s.armies[c.army]; if (a) a.morale = Math.min(100, a.morale + 4); h.susp(6); } },
    share: '請相國親臨勞軍（糧 −8，該軍士氣 +15，猜忌 −4）', sfx: (s, c, h) => { h.food(-8); h.susp(-4); const a = s.armies[c.army]; if (a) a.morale = Math.min(100, a.morale + 15); } },
};
// 伺服器端聖誕賀禮判斷（反饋 #28）：Fly 上只在活動期才轉 xmas。玩家當地 12/20 00:00–12/26 23:59 換算成 UTC 約 12/19 10:00–12/27 12:00（UTC+14 到 UTC-12）
export function xmasServerOk(t = Date.now(), live = true) {
  if (!live) return true; const d = new Date(t), m = d.getUTCMonth(), day = d.getUTCDate(), h = d.getUTCHours();
  return m === 11 && ((day === 19 && h >= 10) || (day >= 20 && day <= 26) || (day === 27 && h < 12));
}
