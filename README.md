# TK-Utils - Kingdom Story Automation Tools

A collection of automation tools and game update archives for **Kingdom Story（三國萌萌打）**, powered by GitHub Actions.

## 🎮 Latest Kingdom Story Updates

<!-- LATEST_UPDATES:START -->
- **2026-02-03** · 🛠️ `職業重做` · **[弓手職業重做（杜預、蚩尤）](announcements/2026-02-03-bowmaster-class-rework/README.md)**
  - 杜預（魏闇弓手）技能組全面強化，新增解除武裝、混沌控場，並可賦予全隊連擊（不可無效化）與欲望效果。
  - 蚩尤（神話炎弓手）技能轉換為火焰穿透傷害，新增恐慌控場、全隊無敵，並能施加全新狀態「弱點」。
  - 新增技能效果「弱點」：提高目標的暴擊受擊率，且無法透過淨化解除。
- **2026-01-19** · 📢 `公告` · **[Monarch Class Rework](announcements/2026-01-19-monarch-class-rework/)**
  - 尚未產生 AI 摘要，請點擊查看公告截圖。
- **2025-12-15** · 📢 `公告` · **[Emperor Rarity Jiang Wei](announcements/2025-12-15-Emperor-Rarity-Jiang-Wei/)**
  - 尚未產生 AI 摘要，請點擊查看公告截圖。
- **2025-11-17** · 📢 `公告` · **[Emperor Rarity Dong Zhuo](announcements/2025-11-17-Emperor-Rarity-Dong-Zhuo/README.md)**
  - 尚未產生 AI 摘要，請點擊查看公告截圖。
- **2025-09-22** · 👑 `新武將` · **[皇帝武將 孫尚香（吳炎勇將）](announcements/2025-09-22-sun-shang-xiang/README.md)**
  - 全新皇帝武將「孫尚香（吳炎勇將）」登場，具備全體炎傷害與火焰穿透攻擊。
  - 導入全新機制「幻計」（反射負面狀態）與「降臨/克服」（死亡復活並維持一定體力）。
  - 系統優化：特殊造型開放常駐購買功能，玩家可無期限購買所持有武將之造型。
  - 推出「紅炎英雄」與「風浪女帝」專屬造型禮包及登場慶祝組合包。

📋 [查看全部歷史公告（共 7 篇）](announcements/README.md)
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
