#!/usr/bin/env python3
"""
Kingdom Story Photo Scanner v3.0 (Gemini Vision)

Scans image folders under `announcements/`, uses Gemini Vision to extract
Traditional Chinese titles, categories, homepage Quick Highlights, and detailed
summaries, stores per-folder `meta.json` + `README.md`, and regenerates the
managed sections in the root `README.md` and `announcements/README.md`.
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Literal

REPO_ROOT = Path(__file__).resolve().parent.parent
ANNOUNCEMENTS_DIR = REPO_ROOT / "announcements"
ROOT_README = REPO_ROOT / "README.md"
ANNOUNCEMENTS_README = ANNOUNCEMENTS_DIR / "README.md"

SCHEMA_VERSION = 1
DEFAULT_MODEL = "gemini-3.8-flash"
MAX_IMAGE_EDGE = 1600
REQUEST_TIMEOUT_MS = 120_000
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}

HOME_START_MARKER = "<!-- LATEST_UPDATES:START -->"
HOME_END_MARKER = "<!-- LATEST_UPDATES:END -->"
INDEX_START_MARKER = "<!-- ANNOUNCEMENTS_INDEX:START -->"
INDEX_END_MARKER = "<!-- ANNOUNCEMENTS_INDEX:END -->"

CategoryType = Literal["新武將", "職業重做", "平衡調整", "系統更新", "活動公告", "其他"]

CATEGORY_BADGES: dict[str, str] = {
    "新武將": "👑 `新武將`",
    "職業重做": "🛠️ `職業重做`",
    "平衡調整": "⚖️ `平衡調整`",
    "系統更新": "⚙️ `系統更新`",
    "活動公告": "🎉 `活動公告`",
    "其他": "📢 `公告`",
}


def _build_analysis_models():
    from pydantic import BaseModel, Field

    class DetailSection(BaseModel):
        heading: str = Field(
            description="小節標題（繁體中文），例如武將技能列表、重做武將名稱、系統調整項目"
        )
        bullets: list[str] = Field(
            description="該小節的具體內容條列（繁體中文），保留準確數值、技能名稱與變更前後差異"
        )

    class ExtractedSkill(BaseModel):
        slot: int = Field(description="技能編號 1~4")
        name: str = Field(description="技能名稱（不含括號）")
        trigger: str = Field(
            description="觸發條件，例如：主動技能、戰鬥開始時、每波攻勢開始時、每進行6次基本攻擊、每受到5次傷害、對元氣恢復對象"
        )
        description: str = Field(description="完整技能效果與數值（若為改版請填變更後版本）")

    class ExtractedHero(BaseModel):
        name: str = Field(description="武將中文名稱，例如 孫權、張飛、杜預")
        rarity: Literal["皇帝", "活動", "神話", "改版/一般"] = Field(
            description="武將稀有度分類（皇帝的推薦書填「皇帝」，活動武將填「活動」，神話填「神話」，其餘填「改版/一般」）"
        )
        faction: str = Field(description="陣營，例如 蜀、魏、吳、漢朝、楚漢爭霸、春秋戰國、異族、神話、活動朝、多國籍")
        element: str = Field(description="屬性，例如 物理、炎、冰、雷、闇、木")
        role_class: Literal["猛將", "勇將", "弓手", "主公", "策士"] = Field(description="職業")
        pvp_notes: str = Field(description="1~2 句繁體中文 PvP 定位與戰術重點摘要")
        provides: list[str] = Field(
            default_factory=list,
            description="此武將施加的核心技能狀態名稱清單，例如 ['忍耐', '逆流', '聖炎']",
        )
        triggers_on: list[str] = Field(
            default_factory=list,
            description="若有條件觸發技能（例如技2需敵方中特定狀態），列出觸發條件名稱；無則留空陣列",
        )
        skills: list[ExtractedSkill] = Field(description="該武將本次公告揭露或改版後的技能列表（技能1~4）")

    class ExtractedEffect(BaseModel):
        name: str = Field(description="新增或變更的狀態效果名稱，例如 忍耐、逆流、聖炎、異變")
        type: Literal["buff", "debuff", "cc", "special"] = Field(
            description="效果類型：buff(增益)、debuff(減益/持續傷害)、cc(控場)、special(破解/消除類)"
        )
        dispellability: str = Field(
            description="解除特性，例如 不可無效化、不可淨化、不可弱化、可解除、死亡類效果"
        )
        description: str = Field(description="官方完整繁體中文效果說明")
        counters: list[str] = Field(default_factory=list, description="此效果克制的狀態或機制")
        countered_by: list[str] = Field(default_factory=list, description="可反制此效果的狀態或機制")

    class AnnouncementAnalysis(BaseModel):
        title: str = Field(
            description="簡潔明確的繁體中文公告標題，例如「皇帝武將 姜維（蜀冰弓手）」或「弓手職業重做」"
        )
        category: CategoryType = Field(
            description="最符合本次公告主軸的分類"
        )
        summary: str = Field(
            description="一句話總結本次更新核心內容（繁體中文，約 25-60 字）"
        )
        highlights: list[str] = Field(
            min_length=2,
            max_length=4,
            description="2 到 4 條精簡的繁體中文重點（Quick Highlights），適合顯示於首頁，每條約 15-50 字",
        )
        sections: list[DetailSection] = Field(
            description="完整重點整理，依主題（如技能 1~4、各重做武將、其他更新）分段條列"
        )
        extracted_heroes: list[ExtractedHero] = Field(
            default_factory=list,
            description="本次公告新增或主要重做的武將結構化資料（用於自動更新 PvP 武將庫；純系統/活動公告則留空陣列）",
        )
        extracted_effects: list[ExtractedEffect] = Field(
            default_factory=list,
            description="本次公告新增或變更說明的狀態效果（用於自動更新狀態百科；無則留空陣列）",
        )

    return AnnouncementAnalysis


SYSTEM_PROMPT = """你是手機遊戲《三國萌萌打 / Kingdom Story》的繁體中文更新整理專家。
你會收到同一次遊戲公告資料夾中的多張官方繁體中文截圖（已按順序排列）。

請仔細閱讀「全部」圖片後，輸出結構化 JSON：
1. 全程使用**繁體中文**，並保留遊戲內原有專有名詞（例如：蜀/魏/吳/群雄、冰/火/闇/雷/物理、弓手/猛將/勇將/主公/策士、元氣、不屈、混沌、解除武裝、粉碎鎧甲、嗜睡等）。
2. 忽略純招呼語或過場圖（例如「主公們，大家好！我是蔡琰…」），聚焦實際遊戲更新內容。
3. 若為「新武將」公告：
   - `title` 請包含稀有度/稱號、武將中文名與陣營屬性職業（例如：`皇帝武將 姜維（蜀冰弓手）`）。
   - `highlights` 應簡潔點出定位、關鍵控場/輸出/生存機制，以及同次公告的其他重大改動。
   - `sections` 請完整列出技能 1～4 的名稱與效果數值，以及其他系統/活動更新。
4. 若為「職業重做 / 平衡調整」公告：
   - 請特別注意圖片中紅字的 `[變更後]` 內容，對比 `[變更前]` 抓出真正新增或強化的重點。
   - `highlights` 請精簡列出本次受影響的主要武將與最具代表性的改動。
   - `sections` 請依每位武將分節，清楚條列各技能的主要變更。
5. 請同步填寫 `extracted_heroes`（本次新增或主要重做的武將，技能請填變更後完整內容）與 `extracted_effects`（本次新增或變更定義的狀態效果，務必標註是否不可淨化／不可無效化／不可弱化），供 PvP 組隊網頁自動同步。
6. 請忠實呈現圖片中的數值、秒數、百分比與條件，切勿憑空捏造截圖上沒有的資訊。
"""


def natural_sort_key(path: Path) -> list[int | str]:
    return [
        int(part) if part.isdigit() else part.lower()
        for part in re.split(r"(\d+)", path.name)
    ]


def extract_date_from_folder(folder_name: str) -> str:
    match = re.match(r"^(\d{4})-(\d{1,2})-(\d{1,2})", folder_name)
    if match:
        y, m, d = match.groups()
        return f"{y}-{m.zfill(2)}-{d.zfill(2)}"
    match = re.match(r"^(\d{4})-(\d{1,2})", folder_name)
    if match:
        y, m = match.groups()
        return f"{y}-{m.zfill(2)}-01"
    return datetime.now(timezone.utc).strftime("%Y-%m-%d")


def fallback_title_from_folder(folder_name: str) -> str:
    clean = re.sub(r"^\d{4}-\d{1,2}(?:-\d{1,2})?-?", "", folder_name)
    return clean.replace("-", " ").title() or folder_name


def list_folder_images(folder: Path) -> list[Path]:
    """Return sorted images from `folder/images/` if present, otherwise `folder/`."""
    images_subdir = folder / "images"
    search_dir = images_subdir if images_subdir.is_dir() else folder
    images = [
        p
        for p in search_dir.iterdir()
        if p.is_file() and p.suffix.lower() in IMAGE_EXTENSIONS
    ]
    if not images and search_dir != folder:
        images = [
            p
            for p in folder.iterdir()
            if p.is_file() and p.suffix.lower() in IMAGE_EXTENSIONS
        ]
    return sorted(images, key=natural_sort_key)


def compute_images_hash(folder: Path, images: list[Path]) -> str:
    hasher = hashlib.sha256()
    for img in images:
        rel = img.relative_to(folder).as_posix()
        hasher.update(rel.encode("utf-8"))
        hasher.update(b"\0")
        hasher.update(img.read_bytes())
        hasher.update(b"\0")
    return hasher.hexdigest()


def prepare_image_jpeg_bytes(image_path: Path) -> bytes:
    """Normalize image to RGB JPEG (max edge 1600px) for fast, crisp Vision OCR."""
    from PIL import Image

    with Image.open(image_path) as img:
        if img.mode not in ("RGB", "L"):
            img = img.convert("RGB")
        elif img.mode == "L":
            img = img.convert("RGB")

        w, h = img.size
        longest = max(w, h)
        if longest > MAX_IMAGE_EDGE:
            scale = MAX_IMAGE_EDGE / longest
            img = img.resize(
                (max(1, int(w * scale)), max(1, int(h * scale))),
                Image.Resampling.LANCZOS,
            )

        buf = io.BytesIO()
        img.save(buf, format="JPEG", quality=88, optimize=True)
        return buf.getvalue()


EXCLUDED_MODEL_KEYWORDS = (
    "tts",
    "audio",
    "image",
    "live",
    "embedding",
    "aqa",
    "robotics",
    "computer-use",
    "veo",
    "imagen",
    "thinking-exp",
    "gemini-1.",
    "gemini-2.",
)


def create_gemini_client(api_key: str) -> Any:
    from google import genai
    from google.genai import types

    return genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(timeout=REQUEST_TIMEOUT_MS),
    )


def discover_fallback_models(client: Any, primary_model: str, limit: int = 5) -> list[str]:
    """Query Google API for available fallback Gemini models, prioritizing flash-lite first."""
    flash_lite: list[str] = []
    flash_std: list[str] = []
    pro_models: list[str] = []
    try:
        for model in client.models.list():
            raw_name = getattr(model, "name", "") or ""
            name = raw_name.removeprefix("models/")
            if not name or name == primary_model or not name.startswith("gemini-"):
                continue
            lower = name.lower()
            if any(bad in lower for bad in EXCLUDED_MODEL_KEYWORDS):
                continue
            actions = getattr(model, "supported_actions", None) or []
            if actions and "generateContent" not in actions:
                continue
            if "flash" in lower and "lite" in lower:
                flash_lite.append(name)
            elif "flash" in lower:
                flash_std.append(name)
            elif "pro" in lower:
                pro_models.append(name)
    except Exception as exc:
        print(f"    ⚠️  無法取得可用模型清單：{exc}", flush=True)
        return []

    def version_key(name: str) -> tuple[int, int, int]:
        m = re.search(r"gemini-(\d+)(?:\.(\d+))?", name.lower())
        major = int(m.group(1)) if m else 0
        minor = int(m.group(2)) if (m and m.group(2)) else 0
        stable = 0 if ("preview" in name.lower() or "exp" in name.lower()) else 1
        return (major, minor, stable)

    flash_lite.sort(key=version_key, reverse=True)
    flash_std.sort(key=version_key, reverse=True)
    pro_models.sort(key=version_key, reverse=True)

    # Prioritize flash-lite (separate free-tier quota & less congestion), then other flash, then pro
    ordered: list[str] = []
    ordered.extend(flash_lite[:2])
    ordered.extend(flash_std[:2])
    ordered.extend(pro_models[:1])
    ordered.extend(flash_lite[2:])
    ordered.extend(flash_std[2:])
    return ordered[:limit]


def _call_single_model(
    client: Any,
    model_name: str,
    contents: list[object],
    config: Any,
    schema_cls: Any,
    max_retries: int,
) -> Any:
    last_error: Exception | None = None
    for attempt in range(1, max_retries + 1):
        started = time.monotonic()
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=contents,
                config=config,
            )
            elapsed = time.monotonic() - started
            print(f"  ⏱️  模型 {model_name} 回應完成（耗時 {elapsed:.1f}s）", flush=True)
            if response.parsed is not None:
                if isinstance(response.parsed, schema_cls):
                    return response.parsed
                return schema_cls.model_validate(response.parsed)
            if response.text:
                return schema_cls.model_validate_json(response.text)
            raise ValueError("Gemini API returned empty response")
        except Exception as exc:
            elapsed = time.monotonic() - started
            last_error = exc
            err_msg = str(exc)
            non_retryable = any(
                code in err_msg
                for code in (
                    "400",
                    "401",
                    "403",
                    "404",
                    "NOT_FOUND",
                    "INVALID_ARGUMENT",
                    "PerDay",
                    "per day limit",
                )
            )
            if non_retryable:
                raise RuntimeError(f"{model_name} error ({elapsed:.1f}s): {exc}") from exc
            if attempt < max_retries:
                wait_seconds = min(20, 5 * attempt)
                print(
                    f"    ⚠️  {model_name} 呼叫失敗（第 {attempt}/{max_retries} 次，耗時 {elapsed:.1f}s）：{exc}\n"
                    f"    ⏳ 等待 {wait_seconds} 秒後重試...",
                    flush=True,
                )
                time.sleep(wait_seconds)
            else:
                break

    raise RuntimeError(f"{model_name} failed after {max_retries} attempts: {last_error}")


def analyze_folder_with_gemini(
    client: Any,
    folder: Path,
    images: list[Path],
    model_name: str,
    max_retries: int = 2,
) -> tuple[Any, str]:
    from google.genai import types

    AnnouncementAnalysis = _build_analysis_models()

    contents: list[object] = [
        f"資料夾名稱：{folder.name}\n"
        f"圖片總數：{len(images)} 張\n"
        "以下依序附上全部公告截圖，請閱讀完畢後依系統指示輸出繁體中文結構化 JSON。"
    ]
    total_bytes = 0
    for idx, img_path in enumerate(images, start=1):
        jpeg_bytes = prepare_image_jpeg_bytes(img_path)
        total_bytes += len(jpeg_bytes)
        contents.append(f"--- 圖片 {idx}/{len(images)} ({img_path.name}) ---")
        contents.append(types.Part.from_bytes(data=jpeg_bytes, mime_type="image/jpeg"))

    print(
        f"  📦 已準備 {len(images)} 張圖片（共 {total_bytes / 1024:.0f} KB），呼叫 {model_name}...",
        flush=True,
    )

    config = types.GenerateContentConfig(
        system_instruction=SYSTEM_PROMPT,
        response_mime_type="application/json",
        response_schema=AnnouncementAnalysis,
        temperature=0.2,
    )

    try:
        result = _call_single_model(
            client=client,
            model_name=model_name,
            contents=contents,
            config=config,
            schema_cls=AnnouncementAnalysis,
            max_retries=max_retries,
        )
        return result, model_name
    except Exception as primary_err:
        err_str = str(primary_err)
        if any(code in err_str for code in ("401", "403", "API_KEY_INVALID")):
            raise
        print(
            f"  🔄 {model_name} 暫時無法使用（{primary_err}），自動尋找備援模型...",
            flush=True,
        )
        fallbacks = discover_fallback_models(client, model_name)
        if not fallbacks:
            raise
        print(f"  🔎 偵測到可用備援模型：{', '.join(fallbacks)}", flush=True)
        last_err: Exception = primary_err
        for fb_model in fallbacks:
            print(f"  ↪️  改用備援模型 {fb_model}...", flush=True)
            try:
                result = _call_single_model(
                    client=client,
                    model_name=fb_model,
                    contents=contents,
                    config=config,
                    schema_cls=AnnouncementAnalysis,
                    max_retries=1,
                )
                return result, fb_model
            except Exception as fb_err:
                last_err = fb_err
                print(f"    ⚠️  備援模型 {fb_model} 也失敗：{fb_err}", flush=True)
        raise last_err


def render_folder_readme(meta: dict) -> str:
    badge = CATEGORY_BADGES.get(meta.get("category", "其他"), "📢 `公告`")
    lines: list[str] = [
        f"# {meta['title']}",
        "",
        f"**日期：** {meta['date']} ｜ **分類：** {badge}",
        "",
    ]

    if meta.get("summary"):
        lines.extend([f"> {meta['summary']}", ""])

    highlights = meta.get("highlights") or []
    if highlights:
        lines.extend(["## ✨ 快速重點 (Quick Highlights)", ""])
        for item in highlights:
            lines.append(f"- {item}")
        lines.append("")

    sections = meta.get("sections") or []
    if sections:
        lines.extend(["## 📋 詳細內容", ""])
        for section in sections:
            heading = section.get("heading", "").strip()
            bullets = section.get("bullets") or []
            if heading:
                lines.extend([f"### {heading}", ""])
            for bullet in bullets:
                lines.append(f"- {bullet}")
            lines.append("")

    images = meta.get("images") or []
    if images:
        lines.extend(["## 📷 公告原圖", ""])
        for idx, rel_path in enumerate(images, start=1):
            lines.append(f"![公告截圖 {idx}]({rel_path})")
            lines.append("")

    lines.extend(
        [
            "---",
            f"*由 Kingdom Story Photo Scanner v3.0 自動產生（模型：`{meta.get('model', DEFAULT_MODEL)}`）*",
            "",
        ]
    )
    return "\n".join(lines)


def load_all_metadata() -> list[dict]:
    """Load metadata for all announcement folders, sorted newest-first."""
    entries: list[dict] = []
    if not ANNOUNCEMENTS_DIR.is_dir():
        return entries

    for folder in sorted(ANNOUNCEMENTS_DIR.iterdir()):
        if not folder.is_dir() or folder.name.startswith("."):
            continue
        meta_path = folder / "meta.json"
        if meta_path.is_file():
            try:
                data = json.loads(meta_path.read_text(encoding="utf-8"))
                data.setdefault("folder", folder.name)
                data.setdefault("date", extract_date_from_folder(folder.name))
                entries.append(data)
                continue
            except Exception as exc:
                print(f"  ⚠️  無法讀取 {meta_path}: {exc}")

        # Fallback for folders that haven't been scanned yet
        images = list_folder_images(folder)
        if not images and not (folder / "README.md").is_file():
            continue
        entries.append(
            {
                "folder": folder.name,
                "date": extract_date_from_folder(folder.name),
                "title": fallback_title_from_folder(folder.name),
                "category": "其他",
                "summary": "尚未產生 AI 摘要，請點擊查看公告截圖。",
                "highlights": [],
                "has_readme": (folder / "README.md").is_file(),
            }
        )

    entries.sort(key=lambda item: (item["date"], item["folder"]), reverse=True)
    return entries


def format_entry_link(entry: dict, prefix: str) -> str:
    folder = entry["folder"]
    readme_exists = (ANNOUNCEMENTS_DIR / folder / "README.md").is_file()
    target = f"{prefix}{folder}/README.md" if readme_exists else f"{prefix}{folder}/"
    return f"[{entry['title']}]({target})"


def render_home_updates_block(entries: list[dict], max_items: int) -> str:
    if not entries:
        return "_目前尚無公告資料。_"

    shown = entries[:max_items]
    lines: list[str] = []
    for entry in shown:
        badge = CATEGORY_BADGES.get(entry.get("category", "其他"), "📢 `公告`")
        link = format_entry_link(entry, "announcements/")
        lines.append(f"- **{entry['date']}** · {badge} · **{link}**")
        highlights = entry.get("highlights") or []
        if highlights:
            for item in highlights:
                lines.append(f"  - {item}")
        elif entry.get("summary"):
            lines.append(f"  - {entry['summary']}")

    lines.extend(
        [
            "",
            f"📋 [查看全部歷史公告（共 {len(entries)} 篇）](announcements/README.md)",
        ]
    )
    return "\n".join(lines)


def render_announcements_index_block(entries: list[dict]) -> str:
    if not entries:
        return "_目前尚無公告資料。_"

    lines: list[str] = [
        f"共收錄 **{len(entries)}** 篇遊戲更新公告（依日期由新到舊排列）：",
        "",
    ]
    for entry in entries:
        badge = CATEGORY_BADGES.get(entry.get("category", "其他"), "📢 `公告`")
        link = format_entry_link(entry, "")
        lines.append(f"### {entry['date']} · {badge} · {link}")
        lines.append("")
        if entry.get("summary"):
            lines.append(f"> {entry['summary']}")
            lines.append("")
        highlights = entry.get("highlights") or []
        if highlights:
            for item in highlights:
                lines.append(f"- {item}")
            lines.append("")

    return "\n".join(lines).rstrip()


def replace_marker_section(
    file_path: Path,
    start_marker: str,
    end_marker: str,
    new_body: str,
) -> bool:
    if not file_path.is_file():
        print(f"⚠️  找不到檔案：{file_path}")
        return False

    content = file_path.read_text(encoding="utf-8")
    if start_marker not in content or end_marker not in content:
        print(f"⚠️  {file_path} 缺少標記 {start_marker} / {end_marker}，略過更新。")
        return False

    pattern = re.compile(
        rf"{re.escape(start_marker)}.*?{re.escape(end_marker)}",
        flags=re.DOTALL,
    )
    replacement = f"{start_marker}\n{new_body}\n{end_marker}"
    updated = pattern.sub(lambda _: replacement, content, count=1)

    if updated != content:
        file_path.write_text(updated, encoding="utf-8")
        return True
    return False


def find_target_folders(target_folder: str | None) -> list[Path]:
    if not ANNOUNCEMENTS_DIR.is_dir():
        return []

    if target_folder:
        candidate = ANNOUNCEMENTS_DIR / target_folder
        if not candidate.is_dir():
            raise FileNotFoundError(f"找不到指定的公告資料夾：{candidate}")
        return [candidate]

    folders = [
        folder
        for folder in sorted(ANNOUNCEMENTS_DIR.iterdir())
        if folder.is_dir() and not folder.name.startswith(".") and list_folder_images(folder)
    ]
    return folders


def scan_folders(
    target_folder: str | None,
    force: bool,
    render_only: bool,
    model_name: str,
    pause_seconds: float,
) -> tuple[int, int, int]:
    folders = find_target_folders(target_folder)
    if not folders:
        print("ℹ️  announcements/ 底下沒有找到含圖片的資料夾。")
        return (0, 0, 0)

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    client: Any = None
    processed = 0
    skipped = 0
    failed = 0

    for idx, folder in enumerate(folders):
        images = list_folder_images(folder)
        if not images:
            print(f"⏭️  {folder.name}: 沒有圖片，略過。")
            skipped += 1
            continue

        images_hash = compute_images_hash(folder, images)
        meta_path = folder / "meta.json"
        readme_path = folder / "README.md"

        if not force and meta_path.is_file() and readme_path.is_file():
            try:
                existing = json.loads(meta_path.read_text(encoding="utf-8"))
                if (
                    existing.get("schema_version") == SCHEMA_VERSION
                    and existing.get("images_hash") == images_hash
                ):
                    print(f"⏭️  {folder.name}: 圖片未變動且已有 meta.json，略過。")
                    skipped += 1
                    continue
            except Exception:
                pass

        if render_only:
            print(f"ℹ️  {folder.name}: --render-only 模式，略過 API 掃描。")
            skipped += 1
            continue

        if not api_key:
            print(
                f"❌ 偵測到待掃描資料夾 {folder.name}，但未設定 GEMINI_API_KEY 環境變數。",
                file=sys.stderr,
            )
            failed += 1
            continue

        if client is None:
            client = create_gemini_client(api_key)

        print(f"\n📸 [{idx + 1}/{len(folders)}] 正在解析：{folder.name}（共 {len(images)} 張圖片）", flush=True)
        try:
            analysis, used_model = analyze_folder_with_gemini(
                client=client,
                folder=folder,
                images=images,
                model_name=model_name,
            )
            meta = {
                "schema_version": SCHEMA_VERSION,
                "folder": folder.name,
                "date": extract_date_from_folder(folder.name),
                "title": analysis.title,
                "category": analysis.category,
                "summary": analysis.summary,
                "highlights": analysis.highlights,
                "sections": [s.model_dump() for s in analysis.sections],
                "extracted_heroes": [h.model_dump() for h in (analysis.extracted_heroes or [])],
                "extracted_effects": [e.model_dump() for e in (analysis.extracted_effects or [])],
                "images": [img.relative_to(folder).as_posix() for img in images],
                "images_hash": images_hash,
                "model": used_model,
                "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            }
            meta_path.write_text(
                json.dumps(meta, ensure_ascii=False, indent=2) + "\n",
                encoding="utf-8",
            )
            readme_path.write_text(render_folder_readme(meta), encoding="utf-8")
            print(f"  ✅ 完成：{meta['title']}（{meta['category']}，{len(meta['highlights'])} 條重點）")
            processed += 1

            # Gentle pause between API calls when scanning multiple folders
            if pause_seconds > 0 and idx < len(folders) - 1:
                time.sleep(pause_seconds)
        except Exception as exc:
            print(f"  ❌ 解析失敗 ({folder.name}): {exc}", file=sys.stderr)
            failed += 1

    return (processed, skipped, failed)


def update_indexes(max_home_items: int) -> None:
    entries = load_all_metadata()

    home_block = render_home_updates_block(entries, max_items=max_home_items)
    if replace_marker_section(ROOT_README, HOME_START_MARKER, HOME_END_MARKER, home_block):
        print(f"📝 已更新首頁：{ROOT_README.relative_to(REPO_ROOT)}")

    index_block = render_announcements_index_block(entries)
    if replace_marker_section(
        ANNOUNCEMENTS_README, INDEX_START_MARKER, INDEX_END_MARKER, index_block
    ):
        print(f"📝 已更新歷史索引：{ANNOUNCEMENTS_README.relative_to(REPO_ROOT)}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Kingdom Story Photo Scanner v3.0 (Gemini Vision)"
    )
    parser.add_argument(
        "--folder",
        default=os.getenv("TARGET_FOLDER", "").strip() or None,
        help="只掃描指定的公告資料夾名稱（例如 2026-02-03-bowmaster-class-rework）",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        default=os.getenv("FORCE_RESCAN", "").lower() in {"1", "true", "yes"},
        help="強制重掃目標資料夾（忽略既有 meta.json）",
    )
    parser.add_argument(
        "--render-only",
        action="store_true",
        help="不呼叫 Gemini API，只依既有 meta.json 重新產生首頁與歷史索引",
    )
    parser.add_argument(
        "--model",
        default=os.getenv("GEMINI_MODEL", DEFAULT_MODEL).strip() or DEFAULT_MODEL,
        help=f"使用的 Gemini 模型（預設：{DEFAULT_MODEL}）",
    )
    parser.add_argument(
        "--max-home-items",
        type=int,
        default=5,
        help="首頁最多顯示幾筆最新公告（預設：5）",
    )
    parser.add_argument(
        "--pause",
        type=float,
        default=3.0,
        help="連續掃描多個資料夾時，每次呼叫間隔秒數（預設：3.0）",
    )
    return parser.parse_args()


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(line_buffering=True)
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(line_buffering=True)
    args = parse_args()
    print("=" * 64)
    print("🎮 Kingdom Story Photo Scanner v3.0 (Gemini Vision)")
    print(f"   Model: {args.model} | Force: {args.force} | Render-only: {args.render_only}")
    if args.folder:
        print(f"   Target folder: {args.folder}")
    print("=" * 64)

    processed, skipped, failed = scan_folders(
        target_folder=args.folder,
        force=args.force,
        render_only=args.render_only,
        model_name=args.model,
        pause_seconds=args.pause,
    )

    update_indexes(max_home_items=args.max_home_items)

    print("\n" + "=" * 64)
    print(f"🎉 完成：新解析 {processed} 個｜略過 {skipped} 個｜失敗 {failed} 個")
    print("=" * 64)
    return 1 if failed > 0 and processed == 0 else 0


if __name__ == "__main__":
    raise SystemExit(main())
