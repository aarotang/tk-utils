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

const state = {
  effects: [],
  heroes: [],
  presets: [],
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
};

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
    return `<span class="inline-effect" data-effect="${escapeHtml(canonical)}">${match}</span>`;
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
  const providers = state.heroes
    .filter((h) => (h.provides || []).includes(eff.name))
    .map((h) => h.name);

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
    ${eff.countered_by?.length ? `<div class="popover__meta">🛡️ <strong>反制方式：</strong>${escapeHtml(eff.countered_by.join("、"))}</div>` : ""}
    ${providers.length ? `<div class="popover__meta">⚔️ <strong>擁有武將：</strong>${escapeHtml(providers.join("、"))}</div>` : ""}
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
  if (state.mode === "nation" && hero.faction !== state.nation && hero.faction !== "多國籍") {
    return { allowed: false, reason: `國家戰僅限「${state.nation}」陣營（多國籍武將除外）` };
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

function analyzeTeam(team) {
  const coverage = {};
  let score = 0;

  for (const cap of CAPABILITIES) {
    const holders = team.filter((h) => Boolean(h.capabilities?.[cap.key]));
    coverage[cap.key] = holders;
    if (holders.length > 0) score += cap.weight;
  }

  const antiPierceHolders = team.filter((h) => h.capabilities?.anti_pierce);
  if (antiPierceHolders.length > 0) score = Math.min(100, score + 4);
  if (team.length < TEAM_SIZE) score = Math.round((score * team.length) / TEAM_SIZE);

  const totalLuck = team.reduce((sum, h) => sum + (h.luck_base || 0), 0);
  const synergies = detectTeamSynergies(team);

  const warnings = [];
  if (team.length === 0) {
    warnings.push("尚未選擇武將，可點上方「熱門範本隊」快速載入，或在左側挑選 6 位武將。");
  } else {
    if (team.length < TEAM_SIZE) {
      warnings.push(`隊伍還差 ${TEAM_SIZE - team.length} 位武將（一隊需 6 人），可參考下方「智慧補位推薦」。`);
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
      warnings.push("隊伍沒有「穿透傷害減少 100%」（劉備或王昭君），當前版本穿透技能極多，中後期承傷壓力會較大。");
    }
    if (!team.some((h) => h.role_class === "猛將") && team.length >= 4) {
      warnings.push("隊伍中沒有「猛將」前排（猛將額外提供 +2 幸運先手且負責吃傷／控場）。");
    }
  }

  return { score, totalLuck, coverage, synergies, warnings, antiPierceHolders };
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

    let pts = hero.pvp_tier === "T0" ? 28 : hero.pvp_tier === "T1" ? 16 : 8;
    const reasons = [];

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
      <div>
        <div class="slot-name">${escapeHtml(hero.name)}</div>
        <div class="slot-meta">${escapeHtml(hero.faction)} · ${escapeHtml(hero.element)} · ${escapeHtml(hero.role_class)}</div>
      </div>
      <div class="mini-tags">
        <span class="tag tier-${hero.pvp_tier}">${hero.pvp_tier}</span>
        <span class="tag">${escapeHtml(hero.rarity)}</span>
        ${(hero.provides || [])
          .slice(0, 2)
          .map((e) => `<span class="tag effect-trigger" data-effect="${escapeHtml(e)}">${escapeHtml(e)}</span>`)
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
    if (faction && h.faction !== faction) return false;
    if (roleClass && h.role_class !== roleClass) return false;
    if (query) {
      const hay = `${h.name} ${h.title} ${h.faction} ${h.element} ${h.role_class} ${(h.provides || []).join(" ")} ${h.pvp_notes || ""}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    container.innerHTML = `<div class="hint">找不到符合條件的武將。</div>`;
    return;
  }

  for (const hero of filtered) {
    const inTeam = teamSet.has(hero.id);
    const check = isHeroAllowedInMode(hero);
    const item = document.createElement("div");
    item.className = `picker-item ${inTeam ? "selected" : ""} ${!check.allowed ? "disabled-mode" : ""}`;
    item.innerHTML = `
      <div class="picker-info">
        <div class="picker-name">
          <span>${escapeHtml(hero.name)}</span>
          <span class="tag tier-${hero.pvp_tier}">${hero.pvp_tier}</span>
          <span class="tag">${escapeHtml(hero.rarity)}</span>
        </div>
        <div class="picker-sub">${escapeHtml(hero.faction)} · ${escapeHtml(hero.element)} · ${escapeHtml(hero.role_class)}${hero.provides?.length ? " ｜ " + escapeHtml(hero.provides.slice(0, 3).join("、")) : ""}</div>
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

  document.getElementById("team-meta-stats").innerHTML = `
    <span class="stat-chip" title="依官方幸運公式加總（稀有度+突破極限+職業）">🍀 基礎幸運總和：<strong>${analysis.totalLuck}</strong></span>
    <span class="stat-chip">👥 職業配置：${escapeHtml(roleSummary)}</span>
    <span class="stat-chip">🛡️ 抗穿透 100%：${analysis.antiPierceHolders.length ? escapeHtml(analysis.antiPierceHolders.map((h) => h.name).join("、")) : "無"}</span>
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
  const countersInTeam = team.filter((h) => active.counterCheck(h));
  const adviceBox = document.getElementById("counter-advice");
  adviceBox.innerHTML = `
    <div style="margin-bottom: 6px;">
      ${
        countersInTeam.length
          ? `✅ <strong>你目前隊伍已有反制手段：</strong>${escapeHtml(countersInTeam.map((h) => h.name).join("、"))}`
          : `⚠️ <strong>目前隊伍對「${escapeHtml(active.label)}」缺乏直接反制！</strong>`
      }
    </div>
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
          ? `<div class="effect-meta-row"><strong>反制方式：</strong>${escapeHtml(eff.countered_by.join("、"))}</div>`
          : ""
      }
    `;
    grid.appendChild(card);
  }
}

function renderHeroesDirectory() {
  const query = document.getElementById("hero-search").value.trim().toLowerCase();
  const faction = document.getElementById("hero-faction-filter").value;
  const roleClass = document.getElementById("hero-class-filter").value;
  const rarity = document.getElementById("hero-rarity-filter").value;
  const grid = document.getElementById("heroes-grid");
  const teamSet = new Set(state.teamIds);

  const list = state.heroes.filter((h) => {
    if (faction && h.faction !== faction) return false;
    if (roleClass && h.role_class !== roleClass) return false;
    if (rarity && h.rarity !== rarity) return false;
    if (query) {
      const skillText = (h.skills || []).map((s) => `${s.name} ${s.description}`).join(" ");
      const hay = `${h.name} ${h.title} ${h.faction} ${h.element} ${h.role_class} ${(h.provides || []).join(" ")} ${h.pvp_notes || ""} ${skillText}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  if (list.length === 0) {
    grid.innerHTML = `<div class="card hint">沒有符合條件的武將。</div>`;
    return;
  }

  grid.innerHTML = "";
  for (const hero of list) {
    const inTeam = teamSet.has(hero.id);
    const card = document.createElement("div");
    card.className = "hero-card";
    card.innerHTML = `
      <div class="hero-card-head">
        <div>
          <div class="hero-card-name" style="cursor:pointer;" data-hero-id="${hero.id}">
            ${escapeHtml(hero.name)} <span class="tag tier-${hero.pvp_tier}">${hero.pvp_tier}</span>
          </div>
          <div class="slot-meta">
            ${escapeHtml(hero.faction)} · ${escapeHtml(hero.element)} · ${escapeHtml(hero.role_class)} ｜ ${escapeHtml(hero.rarity)} ｜
            <span class="luck-trigger" data-luck-hero="${hero.id}">🍀 基礎幸運 ${hero.luck_base}</span>
          </div>
        </div>
        <button class="action-btn">${inTeam ? "已在隊中" : "＋ 加入隊伍"}</button>
      </div>
      <div class="hero-notes">${escapeHtml(hero.pvp_notes || "")}</div>
      <div class="mini-tags" title="滑鼠移過去或點擊可查看效果說明">
        ${(hero.provides || [])
          .map((e) => `<span class="tag effect-trigger" data-effect="${escapeHtml(e)}">${escapeHtml(e)}</span>`)
          .join("")}
      </div>
      <ul class="skill-list">
        ${(hero.skills || [])
          .map(
            (s) =>
              `<li><span class="skill-slot">技${s.slot}［${escapeHtml(s.name)}］</span>（${escapeHtml(s.trigger)}）：${highlightEffectsInText(s.description)}</li>`
          )
          .join("")}
      </ul>
      ${renderMatchupBoxHtml(hero.id, true)}
    `;
    card.querySelector(".action-btn").addEventListener("click", () => {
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

  const sourceLink =
    hero.source_folder && hero.source_folder !== "meta-preset"
      ? `<a href="https://github.com/aarotang/tk-utils/blob/main/announcements/${encodeURIComponent(hero.source_folder)}/README.md" target="_blank" rel="noopener">查看原始公告截圖 ↗</a>`
      : `<span class="hint">Meta 預置核心（待補遊戲截圖）</span>`;

  body.innerHTML = `
    <h2 style="margin-bottom: 6px;">${escapeHtml(hero.title || hero.name)}</h2>
    <div class="mini-tags" style="margin-bottom: 10px;">
      <span class="tag tier-${hero.pvp_tier}">${hero.pvp_tier}</span>
      <span class="tag">${escapeHtml(hero.rarity)}</span>
      <span class="tag">${escapeHtml(hero.faction)}</span>
      <span class="tag">${escapeHtml(hero.element)}</span>
      <span class="tag">${escapeHtml(hero.role_class)}</span>
      <span class="tag luck-trigger" data-luck-hero="${hero.id}">🍀 基礎幸運 ${hero.luck_base}</span>
    </div>
    <div class="hint" style="margin-bottom: 12px;">🍀 幸運算式：${escapeHtml(luckInfo.formula)}</div>
    <div class="hero-notes" style="margin-bottom: 12px;">${escapeHtml(hero.pvp_notes || "")}</div>
    ${
      hero.provides?.length
        ? `<div class="mini-tags" style="margin-bottom: 12px;">${hero.provides
            .map((e) => `<span class="tag effect-trigger" data-effect="${escapeHtml(e)}">${escapeHtml(e)}</span>`)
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
            `<li><span class="skill-slot">技能${s.slot}［${escapeHtml(s.name)}］</span>（${escapeHtml(s.trigger)}）：${highlightEffectsInText(s.description)}</li>`
        )
        .join("")}
    </ul>
    <div style="margin-bottom: 14px;">${renderMatchupBoxHtml(hero.id, false)}</div>
    <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
      ${sourceLink}
      <button id="modal-team-toggle" class="action-btn">${inTeam ? "從 6 人隊伍移出" : "＋ 加入 6 人隊伍"}</button>
    </div>
  `;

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
}

function populateFactionSelects() {
  const factions = [...new Set(state.heroes.map((h) => h.faction))];
  for (const id of ["picker-faction", "hero-faction-filter"]) {
    const sel = document.getElementById(id);
    for (const f of factions) {
      const opt = document.createElement("option");
      opt.value = f;
      opt.textContent = f;
      sel.appendChild(opt);
    }
  }
}

function bindEvents() {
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
    renderBuilder();
  });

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

  for (const id of ["hero-search", "hero-faction-filter", "hero-class-filter", "hero-rarity-filter"]) {
    document.getElementById(id).addEventListener("input", renderHeroesDirectory);
    document.getElementById(id).addEventListener("change", renderHeroesDirectory);
  }

  document.getElementById("modal-close").addEventListener("click", closeModal);
  document.querySelector(".modal__backdrop").addEventListener("click", closeModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      hidePopover(true);
      closeModal();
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
    const heroChip = e.target.closest("[data-hero-id]");
    if (heroChip) {
      e.stopPropagation();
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
    const [effRes, heroRes] = await Promise.all([
      fetch("./data/effects.json"),
      fetch("./data/heroes.json"),
    ]);
    const effData = await effRes.json();
    const heroData = await heroRes.json();

    state.effects = effData.effects || [];
    state.heroes = heroData.heroes || [];
    state.presets = heroData.presets || [];
    state.effects.forEach((e) => state.effectMap.set(e.name, e));
    state.effectNamesSorted = state.effects.map((e) => e.name).sort((a, b) => b.length - a.length);
    state.heroes.forEach((h) => state.heroMap.set(h.id, h));

    buildAllSkillMatchups();
    populateFactionSelects();
    renderPresets();
    bindEvents();

    if (state.presets.length > 0) {
      applyPreset(state.presets[0]);
    } else {
      renderBuilder();
    }
    renderEffects();
    renderHeroesDirectory();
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
