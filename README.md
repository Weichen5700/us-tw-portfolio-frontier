# 2000–2026 台美股 × 黃金（GLD / 00635U）× 美債效率前緣與現金流回測儀表板

本專案涵蓋 **2000-01 至 2026-12（共 324 個月）** 跨世代真實市場含息總報酬資料，提供互動式靜態網頁儀表板與 `.NET`（`decimal` 精確計算）離線網格尋優引擎。

## 線上靜態體驗（GitHub Pages）

- 單筆配置與 18,334 組效率前緣雷達圖：`https://weichen5700.github.io/us-tw-portfolio-frontier/`
- 百萬打底＋每年再投 20 萬現金流專頁：`https://weichen5700.github.io/us-tw-portfolio-frontier/cashflow.html`
- 臺股對應線實驗室（0050 / 00713 / 0052 / 00733 / 00635U 黃金 / 00719B）：`https://weichen5700.github.io/us-tw-portfolio-frontier/taiwan.html`

> 前端運算引擎與歷史資料集（`web/data/*.js`）皆為純靜態架構，無需後端 API 即可直接於瀏覽器即時演算。

## 本機開發與執行

本專案保留完整的本機一鍵啟動與回測指令碼（Windows CMD）：

1. **啟動網頁儀表板**：
   - 雙擊或於命令列執行 `start_web.cmd`（支援參數 `cashflow`、`taiwan`、`static`、`/noopen`）。
2. **重跑 `.NET` 回測矩陣與匯出前端資料集**：
   - 執行 `run_backtest.cmd`（編譯並執行 `src/PortfolioEngine`，重新計算 `52` 組基準矩陣、`18,334` 組帕累托效率前緣與 `web/data/*.js`、`output/*.csv`）。
3. **本機修改後同步更新線上靜態網頁**：
   ```powershell
   git add .
   git commit -m "更新策略參數或網頁介面"
   git push
   ```
   推送至 `main` 分支後，GitHub Actions 會自動將 `./web` 目錄發布至 GitHub Pages。
