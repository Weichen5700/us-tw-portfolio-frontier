#nullable enable
using System.Globalization;
using System.Text.Json;

namespace PortfolioEngine;

/// <summary>
/// 原始市場資料載入與清洗模組（支援美東與臺北時區日切轉換、除息分割精算）
/// </summary>
public static class RawDataLoader
{
    private static readonly TimeZoneInfo UsEasternTz = TimeZoneInfo.FindSystemTimeZoneById("Eastern Standard Time");
    private static readonly TimeZoneInfo TaipeiTz = TimeZoneInfo.FindSystemTimeZoneById("Taipei Standard Time");

    public sealed record YahooBar(YearMonthKey Period, DateOnly LocalDate, decimal Close, decimal AdjClose);

    /// <summary>
    /// 載入 Yahoo Finance 月線或日線 JSON，並依據交易所時區對齊年月（自動合併同月最新快照）
    /// </summary>
    public static Dictionary<YearMonthKey, YahooBar> LoadYahooMonthly(string jsonPath, bool isTaiwanMarket = false)
    {
        using var doc = JsonDocument.Parse(File.ReadAllText(jsonPath));
        var result = doc.RootElement.GetProperty("chart").GetProperty("result")[0];
        var timestamps = result.GetProperty("timestamp");
        var closes = result.GetProperty("indicators").GetProperty("quote")[0].GetProperty("close");
        var adjCloses = result.GetProperty("indicators").GetProperty("adjclose")[0].GetProperty("adjclose");

        var tz = isTaiwanMarket ? TaipeiTz : UsEasternTz;
        var map = new Dictionary<YearMonthKey, YahooBar>();

        int len = timestamps.GetArrayLength();
        for (int i = 0; i < len; i++)
        {
            if (closes[i].ValueKind == JsonValueKind.Null || adjCloses[i].ValueKind == JsonValueKind.Null)
                continue;

            long unixSec = timestamps[i].GetInt64();
            var utcDto = DateTimeOffset.FromUnixTimeSeconds(unixSec);
            var localDto = TimeZoneInfo.ConvertTime(utcDto, tz);
            var ym = new YearMonthKey(localDto.Year, localDto.Month);
            var localDate = DateOnly.FromDateTime(localDto.DateTime);

            decimal closeVal = decimal.Parse(closes[i].GetDouble().ToString("G17", CultureInfo.InvariantCulture), CultureInfo.InvariantCulture);
            decimal adjVal = decimal.Parse(adjCloses[i].GetDouble().ToString("G17", CultureInfo.InvariantCulture), CultureInfo.InvariantCulture);

            // 若同一個月有多筆（例如當月 1 日月線與月中最新收盤），取日期較晚的最新收盤資料
            if (!map.TryGetValue(ym, out var existing) || localDate >= existing.LocalDate)
            {
                map[ym] = new YahooBar(ym, localDate, closeVal, adjVal);
            }
        }

        return map;
    }

    /// <summary>
    /// 由 Yahoo 月線價格序列轉換為月度含息總報酬率序列
    /// </summary>
    public static Dictionary<YearMonthKey, decimal> ComputeMonthlyReturns(Dictionary<YearMonthKey, YahooBar> bars)
    {
        var sorted = bars.Values.OrderBy(b => b.Period).ToList();
        var returns = new Dictionary<YearMonthKey, decimal>();
        for (int i = 1; i < sorted.Count; i++)
        {
            // 確保為連續相鄰月份
            if (sorted[i - 1].Period.AddMonths(1) == sorted[i].Period && sorted[i - 1].AdjClose > 0m)
            {
                decimal ret = (sorted[i].AdjClose / sorted[i - 1].AdjClose) - 1m;
                returns[sorted[i].Period] = ret;
            }
        }
        return returns;
    }

    /// <summary>
    /// 載入 SPY 全部日線資料，精確計算月線與日線級別之歷史前高（ATH）與最大跌幅
    /// </summary>
    public static Dictionary<YearMonthKey, SpyPriceTrackerPoint> LoadSpyPriceTracker(string dailyJsonPath)
    {
        using var doc = JsonDocument.Parse(File.ReadAllText(dailyJsonPath));
        var result = doc.RootElement.GetProperty("chart").GetProperty("result")[0];
        var timestamps = result.GetProperty("timestamp");
        var closes = result.GetProperty("indicators").GetProperty("quote")[0].GetProperty("close");

        var dailyPoints = new List<(DateOnly Date, YearMonthKey Period, decimal Close)>();
        int len = timestamps.GetArrayLength();
        for (int i = 0; i < len; i++)
        {
            if (closes[i].ValueKind == JsonValueKind.Null)
                continue;

            long unixSec = timestamps[i].GetInt64();
            var localDto = TimeZoneInfo.ConvertTime(DateTimeOffset.FromUnixTimeSeconds(unixSec), UsEasternTz);
            var date = DateOnly.FromDateTime(localDto.DateTime);
            var ym = new YearMonthKey(date.Year, date.Month);
            decimal closeVal = decimal.Parse(closes[i].GetDouble().ToString("G17", CultureInfo.InvariantCulture), CultureInfo.InvariantCulture);
            dailyPoints.Add((date, ym, closeVal));
        }

        var tracker = new Dictionary<YearMonthKey, SpyPriceTrackerPoint>();
        decimal runningMonthEndAth = 0m;
        decimal runningDailyAth = 0m;

        foreach (var grp in dailyPoints.OrderBy(p => p.Date).GroupBy(p => p.Period))
        {
            decimal dailyAthBeforeMonth = runningDailyAth;
            decimal minCloseInMonth = decimal.MaxValue;
            decimal worstDailyDdInMonth = 0m;
            bool dailyRecoveredInMonth = false;

            foreach (var pt in grp)
            {
                if (pt.Close >= runningDailyAth)
                {
                    if (dailyAthBeforeMonth > 0m && pt.Close >= dailyAthBeforeMonth)
                        dailyRecoveredInMonth = true;
                    runningDailyAth = pt.Close;
                }
                if (pt.Close < minCloseInMonth)
                    minCloseInMonth = pt.Close;

                decimal dd = runningDailyAth > 0m ? (pt.Close / runningDailyAth) - 1m : 0m;
                if (dd < worstDailyDdInMonth)
                    worstDailyDdInMonth = dd;
            }

            decimal monthEndClose = grp.Last().Close;
            if (monthEndClose > runningMonthEndAth)
                runningMonthEndAth = monthEndClose;

            decimal monthEndDd = runningMonthEndAth > 0m ? (monthEndClose / runningMonthEndAth) - 1m : 0m;

            tracker[grp.Key] = new SpyPriceTrackerPoint(
                grp.Key,
                monthEndClose,
                runningMonthEndAth,
                monthEndDd,
                minCloseInMonth,
                runningDailyAth,
                worstDailyDdInMonth,
                dailyRecoveredInMonth);
        }

        return tracker;
    }

    /// <summary>
    /// 精算元大台灣 50（0050）2003-07 至 2026-12 真實含息月報酬率（含 32+ 次除息再投入與 2025-06-18 一拆四分割校正）
    /// </summary>
    public static Dictionary<YearMonthKey, (decimal Return, decimal RawMonthEndClose)> Load0050FromRawDaily(
        string dailyJsonPath,
        string divJsonPath)
    {
        using var divDoc = JsonDocument.Parse(File.ReadAllText(divJsonPath));
        var divByExDate = new Dictionary<DateOnly, decimal>();
        foreach (var el in divDoc.RootElement.EnumerateArray())
        {
            string? exStr = el.TryGetProperty("CashExDividendTradingDate", out var pEx) && pEx.ValueKind == JsonValueKind.String
                ? pEx.GetString()
                : null;
            if (string.IsNullOrWhiteSpace(exStr))
                continue;

            if (DateOnly.TryParse(exStr, CultureInfo.InvariantCulture, out var exDate))
            {
                decimal cash = el.TryGetProperty("CashEarningsDistribution", out var pCash) && pCash.ValueKind == JsonValueKind.Number
                    ? pCash.GetDecimal()
                    : 0m;
                if (cash > 0m)
                {
                    divByExDate[exDate] = divByExDate.GetValueOrDefault(exDate) + cash;
                }
            }
        }

        using var priceDoc = JsonDocument.Parse(File.ReadAllText(dailyJsonPath));
        var dailyRows = new List<(DateOnly Date, decimal Close)>();
        foreach (var el in priceDoc.RootElement.EnumerateArray())
        {
            string? dStr = el.GetProperty("date").GetString();
            if (string.IsNullOrWhiteSpace(dStr)) continue;
            var d = DateOnly.Parse(dStr, CultureInfo.InvariantCulture);
            decimal c = el.GetProperty("close").GetDecimal();
            if (c > 0m)
                dailyRows.Add((d, c));
        }

        // 依日期去重排序
        var sorted = dailyRows
            .GroupBy(r => r.Date)
            .Select(g => g.Last())
            .OrderBy(r => r.Date)
            .ToList();

        // 2025-06-18 為 0050 一拆四分割恢復交易首日（2025-06-10 最後未分割價 188.65 -> 拆後基準 47.1625）
        var splitResumeDate = new DateOnly(2025, 6, 18);

        decimal trIndex = 100m;
        var monthEndTr = new Dictionary<YearMonthKey, (decimal TrIndex, decimal Close)>();
        if (sorted.Count > 0)
        {
            var firstYm = new YearMonthKey(sorted[0].Date.Year, sorted[0].Date.Month);
            monthEndTr[firstYm] = (trIndex, sorted[0].Close);
        }

        for (int i = 1; i < sorted.Count; i++)
        {
            var prev = sorted[i - 1];
            var curr = sorted[i];

            decimal prevRefPrice = prev.Close;
            if (curr.Date == splitResumeDate && prev.Date < splitResumeDate)
            {
                prevRefPrice /= 4m;
            }

            if (divByExDate.TryGetValue(curr.Date, out decimal cashDiv))
            {
                // 臺灣指數公司官方含息報酬指數公式：除息日基準價 = 前日收盤價 - 現金股利
                decimal exRef = prevRefPrice - cashDiv;
                if (exRef > 0m)
                    prevRefPrice = exRef;
            }

            decimal dailyFactor = curr.Close / prevRefPrice;
            trIndex *= dailyFactor;

            var ym = new YearMonthKey(curr.Date.Year, curr.Date.Month);
            monthEndTr[ym] = (trIndex, curr.Close);
        }

        var orderedMonths = monthEndTr.Keys.OrderBy(k => k).ToList();
        var monthlyReturns = new Dictionary<YearMonthKey, (decimal Return, decimal RawMonthEndClose)>();
        for (int i = 1; i < orderedMonths.Count; i++)
        {
            var prevYm = orderedMonths[i - 1];
            var currYm = orderedMonths[i];
            decimal ret = (monthEndTr[currYm].TrIndex / monthEndTr[prevYm].TrIndex) - 1m;
            monthlyReturns[currYm] = (ret, monthEndTr[currYm].Close);
        }

        return monthlyReturns;
    }

    /// <summary>
    /// 通用 FinMind 臺股 ETF 載入器：含分割與除息再投入之逐月總報酬及分割調整後收盤指數
    /// </summary>
    public static (Dictionary<YearMonthKey, decimal> Returns, Dictionary<YearMonthKey, decimal> SplitAdjPrice)
        LoadTaiwanEtfFromFinMind(
            string dailyJsonPath,
            string divJsonPath,
            DateOnly? splitDate = null,
            decimal splitFactor = 1m)
    {
        var divByExDate = new Dictionary<DateOnly, decimal>();
        if (File.Exists(divJsonPath) && new FileInfo(divJsonPath).Length > 2)
        {
            using var divDoc = JsonDocument.Parse(File.ReadAllText(divJsonPath));
            foreach (var el in divDoc.RootElement.EnumerateArray())
            {
                string? exStr = el.TryGetProperty("CashExDividendTradingDate", out var pEx) && pEx.ValueKind == JsonValueKind.String
                    ? pEx.GetString()
                    : null;
                if (string.IsNullOrWhiteSpace(exStr)) continue;

                if (DateOnly.TryParse(exStr, CultureInfo.InvariantCulture, out var exDate))
                {
                    decimal cash = el.TryGetProperty("CashEarningsDistribution", out var pCash) && pCash.ValueKind == JsonValueKind.Number
                        ? pCash.GetDecimal()
                        : 0m;
                    if (cash > 0m)
                        divByExDate[exDate] = divByExDate.GetValueOrDefault(exDate) + cash;
                }
            }
        }

        var dailyRows = new List<(DateOnly Date, decimal Close)>();
        using (var priceDoc = JsonDocument.Parse(File.ReadAllText(dailyJsonPath)))
        {
            foreach (var el in priceDoc.RootElement.EnumerateArray())
            {
                string? dStr = el.GetProperty("date").GetString();
                if (string.IsNullOrWhiteSpace(dStr)) continue;
                var d = DateOnly.Parse(dStr, CultureInfo.InvariantCulture);
                decimal c = el.GetProperty("close").GetDecimal();
                if (c > 0m) dailyRows.Add((d, c));
            }
        }

        var sorted = dailyRows.GroupBy(r => r.Date).Select(g => g.Last()).OrderBy(r => r.Date).ToList();
        decimal trIndex = 100m;
        decimal pxIndex = 100m;
        var monthEnd = new Dictionary<YearMonthKey, (decimal Tr, decimal Px)>();
        if (sorted.Count > 0)
        {
            var firstYm = new YearMonthKey(sorted[0].Date.Year, sorted[0].Date.Month);
            monthEnd[firstYm] = (trIndex, pxIndex);
        }

        for (int i = 1; i < sorted.Count; i++)
        {
            var prev = sorted[i - 1];
            var curr = sorted[i];
            decimal prevPxRef = prev.Close;
            if (splitDate.HasValue && curr.Date == splitDate.Value && prev.Date < splitDate.Value)
                prevPxRef /= splitFactor;

            pxIndex *= (curr.Close / prevPxRef);

            decimal prevTrRef = prevPxRef;
            if (divByExDate.TryGetValue(curr.Date, out decimal cashDiv) && (prevTrRef - cashDiv) > 0m)
                prevTrRef -= cashDiv;

            trIndex *= (curr.Close / prevTrRef);
            monthEnd[new YearMonthKey(curr.Date.Year, curr.Date.Month)] = (trIndex, pxIndex);
        }

        var ordered = monthEnd.Keys.OrderBy(k => k).ToList();
        var returns = new Dictionary<YearMonthKey, decimal>();
        var prices = new Dictionary<YearMonthKey, decimal>();
        if (ordered.Count > 0) prices[ordered[0]] = monthEnd[ordered[0]].Px;
        for (int i = 1; i < ordered.Count; i++)
        {
            returns[ordered[i]] = (monthEnd[ordered[i]].Tr / monthEnd[ordered[i - 1]].Tr) - 1m;
            prices[ordered[i]] = monthEnd[ordered[i]].Px;
        }
        return (returns, prices);
    }

    /// <summary>
    /// 載入 Yahoo Finance USD/TWD 匯率（自動校正 2014-12-31 公開資料庫小數點誤植異常值 3.670 -> 31.67）
    /// </summary>
    public static Dictionary<YearMonthKey, decimal> LoadCleanUsdTwdFx(string jsonPath)
    {
        var bars = LoadYahooMonthly(jsonPath, isTaiwanMarket: true);
        var map = new Dictionary<YearMonthKey, decimal>();
        foreach (var kv in bars)
        {
            decimal val = kv.Value.Close;
            if (kv.Key == new YearMonthKey(2014, 12) && val < 10m)
                val = 31.67m;
            map[kv.Key] = val;
        }
        return map;
    }

    /// <summary>
    /// 載入 TWSE 官方 MFI94U（2003 年上半年發行量加權股價含息報酬指數，2002 年底基期為 4452.45）
    /// </summary>
    public static Dictionary<YearMonthKey, decimal> LoadTwseMfi94U2003H1(string jsonPath)
    {
        using var doc = JsonDocument.Parse(File.ReadAllText(jsonPath));
        var monthEndIndex = new Dictionary<YearMonthKey, decimal>();

        foreach (var row in doc.RootElement.EnumerateArray())
        {
            string? rocDate = row[0].GetString()?.Trim();
            string? valStr = row[1].GetString()?.Replace(",", "").Trim();
            if (string.IsNullOrWhiteSpace(rocDate) || string.IsNullOrWhiteSpace(valStr))
                continue;

            var parts = rocDate.Split('/');
            int year = int.Parse(parts[0], CultureInfo.InvariantCulture) + 1911;
            int month = int.Parse(parts[1], CultureInfo.InvariantCulture);
            decimal val = decimal.Parse(valStr, CultureInfo.InvariantCulture);

            monthEndIndex[new YearMonthKey(year, month)] = val;
        }

        // 2002-12-31 臺灣加權報酬指數官方起算基點 = 當日加權股價指數收盤 4452.45
        decimal prevVal = 4452.45m;
        var res = new Dictionary<YearMonthKey, decimal>();
        for (int m = 1; m <= 6; m++)
        {
            var ym = new YearMonthKey(2003, m);
            if (monthEndIndex.TryGetValue(ym, out decimal currVal))
            {
                res[ym] = (currVal / prevVal) - 1m;
                prevVal = currVal;
            }
        }
        return res;
    }

    /// <summary>
    /// 解析達特茅斯學院 Ken French Data Library 之月度實證投資組合報酬 CSV（支援市值加權與等權重區塊）
    /// </summary>
    public static (Dictionary<YearMonthKey, decimal[]> ValueWeighted, Dictionary<YearMonthKey, decimal[]> EqualWeighted)
        LoadKenFrenchCsv(string csvPath)
    {
        var vw = new Dictionary<YearMonthKey, decimal[]>();
        var ew = new Dictionary<YearMonthKey, decimal[]>();

        int section = 0; // 1 = Value Weighted Monthly, 2 = Equal Weighted Monthly, 0 = other
        foreach (string rawLine in File.ReadLines(csvPath))
        {
            string line = rawLine.Trim();
            if (string.IsNullOrEmpty(line))
                continue;

            if (line.Contains("Value Weight", StringComparison.OrdinalIgnoreCase) &&
                line.Contains("Monthly", StringComparison.OrdinalIgnoreCase))
            {
                section = 1;
                continue;
            }
            if (line.Contains("Equal Weight", StringComparison.OrdinalIgnoreCase) &&
                line.Contains("Monthly", StringComparison.OrdinalIgnoreCase))
            {
                section = 2;
                continue;
            }
            if (line.Contains("Annual", StringComparison.OrdinalIgnoreCase) ||
                line.Contains("Number of Firms", StringComparison.OrdinalIgnoreCase) ||
                line.Contains("Average Firm Size", StringComparison.OrdinalIgnoreCase))
            {
                if (section != 0) section = 0;
                continue;
            }

            if (section is 1 or 2)
            {
                var cols = line.Split(',');
                string firstCol = cols[0].Trim();
                if (firstCol.Length == 6 && int.TryParse(firstCol, CultureInfo.InvariantCulture, out int yyyymm))
                {
                    int y = yyyymm / 100;
                    int m = yyyymm % 100;
                    if (m is >= 1 and <= 12)
                    {
                        var vals = new decimal[cols.Length - 1];
                        bool valid = true;
                        for (int i = 1; i < cols.Length; i++)
                        {
                            if (decimal.TryParse(cols[i].Trim(), CultureInfo.InvariantCulture, out decimal pct) && pct > -99m)
                            {
                                vals[i - 1] = pct / 100m;
                            }
                            else
                            {
                                valid = false;
                                break;
                            }
                        }

                        if (valid)
                        {
                            var target = section == 1 ? vw : ew;
                            target[new YearMonthKey(y, m)] = vals;
                        }
                    }
                }
            }
        }

        return (vw, ew);
    }

    /// <summary>
    /// 載入 1999-12 至 2000-08 倫敦黃金午後定盤價（LBMA PM Fix）並依 ETF 管理費調整計算月報酬率
    /// </summary>
    public static Dictionary<YearMonthKey, decimal> LoadGoldEarlyMonthlyReturns(string lbmaJsonPath, decimal annualFeeRate)
    {
        using var doc = JsonDocument.Parse(File.ReadAllText(lbmaJsonPath));
        var closes = doc.RootElement.GetProperty("closes");
        var monthPrices = new List<(YearMonthKey Period, decimal Price)>();
        foreach (var item in closes.EnumerateArray())
        {
            string? pStr = item.GetProperty("period").GetString();
            if (string.IsNullOrWhiteSpace(pStr)) continue;
            var parts = pStr.Split('-');
            var ym = new YearMonthKey(
                int.Parse(parts[0], CultureInfo.InvariantCulture),
                int.Parse(parts[1], CultureInfo.InvariantCulture));
            decimal px = item.GetProperty("pmFixUsd").GetDecimal();
            monthPrices.Add((ym, px));
        }

        var ordered = monthPrices.OrderBy(x => x.Period).ToList();
        decimal monthlyFee = annualFeeRate / 12m;
        var res = new Dictionary<YearMonthKey, decimal>();
        for (int i = 1; i < ordered.Count; i++)
        {
            if (ordered[i - 1].Period.AddMonths(1) == ordered[i].Period && ordered[i - 1].Price > 0m)
            {
                decimal rawRet = (ordered[i].Price / ordered[i - 1].Price) - 1m;
                res[ordered[i].Period] = rawRet - monthlyFee;
            }
        }
        return res;
    }
}
