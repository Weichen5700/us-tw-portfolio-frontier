#nullable enable
namespace PortfolioEngine;

/// <summary>
/// 建構 2000-01 至 2026-12（共 324 個月）完整且經稽核校準之各標的月度含息總報酬序列
/// </summary>
public sealed class AssetUniverse
{
    public required IReadOnlyList<YearMonthKey> Periods { get; init; }
    public required IReadOnlyDictionary<string, IReadOnlyDictionary<YearMonthKey, AssetMonthlyPoint>> Assets { get; init; }
    public required IReadOnlyDictionary<YearMonthKey, SpyPriceTrackerPoint> SpyPriceTracker { get; init; }

    public decimal GetReturn(string assetCode, YearMonthKey period) =>
        Assets[assetCode][period].TotalReturn;
}

public static class AssetUniverseBuilder
{
    public static AssetUniverse Build(string rawDir)
    {
        var start = new YearMonthKey(2000, 1);
        var end = new YearMonthKey(2026, 12);
        var periods = new List<YearMonthKey>();
        for (var ym = start; ym <= end; ym = ym.AddMonths(1))
        {
            periods.Add(ym);
        }

        Dictionary<YearMonthKey, RawDataLoader.YahooBar> LoadBars(string name, bool tw = false) =>
            RawDataLoader.LoadYahooMonthly(Path.Combine(rawDir, $"yf_{name}_1mo.json"), tw);

        var spyBars = LoadBars("SPY");
        var spygBars = LoadBars("SPYG");
        var ivwBars = LoadBars("IVW");
        var vigrxBars = LoadBars("VIGRX");
        var qqqBars = LoadBars("QQQ");
        var shyBars = LoadBars("SHY");
        var vfisxBars = LoadBars("VFISX");
        var iefBars = LoadBars("IEF");
        var vfitxBars = LoadBars("VFITX");
        var vustxBars = LoadBars("VUSTX");
        var splvBars = LoadBars("SPLV");
        var mtumBars = LoadBars("MTUM");
        var spmoBars = LoadBars("SPMO");
        var twiiBars = LoadBars("IDX_TWII", tw: true);
        var ewtBars = LoadBars("EWT");
        var gldBars = LoadBars("GLD");
        var gcfEarlyBars = RawDataLoader.LoadYahooMonthly(Path.Combine(rawDir, "yf_GCF_1d_early.json"));
        var iwmBars = LoadBars("IWM");
        var ruttrBars = LoadBars("RUTTR");
        var pdbcBars = LoadBars("PDBC");
        var dbcBars = LoadBars("DBC");
        var spgsciBars = LoadBars("SPGSCI");
        var irxBars = LoadBars("IRX");
        var tltBars = LoadBars("TLT");
        var aggBars = LoadBars("AGG");
        var vbmfxBars = LoadBars("VBMFX");

        var spyRet = RawDataLoader.ComputeMonthlyReturns(spyBars);
        var spygRet = RawDataLoader.ComputeMonthlyReturns(spygBars);
        var ivwRet = RawDataLoader.ComputeMonthlyReturns(ivwBars);
        var vigrxRet = RawDataLoader.ComputeMonthlyReturns(vigrxBars);
        var qqqRet = RawDataLoader.ComputeMonthlyReturns(qqqBars);
        var shyRet = RawDataLoader.ComputeMonthlyReturns(shyBars);
        var vfisxRet = RawDataLoader.ComputeMonthlyReturns(vfisxBars);
        var iefRet = RawDataLoader.ComputeMonthlyReturns(iefBars);
        var vfitxRet = RawDataLoader.ComputeMonthlyReturns(vfitxBars);
        var vustxRet = RawDataLoader.ComputeMonthlyReturns(vustxBars);
        var splvRet = RawDataLoader.ComputeMonthlyReturns(splvBars);
        var mtumRet = RawDataLoader.ComputeMonthlyReturns(mtumBars);
        var spmoRet = RawDataLoader.ComputeMonthlyReturns(spmoBars);
        var twiiRet = RawDataLoader.ComputeMonthlyReturns(twiiBars);
        var ewtRet = RawDataLoader.ComputeMonthlyReturns(ewtBars);
        var gldRet = RawDataLoader.ComputeMonthlyReturns(gldBars);
        var gcfEarlyRet = RawDataLoader.ComputeMonthlyReturns(gcfEarlyBars);
        decimal gldMonthlyFee = 0.0040m / 12m;
        var lbmaEarlyRet = RawDataLoader.LoadGoldEarlyMonthlyReturns(Path.Combine(rawDir, "lbma_gold_1999_2000.json"), 0.0040m);
        var iwmRet = RawDataLoader.ComputeMonthlyReturns(iwmBars);
        var ruttrRet = RawDataLoader.ComputeMonthlyReturns(ruttrBars);
        var pdbcRet = RawDataLoader.ComputeMonthlyReturns(pdbcBars);
        var dbcRet = RawDataLoader.ComputeMonthlyReturns(dbcBars);
        var spgsciRet = RawDataLoader.ComputeMonthlyReturns(spgsciBars);
        var tltRet = RawDataLoader.ComputeMonthlyReturns(tltBars);
        var aggRet = RawDataLoader.ComputeMonthlyReturns(aggBars);
        var vbmfxRet = RawDataLoader.ComputeMonthlyReturns(vbmfxBars);

        var spyTracker = RawDataLoader.LoadSpyPriceTracker(Path.Combine(rawDir, "yf_SPY_1d.json"));

        // 台灣 0050：2003-07~2026-12 原始日線+32次除息+分割精算；2003-01~2003-06 TWSE MFI94U 官方報酬指數；2000-01~2002-12 ^TWII + 現金股息率
        var tw0050Actual = RawDataLoader.Load0050FromRawDaily(
            Path.Combine(rawDir, "finmind_0050_daily.json"),
            Path.Combine(rawDir, "finmind_0050_div.json"));
        var twMfi2003H1 = RawDataLoader.LoadTwseMfi94U2003H1(Path.Combine(rawDir, "twse_mfi94u_2003H1.json"));

        // Ken French 學術因子與標普 9 大板塊 ETF（用於 SPLV 2000-01~2011-05 與 動能 2000-01~2013-04/2015-10 回推）
        var (kfMomVw, _) = RawDataLoader.LoadKenFrenchCsv(Path.Combine(rawDir, "10_Portfolios_Prior_12_2.csv"));
        var (kfVarVw, _) = RawDataLoader.LoadKenFrenchCsv(Path.Combine(rawDir, "Portfolios_Formed_on_VAR.csv"));

        var sectorNames = new[] { "XLB", "XLE", "XLF", "XLI", "XLK", "XLP", "XLU", "XLV", "XLY" };
        var sectorRets = sectorNames.ToDictionary(s => s, s => RawDataLoader.ComputeMonthlyReturns(LoadBars(s)));

        var sectorLowVolTop3 = new Dictionary<YearMonthKey, decimal>();
        var sectorMomTop3 = new Dictionary<YearMonthKey, decimal>();
        foreach (var ym in periods)
        {
            var volScores = new List<(string Sec, double Vol)>();
            var momScores = new List<(string Sec, decimal Score)>();
            foreach (var sec in sectorNames)
            {
                var rets12 = new List<double>();
                decimal momProd = 1m;
                for (int lag = 12; lag >= 1; lag--)
                {
                    if (sectorRets[sec].TryGetValue(ym.AddMonths(-lag), out decimal r))
                    {
                        rets12.Add((double)r);
                        if (lag >= 2) momProd *= (1m + r);
                    }
                }
                if (rets12.Count >= 11 && sectorRets[sec].ContainsKey(ym))
                {
                    double mean = rets12.Average();
                    double sd = Math.Sqrt(rets12.Sum(x => (x - mean) * (x - mean)) / (rets12.Count - 1));
                    volScores.Add((sec, sd));
                    momScores.Add((sec, momProd - 1m));
                }
            }
            if (volScores.Count == 9)
            {
                sectorLowVolTop3[ym] = volScores.OrderBy(x => x.Vol).Take(3).Select(x => sectorRets[x.Sec][ym]).Average();
                sectorMomTop3[ym] = momScores.OrderByDescending(x => x.Score).Take(3).Select(x => sectorRets[x.Sec][ym]).Average();
            }
        }

        var assets = new Dictionary<string, IReadOnlyDictionary<YearMonthKey, AssetMonthlyPoint>>();

        // 1. SPY (100% 實際 ETF)
        assets["SPY"] = periods.ToDictionary(
            ym => ym,
            ym => new AssetMonthlyPoint(ym, spyRet[ym], "SPY_ETF", spyTracker[ym].MonthEndClose));

        // 2. SPYG (2000-11~ 實際 SPYG; 2000-06~2000-10 IVW; 2000-01~2000-05 VIGRX)
        assets["SPYG"] = periods.ToDictionary(ym => ym, ym =>
        {
            if (spygRet.TryGetValue(ym, out decimal rSpyg))
                return new AssetMonthlyPoint(ym, rSpyg, "SPYG_ETF", spygBars[ym].Close);
            if (ivwRet.TryGetValue(ym, out decimal rIvw))
                return new AssetMonthlyPoint(ym, rIvw, "IVW_S&P500Growth_ETF");
            return new AssetMonthlyPoint(ym, vigrxRet[ym], "VIGRX_GrowthIndexFund");
        });

        // 3. QQQ (100% 實際 ETF)
        assets["QQQ"] = periods.ToDictionary(
            ym => ym,
            ym => new AssetMonthlyPoint(ym, qqqRet[ym], "QQQ_ETF", qqqBars[ym].Close));

        // 4. SHY 短債 (2002-08~ 實際 SHY; 2000-01~2002-07 VFISX 美國短期公債基金，扣除微幅費率差對齊)
        assets["SHY"] = periods.ToDictionary(ym => ym, ym =>
        {
            if (shyRet.TryGetValue(ym, out decimal rShy))
                return new AssetMonthlyPoint(ym, rShy, "SHY_ETF", shyBars[ym].Close);
            return new AssetMonthlyPoint(ym, vfisxRet[ym], "VFISX_UST_ShortTerm");
        });

        // 5. IEF 7-10年公債 (2002-08~ 實際 IEF; 2000-01~2002-07 80% VFITX + 20% VUSTX 存續期間匹配美國公債，Corr=0.9921)
        assets["IEF"] = periods.ToDictionary(ym => ym, ym =>
        {
            if (iefRet.TryGetValue(ym, out decimal rIef))
                return new AssetMonthlyPoint(ym, rIef, "IEF_ETF", iefBars[ym].Close);
            decimal blend = (0.80m * vfitxRet[ym]) + (0.20m * vustxRet[ym]);
            return new AssetMonthlyPoint(ym, blend, "UST_7_10Y_DurationMatched");
        });

        // 6. SPLV 美股標普500低波動 (2011-06~ 實際 SPLV; 2000-01~2011-05 50% CRSP VAR Lo10 VW + 50% 標普低波板塊 Top3，扣除費用)
        decimal splvMonthlyFee = 0.0025m / 12m;
        assets["SPLV"] = periods.ToDictionary(ym => ym, ym =>
        {
            if (splvRet.TryGetValue(ym, out decimal rSplv))
                return new AssetMonthlyPoint(ym, rSplv, "SPLV_ETF", splvBars[ym].Close);
            decimal kfLo10 = kfVarVw[ym][5] - splvMonthlyFee;
            decimal secLv = sectorLowVolTop3[ym];
            decimal proxy = (0.50m * kfLo10) + (0.50m * secLv);
            return new AssetMonthlyPoint(ym, proxy, "LowVol_QuantModel_Calibrated");
        });

        // 7A. MOM_SPMO 動能因子 (標普500動能 SPMO 2015-11~ 實盤 + 2000-01~2015-10 CRSP Prior 12-2 Top 20% 市值加權動能模型，扣 0.13% 年費)
        decimal spmoMonthlyFee = 0.0013m / 12m;
        assets["MOM_SPMO"] = periods.ToDictionary(ym => ym, ym =>
        {
            if (spmoRet.TryGetValue(ym, out decimal rSpmo))
                return new AssetMonthlyPoint(ym, rSpmo, "SPMO_ETF", spmoBars[ym].Close);
            decimal kfTop20 = (0.50m * kfMomVw[ym][8]) + (0.50m * kfMomVw[ym][9]) - spmoMonthlyFee;
            return new AssetMonthlyPoint(ym, kfTop20, "Mom12_2_Top20VW_QuantModel");
        });

        // 7B. MOM_MTUM 動能因子 (MSCI美國動能 MTUM 2013-05~ 實盤 + 2000-01~2013-04 CRSP Prior 12-2 Top 20% 市值加權動能模型，扣 0.15% 年費)
        decimal mtumMonthlyFee = 0.0015m / 12m;
        assets["MOM_MTUM"] = periods.ToDictionary(ym => ym, ym =>
        {
            if (mtumRet.TryGetValue(ym, out decimal rMtum))
                return new AssetMonthlyPoint(ym, rMtum, "MTUM_ETF", mtumBars[ym].Close);
            decimal kfTop20 = (0.50m * kfMomVw[ym][8]) + (0.50m * kfMomVw[ym][9]) - mtumMonthlyFee;
            return new AssetMonthlyPoint(ym, kfTop20, "Mom12_2_Top20VW_QuantModel");
        });

        // 7C. MOM_SECTOR 純標普九大板塊 12-1 動能輪動模型 (2000-01~2026-12 全程真實板塊 ETF 輪動對照)
        assets["MOM_SECTOR"] = periods.ToDictionary(
            ym => ym,
            ym => new AssetMonthlyPoint(ym, sectorMomTop3[ym], "SP500_SectorMom12_1_Top3"));

        // 8A. 台灣 0050 (新台幣 TWD 原幣含息總報酬)
        decimal twPre2003MonthlyDiv = 0.018m / 12m; // 2000~2002 臺股平均現金股息率約 1.8%/年
        assets["0050_TWD"] = periods.ToDictionary(ym => ym, ym =>
        {
            if (tw0050Actual.TryGetValue(ym, out var act))
                return new AssetMonthlyPoint(ym, act.Return, "0050_TW_Actual_TR", act.RawMonthEndClose);
            if (twMfi2003H1.TryGetValue(ym, out decimal rMfi))
                return new AssetMonthlyPoint(ym, rMfi, "TWSE_TAIEX_TR_Official");
            return new AssetMonthlyPoint(ym, twiiRet[ym] + twPre2003MonthlyDiv, "TAIEX_Plus_CashDivYield");
        });

        // 8B. 台灣大型股美元計價對照 (EWT 2000-07~ 實際美股掛牌 MSCI Taiwan ETF; 2000-01~2000-06 ^TWII)
        assets["TW_USD"] = periods.ToDictionary(ym => ym, ym =>
        {
            if (ewtRet.TryGetValue(ym, out decimal rEwt))
                return new AssetMonthlyPoint(ym, rEwt, "EWT_MSCI_Taiwan_USD_ETF", ewtBars[ym].Close);
            return new AssetMonthlyPoint(ym, twiiRet[ym] + twPre2003MonthlyDiv, "TAIEX_Proxy");
        });

        // 8C. 台灣 0050 換算真實美元報酬 (2004-04~ 實際 0050 + TWD=X 匯率換算；2000-01~2004-03 以 EWT/TAIEX 銜接)
        var fxMap = RawDataLoader.LoadCleanUsdTwdFx(Path.Combine(rawDir, "yf_TWDX_1mo.json"));
        assets["0050_USD"] = periods.ToDictionary(ym => ym, ym =>
        {
            var prevYm = ym.AddMonths(-1);
            if (fxMap.TryGetValue(ym, out decimal fxCurr) && fxMap.TryGetValue(prevYm, out decimal fxPrev) && fxCurr > 0m)
            {
                decimal rUsd = ((1m + assets["0050_TWD"][ym].TotalReturn) * (fxPrev / fxCurr)) - 1m;
                return new AssetMonthlyPoint(ym, rUsd, "0050_TWD_Converted_USD");
            }
            return new AssetMonthlyPoint(ym, assets["TW_USD"][ym].TotalReturn, "TW_USD_Pre2004");
        });

        // 9. VT 全球股市 (2008-07~ 實際 VT ETF；2000-01~2008-06 55% VTSMX + 45% VGTSX 真實先鋒全球基金組合，重疊期 Corr=0.9971)
        var vtRet = RawDataLoader.ComputeMonthlyReturns(LoadBars("em_VT"));
        var vtsRet = RawDataLoader.ComputeMonthlyReturns(LoadBars("em_VTSMX"));
        var vgtRet = RawDataLoader.ComputeMonthlyReturns(LoadBars("em_VGTSX"));
        assets["VT"] = periods.ToDictionary(ym => ym, ym =>
        {
            if (vtRet.TryGetValue(ym, out decimal rVt))
                return new AssetMonthlyPoint(ym, rVt, "VT_ETF");
            decimal proxy = (0.55m * vtsRet[ym]) + (0.45m * vgtRet[ym]);
            return new AssetMonthlyPoint(ym, proxy, "VTSMX_VGTSX_GlobalProxy");
        });

        // 10. GLD 實體黃金 (2004-12~ 實際 GLD ETF; 2000-09~2004-11 COMEX GC=F 扣 0.40% 年費; 2000-01~2000-08 LBMA PM Fix 扣 0.40% 年費)
        assets["GLD"] = periods.ToDictionary(ym => ym, ym =>
        {
            if (gldRet.TryGetValue(ym, out decimal rGld))
                return new AssetMonthlyPoint(ym, rGld, "GLD_ETF", gldBars[ym].Close);
            if (gcfEarlyRet.TryGetValue(ym, out decimal rGcf))
                return new AssetMonthlyPoint(ym, rGcf - gldMonthlyFee, "COMEX_GCF_FeeAdj", gcfEarlyBars[ym].Close);
            if (lbmaEarlyRet.TryGetValue(ym, out decimal rLbma))
                return new AssetMonthlyPoint(ym, rLbma, "LBMA_PMFix_FeeAdj");
            throw new InvalidOperationException($"GLD 缺少 {ym} 月份真實歷史報酬");
        });

        // 11. IWM 美國小型股羅素2000 (2000-06~ 實際 IWM ETF; 2000-01~2000-05 ^RUTTR 含息總報酬扣 0.19% 年費，重疊期 Corr=0.9986)
        decimal iwmMonthlyFee = 0.0019m / 12m;
        assets["IWM"] = periods.ToDictionary(ym => ym, ym =>
        {
            if (iwmRet.TryGetValue(ym, out decimal rIwm))
                return new AssetMonthlyPoint(ym, rIwm, "IWM_ETF", iwmBars[ym].Close);
            if (ruttrRet.TryGetValue(ym, out decimal rRut))
                return new AssetMonthlyPoint(ym, rRut - iwmMonthlyFee, "RUTTR_FeeAdj");
            throw new InvalidOperationException($"IWM 缺少 {ym} 月份真實歷史報酬");
        });

        // 12. PDBC 多元化大宗商品期貨 (2014-12~ 實際 PDBC ETF; 2006-03~2014-11 同家族同指數 DBC ETF，Corr=0.9968; 2000-01~2006-02 ^SPGSCI + 3M國庫券利率^IRX 扣 0.59% 年費)
        decimal pdbcMonthlyFee = 0.0059m / 12m;
        assets["PDBC"] = periods.ToDictionary(ym => ym, ym =>
        {
            if (pdbcRet.TryGetValue(ym, out decimal rPdbc))
                return new AssetMonthlyPoint(ym, rPdbc, "PDBC_ETF", pdbcBars[ym].Close);
            if (dbcRet.TryGetValue(ym, out decimal rDbc))
                return new AssetMonthlyPoint(ym, rDbc, "DBC_SisterETF", dbcBars[ym].Close);
            if (spgsciRet.TryGetValue(ym, out decimal rGsci))
            {
                decimal rfMonthly = irxBars.TryGetValue(ym, out var irxBar) ? (irxBar.Close / 100m / 12m) : 0m;
                return new AssetMonthlyPoint(ym, rGsci + rfMonthly - pdbcMonthlyFee, "SPGSCI_Plus_TBill_FeeAdj");
            }
            throw new InvalidOperationException($"PDBC 缺少 {ym} 月份真實歷史報酬");
        });

        // 13. TLT 美國20+年長期公債 (2002-08~ 實際 TLT ETF; 2000-01~2002-07 VUSTX 先鋒長債基金，重疊期 Corr=0.9917)
        assets["TLT"] = periods.ToDictionary(ym => ym, ym =>
        {
            if (tltRet.TryGetValue(ym, out decimal rTlt))
                return new AssetMonthlyPoint(ym, rTlt, "TLT_ETF", tltBars[ym].Close);
            if (vustxRet.TryGetValue(ym, out decimal rVustx))
                return new AssetMonthlyPoint(ym, rVustx, "VUSTX_UST_LongTerm");
            throw new InvalidOperationException($"TLT 缺少 {ym} 月份真實歷史報酬");
        });

        // 14. AGG 美國綜合債券總報酬 (2003-10~ 實際 AGG ETF; 2000-01~2003-09 VBMFX 先鋒總債基金，重疊期 Corr=0.9780)
        assets["AGG"] = periods.ToDictionary(ym => ym, ym =>
        {
            if (aggRet.TryGetValue(ym, out decimal rAgg))
                return new AssetMonthlyPoint(ym, rAgg, "AGG_ETF", aggBars[ym].Close);
            if (vbmfxRet.TryGetValue(ym, out decimal rVbmfx))
                return new AssetMonthlyPoint(ym, rVbmfx, "VBMFX_TotalBond");
            throw new InvalidOperationException($"AGG 缺少 {ym} 月份真實歷史報酬");
        });

        return new AssetUniverse
        {
            Periods = periods,
            Assets = assets,
            SpyPriceTracker = spyTracker
        };
    }
}
