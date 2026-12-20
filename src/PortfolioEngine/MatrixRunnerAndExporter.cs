#nullable enable
using System.Globalization;
using System.Text;

namespace PortfolioEngine;

/// <summary>
/// 建立全矩陣回測配置清單並匯出所有年月實際數值 CSV 報表
/// </summary>
public static class MatrixRunnerAndExporter
{
    public static List<StrategyConfig> BuildAllConfigs()
    {
        var list = new List<StrategyConfig>();

        // 一、單一標的基準 (100% Buy & Hold)
        var singles = new (string Id, string Code, string Name)[]
        {
            ("B01_SPY", "SPY", "100% SPY (標普500基準)"),
            ("B02_SPYG", "SPYG", "100% SPYG (標普500成長)"),
            ("B03_QQQ", "QQQ", "100% QQQ (那斯達克100)"),
            ("B04_0050_TWD", "0050_TWD", "100% 台灣0050 (新台幣原幣含息)"),
            ("B05_TW_USD", "TW_USD", "100% 台灣大型股EWT (美元含息對照)"),
            ("B06_SPLV", "SPLV", "100% SPLV (標普500低波動)"),
            ("B07_MOM_SPMO", "MOM_SPMO", "100% 動能因子 (SPMO標普500動能體系)"),
            ("B08_MOM_MTUM", "MOM_MTUM", "100% 動能因子 (MTUM美國動能體系)"),
            ("B09_MOM_SECTOR", "MOM_SECTOR", "100% 標普九大板塊12-1動能輪動"),
            ("B10_SHY", "SHY", "100% SHY (美國1-3年短債)"),
            ("B11_IEF", "IEF", "100% IEF (美國7-10年中長債)"),
            ("B12_GLD", "GLD", "100% GLD (實體黃金ETF)"),
            ("B13_IWM", "IWM", "100% IWM (美國小型股羅素2000)"),
            ("B14_PDBC", "PDBC", "100% PDBC (多元化大宗商品期貨)"),
            ("B15_TLT", "TLT", "100% TLT (美國20+年長期公債)"),
            ("B16_AGG", "AGG", "100% AGG (美國綜合債券總報酬)")
        };

        foreach (var s in singles)
        {
            list.Add(new StrategyConfig(
                s.Id,
                s.Name,
                "1_單一標的基準",
                new Dictionary<string, decimal> { [s.Code] = 1.0m },
                AnnualRebalance: false,
                DipMode: DipSwitchMode.None));
        }

        // 二、傳統 80/20 與台美雙核心對照組
        list.Add(new StrategyConfig(
            "C01_80SPY_20SHY_NoDip",
            "80% SPY + 20% SHY | 常態再平衡(無抄底)",
            "2_傳統80/20與台美對照",
            new Dictionary<string, decimal> { ["SPY"] = 0.80m, ["SHY"] = 0.20m },
            AnnualRebalance: true,
            DipMode: DipSwitchMode.None));

        list.Add(new StrategyConfig(
            "C02_80SPY_20SHY_DipQQQ",
            "80% SPY + 20% SHY | 跌破38%出20%短債買QQQ",
            "2_傳統80/20與台美對照",
            new Dictionary<string, decimal> { ["SPY"] = 0.80m, ["SHY"] = 0.20m },
            AnnualRebalance: true,
            DipMode: DipSwitchMode.SellShortBondOnly));

        list.Add(new StrategyConfig(
            "C03_40SPY_40TW0050_20SHY_NoDip",
            "40% SPY + 40% 台灣0050 + 20% SHY | 常態再平衡(無抄底)",
            "2_傳統80/20與台美對照",
            new Dictionary<string, decimal> { ["SPY"] = 0.40m, ["0050_TWD"] = 0.40m, ["SHY"] = 0.20m },
            AnnualRebalance: true,
            DipMode: DipSwitchMode.None));

        list.Add(new StrategyConfig(
            "C04_40SPY_40TW0050_20SHY_DipQQQ",
            "40% SPY + 40% 台灣0050 + 20% SHY | 跌破38%出20%短債買QQQ",
            "2_傳統80/20與台美對照",
            new Dictionary<string, decimal> { ["SPY"] = 0.40m, ["0050_TWD"] = 0.40m, ["SHY"] = 0.20m },
            AnnualRebalance: true,
            DipMode: DipSwitchMode.SellShortBondOnly));

        // 三、核心 40 / 40 / 20 矩陣大對比 (5 組股票引擎 × 5 種債券切分與抄底規則 = 25 組)
        var equityCores = new (string Prefix, string Label, string AssetA, string AssetB)[]
        {
            ("M1_SPY_SPLV", "40% SPY + 40% 低波SPLV", "SPY", "SPLV"),
            ("M2_SPYG_SPLV", "40% 成長SPYG + 40% 低波SPLV", "SPYG", "SPLV"),
            ("M3_SPMO_SPLV", "40% 動能SPMO + 40% 低波SPLV", "MOM_SPMO", "SPLV"),
            ("M4_MTUM_SPLV", "40% 動能MTUM + 40% 低波SPLV", "MOM_MTUM", "SPLV"),
            ("M5_SPY_SPMO", "40% SPY + 40% 動能SPMO", "SPY", "MOM_SPMO")
        };

        foreach (var eq in equityCores)
        {
            string cat = $"3_核心矩陣_{eq.Prefix}";

            // v1: 20% SHY 無抄底
            list.Add(new StrategyConfig(
                $"{eq.Prefix}_20SHY_NoDip",
                $"{eq.Label} + 20% SHY | 常態再平衡(無抄底)",
                cat,
                new Dictionary<string, decimal> { [eq.AssetA] = 0.40m, [eq.AssetB] = 0.40m, ["SHY"] = 0.20m },
                AnnualRebalance: true,
                DipMode: DipSwitchMode.None));

            // v2: 20% SHY 跌破38% 全出20%短債 分3次買QQQ
            list.Add(new StrategyConfig(
                $"{eq.Prefix}_20SHY_Dip20",
                $"{eq.Label} + 20% SHY | ★跌破38%出20%短債分3次買QQQ",
                cat,
                new Dictionary<string, decimal> { [eq.AssetA] = 0.40m, [eq.AssetB] = 0.40m, ["SHY"] = 0.20m },
                AnnualRebalance: true,
                DipMode: DipSwitchMode.SellShortBondOnly));

            // v3: 10% SHY + 10% IEF 無抄底
            list.Add(new StrategyConfig(
                $"{eq.Prefix}_10SHY10IEF_NoDip",
                $"{eq.Label} + 10%SHY+10%IEF | 常態再平衡(無抄底)",
                cat,
                new Dictionary<string, decimal> { [eq.AssetA] = 0.40m, [eq.AssetB] = 0.40m, ["SHY"] = 0.10m, ["IEF"] = 0.10m },
                AnnualRebalance: true,
                DipMode: DipSwitchMode.None));

            // v4: 10% SHY + 10% IEF 跌破38% 僅出10%短債買QQQ (保留10% IEF)
            list.Add(new StrategyConfig(
                $"{eq.Prefix}_10SHY10IEF_Dip10SHY",
                $"{eq.Label} + 10%SHY+10%IEF | ★跌破38%僅出10%短債買QQQ(留IEF)",
                cat,
                new Dictionary<string, decimal> { [eq.AssetA] = 0.40m, [eq.AssetB] = 0.40m, ["SHY"] = 0.10m, ["IEF"] = 0.10m },
                AnnualRebalance: true,
                DipMode: DipSwitchMode.SellShortBondOnly));

            // v5: 10% SHY + 10% IEF 跌破38% 全出20%債券(SHY+IEF)買QQQ
            list.Add(new StrategyConfig(
                $"{eq.Prefix}_10SHY10IEF_DipAll20",
                $"{eq.Label} + 10%SHY+10%IEF | ★跌破38%全出20%債(SHY+IEF)買QQQ",
                cat,
                new Dictionary<string, decimal> { [eq.AssetA] = 0.40m, [eq.AssetB] = 0.40m, ["SHY"] = 0.10m, ["IEF"] = 0.10m },
                AnnualRebalance: true,
                DipMode: DipSwitchMode.SellAllBonds));
        }

        // 四、敏感度與實戰細節驗證組 (以主力 M3 動能SPMO+低波SPLV 與 M2 成長SPYG+低波SPLV 為代表)
        list.Add(new StrategyConfig(
            "S01_M3_20SHY_DailyTrigger38",
            "40% 動能SPMO + 40% 低波SPLV + 20% SHY | 日線盤中達-38%即觸發(2008-10)",
            "4_敏感度與實戰驗證",
            new Dictionary<string, decimal> { ["MOM_SPMO"] = 0.40m, ["SPLV"] = 0.40m, ["SHY"] = 0.20m },
            AnnualRebalance: true,
            DipMode: DipSwitchMode.SellShortBondOnly,
            TriggerDrawdownThreshold: -0.38m,
            UseDailyDrawdownForTrigger: true));

        list.Add(new StrategyConfig(
            "S02_M3_20SHY_NoAnnualRebal_Dip20",
            "40% 動能SPMO + 40% 低波SPLV + 20% SHY | 平時不自動再平衡+跌破38%買QQQ",
            "4_敏感度與實戰驗證",
            new Dictionary<string, decimal> { ["MOM_SPMO"] = 0.40m, ["SPLV"] = 0.40m, ["SHY"] = 0.20m },
            AnnualRebalance: false,
            DipMode: DipSwitchMode.SellShortBondOnly));

        list.Add(new StrategyConfig(
            "S03_M3_20SHY_Trigger25",
            "40% 動能SPMO + 40% 低波SPLV + 20% SHY | 改跌破-25%觸發(涵蓋2022熊市)",
            "4_敏感度與實戰驗證",
            new Dictionary<string, decimal> { ["MOM_SPMO"] = 0.40m, ["SPLV"] = 0.40m, ["SHY"] = 0.20m },
            AnnualRebalance: true,
            DipMode: DipSwitchMode.SellShortBondOnly,
            TriggerDrawdownThreshold: -0.25m,
            UseDailyDrawdownForTrigger: true));

        list.Add(new StrategyConfig(
            "S04_M3_20SHY_Trigger33_Daily",
            "40% 動能SPMO + 40% 低波SPLV + 20% SHY | 改日線跌破-33%觸發(涵蓋2020疫情)",
            "4_敏感度與實戰驗證",
            new Dictionary<string, decimal> { ["MOM_SPMO"] = 0.40m, ["SPLV"] = 0.40m, ["SHY"] = 0.20m },
            AnnualRebalance: true,
            DipMode: DipSwitchMode.SellShortBondOnly,
            TriggerDrawdownThreshold: -0.33m,
            UseDailyDrawdownForTrigger: true));

        list.Add(new StrategyConfig(
            "S05_SectorMom_SPLV_20SHY_Dip20",
            "40% 標普板塊動能 + 40% 低波SPLV + 20% SHY | ★跌破38%出20%短債買QQQ",
            "4_敏感度與實戰驗證",
            new Dictionary<string, decimal> { ["MOM_SECTOR"] = 0.40m, ["SPLV"] = 0.40m, ["SHY"] = 0.20m },
            AnnualRebalance: true,
            DipMode: DipSwitchMode.SellShortBondOnly));

        // 五、黃金避險與股債金配置組 (GLD 5%~25%)
        list.Add(new StrategyConfig(
            "G01_Permanent_25each_NoDip",
            "25% SPY + 25% GLD + 25% SHY + 25% IEF | 經典永久組合改良(無抄底)",
            "5_黃金避險與全天候",
            new Dictionary<string, decimal> { ["SPY"] = 0.25m, ["GLD"] = 0.25m, ["SHY"] = 0.25m, ["IEF"] = 0.25m },
            AnnualRebalance: true,
            DipMode: DipSwitchMode.None));

        list.Add(new StrategyConfig(
            "G02_35SPY_40SPLV_5GLD_20SHY_NoDip",
            "35% SPY + 40% 低波SPLV + 5% 黃金GLD + 20% SHY | 常態再平衡(無抄底)",
            "5_黃金避險與全天候",
            new Dictionary<string, decimal> { ["SPY"] = 0.35m, ["SPLV"] = 0.40m, ["GLD"] = 0.05m, ["SHY"] = 0.20m },
            AnnualRebalance: true,
            DipMode: DipSwitchMode.None));

        list.Add(new StrategyConfig(
            "G03_35SPY_40SPLV_5GLD_20SHY_Dip20",
            "35% SPY + 40% 低波SPLV + 5% 黃金GLD + 20% SHY | ★破38%出短債買QQQ(留黃金)",
            "5_黃金避險與全天候",
            new Dictionary<string, decimal> { ["SPY"] = 0.35m, ["SPLV"] = 0.40m, ["GLD"] = 0.05m, ["SHY"] = 0.20m },
            AnnualRebalance: true,
            DipMode: DipSwitchMode.SellShortBondOnly));

        list.Add(new StrategyConfig(
            "G04_35SPMO_20SPLV_5GLD_20SHY_20IEF_DipAll",
            "35% 動能SPMO + 20% 低波SPLV + 5% 黃金GLD + 20%SHY+20%IEF | ★破38%出債買QQQ",
            "5_黃金避險與全天候",
            new Dictionary<string, decimal> { ["MOM_SPMO"] = 0.35m, ["SPLV"] = 0.20m, ["GLD"] = 0.05m, ["SHY"] = 0.20m, ["IEF"] = 0.20m },
            AnnualRebalance: true,
            DipMode: DipSwitchMode.SellAllBonds));

        list.Add(new StrategyConfig(
            "G05_25SPMO_25SPLV_10GLD_20SHY_20IEF_DipAll",
            "25% 動能SPMO + 25% 低波SPLV + 10% 黃金GLD + 20%SHY+20%IEF | ★破38%出債買QQQ",
            "5_黃金避險與全天候",
            new Dictionary<string, decimal> { ["MOM_SPMO"] = 0.25m, ["SPLV"] = 0.25m, ["GLD"] = 0.10m, ["SHY"] = 0.20m, ["IEF"] = 0.20m },
            AnnualRebalance: true,
            DipMode: DipSwitchMode.SellAllBonds));

        list.Add(new StrategyConfig(
            "G06_15SPY_25_0050_5GLD_25SHY_30IEF_DipAll",
            "15% SPY + 25% 0050(USD) + 5% 黃金GLD + 25%SHY+30%IEF | ★零模型5%金破38%出債買QQQ",
            "5_黃金避險與全天候",
            new Dictionary<string, decimal> { ["SPY"] = 0.15m, ["0050_USD"] = 0.25m, ["GLD"] = 0.05m, ["SHY"] = 0.25m, ["IEF"] = 0.30m },
            AnnualRebalance: true,
            DipMode: DipSwitchMode.SellAllBonds));

        return list;
    }

    public static void ExportAllCsvs(
        string outDir,
        AssetUniverse universe,
        IReadOnlyList<StrategyBacktestResult> results)
    {
        Directory.CreateDirectory(outDir);
        var utf8Bom = new UTF8Encoding(encoderShouldEmitUTF8Identifier: true);

        string[] assetOrder =
        [
            "SPY", "SPYG", "QQQ", "IWM", "0050_TWD", "TW_USD", "SPLV", "MOM_SPMO", "MOM_MTUM", "MOM_SECTOR", "GLD", "PDBC", "SHY", "IEF", "TLT", "AGG"
        ];

        // 1. 匯出 2000-01 ~ 2026-12 共 324 個月之所有標的實際月度報酬率與 SPY 前高跌幅 CSV
        var sbMonthly = new StringBuilder();
        sbMonthly.Append("YearMonth,Year,Month,SPY_ClosePrice,SPY_MonthEnd_ATH,SPY_DrawdownFromATH_Pct,SPY_DailyWorstDD_Pct");
        foreach (string a in assetOrder)
            sbMonthly.Append($",{a}_Return_Pct,{a}_Source");
        sbMonthly.AppendLine();

        foreach (var ym in universe.Periods)
        {
            var spyPt = universe.SpyPriceTracker[ym];
            sbMonthly.Append(string.Create(CultureInfo.InvariantCulture,
                $"{ym},{ym.Year},{ym.Month},{spyPt.MonthEndClose:F4},{spyPt.MonthEndAth:F4},{spyPt.MonthEndDrawdown * 100m:F4},{spyPt.DailyWorstDrawdownInMonth * 100m:F4}"));

            foreach (string a in assetOrder)
            {
                var pt = universe.Assets[a][ym];
                sbMonthly.Append(string.Create(CultureInfo.InvariantCulture, $",{pt.TotalReturn * 100m:F4},{pt.SourceTag}"));
            }
            sbMonthly.AppendLine();
        }
        File.WriteAllText(Path.Combine(outDir, "monthly_asset_returns_2000_2026.csv"), sbMonthly.ToString(), utf8Bom);

        // 2. 匯出 2000 ~ 2026 共 27 個年度之所有標的年度含息報酬率 CSV
        var sbAnnualAssets = new StringBuilder();
        sbAnnualAssets.Append("Year");
        foreach (string a in assetOrder)
            sbAnnualAssets.Append($",{a}_AnnualReturn_Pct");
        sbAnnualAssets.AppendLine();

        foreach (var yrGrp in universe.Periods.GroupBy(p => p.Year).OrderBy(g => g.Key))
        {
            sbAnnualAssets.Append(yrGrp.Key.ToString(CultureInfo.InvariantCulture));
            foreach (string a in assetOrder)
            {
                decimal prod = 1m;
                foreach (var ym in yrGrp)
                    prod *= (1m + universe.GetReturn(a, ym));
                decimal annRetPct = (prod - 1m) * 100m;
                sbAnnualAssets.Append(string.Create(CultureInfo.InvariantCulture, $",{annRetPct:F2}"));
            }
            sbAnnualAssets.AppendLine();
        }
        File.WriteAllText(Path.Combine(outDir, "annual_asset_returns_2000_2026.csv"), sbAnnualAssets.ToString(), utf8Bom);

        // 2B. 計算並匯出 2000 ~ 2026 共 27 個年度之所有標的年度內最大跌幅 (Intra-Year MDD) CSV
        var assetAnnualMdds = new Dictionary<string, Dictionary<int, decimal>>();
        foreach (string a in assetOrder)
        {
            var mddByYr = new Dictionary<int, decimal>();
            decimal cumEq = 1m;
            foreach (var yrGrp in universe.Periods.GroupBy(p => p.Year).OrderBy(g => g.Key))
            {
                decimal yrPeak = cumEq;
                decimal yrMdd = 0m;
                foreach (var ym in yrGrp)
                {
                    cumEq *= (1m + universe.GetReturn(a, ym));
                    if (cumEq > yrPeak) yrPeak = cumEq;
                    decimal dd = yrPeak > 0m ? (cumEq / yrPeak) - 1m : 0m;
                    if (dd < yrMdd) yrMdd = dd;
                }
                mddByYr[yrGrp.Key] = yrMdd;
            }
            assetAnnualMdds[a] = mddByYr;
        }

        var sbAnnualAssetMdd = new StringBuilder();
        sbAnnualAssetMdd.Append("Year");
        foreach (string a in assetOrder)
            sbAnnualAssetMdd.Append($",{a}_IntraYear_MDD_Pct");
        sbAnnualAssetMdd.AppendLine();
        foreach (var yrGrp in universe.Periods.GroupBy(p => p.Year).OrderBy(g => g.Key))
        {
            sbAnnualAssetMdd.Append(yrGrp.Key.ToString(CultureInfo.InvariantCulture));
            foreach (string a in assetOrder)
                sbAnnualAssetMdd.Append(string.Create(CultureInfo.InvariantCulture, $",{assetAnnualMdds[a][yrGrp.Key] * 100m:F2}"));
            sbAnnualAssetMdd.AppendLine();
        }
        File.WriteAllText(Path.Combine(outDir, "annual_asset_mdd_2000_2026.csv"), sbAnnualAssetMdd.ToString(), utf8Bom);

        // 3. 匯出全矩陣策略績效大對比 CSV
        var sbMatrix = new StringBuilder();
        sbMatrix.AppendLine("StrategyId,Category,StrategyName,InitialCapital,FinalCapital,TotalMultiple,CAGR_Pct,MaxDrawdown_Pct,MDD_Peak,MDD_Trough,MDD_Recovery,MDD_Duration_Months,AnnualVolatility_Pct,SharpeRatio,CalmarRatio,BestYear,BestYear_Pct,WorstYear,WorstYear_Pct,DipTriggerCount,TriggerEvents");
        foreach (var r in results)
        {
            var s = r.Summary;
            string safeName = $"\"{s.StrategyName.Replace("\"", "\"\"")}\"";
            string safeLog = $"\"{s.TriggerLog.Replace("\"", "\"\"")}\"";
            string recStr = s.MaxDrawdownRecovery?.ToString() ?? "尚未完全復甦";
            sbMatrix.AppendLine(string.Create(CultureInfo.InvariantCulture,
                $"{s.StrategyId},{s.Category},{safeName},{s.InitialCapital:F0},{s.FinalCapital:F2},{s.TotalReturnMultiple:F4},{s.Cagr * 100m:F2},{s.MaxDrawdown * 100m:F2},{s.MaxDrawdownPeak},{s.MaxDrawdownTrough},{recStr},{s.MaxDrawdownDurationMonths},{s.AnnualizedVolatility * 100m:F2},{s.SharpeRatio:F2},{s.CalmarRatio:F2},{s.BestYear},{s.BestYearReturn * 100m:F2},{s.WorstYear},{s.WorstYearReturn * 100m:F2},{s.TriggerCount},{safeLog}"));
        }
        File.WriteAllText(Path.Combine(outDir, "strategy_matrix_comparison_2000_2026.csv"), sbMatrix.ToString(), utf8Bom);

        // 4. 匯出所有策略逐年報酬率對比 CSV
        var sbStratAnnual = new StringBuilder();
        sbStratAnnual.Append("Year");
        foreach (var r in results)
            sbStratAnnual.Append($",{r.Summary.StrategyId}");
        sbStratAnnual.AppendLine();

        for (int yr = 2000; yr <= 2026; yr++)
        {
            sbStratAnnual.Append(yr.ToString(CultureInfo.InvariantCulture));
            foreach (var r in results)
            {
                decimal retPct = r.AnnualReturns[yr] * 100m;
                sbStratAnnual.Append(string.Create(CultureInfo.InvariantCulture, $",{retPct:F2}"));
            }
            sbStratAnnual.AppendLine();
        }
        File.WriteAllText(Path.Combine(outDir, "strategy_annual_returns_2000_2026.csv"), sbStratAnnual.ToString(), utf8Bom);

        // 4B. 匯出所有策略逐年年度內最大跌幅 (Intra-Year MDD) 對比 CSV
        var sbStratAnnualMdd = new StringBuilder();
        sbStratAnnualMdd.Append("Year");
        foreach (var r in results)
            sbStratAnnualMdd.Append($",{r.Summary.StrategyId}");
        sbStratAnnualMdd.AppendLine();

        for (int yr = 2000; yr <= 2026; yr++)
        {
            sbStratAnnualMdd.Append(yr.ToString(CultureInfo.InvariantCulture));
            foreach (var r in results)
            {
                decimal mddPct = r.AnnualMaxDrawdowns[yr] * 100m;
                sbStratAnnualMdd.Append(string.Create(CultureInfo.InvariantCulture, $",{mddPct:F2}"));
            }
            sbStratAnnualMdd.AppendLine();
        }
        File.WriteAllText(Path.Combine(outDir, "strategy_annual_mdd_2000_2026.csv"), sbStratAnnualMdd.ToString(), utf8Bom);

        // 5. 匯出重點策略逐月資產淨值與回撤曲線 CSV（含抄底事件紀錄）
        var sbEquity = new StringBuilder();
        sbEquity.Append("YearMonth");
        foreach (var r in results)
            sbEquity.Append($",{r.Summary.StrategyId}_Equity,{r.Summary.StrategyId}_DD_Pct");
        sbEquity.AppendLine();

        for (int i = 0; i < universe.Periods.Count; i++)
        {
            sbEquity.Append(universe.Periods[i].ToString());
            foreach (var r in results)
            {
                var snap = r.MonthlySeries[i];
                sbEquity.Append(string.Create(CultureInfo.InvariantCulture, $",{snap.EndEquity:F2},{snap.Drawdown * 100m:F2}"));
            }
            sbEquity.AppendLine();
        }
        File.WriteAllText(Path.Combine(outDir, "strategy_monthly_equity_curves_2000_2026.csv"), sbEquity.ToString(), utf8Bom);

        // 6. 匯出可直接於編輯器閱讀之 2000~2026 完整年度與 324 個月實際數值 Markdown 查閱手冊
        var sbMd = new StringBuilder();
        sbMd.AppendLine("# 2000–2026 各標的「年度」與「月度」實際含息報酬率完整數值手冊");
        sbMd.AppendLine();
        sbMd.AppendLine("- **統計區間**：`2000-01` 至 `2026-12`（截至 `2026-12-11` 收盤，共 27 個年度、324 個月份）");
        sbMd.AppendLine("- **計算基準**：全部採用含息總報酬率（Total Return，配息再投入並校正股票分割）；`SPY_Close` 與 `SPY_DD` 為不含息拆股調整後收盤價與距歷史前高累積跌幅（供跨年跌破 `-38%` 抄底公式觸發判定）。");
        sbMd.AppendLine();
        sbMd.AppendLine("## 一、各標的年度含息報酬率總表（2000–2026，單位：%）");
        sbMd.AppendLine();
        sbMd.AppendLine("| 年度 | SPY | SPYG | QQQ | 小型股 IWM | 台灣0050 (TWD) | SPLV (低波) | 動能 (SPMO體系) | 動能 (MTUM體系) | 黃金 GLD | 大宗 PDBC | 短債 SHY | 中長債 IEF | 長債 TLT | 綜債 AGG |");
        sbMd.AppendLine("| :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
        string[] mdCols = ["SPY", "SPYG", "QQQ", "IWM", "0050_TWD", "SPLV", "MOM_SPMO", "MOM_MTUM", "GLD", "PDBC", "SHY", "IEF", "TLT", "AGG"];
        foreach (var yrGrp in universe.Periods.GroupBy(p => p.Year).OrderBy(g => g.Key))
        {
            sbMd.Append($"| **{yrGrp.Key}** |");
            foreach (string a in mdCols)
            {
                decimal prod = 1m;
                foreach (var ym in yrGrp)
                    prod *= (1m + universe.GetReturn(a, ym));
                decimal pct = (prod - 1m) * 100m;
                sbMd.Append(string.Create(CultureInfo.InvariantCulture, $" {pct:+0.00;-0.00;0.00}% |"));
            }
            sbMd.AppendLine();
        }

        sbMd.AppendLine();
        sbMd.AppendLine("## 二、各標的逐年年度內最大跌幅（Intra-Year MDD）總表（2000–2026，單位：%）");
        sbMd.AppendLine();
        sbMd.AppendLine("> 定義：以該年度年初（上年底收盤）淨值為起算基準，追蹤該年度 1～12 月底累積淨值從年內高點回落之最大跌幅（月收盤口徑）。");
        sbMd.AppendLine();
        sbMd.AppendLine("| 年度 | SPY | SPYG | QQQ | 小型股 IWM | 台灣0050 (TWD) | SPLV (低波) | 動能 (SPMO體系) | 動能 (MTUM體系) | 黃金 GLD | 大宗 PDBC | 短債 SHY | 中長債 IEF | 長債 TLT | 綜債 AGG |");
        sbMd.AppendLine("| :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
        foreach (var yrGrp in universe.Periods.GroupBy(p => p.Year).OrderBy(g => g.Key))
        {
            sbMd.Append($"| **{yrGrp.Key}** |");
            foreach (string a in mdCols)
            {
                decimal mddPct = assetAnnualMdds[a][yrGrp.Key] * 100m;
                sbMd.Append(string.Create(CultureInfo.InvariantCulture, $" {mddPct:0.00}% |"));
            }
            sbMd.AppendLine();
        }

        sbMd.AppendLine();
        sbMd.AppendLine("## 三、各標的逐月實際含息報酬率與 SPY 距前高跌幅總表（324 個月完整明細，單位：%）");
        sbMd.AppendLine();
        sbMd.AppendLine("| 年月 | SPY收盤價 | SPY距前高跌幅 | SPY | SPYG | QQQ | 小型股IWM | 台灣0050(TWD) | SPLV(低波) | 動能(SPMO) | 動能(MTUM) | 黃金GLD | 大宗PDBC | 短債SHY | 中長債IEF | 長債TLT | 綜債AGG |");
        sbMd.AppendLine("| :---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
        foreach (var ym in universe.Periods)
        {
            var spyPt = universe.SpyPriceTracker[ym];
            sbMd.Append(string.Create(CultureInfo.InvariantCulture,
                $"| `{ym}` | {spyPt.MonthEndClose:F2} | {spyPt.MonthEndDrawdown * 100m:+0.00;-0.00;0.00}% |"));
            foreach (string a in mdCols)
            {
                decimal pct = universe.GetReturn(a, ym) * 100m;
                sbMd.Append(string.Create(CultureInfo.InvariantCulture, $" {pct:+0.00;-0.00;0.00}% |"));
            }
            sbMd.AppendLine();
        }
        File.WriteAllText(Path.Combine(outDir, "asset_monthly_and_annual_tables_2000_2026.md"), sbMd.ToString(), new UTF8Encoding(false));
    }
}
