#nullable enable
namespace PortfolioEngine;

/// <summary>
/// 跌破門檻賣債分批轉進 QQQ 之抄底模式設定
/// </summary>
public enum DipSwitchMode
{
    /// <summary>不啟動跌破轉換公式，維持每年底固定再平衡</summary>
    None = 0,

    /// <summary>觸發時僅將「短債 SHY」全數賣出，分 3 個月每次 1/3 買入 QQQ（若有 IEF 則保留 IEF）</summary>
    SellShortBondOnly = 1,

    /// <summary>觸發時將「全部債券（SHY + IEF）」全數賣出，分 3 個月每次 1/3 買入 QQQ</summary>
    SellAllBonds = 2
}

/// <summary>
/// 資產配置策略定義
/// </summary>
public sealed record StrategyConfig(
    string Id,
    string Name,
    string Category,
    IReadOnlyDictionary<string, decimal> TargetWeights,
    bool AnnualRebalance = true,
    DipSwitchMode DipMode = DipSwitchMode.None,
    decimal TriggerDrawdownThreshold = -0.38m,
    bool UseDailyDrawdownForTrigger = false);

/// <summary>
/// 策略逐月狀態快照（供輸出 CSV 與查驗抄底過程）
/// </summary>
public sealed record StrategyMonthlySnapshot(
    YearMonthKey Period,
    decimal StartEquity,
    decimal EndEquity,
    decimal MonthlyReturn,
    decimal RunningPeakEquity,
    decimal Drawdown,
    bool IsDipActive,
    int RemainingTranches,
    decimal QqqWeightAtEnd,
    string EventNote);

/// <summary>
/// 策略獨立深跌波段紀錄（高點起跌至重新創高復甦為止）
/// </summary>
public sealed record DrawdownEpisode(
    int Rank,
    YearMonthKey PeakPeriod,
    YearMonthKey TroughPeriod,
    YearMonthKey? RecoveryPeriod,
    decimal Depth,
    int DurationMonths);

/// <summary>
/// 完整策略回測結果
/// </summary>
public sealed record StrategyBacktestResult(
    StrategyConfig Config,
    StrategySummary Summary,
    IReadOnlyList<StrategyMonthlySnapshot> MonthlySeries,
    IReadOnlyDictionary<int, decimal> AnnualReturns,
    IReadOnlyDictionary<int, decimal> AnnualMaxDrawdowns,
    IReadOnlyList<DrawdownEpisode> TopDrawdownEpisodes);

/// <summary>
/// 金融級 decimal 資產配置與跨年跌破 38% 分三次買進 QQQ 回測引擎
/// </summary>
public static class BacktestEngine
{
    public const decimal DefaultInitialCapital = 10_000m;

    public static StrategyBacktestResult Run(AssetUniverse universe, StrategyConfig config)
    {
        decimal totalWeight = config.TargetWeights.Values.Sum();
        if (Math.Abs(totalWeight - 1.0m) > 0.0001m)
            throw new InvalidOperationException($"策略 {config.Id} 目標權重總和必須為 1.0，目前為 {totalWeight}");

        // 建立各部位帳戶金額（すべて decimal）
        var holdings = new Dictionary<string, decimal>();
        foreach (var kv in config.TargetWeights)
        {
            holdings[kv.Key] = DefaultInitialCapital * kv.Value;
        }
        if (!holdings.ContainsKey("QQQ"))
            holdings["QQQ"] = 0m;

        decimal pendingCash = 0m; // 已從短債全數賣出、等待後續月份分批打入 QQQ 之待投入資金池
        int tranchesRemaining = 0; // 剩餘待買入 QQQ 之次數（觸發當月打入第 1 次後剩 2 次）
        bool dipActive = false;
        decimal recoveryTargetSpyPrice = 0m;

        decimal peakEquity = DefaultInitialCapital;
        YearMonthKey currentPeakPeriod = new(1999, 12);

        decimal maxDrawdown = 0m;
        YearMonthKey mddPeak = currentPeakPeriod;
        YearMonthKey mddTrough = currentPeakPeriod;

        var snapshots = new List<StrategyMonthlySnapshot>(universe.Periods.Count);
        var triggerLogs = new List<string>();
        int triggerCount = 0;

        foreach (var ym in universe.Periods)
        {
            var eventNotes = new List<string>();
            decimal startEquity = holdings.Values.Sum() + pendingCash;

            // 1. 當月各持倉依該月實際含息總報酬率增長（待投入現金池維持本金零波動待命）
            foreach (var assetKey in holdings.Keys.ToList())
            {
                decimal pos = holdings[assetKey];
                if (pos > 0m)
                {
                    decimal ret = universe.GetReturn(assetKey, ym);
                    holdings[assetKey] = pos * (1m + ret);
                }
            }

            decimal endEquity = holdings.Values.Sum() + pendingCash;
            decimal monthReturn = startEquity > 0m ? (endEquity / startEquity) - 1m : 0m;

            // 更新資產曲線歷史高點與最大跌幅（MDD）
            if (endEquity >= peakEquity)
            {
                peakEquity = endEquity;
                currentPeakPeriod = ym;
            }
            decimal currentDd = peakEquity > 0m ? (endEquity / peakEquity) - 1m : 0m;
            if (currentDd < maxDrawdown)
            {
                maxDrawdown = currentDd;
                mddPeak = currentPeakPeriod;
                mddTrough = ym;
            }

            // 2. 月底策略事件檢查（順序：先檢查待執行之第 2、3 批 QQQ 買進／是否回到前高／是否新觸發跌破 38%／是否常態年底再平衡）
            var spyPt = universe.SpyPriceTracker[ym];

            if (config.DipMode != DipSwitchMode.None)
            {
                if (dipActive)
                {
                    // 檢查 SPY 價格是否已回到觸發前之歷史前高（ATH）
                    bool recovered = config.UseDailyDrawdownForTrigger
                        ? (spyPt.MonthEndClose >= recoveryTargetSpyPrice || spyPt.DailyRunningAth > recoveryTargetSpyPrice && spyPt.MonthEndClose >= recoveryTargetSpyPrice)
                        : (spyPt.MonthEndClose >= recoveryTargetSpyPrice);

                    if (recovered)
                    {
                        // 美股回到前高：將 QQQ 全數出掉、買回短債，整體恢復原本 40/40/20（或 40/40/10/10）目標比例！
                        foreach (var key in holdings.Keys.ToList())
                            holdings[key] = 0m;
                        pendingCash = 0m;
                        tranchesRemaining = 0;
                        dipActive = false;

                        foreach (var kv in config.TargetWeights)
                        {
                            holdings[kv.Key] = endEquity * kv.Value;
                        }

                        string msg = $"{ym} 回到前高(SPY={spyPt.MonthEndClose:F2}>={recoveryTargetSpyPrice:F2}):全出QQQ恢復原配置";
                        eventNotes.Add(msg);
                        triggerLogs.Add(msg);
                    }
                    else if (tranchesRemaining > 0 && pendingCash > 0m)
                    {
                        // 每隔一個月打入三分之一資金買進 QQQ
                        // 第一次觸發當月已打入 1/3（剩 2 次），下個月打入剩餘的 1/2（即原資金 1/3，剩 1 次），再下個月打入全部剩餘（最後 1/3，剩 0 次）
                        decimal deployAmount = pendingCash / tranchesRemaining;
                        pendingCash -= deployAmount;
                        holdings["QQQ"] = holdings.GetValueOrDefault("QQQ") + deployAmount;
                        tranchesRemaining--;

                        int batchNo = 3 - tranchesRemaining;
                        eventNotes.Add($"{ym} 買入第{batchNo}/3批QQQ({deployAmount:F1})");
                    }
                }
                else
                {
                    // 尚未發動抄底：檢查 SPY 從歷史前高跨年累積跌幅是否達標（例如 <= -38%）
                    decimal checkDd = config.UseDailyDrawdownForTrigger
                        ? spyPt.DailyWorstDrawdownInMonth
                        : spyPt.MonthEndDrawdown;
                    decimal refAth = config.UseDailyDrawdownForTrigger
                        ? spyPt.DailyRunningAth
                        : spyPt.MonthEndAth;

                    if (checkDd <= config.TriggerDrawdownThreshold)
                    {
                        // 確認哪些債券要被全數賣出
                        decimal liquidatedBondCash = 0m;
                        if (config.DipMode == DipSwitchMode.SellShortBondOnly)
                        {
                            if (holdings.TryGetValue("SHY", out decimal shyVal) && shyVal > 0m)
                            {
                                liquidatedBondCash += shyVal;
                                holdings["SHY"] = 0m;
                            }
                        }
                        else if (config.DipMode == DipSwitchMode.SellAllBonds)
                        {
                            foreach (string bondTicker in new[] { "SHY", "IEF" })
                            {
                                if (holdings.TryGetValue(bondTicker, out decimal bVal) && bVal > 0m)
                                {
                                    liquidatedBondCash += bVal;
                                    holdings[bondTicker] = 0m;
                                }
                            }
                        }

                        if (liquidatedBondCash > 0m)
                        {
                            dipActive = true;
                            triggerCount++;
                            recoveryTargetSpyPrice = refAth;

                            // 達標把短債全出，立即打入第 1/3 買進 QQQ，剩餘 2/3 放入 pendingCash 隔月與再隔月各打入 1/3
                            decimal firstTranche = liquidatedBondCash / 3m;
                            holdings["QQQ"] = holdings.GetValueOrDefault("QQQ") + firstTranche;
                            pendingCash = liquidatedBondCash - firstTranche;
                            tranchesRemaining = 2;

                            string msg = $"{ym} 觸發跌破38%(SPY跌幅={checkDd:P2},前高={refAth:F2}):全出債券並買入第1/3批QQQ";
                            eventNotes.Add(msg);
                            triggerLogs.Add(msg);
                        }
                    }
                }
            }

            // 3. 常態每年底（12 月底）再平衡檢查
            // 若目前處於發動 QQQ 抄底等待美股回到前高期間，依規則暫停將 QQQ 平衡回債券（僅在非抄底常態期間執行 40/40/20 年底再平衡）
            if (config.AnnualRebalance && ym.Month == 12 && !dipActive)
            {
                // 若剛在同一月回到前高已重設過則無需重複，此處冪等重設為目標權重
                foreach (var key in holdings.Keys.ToList())
                    holdings[key] = 0m;
                foreach (var kv in config.TargetWeights)
                {
                    holdings[kv.Key] = endEquity * kv.Value;
                }
                if (eventNotes.Count == 0)
                    eventNotes.Add("年底常態再平衡");
            }

            decimal qqqWeightEnd = endEquity > 0m ? holdings.GetValueOrDefault("QQQ") / endEquity : 0m;

            snapshots.Add(new StrategyMonthlySnapshot(
                ym,
                startEquity,
                endEquity,
                monthReturn,
                peakEquity,
                currentDd,
                dipActive,
                tranchesRemaining,
                qqqWeightEnd,
                string.Join(" | ", eventNotes)));
        }

        // 計算最大跌幅（MDD）復甦月份與持續月數
        YearMonthKey? mddRecovery = null;
        decimal mddPeakEquity = mddPeak == new YearMonthKey(1999, 12)
            ? DefaultInitialCapital
            : snapshots.First(s => s.Period == mddPeak).EndEquity;

        foreach (var snap in snapshots.Where(s => s.Period > mddTrough))
        {
            if (snap.EndEquity >= mddPeakEquity)
            {
                mddRecovery = snap.Period;
                break;
            }
        }

        int mddDurationMonths = mddRecovery.HasValue
            ? ((mddRecovery.Value.Year - mddPeak.Year) * 12) + (mddRecovery.Value.Month - mddPeak.Month)
            : ((snapshots.Last().Period.Year - mddPeak.Year) * 12) + (snapshots.Last().Period.Month - mddPeak.Month);

        // 計算各年度報酬率與各年度內最大跌幅 (Intra-Year MDD，以該年年初/上年底淨值與年內高點起算)（2000 ~ 2026）
        var annualReturns = new Dictionary<int, decimal>();
        var annualMaxDrawdowns = new Dictionary<int, decimal>();
        decimal prevYrEndEquity = DefaultInitialCapital;
        foreach (var yrGrp in snapshots.GroupBy(s => s.Period.Year).OrderBy(g => g.Key))
        {
            decimal prod = 1m;
            decimal yrPeak = prevYrEndEquity;
            decimal yrMdd = 0m;
            decimal lastEq = prevYrEndEquity;
            foreach (var s in yrGrp)
            {
                prod *= (1m + s.MonthlyReturn);
                if (s.EndEquity > yrPeak) yrPeak = s.EndEquity;
                decimal yrDd = yrPeak > 0m ? (s.EndEquity / yrPeak) - 1m : 0m;
                if (yrDd < yrMdd) yrMdd = yrDd;
                lastEq = s.EndEquity;
            }
            annualReturns[yrGrp.Key] = prod - 1m;
            annualMaxDrawdowns[yrGrp.Key] = yrMdd;
            prevYrEndEquity = lastEq;
        }

        var bestYr = annualReturns.OrderByDescending(kv => kv.Value).First();
        var worstYr = annualReturns.OrderBy(kv => kv.Value).First();

        // 計算整體年化報酬率（CAGR）、年化波動度、Sharpe Ratio（以 SHY 平均月報酬作無風險利率基準）與 Calmar Ratio
        decimal finalCapital = snapshots.Last().EndEquity;
        decimal totalMultiple = finalCapital / DefaultInitialCapital;
        double years = snapshots.Count / 12.0; // 324 / 12 = 27.0 年
        decimal cagr = (decimal)(Math.Pow((double)totalMultiple, 1.0 / years) - 1.0);

        double[] mRets = snapshots.Select(s => (double)s.MonthlyReturn).ToArray();
        double meanM = mRets.Average();
        double varM = mRets.Sum(r => (r - meanM) * (r - meanM)) / (mRets.Length - 1);
        double annVolDouble = Math.Sqrt(varM) * Math.Sqrt(12.0);
        decimal annVol = (decimal)annVolDouble;

        // Excess return over SHY for Sharpe Ratio
        double[] excessRets = snapshots.Select(s => (double)(s.MonthlyReturn - universe.GetReturn("SHY", s.Period))).ToArray();
        double meanEx = excessRets.Average();
        double sdEx = Math.Sqrt(excessRets.Sum(r => (r - meanEx) * (r - meanEx)) / (excessRets.Length - 1));
        decimal sharpe = sdEx > 0 ? (decimal)((meanEx / sdEx) * Math.Sqrt(12.0)) : 0m;

        decimal calmar = maxDrawdown < 0m ? cagr / Math.Abs(maxDrawdown) : 0m;

        var summary = new StrategySummary(
            config.Id,
            config.Name,
            config.Category,
            DefaultInitialCapital,
            finalCapital,
            totalMultiple,
            cagr,
            maxDrawdown,
            mddPeak,
            mddTrough,
            mddRecovery,
            mddDurationMonths,
            annVol,
            sharpe,
            calmar,
            bestYr.Value,
            bestYr.Key,
            worstYr.Value,
            worstYr.Key,
            triggerCount,
            string.Join(" ; ", triggerLogs));

        var topEpisodes = ExtractTopDrawdownEpisodes(snapshots, DefaultInitialCapital, 5);

        return new StrategyBacktestResult(config, summary, snapshots, annualReturns, annualMaxDrawdowns, topEpisodes);
    }

    /// <summary>
    /// 提取策略全期間前 N 大獨立深跌波段（峰谷深度、起跌月、落底月、復甦月與套牢月數）
    /// </summary>
    private static List<DrawdownEpisode> ExtractTopDrawdownEpisodes(
        IReadOnlyList<StrategyMonthlySnapshot> snapshots,
        decimal initialCapital,
        int topCount)
    {
        var rawEpisodes = new List<(YearMonthKey PeakYm, YearMonthKey TroughYm, YearMonthKey? RecYm, decimal Depth, int Months)>();
        decimal peakEq = initialCapital;
        YearMonthKey peakYm = new(1999, 12);
        bool inDrawdown = false;
        decimal worstDepth = 0m;
        YearMonthKey troughYm = peakYm;

        foreach (var s in snapshots)
        {
            if (s.EndEquity >= peakEq)
            {
                if (inDrawdown && worstDepth < 0m)
                {
                    int months = ((s.Period.Year - peakYm.Year) * 12) + (s.Period.Month - peakYm.Month);
                    rawEpisodes.Add((peakYm, troughYm, s.Period, worstDepth, months));
                }
                peakEq = s.EndEquity;
                peakYm = s.Period;
                inDrawdown = false;
                worstDepth = 0m;
            }
            else
            {
                inDrawdown = true;
                decimal dd = peakEq > 0m ? (s.EndEquity / peakEq) - 1m : 0m;
                if (dd < worstDepth)
                {
                    worstDepth = dd;
                    troughYm = s.Period;
                }
            }
        }

        if (inDrawdown && worstDepth < 0m)
        {
            var lastYm = snapshots[^1].Period;
            int months = ((lastYm.Year - peakYm.Year) * 12) + (lastYm.Month - peakYm.Month);
            rawEpisodes.Add((peakYm, troughYm, null, worstDepth, months));
        }

        return rawEpisodes
            .OrderBy(e => e.Depth)
            .Take(topCount)
            .Select((e, idx) => new DrawdownEpisode(idx + 1, e.PeakYm, e.TroughYm, e.RecYm, e.Depth, e.Months))
            .ToList();
    }
}
