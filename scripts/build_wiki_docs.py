#!/usr/bin/env python3
"""
Generate GitHub-friendly Markdown documentation (`docs/effects.md` and `docs/heroes.md`)
from `docs/data/effects.json` and `docs/data/heroes.json`.
"""

from __future__ import annotations

import json
from collections import defaultdict
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = REPO_ROOT / "docs" / "data"
EFFECTS_JSON = DATA_DIR / "effects.json"
HEROES_JSON = DATA_DIR / "heroes.json"
EFFECTS_MD = REPO_ROOT / "docs" / "effects.md"
HEROES_MD = REPO_ROOT / "docs" / "heroes.md"

TYPE_LABELS = {
    "buff": "🟢 增益 (Buff)",
    "debuff": "🟠 減益 (Debuff)",
    "cc": "🟣 控場 (CC)",
    "special": "🔴 特殊/破解",
}


def escape_cell(text: str) -> str:
    return text.replace("|", "\\|").replace("\n", " ").strip()


def build_effects_md(effects_data: dict, heroes_data: dict) -> str:
    effects = effects_data["effects"]
    heroes = heroes_data["heroes"]

    providers: dict[str, list[str]] = defaultdict(list)
    for hero in heroes:
        for eff_name in hero.get("provides", []):
            providers[eff_name].append(hero["name"])

    lines: list[str] = [
        "# ✨ Kingdom Story（三國萌萌打）技能狀態效果百科",
        "",
        "[⬅️ 回到首頁](../README.md) ｜ [⚔️ 武將技能資料庫](heroes.md) ｜ [🛡️ 開啟互動組隊網頁](https://aarotang.github.io/tk-utils/)",
        "",
        f"共收錄 **{len(effects)}** 種核心 PvP 技能狀態效果（資料來源：官方公告整理，最後更新：`{effects_data.get('updated_at', '')}`）。",
        "",
    ]

    for type_key in ("buff", "cc", "debuff", "special"):
        group = [e for e in effects if e.get("type") == type_key]
        if not group:
            continue
        lines.extend(
            [
                f"## {TYPE_LABELS[type_key]}（{len(group)} 種）",
                "",
                "| 效果名稱 | 解除特性 | 說明 | 擁有武將 | 克制方式 |",
                "| :--- | :---: | :--- | :--- | :--- |",
            ]
        )
        for e in group:
            name = escape_cell(e["name"])
            disp = escape_cell(e.get("dispellability", "—"))
            desc = escape_cell(e.get("description", ""))
            who = "、".join(providers.get(e["name"], [])) or "—"
            countered = "、".join(e.get("countered_by", [])) or "—"
            lines.append(f"| **{name}** | `{disp}` | {desc} | {escape_cell(who)} | {escape_cell(countered)} |")
        lines.append("")

    return "\n".join(lines)


def build_heroes_md(heroes_data: dict) -> str:
    heroes = heroes_data["heroes"]
    presets = heroes_data.get("presets", [])
    hero_by_id = {h["id"]: h for h in heroes}

    lines: list[str] = [
        "# ⚔️ Kingdom Story（三國萌萌打）PvP 武將技能資料庫",
        "",
        "[⬅️ 回到首頁](../README.md) ｜ [✨ 技能狀態效果百科](effects.md) ｜ [🛡️ 開啟互動組隊網頁](https://aarotang.github.io/tk-utils/)",
        "",
        f"共收錄 **{len(heroes)}** 位武將（最後更新：`{heroes_data.get('updated_at', '')}`）。",
        "",
    ]

    if presets:
        lines.extend(["## 🏆 2026 熱門 PvP 6 人範本隊", ""])
        for p in presets:
            names = " ＋ ".join(
                hero_by_id[hid]["name"] for hid in p["hero_ids"] if hid in hero_by_id
            )
            lines.append(f"- **{p['name']}**：{names}")
            lines.append(f"  - {p['description']}")
        lines.append("")

    lines.extend(
        [
            "## 📋 武將總表",
            "",
            "| Tier | 武將 | 稀有度 | 陣營 / 屬性 / 職業 | 主要提供效果 | 連攜觸發條件 |",
            "| :---: | :--- | :---: | :--- | :--- | :--- |",
        ]
    )
    for h in heroes:
        info = f"{h['faction']} / {h['element']} / {h['role_class']}"
        provides = "、".join(h.get("provides", [])) or "—"
        triggers = "、".join(h.get("triggers_on", [])) or "—"
        lines.append(
            f"| `{h['pvp_tier']}` | **{escape_cell(h['name'])}** | {h['rarity']} | {info} | {escape_cell(provides)} | {escape_cell(triggers)} |"
        )
    lines.append("")

    lines.extend(["## 📖 武將詳細技能", ""])
    for h in heroes:
        lines.append(
            f"### {h['name']}（{h['faction']}・{h['element']}・{h['role_class']}｜{h['rarity']}｜{h['pvp_tier']}）"
        )
        lines.append("")
        if h.get("pvp_notes"):
            lines.append(f"> {h['pvp_notes']}")
            lines.append("")
        for s in h.get("skills", []):
            lines.append(
                f"- **技能{s['slot']}［{s['name']}］**（{s['trigger']}）：{s['description']}"
            )
        if h.get("source_folder") and h["source_folder"] != "meta-preset":
            lines.append(
                f"- 來源公告：[{h['source_folder']}](../announcements/{h['source_folder']}/README.md)"
            )
        lines.append("")

    return "\n".join(lines)


def main() -> int:
    effects_data = json.loads(EFFECTS_JSON.read_text(encoding="utf-8"))
    heroes_data = json.loads(HEROES_JSON.read_text(encoding="utf-8"))

    EFFECTS_MD.write_text(build_effects_md(effects_data, heroes_data), encoding="utf-8")
    HEROES_MD.write_text(build_heroes_md(heroes_data), encoding="utf-8")
    print(f"✅ Generated {EFFECTS_MD.relative_to(REPO_ROOT)} and {HEROES_MD.relative_to(REPO_ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
