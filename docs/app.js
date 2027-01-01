const TEAM_SIZE = 6;

const CAPABILITIES = [
  { key: "opener", label: "🚀 開場先手/護盤", weight: 14, desc: "戰鬥開始技能4搶先壓制或保隊" },
  { key: "cc_immunity", label: "🛡️ 全隊免控/減傷", weight: 16, desc: "金剛不壞 / 鐵塊 / 沙漠的保護 / 狂暴化" },
  { key: "energy_engine", label: "⚡ 元氣循環引擎", weight: 14, desc: "咆哮 / 鬥魂 / 喜悅 / 全隊回元氣" },
  { key: "combo_engine", label: "🔄 全隊連擊加速", weight: 12, desc: "連擊100%(不可無效化)加速普攻技3" },
  { key: "energy_denial", label: "🔋 斷氣壓制", weight: 12, desc: "乾旱 / 元氣耗盡 / 降元氣 / 徵收" },
  { key: "anti_shield", label: "🔨 破盾破守護", weight: 10, desc: "粉碎鎧甲 / 崩壞 / 封鎖" },
  { key: "anti_revive", label: "💀 反復活(湮滅)", weight: 12, desc: "專剋法老的近衛隊與不死復活" },
  { key: "anti_evasion", label: "🎯 反迴避/清增益", weight: 10, desc: "封鎖 / 破裂 / 詛咒(持續無效化) / 遲緩壓制迴避流" },
];

const META_THREATS = [
  {
    id: "threat_cleopatra",
    label: "克利奧帕特拉（法老近衛隊＋乾旱）",
    counterCheck: (h) => h.capabilities.anti_revive || h.provides.includes("金剛不壞") || h.capabilities.combo_engine,
    advice: "優先帶「張飛（湮滅）」直接消除法老的近衛隊與提供金剛不壞免疫乾旱，再配「孟獲／杜預」全隊連擊快速打掉 12 次沙漠的保護。",
  },
  {
    id: "threat_xiahou_yuan",
    label: "夏侯淵（開場斷氣＋過載麻痺）",
    counterCheck: (h) => h.provides.includes("金剛不壞") || h.provides.includes("鐵塊") || h.provides.includes("沙漠的保護") || h.id === "zhang_liao_subjugator",
    advice: "需要高幸運搶先開出「金剛不壞（張飛）」、「鐵塊（孫堅）」或「沙漠的保護（克利奧帕特拉）」來防過載麻痺，或用「劉備／王昭君」穿透減傷 100% 扛傷。",
  },
  {
    id: "threat_caocao",
    label: "曹操（開場鴆名內鬨＋瓦解）",
    counterCheck: (h) => h.provides.includes("金剛不壞") || h.capabilities.anti_pierce || h.provides.includes("乾旱"),
    advice: "鴆名無法淨化，需靠「張飛（金剛不壞＋擾亂）」免疫異常並吸火，搭配「劉備／王昭君」抗穿透與「克利奧帕特拉」鎖住曹操後續元氣。",
  },
  {
    id: "threat_shields",
    label: "王昭君／張良（無敵＋守護＋治療）",
    counterCheck: (h) => h.capabilities.anti_shield || h.id === "dong_zhuo" || h.id === "liu_bei",
    advice: "帶「董卓（技2專抓無敵/守護觸發崩壞＋徵收）」、「劉備（封鎖解除並禁止增益）」或「姜維／虞姬／霸王呂布（新版粉碎鎧甲拆防護膜與守護）」。",
  },
  {
    id: "threat_evasion",
    label: "高迴避／疾風流（姜維／夏侯淵／伏羲）",
    counterCheck: (h) => h.capabilities.anti_evasion || h.provides.includes("封鎖") || h.provides.includes("破裂") || h.provides.includes("詛咒"),
    advice: "首選「劉備（封鎖：禁止迴避並解除/免疫增益）」；沒有劉備時可用「貂蟬（開場 8 秒破裂，每秒自動無效化扒除 100% 迴避與無敵）」或「李牧（開場 3.6 秒詛咒持續無效化＋降氣 90%）」或「伏羲（遲緩解疾風）」。",
  },
  {
    id: "threat_disarm",
    label: "張飛／孫堅／杜預（解除武裝＋粉碎鎧甲）",
    counterCheck: (h) => h.id === "zhang_liang" || h.provides.includes("金剛不壞") || h.provides.includes("狂暴化"),
    advice: "「張良（技3星星之歌）」看到我方中解除武裝／粉碎鎧甲／粉碎武器會直接觸發全隊 5~6 秒無敵＋元氣 +50%，是極佳反制位！",
  },
];

// Skill-to-skill counter rules evaluated automatically across all heroes
const SKILL_COUNTER_RULES = [
  {
    id: "punish_energy",
    reason: "條件抓元氣恢復/增氣",
    sourceMatch: (s) => /元氣恢復|獲得元氣增加/.test(s.trigger || ""),
    targetMatch: (s) => /元氣恢復|獲得元氣|元氣獲取|咆哮|鬥魂|喜悅/.test(s.description || ""),
  },
  {
    id: "annihilate_revive",
    reason: "湮滅消除死亡復活",
    sourceMatch: (s) => /湮滅/.test(s.description || ""),
    targetMatch: (s) => /法老的近衛隊|降臨|不死|亡靈/.test(s.description || ""),
  },
  {
    id: "punish_shield_invincible",
    reason: "抓守護/無敵＋崩壞徵收",
    sourceMatch: (s) => /防護膜|守護|無敵/.test(s.trigger || ""),
    targetMatch: (s) =>
      /防護膜|守護|無敵/.test(s.description || "") &&
      !/移除防護膜|解除防護膜|可移除防護膜/.test(s.description || ""),
  },
  {
    id: "break_shield",
    reason: "拆防護膜/守護（解除武裝含粉碎鎧甲且可穿無敵）",
    sourceMatch: (s) => !/防護膜|守護|無敵/.test(s.trigger || "") && /崩壞|粉碎鎧甲|解除武裝/.test(s.description || ""),
    targetMatch: (s) =>
      /防護膜|守護/.test(s.description || "") &&
      !/移除防護膜|解除防護膜|可移除防護膜/.test(s.description || ""),
  },
  {
    id: "disarm_through_invincible",
    reason: "解除武裝可無視無敵施加粉碎武器/鎧甲",
    sourceMatch: (s) => /解除武裝/.test(s.description || ""),
    targetMatch: (s) => /無敵/.test(s.description || "") && !/穿無敵|無視無敵/.test(s.description || ""),
  },
  {
    id: "seal_evasion_buffs",
    reason: "封鎖禁迴避/清增益",
    sourceMatch: (s) => /封鎖/.test(s.description || ""),
    targetMatch: (s) =>
      /迴避|疾風|鬥魂|無敵|守護|狂暴化/.test(s.description || "") &&
      !/移除防護膜|解除防護膜|可移除防護膜|解除敵方疾風/.test(s.description || ""),
  },
  {
    id: "slow_haste",
    reason: "遲緩解除疾風",
    sourceMatch: (s) => /遲緩/.test(s.description || ""),
    targetMatch: (s) =>
      /疾風/.test(s.description || "") && !/解除敵方疾風/.test(s.description || ""),
  },
  {
    id: "counter_disarm_shatter",
    reason: "反制解除武裝/粉碎類觸發全隊無敵",
    sourceMatch: (s) => /我軍受到.*(解除武裝|粉碎鎧甲|粉碎武器)/.test(s.trigger || ""),
    targetMatch: (s) => /解除武裝|粉碎鎧甲|粉碎武器/.test(s.description || ""),
  },
  {
    id: "drought_lock_energy",
    reason: "乾旱鎖死元氣上限50%",
    sourceMatch: (s) => !/元氣恢復/.test(s.trigger || "") && /乾旱/.test(s.description || ""),
    targetMatch: (s) => /元氣恢復|獲得元氣|元氣獲取|咆哮|鬥魂|喜悅/.test(s.description || ""),
  },
  {
    id: "abyss_break_hegemony",
    reason: "深淵免疫並壓制霸氣/淨化",
    sourceMatch: (s) => /深淵/.test(s.description || ""),
    targetMatch: (s) => /霸氣|淨化/.test(s.description || "") && !/免疫霸氣|無法透過淨化|不可淨化/.test(s.description || ""),
  },
  {
    id: "counter_speed_freeze_trigger",
    reason: "受改攻速/冰凍反觸發治癒無敵與增氣",
    sourceMatch: (s) => /我軍受到.*(更改攻速|冰凍)/.test(s.trigger || ""),
    targetMatch: (s) => /減少攻速|降攻速|口渴|精疲力竭|遲緩|冰玉|冷凍/.test(s.description || ""),
  },
  {
    id: "punish_atk_spd",
    reason: "條件抓攻/速增益上粉碎武器",
    sourceMatch: (s) => /攻擊力\/攻速增加|攻擊力增加/.test(s.trigger || ""),
    targetMatch: (s) => /狂暴化|狂奔|咆哮|喜悅|攻擊力提升|攻速/.test(s.description || ""),
  },
  {
    id: "reflect_cc",
    reason: "幻計/逆流反射控場異常",
    sourceMatch: (s) => /幻計|逆流/.test(s.description || ""),
    targetMatch: (s) => /昏厥|混沌|寂靜|沉默|恐慌|恐怖|麻痺|過載|冰玉|嗜睡|遲緩|懸掛/.test(s.description || ""),
  },
  {
    id: "mutation_break_backflow",
    reason: "異變解除並免疫逆流/懸掛",
    sourceMatch: (s) => /異變/.test(s.description || ""),
    targetMatch: (s) => /逆流|懸掛/.test(s.description || ""),
  },
  {
    id: "continuous_dispel_buffs",
    reason: "持續無效化(破裂/詛咒)扒除迴避與無敵",
    sourceMatch: (s) => /破裂|詛咒/.test(s.description || ""),
    targetMatch: (s) =>
      /提升迴避|迴避\s*100%|迴避\s*200%|無敵|疾風|激勵/.test(s.description || "") &&
      !/解除敵方疾風|無法透過無效化|穿無敵|無視無敵/.test(s.description || ""),
  },
  {
    id: "immortality_anti_heal",
    reason: "不朽將敵方治癒轉為傷害",
    sourceMatch: (s) => /不朽/.test(s.description || ""),
    targetMatch: (s) => /治癒|恢復/.test(s.description || "") && !/元氣恢復|治癒減少/.test(s.description || ""),
  },
  {
    id: "dot_bypass_endurance",
    reason: "持續傷害無視忍耐分攤",
    sourceMatch: (s) => /猛毒|聖炎|瓦解|雷擊|極雷|侵蝕|魅惑/.test(s.description || ""),
    targetMatch: (s) => /忍耐/.test(s.description || ""),
  },
  {
    id: "indestructible_cc",
    reason: "金剛不壞免疫高階異常",
    sourceMatch: (s) => /金剛不壞/.test(s.description || ""),
    targetMatch: (s) => /鴆名|乾旱|口渴|過載|猛毒|瓦解|昏厥|混沌/.test(s.description || ""),
  },
  {
    id: "anti_pierce_aoe",
    reason: "100%抗穿透扛全體穿透",
    sourceMatch: (s) => /穿透傷害減少100%/.test(s.description || ""),
    targetMatch: (s) => /全體.*穿透傷害/.test(s.description || ""),
  },
  {
    id: "poison_vs_tank",
    reason: "猛毒比例傷＋麻痺打前排坦",
    sourceMatch: (s) => /猛毒/.test(s.description || ""),
    targetMatch: (s) => /鐵塊|擾亂|防護膜|守護/.test(s.description || ""),
  },
];

const TIER_RANK = { T0: 0, T1: 1, T2: 2 };
const ROSTER_STORAGE_KEY = "tk_utils_roster_v1";
const VS_MY_STORAGE_KEY = "tk_utils_vs_my_v1";
const ACTIVE_ACCOUNT_STORAGE_KEY = "tk_utils_active_account_v1";
const VS_QW_MODE_STORAGE_KEY = "tk_utils_qw_mode_v1";
const THEME_STORAGE_KEY = "tk_utils_theme_v1";

const SPECIAL_BREAKER_EFFECTS = new Set([
  "詛咒",
  "破裂",
  "封鎖",
  "深淵",
  "異變",
  "解除武裝",
  "湮滅",
  "乾旱",
  "妄想",
  "不朽",
  "徵收",
  "崩壞",
  "粉碎鎧甲",
  "粉碎武器",
  "無效化",
]);

function getEffectToneClass(effectName) {
  if (!effectName) return "";
  if (SPECIAL_BREAKER_EFFECTS.has(effectName)) return "eff-special";
  const eff = state.effectMap.get(effectName);
  if (!eff) {
    if (/無敵|金剛|鐵塊|連擊|穿透傷害減少|霸氣|逆流|忍耐|疾風|恩寵|守護|防護膜|激勵/.test(effectName)) return "eff-buff";
    if (/昏厥|麻痺|沉默|寂靜|混沌|嗜睡|恐慌|恐怖|擊倒|凍結/.test(effectName)) return "eff-cc";
    return "eff-debuff";
  }
  if (eff.type === "special") return "eff-special";
  if (eff.type === "buff") return "eff-buff";
  if (eff.type === "cc") return "eff-cc";
  return "eff-debuff";
}

function isOpenerSkill(skill) {
  return Boolean(skill && (skill.slot === 4 || /戰鬥開始|每波/.test(skill.trigger || "")));
}

function syncThemeUI() {
  const isLight = document.documentElement.dataset.theme === "light";
  const btn = document.getElementById("theme-toggle-btn");
  if (btn) {
    btn.textContent = isLight ? "🌙 深色模式" : "☀️ 亮色模式";
    btn.classList.toggle("active", isLight);
  }
}

function toggleTheme() {
  const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch (_) {
    // ignore
  }
  syncThemeUI();
}

const ACCOUNT_PROFILES = [
  {
    id: "long_zhi_qi",
    label: "🐉 龍之旗",
    title: "本尊：龍之旗（預設主力陣容與武將庫）",
    defaultMyIds: ["sun_jian", "zhang_fei", "li_mu", "du_yu", "sun_quan", "wang_zhaojun"],
    defaultOwnedIds: null, // uses DEFAULT_OWNED_IDS
    defaultStarredIds: null, // uses DEFAULT_STARRED_IDS
  },
  {
    id: "shi_guang",
    label: "⏳ 時光一如继往",
    title: "小號：時光一如继往（獨立我方 6 人與武將庫存檔）",
    defaultMyIds: ["guan_yu_god", "lu_bu_overlord", "du_yu", "meng_huo", "xi_shi", "zhou_yu"],
    defaultOwnedIds: ["guan_yu_god", "lu_bu_overlord", "du_yu", "meng_huo", "xi_shi", "zhou_yu"],
    defaultStarredIds: ["xi_shi", "zhou_yu", "du_yu", "meng_huo"],
  },
  {
    id: "account_3",
    label: "🎮 帳號 3",
    title: "自訂第三組帳號（獨立我方 6 人與武將庫存檔）",
    defaultMyIds: [],
    defaultOwnedIds: [],
    defaultStarredIds: [],
  },
];

const PERK_TIERS = [
  { key: "low", label: "🟣紫星<80", title: "低特典(<80)｜多紫星/橘星或紫符為主", delta: 14 },
  { key: "mid", label: "🟠紅紫混", title: "中特典(80~110)｜紅紫混星", delta: 0 },
  { key: "high", label: "🔴多紅+1", title: "高特典(110~140)｜全紅+1為主", delta: -14 },
  { key: "whale", label: "💀全紅+2", title: "頂級課長(140+｜全紅+2 全15紅符)", delta: -26 },
];

const BLITZ_QUICK_GROUPS = [
  {
    key: "danger",
    label: "🔴 紅燈天敵（優先點！）",
    ids: ["zhou_yu", "dong_zhuo", "sima_yi", "cleopatra", "xi_shi", "liu_bei", "daji", "jiang_wei", "xiahou_yuan"],
  },
  {
    key: "burst",
    label: "🟠 核心威脅／爆發",
    ids: ["du_yu", "chi_you", "han_xin", "huang_zhong", "fu_xi", "da_qiao", "jia_xu", "sun_quan", "zhang_liang", "cao_cao", "li_mu"],
  },
  {
    key: "common",
    label: "🟢 常見前排／輔助／奶媽",
    ids: ["guan_yu_god", "zhang_liao_subjugator", "lu_bu_overlord", "yang_guifei", "meng_huo", "zhuge_liang", "zhang_fei", "sun_jian", "wang_zhaojun", "diao_chan"],
  },
];

const QW_CLASS_ORDER = [
  { key: "猛將", label: "🛡️ 猛將" },
  { key: "勇將", label: "⚔️ 勇將" },
  { key: "主公", label: "👑 主公" },
  { key: "弓手", label: "🏹 弓手" },
  { key: "策士", label: "📜 策士" },
];

const QW_FACTION_ORDER = [
  { key: "魏", label: "🔵 魏國", match: (f) => f === "魏" },
  { key: "蜀", label: "🟢 蜀國", match: (f) => f === "蜀" },
  { key: "吳", label: "🔴 吳國", match: (f) => f === "吳" },
  { key: "漢朝", label: "🏛️ 漢朝", match: (f) => f === "漢朝" },
  { key: "活動", label: "🎯 活動", match: (f) => f === "活動" || f === "活動朝" },
  { key: "神話", label: "✨ 神話", match: (f) => f === "神話" },
  { key: "楚漢爭霸", label: "⚔️ 楚漢爭霸", match: (f) => f === "楚漢爭霸" },
  { key: "春秋戰國", label: "📜 春秋戰國", match: (f) => f === "春秋戰國" },
  { key: "異族", label: "🐾 異族", match: (f) => f === "異族" },
  { key: "多國籍", label: "🌍 多國籍", match: (f) => f === "多國籍" },
];

function normalizeHeroClass(cls) {
  return cls === "弓箭手" ? "弓手" : cls || "其他";
}

function getHeroThreatKey(heroId) {
  for (const grp of BLITZ_QUICK_GROUPS) {
    if (grp.ids.includes(heroId)) return grp.key;
  }
  return "other";
}

const DEFAULT_OWNED_IDS = [
  "sun_jian",
  "du_yu",
  "zhuge_liang",
  "huang_zhong",
  "wang_zhaojun",
  "xi_wang_mu",
  "zhang_fei",
  "li_mu",
  "diao_chan",
  "zhao_yun",
  "chi_you",
  "yang_you_ji",
  "sun_wu",
  "sun_quan",
  "bai_qi_slaughter",
];

const DEFAULT_STARRED_IDS = [
  "zhang_fei",
  "sun_jian",
  "li_mu",
  "du_yu",
  "sun_quan",
  "wang_zhaojun",
  "diao_chan",
  "chi_you",
];

const ENEMY_PRESETS = [
  {
    id: "enemy-top1-xishi",
    name: "👑 全服頂配一隊（西施周瑜永動機）",
    hero_ids: ["zhang_fei", "meng_huo", "liu_bei", "xi_shi", "zhou_yu", "cleopatra"],
  },
  {
    id: "enemy-fuxi-xhy",
    name: "⚡ 伏羲夏侯淵二隊（高迴避核彈）",
    hero_ids: ["sun_jian", "fu_xi", "sun_shang_xiang", "xiahou_yuan", "du_yu", "sun_quan"],
  },
  {
    id: "enemy-meta-xhy",
    name: "🏆 2026 夏侯淵 Meta",
    hero_ids: ["zhang_fei", "cleopatra", "zhou_yu", "meng_huo", "liu_bei", "xiahou_yuan"],
  },
  {
    id: "enemy-meta-jw",
    name: "🏆 2026 姜維變陣",
    hero_ids: ["zhang_fei", "cleopatra", "zhou_yu", "meng_huo", "liu_bei", "jiang_wei"],
  },
  {
    id: "enemy-caocao-ctrl",
    name: "⚡ 魏闇曹操控場隊",
    hero_ids: ["zhang_fei", "sun_jian", "cao_cao", "xiahou_yuan", "du_yu", "cleopatra"],
  },
  {
    id: "enemy-real-mmxj",
    name: "🔥 實戰 146特典雙詛咒（萌萌小錦）",
    hero_ids: ["zhang_liao_subjugator", "du_yu", "da_qiao", "jiang_wei", "zhou_yu", "daji"],
  },
  {
    id: "enemy-real-ygql",
    name: "🔥 實戰 148特典無敵核爆（一股清流）",
    hero_ids: ["lu_bu_overlord", "jia_xu", "zhuge_liang", "chi_you", "huang_zhong", "da_qiao"],
  },
  {
    id: "enemy-real-jozilla",
    name: "🛡️ 實戰 131特典純坦磨血（Jozilla）",
    hero_ids: ["zhang_liao_subjugator", "guan_yu_god", "zhou_yu", "yang_guifei", "cleopatra", "dong_zhuo"],
  },
  {
    id: "enemy-real-bb",
    name: "⚠️ 實戰 80特典周瑜董卓控殺陷阱（-BB-）",
    hero_ids: ["guan_yu_god", "du_yu", "dong_zhuo", "meng_huo", "zhou_yu", "zhuge_liang"],
  },
  {
    id: "enemy-real-sambal",
    name: "🚨 實戰 154特典司馬懿蜀核（SambalStingray）",
    hero_ids: ["lu_bu_overlord", "huang_zhong", "jiang_wei", "liu_bei", "zhuge_liang", "sima_yi"],
  },
];

const state = {
  effects: [],
  heroes: [],
  presets: [],
  guides: null,
  activeGuideTab: "perks",
  guideMustOnly: false,
  guideRuneClass: "all",
  heroMap: new Map(),
  effectMap: new Map(),
  effectNamesSorted: [],
  matchupsByHero: new Map(), // heroId -> { counters: [...], counteredBy: [...] }
  mode: "regular",
  nation: "蜀",
  teamIds: [],
  selectedThreatId: META_THREATS[0].id,
  effectFilter: "all",
  popoverPinned: false,
  popoverHideTimer: null,
  // My Roster state (persisted in localStorage)
  ownedIds: new Set(),
  starredIds: new Set(),
  onlyOwned: false,
  heroOwnedOnly: false,
  heroGroupTab: "emperor",
  // 6v6 Versus Analyzer & 60s Blitz 3-Opponent state
  activeAccountId: "long_zhi_qi",
  vsMyIds: [],
  vsEnemyIds: [],
  vsEnemies: [
    { ids: [], perkTier: "mid" },
    { ids: [], perkTier: "mid" },
    { ids: [], perkTier: "mid" },
  ],
  vsActiveEnemyIdx: 0,
  vsAutoNext: true,
  vsTimerSec: 60,
  vsTimerHandle: null,
  vsTarget: "enemy",
  vsRosterOnly: true,
  vsQuickWallMode: "class",
  lastAutoFillSnapshot: null,
};

const AVATAR_IDS = new Set([
  "bai_qi",
  "bai_qi_slaughter",
  "cao_cao",
  "cheok_jun_gyeong",
  "chi_you",
  "cleopatra",
  "da_qiao",
  "daji",
  "diao_chan",
  "dong_zhuo",
  "dongcheon_base",
  "dongcheon_king",
  "du_yu",
  "fu_xi",
  "gan_ning",
  "gan_ning_dom",
  "guan_yu",
  "guan_yu_god",
  "han_xin",
  "huang_zhong",
  "jeanne_darc",
  "jia_xu",
  "jiang_wei",
  "jiang_ziya_kunlun",
  "li_mu",
  "liu_bang",
  "liu_bei",
  "lu_bu",
  "lu_bu_overlord",
  "meng_huo",
  "qin_shi_huang",
  "sima_yi",
  "sun_ce",
  "sun_jian",
  "sun_quan",
  "sun_shang_xiang",
  "sun_wu",
  "taigongwang",
  "temujin",
  "wang_zhaojun",
  "wen_chou",
  "wen_yang",
  "xi_shi",
  "xi_wang_mu",
  "xiahou_yuan",
  "xiang_yu",
  "xiang_yu_trans",
  "yang_guifei",
  "yang_you_ji",
  "yu_ji",
  "zhang_fei",
  "zhang_liang",
  "zhang_liao",
  "zhang_liao_subjugator",
  "zhao_yun",
  "zhou_yu",
  "zhu_rong",
  "zhuge_liang",
  // Legacy Kings & Specialists (cropped from 2026-12-14 in-game encyclopedia)
  "leg_liu_bei",
  "leg_liu_bang",
  "leg_lv_buwei",
  "leg_lv_meng",
  "leg_zhou_yu",
  "leg_xiahou_ying",
  "leg_jiang_wei",
  "leg_sun_jian",
  "leg_sun_quan",
  "leg_lian_po",
  "leg_zhang_liang",
  "leg_cao_cao",
  "leg_yue_yi",
  "leg_qin_shihuang",
  "leg_ying_bu",
  "leg_fan_zeng",
  "leg_dong_zhuo",
  "leg_yu_ji",
  "leg_e_zhesai",
  "leg_jia_xu",
  "leg_lu_xun",
  "leg_pang_nuan",
  "leg_zhang_liang_yt",
  "leg_zhang_jiao",
  "leg_xu_he",
  "leg_cao_ren",
  "leg_zhu_ran",
  "leg_fa_zheng",
  "leg_xun_yu",
  "leg_zhao_gao",
  "leg_chen_gong",
  "leg_gao_shun",
  "leg_wei_yan",
  "leg_pang_tong",
  "leg_xiao_qiao",
  "leg_zhang_xingcai",
  "leg_zhang_chunhua",
  "leg_xu_huang",
  "leg_li_ru",
  "leg_lu_zhi",
  "leg_xun_you",
  "leg_huang_gai",
  "sp_ni_heng",
  "sp_ma_teng",
  "sp_sun_ce",
  "sp_bu_zhi",
  "sp_liu_shan",
  "sp_liu_chen",
  "sp_sun_wu_king",
  "sp_li_si",
  "sp_wang_jian",
  "sp_xiang_yan",
  "sp_chun_shen_jun",
]);

const ELEMENT_CLASS_MAP = {
  炎: "fire",
  火: "fire",
  冰: "ice",
  木: "wood",
  雷: "thunder",
  光: "light",
  闇: "dark",
  物理: "phys",
};

const ELEMENT_EMOJI_MAP = {
  炎: "🔥",
  火: "🔥",
  冰: "❄️",
  木: "🌿",
  雷: "⚡",
  光: "☀️",
  闇: "🟣",
  物理: "⚔️",
};

function renderHeroAvatarHtml(hero, size = "md") {
  if (!hero) return "";
  const elKey = ELEMENT_CLASS_MAP[hero.element] || "phys";
  const initial = escapeHtml((hero.name || "?").slice(0, 1));
  if (AVATAR_IDS.has(hero.id)) {
    return `<img class="hero-avatar hero-avatar--${size} el-border-${elKey}" src="./assets/avatars/${hero.id}.jpg?v=6" alt="${escapeHtml(hero.name)}" loading="lazy" onerror="this.outerHTML='<span class=\\'hero-avatar hero-avatar--${size} hero-avatar--fallback el-${elKey}\\'>${initial}</span>'" />`;
  }
  return `<span class="hero-avatar hero-avatar--${size} hero-avatar--fallback el-${elKey}" aria-hidden="true">${initial}</span>`;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getLuckBreakdown(hero) {
  let rarityPts = 1;
  let rarityLabel = `${hero.rarity}級 +1`;
  if (hero.rarity === "皇帝") {
    rarityPts = 2;
    rarityLabel = "皇帝的推薦書武將 +2";
  } else if (hero.rarity === "活動" || hero.rarity === "神話") {
    rarityPts = 2;
    rarityLabel = `${hero.rarity}武將(同皇帝檔) +2`;
  }

  const growthPts = 2;
  const growthLabel = "突破極限以上(預設滿練) +2";

  let classPts = 0;
  if (hero.role_class === "猛將") classPts = 2;
  else if (hero.role_class === "勇將") classPts = 1;
  const classLabel = `${hero.role_class} +${classPts}`;

  const total = rarityPts + growthPts + classPts;
  return {
    total,
    formula: `${rarityLabel} ＋ ${growthLabel} ＋ ${classLabel} ＝ ${total}`,
    extra:
      "戰鬥外可再疊加：神話寶貝 3 件套 +3、靈獸覺醒 +2~4、5星法寶赤炎珠 +2~4、防守陣營 +2，以及開戰隨機 +0~5。",
  };
}

function highlightEffectsInText(rawText) {
  if (!rawText) return "";
  const escaped = escapeHtml(rawText);
  if (!state.effectNamesSorted.length) return escaped;

  // Build lookup aliases so shortened mentions like "元氣耗盡" or "連擊100%" also open popovers
  const aliasMap = new Map();
  for (const name of state.effectNamesSorted) {
    aliasMap.set(name, name);
  }
  if (state.effectMap.has("元氣耗盡 / 降元氣")) {
    aliasMap.set("元氣耗盡", "元氣耗盡 / 降元氣");
    aliasMap.set("元氣降低", "元氣耗盡 / 降元氣");
    aliasMap.set("元氣減少", "元氣耗盡 / 降元氣");
  }
  if (state.effectMap.has("連擊100%(不可無效化)")) {
    aliasMap.set("連擊100%", "連擊100%(不可無效化)");
  }

  const terms = [...aliasMap.keys()].sort((a, b) => b.length - a.length);
  const pattern = new RegExp(`(${terms.map(escapeRegExp).join("|")})`, "g");

  return escaped.replace(pattern, (match) => {
    const canonical = aliasMap.get(match) || match;
    const tone = getEffectToneClass(canonical);
    return `<span class="inline-effect ${tone}" data-effect="${escapeHtml(canonical)}">${match}</span>`;
  });
}

function buildAllSkillMatchups() {
  const map = new Map();
  for (const h of state.heroes) {
    map.set(h.id, { counters: [], counteredBy: [] });
  }

  const reverseBuckets = new Map(); // targetHeroId -> Map(attackerHeroId -> { hero, mySlots: Set, theirSlots: Set, reasons: Set })
  for (const h of state.heroes) reverseBuckets.set(h.id, new Map());

  for (const attacker of state.heroes) {
    const counterEntries = [];

    for (const skill of attacker.skills || []) {
      for (const rule of SKILL_COUNTER_RULES) {
        if (!rule.sourceMatch(skill)) continue;

        const targets = [];
        for (const defender of state.heroes) {
          if (defender.id === attacker.id) continue;
          const matchedSlots = [];
          for (const defSkill of defender.skills || []) {
            if (rule.targetMatch(defSkill)) {
              matchedSlots.push(defSkill.slot);
            }
          }
          if (matchedSlots.length > 0) {
            targets.push({ hero: defender, slots: matchedSlots });

            // Record reverse matchup (defender countered by attacker)
            const defBucket = reverseBuckets.get(defender.id);
            if (!defBucket.has(attacker.id)) {
              defBucket.set(attacker.id, {
                hero: attacker,
                attackerSlots: new Set(),
                defenderSlots: new Set(),
                reasons: new Set(),
              });
            }
            const rec = defBucket.get(attacker.id);
            rec.attackerSlots.add(skill.slot);
            matchedSlots.forEach((sl) => rec.defenderSlots.add(sl));
            rec.reasons.add(rule.reason);
          }
        }

        if (targets.length > 0) {
          targets.sort((a, b) => {
            const tDiff = (TIER_RANK[a.hero.pvp_tier] ?? 9) - (TIER_RANK[b.hero.pvp_tier] ?? 9);
            if (tDiff !== 0) return tDiff;
            return b.slots.length - a.slots.length;
          });
          counterEntries.push({
            slot: skill.slot,
            skillName: skill.name,
            reason: rule.reason,
            targets,
          });
        }
      }
    }

    map.get(attacker.id).counters = counterEntries;
  }

  for (const [defId, bucket] of reverseBuckets.entries()) {
    const list = [...bucket.values()].map((item) => ({
      hero: item.hero,
      attackerSlots: [...item.attackerSlots].sort((a, b) => a - b),
      defenderSlots: [...item.defenderSlots].sort((a, b) => a - b),
      reasons: [...item.reasons],
    }));
    list.sort((a, b) => {
      const tDiff = (TIER_RANK[a.hero.pvp_tier] ?? 9) - (TIER_RANK[b.hero.pvp_tier] ?? 9);
      if (tDiff !== 0) return tDiff;
      return b.reasons.length - a.reasons.length;
    });
    map.get(defId).counteredBy = list;
  }

  state.matchupsByHero = map;
}

function renderMatchupBoxHtml(heroId, compact = true) {
  const m = state.matchupsByHero.get(heroId);
  if (!m || (m.counters.length === 0 && m.counteredBy.length === 0)) {
    return "";
  }

  const maxRows = compact ? 3 : 10;
  const maxTargets = compact ? 6 : 16;
  const maxWeak = compact ? 4 : 10;

  const counterRows = m.counters.slice(0, maxRows).map((entry) => {
    const shownTargets = entry.targets.slice(0, maxTargets);
    const hiddenCount = entry.targets.length - shownTargets.length;
    const chips = shownTargets
      .map(
        (t) =>
          `<span class="target-chip" data-hero-id="${t.hero.id}">${escapeHtml(t.hero.name)}<span class="target-slots">技${t.slots.join("/")}</span></span>`
      )
      .join("");
    const more = hiddenCount > 0 ? `<span class="hint"> 等共 ${entry.targets.length} 位</span>` : "";
    return `
      <div class="matchup-row">
        <span class="matchup-skill">技${entry.slot}［${escapeHtml(entry.skillName)}］</span>
        <span class="matchup-reason">（${escapeHtml(entry.reason)}）➔</span>
        <div>${chips}${more}</div>
      </div>
    `;
  });

  const weakRows = m.counteredBy.slice(0, maxWeak).map((w) => {
    const atkSlots = `技${w.attackerSlots.join("/")}`;
    const defSlots = `技${w.defenderSlots.join("/")}`;
    return `<span class="target-chip" data-hero-id="${w.hero.id}" title="${escapeHtml(w.reasons.join("、"))}">${escapeHtml(w.hero.name)}<span class="target-slots">${atkSlots}克我${defSlots}</span></span>`;
  });

  const extraNote =
    compact && (m.counters.length > maxRows || m.counteredBy.length > maxWeak)
      ? `<div class="hint" style="margin-top:2px;">點擊武將名稱查看完整克制清單 ↗</div>`
      : "";

  return `
    <div class="matchup-box ${compact ? "compact" : ""}">
      ${
        counterRows.length
          ? `<div class="matchup-title">🎯 技能克制對象（我克誰）</div>${counterRows.join("")}`
          : ""
      }
      ${
        weakRows.length
          ? `<div class="matchup-title warn-title">⚠️ 需注意被克制（誰克我）</div><div>${weakRows.join("")}</div>`
          : ""
      }
      ${extraNote}
    </div>
  `;
}

/* ===== FLOATING POPOVER (Effect Explanation & Luck Formula) ===== */

const COUNTER_TIER_RANK = { T0: 0, T1: 1, T2: 2 };

const COUNTER_TERM_FALLBACKS = {
  連擊: { providesAny: ["連擊100%(不可無效化)", "連擊100%"] },
  持續傷害: { providesAny: ["聖炎", "猛毒", "瓦解", "雷擊", "極光", "破裂"] },
  不可無效化增益: { providesAny: ["忍耐", "逆流", "金剛不壞", "鐵塊", "穿透傷害減少100%", "狂奔", "霸氣"] },
  穿透傷害: { skillIncludes: "穿透傷害" },
  高頻多段攻擊: { heroNames: ["周瑜", "大喬", "杜預", "孟獲", "劉邦", "文醜", "孫策", "鐵木真"] },
  高頻多段異常消耗次數: { heroNames: ["曹操", "妲己", "夏侯淵", "賈詡", "韓信", "周瑜", "貂蟬"] },
  高頻治療維持血線: { heroNames: ["劉備", "王昭君", "西施", "貂蟬", "楊貴妃", "西王母"] },
  高頻穿透收割: { heroNames: ["周瑜", "伏羲", "夏侯淵", "李牧", "韓信", "黃忠", "杜預"] },
  純傷害壓制: { heroNames: ["周瑜", "伏羲", "杜預", "蚩尤", "李牧", "夏侯淵", "韓信"] },
  標記: { note: "無皇帝武將持有" },
};

function sortCounterHeroes(heroes) {
  const seen = new Set();
  const unique = [];
  for (const h of heroes) {
    if (!h || seen.has(h.id)) continue;
    seen.add(h.id);
    unique.push(h);
  }
  const idxMap = new Map(state.heroes.map((h, i) => [h.id, i]));
  return unique.sort((a, b) => {
    const tierDiff = (COUNTER_TIER_RANK[a.pvp_tier] ?? 9) - (COUNTER_TIER_RANK[b.pvp_tier] ?? 9);
    if (tierDiff !== 0) return tierDiff;
    const ownDiff = (state.ownedIds.has(b.id) ? 1 : 0) - (state.ownedIds.has(a.id) ? 1 : 0);
    if (ownDiff !== 0) return ownDiff;
    return (idxMap.get(a.id) ?? 999) - (idxMap.get(b.id) ?? 999);
  });
}

function resolveCounterTerm(term) {
  // 1) Direct exact match against hero provides
  const exact = state.heroes.filter((h) => (h.provides || []).includes(term));
  if (exact.length) {
    return { term, heroes: sortCounterHeroes(exact), alreadyNamed: false, note: "" };
  }

  // 2) Direct hero-name prefix (e.g. "張良(星星之歌反制)", "董卓(滅亡的失控體)")
  const namedHero = state.heroes.find((h) => term === h.name || term.startsWith(`${h.name}(`) || term.startsWith(`${h.name}（`));
  if (namedHero) {
    return {
      term,
      heroes: [namedHero],
      alreadyNamed: true,
      note: term.slice(namedHero.name.length),
    };
  }

  // 3) Category / alias fallback rules
  const rule = COUNTER_TERM_FALLBACKS[term];
  if (rule) {
    if (rule.note && !rule.providesAny && !rule.heroNames && !rule.skillIncludes) {
      return { term, heroes: [], alreadyNamed: false, note: rule.note };
    }
    let matched = [];
    if (rule.providesAny) {
      const set = new Set(rule.providesAny);
      matched = state.heroes.filter((h) => (h.provides || []).some((p) => set.has(p)));
    } else if (rule.heroNames) {
      const nameSet = new Set(rule.heroNames);
      matched = state.heroes.filter((h) => nameSet.has(h.name));
    } else if (rule.skillIncludes) {
      matched = state.heroes.filter((h) => (h.skills || []).some((s) => (s.description || "").includes(rule.skillIncludes)));
    }
    return { term, heroes: sortCounterHeroes(matched), alreadyNamed: false, note: rule.note || "" };
  }

  return { term, heroes: [], alreadyNamed: false, note: "" };
}

function renderHeroChipHtml(hero, extraClass = "") {
  const owned = state.ownedIds.has(hero.id);
  const cls = `clickable-chip ${extraClass}${owned ? " is-owned" : ""}`.trim();
  const title = owned ? `${hero.name}（已持有・點擊查看技能）` : `${hero.name}（點擊查看技能）`;
  return `<span class="${cls}" data-hero-id="${hero.id}" title="${escapeHtml(title)}">${escapeHtml(hero.name)}</span>`;
}

function renderCounteredByHtml(terms, maxHeroes = 6, compact = false) {
  if (!terms || !terms.length) return "";
  const chipClass = compact ? "counter-hero-chip compact" : "counter-hero-chip";
  const rows = terms.map((term) => {
    const info = resolveCounterTerm(term);
    if (info.alreadyNamed && info.heroes.length) {
      return `<div class="counter-row"><span class="counter-bullet">•</span>${renderHeroChipHtml(info.heroes[0], chipClass)}${info.note ? `<span class="counter-note">${escapeHtml(info.note)}</span>` : ""}</div>`;
    }
    if (info.heroes.length) {
      const shown = info.heroes.slice(0, maxHeroes);
      const hidden = info.heroes.slice(maxHeroes);
      const shownHtml = shown.map((h) => renderHeroChipHtml(h, chipClass)).join("");
      const moreHtml = hidden.length
        ? `<button type="button" class="counter-more-btn" data-expand-counter>+${hidden.length}位</button><span class="counter-more-heroes hidden">${hidden.map((h) => renderHeroChipHtml(h, chipClass)).join("")}</span>`
        : "";
      return `<div class="counter-row"><span class="counter-bullet">•</span><span class="counter-term">${escapeHtml(term)}：</span><span class="counter-heroes">${shownHtml}${moreHtml}</span></div>`;
    }
    if (info.note) {
      return `<div class="counter-row"><span class="counter-bullet">•</span><span class="counter-term">${escapeHtml(term)}</span><span class="counter-note">（${escapeHtml(info.note)}）</span></div>`;
    }
    return `<div class="counter-row"><span class="counter-bullet">•</span><span class="counter-term">${escapeHtml(term)}</span></div>`;
  });
  return `<div class="counter-list${compact ? " compact" : ""}">${rows.join("")}</div>`;
}

function positionPopover(anchorEl) {
  const pop = document.getElementById("info-popover");
  const rect = anchorEl.getBoundingClientRect();
  pop.classList.remove("hidden");

  const popRect = pop.getBoundingClientRect();
  const margin = 10;
  let top = rect.bottom + 8;
  let left = rect.left;

  if (left + popRect.width > window.innerWidth - margin) {
    left = Math.max(margin, window.innerWidth - popRect.width - margin);
  }
  if (top + popRect.height > window.innerHeight - margin) {
    top = Math.max(margin, rect.top - popRect.height - 8);
  }

  pop.style.top = `${Math.round(top)}px`;
  pop.style.left = `${Math.round(left)}px`;
}

function showEffectPopover(effectName, anchorEl, pin = false) {
  const eff = state.effectMap.get(effectName);
  if (!eff) return;

  clearTimeout(state.popoverHideTimer);
  if (pin) state.popoverPinned = true;

  const typeText = { buff: "增益", cc: "控場", debuff: "減益", special: "特殊/破解" };
  const providers = sortCounterHeroes(
    state.heroes.filter((h) => (h.provides || []).includes(eff.name))
  );
  const providersShown = providers.slice(0, 8);
  const providersHidden = providers.slice(8);
  const providersHtml = providersShown.map((h) => renderHeroChipHtml(h, "counter-hero-chip compact")).join("")
    + (providersHidden.length
      ? `<button type="button" class="counter-more-btn" data-expand-counter>+${providersHidden.length}位</button><span class="counter-more-heroes hidden">${providersHidden.map((h) => renderHeroChipHtml(h, "counter-hero-chip compact")).join("")}</span>`
      : "");

  const pop = document.getElementById("info-popover");
  pop.innerHTML = `
    <div class="popover__head">
      <div class="popover__title">${escapeHtml(eff.name)}</div>
      <div class="mini-tags" style="margin-top:0;">
        <span class="tag ${eff.type}">${typeText[eff.type] || eff.type}</span>
        <span class="tag ${/不可/.test(eff.dispellability) ? "undispellable" : ""}">${escapeHtml(eff.dispellability)}</span>
      </div>
    </div>
    <div class="popover__desc">${escapeHtml(eff.description)}</div>
    ${eff.counters?.length ? `<div class="popover__meta">🎯 <strong>克制：</strong>${escapeHtml(eff.counters.join("、"))}</div>` : ""}
    ${eff.countered_by?.length ? `<div class="popover__meta popover__meta--block">🛡️ <strong>反制方式：</strong>${renderCounteredByHtml(eff.countered_by, 6, true)}</div>` : ""}
    ${providers.length ? `<div class="popover__meta popover__meta--inline-chips">⚔️ <strong>擁有武將：</strong><span class="counter-heroes">${providersHtml}</span></div>` : ""}
    <div class="popover__footer">
      <button class="popover__link" id="popover-jump-effect">在狀態百科中搜尋「${escapeHtml(eff.name)}」→</button>
      <button class="popover__link" id="popover-close-btn" style="color:var(--muted);">關閉</button>
    </div>
  `;

  pop.querySelector("#popover-jump-effect").addEventListener("click", () => {
    hidePopover(true);
    closeModal();
    document.getElementById("effect-search").value = eff.name;
    state.effectFilter = "all";
    document.querySelectorAll("#effect-filters [data-filter]").forEach((b) => {
      b.classList.toggle("active", b.dataset.filter === "all");
    });
    renderEffects();
    switchTab("effects");
  });
  pop.querySelector("#popover-close-btn").addEventListener("click", () => hidePopover(true));

  positionPopover(anchorEl);
}

function showLuckPopover(heroId, anchorEl, pin = false) {
  const hero = state.heroMap.get(heroId);
  if (!hero) return;

  clearTimeout(state.popoverHideTimer);
  if (pin) state.popoverPinned = true;

  const info = getLuckBreakdown(hero);
  const pop = document.getElementById("info-popover");
  pop.innerHTML = `
    <div class="popover__head">
      <div class="popover__title">🍀 ${escapeHtml(hero.name)} · 基礎幸運 ${hero.luck_base}</div>
      <span class="tag undispellable">決定開場先手</span>
    </div>
    <div class="popover__desc">
      <strong>官方公式拆解：</strong><br />
      ${escapeHtml(info.formula)}
    </div>
    <div class="popover__meta">${escapeHtml(info.extra)}</div>
    <div class="popover__footer">
      <span class="hint">來源：2025/11 幸運屬性官方公告</span>
      <button class="popover__link" id="popover-close-btn" style="color:var(--muted);">關閉</button>
    </div>
  `;
  pop.querySelector("#popover-close-btn").addEventListener("click", () => hidePopover(true));
  positionPopover(anchorEl);
}

function scheduleHidePopover() {
  if (state.popoverPinned) return;
  clearTimeout(state.popoverHideTimer);
  state.popoverHideTimer = setTimeout(() => {
    if (!state.popoverPinned) {
      document.getElementById("info-popover").classList.add("hidden");
    }
  }, 180);
}

function hidePopover(force = false) {
  clearTimeout(state.popoverHideTimer);
  if (force) state.popoverPinned = false;
  document.getElementById("info-popover").classList.add("hidden");
}

function isHeroAllowedInMode(hero) {
  if (state.mode === "luanmen" && hero.rarity === "皇帝") {
    return { allowed: false, reason: "亂門模式禁用皇帝級武將" };
  }
  if (state.mode === "nation") {
    const allowedMulti = Array.isArray(hero.multi_factions) && hero.multi_factions.includes(state.nation);
    if (hero.faction !== state.nation && !allowedMulti) {
      return { allowed: false, reason: `國家戰僅限「${state.nation}」陣營（及對應多國籍武將）` };
    }
  }
  return { allowed: true, reason: "" };
}

function getTeamHeroes() {
  return state.teamIds.map((id) => state.heroMap.get(id)).filter(Boolean);
}

function addHeroToTeam(heroId) {
  const hero = state.heroMap.get(heroId);
  if (!hero) return;
  if (state.teamIds.includes(heroId)) return;
  if (state.teamIds.length >= TEAM_SIZE) return;
  if (!isHeroAllowedInMode(hero).allowed) return;
  state.teamIds.push(heroId);
  renderBuilder();
}

function removeHeroFromTeam(heroId) {
  state.teamIds = state.teamIds.filter((id) => id !== heroId);
  renderBuilder();
}

function showAutoFillBanner(html, isWarn = false, showUndo = false) {
  const banner = document.getElementById("auto-fill-banner");
  const undoBtn = document.getElementById("auto-fill-undo-btn");
  if (banner) {
    banner.innerHTML = html;
    banner.classList.remove("hidden", "warn");
    if (isWarn) banner.classList.add("warn");
  }
  if (undoBtn) {
    undoBtn.classList.toggle("hidden", !showUndo);
  }
}

function hideAutoFillBanner() {
  const banner = document.getElementById("auto-fill-banner");
  const undoBtn = document.getElementById("auto-fill-undo-btn");
  if (banner) banner.classList.add("hidden");
  if (undoBtn) undoBtn.classList.add("hidden");
  state.lastAutoFillSnapshot = null;
}

function scoreAutoTeamCandidate(team, poolType) {
  const an = analyzeTeam(team);
  const t0Cnt = team.filter((h) => h.pvp_tier === "T0").length;
  let val = an.score * 10 + t0Cnt * 12 + an.synergies.length * 3 + an.totalLuck * 0.6 - an.warnings.length * 2.5;
  // Reward anti-pierce, frontliner tanking, full-team guard aura & instant 0s energy opener early during partial search
  if (an.antiPierceHolders.length > 0) val += 14;
  if (team.some((h) => h.role_class === "猛將")) val += 6;
  if (team.some((h) => TEAM_GUARD_FRONTLINER_IDS.has(h.id))) val += 10;
  if (team.some((h) => INSTANT_ENERGY_OPENER_IDS.has(h.id))) val += 10;
  // Meaningful preference for user's high-investment ⭐ red-star mains when building from My Roster
  if (poolType === "owned") {
    const starredCnt = team.filter((h) => state.starredIds.has(h.id)).length;
    val += starredCnt * 20;
  }
  // Conditional double-combo handling: avoid redundant combo stacks when team already has 0s opener & no Zhou Yu,
  // but reward Meng Huo + Du Yu sustain loop in Xi Shi + Zhou Yu teams (dual Vigor triggers + team energy)
  const comboCnt = team.filter((h) => (h.provides || []).includes("連擊100%(不可無效化)")).length;
  if (comboCnt >= 2) {
    if (isDoubleComboJustified(team)) {
      if (team.some((h) => h.id === "xi_shi") && team.some((h) => h.id === "zhou_yu")) {
        val += 6;
      }
    } else {
      val -= 18;
    }
  }
  return { val, an };
}

function autoRecommendTeam(poolType = "owned") {
  const locked = getTeamHeroes();
  const poolLabel = poolType === "owned" ? "我的武將池" : "全武將池";

  if (locked.length >= TEAM_SIZE) {
    showAutoFillBanner(
      "⚠️ 目前隊伍已經滿 6 人！請先點右上角 ✕ 移出要替換的武將（或按「清空隊伍」再鎖定 1～2 隻核心如李牧），再點一鍵推薦補滿 6 人。",
      true,
      Boolean(state.lastAutoFillSnapshot)
    );
    return;
  }

  if (poolType === "owned" && state.ownedIds.size === 0) {
    showAutoFillBanner(
      "⚠️ 你的武將庫目前是空的！請先點上方「⚙️ 管理武將庫」勾選已持有武將，或改用「🌐 全武將池一鍵推薦 6 人」。",
      true,
      false
    );
    return;
  }

  const lockedIds = new Set(locked.map((h) => h.id));
  const pool = state.heroes.filter((h) => {
    if (lockedIds.has(h.id)) return false;
    if (!isHeroAllowedInMode(h).allowed) return false;
    if (poolType === "owned" && !state.ownedIds.has(h.id)) return false;
    return true;
  });

  if (pool.length === 0) {
    showAutoFillBanner(
      `⚠️ 目前模式與「${poolLabel}」中沒有更多可加入的武將（可檢查國家戰／亂門篩選或改用全武將池）。`,
      true,
      false
    );
    return;
  }

  const targetCount = Math.min(TEAM_SIZE, locked.length + pool.length);
  const BEAM_WIDTH = 6;
  let beam = [{ team: [...locked], idsKey: locked.map((h) => h.id).sort().join(",") }];

  for (let step = locked.length; step < targetCount; step++) {
    const seen = new Set();
    const nextCandidates = [];

    for (const node of beam) {
      const used = new Set(node.team.map((h) => h.id));
      for (const cand of pool) {
        if (used.has(cand.id)) continue;
        const candTeam = [...node.team, cand];
        const key = candTeam.map((h) => h.id).sort().join(",");
        if (seen.has(key)) continue;
        seen.add(key);
        const scored = scoreAutoTeamCandidate(candTeam, poolType);
        nextCandidates.push({ team: candTeam, idsKey: key, val: scored.val, an: scored.an });
      }
    }

    nextCandidates.sort((a, b) => b.val - a.val);
    beam = nextCandidates.slice(0, BEAM_WIDTH);
    if (beam.length === 0) break;
  }

  const best = beam[0];
  if (!best) return;

  state.lastAutoFillSnapshot = [...state.teamIds];
  const addedHeroes = best.team.filter((h) => !lockedIds.has(h.id));
  state.teamIds = best.team.map((h) => h.id);
  renderBuilder();

  const coreText = locked.length > 0 ? `以「<strong>${escapeHtml(locked.map((h) => h.name).join("、"))}</strong>」為核心，` : "";
  const addedText = escapeHtml(addedHeroes.map((h) => h.name).join("、"));
  const finalAn = analyzeTeam(best.team);
  showAutoFillBanner(
    `✨ ${coreText}已從「<strong>${poolLabel}</strong>」推薦補入 ${addedHeroes.length} 位（<strong>${addedText}</strong>）｜綜合評分 <strong>${finalAn.score}/100</strong> · 🍀 幸運 ${finalAn.totalLuck}${best.team.length < TEAM_SIZE ? `（此條件池上限 ${best.team.length} 人）` : ""}`,
    false,
    true
  );
}

function undoAutoRecommend() {
  if (!state.lastAutoFillSnapshot) return;
  state.teamIds = [...state.lastAutoFillSnapshot];
  hideAutoFillBanner();
  renderBuilder();
}

function applyPreset(preset) {
  state.mode = preset.mode || "regular";
  document.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === state.mode);
  });
  document
    .getElementById("nation-selector-wrap")
    .classList.toggle("hidden", state.mode !== "nation");
  state.teamIds = preset.hero_ids.filter((id) => state.heroMap.has(id)).slice(0, TEAM_SIZE);
  renderBuilder();
}

function detectTeamSynergies(team) {
  const synergies = [];
  const providedBy = new Map();
  for (const hero of team) {
    for (const eff of hero.provides || []) {
      if (!providedBy.has(eff)) providedBy.set(eff, []);
      providedBy.get(eff).push(hero.name);
    }
  }

  for (const hero of team) {
    for (const req of hero.triggers_on || []) {
      const enablers = (providedBy.get(req) || []).filter((n) => n !== hero.name);
      if (enablers.length > 0) {
        synergies.push(
          `🔗 <strong>${escapeHtml(enablers.join("、"))}</strong> 提供「${escapeHtml(req)}」 ➔ 直接觸發 <strong>${escapeHtml(hero.name)}</strong> 的條件技能！`
        );
      }
    }
  }

  const comboProviders = team.filter((h) => h.capabilities.combo_engine);
  const basicAttackUsers = team.filter((h) =>
    (h.skills || []).some((s) => /每進行\s*\d+\s*次基本攻擊|打擊強化/.test(s.trigger || ""))
  );
  if (comboProviders.length > 0 && basicAttackUsers.length >= 2) {
    synergies.push(
      `🔄 <strong>${escapeHtml(comboProviders.map((h) => h.name).join("、"))}</strong> 提供全隊「不可無效化連擊 100%」，大幅加速 <strong>${escapeHtml(basicAttackUsers.map((h) => h.name).join("、"))}</strong> 的普攻觸發技能 3 循環！`
    );
  }

  const antiPierce = team.filter((h) => h.capabilities.anti_pierce);
  if (antiPierce.length >= 2) {
    synergies.push(
      `🛡️ <strong>${escapeHtml(antiPierce.map((h) => h.name).join("＋"))}</strong> 雙 100% 穿透傷害減免，對面全體穿透爆發幾乎打不動。`
    );
  }

  if (team.some((h) => h.id === "xi_shi") && team.some((h) => h.id === "zhou_yu") && team.some((h) => h.id === "meng_huo")) {
    synergies.push(
      `🔥 <strong>西施＋孟獲雙「活力」續杯</strong> ➔ 持續反覆觸發 <strong>周瑜</strong> 技 3 全隊無敵與 +50% 回氣循環！`
    );
  }

  if (team.some((h) => h.id === "zhang_fei") && team.some((h) => h.id === "cleopatra")) {
    synergies.push(
      `👑 <strong>張飛＋克利奧帕特拉</strong> 雙核心組合：我方同時擁有沙漠保護＋法老近衛隊保命，且張飛「湮滅」能在內戰中直接破解對面克利奧帕特拉！`
    );
  }

  const factionCounts = {};
  for (const h of team) factionCounts[h.faction] = (factionCounts[h.faction] || 0) + 1;
  for (const [fac, cnt] of Object.entries(factionCounts)) {
    if (cnt >= 3) {
      synergies.push(
        `🏯 <strong>${escapeHtml(fac)}陣營 ×${cnt}</strong>：可集中吃到該國突破極限 5 階國家收集加成！`
      );
    }
  }

  return synergies;
}

const OLD_GEN_FRONTLINER_IDS = new Set([
  "guan_yu",
  "guan_yu_god",
  "lu_bu",
  "lu_bu_overlord",
  "zhang_liao",
  "zhang_liao_subjugator",
  "gan_ning",
  "gan_ning_dom",
  "bai_qi",
  "bai_qi_slaughter",
  "dongcheon_base",
  "taigongwang",
  "jiang_ziya_kunlun",
  "xiang_yu",
  "zhao_yun",
]);

// Legacy/early-gen frontliners that still provide a full-team protection aura (lighter penalty than pure self-sustain bruisers)
const OLD_GEN_GUARD_IDS = new Set(["guan_yu_god"]);

// Frontliners / anchors that actively protect the entire squad
const TEAM_GUARD_FRONTLINER_IDS = new Set([
  "zhang_fei",
  "sun_jian",
  "liu_bei",
  "cleopatra",
  "guan_yu_god",
  "dongcheon",
]);

const INSTANT_ENERGY_OPENER_IDS = new Set(["sun_quan", "liu_bei", "sun_jian", "sun_wu"]);

function isDoubleComboJustified(team) {
  const hasZhouYu = team.some((h) => h.id === "zhou_yu");
  const hasMengHuo = team.some((h) => h.id === "meng_huo");
  const hasInstantOpener = team.some((h) => INSTANT_ENERGY_OPENER_IDS.has(h.id));
  return hasMengHuo && (hasZhouYu || !hasInstantOpener);
}

function analyzeTeam(team) {
  const coverage = {};
  let rawCapPts = 0;

  for (const cap of CAPABILITIES) {
    const holders = team.filter((h) => Boolean(h.capabilities?.[cap.key]));
    coverage[cap.key] = holders;
    if (holders.length > 0) rawCapPts += cap.weight;
  }

  const totalLuck = team.reduce((sum, h) => sum + (h.luck_base || 0), 0);
  const synergies = detectTeamSynergies(team);
  const antiPierceHolders = team.filter((h) => h.capabilities?.anti_pierce);
  const oldGenFrontliners = team.filter((h) => OLD_GEN_FRONTLINER_IDS.has(h.id));
  const comboHolders = team.filter((h) => h.capabilities?.combo_engine);
  const instantOpeners = team.filter((h) => INSTANT_ENERGY_OPENER_IDS.has(h.id));
  const doubleComboJustified = isDoubleComboJustified(team);

  // 1. Tactical Coverage (max 42 pts)
  const capScore = Math.round(rawCapPts * 0.42);

  // 2. Hero Generation & Tier Quality (max 30 pts -> 5.0 per modern T0 Emperor)
  let qualityRaw = 0;
  for (const h of team) {
    const isOldGenGuard = OLD_GEN_GUARD_IDS.has(h.id);
    const isOldGen = OLD_GEN_FRONTLINER_IDS.has(h.id);
    const isModernRarity = ["皇帝", "活動", "神話"].includes(h.rarity);
    if (isOldGenGuard) qualityRaw += 3.2;
    else if (isOldGen) qualityRaw += 2.3;
    else if (h.pvp_tier === "T0" && isModernRarity) qualityRaw += 5.0;
    else if (h.pvp_tier === "T0") qualityRaw += 4.2;
    else if (h.pvp_tier === "T1" && isModernRarity) qualityRaw += 3.8;
    else if (h.pvp_tier === "T1") qualityRaw += 2.6;
    else qualityRaw += 1.2;
  }
  const qualityScore = Math.min(30, Math.round(qualityRaw));

  // 3. Base Luck / First-Strike Advantage (max 12 pts)
  const luckScore = team.length > 0 ? Math.max(0, Math.min(12, Math.round((totalLuck - 19) * 1.15))) : 0;

  // 4. Core Meta Depth Bonus (max 16 pts: Anti-Pierce + 0s Energy Opener + Synergies)
  let bonusScore = 0;
  if (antiPierceHolders.length >= 2) bonusScore += 8;
  else if (antiPierceHolders.length === 1) bonusScore += 4;
  if (instantOpeners.length >= 2) bonusScore += 5;
  else if (instantOpeners.length === 1) bonusScore += 3;
  bonusScore += Math.min(4, Math.round(synergies.length * 1.2));
  bonusScore = Math.min(16, bonusScore);

  // 5. Real-Battle Structural Penalties (keeps early-gen / overlapping teams clearly separated!)
  let penalty = 0;
  let oldGenPenalty = 0;
  for (const h of oldGenFrontliners) {
    oldGenPenalty += OLD_GEN_GUARD_IDS.has(h.id) ? 2 : 4;
  }
  penalty += oldGenPenalty;
  if (comboHolders.length >= 2 && team.length >= 5 && !doubleComboJustified) {
    penalty += 4;
  }
  if (instantOpeners.length === 0 && team.length >= 5) {
    penalty += 4;
  }
  // True anti-revive check: Lu Bu's 36% execute is far weaker than Zhang Fei's AoE Annihilate
  const hasTrueAnnihilate = team.some((h) => (h.provides || []).includes("湮滅"));
  if (coverage.anti_revive.length > 0 && !hasTrueAnnihilate && team.length >= 5) {
    penalty += 2;
  }

  let score = Math.max(0, Math.min(100, capScore + qualityScore + luckScore + bonusScore - penalty));
  if (team.length < TEAM_SIZE) {
    score = Math.round((score * team.length) / TEAM_SIZE);
  }

  const scoreBreakdown = {
    capScore,
    qualityScore,
    luckScore,
    bonusScore,
    penalty,
  };

  const warnings = [];
  if (team.length === 0) {
    warnings.push("尚未選擇武將，可點上方「熱門範本隊」快速載入，或在左側挑選 6 位武將。");
  } else {
    if (team.length < TEAM_SIZE) {
      warnings.push(`隊伍還差 ${TEAM_SIZE - team.length} 位武將（一隊需 6 人），可參考下方「智慧補位推薦」。`);
    }
    if (oldGenFrontliners.length > 0) {
      warnings.push(
        `前排包含 ${oldGenFrontliners.length} 位早期世代皇帝前排（${oldGenFrontliners.map((h) => h.name).join("、")}），雖為皇帝級但機制年代較舊，面對新世代 T0 皇帝前排（如張飛、孫堅）實戰易被速穿（世代扣分 -${oldGenPenalty}）。`
      );
    }
    if (comboHolders.length >= 2 && team.length >= 5 && !doubleComboJustified) {
      warnings.push(
        `雙連擊引擎重疊（${comboHolders.map((h) => h.name).join("＋")} 都提供不可無效化連擊 100%），佔用一個珍貴席位，建議將其中 1 位換成 0 秒回氣或保隊核心（重疊扣分 -4）。`
      );
    }
    if (instantOpeners.length === 0 && team.length >= 5) {
      warnings.push(
        "缺少「0 秒全隊立刻回氣 20%」點火引擎（如孫權、劉備、孫堅、孫武），搶開第一輪大招的節奏會明顯慢半拍（扣分 -4）。"
      );
    }
    if (coverage.cc_immunity.length === 0) {
      warnings.push("缺少全隊免控／保護（如張飛金剛不壞、孫堅鐵塊、克利奧帕特拉沙漠的保護、夏侯淵狂暴化），遇到先手控場容易被控到死。");
    }
    if (coverage.energy_engine.length === 0) {
      warnings.push("缺少元氣循環引擎（咆哮／鬥魂／喜悅／全隊回元氣），技能開大速度會落後對手。");
    }
    if (coverage.anti_revive.length === 0 && state.mode === "regular") {
      warnings.push("正規賽缺少「湮滅（張飛）」，遇到對面克利奧帕特拉（法老的近衛隊）或孫尚香（降臨）時容易被殘血反殺。");
    }
    if (coverage.anti_evasion.length === 0 && state.mode === "regular") {
      warnings.push("缺少反迴避／清增益手段（如劉備封鎖、貂蟬破裂、李牧詛咒、伏羲遲緩），面對夏侯淵／姜維高迴避隊命中率會大幅下降。");
    }
    if (antiPierceHolders.length === 0 && team.length >= 4) {
      warnings.push("隊伍沒有「穿透傷害減少 100%」（劉備、西施或王昭君），當前版本穿透技能極多，中後期承傷壓力會較大。");
    }
    if (!team.some((h) => h.role_class === "猛將") && team.length >= 4) {
      warnings.push("隊伍中沒有「猛將」前排（猛將額外提供 +2 幸運先手且負責吃傷／控場）。");
    }
  }

  return { score, scoreBreakdown, totalLuck, coverage, synergies, warnings, antiPierceHolders };
}

function getRecommendations(team, analysis) {
  if (team.length >= TEAM_SIZE) return [];

  const teamSet = new Set(team.map((h) => h.id));
  const missingCaps = CAPABILITIES.filter((c) => (analysis.coverage[c.key] || []).length === 0);
  const teamProvided = new Set(team.flatMap((h) => h.provides || []));
  const teamNeededTriggers = new Set(team.flatMap((h) => h.triggers_on || []));
  const needAntiPierce = analysis.antiPierceHolders.length === 0;
  const needTank = !team.some((h) => h.role_class === "猛將");

  const scored = [];
  for (const hero of state.heroes) {
    if (teamSet.has(hero.id)) continue;
    if (!isHeroAllowedInMode(hero).allowed) continue;
    if (state.onlyOwned && state.ownedIds.size > 0 && !state.ownedIds.has(hero.id)) continue;

    let pts = hero.pvp_tier === "T0" ? 28 : hero.pvp_tier === "T1" ? 16 : 8;
    const reasons = [];

    if (state.starredIds.has(hero.id)) {
      pts += 6;
      reasons.push("⭐ 你的高練度主力");
    }

    for (const cap of missingCaps) {
      if (hero.capabilities?.[cap.key]) {
        pts += cap.weight * 1.4;
        reasons.push(`補齊「${cap.label.replace(/^[^ ]+ /, "")}」`);
      }
    }
    if (needAntiPierce && hero.capabilities?.anti_pierce) {
      pts += 12;
      reasons.push("提供穿透傷害減少 100%");
    }
    if (needTank && hero.role_class === "猛將") {
      pts += 10;
      reasons.push("補足前排猛將＋先手幸運");
    }
    for (const eff of hero.provides || []) {
      if (teamNeededTriggers.has(eff)) {
        pts += 14;
        reasons.push(`可提供「${eff}」觸發隊友連鎖`);
      }
    }
    for (const req of hero.triggers_on || []) {
      if (teamProvided.has(req)) {
        pts += 12;
        reasons.push(`可被隊友「${req}」觸發技能`);
      }
    }

    scored.push({ hero, pts, reasons: [...new Set(reasons)].slice(0, 3) });
  }

  scored.sort((a, b) => b.pts - a.pts);
  return scored.slice(0, 5);
}

function renderPresets() {
  const container = document.getElementById("presets-container");
  container.innerHTML = "";
  for (const preset of state.presets) {
    const btn = document.createElement("button");
    btn.className = "preset-btn";
    btn.textContent = preset.name;
    btn.title = preset.description;
    btn.addEventListener("click", () => applyPreset(preset));
    container.appendChild(btn);
  }
}

function renderTeamSlots(team) {
  const container = document.getElementById("team-slots");
  document.getElementById("team-count-badge").textContent = `${team.length} / ${TEAM_SIZE}`;
  container.innerHTML = "";

  for (let i = 0; i < TEAM_SIZE; i++) {
    const hero = team[i];
    if (!hero) {
      const empty = document.createElement("div");
      empty.className = "slot-card empty";
      empty.textContent = `＋ 空位 ${i + 1}`;
      container.appendChild(empty);
      continue;
    }

    const card = document.createElement("div");
    card.className = "slot-card";
    card.innerHTML = `
      <button class="slot-remove" title="移出隊伍">✕</button>
      <div class="slot-head-with-avatar">
        ${renderHeroAvatarHtml(hero, "sm")}
        <div class="slot-head-text">
          <div class="slot-name">${escapeHtml(hero.name)}</div>
          <div class="slot-meta">${escapeHtml(hero.faction)} · ${escapeHtml(hero.element)} · ${escapeHtml(hero.role_class)}</div>
        </div>
      </div>
      <div class="mini-tags">
        <span class="tag tier-${hero.pvp_tier}">${hero.pvp_tier}</span>
        <span class="tag">${escapeHtml(hero.rarity)}</span>
        ${(hero.provides || [])
          .slice(0, 2)
          .map((e) => `<span class="tag effect-trigger ${getEffectToneClass(e)}" data-effect="${escapeHtml(e)}">${escapeHtml(e)}</span>`)
          .join("")}
      </div>
    `;
    card.querySelector(".slot-remove").addEventListener("click", (ev) => {
      ev.stopPropagation();
      removeHeroFromTeam(hero.id);
    });
    card.addEventListener("click", (ev) => {
      if (ev.target.closest("[data-effect]")) return;
      openHeroModal(hero.id);
    });
    container.appendChild(card);
  }
}

function renderPicker() {
  const query = document.getElementById("picker-search").value.trim().toLowerCase();
  const faction = document.getElementById("picker-faction").value;
  const roleClass = document.getElementById("picker-class").value;
  const teamSet = new Set(state.teamIds);
  const full = state.teamIds.length >= TEAM_SIZE;

  const container = document.getElementById("picker-list");
  container.innerHTML = "";

  const filtered = state.heroes.filter((h) => {
    if (state.onlyOwned && state.ownedIds.size > 0 && !state.ownedIds.has(h.id)) return false;
    // In Regular mode without search query, keep the picker clean with Emperors first (Legacy/Specialists appear via search, Nation, or Luanmen mode!)
    if (state.mode === "regular" && !query && h.rarity !== "皇帝" && !teamSet.has(h.id)) return false;
    if (state.mode === "luanmen" && h.rarity === "皇帝") return false;
    if (faction && h.faction !== faction) return false;
    if (roleClass && h.role_class !== roleClass) return false;
    if (query) {
      const hay = `${h.name} ${h.title} ${h.faction} ${h.element} ${h.role_class} ${h.rarity} ${(h.role_tags || []).join(" ")} ${(h.provides || []).join(" ")} ${h.pvp_notes || ""}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    const sa = state.starredIds.has(a.id) ? 0 : state.ownedIds.has(a.id) ? 1 : 2;
    const sb = state.starredIds.has(b.id) ? 0 : state.ownedIds.has(b.id) ? 1 : 2;
    if (sa !== sb) return sa - sb;
    return (TIER_RANK[a.pvp_tier] ?? 9) - (TIER_RANK[b.pvp_tier] ?? 9);
  });

  if (filtered.length === 0) {
    container.innerHTML = `<div class="hint">找不到符合條件的武將${state.onlyOwned ? "（目前僅顯示已持有武將）" : ""}。</div>`;
    return;
  }

  for (const hero of filtered) {
    const inTeam = teamSet.has(hero.id);
    const isOwned = state.ownedIds.has(hero.id);
    const isStarred = state.starredIds.has(hero.id);
    const check = isHeroAllowedInMode(hero);
    const item = document.createElement("div");
    item.className = `picker-item ${inTeam ? "selected" : ""} ${!check.allowed ? "disabled-mode" : ""}`;
    item.innerHTML = `
      <div class="picker-info picker-info-row">
        ${renderHeroAvatarHtml(hero, "sm")}
        <div class="picker-text">
          <div class="picker-name">
            <span>${isStarred ? "⭐ " : ""}${escapeHtml(hero.name)}</span>
            <span class="tag tier-${hero.pvp_tier}">${hero.pvp_tier}</span>
            <span class="tag">${escapeHtml(hero.rarity)}</span>
            ${isOwned && !state.onlyOwned ? `<span class="tag owned-tag">持有</span>` : ""}
          </div>
          <div class="picker-sub">${escapeHtml(hero.faction)} · ${escapeHtml(hero.element)} · ${escapeHtml(hero.role_class)}${hero.provides?.length ? " ｜ " + escapeHtml(hero.provides.slice(0, 3).join("、")) : ""}</div>
        </div>
      </div>
      <button class="action-btn" ${!inTeam && (full || !check.allowed) ? "disabled" : ""} title="${escapeHtml(check.reason)}">
        ${inTeam ? "移出" : check.allowed ? "＋ 加入" : "不可用"}
      </button>
    `;
    item.querySelector(".picker-info").addEventListener("click", () => openHeroModal(hero.id));
    item.querySelector(".action-btn").addEventListener("click", () => {
      if (inTeam) removeHeroFromTeam(hero.id);
      else addHeroToTeam(hero.id);
    });
    container.appendChild(item);
  }
}

function renderAnalysis(team, analysis) {
  document.getElementById("team-score-val").textContent = team.length ? `${analysis.score} / 100` : "—";

  const roleCounts = {};
  for (const h of team) roleCounts[h.role_class] = (roleCounts[h.role_class] || 0) + 1;
  const roleSummary = Object.entries(roleCounts)
    .map(([k, v]) => `${k}×${v}`)
    .join(" / ") || "尚無";

  const bd = analysis.scoreBreakdown;
  const bdChip =
    team.length > 0 && bd
      ? `<span class="stat-chip" title="滿分100＝戰術覆蓋42＋世代品質30＋先手幸運12＋核心深度16－結構扣分">📊 評分拆解：覆蓋${bd.capScore} · 世代${bd.qualityScore} · 幸運${bd.luckScore} · 深度+${bd.bonusScore}${bd.penalty > 0 ? ` · <strong style="color:var(--red);">扣分-${bd.penalty}</strong>` : ""}</span>`
      : "";

  document.getElementById("team-meta-stats").innerHTML = `
    <span class="stat-chip" title="依官方幸運公式加總（稀有度+突破極限+職業）">🍀 基礎幸運總和：<strong>${analysis.totalLuck}</strong></span>
    <span class="stat-chip">👥 職業配置：${escapeHtml(roleSummary)}</span>
    <span class="stat-chip">🛡️ 抗穿透 100%：${analysis.antiPierceHolders.length ? escapeHtml(analysis.antiPierceHolders.map((h) => h.name).join("、")) : "無"}</span>
    ${bdChip}
  `;

  const capGrid = document.getElementById("capability-grid");
  capGrid.innerHTML = CAPABILITIES.map((cap) => {
    const holders = analysis.coverage[cap.key] || [];
    const ok = holders.length > 0;
    return `
      <div class="cap-item ${ok ? "covered" : "missing"}" title="${escapeHtml(cap.desc)}">
        <span>${ok ? "✅" : "⚠️"} ${escapeHtml(cap.label)}</span>
        <span class="cap-holders">${ok ? escapeHtml(holders.map((h) => h.name).join("、")) : "缺少"}</span>
      </div>
    `;
  }).join("");

  const synEl = document.getElementById("synergy-list");
  synEl.innerHTML = analysis.synergies.length
    ? analysis.synergies.map((s) => `<div class="insight-item">${s}</div>`).join("")
    : `<div class="insight-item muted">加入更多武將後將自動偵測隊內技能 2 連鎖與陣容加乘。</div>`;

  const warnEl = document.getElementById("warning-list");
  warnEl.innerHTML = analysis.warnings.length
    ? analysis.warnings.map((w) => `<div class="insight-item warn">⚠️ ${escapeHtml(w)}</div>`).join("")
    : `<div class="insight-item">✅ 恭喜！目前 6 人陣容在 PvP 核心攻防維度已非常全面。</div>`;
}

function renderRecommendations(team, analysis) {
  const container = document.getElementById("recommend-list");
  if (team.length >= TEAM_SIZE) {
    container.innerHTML = `<div class="hint">隊伍已滿 6 人！如果想嘗試變陣，可先移除 1 位武將查看系統推薦替換人選。</div>`;
    return;
  }
  const recs = getRecommendations(team, analysis);
  if (recs.length === 0) {
    container.innerHTML = `<div class="hint">目前模式與篩選條件下沒有更多可推薦武將。</div>`;
    return;
  }
  container.innerHTML = "";
  for (const { hero, reasons } of recs) {
    const card = document.createElement("div");
    card.className = "rec-card";
    card.innerHTML = `
      <div>
        <div class="rec-title">${escapeHtml(hero.name)} <span class="tag tier-${hero.pvp_tier}">${hero.pvp_tier}</span> <span class="tag">${escapeHtml(hero.faction)}·${escapeHtml(hero.role_class)}</span></div>
        <div class="rec-reasons">${reasons.length ? escapeHtml(reasons.join("；")) : escapeHtml(hero.pvp_notes || "")}</div>
      </div>
      <button class="action-btn">＋ 加入</button>
    `;
    card.querySelector(".rec-title").addEventListener("click", () => openHeroModal(hero.id));
    card.querySelector(".action-btn").addEventListener("click", () => addHeroToTeam(hero.id));
    container.appendChild(card);
  }
}

function renderThreatHelper(team) {
  const chips = document.getElementById("threat-chips");
  chips.innerHTML = "";
  for (const threat of META_THREATS) {
    const btn = document.createElement("button");
    btn.className = `pill-btn ${state.selectedThreatId === threat.id ? "active" : ""}`;
    btn.textContent = threat.label;
    btn.addEventListener("click", () => {
      state.selectedThreatId = threat.id;
      renderThreatHelper(getTeamHeroes());
    });
    chips.appendChild(btn);
  }

  const active = META_THREATS.find((t) => t.id === state.selectedThreatId) || META_THREATS[0];
  const teamSet = new Set(team.map((h) => h.id));
  const countersInTeam = team.filter((h) => active.counterCheck(h));
  const ownedBenchCounters = state.heroes.filter(
    (h) => !teamSet.has(h.id) && state.ownedIds.has(h.id) && active.counterCheck(h)
  );
  const adviceBox = document.getElementById("counter-advice");
  adviceBox.innerHTML = `
    <div style="margin-bottom: 6px;">
      ${
        countersInTeam.length
          ? `✅ <strong>你目前隊伍已有反制手段：</strong>${escapeHtml(countersInTeam.map((h) => h.name).join("、"))}`
          : `⚠️ <strong>目前隊伍對「${escapeHtml(active.label)}」缺乏直接反制！</strong>`
      }
    </div>
    ${
      ownedBenchCounters.length
        ? `<div style="margin-bottom: 6px;">🎒 <strong>你倉庫裡可換上場的反制武將：</strong>${ownedBenchCounters
            .map((h) => `<span class="clickable-chip" data-hero-id="${h.id}">${state.starredIds.has(h.id) ? "⭐ " : ""}${escapeHtml(h.name)}</span>`)
            .join("")}</div>`
        : ""
    }
    <div style="color: var(--muted);">💡 建議解法：${escapeHtml(active.advice)}</div>
  `;
}

function renderBuilder() {
  state.teamIds = state.teamIds.filter((id) => {
    const h = state.heroMap.get(id);
    return h && isHeroAllowedInMode(h).allowed;
  });

  const team = getTeamHeroes();
  const analysis = analyzeTeam(team);
  renderTeamSlots(team);
  renderPicker();
  renderAnalysis(team, analysis);
  renderRecommendations(team, analysis);
  renderThreatHelper(team);
}

function renderEffects() {
  const query = document.getElementById("effect-search").value.trim().toLowerCase();
  const filter = state.effectFilter;
  const grid = document.getElementById("effects-grid");

  const providersByEffect = new Map();
  for (const h of state.heroes) {
    for (const eff of h.provides || []) {
      if (!providersByEffect.has(eff)) providersByEffect.set(eff, []);
      providersByEffect.get(eff).push(h);
    }
  }

  const list = state.effects.filter((e) => {
    if (filter === "undispellable") {
      if (!/不可/.test(e.dispellability || "")) return false;
    } else if (filter !== "all" && e.type !== filter) {
      return false;
    }
    if (query) {
      const providers = (providersByEffect.get(e.name) || []).map((h) => h.name).join(" ");
      const hay = `${e.name} ${e.description} ${e.dispellability} ${(e.tags || []).join(" ")} ${(e.counters || []).join(" ")} ${(e.countered_by || []).join(" ")} ${providers}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  if (list.length === 0) {
    grid.innerHTML = `<div class="card hint">沒有符合搜尋條件的技能狀態效果。</div>`;
    return;
  }

  grid.innerHTML = "";
  const typeText = { buff: "增益", cc: "控場", debuff: "減益", special: "特殊/破解" };

  for (const eff of list) {
    const providers = providersByEffect.get(eff.name) || [];
    const card = document.createElement("div");
    card.className = "effect-card";
    card.innerHTML = `
      <div class="effect-head">
        <div class="effect-name">${escapeHtml(eff.name)}</div>
        <div class="mini-tags" style="margin-top:0;">
          <span class="tag ${eff.type}">${typeText[eff.type] || eff.type}</span>
          <span class="tag ${/不可/.test(eff.dispellability) ? "undispellable" : ""}">${escapeHtml(eff.dispellability)}</span>
        </div>
      </div>
      <div class="effect-desc">${escapeHtml(eff.description)}</div>
      <div class="effect-meta-row">
        <strong>擁有武將：</strong>
        ${
          providers.length
            ? providers.map((h) => `<span class="clickable-chip" data-hero-id="${h.id}">${escapeHtml(h.name)}</span>`).join("")
            : "<span>—</span>"
        }
      </div>
      ${
        eff.counters?.length
          ? `<div class="effect-meta-row"><strong>克制對象：</strong>${escapeHtml(eff.counters.join("、"))}</div>`
          : ""
      }
      ${
        eff.countered_by?.length
          ? `<div class="effect-meta-row effect-meta-row--counters"><strong>🛡️ 反制方式：</strong>${renderCounteredByHtml(eff.countered_by, 8, false)}</div>`
          : ""
      }
    `;
    grid.appendChild(card);
  }
}

function renderHeroesDirectory() {
  const query = document.getElementById("hero-search").value.trim().toLowerCase();
  const faction = document.getElementById("hero-faction-filter").value;
  const element = document.getElementById("hero-element-filter")?.value || "";
  const roleClass = document.getElementById("hero-class-filter").value;
  const group = state.heroGroupTab || "emperor";
  const grid = document.getElementById("heroes-grid");
  const teamSet = new Set(state.teamIds);

  // Sync live counts on category pills
  const emperorCnt = state.heroes.filter((h) => h.rarity === "皇帝").length;
  const legacyCnt = state.heroes.filter((h) => h.rarity === "傳承王將").length;
  const specCnt = state.heroes.filter((h) => h.rarity === "功能特化").length;
  const setTxt = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(v);
  };
  setTxt("hg-count-emperor", emperorCnt);
  setTxt("hg-count-legacy", legacyCnt);
  setTxt("hg-count-specialist", specCnt);
  setTxt("hg-count-all", state.heroes.length);

  document.querySelectorAll("#hero-group-pills [data-hero-group]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.heroGroup === group);
  });

  const list = state.heroes.filter((h) => {
    if (group === "emperor" && h.rarity !== "皇帝") return false;
    if (group === "legacy" && h.rarity !== "傳承王將") return false;
    if (group === "specialist" && h.rarity !== "功能特化") return false;
    if (state.heroOwnedOnly && !state.ownedIds.has(h.id)) return false;
    if (faction && h.faction !== faction) return false;
    if (element && h.element !== element) return false;
    if (roleClass && h.role_class !== roleClass) return false;
    if (query) {
      const skillText = (h.skills || []).map((s) => `${s.name} ${s.trigger} ${s.description}`).join(" ");
      const hay = `${h.name} ${h.title} ${h.rarity} ${h.faction} ${h.element} ${h.role_class} ${(h.role_tags || []).join(" ")} ${(h.provides || []).join(" ")} ${h.pvp_notes || ""} ${skillText}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  if (list.length === 0) {
    grid.innerHTML = `<div class="card hint">沒有符合條件的武將（試試切換上方「傳承王將 / 迷宮功能特化 / 全部」分頁）。</div>`;
    return;
  }

  grid.innerHTML = "";
  for (const hero of list) {
    const inTeam = teamSet.has(hero.id);
    const isOwned = state.ownedIds.has(hero.id);
    const isStarred = state.starredIds.has(hero.id);
    const elKey = ELEMENT_CLASS_MAP[hero.element] || "phys";
    const elEmoji = ELEMENT_EMOJI_MAP[hero.element] || "⚔️";
    const rarityLabel =
      hero.rarity === "皇帝"
        ? `皇帝武將${hero.is_legacy ? " ｜ 傳承武將" : ""}`
        : hero.rarity === "傳承王將"
        ? "傳承王將"
        : "迷宮／功能特化將";
    const roleTagsHtml = (hero.role_tags || [])
      .map((rt) => `<span class="tag role-use-tag">${escapeHtml(rt)}</span>`)
      .join("");
    const card = document.createElement("div");
    card.className = `hero-card el-card-${elKey}`;
    card.innerHTML = `
      <div class="hero-card-head">
        <div class="hero-card-identity" data-hero-id="${hero.id}" style="cursor:pointer;">
          ${renderHeroAvatarHtml(hero, "lg")}
          <div>
            <div class="hero-card-name">
              ${isStarred ? "⭐ " : ""}${escapeHtml(hero.name)} <span class="tag tier-${hero.pvp_tier}">${hero.pvp_tier}</span>
              <span class="el-pill el-pill-${elKey}">${elEmoji} ${escapeHtml(hero.element)}</span>
              ${roleTagsHtml}
              ${isOwned ? `<span class="tag owned-tag">已持有</span>` : ""}
            </div>
            <div class="slot-meta">
              ${escapeHtml(hero.faction)} · ${escapeHtml(hero.role_class)} ｜ ${rarityLabel} ｜
              <span class="luck-trigger" data-luck-hero="${hero.id}">🍀 基礎幸運 ${hero.luck_base}</span>
            </div>
          </div>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button class="star-btn ${isOwned ? "active" : ""}" data-dir-own="${hero.id}" title="切換是否持有此武將">${isOwned ? "🎒 已持有" : "＋ 持有"}</button>
          <button class="star-btn ${isStarred ? "active" : ""}" data-dir-star="${hero.id}" title="標記高練度主力">⭐</button>
          <button class="action-btn" data-dir-team="${hero.id}">${inTeam ? "已在隊中" : "＋ 加入隊伍"}</button>
        </div>
      </div>
      <div class="hero-notes">${escapeHtml(hero.pvp_notes || "")}</div>
      <div class="mini-tags" title="滑鼠移過去或點擊可查看效果說明（🟢增益／🟣控場／🟠減益／🔴特殊破解）">
        ${(hero.provides || [])
          .map((e) => `<span class="tag effect-trigger ${getEffectToneClass(e)}" data-effect="${escapeHtml(e)}">${escapeHtml(e)}</span>`)
          .join("")}
      </div>
      <ul class="skill-list">
        ${(hero.skills || [])
          .map(
            (s) =>
              `<li class="${isOpenerSkill(s) ? "skill-opener" : ""}"><span class="skill-slot">技${s.slot}［${escapeHtml(s.name)}］</span>（${escapeHtml(s.trigger)}）：${highlightEffectsInText(s.description)}</li>`
          )
          .join("")}
      </ul>
      ${renderMatchupBoxHtml(hero.id, true)}
    `;
    card.querySelector(`[data-dir-own]`).addEventListener("click", () => {
      toggleOwned(hero.id);
      renderHeroesDirectory();
    });
    card.querySelector(`[data-dir-star]`).addEventListener("click", () => {
      toggleStarred(hero.id);
      renderHeroesDirectory();
    });
    card.querySelector(`[data-dir-team]`).addEventListener("click", () => {
      if (!inTeam) {
        addHeroToTeam(hero.id);
        renderHeroesDirectory();
      } else {
        switchTab("builder");
      }
    });
    grid.appendChild(card);
  }
}

function openHeroModal(heroId) {
  const hero = state.heroMap.get(heroId);
  if (!hero) return;
  hidePopover(true);
  const inTeam = state.teamIds.includes(hero.id);
  const modal = document.getElementById("hero-modal");
  const body = document.getElementById("modal-body");
  const luckInfo = getLuckBreakdown(hero);

  const elKey = ELEMENT_CLASS_MAP[hero.element] || "phys";
  const elEmoji = ELEMENT_EMOJI_MAP[hero.element] || "⚔️";
  const sourceLink =
    hero.source_folder &&
    hero.source_folder !== "meta-preset" &&
    !hero.source_folder.startsWith("in-game") &&
    !hero.source_folder.includes("InGame")
      ? `<a href="https://github.com/aarotang/tk-utils/blob/main/announcements/${encodeURIComponent(hero.source_folder)}/README.md" target="_blank" rel="noopener">查看原始公告截圖 ↗</a>`
      : `<span class="hint">📖 遊戲內圖鑑實錄</span>`;
  const modalRarityTag =
    hero.rarity === "皇帝" ? "皇帝武將" : hero.rarity === "傳承王將" ? "傳承王將" : "迷宮／功能特化";

  body.innerHTML = `
    <div class="modal-hero-head">
      ${renderHeroAvatarHtml(hero, "xl")}
      <div>
        <h2 style="margin-bottom: 6px;">${escapeHtml(hero.name)}</h2>
        <div class="mini-tags" style="margin-bottom: 0;">
          <span class="tag tier-${hero.pvp_tier}">${hero.pvp_tier}</span>
          <span class="tag">${escapeHtml(modalRarityTag)}</span>
          ${hero.is_legacy && hero.rarity === "皇帝" ? `<span class="tag undispellable">傳承武將</span>` : ""}
          ${(hero.role_tags || []).map((rt) => `<span class="tag role-use-tag">${escapeHtml(rt)}</span>`).join("")}
          <span class="tag">${escapeHtml(hero.faction)}</span>
          <span class="el-pill el-pill-${elKey}">${elEmoji} ${escapeHtml(hero.element)}</span>
          <span class="tag">${escapeHtml(hero.role_class)}</span>
          <span class="tag luck-trigger" data-luck-hero="${hero.id}">🍀 基礎幸運 ${hero.luck_base}</span>
        </div>
      </div>
    </div>
    <div class="hint" style="margin-bottom: 12px;">🍀 幸運算式：${escapeHtml(luckInfo.formula)}</div>
    <div class="hero-notes" style="margin-bottom: 12px;">${escapeHtml(hero.pvp_notes || "")}</div>
    ${
      hero.provides?.length
        ? `<div class="mini-tags" style="margin-bottom: 12px;">${hero.provides
            .map((e) => `<span class="tag effect-trigger ${getEffectToneClass(e)}" data-effect="${escapeHtml(e)}">${escapeHtml(e)}</span>`)
            .join("")}</div>`
        : ""
    }
    ${
      hero.triggers_on?.length
        ? `<p style="font-size:0.85rem; margin-bottom: 10px;">🔗 <strong>條件觸發需求：</strong>${escapeHtml(hero.triggers_on.join("、"))}</p>`
        : ""
    }
    <ul class="skill-list" style="margin-bottom: 14px;">
      ${(hero.skills || [])
        .map(
          (s) =>
            `<li class="${isOpenerSkill(s) ? "skill-opener" : ""}"><span class="skill-slot">技能${s.slot}［${escapeHtml(s.name)}］</span>（${escapeHtml(s.trigger)}）：${highlightEffectsInText(s.description)}</li>`
        )
        .join("")}
    </ul>
    <div style="margin-bottom: 14px;">${renderMatchupBoxHtml(hero.id, false)}</div>
    <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
      ${sourceLink}
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button id="modal-own-toggle" class="star-btn ${state.ownedIds.has(hero.id) ? "active" : ""}">${state.ownedIds.has(hero.id) ? "🎒 已持有" : "＋ 標記持有"}</button>
        <button id="modal-star-toggle" class="star-btn ${state.starredIds.has(hero.id) ? "active" : ""}">${state.starredIds.has(hero.id) ? "⭐ 主力" : "☆ 設為主力"}</button>
        <button id="modal-team-toggle" class="action-btn">${inTeam ? "從 6 人隊伍移出" : "＋ 加入 6 人隊伍"}</button>
      </div>
    </div>
  `;

  body.querySelector("#modal-own-toggle").addEventListener("click", () => {
    toggleOwned(hero.id);
    openHeroModal(hero.id);
  });
  body.querySelector("#modal-star-toggle").addEventListener("click", () => {
    toggleStarred(hero.id);
    openHeroModal(hero.id);
  });
  body.querySelector("#modal-team-toggle").addEventListener("click", () => {
    if (inTeam) removeHeroFromTeam(hero.id);
    else addHeroToTeam(hero.id);
    closeModal();
  });

  modal.classList.remove("hidden");
}

function closeModal() {
  document.getElementById("hero-modal").classList.add("hidden");
}

/* ===== MY ROSTER & MULTI-ACCOUNT PROFILES (localStorage Persistence) ===== */

function getAccountProfile(accountId = state.activeAccountId) {
  return ACCOUNT_PROFILES.find((p) => p.id === accountId) || ACCOUNT_PROFILES[0];
}

function getRosterStorageKey(accountId = state.activeAccountId) {
  return accountId === "long_zhi_qi" ? ROSTER_STORAGE_KEY : `tk_utils_roster_${accountId}_v1`;
}

function getVsMyStorageKey(accountId = state.activeAccountId) {
  return accountId === "long_zhi_qi" ? VS_MY_STORAGE_KEY : `tk_utils_vs_my_${accountId}_v1`;
}

function loadRoster() {
  const profile = getAccountProfile();
  let loaded = false;
  try {
    const raw = localStorage.getItem(getRosterStorageKey(profile.id));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.owned)) {
        state.ownedIds = new Set(parsed.owned.filter((id) => state.heroMap.has(id)));
        state.starredIds = new Set(
          (parsed.starred || []).filter((id) => state.heroMap.has(id) && state.ownedIds.has(id))
        );
        state.onlyOwned = Boolean(parsed.onlyOwned);
        if (typeof parsed.vsRosterOnly === "boolean") {
          state.vsRosterOnly = parsed.vsRosterOnly;
        }
        loaded = true;
      }
    }
  } catch (_) {
    // Ignore storage errors (e.g. private browsing)
  }

  if (!loaded) {
    const defOwned = profile.defaultOwnedIds ?? DEFAULT_OWNED_IDS;
    const defStarred = profile.defaultStarredIds ?? DEFAULT_STARRED_IDS;
    state.ownedIds = new Set(defOwned.filter((id) => state.heroMap.has(id)));
    state.starredIds = new Set(defStarred.filter((id) => state.heroMap.has(id)));
    state.onlyOwned = false;
    state.vsRosterOnly = true;
  }
  syncRosterButtons();
}

function saveRoster() {
  try {
    localStorage.setItem(
      getRosterStorageKey(),
      JSON.stringify({
        owned: [...state.ownedIds],
        starred: [...state.starredIds],
        onlyOwned: state.onlyOwned,
        vsRosterOnly: state.vsRosterOnly,
      })
    );
  } catch (_) {
    // Ignore quota/storage errors
  }
  syncRosterButtons();
}

function renderAccountSwitcher() {
  const el = document.getElementById("vs-account-switcher");
  if (!el) return;
  el.innerHTML = ACCOUNT_PROFILES.map(
    (p) =>
      `<button class="acct-btn ${p.id === state.activeAccountId ? "active" : ""}" data-acct-id="${p.id}" title="${escapeHtml(p.title)}">${p.label}</button>`
  ).join("");
  el.querySelectorAll("[data-acct-id]").forEach((btn) => {
    btn.addEventListener("click", () => switchAccountProfile(btn.dataset.acctId));
  });
}

function switchAccountProfile(accountId) {
  const target = getAccountProfile(accountId);
  if (target.id === state.activeAccountId) return;
  saveRoster();
  saveVsMyTeam();
  state.activeAccountId = target.id;
  try {
    localStorage.setItem(ACTIVE_ACCOUNT_STORAGE_KEY, target.id);
  } catch (_) {
    // ignore
  }
  loadRoster();
  state.vsMyIds = loadVsMyTeam(target.defaultMyIds);
  renderAccountSwitcher();
  renderBuilder();
  renderVersus();
  renderHeroesDirectory();
}

function syncRosterButtons() {
  const badge = document.getElementById("owned-count-badge");
  if (badge) badge.textContent = String(state.ownedIds.size);

  const toggleBtn = document.getElementById("toggle-owned-btn");
  if (toggleBtn) toggleBtn.classList.toggle("active", state.onlyOwned);

  const vsBtn = document.getElementById("vs-roster-only-btn");
  if (vsBtn) {
    vsBtn.classList.toggle("active", state.vsRosterOnly);
    vsBtn.textContent = `🎒 換人僅用我的武將 (${state.ownedIds.size})`;
  }

  const dirBtn = document.getElementById("hero-owned-only-btn");
  if (dirBtn) dirBtn.classList.toggle("active", state.heroOwnedOnly);
}

function toggleOwned(heroId) {
  if (state.ownedIds.has(heroId)) {
    state.ownedIds.delete(heroId);
    state.starredIds.delete(heroId);
  } else {
    state.ownedIds.add(heroId);
  }
  saveRoster();
  renderBuilder();
  renderVersus();
}

function toggleStarred(heroId) {
  if (state.starredIds.has(heroId)) {
    state.starredIds.delete(heroId);
  } else {
    state.ownedIds.add(heroId);
    state.starredIds.add(heroId);
  }
  saveRoster();
  renderBuilder();
  renderVersus();
}

function applyDefaultRoster() {
  state.ownedIds = new Set(DEFAULT_OWNED_IDS.filter((id) => state.heroMap.has(id)));
  state.starredIds = new Set(DEFAULT_STARRED_IDS.filter((id) => state.heroMap.has(id)));
  saveRoster();
  renderRosterModal();
  renderBuilder();
  renderVersus();
  renderHeroesDirectory();
}

function openRosterModal() {
  hidePopover(true);
  renderRosterModal();
  document.getElementById("roster-modal").classList.remove("hidden");
}

function closeRosterModal() {
  document.getElementById("roster-modal").classList.add("hidden");
}

function renderRosterModal() {
  const stats = document.getElementById("roster-modal-stats");
  stats.textContent = `已持有 ${state.ownedIds.size} 位 ｜ 主力 ${state.starredIds.size} 位`;

  const query = (document.getElementById("roster-search")?.value || "").trim().toLowerCase();
  const grid = document.getElementById("roster-grid");
  grid.innerHTML = "";

  const list = state.heroes
    .filter((h) => {
      if (!query) return true;
      const hay = `${h.name} ${h.faction} ${h.element} ${h.role_class} ${h.rarity}`.toLowerCase();
      return hay.includes(query);
    })
    .sort((a, b) => {
      const sa = state.starredIds.has(a.id) ? 0 : state.ownedIds.has(a.id) ? 1 : 2;
      const sb = state.starredIds.has(b.id) ? 0 : state.ownedIds.has(b.id) ? 1 : 2;
      if (sa !== sb) return sa - sb;
      return (TIER_RANK[a.pvp_tier] ?? 9) - (TIER_RANK[b.pvp_tier] ?? 9);
    });

  for (const hero of list) {
    const isOwned = state.ownedIds.has(hero.id);
    const isStarred = state.starredIds.has(hero.id);
    const item = document.createElement("div");
    item.className = `roster-item ${isOwned ? "owned" : ""} ${isStarred ? "starred" : ""}`;
    item.innerHTML = `
      <div class="roster-item__left">
        <span class="roster-check">${isOwned ? "✓" : ""}</span>
        <div style="min-width:0;">
          <div class="picker-name">
            <span>${escapeHtml(hero.name)}</span>
            <span class="tag tier-${hero.pvp_tier}">${hero.pvp_tier}</span>
          </div>
          <div class="picker-sub">${escapeHtml(hero.faction)} · ${escapeHtml(hero.element)} · ${escapeHtml(hero.role_class)}</div>
        </div>
      </div>
      <button class="star-btn ${isStarred ? "active" : ""}" title="設為高練度主力">⭐</button>
    `;

    item.addEventListener("click", (ev) => {
      if (ev.target.closest(".star-btn")) return;
      toggleOwned(hero.id);
      renderRosterModal();
    });
    item.querySelector(".star-btn").addEventListener("click", (ev) => {
      ev.stopPropagation();
      toggleStarred(hero.id);
      renderRosterModal();
    });
    grid.appendChild(item);
  }
}

/* ===== 6v6 PvP VERSUS MATCHUP ANALYZER & SWAP ENGINE ===== */

function findDirectCounters(attackers, defenders) {
  const hits = [];
  for (const atk of attackers) {
    for (const skill of atk.skills || []) {
      for (const rule of SKILL_COUNTER_RULES) {
        if (!rule.sourceMatch(skill)) continue;
        const matchedTargets = [];
        for (const def of defenders) {
          const defSlots = [];
          for (const ds of def.skills || []) {
            if (rule.targetMatch(ds)) defSlots.push(ds.slot);
          }
          if (defSlots.length > 0) {
            matchedTargets.push({ hero: def, slots: defSlots });
          }
        }
        if (matchedTargets.length > 0) {
          hits.push({
            attacker: atk,
            slot: skill.slot,
            skillName: skill.name,
            ruleId: rule.id,
            reason: rule.reason,
            targets: matchedTargets,
          });
        }
      }
    }
  }
  return hits;
}

function evaluateTeamVsTeam(myTeam, enemyTeam) {
  const myAnalysis = analyzeTeam(myTeam);
  const enemyAnalysis = analyzeTeam(enemyTeam);
  const luckDiff = myAnalysis.totalLuck - enemyAnalysis.totalLuck;

  const myCounters = findDirectCounters(myTeam, enemyTeam);
  const enemyCounters = findDirectCounters(enemyTeam, myTeam);

  const myHas = (fn) => myTeam.some(fn);
  const enemyHas = (fn) => enemyTeam.some(fn);
  const myProvides = new Set(myTeam.flatMap((h) => h.provides || []));
  const enemyProvides = new Set(enemyTeam.flatMap((h) => h.provides || []));

  const alerts = [];
  let threatPenalty = 0;

  // 1. Enemy Xi Shi + Zhou Yu healing/invincible engine
  if (enemyHas((h) => h.id === "xi_shi") && enemyHas((h) => h.id === "zhou_yu")) {
    const hasAntiHeal = myProvides.has("不朽");
    const feedsZhouYu = myTeam.filter((h) =>
      (h.skills || []).some((s) => /減少攻速|降攻速|口渴|精疲力竭|遲緩|冰玉|冷凍/.test(s.description || ""))
    );
    if (!hasAntiHeal) {
      threatPenalty += 16;
      alerts.push({
        level: "danger",
        text: "🚨 敵方「西施＋周瑜」百萬治療永動機！我方缺少「不朽（李牧／西王母／姜維）」反治療，容易打不動對面回血。",
      });
    } else {
      alerts.push({
        level: "ok",
        text: "✅ 敵方有「西施＋周瑜」補血體系，我方已帶「不朽」可將部分治療轉為傷害並壓制續航！",
      });
    }
    if (feedsZhouYu.length >= 2) {
      threatPenalty += 6;
      alerts.push({
        level: "warn",
        text: `⚠️ 我方 ${feedsZhouYu.map((h) => h.name).join("、")} 帶有降攻速／冰凍，會較常觸發對面周瑜技 3［永恆的旋律］無敵補血；建議配持續無效化（李牧詛咒／貂蟬破裂）扒掉無敵。`,
      });
    }
  }

  // 2. Enemy Xiahou Yuan high-evasion combo
  const enemyHighEvasion =
    enemyHas((h) => h.id === "xiahou_yuan" || h.id === "jiang_wei") &&
    (enemyHas((h) => h.capabilities?.combo_engine) || enemyHas((h) => h.id === "xiahou_yuan"));
  if (enemyHighEvasion) {
    const antiEvadeHolders = myTeam.filter(
      (h) =>
        h.capabilities?.anti_evasion ||
        (h.provides || []).some((p) => ["封鎖", "破裂", "詛咒"].includes(p))
    );
    if (antiEvadeHolders.length === 0) {
      threatPenalty += 18;
      alerts.push({
        level: "danger",
        text: "🚨 敵方高迴避體系（夏侯淵／姜維）！我方缺少反迴避或持續無效化（劉備封鎖／貂蟬破裂／李牧詛咒），實戰極易狂出「迴避」零傷害。",
      });
    } else {
      alerts.push({
        level: "ok",
        text: `✅ 面對敵方高迴避體系，我方已有 ${antiEvadeHolders.map((h) => h.name).join("、")} 可持續清除迴避增益！`,
      });
    }
  }

  // 3. Enemy heavy AoE pierce vs My anti-pierce 100%
  const enemyAoEPiercers = enemyTeam.filter((h) =>
    (h.skills || []).some((s) => /全體.*穿透傷害/.test(s.description || ""))
  );
  if (enemyAoEPiercers.length >= 2) {
    if (myAnalysis.antiPierceHolders.length === 0) {
      threatPenalty += 16;
      alerts.push({
        level: "danger",
        text: `🚨 敵方有 ${enemyAoEPiercers.length} 位全體穿透爆發（${enemyAoEPiercers.slice(0, 4).map((h) => h.name).join("、")}），遊戲內「普通無敵擋不住穿透攻擊」！務必帶「穿透傷害減少 100%」（王昭君／西施／劉備）。`,
      });
    } else {
      alerts.push({
        level: "ok",
        text: `✅ 我方有 ${myAnalysis.antiPierceHolders.map((h) => h.name).join("、")} 提供不可無效化「穿透傷害減少 100%」，可硬扛對面穿透核彈。`,
      });
    }
  }

  // 4. Enemy Cleopatra revive & drought
  if (enemyHas((h) => h.id === "cleopatra")) {
    if (!myAnalysis.coverage.anti_revive.length) {
      threatPenalty += 14;
      alerts.push({
        level: "danger",
        text: "🚨 敵方有「克利奧帕特拉（法老的近衛隊＋乾旱）」！我方缺少「張飛（湮滅）」清除已觸發死亡技，殘血極易被反殺。",
      });
    }
    if (!myProvides.has("金剛不壞")) {
      threatPenalty += 8;
      alerts.push({
        level: "warn",
        text: "⚠️ 敵方克利奧帕特拉的「乾旱」不可淨化，建議保留張飛／西施提供「金剛不壞」避免元氣被鎖死 50%。",
      });
    }
  }

  // 5. Enemy Cao Cao poison_name
  if (enemyHas((h) => h.id === "cao_cao") && !myProvides.has("金剛不壞")) {
    threatPenalty += 12;
    alerts.push({
      level: "danger",
      text: "🚨 敵方曹操開場不可淨化「鴆名（內鬨）」，我方缺少「金剛不壞（張飛／西施）」極易自相殘殺。",
    });
  }

  // 6. Enemy Zhang Liang punishing disarm/shatter
  if (enemyHas((h) => h.id === "zhang_liang")) {
    const shatterers = myTeam.filter((h) =>
      (h.provides || []).some((p) => ["解除武裝", "粉碎鎧甲", "粉碎武器"].includes(p))
    );
    if (shatterers.length >= 2) {
      threatPenalty += 8;
      alerts.push({
        level: "warn",
        text: `⚠️ 敵方張良技 3 專反制解除武裝／粉碎類！我方 ${shatterers.map((h) => h.name).join("、")} 會幫對面頻繁觸發全隊無敵與增氣。`,
      });
    }
  }

  // 7. Enemy Sun Quan Backflow reflecting CC
  if (enemyHas((h) => h.id === "sun_quan")) {
    const hasDot = [...myProvides].some((p) => ["猛毒", "聖炎", "瓦解", "雷擊", "極雷", "侵蝕", "魅惑"].includes(p));
    const hasMutation = myProvides.has("異變");
    if (!hasDot && !hasMutation) {
      threatPenalty += 6;
      alerts.push({
        level: "warn",
        text: "⚠️ 敵方孫權開場有不可無效化「忍耐＋逆流」，建議帶持續比例傷（李牧侵蝕／孫權聖炎／孟獲猛毒）或「異變」破解。",
      });
    }
  }

  // 8. Enemy heavy energy denial
  const enemyDeniers = enemyTeam.filter((h) => h.capabilities?.energy_denial);
  if (enemyDeniers.length >= 3 && myAnalysis.coverage.energy_engine.length < 2) {
    threatPenalty += 8;
    alerts.push({
      level: "warn",
      text: `⚠️ 敵方有 ${enemyDeniers.length} 位斷氣角（${enemyDeniers.slice(0, 4).map((h) => h.name).join("、")}），建議至少配 2 位回氣／增氣核心防大招卡死。`,
    });
  }

  // 9. Enemy Zhou Yu (+ Daji) Curse stripping opening dmg-reduction & buffs (Real-battle verified 2026-12-05)
  if (enemyHas((h) => h.id === "zhou_yu")) {
    const doubleCurse = enemyHas((h) => h.id === "daji");
    if (doubleCurse) {
      threatPenalty += 12;
      alerts.push({
        level: "danger",
        text: "🚨 敵方「周瑜＋妲己」雙詛咒持續無效化＋多重抽氣！極易 10 秒完封（萌萌小錦實戰驗證），前排／核心務必優先配「開場無敵」靈獸（可被無效化的開場減傷 30% 會被秒扒）。",
      });
    } else {
      alerts.push({
        level: "warn",
        text: "⚠️ 敵方周瑜自帶「深淵／詛咒（持續無效化）」，前排靈獸優先帶「開場無敵」避首波傷害；單靠可被無效化的「開場減傷 30%」在實戰中極易被提前清掉。",
      });
    }
  }

  // 10. Enemy Chi You full-team 6s Invincibility vs Continuous Dispel (Real-battle A/B verified vs 一股清流)
  if (enemyHas((h) => h.id === "chi_you")) {
    const continuousDispellers = myTeam.filter((h) =>
      (h.provides || []).some((p) => ["詛咒", "破裂", "封鎖"].includes(p))
    );
    if (continuousDispellers.length === 0) {
      threatPenalty += 12;
      alerts.push({
        level: "danger",
        text: "🚨 敵方蚩尤提供全隊 6 秒無敵！我方缺少持續無效化（李牧詛咒／貂蟬破裂／劉備封鎖），實戰極易打不穿無敵被 11 秒反殺（一股清流實戰 A/B 驗證：上李牧 90.9 萬逆轉勝 vs 換諸葛亮 11 秒 0 殺敗北）。",
      });
    } else {
      alerts.push({
        level: "ok",
        text: `✅ 面對敵方蚩尤全隊無敵，我方已有 ${continuousDispellers.map((h) => h.name).join("、")} 可持續扒除無敵！`,
      });
    }
  }

  // 11. Enemy slow high-heal tank wall (Yang Guifei + Cleopatra/Dong Zhuo) -> Zhuge Liang / Li Mu counter tip
  if (
    enemyHas((h) => h.id === "yang_guifei") &&
    (enemyHas((h) => h.id === "cleopatra") || enemyHas((h) => h.id === "dong_zhuo"))
  ) {
    const hasLiMuOrZGL = myHas((h) => h.id === "li_mu" || h.id === "zhuge_liang");
    if (hasLiMuOrZGL) {
      alerts.push({
        level: "ok",
        text: "✅ 敵方屬高補血持久坦隊（楊貴妃＋豔后／董卓），我方已有李牧（不朽反治療）或諸葛亮（不可淨化寂靜控場），即使對方特典較高、只要缺現代紅攻爆發角，仍可下剋上磨贏（Jozilla 131 特典實戰驗證）！",
      });
    } else {
      threatPenalty += 8;
      alerts.push({
        level: "warn",
        text: "⚠️ 敵方有楊貴妃高補血坦陣，建議上李牧（不朽反治療）或諸葛亮（不可淨化寂靜）壓制對面回血循環。",
      });
    }
  }

  // 12. Enemy Zhou Yu (Abyss) + Dong Zhuo (Mutation) trap counter vs Sun Quan / Invincible teams (Real-battle verified vs -BB- 80 perks)
  if (enemyHas((h) => h.id === "zhou_yu") && enemyHas((h) => h.id === "dong_zhuo")) {
    const hasSunQuan = myHas((h) => h.id === "sun_quan");
    threatPenalty += hasSunQuan ? 12 : 7;
    alerts.push({
      level: "danger",
      text: "🚨 敵方「周瑜（深淵）＋董卓（異變）」是孫權逆流與開場減傷／無敵隊的頭號越級天敵！實戰驗證（vs -BB-）即使對手僅 80 特典且杜預 0 符文裸奔，只要搶走 0 秒先手就能 12 秒 6-0 鎖死全場；務必靠高幸運／靈獸頓悟『開場恩寵（不可無效化免疫降氣/吸氣）』或『開場疾風』搶回先手！",
    });
  }

  // 13. Enemy Sima Yi (Delusion + Panic, Undispellable) reversing our opening energy recovery (Real-battle verified vs SambalStingray 154 perks)
  if (enemyHas((h) => h.id === "sima_yi")) {
    const myEnergyRecs = myTeam.filter((h) =>
      ["sun_quan", "sun_jian", "wang_zhaojun", "liu_bei", "xi_shi", "sun_wu"].includes(h.id)
    );
    if (myEnergyRecs.length >= 2) {
      threatPenalty += 12;
      alerts.push({
        level: "danger",
        text: `🚨 敵方司馬懿（不可淨化「妄想」＋「恐慌」）：會將我方 ${myEnergyRecs.map((h) => h.name).join("／")} 的開場回氣直接反轉為扣氣並降防！實戰驗證（vs SambalStingray 154 特典全紅+2）會在 4 秒內 0 招蒸發；若敵方全紅+1/+2 強烈建議避戰，硬打需靠先手金剛不壞或靈獸『開場恩寵』防扣氣。`,
      });
    } else {
      threatPenalty += 6;
      alerts.push({
        level: "warn",
        text: "⚠️ 敵方司馬懿自帶不可淨化「妄想（反轉回氣）」與「恐慌」，開場容易壓制我方元氣循環與防禦。",
      });
    }
  }

  // Weighted composite 6v6 matchup score (used for verdict & swap simulation)
  const myCounterPts = myCounters.reduce((s, c) => s + Math.min(3, c.targets.length) * 3.5, 0);
  const enemyCounterPts = enemyCounters.reduce((s, c) => s + Math.min(3, c.targets.length) * 3.0, 0);
  const score = Math.round(
    myAnalysis.score * 0.7 +
      luckDiff * 3.2 +
      (myCounterPts - enemyCounterPts) * 0.65 -
      threatPenalty +
      myAnalysis.synergies.length * 3
  );

  return {
    myAnalysis,
    enemyAnalysis,
    luckDiff,
    myCounters,
    enemyCounters,
    alerts,
    threatPenalty,
    score,
  };
}

function computeSwapSuggestions(myTeam, enemyTeam) {
  if (myTeam.length !== TEAM_SIZE || enemyTeam.length === 0) return [];
  const baseEval = evaluateTeamVsTeam(myTeam, enemyTeam);
  const mySet = new Set(myTeam.map((h) => h.id));

  const useRoster = state.vsRosterOnly && state.ownedIds.size > 0;
  const candidates = state.heroes.filter((h) => {
    if (mySet.has(h.id)) return false;
    if (useRoster && !state.ownedIds.has(h.id)) return false;
    return true;
  });

  const bestByCand = new Map();
  for (let i = 0; i < myTeam.length; i++) {
    const dropHero = myTeam[i];
    for (const cand of candidates) {
      const nextTeam = [...myTeam];
      nextTeam[i] = cand;
      const nextEval = evaluateTeamVsTeam(nextTeam, enemyTeam);

      const tierBonus = (h) => (h.pvp_tier === "T0" ? 6 : h.pvp_tier === "T1" ? 2 : 0);
      const undispComboBonus = (h) =>
        (h.provides || []).includes("連擊100%(不可無效化)") ? 6 : 0;
      const starBonus = state.starredIds.has(cand.id) ? 4 : 0;
      const dropStarPenalty = state.starredIds.has(dropHero.id) ? -4 : 0;
      const delta =
        nextEval.score -
        baseEval.score +
        (tierBonus(cand) - tierBonus(dropHero)) +
        (undispComboBonus(cand) - undispComboBonus(dropHero)) +
        starBonus +
        dropStarPenalty;
      if (delta < 5) continue;

      const reasons = [];
      if (nextEval.threatPenalty < baseEval.threatPenalty) {
        reasons.push(`化解致命威脅（風險 -${baseEval.threatPenalty - nextEval.threatPenalty}）`);
      }
      if (nextEval.luckDiff > baseEval.luckDiff) {
        reasons.push(`先手幸運 +${nextEval.luckDiff - baseEval.luckDiff}`);
      }
      const myNewCounterHits = nextEval.myCounters.filter((c) => c.attacker.id === cand.id);
      if (myNewCounterHits.length > 0) {
        const sample = myNewCounterHits[0];
        reasons.push(
          `${cand.name} 技${sample.slot}「${sample.reason}」直壓 ${sample.targets
            .slice(0, 3)
            .map((t) => t.hero.name)
            .join("、")}`
        );
      }
      if (nextEval.myAnalysis.score > baseEval.myAnalysis.score) {
        reasons.push(`隊伍體檢評分 +${nextEval.myAnalysis.score - baseEval.myAnalysis.score}`);
      }
      if (state.starredIds.has(cand.id)) {
        reasons.push("⭐ 你的高練度主力");
      }

      const prev = bestByCand.get(cand.id);
      if (!prev || delta > prev.delta) {
        bestByCand.set(cand.id, {
          dropHero,
          addHero: cand,
          dropIndex: i,
          delta,
          nextLuck: nextEval.myAnalysis.totalLuck,
          reasons: reasons.slice(0, 3),
        });
      }
    }
  }

  return [...bestByCand.values()].sort((a, b) => b.delta - a.delta).slice(0, 4);
}

function saveVsMyTeam() {
  try {
    localStorage.setItem(getVsMyStorageKey(), JSON.stringify(state.vsMyIds));
  } catch (_) {
    // ignore storage errors
  }
}

function loadVsMyTeam(fallbackIds) {
  const profile = getAccountProfile();
  try {
    const raw = localStorage.getItem(getVsMyStorageKey(profile.id));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const valid = parsed.filter((id) => state.heroMap.has(id)).slice(0, TEAM_SIZE);
        if (valid.length > 0 || profile.id === "account_3") return valid;
      }
    }
  } catch (_) {
    // fallback
  }
  const def = (profile.defaultMyIds || []).filter((id) => state.heroMap.has(id)).slice(0, TEAM_SIZE);
  return def.length > 0 ? def : [...(fallbackIds || [])].slice(0, TEAM_SIZE);
}

function getActiveEnemySlot() {
  return state.vsEnemies[state.vsActiveEnemyIdx] || state.vsEnemies[0];
}

function syncActiveEnemyIds() {
  state.vsEnemyIds = getActiveEnemySlot().ids;
}

function selectActiveEnemy(idx) {
  state.vsActiveEnemyIdx = Math.max(0, Math.min(2, idx));
  syncActiveEnemyIds();
  setVersusTarget("enemy");
  renderVersus();
}

function toggleVersusHero(heroId) {
  const isMy = state.vsTarget === "my";
  if (isMy) {
    if (state.vsMyIds.includes(heroId)) {
      state.vsMyIds = state.vsMyIds.filter((id) => id !== heroId);
    } else if (state.vsMyIds.length < TEAM_SIZE) {
      state.vsMyIds.push(heroId);
    }
    saveVsMyTeam();
    renderVersus();
    return;
  }

  const slot = getActiveEnemySlot();
  if (slot.ids.includes(heroId)) {
    slot.ids = slot.ids.filter((id) => id !== heroId);
  } else if (slot.ids.length < TEAM_SIZE) {
    slot.ids.push(heroId);
    // Auto-advance to the next incomplete opponent when reaching 6 heroes
    if (state.vsAutoNext && slot.ids.length >= TEAM_SIZE) {
      const nextIdx = state.vsEnemies.findIndex((e, i) => i > state.vsActiveEnemyIdx && e.ids.length < TEAM_SIZE);
      if (nextIdx !== -1) {
        state.vsActiveEnemyIdx = nextIdx;
      }
    }
  }
  syncActiveEnemyIds();
  renderVersus();
}

function estimateBlitzWinRate(myTeam, enemyTeam, perkTierKey = "mid") {
  if (!myTeam.length || !enemyTeam.length) {
    return null;
  }
  const ev = evaluateTeamVsTeam(myTeam, enemyTeam);
  const enemyHas = (id) => enemyTeam.some((h) => h.id === id);
  const myHas = (id) => myTeam.some((h) => h.id === id);
  const perkMeta = PERK_TIERS.find((p) => p.key === perkTierKey) || PERK_TIERS[1];

  // Calibrated against 13 real PvP battles (incl. 2026-12-09 3-match double-anti-pierce & 30-perk Sima Yi lessons)
  let pct = 58;

  // 1. Perk / Rune hardware gap
  pct += perkMeta.delta;

  // 2. Real-battle verified lethal combos & favorable matchups
  const hasZhouYu = enemyHas("zhou_yu");
  const hasHanXin = enemyHas("han_xin");
  const hasDongZhuo = enemyHas("dong_zhuo");
  const hasDaji = enemyHas("daji");
  const hasCleo = enemyHas("cleopatra");
  const hasXiShi = enemyHas("xi_shi");
  const hasLiuBei = enemyHas("liu_bei");
  const hasWangZhaojun = enemyHas("wang_zhaojun");
  const hasFuXi = enemyHas("fu_xi");
  const hasYuJi = enemyHas("yu_ji");
  const hasQinShiHuang = enemyHas("qin_shi_huang");
  const hasWenChou = enemyHas("wen_chou");
  const hasChiYou = enemyHas("chi_you");
  const hasJiangWei = enemyHas("jiang_wei");
  const hasXHY = enemyHas("xiahou_yuan");
  const hasSimaYi = enemyHas("sima_yi");
  const hasCaoCao = enemyHas("cao_cao");
  const hasSunWu = enemyHas("sun_wu");
  const hasLuBuOverlord = enemyHas("lu_bu_overlord");
  const hasDaQiao = enemyHas("da_qiao");
  const enemyHasCombo = enemyTeam.some((h) => h.capabilities?.combo_engine || ["du_yu", "meng_huo", "liu_bang", "wen_chou"].includes(h.id));
  const myHasLiMu = myHas("li_mu");
  const myHasSunQuan = myHas("sun_quan");
  const myHasZhuge = myHas("zhuge_liang");
  const myHasDispeller = myTeam.some((h) =>
    (h.provides || []).some((p) => ["詛咒", "破裂", "封鎖"].includes(p))
  );
  const myEnergyRecoverers = myTeam.filter((h) =>
    ["sun_quan", "sun_jian", "wang_zhaojun", "liu_bei", "xi_shi", "sun_wu"].includes(h.id)
  );
  const enemyOldFront = enemyTeam.filter((h) => OLD_GEN_FRONTLINER_IDS.has(h.id));
  const myOldFront = myTeam.filter((h) => OLD_GEN_FRONTLINER_IDS.has(h.id));

  const reasons = [];

  if (hasZhouYu && hasDongZhuo) {
    pct -= myHasSunQuan ? 22 : 14;
    reasons.push("🚨 周瑜＋董卓天敵鏈（廢逆流＋深淵鎖死）");
  } else if (hasZhouYu && hasDaji) {
    pct -= 20;
    reasons.push("🚨 周瑜＋妲己雙詛咒抽氣");
  } else if (hasZhouYu && hasHanXin) {
    pct -= 18;
    reasons.push("🚨 周瑜＋韓信雙深淵詛咒切後排");
  } else if (hasZhouYu && hasLiuBei) {
    pct -= 16;
    reasons.push("🚨 周瑜深淵＋劉備 100% 抗穿透/封鎖雙核！");
  } else if (hasZhouYu && hasSunWu) {
    pct -= 15;
    reasons.push(
      !hasLuBuOverlord && !hasSimaYi && myHasSunQuan
        ? "🚨 周瑜＋孫武 0 秒無敵點火鏈（孫權主隊大劣，敵無呂布/司馬懿時改【下孫權➜上諸葛亮】可 5-0 反殺！）"
        : "🚨 周瑜＋孫武 0 秒無敵點火鏈（孫武狂奔淨化無限觸發周瑜全隊無敵＋回血！）"
    );
  } else if (hasZhouYu && hasCleo) {
    pct -= 14;
    reasons.push("⚠️ 周瑜＋豔后控氣續航");
  } else if (hasZhouYu) {
    pct -= 8;
    reasons.push("⚠️ 敵有周瑜深淵扒減傷");
  } else if (hasHanXin) {
    pct -= 9;
    reasons.push("⚠️ 敵有韓信（開場詛咒＋大招切後排深淵！）");
  }

  if (hasZhouYu && hasCaoCao) {
    pct -= 6;
    reasons.push("⚠️ 周瑜深淵＋曹操鴆名雙控壓制");
  }

  if (hasSimaYi) {
    if (myEnergyRecoverers.length >= 2) {
      pct -= 24;
      reasons.unshift("🚨 敵有司馬懿（妄想反轉回氣＋高爆）：實戰曾單轟 49.7 萬鎖死全隊！");
    } else {
      pct -= 12;
      reasons.push("⚠️ 敵有司馬懿（妄想＋恐慌不可淨化）");
    }
  }

  const enemyAntiPierceNames = [
    hasLiuBei ? "劉備" : null,
    hasXiShi ? "西施" : null,
    hasWangZhaojun ? "王昭君" : null,
  ].filter(Boolean);
  const hasDoubleAntiPierce = enemyAntiPierceNames.length >= 2;

  if (hasZhouYu && hasQinShiHuang) {
    pct -= 8;
    reasons.push("⚠️ 周瑜＋重做秦始皇（秦始皇 S2 全隊活力觸發周瑜無敵鏈，務必留李牧不朽反殺！）");
  }

  if (hasDoubleAntiPierce) {
    const antiPierceExtra = (hasFuXi || hasYuJi || hasCleo) ? 5 : 0;
    pct -= 28 + antiPierceExtra;
    reasons.unshift(
      `🚨 敵方「${enemyAntiPierceNames.join("＋")}」雙 100% 抗穿透${hasYuJi ? "＋虞姬狂洗大招" : hasFuXi ? "＋伏羲核爆" : hasCleo ? "＋豔后護盾" : ""}：實戰 0 勝 5 敗（哪怕 35 特典無靈獸一樣 6-0 完封），無視星等直接跳！`
    );
  } else if (hasXiShi && hasZhouYu) {
    pct -= 14;
    reasons.push("🚨 西施＋周瑜永動機");
  }

  if (hasYuJi && (enemyHasCombo || perkTierKey === "high" || perkTierKey === "whale")) {
    const yjPen = (perkTierKey === "whale" ? 12 : perkTierKey === "high" ? 9 : 6) + (enemyHasCombo ? 4 : 0);
    pct -= yjPen;
    reasons.push("🚨 敵有虞姬高頻物理切後排（實戰連 3 場單轟 28～42 萬，未開 3 孔後排極易被秒！）");
  }

  if (hasWenChou && (perkTierKey === "high" || perkTierKey === "whale")) {
    pct -= 6;
    reasons.push("⚠️ 重做文醜（後排 4 人穿透＋詛咒＋50% 粉碎鎧甲＋標記集火）");
  }

  // Real-battle verified (M51 MuTu88 152p & M52 Probiotics 155p): High-perk Overlord Lu Bu 0s Panic + Full Purple-ATK Nuke counters Zhuge Liang swap!
  const hasLethalLuBuLink = hasLuBuOverlord && (perkTierKey === "high" || perkTierKey === "whale") && (hasDaQiao || hasSunWu || hasSimaYi);
  if (hasLethalLuBuLink) {
    const luBuPen = (hasSimaYi ? 14 : 10) + (myHasZhuge ? 6 : 0);
    pct -= luBuPen;
    reasons.unshift(
      myHasZhuge
        ? "🚨 高紅霸王呂布（0s 破壞者之名恐慌）專鎖諸葛亮！實戰 M51/M52 僅開 0~3 招（注意 150+ 全紫攻暴套＝5s 核爆流，切勿硬上！）"
        : "🚨 高紅霸王呂布（0s 恐慌破防＋全隊暴傷攻）＋大喬/孫武/司馬懿！注意全紅 150+ 穿滿紫攻暴套≠軟柿子，極易 5~21s 蒸發！"
    );
  }

  if (hasChiYou && !myHasDispeller) {
    pct -= 22;
    reasons.unshift("🚨 缺持續無效化（李牧/貂蟬/劉備）破蚩尤 6s 全隊無敵！");
  } else if (hasChiYou && enemyHasCombo) {
    // Combo engine (Du Yu / Meng Huo) rapidly refreshes Chi You's 6s team invincibility + 100% crit weakness
    pct -= myOldFront.length >= 1 ? 8 : 3;
    reasons.push("⚠️ 敵方連擊＋蚩尤（高頻 6s 全隊無敵＋必暴弱點）");
  } else if (hasChiYou && myHasLiMu && myOldFront.length === 0 && !hasZhouYu && !hasLiuBei) {
    pct += 4;
    reasons.push("✅ 李牧詛咒直破蚩尤無敵");
  }

  if (hasJiangWei && hasLiuBei && !hasZhouYu && !hasHanXin && !hasDaji && !hasSimaYi && !hasXiShi) {
    pct += 4;
    reasons.push("⚡ 雙30怪但無周瑜/西施/司馬懿，李牧不朽可壓");
  } else if (hasJiangWei && hasLiuBei && hasSimaYi) {
    pct -= 8;
    reasons.push("🚨 劉備＋姜維＋司馬懿現代高壓鐵三角！");
  } else if (hasJiangWei && (hasZhouYu || hasHanXin || hasDaji || hasSimaYi)) {
    pct -= 8;
    reasons.push("⚠️ 姜維不朽＋高壓控氣");
  }

  if (hasXHY && !myTeam.some((h) => (h.provides || []).includes("金剛不壞") || (h.provides || []).includes("鐵塊"))) {
    pct -= 10;
    reasons.push("⚠️ 夏侯淵開場過載斷氣");
  }

  // Real-battle verified: enemy combo engine + multi-nuke burst squad (Chi You / Han Xin / Da Qiao / Jia Xu / Fu Xi / Yu Ji / Wen Chou)
  const HIGH_BURST_NUKE_IDS = new Set(["chi_you", "han_xin", "da_qiao", "jia_xu", "fu_xi", "zhou_yu", "zhuge_liang", "yu_ji", "wen_chou"]);
  const enemyBurstNukes = enemyTeam.filter((h) => HIGH_BURST_NUKE_IDS.has(h.id));
  if (enemyHasCombo && enemyBurstNukes.length >= 3 && perkTierKey !== "low") {
    const burstPenalty = (perkTierKey === "high" || perkTierKey === "whale" ? 12 : 8) + (myOldFront.length >= 1 ? 4 : 0);
    pct -= burstPenalty;
    reasons.unshift(`🚨 敵方連擊＋多核核爆（${enemyBurstNukes.map((h) => h.name).slice(0, 3).join("、")}），高特典局極易 20s 內打穿！`);
  }

  // Huge real-battle insight: NO Curse/Abyss/Mutation/Drought/Delusion AND NO Double Anti-Pierce = favorable opening!
  if (!hasZhouYu && !hasHanXin && !hasDaji && !hasDongZhuo && !hasCleo && !hasSimaYi && !hasDoubleAntiPierce && enemyTeam.length >= 2) {
    if (myHasLiMu && myOldFront.length === 0) {
      pct += 12;
      reasons.unshift("✅ 無周瑜/韓信/董卓/豔后/司馬懿，李牧主場好切！");
    } else if (myHasLiMu) {
      pct += 4;
      reasons.push("⚡ 無周瑜/韓信/董卓/豔后，但早期前排保李牧需留意對面爆發");
    } else {
      pct += 8;
      reasons.unshift("✅ 無周瑜/韓信/董卓/豔后/司馬懿，我方開局穩！");
    }
  }

  // Old-gen early-Emperor frontliners & overall team quality differential (works dynamically for ANY account!)
  const HIGH_THREAT_MODERN_IDS = new Set([
    "liu_bei", "jiang_wei", "sima_yi", "zhou_yu", "han_xin", "xi_shi", "cleopatra",
    "daji", "xiahou_yuan", "du_yu", "chi_you", "da_qiao", "zhuge_liang", "dong_zhuo", "jia_xu", "fu_xi", "yu_ji", "wen_chou",
  ]);
  const enemyModernCoreCount = enemyTeam.filter((h) => HIGH_THREAT_MODERN_IDS.has(h.id)).length;
  // Do NOT award free old-frontliner bonus if enemy has Sima Yi, Double Anti-Pierce, Zhou Yu + Dong Zhuo / Sun Wu, or High-Perk Overlord Lu Bu Panic Nuke!
  const hasLethalZhouYuLink = hasZhouYu && (hasDongZhuo || hasSunWu);
  if (enemyOldFront.length >= 2 && myOldFront.length === 0 && !hasSimaYi && !hasDoubleAntiPierce && !hasLethalZhouYuLink && !hasLethalLuBuLink) {
    pct += 10;
    reasons.push(`✅ 敵方早期皇帝前排（${enemyOldFront.map((h) => h.name).join("、")}）好突破`);
  } else if (enemyOldFront.length === 1 && myOldFront.length === 0 && enemyModernCoreCount < 3 && !hasSimaYi && !hasDoubleAntiPierce && !hasLethalZhouYuLink && !hasLethalLuBuLink) {
    pct += 4;
  }
  if (myOldFront.length > enemyOldFront.length && enemyTeam.length >= 4) {
    const gap = myOldFront.length - enemyOldFront.length;
    pct -= gap * 8;
    const oldFrontMsg = `⚠️ 我方前排偏早期皇帝（${myOldFront.map((h) => h.name).join("、")}），對新世代 T0 較吃力`;
    if (reasons.some((r) => r.startsWith("🚨"))) reasons.push(oldFrontMsg);
    else reasons.unshift(oldFrontMsg);
  }

  // Dynamic enemy Li Mu threat when our team relies on healing/invincibility (e.g. Xi Shi / Zhou Yu / Yang Guifei)
  if (enemyHas("li_mu") && (myHas("xi_shi") || myHas("yang_guifei") || myHas("wang_zhaojun")) && myOldFront.length >= 1) {
    pct -= 12;
    reasons.unshift("🚨 敵方李牧（不朽反治療＋詛咒）專剋我方回血與早期前排！");
  }

  // Dynamic synergy boost when playing alt accounts with Xi Shi + Zhou Yu (full boost requires combo sustain / extra speed trigger!)
  if (myHas("xi_shi") && myHas("zhou_yu")) {
    const hasEnginePartner = myHas("meng_huo") || myHas("yang_guifei") || myHas("huang_zhong");
    if (hasEnginePartner) {
      pct += 6;
      reasons.push("✅ 我方西施＋周瑜永動機完全體加成");
    } else {
      pct += 2;
      reasons.push("⚠️ 西施＋周瑜缺少孟獲/楊貴妃連擊續杯，永動機覆蓋率下降");
    }
  }
  if (myHas("zhou_yu") && enemyHas("sun_quan") && !enemyHas("zhou_yu")) {
    pct += 4;
  }

  // Overall 100-pt structural quality gap (when enemy has 4+ heroes; cap upside when hard-countered by Sima Yi / Double Anti-Pierce)
  if (enemyTeam.length >= 4 && myTeam.length >= 4) {
    const scoreDiff = ev.myAnalysis.score - ev.enemyAnalysis.score;
    const maxUp = hasSimaYi || hasDoubleAntiPierce ? 4 : 14;
    pct += Math.max(-14, Math.min(maxUp, Math.round(scoreDiff * 0.35)));
  }

  // Luck diff adjustment (only full weight when enemy has 4+ heroes)
  if (enemyTeam.length >= 4) {
    pct += Math.max(-8, Math.min(8, Math.round(ev.luckDiff * 1.4)));
  }

  // Counter balance gentle weight
  const counterNet = ev.myCounters.length - ev.enemyCounters.length;
  pct += Math.max(-8, Math.min(8, counterNet * 2));

  // Clamp 5% ~ 95%
  pct = Math.max(5, Math.min(95, Math.round(pct)));

  let light = "yellow";
  let label = "🟡 五五波小心";
  if (pct >= 65) {
    light = "green";
    label = "🟢 建議開打";
  } else if (pct < 45) {
    light = "red";
    label = "🔴 快逃避戰";
  }

  // Quick 1-line swap hint (only compute if myTeam is full 6)
  let topSwap = null;
  if (myTeam.length === TEAM_SIZE) {
    const swaps = computeSwapSuggestions(myTeam, enemyTeam);
    if (swaps.length > 0 && swaps[0].delta >= 7) {
      topSwap = swaps[0];
    }
  }

  return {
    pct,
    light,
    label,
    luckDiff: ev.luckDiff,
    headline: reasons[0] || (pct >= 65 ? "✅ 機制佔優，可積極進攻" : pct < 45 ? "⚠️ 敵方機制壓制力高" : "⚖️ 看練度與先手決定勝負"),
    topSwap,
    ev,
  };
}

function updateBlitzTimerUI() {
  const btn = document.getElementById("vs-timer-btn");
  if (!btn) return;
  const running = Boolean(state.vsTimerHandle);
  btn.classList.remove("running", "warn", "urgent");
  if (!running) {
    btn.textContent = state.vsTimerSec === 60 ? "⏱️ 60s 倒數" : `⏱️ ${state.vsTimerSec}s（點重設）`;
    return;
  }
  btn.classList.add("running");
  if (state.vsTimerSec <= 10) btn.classList.add("urgent");
  else if (state.vsTimerSec <= 20) btn.classList.add("warn");
  btn.textContent = `⏱️ 剩 ${state.vsTimerSec}s（點停止）`;
}

function stopBlitzTimer(resetTo60 = false) {
  if (state.vsTimerHandle) {
    clearInterval(state.vsTimerHandle);
    state.vsTimerHandle = null;
  }
  if (resetTo60) state.vsTimerSec = 60;
  updateBlitzTimerUI();
}

function toggleBlitzTimer() {
  if (state.vsTimerHandle) {
    stopBlitzTimer(true);
    return;
  }
  state.vsTimerSec = 60;
  updateBlitzTimerUI();
  state.vsTimerHandle = setInterval(() => {
    state.vsTimerSec -= 1;
    if (state.vsTimerSec <= 0) {
      state.vsTimerSec = 0;
      stopBlitzTimer(false);
      return;
    }
    updateBlitzTimerUI();
  }, 1000);
}

function resetBlitzRound() {
  state.vsEnemies = [
    { ids: [], perkTier: "mid" },
    { ids: [], perkTier: "mid" },
    { ids: [], perkTier: "mid" },
  ];
  state.vsActiveEnemyIdx = 0;
  syncActiveEnemyIds();
  setVersusTarget("enemy");
  stopBlitzTimer(true);
  renderVersus();
}

function renderBlitzBoard() {
  const container = document.getElementById("vs-blitz-cards");
  if (!container) return;

  const myTeam = state.vsMyIds.map((id) => state.heroMap.get(id)).filter(Boolean);
  const evals = state.vsEnemies.map((slot) => {
    const enemyTeam = slot.ids.map((id) => state.heroMap.get(id)).filter(Boolean);
    return enemyTeam.length > 0 ? estimateBlitzWinRate(myTeam, enemyTeam, slot.perkTier) : null;
  });

  // Determine the best target among populated opponents (only crown "建議打這隻" when pct >= 55!)
  const populated = evals
    .map((e, i) => (e ? { idx: i, pct: e.pct } : null))
    .filter(Boolean)
    .sort((a, b) => b.pct - a.pct);
  const bestIdx =
    populated.length > 0 && populated[0].pct >= 55 && (populated.length >= 2 || populated[0].pct >= 65)
      ? populated[0].idx
      : -1;
  const leastBadIdx =
    bestIdx === -1 && populated.length >= 2 ? populated[0].idx : -1;

  container.innerHTML = "";
  state.vsEnemies.forEach((slot, idx) => {
    const isActive = idx === state.vsActiveEnemyIdx;
    const enemyTeam = slot.ids.map((id) => state.heroMap.get(id)).filter(Boolean);
    const res = evals[idx];
    const isBest = idx === bestIdx;
    const isLeastBad = idx === leastBadIdx;

    const card = document.createElement("div");
    card.className = `blitz-card ${isActive ? "active" : ""} ${res ? `light-${res.light}` : ""} ${isBest ? "is-best" : ""}`;

    const heroChips =
      enemyTeam.length > 0
        ? enemyTeam
            .map(
              (h) =>
                `<span class="blitz-hero-chip" data-blitz-remove="${idx}:${h.id}" title="點一下移除">${escapeHtml(h.name)} ×</span>`
            )
            .join("")
        : `<span class="hint">點下方一鍵牆加入關鍵敵將（點 2~4 隻就有參考勝率！）</span>`;

    const perkButtons = PERK_TIERS.map(
      (p) =>
        `<button class="perk-chip ${slot.perkTier === p.key ? "active" : ""}" data-perk-slot="${idx}" data-perk-key="${p.key}" title="${escapeHtml(p.title)}">${p.label}</button>`
    ).join("");

    let verdictHtml = `<div class="blitz-verdict empty"><span class="blitz-pct">—</span><span class="blitz-label">等待點選敵將</span></div>`;
    if (res) {
      const luckBadge =
        enemyTeam.length >= 4
          ? `<span class="blitz-luck">🍀 ${res.luckDiff >= 0 ? `+${res.luckDiff}` : res.luckDiff}</span>`
          : `<span class="blitz-luck">已點 ${enemyTeam.length}/6</span>`;
      const swapHtml = res.topSwap
        ? `<div class="blitz-swap">💡 可試換 <strong>${escapeHtml(res.topSwap.addHero.name)}</strong>（換下${escapeHtml(res.topSwap.dropHero.name)}）</div>`
        : "";
      verdictHtml = `
        <div class="blitz-verdict light-${res.light}">
          <div class="blitz-verdict-main">
            <span class="blitz-pct">${res.pct}%</span>
            <span class="blitz-label">${res.label}</span>
            ${luckBadge}
          </div>
          <div class="blitz-reason">${escapeHtml(res.headline)}</div>
          ${swapHtml}
        </div>
      `;
    }

    card.innerHTML = `
      <div class="blitz-card-top">
        <div class="blitz-card-name">
          <strong>🔥 對手 ${idx + 1}</strong>
          <span class="count-badge">${enemyTeam.length}/6</span>
          ${isBest ? `<span class="crown-badge">👑 建議打這隻</span>` : isLeastBad ? `<span class="crown-badge" style="background:rgba(245,158,66,0.2);color:var(--orange);border:1px solid rgba(245,158,66,0.5);">⚠️ 三家偏硬・相對較佳</span>` : ""}
        </div>
        <button class="blitz-clear-one" data-blitz-clear="${idx}" title="清空對手 ${idx + 1}">清空</button>
      </div>
      ${verdictHtml}
      <div class="blitz-perk-row">${perkButtons}</div>
      <div class="blitz-chips-row">${heroChips}</div>
    `;

    card.addEventListener("click", (ev) => {
      const clearBtn = ev.target.closest("[data-blitz-clear]");
      if (clearBtn) {
        ev.stopPropagation();
        state.vsEnemies[idx].ids = [];
        if (idx === state.vsActiveEnemyIdx) syncActiveEnemyIds();
        renderVersus();
        return;
      }
      const perkBtn = ev.target.closest("[data-perk-slot]");
      if (perkBtn) {
        ev.stopPropagation();
        state.vsEnemies[idx].perkTier = perkBtn.dataset.perkKey;
        selectActiveEnemy(idx);
        return;
      }
      const rmChip = ev.target.closest("[data-blitz-remove]");
      if (rmChip) {
        ev.stopPropagation();
        const [, hid] = rmChip.dataset.blitzRemove.split(":");
        state.vsEnemies[idx].ids = state.vsEnemies[idx].ids.filter((id) => id !== hid);
        if (idx === state.vsActiveEnemyIdx) syncActiveEnemyIds();
        renderVersus();
        return;
      }
      selectActiveEnemy(idx);
    });

    container.appendChild(card);
  });

  const autoBtn = document.getElementById("vs-auto-next-btn");
  if (autoBtn) autoBtn.classList.toggle("active", state.vsAutoNext);
  updateBlitzTimerUI();
}

function renderBlitzQuickWall() {
  const wall = document.getElementById("vs-quick-wall");
  const titleEl = document.getElementById("vs-quick-wall-title");
  if (!wall) return;

  const isMy = state.vsTarget === "my";
  const activeIds = isMy ? state.vsMyIds : getActiveEnemySlot().ids;
  const activeSet = new Set(activeIds);
  const full = activeIds.length >= TEAM_SIZE;
  const mode = state.vsQuickWallMode || "class";
  const query = (document.getElementById("vs-qw-search")?.value || "").trim().toLowerCase();

  document.querySelectorAll("#vs-qw-group-modes [data-qw-mode]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.qwMode === mode);
  });

  // Keep 60s Blitz Quick Wall 100% focused on the 58 Emperor heroes for zero-clutter speed tapping!
  const blitzHeroes = state.heroes.filter((h) => h.rarity === "皇帝");

  if (titleEl) {
    titleEl.textContent = isMy
      ? `🎯 全 ${blitzHeroes.length} 皇帝武將一鍵連點牆（目前編輯：🛡️ 我方 6 人・${activeIds.length}/6）`
      : `🎯 全 ${blitzHeroes.length} 皇帝武將一鍵連點牆（目前輸入：🔥 對手 ${state.vsActiveEnemyIdx + 1}・${activeIds.length}/6）`;
  }

  const threatRank = { danger: 0, burst: 1, common: 2, other: 3 };
  const classRankMap = Object.fromEntries(QW_CLASS_ORDER.map((c, i) => [c.key, i]));
  const factionRankOf = (faction) => {
    const idx = QW_FACTION_ORDER.findIndex((fg) => fg.match(faction));
    return idx === -1 ? 99 : idx;
  };
  const sortByThreat = (list) =>
    [...list].sort((a, b) => {
      const ca = classRankMap[normalizeHeroClass(a.role_class)] ?? 9;
      const cb = classRankMap[normalizeHeroClass(b.role_class)] ?? 9;
      if (ca !== cb) return ca - cb;
      const ta = threatRank[getHeroThreatKey(a.id)] ?? 9;
      const tb = threatRank[getHeroThreatKey(b.id)] ?? 9;
      if (ta !== tb) return ta - tb;
      return (TIER_RANK[a.pvp_tier] ?? 9) - (TIER_RANK[b.pvp_tier] ?? 9);
    });
  const sortByFaction = (list) =>
    [...list].sort((a, b) => {
      const fa = factionRankOf(a.faction);
      const fb = factionRankOf(b.faction);
      if (fa !== fb) return fa - fb;
      return (TIER_RANK[a.pvp_tier] ?? 9) - (TIER_RANK[b.pvp_tier] ?? 9);
    });

  const renderHeroPill = (h) => {
    const sel = activeSet.has(h.id);
    const threatKey = getHeroThreatKey(h.id);
    const starPrefix = !sel && isMy && state.starredIds.has(h.id) ? "⭐" : "";
    return `<button class="qw-btn qw-${threatKey} ${sel ? "selected" : ""}" data-qw-id="${h.id}" title="${escapeHtml(`${h.name}｜${h.faction}·${h.role_class}·${h.pvp_tier}·🍀${h.luck_base}`)}" ${!sel && full ? "disabled" : ""}>${renderHeroAvatarHtml(h, "xs")}<span>${sel ? "✓ " : starPrefix}${escapeHtml(h.name)}</span></button>`;
  };

  const matchesQuery = (h) => {
    if (!query) return true;
    const hay = `${h.name} ${h.faction} ${h.role_class} ${h.element} ${(h.provides || []).join(" ")}`.toLowerCase();
    return hay.includes(query);
  };

  wall.className = `quick-wall mode-${mode}`;

  if (mode === "faction") {
    // 10 Factions x 5 Fixed Class Columns Matrix (猛將 | 勇將 | 主公 | 弓手 | 策士)
    const matrixRows = [];
    for (const fg of QW_FACTION_ORDER) {
      const factionHeroes = blitzHeroes.filter((h) => fg.match(h.faction) && matchesQuery(h));
      if (factionHeroes.length === 0) continue;
      const colsHtml = QW_CLASS_ORDER.map((cg) => {
        const cellHeroes = factionHeroes
          .filter((h) => normalizeHeroClass(h.role_class) === cg.key)
          .sort((a, b) => (TIER_RANK[a.pvp_tier] ?? 9) - (TIER_RANK[b.pvp_tier] ?? 9));
        if (cellHeroes.length === 0) {
          return `<div class="qw-matrix-cell empty">—</div>`;
        }
        return `<div class="qw-matrix-cell">${cellHeroes.map(renderHeroPill).join("")}</div>`;
      }).join("");
      matrixRows.push(`
        <div class="qw-matrix-row">
          <span class="qw-label">${escapeHtml(`${fg.label} (${factionHeroes.length})`)}</span>
          ${colsHtml}
        </div>
      `);
    }

    if (matrixRows.length === 0) {
      wall.innerHTML = `<div class="hint">找不到符合「${escapeHtml(query)}」的武將。</div>`;
      return;
    }

    const headCols = QW_CLASS_ORDER.map((cg) => `<span class="qw-matrix-colhead">${escapeHtml(cg.label)}</span>`).join("");
    wall.innerHTML = `
      <div class="qw-matrix">
        <div class="qw-matrix-head">
          <span class="qw-matrix-colhead qw-matrix-corner">🏯 國家 ╲ 職業</span>
          ${headCols}
        </div>
        ${matrixRows.join("")}
      </div>
    `;
  } else {
    let rows = [];
    if (mode === "threat") {
      const groupedIds = new Set();
      for (const grp of BLITZ_QUICK_GROUPS) {
        grp.ids.forEach((id) => groupedIds.add(id));
        const heroes = sortByThreat(
          grp.ids.map((id) => state.heroMap.get(id)).filter((h) => h && matchesQuery(h))
        );
        rows.push({ label: `${grp.label} (${heroes.length})`, heroes });
      }
      const others = sortByThreat(blitzHeroes.filter((h) => !groupedIds.has(h.id) && matchesQuery(h)));
      rows.push({ label: `⚪ 其他武將 (${others.length})`, heroes: others });
    } else {
      // Default: "class" — Row 1 猛將 / Row 2 勇將 / Row 3 主公 / Row 4 弓手 / Row 5 策士, each sorted in official 10-faction order!
      for (const cg of QW_CLASS_ORDER) {
        const heroes = sortByFaction(
          blitzHeroes.filter((h) => normalizeHeroClass(h.role_class) === cg.key && matchesQuery(h))
        );
        rows.push({ label: `${cg.label} (${heroes.length})`, heroes });
      }
    }

    rows = rows.filter((r) => r.heroes.length > 0);
    if (rows.length === 0) {
      wall.innerHTML = `<div class="hint">找不到符合「${escapeHtml(query)}」的武將。</div>`;
      return;
    }

    wall.innerHTML = rows
      .map(
        (row) => `
          <div class="qw-row">
            <span class="qw-label">${escapeHtml(row.label)}</span>
            <div class="qw-btns">${row.heroes.map(renderHeroPill).join("")}</div>
          </div>
        `
      )
      .join("");
  }

  wall.querySelectorAll("[data-qw-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const searchEl = document.getElementById("vs-qw-search");
      if (searchEl && searchEl.value) {
        searchEl.value = "";
      }
      toggleVersusHero(btn.dataset.qwId);
    });
  });
}

function renderEnemyPresets() {
  const container = document.getElementById("vs-enemy-presets");
  if (!container) return;
  container.innerHTML = "";
  for (const preset of ENEMY_PRESETS) {
    const btn = document.createElement("button");
    btn.className = "preset-btn";
    btn.textContent = preset.name;
    btn.addEventListener("click", () => {
      const slot = getActiveEnemySlot();
      slot.ids = preset.hero_ids.filter((id) => state.heroMap.has(id)).slice(0, TEAM_SIZE);
      syncActiveEnemyIds();
      renderVersus();
    });
    container.appendChild(btn);
  }
}

function renderVersusSlots(side) {
  const ids = side === "my" ? state.vsMyIds : state.vsEnemyIds;
  const container = document.getElementById(side === "my" ? "vs-my-slots" : "vs-enemy-slots");
  const countEl = document.getElementById(side === "my" ? "vs-my-count" : "vs-enemy-count");
  const luckEl = document.getElementById(side === "my" ? "vs-my-luck" : "vs-enemy-luck");
  if (!container) return;

  const team = ids.map((id) => state.heroMap.get(id)).filter(Boolean);
  const totalLuck = team.reduce((s, h) => s + (h.luck_base || 0), 0);
  countEl.textContent = `${team.length} / ${TEAM_SIZE}`;
  luckEl.textContent = `🍀 基礎幸運 ${totalLuck}`;
  container.innerHTML = "";

  for (let i = 0; i < TEAM_SIZE; i++) {
    const hero = team[i];
    if (!hero) {
      const empty = document.createElement("div");
      empty.className = "slot-card empty";
      empty.textContent = `＋ 空位 ${i + 1}`;
      empty.style.cursor = "pointer";
      empty.addEventListener("click", () => setVersusTarget(side));
      container.appendChild(empty);
      continue;
    }

    const card = document.createElement("div");
    card.className = "slot-card";
    card.innerHTML = `
      <button class="slot-remove" title="移出">✕</button>
      <div class="slot-head-with-avatar">
        ${renderHeroAvatarHtml(hero, "sm")}
        <div class="slot-head-text">
          <div class="slot-name">${side === "my" && state.starredIds.has(hero.id) ? "⭐ " : ""}${escapeHtml(hero.name)}</div>
          <div class="slot-meta">${escapeHtml(hero.faction)} · ${escapeHtml(hero.role_class)} · 🍀${hero.luck_base}</div>
        </div>
      </div>
      <div class="mini-tags">
        <span class="tag tier-${hero.pvp_tier}">${hero.pvp_tier}</span>
        ${(hero.provides || [])
          .slice(0, 2)
          .map((e) => `<span class="tag effect-trigger ${getEffectToneClass(e)}" data-effect="${escapeHtml(e)}">${escapeHtml(e)}</span>`)
          .join("")}
      </div>
    `;
    card.querySelector(".slot-remove").addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (side === "my") {
        state.vsMyIds = state.vsMyIds.filter((id) => id !== hero.id);
        saveVsMyTeam();
      } else {
        const slot = getActiveEnemySlot();
        slot.ids = slot.ids.filter((id) => id !== hero.id);
        syncActiveEnemyIds();
      }
      renderVersus();
    });
    card.addEventListener("click", (ev) => {
      if (ev.target.closest("[data-effect]")) return;
      openHeroModal(hero.id);
    });
    container.appendChild(card);
  }
}

function setVersusTarget(side) {
  state.vsTarget = side;
  document.querySelectorAll("[data-vs-target]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.vsTarget === side);
  });
  renderBlitzQuickWall();
}

function renderVersusReport() {
  const myTeam = state.vsMyIds.map((id) => state.heroMap.get(id)).filter(Boolean);
  const enemyTeam = state.vsEnemyIds.map((id) => state.heroMap.get(id)).filter(Boolean);

  const verdictVal = document.getElementById("vs-verdict-val");
  const luckWrap = document.getElementById("vs-luck-bar-wrap");
  const alertsEl = document.getElementById("vs-alerts-list");
  const swapEl = document.getElementById("vs-swap-list");
  const myCounterEl = document.getElementById("vs-my-counters");
  const enemyCounterEl = document.getElementById("vs-enemy-counters");
  const capEl = document.getElementById("vs-cap-compare");
  const advCountEl = document.getElementById("vs-adv-count");
  const disadvCountEl = document.getElementById("vs-disadv-count");

  if (!luckWrap) return;

  if (myTeam.length === 0 || enemyTeam.length === 0) {
    verdictVal.textContent = "請先選滿雙方陣容";
    luckWrap.innerHTML = `<div class="hint">請在上方配置我方與敵方武將（或點敵方常見範本一鍵載入），系統會立即計算先手幸運、逐技能克制與智慧換人建議。</div>`;
    alertsEl.innerHTML = "";
    swapEl.innerHTML = `<div class="hint">配置雙方陣容後自動計算最佳 1 換 1 建議。</div>`;
    myCounterEl.innerHTML = "";
    enemyCounterEl.innerHTML = "";
    capEl.innerHTML = "";
    advCountEl.textContent = "0 條";
    disadvCountEl.textContent = "0 條";
    return;
  }

  const ev = evaluateTeamVsTeam(myTeam, enemyTeam);

  // Verdict label
  const dangerCount = ev.alerts.filter((a) => a.level === "danger").length;
  let verdictText = "勢均力敵（拚硬體與開局）";
  if (dangerCount >= 2 || ev.score < 42) verdictText = "⚠️ 機制劣勢（建議微調對策卡）";
  else if (ev.score >= 76 && dangerCount === 0) verdictText = "🔥 機制佔優（勝算高）";
  else if (ev.score >= 60 && dangerCount === 0) verdictText = "✅ 陣容健康（五五～六四開）";
  verdictVal.textContent = verdictText;

  // Luck comparison bar
  const myLuck = ev.myAnalysis.totalLuck;
  const enemyLuck = ev.enemyAnalysis.totalLuck;
  const totalL = Math.max(1, myLuck + enemyLuck);
  const myPct = Math.round((myLuck / totalL) * 100);
  const luckSummary =
    ev.luckDiff > 0
      ? `✅ 我方基礎幸運領先 <strong>+${ev.luckDiff}</strong>（進攻搶先手有優勢）`
      : ev.luckDiff < 0
      ? `⚠️ 我方基礎幸運落後 <strong>${ev.luckDiff}</strong>（敵方較易先手開技）`
      : "⚖️ 雙方基礎幸運打平（看防守 +2、神話寶貝 +3、靈獸與開戰隨機 +0~5）";

  luckWrap.innerHTML = `
    <div class="vs-luck-head">
      <span>🛡️ 我方基礎幸運：<strong>${myLuck}</strong></span>
      <span>${luckSummary}</span>
      <span>🔥 敵方基礎幸運：<strong>${enemyLuck}</strong></span>
    </div>
    <div class="vs-luck-track">
      <div class="vs-luck-fill-my" style="width:${myPct}%"></div>
    </div>
    <div class="hint" style="margin-top:6px;">提醒：實戰還會疊加 防守方 +2、神話寶貝 3 件套 +3、靈獸覺醒 +2~4、5星赤炎珠 +2~4 與開戰隨機 +0~5；特典強化與 3 格紅符文也會大幅影響勝負。</div>
  `;

  // Tactical alerts
  alertsEl.innerHTML = ev.alerts.length
    ? ev.alerts
        .map(
          (a) =>
            `<div class="insight-item ${a.level === "danger" ? "danger" : a.level === "warn" ? "warn" : ""}">${escapeHtml(a.text)}</div>`
        )
        .join("")
    : `<div class="insight-item">✅ 沒有偵測到致命的機制盲點！</div>`;

  // 1-for-1 Swap Suggestions
  const swapHint = document.getElementById("vs-swap-hint");
  if (swapHint) {
    swapHint.textContent =
      state.vsRosterOnly && state.ownedIds.size > 0
        ? `僅從你的持有武將庫（${state.ownedIds.size} 位）模擬最佳 1 換 1 替換`
        : "從全武將庫模擬最佳 1 換 1 替換（可點上方開啟「換人僅用我的武將」）";
  }

  if (myTeam.length < TEAM_SIZE) {
    swapEl.innerHTML = `<div class="hint">我方目前 ${myTeam.length} / 6 人，補滿 6 人後將自動模擬最佳 1 換 1 替換建議。</div>`;
  } else {
    const swaps = computeSwapSuggestions(myTeam, enemyTeam);
    if (swaps.length === 0) {
      swapEl.innerHTML = `<div class="insight-item">🏆 在目前可選武將池內，你的 6 人陣容面對這組敵陣已是<strong>機制最優解</strong>（無需硬換，重點提升符文格數與特典練度即可）！</div>`;
    } else {
      swapEl.innerHTML = "";
      for (const sw of swaps) {
        const card = document.createElement("div");
        card.className = "vs-swap-card";
        card.innerHTML = `
          <div>
            <div class="vs-swap-head">
              <div class="vs-swap-pair">
                換下 <span style="color:var(--orange);">${escapeHtml(sw.dropHero.name)}</span>
                ➔ 換上 <span style="color:var(--green);">${state.starredIds.has(sw.addHero.id) ? "⭐ " : ""}${escapeHtml(sw.addHero.name)}</span>
              </div>
              <span class="vs-swap-delta">對陣 +${sw.delta}</span>
            </div>
            <div class="rec-reasons" style="margin-top:6px;">${escapeHtml(sw.reasons.join("；") || "提升整體對陣相性")}（換後幸運 ${sw.nextLuck}）</div>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <span class="clickable-chip" data-hero-id="${sw.addHero.id}">查看 ${escapeHtml(sw.addHero.name)} 技能</span>
            <button class="action-btn">⚡ 套用試換</button>
          </div>
        `;
        card.querySelector(".action-btn").addEventListener("click", () => {
          state.vsMyIds[sw.dropIndex] = sw.addHero.id;
          saveVsMyTeam();
          renderVersus();
        });
        swapEl.appendChild(card);
      }
    }
  }

  // Direct Skill Counter Lists
  const renderCounterList = (items, enemySide) => {
    if (!items.length) {
      return `<div class="hint">${enemySide ? "敵方沒有明顯的單招硬克我方。" : "我方暫無直接觸發硬克敵方技能的條目。"}</div>`;
    }
    return items
      .map((c) => {
        const chips = c.targets
          .map(
            (t) =>
              `<span class="target-chip" data-hero-id="${t.hero.id}">${escapeHtml(t.hero.name)}<span class="target-slots">技${t.slots.join("/")}</span></span>`
          )
          .join("");
        return `
          <div class="vs-counter-item ${enemySide ? "enemy-side" : ""}">
            <div>
              <strong data-hero-id="${c.attacker.id}" style="cursor:pointer; color:#fff;">${escapeHtml(c.attacker.name)}</strong>
              <span class="matchup-skill"> 技${c.slot}［${escapeHtml(c.skillName)}］</span>
              <span class="matchup-reason">（${escapeHtml(c.reason)}）</span>
            </div>
            <div style="margin-top:4px;">➔ 壓制：${chips}</div>
          </div>
        `;
      })
      .join("");
  };

  advCountEl.textContent = `${ev.myCounters.length} 條`;
  disadvCountEl.textContent = `${ev.enemyCounters.length} 條`;
  myCounterEl.innerHTML = renderCounterList(ev.myCounters, false);
  enemyCounterEl.innerHTML = renderCounterList(ev.enemyCounters, true);

  // Capability comparison table (8 core + Anti-Pierce 100%)
  const rows = [
    ...CAPABILITIES.map((c) => ({
      label: c.label,
      my: ev.myAnalysis.coverage[c.key] || [],
      enemy: ev.enemyAnalysis.coverage[c.key] || [],
    })),
    {
      label: "🛡️ 抗穿透 100%",
      my: ev.myAnalysis.antiPierceHolders,
      enemy: ev.enemyAnalysis.antiPierceHolders,
    },
  ];

  capEl.innerHTML = rows
    .map((r) => {
      const myTxt = r.my.length ? `✅ ${escapeHtml(r.my.map((h) => h.name).join("、"))}` : `<span style="color:var(--red);">⚠️ 缺</span>`;
      const enTxt = r.enemy.length ? `✅ ${escapeHtml(r.enemy.map((h) => h.name).join("、"))}` : `<span style="color:var(--muted);">無</span>`;
      return `
        <div class="vs-cap-row">
          <div class="vs-cap-my">${myTxt}</div>
          <div class="vs-cap-label">${escapeHtml(r.label)}</div>
          <div class="vs-cap-enemy">${enTxt}</div>
        </div>
      `;
    })
    .join("");
}

const ACCOUNT_CHEATSHEETS = {
  long_zhi_qi: {
    subtitle: "主力：全 6 紅星 孫堅＋張飛(6)＋李牧(4)＋杜預＋孫權(紅+天權)＋王昭君（36 場實戰總整理）",
    fears: [
      {
        title: "高紅高特典「劉備 ＋ 西施 / 王昭君」雙 100% 抗穿透（實戰 0 勝 4 敗 — 直接跳！）",
        hero_ids: ["liu_bei", "xi_shi", "wang_zhaojun", "fu_xi"],
        desc: "高紅高特典雙 100% 抗穿透（特別配 23+ 特典伏羲轟 68~82 萬）直接鎖死李牧穿透，看到高紅雙抗穿直接跳！但若只是「低特典西施＋王昭君＋豔后＋虞姬」磨血隊，改【下孫權 ➜ 上紅+1 諸葛亮】已實證可 5-0 復仇！",
      },
      {
        title: "高練「司馬懿」（實戰 0 勝 4 敗）",
        hero_ids: ["sima_yi"],
        desc: "不可淨化妄想直接反轉孫權＋孫堅＋王昭君三回氣引擎；就算敵方前排是關羽／項羽／呂布等舊將一樣死剋（M52 155 特典霸王呂布＋司馬懿＋全紫攻套 5 秒蒸發、全隊總傷僅 48 滴血），看到多紅／全紅司馬懿直接跳。",
      },
      {
        title: "💀 150+ 特典「霸王呂布（0s 恐慌）＋ 滿紫攻暴套」極限核爆流（實戰 0 勝 2 敗）",
        hero_ids: ["lu_bu_overlord", "da_qiao", "sun_wu", "sima_yi"],
        desc: "【打破迷思！】在全 6 紅 150+ 特典高分段，點 [i] 看到對手穿一排「+15 紫攻＋紫暴傷＋紫暴擊」絕不是軟柿子，而是靠 150+ 特典撐血防、故意塞滿輸出符打 5~21 秒秒殺的核爆流！配霸王呂布開場『破壞者之名』0s 恐慌＋全隊暴傷攻，連上諸葛亮都會被控到只開 0~3 招（M51 MuTu88 152 特典 0:21 敗、M52 Probiotics 155 特典 0:05 敗），看到直接避戰！",
      },
      {
        title: "高連擊／滿貫高特典「虞姬」切後排隊（實戰連 3 場轟 28～42 萬！）",
        hero_ids: ["yu_ji", "meng_huo", "diao_chan", "jia_xu"],
        desc: "高頻物理切後排（配孟獲連擊狂開 18 招，或配 157～180 滿貫特典＋賈詡恐慌／貂蟬破裂）極易 6～15 秒打穿尚未開 3 孔的杜預＆王昭君！遇到 150～180 滿貫紅星＋虞姬建議避戰，優先開滿後排第 3 格防體孔反制。",
      },
      {
        title: "「周瑜 ＋ 董卓 / 孫武 / 重做秦始皇」無敵控場點火鏈",
        hero_ids: ["zhou_yu", "dong_zhuo", "sun_wu", "qin_shi_huang"],
        desc: "董卓異變廢除孫權逆流；孫武與 12/20 重做秦始皇（S2 全隊活力＋無敵）都會狂觸發周瑜技 3 全隊無敵與高奶（M50 Arky 153 特典周瑜單奶 73.9 萬抵銷李牧 73.2 萬！敵方若無霸王呂布／司馬懿請果斷換諸葛亮反制；全紫+5 則照樣 21s 6-0 血洗）。",
      },
    ],
    swaps: [
      {
        title: "🔥 王牌復仇變陣：下孫權 ➜ 上紅+1 諸葛亮（保留李牧！僅限敵「無呂布／無司馬懿」！）",
        hero_ids: ["zhuge_liang", "li_mu"],
        desc: "✅ 適用（實戰 2 連 5-0）：專斬「無 0s 恐慌」的技能循環隊——① 高紅【周瑜＋孫武＋大喬】（M45 154 特典 22s 5-0，M50 Arky 無呂布亦適用）；② 低特典【西施＋王昭君＋豔后＋虞姬】雙抗穿（M46 32s 5-0）。🚫 禁上界線：敵方為 150+ 特典且帶【霸王呂布（破壞者之名 0s 恐慌）】或【司馬懿（妄想＋恐慌）】時，諸葛亮開場即被封喉（M51 僅 3 招、M52 直接 0 招），請直接避戰切勿常駐硬打！",
      },
      {
        title: "✅ 下李牧 → 上諸葛亮（僅限無無敵/無高吸血純坦隊，實戰 2 勝 0 敗）",
        hero_ids: ["zhuge_liang"],
        desc: "僅打「低爆發純坦磨血控制隊」（雙舊前排、無連擊 100%、無蚩尤、無高吸血）時用不可淨化寂靜反鎖；務必把李牧的開場無敵玄武移給上場武將！",
      },
      {
        title: "🎯 遇紫星／紅紫混「司馬懿」牛棚反制（被迫要打時！）",
        hero_ids: ["zhuge_liang", "huang_zhong", "chi_you"],
        desc: "遇到「多紅+1／全紅+2」高特典司馬懿能閃就閃；但若只是紫星／紅紫混或三家被迫開打，直接【下孫權】三選一：① 上諸葛亮（紅+1）：不可淨化寂靜鎖死司馬懿＋完全零回氣不怕被妄想反抽；② 上黃忠（紅+1）：S4 給的是「獲得元氣增加 50%」倍率（不會被妄想反轉！）＋S1 降回氣 90% 反鎖快攻；③ 上蚩尤（紫+5 殘血無敵朱雀）：猛將基礎幸運 +6 助張飛搶 0 秒金剛不壞直接廢掉司馬懿開場妄想！",
      },
      {
        title: "🚫 死都不能下李牧（下李牧 0 勝 3 敗）",
        hero_ids: ["li_mu", "chi_you", "qin_shi_huang"],
        desc: "對面有蚩尤（6 秒全隊無敵）、重做秦始皇（全隊 100% 吸血＋5 秒全隊無敵活力）或楊貴妃／劉備／姜維高補血時，絕對不能下李牧，否則會失去詛咒扒無敵與不朽反治療。",
      },
    ],
    safe: [
      {
        title: "🏆 全紫+5（哪怕 163 特典！）＆ 單抗穿／0 抗穿大課長（高達 175 特典！）＝放心開打！",
        hero_ids: ["li_mu", "zhang_fei", "sun_quan"],
        desc: "全 6 紅星（天權紅孫權＋張飛 6＋李牧 4）實戰已驗證：① 全紫+5（M41 iPhone 163 特典周瑜孫武單劉備）21 秒 6-0 無損血洗；② 無司馬懿、無雙抗穿、無董卓的高特典紅星大老（M34 175 特典四紅+2、M37 160 特典、M39 129 特典）全部 9～27 秒 5-0/6-0 完封！",
      },
    ],
  },
  shi_guang: {
    subtitle: "主力：武神關羽＋霸王呂布＋杜預＋孟獲＋西施＋周瑜（8 場實戰整理）",
    fears: [
      {
        title: "「劉備 ＋ 克利奧帕特拉」（＋杜預）三層護盾抗穿（實戰 0:11 敗 30 特典）",
        hero_ids: ["liu_bei", "cleopatra"],
        desc: "我方無張飛「湮滅」拆法老近衛隊、又缺 0 秒全隊回氣，就算對方僅 30 特典也會被時代壓制，看到直接跳。",
      },
      {
        title: "高練「李牧」（配孫堅／張飛／孫權）",
        hero_ids: ["li_mu", "zhang_fei", "sun_jian"],
        desc: "李牧不朽反治療直接把西施＋周瑜回血反轉成自殘，同練度極易開局蒸發。",
      },
      {
        title: "「司馬懿」＋ 劉備／周瑜 或 全紅+2 攻暴隊",
        hero_ids: ["sima_yi", "zhou_yu"],
        desc: "司馬懿反轉西施／周瑜／孟獲回氣，7～11 秒就斷永動機；遇 5～6 隻全紅+2 必切高檔位檢視！",
      },
    ],
    swaps: [
      {
        title: "🚫 絕不拆「武神關羽 ＋ 孟獲」骨架",
        hero_ids: ["guan_yu_god", "meng_huo"],
        desc: "拆掉關羽 15 次盾與孟獲雙活力續杯周瑜無敵會直接秒崩；未滿符文武將（如未成形曹操）切勿硬上。",
      },
      {
        title: "✅ 視對手替換「霸王呂布」位",
        hero_ids: ["li_mu", "zhang_liang", "sima_yi"],
        desc: "打高補血內戰換【李牧】（不朽＋雙詛咒）；打敵方孫權或解武隊換【張良】（異變破逆流＋6s 無敵）；打狂回氣隊奇襲換【司馬懿】。",
      },
    ],
    safe: [
      {
        title: "無劉備豔后、無新坦雙核的紫星／紅紫混隊",
        hero_ids: ["xi_shi", "zhou_yu", "meng_huo"],
        desc: "靠西施抗穿透＋孟獲雙活力無限觸發周瑜技 3 全隊無敵（西施帶開場 2s 強韌防吃恐慌），實戰可越級 6-0 完封 162 特典大老！",
      },
    ],
  },
  account_3: {
    subtitle: "自訂第三組帳號",
    fears: [],
    swaps: [],
    safe: [
      {
        title: "尚無此帳號的專屬實戰紀錄",
        hero_ids: [],
        desc: "請先點上方「⚙️ 管理武將庫」配置你的主力 6 人，再直接使用上方 60 秒極速三選一與下方 6v6 逐技能克制分析。",
      },
    ],
  },
};

function renderAccountCheatsheet() {
  const titleEl = document.getElementById("vs-cheatsheet-title");
  const bodyEl = document.getElementById("vs-cheatsheet-body");
  if (!titleEl || !bodyEl) return;

  const prof = getAccountProfile(state.activeAccountId);
  const sheet = ACCOUNT_CHEATSHEETS[state.activeAccountId] || ACCOUNT_CHEATSHEETS.account_3;
  titleEl.textContent = `📋 ${prof.label} 實戰天敵速查小抄（${sheet.subtitle}）`;

  const renderItems = (items) =>
    items
      .map(
        (it) => `
      <div class="cs-item">
        <div class="cs-item__head">
          <strong>${escapeHtml(it.title)}</strong>
          ${it.hero_ids?.length ? `<span class="cs-item__chips">${renderGuideHeroChips(it.hero_ids)}</span>` : ""}
        </div>
        <div class="cs-item__desc">${escapeHtml(it.desc)}</div>
      </div>
    `
      )
      .join("");

  if (!sheet.fears.length && !sheet.swaps.length) {
    bodyEl.innerHTML = `<div class="cs-col cs-col--safe">${renderItems(sheet.safe)}</div>`;
    return;
  }

  bodyEl.innerHTML = `
    <div class="cs-grid">
      <div class="cs-col cs-col--fear">
        <div class="cs-col__title">🔴 最怕必跳（天敵組合）</div>
        ${renderItems(sheet.fears)}
      </div>
      <div class="cs-col cs-col--swap">
        <div class="cs-col__title">🟡 換將與陣容鐵律</div>
        ${renderItems(sheet.swaps)}
      </div>
      <div class="cs-col cs-col--safe">
        <div class="cs-col__title">🟢 專屬提款機（放心開打）</div>
        ${renderItems(sheet.safe)}
      </div>
    </div>
  `;
}

function renderVersus() {
  syncActiveEnemyIds();
  const activeEnemyLabel = document.getElementById("vs-active-enemy-label");
  if (activeEnemyLabel) {
    activeEnemyLabel.textContent = `對手 ${state.vsActiveEnemyIdx + 1}`;
  }
  renderBlitzBoard();
  renderBlitzQuickWall();
  renderAccountCheatsheet();
  renderVersusSlots("my");
  renderVersusSlots("enemy");
  renderVersusReport();
}

function switchTab(tabName) {
  hidePopover(true);
  document.querySelectorAll(".nav-tab").forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `tab-${tabName}`);
  });
  if (tabName === "heroes") renderHeroesDirectory();
  if (tabName === "versus") renderVersus();
  if (tabName === "guides") renderGuides();
}

function populateFactionSelects() {
  const counts = {};
  for (const h of state.heroes) {
    counts[h.faction] = (counts[h.faction] || 0) + 1;
  }
  const ordered = QW_FACTION_ORDER.map((fg) => fg.key).filter((k) => counts[k] > 0);
  for (const k of Object.keys(counts)) {
    if (!ordered.includes(k)) ordered.push(k);
  }
  for (const id of ["picker-faction", "hero-faction-filter"]) {
    const sel = document.getElementById(id);
    if (!sel) continue;
    for (const f of ordered) {
      const opt = document.createElement("option");
      opt.value = f;
      opt.textContent = `${f} (${counts[f]})`;
      sel.appendChild(opt);
    }
  }
}

/* ===== TAB 5: CULTIVATION ENCYCLOPEDIA (Perks / Pets / Runes / Labyrinth) ===== */

function renderGuideHeroChips(ids) {
  return (ids || [])
    .map((id) => state.heroMap.get(id))
    .filter(Boolean)
    .map((h) => renderHeroChipHtml(h, "counter-hero-chip"))
    .join("");
}

function renderGuides() {
  const container = document.getElementById("guides-content");
  if (!container) return;
  if (!state.guides) {
    container.innerHTML = `<div class="card hint">載入養成百科資料中...</div>`;
    return;
  }

  const q = (document.getElementById("guide-search")?.value || "").trim().toLowerCase();
  const tab = state.activeGuideTab || "perks";

  if (tab === "perks") {
    const p = state.guides.perks;
    const treesHtml = p.trees
      .map((tree) => {
        const filtered = tree.nodes.filter((n) => {
          if (state.guideMustOnly && !n.must && n.stars < 5) return false;
          if (q) {
            const hay = `${tree.name} ${n.tier}階 ${n.pos} ${n.name} ${n.effect}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });
        const nodesHtml = filtered.length
          ? filtered
              .map(
                (n) => `
              <div class="perk-node${n.must ? " is-must" : ""}">
                <div class="perk-node__head">
                  <span class="perk-tier-badge">T${n.tier} · ${escapeHtml(n.pos)}</span>
                  <strong class="perk-node__name">${escapeHtml(n.name)}</strong>
                  <span class="perk-max-badge">0/${n.max}</span>
                  ${n.must ? `<span class="perk-must-badge">必點</span>` : ""}
                </div>
                <div class="perk-node__effect">${escapeHtml(n.effect)}</div>
              </div>
            `
              )
              .join("")
          : `<div class="hint" style="padding:8px 0;">此系無符合條件的格子</div>`;

        return `
          <div class="card perk-tree-card perk-accent-${tree.accent}">
            <div class="perk-tree__head">
              <h3>${escapeHtml(tree.name)}</h3>
              <span class="count-badge">${filtered.length} / ${tree.nodes.length}</span>
            </div>
            <p class="hint" style="margin-bottom:10px;">${escapeHtml(tree.summary)}</p>
            <div class="perk-node-list">${nodesHtml}</div>
          </div>
        `;
      })
      .join("");

    const buildsHtml = p.builds
      .map(
        (b) => `
        <div class="guide-subcard">
          <div class="guide-subcard__title">${escapeHtml(b.role)}</div>
          <div class="guide-subcard__sub">${escapeHtml(b.split)}</div>
          <div class="guide-chips-row">${renderGuideHeroChips(b.hero_ids)}</div>
          <ul class="guide-bullet-list">
            ${b.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
          </ul>
        </div>
      `
      )
      .join("");

    const bpHtml = p.breakpoints
      .map(
        (bp) => `
        <div class="bp-card">
          <div class="bp-card__pts">${escapeHtml(bp.pts)}</div>
          <div class="bp-card__label">${escapeHtml(bp.label)}</div>
          <div class="bp-card__desc">${escapeHtml(bp.desc)}</div>
        </div>
      `
      )
      .join("");

    container.innerHTML = `
      <div class="card">
        <div class="section-head">
          <h2>🌟 頓悟特典核心規則 ＆ 投資斷點（全職業共用 45 格・每系 6 階）</h2>
          <a class="guide-md-link" href="https://github.com/aarotang/tk-utils/blob/main/docs/enlightenment_perks.md" target="_blank" rel="noopener">📄 GitHub 完整文件 ↗</a>
        </div>
        <ul class="guide-bullet-list" style="margin-bottom:12px;">
          ${p.rules.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}
        </ul>
        <div class="bp-grid">${bpHtml}</div>
      </div>

      <div class="perk-trees-grid">${treesHtml}</div>

      <div class="card">
        <div class="section-head">
          <h2>🎯 四大定位滿 30 點終極點法模板</h2>
          <span class="hint">點擊武將徽章可直接查看技能（每階前置皆已湊滿 4 點）</span>
        </div>
        <div class="guide-cards-2col">${buildsHtml}</div>
      </div>
    `;
    return;
  }

  if (tab === "pets") {
    const pets = state.guides.pets;
    const matchText = (t) => !q || String(t).toLowerCase().includes(q);
    const elHtml = pets.elements
      .filter((e) => matchText(`${e.pet} ${e.element} ${e.note}`))
      .map(
        (e) => `
        <div class="pet-el-card">
          <div class="pet-el-card__name">${escapeHtml(e.pet)}</div>
          <div class="pet-el-card__attr">${escapeHtml(e.element)}</div>
          <div class="pet-el-card__note">${escapeHtml(e.note)}</div>
        </div>
      `
      )
      .join("");

    const sysHtml = pets.systems
      .filter((s) => matchText(`${s.title} ${s.points.join(" ")}`))
      .map(
        (s) => `
        <div class="guide-subcard guide-tone-${s.tone}">
          <div class="guide-subcard__title">${escapeHtml(s.title)}</div>
          <ul class="guide-bullet-list">
            ${s.points.map((pt) => `<li>${escapeHtml(pt)}</li>`).join("")}
          </ul>
        </div>
      `
      )
      .join("");

    const tierHtml = pets.tiers
      .filter((t) => matchText(`${t.tier} ${t.items}`))
      .map(
        (t) => `
        <div class="pet-tier-row guide-tone-${t.tone}">
          <div class="pet-tier-row__badge">${escapeHtml(t.tier)}</div>
          <div class="pet-tier-row__text">${escapeHtml(t.items)}</div>
        </div>
      `
      )
      .join("");

    container.innerHTML = `
      <div class="card">
        <div class="section-head">
          <h2>🐾 八大靈獸屬性對應（同屬套用屬攻・固有跨屬皆生效）</h2>
          <a class="guide-md-link" href="https://github.com/aarotang/tk-utils/blob/main/docs/runes_and_pets.md" target="_blank" rel="noopener">📄 GitHub 完整文件 ↗</a>
        </div>
        <div class="pet-el-grid">${elHtml || `<div class="hint">無符合結果</div>`}</div>
      </div>

      <div class="card">
        <div class="section-head">
          <h2>⚙️ 轉生 vs 頓悟 vs 放歸（防踩坑指南）</h2>
          <span class="hint">3★ 最高星上限 LV.30，固定 1 條 2★＋1 條 3★ 固有</span>
        </div>
        <div class="guide-cards-3col">${sysHtml || `<div class="hint">無符合結果</div>`}</div>
      </div>

      <div class="card">
        <div class="section-head">
          <h2>🏆 PVP 靈獸詞條優先度排行（PVP 詞條 ＞＞ 9% 屬攻）</h2>
        </div>
        <div class="pet-tier-list">${tierHtml || `<div class="hint">無符合結果</div>`}</div>
      </div>
    `;
    return;
  }

  if (tab === "runes") {
    const r = state.guides.runes;
    const classes = ["all", "📜 策士", "🛡️ 猛將", "⚔️ 勇將", "🏹 弓手", "👑 君主"];
    const filteredSets = r.sets.filter((s) => {
      if (state.guideRuneClass !== "all" && s.cls !== state.guideRuneClass) return false;
      if (q && !`${s.cls} ${s.name} ${s.stats} ${s.set2} ${s.set3}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const classPills = classes
      .map(
        (c) =>
          `<button class="pill-btn${state.guideRuneClass === c ? " active" : ""}" data-rune-cls="${escapeHtml(c)}">${c === "all" ? "全部五職業" : escapeHtml(c)}</button>`
      )
      .join("");

    const rowsHtml = filteredSets
      .map(
        (s) => `
        <tr>
          <td><strong>${escapeHtml(s.cls)}</strong></td>
          <td><strong>${escapeHtml(s.name)}</strong></td>
          <td>${escapeHtml(s.stats)}</td>
          <td class="rune-hi">${escapeHtml(s.set2)}</td>
          <td>${escapeHtml(s.set3)}</td>
        </tr>
      `
      )
      .join("");

    const luckHtml = r.luck_formula
      .map(
        (lf) => `
        <div class="luck-formula-card">
          <div class="luck-formula-card__item">${escapeHtml(lf.item)}</div>
          <div class="luck-formula-card__val">${escapeHtml(lf.val)}</div>
        </div>
      `
      )
      .join("");

    container.innerHTML = `
      <div class="card">
        <div class="section-head">
          <h2>💎 五職業 4★ 紅符套裝效果表</h2>
          <a class="guide-md-link" href="https://github.com/aarotang/tk-utils/blob/main/docs/runes_and_pets.md" target="_blank" rel="noopener">📄 GitHub 完整文件 ↗</a>
        </div>
        <p class="hint" style="margin-bottom:10px;">${escapeHtml(r.intro)}</p>
        <div class="filter-pills" id="guide-rune-cls-pills" style="margin-bottom:12px;">${classPills}</div>
        <div class="guide-table-wrap">
          <table class="guide-table">
            <thead>
              <tr><th>職業</th><th>套裝名稱</th><th>主屬性構成</th><th>2 件套裝效果</th><th>3 件套裝效果</th></tr>
            </thead>
            <tbody>${rowsHtml || `<tr><td colspan="5" class="hint">無符合條件的符文套裝</td></tr>`}</tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="section-head">
          <h2>💎 紅符畢業 ＋ 紫符高 CP 平替（分模式裝配總表）</h2>
          <span class="hint">PvP 豪傑 · 迷宮競速 · 亂鬥雙隊一看就抄</span>
        </div>
        <ul class="guide-bullet-list" style="margin-bottom:14px;">
          ${(r.saving_rules || []).map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
        </ul>
        ${(r.mode_builds || [])
          .map((mb) => {
            const mbRows = (mb.rows || [])
              .filter((row) => !q || `${mb.mode} ${row.role} ${row.red} ${row.purple} ${row.note}`.toLowerCase().includes(q))
              .map(
                (row) => `
                <tr>
                  <td><strong>${escapeHtml(row.role)}</strong></td>
                  <td>${escapeHtml(row.red)}</td>
                  <td>${escapeHtml(row.purple)}</td>
                  <td class="hint">${escapeHtml(row.note)}</td>
                </tr>
              `
              )
              .join("");
            if (!mbRows) return "";
            return `
              <h3 style="margin:14px 0 8px;font-size:1rem;">${escapeHtml(mb.mode)}</h3>
              <div class="guide-table-wrap" style="margin-bottom:12px;">
                <table class="guide-table">
                  <thead>
                    <tr><th>定位與代表武將</th><th>🔴 紅符畢業推薦</th><th>🟣 紫符高 CP 平替</th><th>實戰原因</th></tr>
                  </thead>
                  <tbody>${mbRows}</tbody>
                </table>
              </div>
            `;
          })
          .join("")}
      </div>

      <div class="card">
        <div class="section-head">
          <h2>🍀 幸運屬性官方完整公式（決定 PvP 0 秒開場技先手順序）</h2>
          <span class="hint">來源：2025/11/17 官方公告</span>
        </div>
        <div class="luck-formula-grid">${luckHtml}</div>
        ${
          (r.luck_qa || []).length
            ? `<div class="guide-cards-2col" style="margin-top:14px;">
                ${r.luck_qa
                  .filter((qa) => !q || `${qa.q} ${qa.a}`.toLowerCase().includes(q))
                  .map(
                    (qa) => `
                  <div class="guide-subcard">
                    <div class="guide-subcard__title">🎲 ${escapeHtml(qa.q)}</div>
                    <p class="guide-subcard__desc">${escapeHtml(qa.a)}</p>
                  </div>
                `
                  )
                  .join("")}
              </div>`
            : ""
        }
      </div>
    `;

    container.querySelectorAll("#guide-rune-cls-pills [data-rune-cls]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.guideRuneClass = btn.dataset.runeCls;
        renderGuides();
      });
    });
    return;
  }

  if (tab === "limit_break" && state.guides.limit_break) {
    const lb = state.guides.limit_break;
    const sq = lb.sun_quan_case || {};
    const routesHtml = (sq.routes || [])
      .filter((rt) => !q || `${rt.name} ${rt.nodes} ${rt.verdict}`.toLowerCase().includes(q))
      .map(
        (rt) => `
        <div class="guide-subcard guide-tone-${rt.tone || "blue"}">
          <div class="guide-subcard__title">${escapeHtml(rt.name)}</div>
          <p class="guide-subcard__desc" style="margin:6px 0;"><strong>各階核心詞條：</strong>${escapeHtml(rt.nodes)}</p>
          <p class="hint"><strong>實戰點評：</strong>${escapeHtml(rt.verdict)}</p>
        </div>
      `
      )
      .join("");
    const roleRowsHtml = (lb.role_rules || [])
      .filter((rr) => !q || `${rr.role} ${rr.pick} ${rr.why}`.toLowerCase().includes(q))
      .map(
        (rr) => `
        <tr>
          <td><strong>${escapeHtml(rr.role)}</strong></td>
          <td>${escapeHtml(rr.pick)}</td>
          <td class="hint">${escapeHtml(rr.why)}</td>
        </tr>
      `
      )
      .join("");

    container.innerHTML = `
      <div class="card lab-banner-card">
        <div class="section-head">
          <h2>⬆️ 突破極限（+1～+5）特化路線點法指南</h2>
          <span class="hint">隨時可切換路線且保留已學進度</span>
        </div>
        <div class="lab-headline">🌟 ${escapeHtml(lb.headline)}</div>
        <ul class="guide-bullet-list" style="margin-top:10px;">
          ${(lb.principles || []).map((p) => `<li>${escapeHtml(p)}</li>`).join("")}
        </ul>
      </div>

      <div class="card">
        <div class="section-head">
          <h2>${escapeHtml(sq.title || "👑 實錄範例：孫權突破極限")}</h2>
          <div class="guide-chips-row" style="margin:0;">${renderGuideHeroChips(sq.hero_ids || ["sun_quan"])}</div>
        </div>
        <div class="guide-cards-2col">${routesHtml || `<div class="hint">無符合結果</div>`}</div>
      </div>

      <div class="card">
        <div class="section-head">
          <h2>🧭 各定位武將突破極限選路速查表</h2>
        </div>
        <div class="guide-table-wrap">
          <table class="guide-table">
            <thead>
              <tr><th>定位與代表武將</th><th>優先特化方向</th><th>實戰原因</th></tr>
            </thead>
            <tbody>${roleRowsHtml || `<tr><td colspan="3" class="hint">無符合結果</td></tr>`}</tbody>
          </table>
        </div>
      </div>
    `;
    return;
  }

  if (tab === "labyrinth") {
    const lab = state.guides.labyrinth;
    const rulesHtml = lab.rules.map((r) => `<li>${escapeHtml(r)}</li>`).join("");
    const goldenHtml = lab.golden_rules
      .filter((g) => !q || `${g.title} ${g.desc}`.toLowerCase().includes(q))
      .map(
        (g) => `
        <div class="guide-subcard">
          <div class="guide-subcard__title">${escapeHtml(g.title)}</div>
          <p class="guide-subcard__desc">${escapeHtml(g.desc)}</p>
        </div>
      `
      )
      .join("");
    const abHtml = (lab.ab_tests || [])
      .filter((t) => !q || `${t.time} ${t.ratio} ${t.team} ${t.verdict}`.toLowerCase().includes(q))
      .map(
        (t) => `
        <div class="guide-subcard">
          <div class="guide-subcard__title">${escapeHtml(t.time)}</div>
          <div class="guide-subcard__sub">${escapeHtml(t.ratio)}</div>
          <div class="guide-chips-row">${renderGuideHeroChips(t.hero_ids)}</div>
          <p class="guide-subcard__desc" style="margin-top:6px;">${escapeHtml(t.verdict)}</p>
        </div>
      `
      )
      .join("");
    const faqHtml = (lab.faq || [])
      .filter((f) => !q || `${f.q} ${f.a}`.toLowerCase().includes(q))
      .map(
        (f) => `
        <div class="guide-subcard">
          <div class="guide-subcard__title">${escapeHtml(f.q)}</div>
          <div class="guide-chips-row">${renderGuideHeroChips(f.hero_ids)}</div>
          <p class="guide-subcard__desc" style="margin-top:6px;white-space:pre-line;">${escapeHtml(f.a)}</p>
        </div>
      `
      )
      .join("");

    container.innerHTML = `
      <div class="card lab-banner-card">
        <div class="section-head">
          <h2>🏃 每週迷宮（Labyrinth）競速拿元寶攻略</h2>
          <a class="guide-md-link" href="https://github.com/aarotang/tk-utils/blob/main/docs/labyrinth.md" target="_blank" rel="noopener">📄 GitHub 完整文件 ↗</a>
        </div>
        <div class="lab-headline">⚡ ${escapeHtml(lab.headline)}</div>
        <ul class="guide-bullet-list" style="margin-top:10px;">${rulesHtml}</ul>
      </div>

      ${
        abHtml
          ? `<div class="card">
              <div class="section-head">
                <h2>⏱️ 實測 A/B 秒數對照紀錄（3:50 vs 4:01 vs 5:47）</h2>
                <span class="hint">黃金比例：2～3 輔配 3～4 輸出，攻速上限僅疊 2 層！</span>
              </div>
              <div class="guide-cards-2col">${abHtml}</div>
            </div>`
          : ""
      }

      ${
        faqHtml
          ? `<div class="card">
              <div class="section-head">
                <h2>❓ 迷宮熱門選角 Q&A（雪夢魘 vs 原版孫魯班 · 劉協 · 養由基）</h2>
              </div>
              <div class="guide-cards-2col">${faqHtml}</div>
            </div>`
          : ""
      }

      <div class="card">
        <div class="section-head">
          <h2>🔥 迷宮競速組隊 5 大鐵律</h2>
        </div>
        <div class="guide-cards-2col">${goldenHtml || `<div class="hint">無符合結果</div>`}</div>
      </div>

      <div class="card">
        <div class="section-head">
          <h2>⚡ 迷宮「每波首攻攻速角」終極排行（實錄認證！）</h2>
          <span class="hint">點擊武將徽章可直接查 4 招技能</span>
        </div>
        <div class="guide-cards-2col">
          ${(lab.speed_tiers || [])
            .filter((t) => !q || `${t.rank} ${t.title} ${t.desc}`.toLowerCase().includes(q))
            .map(
              (t) => `
            <div class="guide-subcard">
              <div class="guide-subcard__title">${escapeHtml(t.rank)}</div>
              <div class="guide-subcard__sub">${escapeHtml(t.title)}</div>
              <div class="guide-chips-row">${renderGuideHeroChips(t.hero_ids)}</div>
              <p class="guide-subcard__desc" style="margin-top:6px;">${escapeHtml(t.desc)}</p>
            </div>
          `
            )
            .join("")}
        </div>
      </div>

      <div class="card">
        <div class="section-head">
          <h2>⚔️ 推薦遠程攻速核心 vs 拖秒大坑避雷</h2>
          <span class="hint">點擊武將徽章可查看技能（搭配雪夢魘孫魯班／禰衡／武侯諸葛亮／白呂蒙每波攻速最猛）</span>
        </div>
        <div class="guide-cards-2col">
          <div class="guide-subcard guide-tone-green">
            <div class="guide-subcard__title">✅ 推薦遠程攻速／連擊核心</div>
            <div class="guide-chips-row">${renderGuideHeroChips(lab.core_hero_ids)}</div>
            <p class="hint" style="margin-top:6px;">搭配 雪夢魘孫魯班（每波攻速+30%×2＋攻+30%×2）／禰衡（攻速+30%×2）＋ 白色的呂蒙 ＋ 貫徹的賈詡組成全遠程零跑圖機槍隊！</p>
          </div>
          <div class="guide-subcard guide-tone-red">
            <div class="guide-subcard__title">🚫 拖秒大坑避雷（長過場動畫／近戰跑圖）</div>
            <div class="guide-chips-row">${renderGuideHeroChips(lab.avoid_hero_ids)}</div>
            <p class="hint" style="margin-top:6px;">PvP 極強但在迷宮會因近戰跑圖、慢動作大招與 40 段火彈反彈動畫大幅拖慢通關總秒數！</p>
          </div>
        </div>
      </div>
    `;
    return;
  }

  if (tab === "legacy_meta" && state.guides.legacy_meta) {
    const lm = state.guides.legacy_meta;
    const dualHtml = (lm.brawl_dual_teams || [])
      .filter((t) => !q || `${t.title} ${t.desc}`.toLowerCase().includes(q))
      .map(
        (t) => `
        <div class="guide-subcard guide-tone-${t.tone || "blue"}">
          <div class="guide-subcard__title">${escapeHtml(t.title)}</div>
          <div class="guide-chips-row">${renderGuideHeroChips(t.hero_ids)}</div>
          <p class="guide-subcard__desc" style="margin-top:6px;">${escapeHtml(t.desc)}</p>
        </div>
      `
      )
      .join("");
    const top10Rows = (lm.s36_top10 || [])
      .filter((r) => !q || `${r.rank} ${r.player} ${r.team} ${r.note}`.toLowerCase().includes(q))
      .map(
        (r) => `
        <tr>
          <td><strong>${escapeHtml(r.rank)}</strong><div class="hint">${escapeHtml(r.player)}</div></td>
          <td>
            <div style="margin-bottom:4px;">${escapeHtml(r.team)}</div>
            <div class="guide-chips-row" style="margin:0;">${renderGuideHeroChips(r.hero_ids)}</div>
          </td>
          <td class="hint">${escapeHtml(r.note)}</td>
        </tr>
      `
      )
      .join("");
    const groupsHtml = lm.groups
      .map((grp) => {
        const itemsHtml = grp.items
          .filter((it) => !q || `${grp.title} ${it.label} ${it.detail}`.toLowerCase().includes(q))
          .map(
            (it) => `
          <div class="guide-subcard">
            <div class="guide-subcard__title">${escapeHtml(it.label)}</div>
            <div class="guide-chips-row">${renderGuideHeroChips(it.hero_ids)}</div>
            <p class="guide-subcard__desc" style="margin-top:6px;">${escapeHtml(it.detail)}</p>
          </div>
        `
          )
          .join("");
        if (!itemsHtml) return "";
        return `
          <div class="card">
            <div class="section-head">
              <h2>${escapeHtml(grp.title)}</h2>
            </div>
            <p class="hint" style="margin-bottom:10px;">${escapeHtml(grp.desc)}</p>
            <div class="guide-cards-2col">${itemsHtml}</div>
          </div>
        `;
      })
      .join("");

    container.innerHTML = `
      <div class="card lab-banner-card">
        <div class="section-head">
          <h2>🔥 亂鬥・純火隊・國家隊 傳承實戰速查榜</h2>
          <span class="hint">點擊任何武將徽章立刻打開 4 招技能卡！</span>
        </div>
        <div class="lab-headline">⚔️ ${escapeHtml(lm.headline)}</div>
      </div>

      ${
        dualHtml
          ? `<div class="card">
              <div class="section-head">
                <h2>🐉 龍之旗專屬：亂鬥「防禦隊＋攻擊隊」雙隊定案</h2>
                <span class="hint">進攻隊務必全員紫+5＋18 顆 +15 紫符＋6 靈獸！</span>
              </div>
              <div class="guide-cards-2col">${dualHtml}</div>
            </div>`
          : ""
      }

      ${
        top10Rows
          ? `<div class="card">
              <div class="section-head">
                <h2>🏆 亂鬥第 36 季「全服 #1～#10」防守陣容完整解密</h2>
                <span class="hint">樂毅 (6/10) · 秦始皇 (5/10) · 李斯 & 龐煖 (各 4/10)</span>
              </div>
              <div class="guide-table-wrap">
                <table class="guide-table">
                  <thead>
                    <tr><th>名次 / 玩家</th><th>防守 6 人陣容（可點擊查技能）</th><th>流派亮點與羈絆</th></tr>
                  </thead>
                  <tbody>${top10Rows}</tbody>
                </table>
              </div>
            </div>`
          : ""
      }

      ${groupsHtml || `<div class="card hint">沒有符合「${escapeHtml(q)}」的傳承攻略項目。</div>`}
    `;
    return;
  }
}

function bindEvents() {
  const themeBtn = document.getElementById("theme-toggle-btn");
  if (themeBtn) themeBtn.addEventListener("click", toggleTheme);

  document.querySelectorAll(".nav-tab").forEach((btn) => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.mode = btn.dataset.mode;
      document.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("active", b === btn));
      document
        .getElementById("nation-selector-wrap")
        .classList.toggle("hidden", state.mode !== "nation");
      renderBuilder();
    });
  });

  document.getElementById("nation-select").addEventListener("change", (e) => {
    state.nation = e.target.value;
    renderBuilder();
  });

  document.getElementById("clear-team-btn").addEventListener("click", () => {
    state.teamIds = [];
    hideAutoFillBanner();
    renderBuilder();
  });
  document.getElementById("auto-fill-owned-btn").addEventListener("click", () => autoRecommendTeam("owned"));
  document.getElementById("auto-fill-all-btn").addEventListener("click", () => autoRecommendTeam("all"));
  document.getElementById("auto-fill-undo-btn").addEventListener("click", undoAutoRecommend);

  // My Roster controls
  document.getElementById("toggle-owned-btn").addEventListener("click", () => {
    state.onlyOwned = !state.onlyOwned;
    saveRoster();
    renderBuilder();
  });
  document.getElementById("open-roster-btn").addEventListener("click", openRosterModal);
  document.getElementById("vs-open-roster-btn").addEventListener("click", openRosterModal);
  document.getElementById("roster-modal-close").addEventListener("click", closeRosterModal);
  document.querySelector("[data-close-roster]").addEventListener("click", closeRosterModal);
  document.getElementById("roster-search").addEventListener("input", renderRosterModal);

  document.getElementById("roster-load-default-btn").addEventListener("click", applyDefaultRoster);
  document.getElementById("roster-select-all-btn").addEventListener("click", () => {
    state.ownedIds = new Set(state.heroes.map((h) => h.id));
    saveRoster();
    renderRosterModal();
    renderBuilder();
    renderVersus();
  });
  document.getElementById("roster-clear-btn").addEventListener("click", () => {
    state.ownedIds.clear();
    state.starredIds.clear();
    saveRoster();
    renderRosterModal();
    renderBuilder();
    renderVersus();
  });
  document.getElementById("roster-export-btn").addEventListener("click", async () => {
    const code = JSON.stringify({ owned: [...state.ownedIds], starred: [...state.starredIds] });
    try {
      await navigator.clipboard.writeText(code);
      alert("已複製你的武將庫匯出代碼！可直接貼到另一台裝置「匯入代碼」。");
    } catch (_) {
      window.prompt("請手動複製下方匯出代碼：", code);
    }
  });
  document.getElementById("roster-import-btn").addEventListener("click", () => {
    const raw = window.prompt("請貼上先前匯出的武將庫 JSON 代碼：");
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.owned)) throw new Error("格式不正確");
      state.ownedIds = new Set(parsed.owned.filter((id) => state.heroMap.has(id)));
      state.starredIds = new Set(
        (parsed.starred || []).filter((id) => state.heroMap.has(id) && state.ownedIds.has(id))
      );
      saveRoster();
      renderRosterModal();
      renderBuilder();
      renderVersus();
      alert(`匯入成功！共載入 ${state.ownedIds.size} 位持有武將（含 ${state.starredIds.size} 位主力）。`);
    } catch (err) {
      alert(`匯入失敗：${err.message}`);
    }
  });

  // Builder -> Versus sync & 60s Blitz controls
  document.getElementById("send-to-versus-btn").addEventListener("click", () => {
    state.vsMyIds = [...state.teamIds];
    saveVsMyTeam();
    switchTab("versus");
  });
  document.getElementById("vs-sync-builder-btn").addEventListener("click", () => {
    state.vsMyIds = [...state.teamIds];
    saveVsMyTeam();
    renderVersus();
  });
  document.getElementById("vs-timer-btn").addEventListener("click", toggleBlitzTimer);
  document.getElementById("vs-auto-next-btn").addEventListener("click", () => {
    state.vsAutoNext = !state.vsAutoNext;
    renderBlitzBoard();
  });
  document.getElementById("vs-reset-all-btn").addEventListener("click", resetBlitzRound);
  document.getElementById("vs-roster-only-btn").addEventListener("click", () => {
    state.vsRosterOnly = !state.vsRosterOnly;
    saveRoster();
    renderVersus();
  });
  document.querySelectorAll("[data-vs-target]").forEach((btn) => {
    btn.addEventListener("click", () => setVersusTarget(btn.dataset.vsTarget));
  });
  document.getElementById("vs-clear-my").addEventListener("click", () => {
    state.vsMyIds = [];
    saveVsMyTeam();
    renderVersus();
  });
  document.getElementById("vs-clear-enemy").addEventListener("click", () => {
    getActiveEnemySlot().ids = [];
    syncActiveEnemyIds();
    renderVersus();
  });
  document.querySelectorAll("#vs-qw-group-modes [data-qw-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.vsQuickWallMode = btn.dataset.qwMode;
      try {
        localStorage.setItem(VS_QW_MODE_STORAGE_KEY, state.vsQuickWallMode);
      } catch (_) {
        // ignore
      }
      renderBlitzQuickWall();
    });
  });
  document.getElementById("vs-qw-search").addEventListener("input", renderBlitzQuickWall);

  for (const id of ["picker-search", "picker-faction", "picker-class"]) {
    document.getElementById(id).addEventListener("input", renderPicker);
    document.getElementById(id).addEventListener("change", renderPicker);
  }

  document.getElementById("effect-search").addEventListener("input", renderEffects);
  document.querySelectorAll("#effect-filters [data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.effectFilter = btn.dataset.filter;
      document
        .querySelectorAll("#effect-filters [data-filter]")
        .forEach((b) => b.classList.toggle("active", b === btn));
      renderEffects();
    });
  });

  document.querySelectorAll("#hero-group-pills [data-hero-group]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.heroGroupTab = btn.dataset.heroGroup;
      renderHeroesDirectory();
    });
  });
  document.getElementById("hero-owned-only-btn").addEventListener("click", () => {
    state.heroOwnedOnly = !state.heroOwnedOnly;
    syncRosterButtons();
    renderHeroesDirectory();
  });
  for (const id of ["hero-search", "hero-faction-filter", "hero-element-filter", "hero-class-filter"]) {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("input", renderHeroesDirectory);
      el.addEventListener("change", renderHeroesDirectory);
    }
  }

  // Guides subtabs & filters
  document.querySelectorAll("#guide-subtabs [data-guide]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeGuideTab = btn.dataset.guide;
      document.querySelectorAll("#guide-subtabs [data-guide]").forEach((b) => {
        b.classList.toggle("active", b.dataset.guide === state.activeGuideTab);
      });
      const mustBtn = document.getElementById("guide-must-only-btn");
      if (mustBtn) mustBtn.classList.toggle("hidden", state.activeGuideTab !== "perks");
      renderGuides();
    });
  });
  const guideSearch = document.getElementById("guide-search");
  if (guideSearch) guideSearch.addEventListener("input", renderGuides);
  const guideMustBtn = document.getElementById("guide-must-only-btn");
  if (guideMustBtn) {
    guideMustBtn.addEventListener("click", () => {
      state.guideMustOnly = !state.guideMustOnly;
      guideMustBtn.classList.toggle("active", state.guideMustOnly);
      renderGuides();
    });
  }

  document.getElementById("modal-close").addEventListener("click", closeModal);
  document.querySelector("#hero-modal .modal__backdrop").addEventListener("click", closeModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      hidePopover(true);
      closeModal();
      closeRosterModal();
    }
  });

  // Delegated interactions for effect tags, inline effects, luck tooltip, and hero matchup chips
  const pop = document.getElementById("info-popover");
  pop.addEventListener("mouseenter", () => clearTimeout(state.popoverHideTimer));
  pop.addEventListener("mouseleave", scheduleHidePopover);

  document.addEventListener("mouseover", (e) => {
    if (state.popoverPinned) return;
    const effEl = e.target.closest("[data-effect]");
    if (effEl) {
      showEffectPopover(effEl.dataset.effect, effEl, false);
      return;
    }
    const luckEl = e.target.closest("[data-luck-hero]");
    if (luckEl) {
      showLuckPopover(luckEl.dataset.luckHero, luckEl, false);
    }
  });

  document.addEventListener("mouseout", (e) => {
    if (e.target.closest("[data-effect]") || e.target.closest("[data-luck-hero]")) {
      scheduleHidePopover();
    }
  });

  document.addEventListener("click", (e) => {
    const effEl = e.target.closest("[data-effect]");
    if (effEl) {
      e.stopPropagation();
      showEffectPopover(effEl.dataset.effect, effEl, true);
      return;
    }
    const luckEl = e.target.closest("[data-luck-hero]");
    if (luckEl) {
      e.stopPropagation();
      showLuckPopover(luckEl.dataset.luckHero, luckEl, true);
      return;
    }
    const expandBtn = e.target.closest("[data-expand-counter]");
    if (expandBtn) {
      e.stopPropagation();
      const moreSpan = expandBtn.nextElementSibling;
      if (moreSpan && moreSpan.classList.contains("counter-more-heroes")) {
        moreSpan.classList.remove("hidden");
      }
      expandBtn.remove();
      return;
    }
    const heroChip = e.target.closest("[data-hero-id]");
    if (heroChip) {
      e.stopPropagation();
      if (heroChip.closest("#info-popover")) {
        hidePopover(true);
      }
      openHeroModal(heroChip.dataset.heroId);
      return;
    }
    if (!e.target.closest("#info-popover")) {
      hidePopover(true);
    }
  });
}

async function init() {
  try {
    const [effRes, heroRes, guideRes] = await Promise.all([
      fetch("./data/effects.json"),
      fetch("./data/heroes.json"),
      fetch("./data/guides.json"),
    ]);
    const effData = await effRes.json();
    const heroData = await heroRes.json();
    const guideData = await guideRes.json();

    state.effects = effData.effects || [];
    state.heroes = heroData.heroes || [];
    state.presets = heroData.presets || [];
    state.guides = guideData;
    state.effects.forEach((e) => state.effectMap.set(e.name, e));
    state.effectNamesSorted = state.effects.map((e) => e.name).sort((a, b) => b.length - a.length);
    state.heroes.forEach((h) => state.heroMap.set(h.id, h));

    try {
      const savedAcct = localStorage.getItem(ACTIVE_ACCOUNT_STORAGE_KEY);
      if (savedAcct && ACCOUNT_PROFILES.some((p) => p.id === savedAcct)) {
        state.activeAccountId = savedAcct;
      }
      const savedQwMode = localStorage.getItem(VS_QW_MODE_STORAGE_KEY);
      if (savedQwMode && ["class", "threat", "faction"].includes(savedQwMode)) {
        state.vsQuickWallMode = savedQwMode;
      }
    } catch (_) {
      // ignore
    }

    loadRoster();
    buildAllSkillMatchups();
    populateFactionSelects();
    renderPresets();
    renderEnemyPresets();
    renderAccountSwitcher();
    syncThemeUI();
    bindEvents();

    if (state.presets.length > 0) {
      applyPreset(state.presets[0]);
    } else {
      renderBuilder();
    }

    // Initialize 6v6 Versus (auto-restore saved My Team, default editing Enemy #1!)
    state.vsMyIds = loadVsMyTeam(state.teamIds);
    state.vsEnemies = [
      { ids: [], perkTier: "mid" },
      { ids: [], perkTier: "mid" },
      { ids: [], perkTier: "mid" },
    ];
    state.vsActiveEnemyIdx = 0;
    syncActiveEnemyIds();
    setVersusTarget("enemy");
    renderVersus();

    renderEffects();
    renderHeroesDirectory();
    renderGuides();
  } catch (err) {
    document.querySelector("main").innerHTML = `
      <div class="card">
        <h2>⚠️ 無法載入資料檔</h2>
        <p style="margin-top:8px; color: var(--muted);">請透過 GitHub Pages 或本機伺服器開啟（例如 <code>python3 -m http.server -d docs 8000</code>）。錯誤訊息：${escapeHtml(err.message)}</p>
      </div>
    `;
  }
}

init();
