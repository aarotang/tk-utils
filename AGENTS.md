# tk-utils — Kingdom Story（三國萌萌打）開發與分析規範

本專案為 **Kingdom Story（三國萌萌打）PvP 策略資料庫、6v6 對戰分析網站（GitHub Pages `docs/`）與實戰分析工具集**。

## 規則
- 一律使用 **繁體中文** 與使用者溝通。
- **非破壞性原則（「瘦身先不要」）**：請勿刪除既有 `announcements/` 或舊版文件。
- 每次修改 `docs/data/heroes.json`、`docs/data/effects.json` 或 `docs/app.js` 後，務必執行 JSON 驗證與 `node --check docs/app.js`，並提供使用者 `git` 推送指令（不主動 `git push`）。
- 進行實戰影片盲測分析、靈獸配對、幹話封面圖製作或 YouTube 一鍵上傳時，請載入並嚴格遵守全域技能 `kingdom-story-pvp-analyst`（`~/.gemini/config/skills/kingdom-story-pvp-analyst/SKILL.md`）。

## 常用本地工具
- 影格擷取工具：`tools/extract_frames`（不進 git）
- YouTube 上傳工具：`.venv_yt/bin/python3 tools/upload_youtube.py`（憑證存於 `~/.config/tk-utils-youtube/`，嚴禁提交至 git）
