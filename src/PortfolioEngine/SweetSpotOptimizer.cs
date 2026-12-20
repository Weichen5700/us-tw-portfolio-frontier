#nullable enable
using System.Globalization;
using System.Text;
using System.Text.Json;

namespace PortfolioEngine;

/// <summary>
/// 醍醐味黃金比例全空間網格尋優與跨時期穩健性驗證模組
/// </summary>
public sealed record SweetSpotCandidate(
    string Code,
    string Label,
    IReadOnlyDictionary<string, decimal> Weights,
    DipSwitchMode DipMode,
    decimal Cagr,
    decimal MaxDrawdown,
    int MddDurationMonths,
    decimal AnnualVol,
    decimal Sharpe,
    decimal Calmar,
    decimal WorstYearReturn,
    int WorstYear,
    decimal Return2022,
    decimal SubCagr2000_2009,
    decimal SubCagr2010_2019,
    decimal SubCagr2020_2026,
    decimal CrossCheckMtumCagr,
    decimal CrossCheckMtumMdd,
    bool IsParetoOptimal);

public static class SweetSpotOptimizer
{
    public static List<SweetSpotCandidate> RunGridSearch(AssetUniverse universe)
    {
        var rawCandidates = new List<SweetSpotCandidate>();

        // 以 5% (step = 1 -> 5%) 為實戰可行整數單位，總和 20 單位 = 100%
        // 股票端聚焦三大核心家族：(A) 動能 SPMO + 低波 SPLV, (B) SPY + 動能 SPMO + 低波 SPLV, (C) SPY/SPYG + 低波 SPLV
        // 避險與債券端：黃金 GLD (0%~15%)、SHY (0%~50%)、IEF (0%~30%)，且債券總計 15% ~ 55%
        for (int wGld = 0; wGld <= 3; wGld++) // 0% ~ 15% 黃金避險
        {
            for (int wSpmo = 0; wSpmo <= 12; wSpmo++) // 0% ~ 60%
            {
                for (int wSplv = 0; wSplv <= 12; wSplv++) // 0% ~ 60%
                {
                    for (int wSpy = 0; wSpy <= 10; wSpy++) // 0% ~ 50%
                    {
                        int eqSum = wSpmo + wSplv + wSpy;
                        if (eqSum < 8 || eqSum > 17) continue; // 股票總計 40% ~ 85%

                        int eqCount = (wSpmo > 0 ? 1 : 0) + (wSplv > 0 ? 1 : 0) + (wSpy > 0 ? 1 : 0);
                        // 限制股票端最多 2 檔主力（若有含黃金則嚴格限 <=2 檔股票，確保整體 <= 4~5 檔可執行）
                        if (wGld > 0 && eqCount > 2) continue;
                        if (eqCount == 3 && (wSpmo < 3 || wSplv < 3 || wSpy < 3)) continue;

                        int bondSum = 20 - eqSum - wGld; // 債券總計 15% ~ 55%
                        if (bondSum < 3 || bondSum > 11) continue;

                        for (int wShy = 0; wShy <= bondSum; wShy++)
                        {
                            int wIef = bondSum - wShy;
                            if (wIef > 6) continue; // IEF 最多 30%（避免 2022 升息年債券端回撤過大）

                            var weights = new Dictionary<string, decimal>();
                            if (wSpmo > 0) weights["MOM_SPMO"] = wSpmo * 0.05m;
                            if (wSplv > 0) weights["SPLV"] = wSplv * 0.05m;
                            if (wSpy > 0) weights["SPY"] = wSpy * 0.05m;
                            if (wGld > 0) weights["GLD"] = wGld * 0.05m;
                            if (wShy > 0) weights["SHY"] = wShy * 0.05m;
                            if (wIef > 0) weights["IEF"] = wIef * 0.05m;

                            var modes = new List<DipSwitchMode> { DipSwitchMode.None };
                            if (wShy >= 2) // 至少 10% SHY 才啟動賣短債抄底
                                modes.Add(DipSwitchMode.SellShortBondOnly);
                            if (wIef > 0 && bondSum >= 2) // 若有配 IEF，額外測試全出債券抄底（保留黃金）
                                modes.Add(DipSwitchMode.SellAllBonds);

                            foreach (var mode in modes)
                            {
                                string wTag = string.Join("+", weights.Select(kv => $"{kv.Value * 100m:F0}%{ShortName(kv.Key)}"));
                                string mTag = mode switch
                                {
                                    DipSwitchMode.None => "無抄底",
                                    DipSwitchMode.SellShortBondOnly => wIef > 0 ? "破38%僅出SHY買QQQ(留IEF)" : "破38%全出SHY買QQQ",
                                    DipSwitchMode.SellAllBonds => "破38%全出債(SHY+IEF)買QQQ",
                                    _ => ""
                                };

                                var cfg = new StrategyConfig(
                                    $"GS_{wSpmo}_{wSplv}_{wSpy}_{wGld}_{wShy}_{wIef}_{(int)mode}",
                                    $"{wTag} | {mTag}",
                                    "GridSearch",
                                    weights,
                                    AnnualRebalance: true,
                                    DipMode: mode);

                                var res = BacktestEngine.Run(universe, cfg);

                                // 子區間年化報酬計算
                                decimal sub00_09 = ComputeSubPeriodCagr(res.AnnualReturns, 2000, 2009);
                                decimal sub10_19 = ComputeSubPeriodCagr(res.AnnualReturns, 2010, 2019);
                                decimal sub20_26 = ComputeSubPeriodCagr(res.AnnualReturns, 2020, 2026);
                                decimal ret2022 = res.AnnualReturns[2022];

                                // 若含 MOM_SPMO，同步交叉驗證換成 MOM_MTUM 之表現
                                decimal mtumCagr = res.Summary.Cagr;
                                decimal mtumMdd = res.Summary.MaxDrawdown;
                                if (wSpmo > 0)
                                {
                                    var mtumWeights = new Dictionary<string, decimal>(weights);
                                    mtumWeights.Remove("MOM_SPMO");
                                    mtumWeights["MOM_MTUM"] = wSpmo * 0.05m;
                                    var mtumRes = BacktestEngine.Run(universe, cfg with { TargetWeights = mtumWeights });
                                    mtumCagr = mtumRes.Summary.Cagr;
                                    mtumMdd = mtumRes.Summary.MaxDrawdown;
                                }

                                rawCandidates.Add(new SweetSpotCandidate(
                                    cfg.Id,
                                    cfg.Name,
                                    weights,
                                    mode,
                                    res.Summary.Cagr,
                                    res.Summary.MaxDrawdown,
                                    res.Summary.MaxDrawdownDurationMonths,
                                    res.Summary.AnnualizedVolatility,
                                    res.Summary.SharpeRatio,
                                    res.Summary.CalmarRatio,
                                    res.Summary.WorstYearReturn,
                                    res.Summary.WorstYear,
                                    ret2022,
                                    sub00_09,
                                    sub10_19,
                                    sub20_26,
                                    mtumCagr,
                                    mtumMdd,
                                    false));
                            }
                        }
                    }
                }
            }
        }

        // 標記 Pareto Optimal Frontier (不存在另一個組合同時 CAGR 更高 且 MaxDrawdown 更大/更淺)
        var finalList = new List<SweetSpotCandidate>(rawCandidates.Count);
        foreach (var c in rawCandidates)
        {
            bool dominated = rawCandidates.Any(other =>
                other.Code != c.Code &&
                other.MaxDrawdown >= c.MaxDrawdown && // 跌幅更淺或相等（注意 MaxDrawdown 為負數，例如 -0.25 >= -0.30）
                other.Cagr >= c.Cagr &&
                (other.MaxDrawdown > c.MaxDrawdown || other.Cagr > c.Cagr));

            finalList.Add(c with { IsParetoOptimal = !dominated });
        }

        return finalList;
    }

    private static string ShortName(string code) => code switch
    {
        "MOM_SPMO" => "動能SPMO",
        "MOM_MTUM" => "動能MTUM",
        "0050_TWD" => "台灣0050",
        "GLD" => "黃金GLD",
        _ => code
    };

    private static decimal ComputeSubPeriodCagr(IReadOnlyDictionary<int, decimal> annualRets, int startYr, int endYr)
    {
        decimal prod = 1m;
        int count = 0;
        for (int y = startYr; y <= endYr; y++)
        {
            prod *= (1m + annualRets[y]);
            count++;
        }
        return (decimal)(Math.Pow((double)prod, 1.0 / count) - 1.0);
    }

    /// <summary>
    /// 匯出前端網站所需之完整真實歷史資料與效率前緣尋優資料集（JS 模組 / JSON，零硬編碼假資料）
    /// </summary>
    public static void ExportWebDatasetJs(
        string jsFilePath,
        AssetUniverse universe,
        IReadOnlyList<StrategyBacktestResult> matrixResults,
        IReadOnlyList<SweetSpotCandidate> gridCandidates)
    {
        string[] assetKeys = ["SPY", "SPYG", "QQQ", "IWM", "0050_TWD", "0050_USD", "TW_USD", "VT", "SPLV", "MOM_SPMO", "MOM_MTUM", "MOM_SECTOR", "GLD", "PDBC", "SHY", "IEF", "TLT", "AGG"];

        var periods = universe.Periods.Select(p => p.ToString()).ToArray();
        var spyPrice = universe.Periods.Select(p => Math.Round(universe.SpyPriceTracker[p].MonthEndClose, 4)).ToArray();
        var spyAth = universe.Periods.Select(p => Math.Round(universe.SpyPriceTracker[p].MonthEndAth, 4)).ToArray();
        var spyDd = universe.Periods.Select(p => Math.Round(universe.SpyPriceTracker[p].MonthEndDrawdown, 6)).ToArray();
        var spyDailyDd = universe.Periods.Select(p => Math.Round(universe.SpyPriceTracker[p].DailyWorstDrawdownInMonth, 6)).ToArray();

        var returnsByAsset = new Dictionary<string, decimal[]>();
        var sourcesByAsset = new Dictionary<string, string[]>();
        foreach (string k in assetKeys)
        {
            returnsByAsset[k] = universe.Periods.Select(p => Math.Round(universe.Assets[k][p].TotalReturn, 6)).ToArray();
            sourcesByAsset[k] = universe.Periods.Select(p => universe.Assets[k][p].SourceTag).ToArray();
        }

        var paretoList = gridCandidates
            .Where(c => c.IsParetoOptimal)
            .OrderByDescending(c => c.MaxDrawdown) // 由最淺跌幅排到最深跌幅
            .Select(c => new
            {
                code = c.Code,
                label = c.Label,
                weights = c.Weights,
                dipMode = (int)c.DipMode,
                cagr = Math.Round(c.Cagr * 100m, 2),
                mdd = Math.Round(c.MaxDrawdown * 100m, 2),
                mddMonths = c.MddDurationMonths,
                vol = Math.Round(c.AnnualVol * 100m, 2),
                sharpe = Math.Round(c.Sharpe, 2),
                calmar = Math.Round(c.Calmar, 2),
                worstYear = c.WorstYear,
                worstYearRet = Math.Round(c.WorstYearReturn * 100m, 2),
                ret2022 = Math.Round(c.Return2022 * 100m, 2),
                sub00_09 = Math.Round(c.SubCagr2000_2009 * 100m, 2),
                sub10_19 = Math.Round(c.SubCagr2010_2019 * 100m, 2),
                sub20_26 = Math.Round(c.SubCagr2020_2026 * 100m, 2),
                mtumCagr = Math.Round(c.CrossCheckMtumCagr * 100m, 2),
                mtumMdd = Math.Round(c.CrossCheckMtumMdd * 100m, 2)
            })
            .ToList();

        // 取樣非 Pareto 的雲團點（供繪製完整效率前緣散佈雲團圖）
        var cloudSample = gridCandidates
            .Where(c => !c.IsParetoOptimal)
            .Where((_, idx) => idx % 2 == 0)
            .Select(c => new
            {
                label = c.Label,
                weights = c.Weights,
                dipMode = (int)c.DipMode,
                cagr = Math.Round(c.Cagr * 100m, 2),
                mdd = Math.Round(c.MaxDrawdown * 100m, 2),
                calmar = Math.Round(c.Calmar, 2)
            })
            .ToList();

        var matrixSummary = matrixResults.Select(r => new
        {
            id = r.Summary.StrategyId,
            category = r.Summary.Category,
            name = r.Summary.StrategyName,
            weights = r.Config.TargetWeights,
            dipMode = (int)r.Config.DipMode,
            annualRebalance = r.Config.AnnualRebalance,
            threshold = Math.Round(r.Config.TriggerDrawdownThreshold * 100m, 1),
            dailyTrigger = r.Config.UseDailyDrawdownForTrigger,
            multiple = Math.Round(r.Summary.TotalReturnMultiple, 2),
            cagr = Math.Round(r.Summary.Cagr * 100m, 2),
            mdd = Math.Round(r.Summary.MaxDrawdown * 100m, 2),
            mddPeak = r.Summary.MaxDrawdownPeak.ToString(),
            mddTrough = r.Summary.MaxDrawdownTrough.ToString(),
            mddRecovery = r.Summary.MaxDrawdownRecovery?.ToString() ?? "未復甦",
            mddMonths = r.Summary.MaxDrawdownDurationMonths,
            vol = Math.Round(r.Summary.AnnualizedVolatility * 100m, 2),
            sharpe = Math.Round(r.Summary.SharpeRatio, 2),
            calmar = Math.Round(r.Summary.CalmarRatio, 2),
            bestYear = r.Summary.BestYear,
            bestYearRet = Math.Round(r.Summary.BestYearReturn * 100m, 2),
            worstYear = r.Summary.WorstYear,
            worstYearRet = Math.Round(r.Summary.WorstYearReturn * 100m, 2)
        }).ToList();

        var payload = new
        {
            generatedAt = "2026-12-14",
            startPeriod = "2000-01",
            endPeriod = "2026-12",
            totalMonths = periods.Length,
            periods,
            spyTracker = new
            {
                close = spyPrice,
                ath = spyAth,
                monthDd = spyDd,
                dailyWorstDd = spyDailyDd
            },
            returns = returnsByAsset,
            sources = sourcesByAsset,
            paretoFrontier = paretoList,
            frontierCloud = cloudSample,
            matrixBenchmarks = matrixSummary
        };

        string json = JsonSerializer.Serialize(payload, new JsonSerializerOptions
        {
            WriteIndented = false
        });

        Directory.CreateDirectory(Path.GetDirectoryName(jsFilePath)!);
        File.WriteAllText(jsFilePath, $"window.MARKET_DATASET = {json};\n", new UTF8Encoding(false));
    }
}
