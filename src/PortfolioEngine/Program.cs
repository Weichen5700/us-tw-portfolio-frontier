#nullable enable
using PortfolioEngine;

Console.OutputEncoding = System.Text.Encoding.UTF8;

string rootDir = Directory.GetCurrentDirectory();
if (!Directory.Exists(Path.Combine(rootDir, "data", "raw")))
{
    rootDir = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", ".."));
}

string rawDir = Path.Combine(rootDir, "data", "raw");
string outDir = Path.Combine(rootDir, "output");

Console.WriteLine("正在建構 2000-01 ~ 2026-12 (共 324 個月) 資產報酬宇宙...");
var universe = AssetUniverseBuilder.Build(rawDir);

var configs = MatrixRunnerAndExporter.BuildAllConfigs();
Console.WriteLine($"共載入 {configs.Count} 組基準與資產配置矩陣策略，開始執行 decimal 精確回測...\n");

var results = configs.Select(cfg => BacktestEngine.Run(universe, cfg)).ToList();

MatrixRunnerAndExporter.ExportAllCsvs(outDir, universe, results);
Console.WriteLine($"已匯出全部 CSV 與 Markdown 報表至: {outDir}\n");

Console.WriteLine("正在執行「醍醐味黃金比例」全空間網格尋優 (5% 實戰整數刻度 + 跨時期穩健性 + 雙動能交叉驗證)...");
var gridCandidates = SweetSpotOptimizer.RunGridSearch(universe);
string webDataJsPath = Path.Combine(rootDir, "web", "data", "market_dataset.js");
SweetSpotOptimizer.ExportWebDatasetJs(webDataJsPath, universe, results, gridCandidates);

string twDataJsPath = Path.Combine(rootDir, "web", "data", "taiwan_dataset.js");
TaiwanDatasetExporter.ExportTaiwanDatasetJs(twDataJsPath, rawDir, universe);
Console.WriteLine($"已匯出臺股線雙視窗資料集至: {twDataJsPath}");

var pareto = gridCandidates.Where(c => c.IsParetoOptimal).OrderByDescending(c => c.MaxDrawdown).ToList();
Console.WriteLine($"共掃描 {gridCandidates.Count} 組可行比例策略，篩選出 {pareto.Count} 組 Pareto 效率前緣頂點組合！已匯出前端資料集: {webDataJsPath}\n");

var spySummary = results.FirstOrDefault(r => r.Summary.StrategyId == "B01_SPY")?.Summary ?? results[0].Summary;
double totalYears = universe.Periods.Count / 12.0;
decimal spyTotalRet = (spySummary.FinalCapital / 10000m) - 1m;
string FmtSignedPct(decimal v) => v >= 0m ? $"+{v:P1}" : $"{v:P1}";

Console.WriteLine($"=== 【醍醐味 Pareto 效率前緣頂點組合 (依最大跌幅保護力排序｜基準 100% SPY 總報酬={spyTotalRet:P1}, CAGR={spySummary.Cagr:P2})】 ===");
foreach (var p in pareto)
{
    if (p.Cagr >= 0.068m) // 聚焦年化報酬 >= 6.8% 之高效率區段
    {
        decimal pTotalRet = (decimal)Math.Pow(1.0 + (double)p.Cagr, totalYears) - 1m;
        decimal pDiffSpy = pTotalRet - spyTotalRet;
        Console.WriteLine($"  MDD={p.MaxDrawdown,7:P2} ({p.MddDurationMonths,2}m) | CAGR={p.Cagr,6:P2} | 總報酬={pTotalRet,8:P1} | 對SPY={FmtSignedPct(pDiffSpy),9} | Sharpe={p.Sharpe:F2} | Calmar={p.Calmar:F2} | 2022={p.Return2022,6:P1} | 最慘年={p.WorstYear}({p.WorstYearReturn,6:P1}) | MTUM驗證={p.CrossCheckMtumCagr:P2}/{p.CrossCheckMtumMdd:P2} | {p.Label}");
    }
}
Console.WriteLine();

// 印出完整矩陣大對比摘要表
Console.WriteLine("===================================================================================================================================================================");
Console.WriteLine($"{"ID",-34} | {"策略名稱",-48} | {"終值(萬)",8} | {"CAGR",7} | {"總報酬%",9} | {"對SPY總報酬差",13} | {"最大跌幅",8} | {"MDD期間(月)",15} | {"波動",6} | {"Sharpe",6} | {"Calmar",6}");
Console.WriteLine("===================================================================================================================================================================");

string lastCat = "";
foreach (var r in results)
{
    var s = r.Summary;
    if (s.Category != lastCat)
    {
        Console.WriteLine($"--- [{s.Category}] ---");
        lastCat = s.Category;
    }
    decimal totalRet = (s.FinalCapital / 10000m) - 1m;
    decimal diffSpy = totalRet - spyTotalRet;
    string mddSpan = $"{s.MaxDrawdownPeak}~{s.MaxDrawdownTrough}({s.MaxDrawdownDurationMonths}m)";
    Console.WriteLine($"{s.StrategyId,-34} | {s.StrategyName,-48} | {s.FinalCapital / 10000m,8:F2}x | {s.Cagr,7:P2} | {totalRet,9:P1} | {FmtSignedPct(diffSpy),13} | {s.MaxDrawdown,8:P2} | {mddSpan,19} | {s.AnnualizedVolatility,6:P1} | {s.SharpeRatio,6:F2} | {s.CalmarRatio,6:F2}");
}

// 特別印出主力策略在兩次發動跌破 38% 轉買 QQQ 期間的詳細過程
var highlight = results.First(r => r.Summary.StrategyId == "M3_SPMO_SPLV_20SHY_Dip20");
Console.WriteLine($"\n=== 主力策略 [{highlight.Summary.StrategyName}] 抄底事件逐月追蹤 ===");
foreach (var snap in highlight.MonthlySeries.Where(x => !string.IsNullOrEmpty(x.EventNote) && !x.EventNote.Equals("年底常態再平衡")))
{
    Console.WriteLine($"  {snap.Period}: 淨值={snap.EndEquity:F2}, 當月報酬={snap.MonthlyReturn:P2}, 回撤={snap.Drawdown:P2}, QQQ權重={snap.QqqWeightAtEnd:P1} | {snap.EventNote}");
}

// 印出 2000–2026 逐年「年度報酬率 / 年度內最大跌幅 (Intra-Year MDD)」對照總表
var spyRes = results.First(r => r.Summary.StrategyId == "B01_SPY");
var goldRes = results.First(r => r.Summary.StrategyId == "G06_15SPY_25_0050_5GLD_25SHY_30IEF_DipAll");
Console.WriteLine("\n=== 2000–2026 逐年「年度報酬 / 年度內最大跌幅 (Intra-Year MDD)」核心對照 ===");
Console.WriteLine($"{"年度",4} | {"100% SPY 報酬",13} | {"100% SPY 年MDD",14} | {"雙因子M3 報酬",13} | {"雙因子M3 年MDD",14} | {"零模型5%金 報酬",14} | {"零模型5%金 年MDD",15}");
Console.WriteLine("------------------------------------------------------------------------------------------------------------");
for (int yr = 2000; yr <= 2026; yr++)
{
    Console.WriteLine($"{yr,4} | {spyRes.AnnualReturns[yr],13:P2} | {spyRes.AnnualMaxDrawdowns[yr],14:P2} | {highlight.AnnualReturns[yr],13:P2} | {highlight.AnnualMaxDrawdowns[yr],14:P2} | {goldRes.AnnualReturns[yr],14:P2} | {goldRes.AnnualMaxDrawdowns[yr],15:P2}");
}
