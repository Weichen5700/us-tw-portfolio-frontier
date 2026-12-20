#nullable enable
using System.Text;
using System.Text.Json;

namespace PortfolioEngine;

/// <summary>
/// 匯出臺股線（2008-01 至 2026-12 長週期 228 個月 ＆ 2018-06 至 2026-12 全員實盤 103 個月）前端資料集
/// </summary>
public static class TaiwanDatasetExporter
{
    public static void ExportTaiwanDatasetJs(string jsFilePath, string rawDir, AssetUniverse usUniverse)
    {
        var tw0050 = RawDataLoader.LoadTaiwanEtfFromFinMind(Path.Combine(rawDir, "finmind_0050_daily.json"), Path.Combine(rawDir, "finmind_0050_div.json"), new DateOnly(2025, 6, 18), 4m);
        var tw006208 = RawDataLoader.LoadTaiwanEtfFromFinMind(Path.Combine(rawDir, "finmind_006208_daily.json"), Path.Combine(rawDir, "finmind_006208_div.json"));
        var tw0052 = RawDataLoader.LoadTaiwanEtfFromFinMind(Path.Combine(rawDir, "finmind_0052_daily.json"), Path.Combine(rawDir, "finmind_0052_div.json"), new DateOnly(2025, 11, 26), 7m);
        var tw0056 = RawDataLoader.LoadTaiwanEtfFromFinMind(Path.Combine(rawDir, "finmind_0056_daily.json"), Path.Combine(rawDir, "finmind_0056_div.json"));
        var tw00713 = RawDataLoader.LoadTaiwanEtfFromFinMind(Path.Combine(rawDir, "finmind_00713_daily.json"), Path.Combine(rawDir, "finmind_00713_div.json"));
        var tw00733 = RawDataLoader.LoadTaiwanEtfFromFinMind(Path.Combine(rawDir, "finmind_00733_daily.json"), Path.Combine(rawDir, "finmind_00733_div.json"));
        var tw00905 = RawDataLoader.LoadTaiwanEtfFromFinMind(Path.Combine(rawDir, "finmind_00905_daily.json"), Path.Combine(rawDir, "finmind_00905_div.json"));
        var tw00719b = RawDataLoader.LoadTaiwanEtfFromFinMind(Path.Combine(rawDir, "finmind_00719B_daily.json"), Path.Combine(rawDir, "finmind_00719B_div.json"));
        var tw00865b = RawDataLoader.LoadTaiwanEtfFromFinMind(Path.Combine(rawDir, "finmind_00865B_daily.json"), Path.Combine(rawDir, "finmind_00865B_div.json"));
        var tw00697b = RawDataLoader.LoadTaiwanEtfFromFinMind(Path.Combine(rawDir, "finmind_00697B_daily.json"), Path.Combine(rawDir, "finmind_00697B_div.json"));
        var tw00635u = RawDataLoader.LoadTaiwanEtfFromFinMind(Path.Combine(rawDir, "finmind_00635U_daily.json"), Path.Combine(rawDir, "finmind_00635U_div.json"));

        var fxMap = RawDataLoader.LoadCleanUsdTwdFx(Path.Combine(rawDir, "yf_TWDX_1mo.json"));

        // 2008-01 ~ 2026-12 (228 個月：0050、0052、0056 全程實盤；2018-06 起全員 8 檔主力 ETF 100% 掛牌實盤)
        var periods = new List<YearMonthKey>();
        for (var ym = new YearMonthKey(2008, 1); ym <= new YearMonthKey(2026, 12); ym = ym.AddMonths(1))
            periods.Add(ym);

        // 計算美債 SHY 與 IEF 換算成新台幣 TWD 之報酬率（用於 2018-02 / 2017-07 之前銜接 00719B 與 00697B）
        decimal UsdRetToTwd(decimal usdRet, YearMonthKey ym)
        {
            var prevYm = ym.AddMonths(-1);
            if (fxMap.TryGetValue(ym, out decimal fxCurr) && fxMap.TryGetValue(prevYm, out decimal fxPrev) && fxPrev > 0m)
            {
                return ((1m + usdRet) * (fxCurr / fxPrev)) - 1m;
            }
            return usdRet;
        }

        var returns = new Dictionary<string, decimal[]>();
        var liveFlags = new Dictionary<string, bool[]>();

        void AddSeries(string key, Func<YearMonthKey, (decimal Ret, bool IsLive)> resolver)
        {
            var rArr = new decimal[periods.Count];
            var fArr = new bool[periods.Count];
            for (int i = 0; i < periods.Count; i++)
            {
                var (r, live) = resolver(periods[i]);
                rArr[i] = Math.Round(r, 6);
                fArr[i] = live;
            }
            returns[key] = rArr;
            liveFlags[key] = fArr;
        }

        AddSeries("TW_0050", ym => (tw0050.Returns[ym], true));
        AddSeries("TW_006208", ym => tw006208.Returns.TryGetValue(ym, out var r) ? (r, true) : (tw0050.Returns[ym], false));
        AddSeries("TW_0052", ym => (tw0052.Returns[ym], true));
        AddSeries("TW_0056", ym => (tw0056.Returns[ym], true));
        AddSeries("TW_00713", ym => tw00713.Returns.TryGetValue(ym, out var r) ? (r, true) : (tw0056.Returns[ym], false));
        AddSeries("TW_00733", ym => tw00733.Returns.TryGetValue(ym, out var r) ? (r, true) : (tw0050.Returns[ym], false));
        AddSeries("TW_00905", ym => tw00905.Returns.TryGetValue(ym, out var r) ? (r, true) : (tw0050.Returns[ym], false));
        AddSeries("TW_00719B", ym => tw00719b.Returns.TryGetValue(ym, out var r) ? (r, true) : (UsdRetToTwd(usUniverse.GetReturn("SHY", ym), ym), false));
        AddSeries("TW_00865B", ym => tw00865b.Returns.TryGetValue(ym, out var r) ? (r, true) : (tw00719b.Returns.TryGetValue(ym, out var r719) ? (r719, false) : (UsdRetToTwd(usUniverse.GetReturn("SHY", ym), ym), false)));
        AddSeries("TW_00697B", ym => tw00697b.Returns.TryGetValue(ym, out var r) ? (r, true) : (UsdRetToTwd(usUniverse.GetReturn("IEF", ym), ym), false));
        AddSeries("TW_00635U", ym => tw00635u.Returns.TryGetValue(ym, out var r) ? (r, true) : (UsdRetToTwd(usUniverse.GetReturn("GLD", ym), ym), false));

        // 同步納入同期美股線對照（美元原幣 & 新台幣換算兩種視角）
        AddSeries("US_SPY_USD", ym => (usUniverse.GetReturn("SPY", ym), true));
        AddSeries("US_SPY_TWD", ym => (UsdRetToTwd(usUniverse.GetReturn("SPY", ym), ym), true));
        AddSeries("US_QQQ_USD", ym => (usUniverse.GetReturn("QQQ", ym), true));
        AddSeries("US_SPLV_USD", ym => (usUniverse.GetReturn("SPLV", ym), ym >= new YearMonthKey(2011, 6)));
        AddSeries("US_SPMO_USD", ym => (usUniverse.GetReturn("MOM_SPMO", ym), ym >= new YearMonthKey(2015, 11)));
        AddSeries("US_GLD_USD", ym => (usUniverse.GetReturn("GLD", ym), true));
        AddSeries("US_SHY_USD", ym => (usUniverse.GetReturn("SHY", ym), true));
        AddSeries("US_IEF_USD", ym => (usUniverse.GetReturn("IEF", ym), true));
        AddSeries("US_VT_USD", ym => (usUniverse.GetReturn("VT", ym), ym >= new YearMonthKey(2008, 7)));

        // 計算 0050 與 SPY 各自在 2008-01~2026-12 與 2018-06~2026-12 兩視窗的價格前高跌幅
        var tw0050Close = new decimal[periods.Count];
        var tw0050Ath = new decimal[periods.Count];
        var tw0050Dd = new decimal[periods.Count];
        var spyClose = new decimal[periods.Count];
        var spyAth = new decimal[periods.Count];
        var spyDd = new decimal[periods.Count];

        decimal run0050Ath = 0m;
        decimal runSpyAth = 0m;
        for (int i = 0; i < periods.Count; i++)
        {
            var ym = periods[i];
            decimal p50 = tw0050.SplitAdjPrice[ym];
            if (p50 > run0050Ath) run0050Ath = p50;
            tw0050Close[i] = Math.Round(p50, 4);
            tw0050Ath[i] = Math.Round(run0050Ath, 4);
            tw0050Dd[i] = run0050Ath > 0m ? Math.Round((p50 / run0050Ath) - 1m, 6) : 0m;

            var sPt = usUniverse.SpyPriceTracker[ym];
            if (sPt.MonthEndClose > runSpyAth) runSpyAth = sPt.MonthEndClose;
            spyClose[i] = Math.Round(sPt.MonthEndClose, 4);
            spyAth[i] = Math.Round(runSpyAth, 4);
            spyDd[i] = runSpyAth > 0m ? Math.Round((sPt.MonthEndClose / runSpyAth) - 1m, 6) : 0m;
        }

        var payload = new
        {
            generatedAt = "2026-12-14",
            startPeriod = "2008-01",
            endPeriod = "2026-12",
            fullLiveStartPeriod = "2018-06",
            totalMonths = periods.Count,
            periods = periods.Select(p => p.ToString()).ToArray(),
            returns,
            liveFlags,
            tw0050Tracker = new { close = tw0050Close, ath = tw0050Ath, monthDd = tw0050Dd },
            spyTracker = new { close = spyClose, ath = spyAth, monthDd = spyDd }
        };

        string json = JsonSerializer.Serialize(payload, new JsonSerializerOptions { WriteIndented = false });
        Directory.CreateDirectory(Path.GetDirectoryName(jsFilePath)!);
        File.WriteAllText(jsFilePath, $"window.TAIWAN_DATASET = {json};\n", new UTF8Encoding(false));
    }
}
