const TEAM_SIZE = 6;

const CAPABILITIES = [
  { key: "opener", label: "🚀 開場先手/護盤", weight: 14, desc: "戰鬥開始技能4搶先壓制或保隊" },
  { key: "cc_immunity", label: "🛡️ 全隊免控/減傷", weight: 16, desc: "金剛不壞 / 鐵塊 / 沙漠的保護 / 狂暴化" },
  { key: "energy_engine", label: "⚡ 元氣循環引擎", weight: 14, desc: "咆哮 / 鬥魂 / 喜悅 / 全隊回元氣" },
  { key: "combo_engine", label: "🔄 全隊連擊加速", weight: 12, desc: "連擊100%(不可無效化)加速普攻技3" },
  { key: "energy_denial", label: "🔋 斷氣壓制", weight: 12, desc: "乾旱 / 元氣耗盡 / 降元氣 / 徵收" },
  { key: "anti_shield", label: "🔨 破盾破守護", weight: 10, desc: "粉碎鎧甲 / 崩壞 / 封鎖" },
  { key: "anti_revive", label: "💀 反復活(湮滅)", weight: 12, desc: "專剋法老的近衛隊與不死復活" },
  { key: "anti_evasion", label: "🎯 反迴避/清增益", weight: 10, desc: "封鎖 / 遲緩壓制疾風迴避流" },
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
    counterCheck: (h) => h.capabilities.anti_evasion || h.provides.includes("封鎖"),
    advice: "首選「劉備（封鎖：禁止迴避並解除/免疫增益）」；其次可用「伏羲／霸王呂布（遲緩）」解除敵方疾風狀態。",
  },
  {
    id: "threat_disarm",
    label: "張飛／孫堅／杜預（解除武裝＋粉碎鎧甲）",
    counterCheck: (h) => h.id === "zhang_liang" || h.provides.includes("金剛不壞") || h.provides.includes("狂暴化"),
    advice: "「張良（技3星星之歌）」看到我方中解除武裝／粉碎鎧甲／粉碎武器會直接觸發全隊 5~6 秒無敵＋元氣 +50%，是極佳反制位！",
  },
];

const state = {
  effects: [],
  heroes: [],
  presets: [],
  heroMap: new Map(),
  effectMap: new Map(),
  mode: "regular", // regular | nation | luanmen
  nation: "蜀",
  teamIds: [],
  selectedThreatId: META_THREATS[0].id,
  effectFilter: "all",
};

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function isHeroAllowedInMode(hero) {
  if (state.mode === "luanmen" && hero.rarity === "皇帝") {
    return { allowed: false, reason: "亂門模式禁用皇帝級武將" };
  }
  if (state.mode === "nation" && hero.faction !== state.nation) {
    return { allowed: false, reason: `國家戰僅限「${state.nation}」陣營` };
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
  const check = isHeroAllowedInMode(hero);
  if (!check.allowed) return;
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

  // 1. Explicit conditional skill trigger matches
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

  // 2. Combo engine + basic-attack skill 3 synergy
  const comboProviders = team.filter((h) => h.capabilities.combo_engine);
  const basicAttackUsers = team.filter((h) =>
    (h.skills || []).some((s) => /每進行\s*\d+\s*次基本攻擊/.test(s.trigger || ""))
  );
  if (comboProviders.length > 0 && basicAttackUsers.length >= 2) {
    synergies.push(
      `🔄 <strong>${escapeHtml(comboProviders.map((h) => h.name).join("、"))}</strong> 提供全隊「不可無效化連擊 100%」，大幅加速 <strong>${escapeHtml(basicAttackUsers.map((h) => h.name).join("、"))}</strong> 的普攻觸發技能 3 循環！`
    );
  }

  // 3. Double anti-pierce wall
  const antiPierce = team.filter((h) => h.capabilities.anti_pierce);
  if (antiPierce.length >= 2) {
    synergies.push(
      `🛡️ <strong>${escapeHtml(antiPierce.map((h) => h.name).join("＋"))}</strong> 雙 100% 穿透傷害減免，對面全體穿透爆發幾乎打不動。`
    );
  }

  // 4. Anti-revive + Pharaoh Guard mirror match advantage
  const hasZhangFei = team.some((h) => h.id === "zhang_fei");
  const hasCleo = team.some((h) => h.id === "cleopatra");
  if (hasZhangFei && hasCleo) {
    synergies.push(
      `👑 <strong>張飛＋克利奧帕特拉</strong> 雙核心組合：我方同時擁有沙漠保護＋法老近衛隊保命，且張飛「湮滅」能在內戰中直接破解對面克利奧帕特拉！`
    );
  }

  // 5. Faction concentration
  const factionCounts = {};
  for (const h of team) {
    factionCounts[h.faction] = (factionCounts[h.faction] || 0) + 1;
  }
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
    if (holders.length > 0) {
      score += cap.weight;
    }
  }

  // Bonus for anti_pierce & sustain & full 6 heroes
  const antiPierceHolders = team.filter((h) => h.capabilities?.anti_pierce);
  if (antiPierceHolders.length > 0) score = Math.min(100, score + 4);
  if (team.length < TEAM_SIZE) {
    score = Math.round((score * team.length) / TEAM_SIZE);
  }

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
      warnings.push("缺少反迴避／清增益手段（如劉備封鎖、伏羲遲緩），面對姜維／夏侯淵／高迴避隊命中率可能吃虧。");
    }
    if (antiPierceHolders.length === 0 && team.length >= 4) {
      warnings.push("隊伍沒有「穿透傷害減少 100%」（劉備或王昭君），當前版本穿透技能極多，中後期承傷壓力會較大。");
    }
    const tankCount = team.filter((h) => h.role_class === "猛將").length;
    if (tankCount === 0 && team.length >= 4) {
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

    // Synergy bonus: hero enables teammate's trigger or teammate enables hero's trigger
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
        ${(hero.provides || []).slice(0, 2).map((e) => `<span class="tag">${escapeHtml(e)}</span>`).join("")}
      </div>
    `;
    card.querySelector(".slot-remove").addEventListener("click", (ev) => {
      ev.stopPropagation();
      removeHeroFromTeam(hero.id);
    });
    card.addEventListener("click", () => openHeroModal(hero.id));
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
    <span class="stat-chip">🍀 基礎幸運總和：<strong>${analysis.totalLuck}</strong></span>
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
  // Enforce mode constraints if user switched to luanmen/nation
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

  // Map effect name -> hero objects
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
    card.querySelectorAll("[data-hero-id]").forEach((chip) => {
      chip.addEventListener("click", () => openHeroModal(chip.dataset.heroId));
    });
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
          <div class="hero-card-name">${escapeHtml(hero.name)} <span class="tag tier-${hero.pvp_tier}">${hero.pvp_tier}</span></div>
          <div class="slot-meta">${escapeHtml(hero.faction)} · ${escapeHtml(hero.element)} · ${escapeHtml(hero.role_class)} ｜ ${escapeHtml(hero.rarity)} ｜ 基礎幸運 ${hero.luck_base}</div>
        </div>
        <button class="action-btn">${inTeam ? "已在隊中" : "＋ 加入隊伍"}</button>
      </div>
      <div class="hero-notes">${escapeHtml(hero.pvp_notes || "")}</div>
      <div class="mini-tags">
        ${(hero.provides || []).map((e) => `<span class="tag">${escapeHtml(e)}</span>`).join("")}
      </div>
      <ul class="skill-list">
        ${(hero.skills || [])
          .map(
            (s) => `<li><span class="skill-slot">技${s.slot}［${escapeHtml(s.name)}］</span>（${escapeHtml(s.trigger)}）：${escapeHtml(s.description)}</li>`
          )
          .join("")}
      </ul>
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
  const inTeam = state.teamIds.includes(hero.id);
  const modal = document.getElementById("hero-modal");
  const body = document.getElementById("modal-body");

  const sourceLink =
    hero.source_folder && hero.source_folder !== "meta-preset"
      ? `<a href="https://github.com/aarotang/tk-utils/blob/main/announcements/${encodeURIComponent(hero.source_folder)}/README.md" target="_blank" rel="noopener">查看原始公告截圖 ↗</a>`
      : `<span class="hint">Meta 預置核心（待補遊戲截圖）</span>`;

  body.innerHTML = `
    <h2 style="margin-bottom: 6px;">${escapeHtml(hero.title || hero.name)}</h2>
    <div class="mini-tags" style="margin-bottom: 12px;">
      <span class="tag tier-${hero.pvp_tier}">${hero.pvp_tier}</span>
      <span class="tag">${escapeHtml(hero.rarity)}</span>
      <span class="tag">${escapeHtml(hero.faction)}</span>
      <span class="tag">${escapeHtml(hero.element)}</span>
      <span class="tag">${escapeHtml(hero.role_class)}</span>
      <span class="tag">🍀 基礎幸運 ${hero.luck_base}</span>
    </div>
    <div class="hero-notes" style="margin-bottom: 14px;">${escapeHtml(hero.pvp_notes || "")}</div>
    ${
      hero.triggers_on?.length
        ? `<p style="font-size:0.85rem; margin-bottom: 10px;">🔗 <strong>條件觸發需求：</strong>${escapeHtml(hero.triggers_on.join("、"))}</p>`
        : ""
    }
    <ul class="skill-list" style="margin-bottom: 14px;">
      ${(hero.skills || [])
        .map(
          (s) => `<li><span class="skill-slot">技能${s.slot}［${escapeHtml(s.name)}］</span>（${escapeHtml(s.trigger)}）：${escapeHtml(s.description)}</li>`
        )
        .join("")}
    </ul>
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
    if (e.key === "Escape") closeModal();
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
    state.heroes.forEach((h) => state.heroMap.set(h.id, h));

    populateFactionSelects();
    renderPresets();
    bindEvents();

    // Load default top 2026 Meta preset on startup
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
