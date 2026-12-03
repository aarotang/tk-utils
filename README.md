# TK-Utils - Kingdom Story Automation Tools

A collection of automation tools and game update archives for **Kingdom Story（三國萌萌打）**, powered by GitHub Actions.

## 🎮 Latest Kingdom Story Updates

<!-- LATEST_UPDATES:START -->
- **2026-10-29** · 👑 `新武將` · **[皇帝武將 張飛（蜀雷猛將）](announcements/2026-10-29-Emperor-ZhengFei/README.md)**
  - 全新皇帝武將「張飛」（蜀雷猛將）登場，擁有強大雷屬性穿透傷害與擾亂、金剛不壞機制。
  - 新增法寶批次分解模式與快速分解功能，方便主公一次整理重複持有的法寶。
  - 全面提升各主城等級的銅錢儲存上限，並增加商店中以元寶購買的銅錢商品發放量。
- **2026-10-12** · ⚖️ `平衡調整` · **[皇帝武將平衡性調整：妲己、伏羲、張良技能重做](announcements/2026-10-12-Emperor-rework-Daji-FuXi-ZhangLiang/README.md)**
  - 神話闇策士妲己技能強化，增加混沌、詛咒與穿透傷害機制，大幅提升控場與輸出。
  - 神話物理勇將伏羲重做，技能加入元氣耗盡、粉碎武器與遲緩效果，增強戰場壓制力。
  - 楚漢爭霸闇策士張良調整，優化流星雨與星星之歌效果，增加粉碎鎧甲與無敵觸發機制。
- **2026-09-11** · 👑 `新武將` · **[皇帝的推薦者級 孫堅（吳 炎 猛將）](announcements/2026-09-11-SunJian/README.md)**
  - 全新皇帝武將「孫堅（吳 炎 猛將）」強勢加入戰場，具備強大的火穿透傷害與控場能力。
  - 新增專屬技能效果「昏厥」與「鐵塊」，大幅提升生存與戰鬥壓制力。
  - 推出全新名將傳「江東大虎」、專屬符文、銅像、頭像以及期間限量組合包與造型。
- **2026-07-21** · 👑 `新武將` · **[活動物理策士 克利奧帕特拉與多位武將平衡調整](announcements/2026-07-21-Cleopatra/README.md)**
  - 全新活動物理策士克利奧帕特拉登場，具備獨特控制與元氣掌控機制。
  - 甘寧、呂布、王昭君等多位強力武將進行技能平衡性與傷害屬性調整。
  - 新增夏日慶典紀念組合包、大喬及克利奧帕特拉特殊造型與專屬符文。
- **2026-06-02** · 👑 `新武將` · **[皇帝的推薦書武將 劉備（蜀物理主公）與平衡性調整](announcements/2026-06-02-LiuBei/README.md)**
  - 全新皇帝武將「劉備（蜀物理主公）」正式登場，具備強大的全體輸出、詛咒、封鎖、鼓舞與元氣恢復能力。
  - 新增劉備專屬名將傳「天下銘記之名」及三大符文：劉備的統治、劉備的指揮、劉備的霸業。
  - 調整祝融夫人、伏羲、趙雲、文鴦及血狼呂玲綺等武將的技能數值與效果，最佳化戰場戰略應用。

📋 [查看全部歷史公告（共 15 篇）](announcements/README.md)
<!-- LATEST_UPDATES:END -->

## 🚀 Features

### 🛡️ PvP 6人組隊軍師 ＆ 技能效果百科
- **互動式組隊工具（GitHub Pages）**：[開啟 PvP 6人組隊建議 ＆ 狀態百科網頁](https://aarotang.github.io/tk-utils/)（支援正規賽／國家戰／亂門、隊內連鎖偵測、智慧補位與對手反制查詢）。
- **GitHub Markdown 圖鑑**：[✨ 技能狀態效果百科](docs/effects.md) ｜ [⚔️ PvP 武將技能資料庫](docs/heroes.md)。

### 📰 Game Announcements & Quick Highlights
- **AI 截圖重點整理**：將官方公告截圖放進 `announcements/<YYYY-MM-DD-名稱>/images/` 並 push 後，自動透過 Gemini Vision 解析全部圖片。
- **首頁 Quick Highlights**：自動在上方「Latest Kingdom Story Updates」整理最新 5 筆更新的繁體中文重點，並同步維護 [完整歷史公告索引](announcements/README.md)。
- **增量更新**：每個公告資料夾獨立保存 `meta.json`，已掃描且圖片未變動的資料夾不會重複消耗額度。

### 🎫 Coupon Redemption
- **多伺服器自動兌換**：透過 GitHub Actions 自動在官方序號網站批次兌換多組帳號。
- **手動觸發**：於 GitHub Actions 執行 `Redeem Kingdom Story Gift Coupon` 輸入序號即可。

## 🛠️ Quick Start

### 新增遊戲更新公告（Photo Scanner）
1. 在 Repository 的 `Settings → Secrets and variables → Actions` 新增 Secret：`GEMINI_API_KEY`。
2. 在 `announcements/` 下建立新資料夾（命名格式如 `2026-03-01-new-hero`），將公告截圖放入 `images/` 並 push 到 `main`。
3. GitHub Actions 會自動產生該資料夾的 `README.md`、`meta.json`，並更新首頁的 Quick Highlights 與歷史索引。
4. 如需補掃或強制重掃舊資料夾，可在 Actions 頁面手動執行 **Kingdom Story Photo Scanner**（可選填 `folder` 與 `force`）。

---

**Maintained by:** [aarotang](https://github.com/aarotang)
