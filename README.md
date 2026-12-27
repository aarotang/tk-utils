# TK-Utils - Kingdom Story Automation Tools

A collection of automation tools and game update archives for **Kingdom Story（三國萌萌打）**, powered by GitHub Actions.

## 🎮 Latest Kingdom Story Updates

<!-- LATEST_UPDATES:START -->
- **2026-12-20** · ⚖️ `平衡調整` · **[皇帝武將與平衡調整公告：秦始皇、文醜、明君東川王、東川王、文鴦重做](announcements/2026-12-20-rework/README.md)**
  - 秦始皇、文醜、明君東川王、東川王、文鴦等5名皇帝的推薦書級武將技能全面更新，擴大戰場活躍空間。
  - 修正粉碎鎧甲防禦力減少效果未能套用的問題，並將粉碎鎧甲觸發時防禦力減少效果調整為 50%。
  - 修正異變、石像化、懸掛、仇恨、逆流等多項技能與系統顯示異常，提升遊戲體驗。
- **2026-12-01** · 👑 `新武將` · **[皇帝的推薦書級 孫權（吳 炎 主公）](announcements/2026-12-01-SunQuan/README.md)**
  - 全新吳國炎屬民主公「孫權」重磅登場，具備強大防禦、元氣恢復及異常狀態反射能力。
  - 推出全新核心技能效果：忍耐、逆流與聖炎，大幅強化戰場生存與反擊機制。
  - 新增孫權主題名將傳「慧眼識英才」、專屬符文、頭像及商店組合包。
- **2026-11-24** · ⚖️ `平衡調整` · **[武將平衡調整：超越者項羽、項羽、李牧、西施技能重做](announcements/2026-11-24-rework/README.md)**
  - 調整超越者項羽、項羽、李牧與西施四名武將的技能，擴大其在戰鬥中的大顯身手空間。
  - 優化多項核心異常與增益效果，其中侵蝕與魅惑改為基於生命值比例的持續傷害且無法透過淨化解除。
  - 新增出戰時儲存按鈕與便利性改善，修正多項系統錯誤與介面標示。
- **2026-10-29** · 👑 `新武將` · **[皇帝武將 張飛（蜀雷猛將）](announcements/2026-10-29-Emperor-ZhengFei/README.md)**
  - 全新皇帝武將「張飛」（蜀雷猛將）登場，擁有強大雷屬性穿透傷害與擾亂、金剛不壞機制。
  - 新增法寶批次分解模式與快速分解功能，方便主公一次整理重複持有的法寶。
  - 全面提升各主城等級的銅錢儲存上限，並增加商店中以元寶購買的銅錢商品發放量。
- **2026-10-12** · ⚖️ `平衡調整` · **[皇帝武將平衡性調整：妲己、伏羲、張良技能重做](announcements/2026-10-12-Emperor-rework-Daji-FuXi-ZhangLiang/README.md)**
  - 神話闇策士妲己技能強化，增加混沌、詛咒與穿透傷害機制，大幅提升控場與輸出。
  - 神話物理勇將伏羲重做，技能加入元氣耗盡、粉碎武器與遲緩效果，增強戰場壓制力。
  - 楚漢爭霸闇策士張良調整，優化流星雨與星星之歌效果，增加粉碎鎧甲與無敵觸發機制。

📋 [查看全部歷史公告（共 18 篇）](announcements/README.md)
<!-- LATEST_UPDATES:END -->

## 🚀 Features

### 🛡️ PvP 6人組隊軍師 ＆ 全方位養成攻略百科
- **互動式工具 ＆ 養成百科網頁（GitHub Pages）**：[開啟 PvP 6人組隊建議 ＆ 養成百科網頁](https://aarotang.github.io/tk-utils/)（一個網址涵蓋：6人組隊、6v6 對陣＋豪傑 60 秒三選一、技能狀態百科、58 武將技能庫、頓悟特典 45 格、靈獸、符文、迷宮競速）。
- **GitHub Markdown 圖鑑**：
  - [✨ 技能狀態效果百科](docs/effects.md) ｜ [⚔️ PvP 武將技能資料庫](docs/heroes.md)
  - [🌟 頓悟特典 45 格與點法](docs/enlightenment_perks.md) ｜ [🐾💎 靈獸、五職業符文套裝與幸運公式](docs/runes_and_pets.md) ｜ [🏃 迷宮競速速刷攻略](docs/labyrinth.md)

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
