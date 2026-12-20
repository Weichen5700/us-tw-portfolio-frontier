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

// 印出 2000–2026 核心策略 MDD 體檢與逐年對照總表
var spyRes = results.First(r => r.Summary.StrategyId == "B01_SPY");
var goldRes = results.First(r => r.Summary.StrategyId == "G06_15SPY_25_0050_5GLD_25SHY_30IEF_DipAll");
var m1Res = results.First(r => r.Summary.StrategyId == "M1_SPY_SPLV_20SHY_Dip20");
var g04Res = results.First(r => r.Summary.StrategyId == "G04_35SPMO_20SPLV_5GLD_20SHY_20IEF_DipAll");
var g05Res = results.First(r => r.Summary.StrategyId == "G05_25SPMO_25SPLV_10GLD_20SHY_20IEF_DipAll");
var permRes = results.First(r => r.Summary.StrategyId == "G01_Permanent_25each_NoDip");

Console.WriteLine("\n=== 【主測試一：核心策略 MDD 深度體檢（全期 MDD、27年平均年內MDD、年度MDD壓力分佈）】 ===");
var focusList = new[]
{
    ("基準 100% SPY", spyRes),
    ("經典低波 M1 (40SPY+40SPLV+20SHY|破38%)", m1Res),
    ("雙因子 M3 (40SPMO+40SPLV+20SHY|破38%)", highlight),
    ("零模型5%金 G06 (15SPY+25_0050+5金+55債)", goldRes),
    ("雙因子10%金 G05 (25SPMO+25SPLV+10金+40債)", g05Res),
    ("永久組合改良 G01 (25×4 無抄底)", permRes)
};

foreach (var (title, res) in focusList)
{
    var yrMdds = res.AnnualMaxDrawdowns.Values.ToList();
    decimal avgYrMdd = yrMdds.Average();
    decimal worstYrMdd = yrMdds.Min();
    int cUnder5 = yrMdds.Count(d => d >= -0.05m);
    int c5to15 = yrMdds.Count(d => d < -0.05m && d >= -0.15m);
    int c15to25 = yrMdds.Count(d => d < -0.15m && d >= -0.25m);
    int cOver25 = yrMdds.Count(d => d < -0.25m);
    Console.WriteLine($"  {title,-40} | 全期MDD={res.Summary.MaxDrawdown,7:P2} ({res.Summary.MaxDrawdownDurationMonths,3}m) | 平均年MDD={avgYrMdd,7:P2} | 最痛單年MDD={worstYrMdd,7:P2} | 年MDD分佈[<=5%: {cUnder5,2}年, 5~15%: {c5to15,2}年, 15~25%: {c15to25,2}年, >25%: {cOver25,2}年]");
}

Console.WriteLine("\n=== 【主測試二：關鍵防禦策略 Top-5 歷史獨立深跌波段檢驗（Peak -> Trough -> Recovery）】 ===");
foreach (var (title, res) in new[] { ("雙因子 M3 抄底版", highlight), ("零模型 5% 黃金 G06", goldRes), ("雙因子 10% 黃金 G05", g05Res), ("基準 100% SPY", spyRes) })
{
    Console.WriteLine($"  [{title}]");
    foreach (var ep in res.TopDrawdownEpisodes)
    {
        string recTxt = ep.RecoveryPeriod?.ToString() ?? "尚未完全創高";
        Console.WriteLine($"    #{ep.Rank}: MDD={ep.Depth,7:P2} | {ep.PeakPeriod} -> {ep.TroughPeriod} -> 復甦:{recTxt,-12} (套牢 {ep.DurationMonths,3} 個月)");
    }
}

int[] crisisYears = [2001, 2002, 2008, 2009, 2011, 2018, 2020, 2022, 2026];
Console.WriteLine("\n=== 【主測試三：九大關鍵波動年度「策略年度內 MDD」橫向大對比】 ===");
Console.WriteLine($"{"策略名稱",-38} | " + string.Join(" | ", crisisYears.Select(y => $"{y,7}")));
Console.WriteLine(new string('-', 130));
foreach (var (title, res) in new[] { ("100% SPY (對照基準)", spyRes), ("M1_SPY_SPLV_20SHY_Dip20", m1Res), ("M3_SPMO_SPLV_20SHY_Dip20", highlight), ("G04_35SPMO_20SPLV_5GLD_40債", g04Res), ("G05_25SPMO_25SPLV_10GLD_40債", g05Res), ("G06_零模型5%金_55債_DipAll", goldRes), ("G01_永久組合25x4_NoDip", permRes) })
{
    Console.WriteLine($"{title,-38} | " + string.Join(" | ", crisisYears.Select(y => $"{res.AnnualMaxDrawdowns[y],7:P2}")));
}

Console.WriteLine("\n=== 2000–2026 逐年「年度報酬 / 年度內最大跌幅 (Intra-Year MDD)」核心對照 ===");
Console.WriteLine($"{"年度",4} | {"100% SPY 報酬",13} | {"100% SPY 年MDD",14} | {"雙因子M3 報酬",13} | {"雙因子M3 年MDD",14} | {"零模型5%金 報酬",14} | {"零模型5%金 年MDD",15}");
Console.WriteLine("------------------------------------------------------------------------------------------------------------");
for (int yr = 2000; yr <= 2026; yr++)
{
    Console.WriteLine($"{yr,4} | {spyRes.AnnualReturns[yr],13:P2} | {spyRes.AnnualMaxDrawdowns[yr],14:P2} | {highlight.AnnualReturns[yr],13:P2} | {highlight.AnnualMaxDrawdowns[yr],14:P2} | {goldRes.AnnualReturns[yr],14:P2} | {goldRes.AnnualMaxDrawdowns[yr],15:P2}");
}

// 主測試五：跨資產類別三時期（2000–2009 / 2010–2019 / 2020–2026）＆ 27 年全期累積報酬、年化 CAGR 與 MDD 橫向對照
(decimal CumRet, decimal Cagr, decimal Mdd) CalcSubPeriodStats(StrategyBacktestResult res, int startYr, int endYr)
{
    decimal eq = 1m;
    decimal peak = 1m;
    decimal mdd = 0m;
    int yrCount = endYr - startYr + 1;
    foreach (var snap in res.MonthlySeries)
    {
        if (snap.Period.Year < startYr || snap.Period.Year > endYr) continue;
        eq *= (1m + snap.MonthlyReturn);
        if (eq > peak) peak = eq;
        decimal dd = peak > 0m ? (eq / peak) - 1m : 0m;
        if (dd < mdd) mdd = dd;
    }
    decimal cagr = (decimal)(Math.Pow((double)eq, 1.0 / yrCount) - 1.0);
    return (eq - 1m, cagr, mdd);
}

(decimal CumRet, decimal Cagr, decimal Mdd) CalcAssetRangeStats(string assetCode, YearMonthKey startYm, YearMonthKey endYm)
{
    decimal eq = 1m;
    decimal peak = 1m;
    decimal mdd = 0m;
    int months = 0;
    foreach (var ym in universe.Periods)
    {
        if (ym < startYm || ym > endYm) continue;
        eq *= (1m + universe.GetReturn(assetCode, ym));
        if (eq > peak) peak = eq;
        decimal dd = peak > 0m ? (eq / peak) - 1m : 0m;
        if (dd < mdd) mdd = dd;
        months++;
    }
    decimal cagr = (decimal)(Math.Pow((double)eq, 12.0 / months) - 1.0);
    return (eq - 1m, cagr, mdd);
}

Console.WriteLine("\n=== 【主測試五：跨資產類別三時期累積／年化報酬／MDD 橫向對照（SPY · 小型股 IWM · 黃金 GLD · 大宗 PDBC · 長中短綜債）】 ===");
var refSpecs = new (string Id, string Label)[]
{
    ("B01_SPY", "美股大盤 SPY"),
    ("B03_QQQ", "科技龍頭 QQQ"),
    ("B13_IWM", "美國小型股 IWM (2000-05前^RUTTR)"),
    ("B06_SPLV", "美股低波 SPLV"),
    ("B07_MOM_SPMO", "動能因子 SPMO"),
    ("B04_0050_TWD", "台灣0050 (TWD)"),
    ("B12_GLD", "實體黃金 GLD (2004前現貨)"),
    ("B14_PDBC", "大宗商品 PDBC (14前DBC/06前指數*)"),
    ("B10_SHY", "美國短債 SHY (1-3Y)"),
    ("B11_IEF", "美國中債 IEF (7-10Y)"),
    ("B15_TLT", "美國長債 TLT (20+Y)"),
    ("B16_AGG", "綜合債券 AGG (Total Bond)")
};

Console.WriteLine($"{"資產類別",-34} | {"00-09年化(累積/MDD)",24} | {"10-19年化(累積/MDD)",24} | {"20-26年化(累積/MDD)",24} | {"27年全期年化(倍數/MDD)",26}");
Console.WriteLine(new string('-', 145));
foreach (var (id, label) in refSpecs)
{
    var r = results.First(x => x.Summary.StrategyId == id);
    var p1 = CalcSubPeriodStats(r, 2000, 2009);
    var p2 = CalcSubPeriodStats(r, 2010, 2019);
    var p3 = CalcSubPeriodStats(r, 2020, 2026);
    var pAll = CalcSubPeriodStats(r, 2000, 2026);
    string FmtCell((decimal CumRet, decimal Cagr, decimal Mdd) p, bool useMult = false) =>
        useMult
            ? $"{p.Cagr,6:P2} ({r.Summary.TotalReturnMultiple,5:F2}x/{p.Mdd,7:P1})"
            : $"{p.Cagr,6:P2} ({p.CumRet,7:P0}/{p.Mdd,7:P1})";
    Console.WriteLine($"{label,-34} | {FmtCell(p1),24} | {FmtCell(p2),24} | {FmtCell(p3),24} | {FmtCell(pAll, true),26}");
}
var pdbcSinceDbc = CalcAssetRangeStats("PDBC", new YearMonthKey(2006, 3), new YearMonthKey(2026, 12));
var pdbcSinceInception = CalcAssetRangeStats("PDBC", new YearMonthKey(2014, 12), new YearMonthKey(2026, 12));
Console.WriteLine($"  * [PDBC 實盤期間核對] 自2006-03(DBC起): 年化={pdbcSinceDbc.Cagr:P2}, 累積={pdbcSinceDbc.CumRet:P1}, MDD={pdbcSinceDbc.Mdd:P2} | 自2014-12(PDBC掛牌起): 年化={pdbcSinceInception.Cagr:P2}, 累積={pdbcSinceInception.CumRet:P1}, MDD={pdbcSinceInception.Mdd:P2}");

// 主測試四：策略 MDD 不變量自動化稽核斷言
Console.WriteLine("\n=== 【主測試四：策略 MDD 自動化稽核測試 (Assertions)】 ===");
int auditErrors = 0;
void AssertCond(bool ok, string desc)
{
    if (ok)
        Console.WriteLine($"  [PASS] {desc}");
    else
    {
        Console.WriteLine($"  [FAIL] {desc}");
        auditErrors++;
    }
}

AssertCond(results.All(r => r.AnnualMaxDrawdowns.Count == 27), $"{results.Count} 組策略皆完整包含 2000–2026 共 27 個年度之年內 MDD");
AssertCond(new[] { "IWM", "PDBC", "TLT", "AGG", "GLD" }.All(k => universe.Assets[k].Count == 324),
    "跨資產參考類別（IWM 小型股、PDBC 大宗商品、TLT 長債、AGG 綜債、GLD 黃金）皆完整涵蓋 324 個月無缺值");
AssertCond(results.All(r => r.AnnualMaxDrawdowns.Values.All(m => m <= 0m && m >= r.Summary.MaxDrawdown - 0.0001m)),
    "所有策略各年度內 MDD 皆 <= 0% 且不深於全期間最大跌幅（數學自洽檢核）");
AssertCond(results.All(r => r.TopDrawdownEpisodes.Count > 0 && r.TopDrawdownEpisodes[0].Depth == r.Summary.MaxDrawdown),
    "所有策略 Top-1 深跌波段之深度精確等於全期間 MaxDrawdown");
AssertCond(goldRes.Summary.MaxDrawdown > spyRes.Summary.MaxDrawdown + 0.25m,
    $"零模型 5% 黃金策略全期 MDD ({goldRes.Summary.MaxDrawdown:P2}) 較 100% SPY ({spyRes.Summary.MaxDrawdown:P2}) 縮減逾 25 個百分點");
AssertCond(g05Res.AnnualMaxDrawdowns[2008] > spyRes.AnnualMaxDrawdowns[2008] + 0.18m && g05Res.AnnualMaxDrawdowns[2022] > spyRes.AnnualMaxDrawdowns[2022] + 0.05m,
    $"10% 黃金雙因子於 2008 ({g05Res.AnnualMaxDrawdowns[2008]:P2}) 與 2022 ({g05Res.AnnualMaxDrawdowns[2022]:P2}) 雙危機年內 MDD 皆顯著優於 SPY");
AssertCond(permRes.Summary.MaxDrawdown >= -0.15m,
    $"永久組合改良 G01 全期間 MDD ({permRes.Summary.MaxDrawdown:P2}) 嚴格控制於 -15% 以內");

if (auditErrors > 0)
{
    Console.Error.WriteLine($"[ERROR] 共有 {auditErrors} 項策略 MDD 稽核測試未通過！");
    Environment.Exit(1);
}
