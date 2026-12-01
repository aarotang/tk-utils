# TK-Utils - Kingdom Story Automation Tools

A collection of automation tools and game update archives for **Kingdom Story（三國萌萌打）**, powered by GitHub Actions.

## 🎮 Latest Kingdom Story Updates

<!-- LATEST_UPDATES:START -->
- **2026-06-02** · 👑 `新武將` · **[皇帝的推薦書武將 劉備（蜀物理主公）與平衡性調整](announcements/2026-06-02-LiuBei/README.md)**
  - 全新皇帝武將「劉備（蜀物理主公）」正式登場，具備強大的全體輸出、詛咒、封鎖、鼓舞與元氣恢復能力。
  - 新增劉備專屬名將傳「天下銘記之名」及三大符文：劉備的統治、劉備的指揮、劉備的霸業。
  - 調整祝融夫人、伏羲、趙雲、文鴦及血狼呂玲綺等武將的技能數值與效果，最佳化戰場戰略應用。
- **2026-04-21** · ⚖️ `平衡調整` · **[三國萌萌打10週年感恩祭與弓手職業平衡調整](announcements/2026-04-21-YuJi-WenYang/README.md)**
  - 慶祝遊戲10週年，推出感恩祭活動、全體VIP紀念禮物與回鍋主公專屬獎勵。
  - 全新對戰模式「亂門」正式登場，禁止使用皇帝的推薦書武將，僅限頓悟以上武將出戰。
  - 開放新伺服器「出師表」，並同步推出紀念連鎖活動與西施的禮物。
  - 弓手職業平衡調整，針對虞姬與文醜等皇帝的推薦書武將進行技能重塑與強化。
- **2026-03-31** · 👑 `新武將` · **[皇帝的推薦書武將 夏侯淵（魏雷弓手）與系統平衡更新](announcements/2026-03-31-XiahouYuan/README.md)**
  - 全新魏國雷屬性弓手夏侯淵登場，具備閃電穿透傷害、過載控制與狂暴化增益能力。
  - 新增好友同盟系統與貢物分數贈送機制，並開放全新萬里長城小遊戲及五星法寶五色石。
  - 調整多位武將的充能技能、防禦相關技能與隨機異常狀態，提升戰鬥平衡性。
- **2026-02-20** · 👑 `新武將` · **[皇帝武將 曹操（魏闇主公）與大規模伺服器合併更新](announcements/2026-02-20-Emperor-Rarity-Cao-Cao/README.md)**
  - 全新皇帝武將「曹操（魏闇主公）」登場，擁有強大的闇屬性穿透傷害、詛咒、瓦解、混沌與全新「鴆名」機制。
  - 伺服器「群雄割據」、「三領域」、「一統一天下」、「赤赤之戰」擴展合併至全新伺服器「天下爭霸」。
  - 調整「粉碎鎧甲」效果，變更為在大幅降低目標防禦力的同時移除防護膜與守護，並針對多項技能、靈獸及武將屬性進行平衡調整。
- **2026-02-03** · 🛠️ `職業重做` · **[武將改編：弓手重做（杜預、蚩尤）與新增「弱點」效果](announcements/2026-02-03-bowmaster-class-rework/README.md)**
  - 杜預（魏闇弓手）全面重做，新增解除武裝、混沌、疾風與不可無效化的全體連擊100%及欲望效果。
  - 蚩尤（神話炎弓手）核心技能升級為火焰穿透傷害，新增崩壞、恐慌、弱點100%與全體1~5秒無敵。
  - 新增技能效果「弱點」：提高目標暴擊受擊率且無法透過淨化解除，適用於蚩尤。
  - 預告群雄割據、三顧茅廬、一統天下、赤壁之戰世界將於後續更新以全新名稱擴展與遷移。

📋 [查看全部歷史公告（共 11 篇）](announcements/README.md)
<!-- LATEST_UPDATES:END -->

## 🚀 Features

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
