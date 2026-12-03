#!/usr/bin/env python3
"""
Sync newly extracted heroes & status effects from `announcements/*/meta.json`
into `docs/data/effects.json` and `docs/data/heroes.json`, then rebuild
`docs/effects.md` and `docs/heroes.md`.

Zero external dependencies / zero API calls.
"""

from __future__ import annotations

import hashlib
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
ANNOUNCEMENTS_DIR = REPO_ROOT / "announcements"
DATA_DIR = REPO_ROOT / "docs" / "data"
EFFECTS_JSON = DATA_DIR / "effects.json"
HEROES_JSON = DATA_DIR / "heroes.json"

sys.path.insert(0, str(REPO_ROOT / "scripts"))
import build_wiki_docs  # noqa: E402


def slugify_id(prefix: str, text: str) -> str:
    ascii_part = re.sub(r"[^a-z0-9]+", "_", text.lower()).strip("_")
    if ascii_part:
        return ascii_part
    short_hash = hashlib.sha1(text.encode("utf-8")).hexdigest()[:8]
    return f"{prefix}_{short_hash}"


def compute_luck_base(rarity: str, role_class: str) -> int:
    rarity_pts = 2 if rarity in ("皇帝", "活動", "神話") else 1
    growth_pts = 2  # Assume 突破極限 baseline for endgame PvP
    class_pts = 2 if role_class == "猛將" else (1 if role_class == "勇將" else 0)
    return rarity_pts + growth_pts + class_pts


def infer_capabilities(skills: list[dict], provides: list[str]) -> dict[str, bool]:
    all_text = " ".join(
        f"{s.get('trigger', '')} {s.get('description', '')}" for s in skills
    ) + " " + " ".join(provides)

    return {
        "opener": any(
            re.search(r"戰鬥開始時|每波攻勢開始時", s.get("trigger", "")) for s in skills
        ),
        "cc_immunity": bool(
            re.search(
                r"金剛不壞|鐵塊|沙漠的保護|狂暴化|逆流|幻計|不屈|免疫.*異常|異常.*抵抗100%",
                all_text,
            )
        ),
        "energy_engine": bool(
            re.search(r"元氣恢復|獲得元氣增加|元氣獲取提升|咆哮|鬥魂|喜悅|氣力\s*\+", all_text)
        ),
        "energy_denial": bool(
            re.search(r"元氣耗盡|元氣降低|元氣減少|乾旱|徵收|元氣獲得降低", all_text)
        ),
        "combo_engine": bool(re.search(r"連擊100%", all_text)),
        "anti_revive": bool(re.search(r"湮滅", all_text)),
        "anti_evasion": bool(re.search(r"封鎖|遲緩|標記", all_text)),
        "anti_shield": bool(re.search(r"崩壞|粉碎鎧甲|封鎖|湮滅", all_text)),
        "anti_pierce": bool(re.search(r"穿透傷害減少100%", all_text)),
        "pierce_dps": bool(re.search(r"穿透傷害", all_text)),
        "sustain": bool(
            re.search(r"治癒|治療|恢復|吸血|無敵|法老的近衛隊|降臨|克服|忍耐|不屈", all_text)
        ),
    }


def date_from_folder(folder_name: str) -> str:
    m = re.match(r"^(\d{4}-\d{2}-\d{2})", folder_name or "")
    if m:
        return m.group(1)
    m = re.match(r"^(\d{4}-\d{2})", folder_name or "")
    if m:
        return f"{m.group(1)}-01"
    return "0000-00-00"


def sync_from_announcements() -> tuple[int, int]:
    effects_data = json.loads(EFFECTS_JSON.read_text(encoding="utf-8"))
    heroes_data = json.loads(HEROES_JSON.read_text(encoding="utf-8"))

    effects_list: list[dict] = effects_data.get("effects", [])
    heroes_list: list[dict] = heroes_data.get("heroes", [])

    effects_by_name = {e["name"]: e for e in effects_list}
    heroes_by_name = {h["name"]: h for h in heroes_list}

    meta_files = sorted(
        ANNOUNCEMENTS_DIR.glob("*/meta.json"),
        key=lambda p: (date_from_folder(p.parent.name), p.parent.name),
    )

    effects_changed = 0
    heroes_changed = 0

    for meta_path in meta_files:
        try:
            meta = json.loads(meta_path.read_text(encoding="utf-8"))
        except Exception as exc:
            print(f"⚠️  跳過無法解析的 {meta_path}: {exc}")
            continue

        folder = meta.get("folder") or meta_path.parent.name
        folder_date = meta.get("date") or date_from_folder(folder)

        # 1. Merge extracted_effects
        for raw_eff in meta.get("extracted_effects") or []:
            name = (raw_eff.get("name") or "").strip()
            if not name:
                continue
            existing = effects_by_name.get(name)
            if existing is None:
                new_eff = {
                    "id": slugify_id("eff", name),
                    "name": name,
                    "type": raw_eff.get("type", "special"),
                    "dispellability": raw_eff.get("dispellability", "視情況"),
                    "description": raw_eff.get("description", ""),
                    "tags": [raw_eff.get("dispellability", "")] if raw_eff.get("dispellability") else [],
                    "counters": raw_eff.get("counters") or [],
                    "countered_by": raw_eff.get("countered_by") or [],
                    "source_folder": folder,
                }
                effects_list.insert(0, new_eff)
                effects_by_name[name] = new_eff
                effects_changed += 1
                print(f"  ✨ 新增技能效果：{name}（來源：{folder}）")
            else:
                prev_date = date_from_folder(existing.get("source_folder", ""))
                if folder_date > prev_date:
                    existing["type"] = raw_eff.get("type", existing["type"])
                    existing["dispellability"] = raw_eff.get(
                        "dispellability", existing.get("dispellability", "")
                    )
                    if raw_eff.get("description"):
                        existing["description"] = raw_eff["description"]
                    if raw_eff.get("counters"):
                        existing["counters"] = raw_eff["counters"]
                    if raw_eff.get("countered_by"):
                        existing["countered_by"] = raw_eff["countered_by"]
                    existing["source_folder"] = folder
                    effects_changed += 1
                    print(f"  🔄 更新技能效果：{name}（來源：{folder}）")

        # 2. Merge extracted_heroes
        known_effect_names = set(effects_by_name.keys())
        for raw_hero in meta.get("extracted_heroes") or []:
            name = (raw_hero.get("name") or "").strip()
            if not name:
                continue
            skills = raw_hero.get("skills") or []
            raw_provides = raw_hero.get("provides") or []
            # Keep only known effect names (plus scan skill text for known effects)
            all_skill_text = " ".join(s.get("description", "") for s in skills)
            matched_provides = [p for p in raw_provides if p in known_effect_names]
            for eff_name in known_effect_names:
                if eff_name not in matched_provides and eff_name in all_skill_text:
                    matched_provides.append(eff_name)

            rarity = raw_hero.get("rarity", "改版/一般")
            role_class = raw_hero.get("role_class", "主公")
            faction = raw_hero.get("faction", "其他")
            element = raw_hero.get("element", "物理")

            existing = heroes_by_name.get(name)
            if existing is None:
                new_hero = {
                    "id": slugify_id("hero", f"{folder}_{name}"),
                    "name": name,
                    "title": f"{rarity}武將 {name}" if rarity == "皇帝" else f"{faction}{element}{role_class} {name}",
                    "rarity": rarity,
                    "faction": faction,
                    "element": element,
                    "role_class": role_class,
                    "pvp_tier": "T0" if rarity in ("皇帝", "活動") else "T1",
                    "luck_base": compute_luck_base(rarity, role_class),
                    "provides": matched_provides,
                    "triggers_on": raw_hero.get("triggers_on") or [],
                    "capabilities": infer_capabilities(skills, matched_provides),
                    "pvp_notes": raw_hero.get("pvp_notes", ""),
                    "source_folder": folder,
                    "skills": skills,
                }
                heroes_list.insert(0, new_hero)
                heroes_by_name[name] = new_hero
                heroes_changed += 1
                print(f"  ⚔️ 新增武將：{name}（{faction}・{element}・{role_class}｜來源：{folder}）")
            else:
                prev_date = date_from_folder(existing.get("source_folder", ""))
                if folder_date > prev_date:
                    existing["rarity"] = rarity
                    existing["faction"] = faction
                    existing["element"] = element
                    existing["role_class"] = role_class
                    existing["luck_base"] = compute_luck_base(rarity, role_class)
                    if matched_provides:
                        existing["provides"] = matched_provides
                    if raw_hero.get("triggers_on") is not None:
                        existing["triggers_on"] = raw_hero["triggers_on"]
                    if skills:
                        # Merge updated skill slots over existing skills
                        by_slot = {s["slot"]: s for s in existing.get("skills", [])}
                        for s in skills:
                            by_slot[s["slot"]] = s
                        existing["skills"] = [by_slot[k] for k in sorted(by_slot)]
                    existing["capabilities"] = infer_capabilities(
                        existing.get("skills", []), existing.get("provides", [])
                    )
                    if raw_hero.get("pvp_notes"):
                        existing["pvp_notes"] = raw_hero["pvp_notes"]
                    existing["source_folder"] = folder
                    heroes_changed += 1
                    print(f"  🔄 更新武將：{name}（來源：{folder}）")

    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    if effects_changed > 0:
        effects_data["updated_at"] = today
        effects_data["effects"] = effects_list
        EFFECTS_JSON.write_text(
            json.dumps(effects_data, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
    if heroes_changed > 0:
        heroes_data["updated_at"] = today
        heroes_data["heroes"] = heroes_list
        HEROES_JSON.write_text(
            json.dumps(heroes_data, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )

    # Always ensure Markdown tables stay in sync with JSON
    build_wiki_docs.main()
    return effects_changed, heroes_changed


def main() -> int:
    print("🔄 同步公告資料到 PvP 武將庫與狀態效果百科...")
    eff_cnt, hero_cnt = sync_from_announcements()
    print(f"✅ 同步完成：效果變動 {eff_cnt} 筆｜武將變動 {hero_cnt} 筆")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
