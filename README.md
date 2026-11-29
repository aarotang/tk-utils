# TK-Utils - Kingdom Story Automation Tools

A collection of automation tools and game update archives for **Kingdom Story（三國萌萌打）**, powered by GitHub Actions.

## 🎮 Latest Kingdom Story Updates

<!-- LATEST_UPDATES:START -->
- **2026-02-03** · 🛠️ `職業重做` · **[武將改編：弓手重做（杜預、蚩尤）與新增「弱點」效果](announcements/2026-02-03-bowmaster-class-rework/README.md)**
  - 杜預（魏闇弓手）全面重做，新增解除武裝、混沌、疾風與不可無效化的全體連擊100%及欲望效果。
  - 蚩尤（神話炎弓手）核心技能升級為火焰穿透傷害，新增崩壞、恐慌、弱點100%與全體1~5秒無敵。
  - 新增技能效果「弱點」：提高目標暴擊受擊率且無法透過淨化解除，適用於蚩尤。
  - 預告群雄割據、三顧茅廬、一統天下、赤壁之戰世界將於後續更新以全新名稱擴展與遷移。
- **2026-01-19** · 🛠️ `職業重做` · **[主公職業改版與系統更新：新增神話寶貝套裝、主城11級與官職上調](announcements/2026-01-19-monarch-class-rework/README.md)**
  - 主公職業改版：孟獲、劉邦、於夫羅與曹植技能大幅調整，強化穿透傷害、猛毒與全隊輔助能力。
  - 各職業新增1種神話寶貝套裝，3件套統一提供幸運值3，2件套依職業強化穿透、連擊或體力。
  - 建築翻新縮短整體增建時間，主城上限擴展至11級，並開放糧倉與錢莊各追加建造1座。
  - 12項官職效果大幅上調、全武將收集冊出戰效果提升5%，「冰凍」降攻速由20%調升至30%。
- **2025-12-15** · 👑 `新武將` · **[皇帝武將 姜維（蜀冰弓手）](announcements/2025-12-15-Emperor-Rarity-Jiang-Wei/README.md)**
  - 新增皇帝的推薦書武將姜維（蜀冰弓手），具備冰玉與鬥魂新效果，並追加專屬符文、頭像及名將傳。
  - 突破極限特化戰略改版：既有上限由10階段擴展至15階段，並依五大職業新增可選特化技能。
  - 追加各國突破極限5階段武將收集系統，並將名聲等級上限擴展至1000級、同步上調戰術積分上限。
  - 追加全名將傳第8關結局後記、依成長階段調整命中率，並新增關閉戰鬥畫面震動設定與多項修正。
- **2025-11-17** · 👑 `新武將` · **[皇帝的推薦書武將「董卓」（漢朝・闇・主公）登場與名將傳、靈獸、法寶全面改版](announcements/2025-11-17-Emperor-Rarity-Dong-Zhuo/README.md)**
  - 新增皇帝的推薦書武將「董卓」（漢朝闇主公），擁有全新「徵收」掠奪元氣與「崩壞」解除守護效果。
  - 導入決定PvP初始技能順序的「幸運屬性」，並全面改版名將傳（入場降至50等、新增董卓與菁英難度）。
  - 靈獸系統大改版：新增「芭絲特」、放歸、轉生、覺醒與靈獸宴會，並移除靈獸強化與合成功能。
  - 法寶系統改版：新增5款5星法寶、刪除法寶積分並改以碎片強化；另新增攻擊隊與公會世界群雄戰鬥加速。
- **2025-09-22** · 👑 `新武將` · **[新增改版武將「皇帝的推薦書級 孫尚香（吳炎勇將）」暨特殊造型常駐販售更新](announcements/2025-09-22-sun-shang-xiang/README.md)**
  - 新增改版武將「皇帝的推薦書級 孫尚香（吳炎勇將）」，具備全體降元氣、異常反射與死亡克服。
  - 新增「幻計」、「降臨」、「克服」技能效果，孫尚香的降臨可與王昭君的救援技能重疊使用。
  - 開放特殊造型常駐購買功能，於武將資訊窗可無期限購買已持有武將的特殊造型（部分季節限定除外）。
  - 同步推出孫尚香專屬符文、銅像、頭像、初始畫面、兩款常駐特別造型與9月23日起期間限定組合包。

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
