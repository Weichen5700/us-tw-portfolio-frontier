#nullable enable
namespace PortfolioEngine;

/// <summary>
/// 強型別年月識別結構，避免跨期與日期混用錯誤
/// </summary>
public readonly record struct YearMonthKey(int Year, int Month) : IComparable<YearMonthKey>
{
    public int CompareTo(YearMonthKey other)
    {
        int y = Year.CompareTo(other.Year);
        return y != 0 ? y : Month.CompareTo(other.Month);
    }

    public YearMonthKey AddMonths(int offset)
    {
        int total = (Year * 12) + (Month - 1) + offset;
        int newYear = total / 12;
        int newMonth = (total % 12) + 1;
        return new YearMonthKey(newYear, newMonth);
    }

    public DateOnly ToDateOnly() => new(Year, Month, 1);

    public override string ToString() => $"{Year:D4}-{Month:D2}";

    public static bool operator <(YearMonthKey left, YearMonthKey right) => left.CompareTo(right) < 0;
    public static bool operator >(YearMonthKey left, YearMonthKey right) => left.CompareTo(right) > 0;
    public static bool operator <=(YearMonthKey left, YearMonthKey right) => left.CompareTo(right) <= 0;
    public static bool operator >=(YearMonthKey left, YearMonthKey right) => left.CompareTo(right) >= 0;
}

/// <summary>
/// 單一資產於特定月份之含息報酬與來源標記
/// </summary>
public sealed record AssetMonthlyPoint(
    YearMonthKey Period,
    decimal TotalReturn,
    string SourceTag,
    decimal? RawClosePrice = null);

/// <summary>
/// SPY 價格歷史高點與跌幅監測紀錄（用於跨年累積跌破 38% 觸發判斷）
/// </summary>
public sealed record SpyPriceTrackerPoint(
    YearMonthKey Period,
    decimal MonthEndClose,
    decimal MonthEndAth,
    decimal MonthEndDrawdown,
    decimal DailyMinCloseInMonth,
    decimal DailyRunningAth,
    decimal DailyWorstDrawdownInMonth,
    bool DailyRecoveredAthInMonth);

/// <summary>
/// 策略回測績效摘要（所有金額與比率均以 decimal 運算）
/// </summary>
public sealed record StrategySummary(
    string StrategyId,
    string StrategyName,
    string Category,
    decimal InitialCapital,
    decimal FinalCapital,
    decimal TotalReturnMultiple,
    decimal Cagr,
    decimal MaxDrawdown,
    YearMonthKey MaxDrawdownPeak,
    YearMonthKey MaxDrawdownTrough,
    YearMonthKey? MaxDrawdownRecovery,
    int MaxDrawdownDurationMonths,
    decimal AnnualizedVolatility,
    decimal SharpeRatio,
    decimal CalmarRatio,
    decimal BestYearReturn,
    int BestYear,
    decimal WorstYearReturn,
    int WorstYear,
    int TriggerCount,
    string TriggerLog);
