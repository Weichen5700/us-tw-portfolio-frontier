/* ==========================================================================
   2000–2026 資產配置效率前緣與「醍醐味」回檔保護實驗室 - 前端核心引擎
   ========================================================================== */
(function () {
  "use strict";

  const DATA = window.MARKET_DATASET;
  if (!DATA) {
    console.error("未能載入真實歷史資料集 window.MARKET_DATASET");
    return;
  }

  const ASSET_META = [
    { key: "SPY", label: "美股大盤 SPY（標普500基準）", group: "核心股票" },
    { key: "SPLV", label: "美股低波 SPLV（標普500低波動，2011前為模型）", group: "防禦股票" },
    { key: "MOM_SPMO", label: "動能因子 SPMO（標普500動能，2015前為模型）", group: "進攻股票" },
    { key: "VT", label: "全球股市 VT（2008-06前為VTSMX+VGTSX）", group: "全球分散" },
    { key: "0050_USD", label: "台灣 0050（換算真實美元匯率）", group: "臺股核心" },
    { key: "QQQ", label: "科技龍頭 QQQ（那斯達克100）", group: "進攻股票" },
    { key: "SPYG", label: "美股成長 SPYG（標普500成長）", group: "進攻股票" },
    { key: "MOM_MTUM", label: "動能對照 MTUM（MSCI美國動能）", group: "進攻股票" },
    { key: "GLD", label: "實體黃金 GLD（抗危機避險，2004-11前為GC=F/LBMA）", group: "抗通膨避險" },
    { key: "PDBC", label: "大宗商品 PDBC（多元商品期貨，2014前DBC/06前指數*）", group: "抗通膨避險" },
    { key: "IWM", label: "美股小型股 IWM（羅素2000，2000-05前^RUTTR）", group: "小型股" },
    { key: "SHY", label: "美國短債 SHY（1-3年期公債）", group: "保護子彈" },
    { key: "IEF", label: "美國中債 IEF（7-10年期公債）", group: "降息護盾" },
    { key: "TLT", label: "美國長債 TLT（20+年期長天期公債，2002前VUSTX）", group: "長債避險" },
    { key: "AGG", label: "綜合債券 AGG（美國整體債市，2003前VBMFX）", group: "綜合債券" }
  ];

  // 九大實證與黃金配置路線（優先呈現 100% 真實數據無推測模型＋黃金避險組合）
  const SWEET_SPOT_RECIPES = [
    {
      id: "recipe-pledge-ustw-55bond",
      tag: "👑 雙目標王（真數據零模型）：台美 45/55 ＋ 質押 30%",
      title: "半數回檔保護 × 大幅勝大盤",
      weightsText: "20% SPY + 25% 0050(USD) + 25% SHY + 30% IEF（破38%全轉+質押30%攻QQQ）",
      desc: "完全不依賴早年推測模型！平時 55% 美債護盾，跌破 38% 全轉債＋質押 30% 分三批買 QQQ（最低維持率約 390%）。27 年達成 14.84x（10.51%），最大回檔壓在 -24.26%（約 SPY 的一半）！",
      weights: { SPY: 20, SPLV: 0, MOM_SPMO: 0, VT: 0, "0050_USD": 25, QQQ: 0, SPYG: 0, MOM_MTUM: 0, GLD: 0, SHY: 25, IEF: 30 },
      dipMode: 2,
      threshold: 38,
      pledgeRatio: 30,
      pledgeRate: 3.0,
      attackAsset: "QQQ",
      tranches: 3,
      interval: 1,
      rebalance: "annual",
      signal: "monthly"
    },
    {
      id: "recipe-gold5-ustw-pledge",
      tag: "🥇 5% 黃金升級王（真數據零模型）：台美＋5% 金＋質押 30%",
      title: "多 5% 黃金，報酬更高、跌幅再壓低",
      weightsText: "15% SPY + 25% 0050(USD) + 5% GLD + 25% SHY + 30% IEF（破38%轉債留金+質押30%）",
      desc: "僅挪出 5% 配置實體黃金 GLD 且危機時保留黃金、僅轉公債＋質押 30%（最低維持率 393%），27 年終值躍升至 15.11x（10.58%），MDD 更從 -24.26% 縮減至僅 -21.59%！",
      weights: { SPY: 15, SPLV: 0, MOM_SPMO: 0, VT: 0, "0050_USD": 25, QQQ: 0, SPYG: 0, MOM_MTUM: 0, GLD: 5, SHY: 25, IEF: 30 },
      dipMode: 2,
      threshold: 38,
      pledgeRatio: 30,
      pledgeRate: 3.0,
      attackAsset: "QQQ",
      tranches: 3,
      interval: 1,
      rebalance: "annual",
      signal: "monthly"
    },
    {
      id: "recipe-pledge-ustw-60equity",
      tag: "⚡ 台美進取雙攻（真數據零模型）：60/40 ＋ 質押 30%",
      title: "兼顧長牛參與 × 危機反攻",
      weightsText: "40% SPY + 20% 0050(USD) + 20% SHY + 20% IEF（破38%全轉+質押30%攻QQQ）",
      desc: "保留六成台美股票應對 2010–2026 無深跌長牛，四成美債為盾；破 38% 全轉＋質押 30%（最低維持率 390%）27 年 14.18x、MDD -31.90%，2004 起算亦追平 SPY！",
      weights: { SPY: 40, SPLV: 0, MOM_SPMO: 0, VT: 0, "0050_USD": 20, QQQ: 0, SPYG: 0, MOM_MTUM: 0, GLD: 0, SHY: 20, IEF: 20 },
      dipMode: 2,
      threshold: 38,
      pledgeRatio: 30,
      pledgeRate: 3.0,
      attackAsset: "QQQ",
      tranches: 3,
      interval: 1,
      rebalance: "annual",
      signal: "monthly"
    },
    {
      id: "recipe-gold10-factor-pledge",
      tag: "🛡️ 10% 黃金雙因子（含模型）：50/40/10 金 ＋ 質押 30%",
      title: "跨時代全天候 × MDD 壓進 -20.5%",
      weightsText: "25% SPMO + 25% SPLV + 10% GLD + 20% SHY + 20% IEF（破38%轉債留金+質押30%）",
      desc: "動能與低波雙因子搭配 10% 黃金與四成公債護盾，27 年達成 15.22x（10.61%），2008（黃金+4.9%）與 2022 抗震力極強，全期 MDD 鎖在 -20.56%（最低維持率 402%）！",
      weights: { SPY: 0, SPLV: 25, MOM_SPMO: 25, VT: 0, "0050_USD": 0, QQQ: 0, SPYG: 0, MOM_MTUM: 0, GLD: 10, SHY: 20, IEF: 20 },
      dipMode: 2,
      threshold: 38,
      pledgeRatio: 30,
      pledgeRate: 3.0,
      attackAsset: "QQQ",
      tranches: 3,
      interval: 1,
      rebalance: "annual",
      signal: "monthly"
    },
    {
      id: "recipe-pledge-keep-bonds",
      tag: "🔒 留債不動僅質押 30%（真數據）：台美 50/50 不賣債",
      title: "實證驗證：只借 30% 不賣債",
      weightsText: "30% SPY + 20% 0050(USD) + 25% SHY + 25% IEF（破35%不賣債僅質押30%）",
      desc: "不賣手中五成公債、僅按淨值 30% 質押買 QQQ（維持率 394%），雖成功將 MDD 壓半至 -24.22%，但 7.37x（7.68%）仍略遜純 SPY 7.68x；需連同債券轉出才能輕鬆勝出。",
      weights: { SPY: 30, SPLV: 0, MOM_SPMO: 0, VT: 0, "0050_USD": 20, QQQ: 0, SPYG: 0, MOM_MTUM: 0, GLD: 0, SHY: 25, IEF: 25 },
      dipMode: 3,
      threshold: 35,
      pledgeRatio: 30,
      pledgeRate: 3.0,
      attackAsset: "QQQ",
      tranches: 3,
      interval: 1,
      rebalance: "annual",
      signal: "monthly"
    },
    {
      id: "recipe-global-vt20",
      tag: "🌍 美台全球線（真數據零模型）：切 20% 給 VT",
      title: "美台雙核心 ＋ 20% 全球分散 ＋ 20% 短債",
      weightsText: "40% SPY + 20% 0050(USD) + 20% VT + 20% SHY（不質押）",
      desc: "完全不依賴早期模型、且不使用質押！以台美為主力並切 20% 給全球 VT 分散國運風險，單筆年化仍達 8.24% 贏過純 SPY（7.84%），MDD -43.49%。",
      weights: { SPY: 40, SPLV: 0, MOM_SPMO: 0, VT: 20, "0050_USD": 20, QQQ: 0, SPYG: 0, MOM_MTUM: 0, GLD: 0, SHY: 20, IEF: 0 },
      dipMode: 1,
      threshold: 35,
      pledgeRatio: 0,
      pledgeRate: 3.0,
      attackAsset: "QQQ",
      tranches: 3,
      interval: 1,
      rebalance: "annual",
      signal: "monthly"
    },
    {
      id: "recipe-permanent-gold",
      tag: "🏛️ 經典永久組合改良（0% 質押對照）：25%×4",
      title: "不借貸極致平穩 × 看見低波代價",
      weightsText: "25% SPY + 25% GLD + 25% SHY + 25% IEF（0% 質押、無抄底）",
      desc: "最純粹的跨資產避險四等分：全期 MDD 壓在極淺的 -13.41%（僅 SPY 四分之一），但 0% 槓桿下 27 年終值 5.59x（6.58%）明顯落後 SPY，作為檢驗兩基金分離定理之經典對照。",
      weights: { SPY: 25, SPLV: 0, MOM_SPMO: 0, VT: 0, "0050_USD": 0, QQQ: 0, SPYG: 0, MOM_MTUM: 0, GLD: 25, SHY: 25, IEF: 25 },
      dipMode: 0,
      threshold: 38,
      pledgeRatio: 0,
      pledgeRate: 3.0,
      attackAsset: "QQQ",
      tranches: 3,
      interval: 1,
      rebalance: "annual",
      signal: "monthly"
    },
    {
      id: "recipe-fav-spy-splv",
      tag: "⭐ 極簡最愛一（含2011前模型）：核心低波 80/20",
      title: "僅 3 檔 ETF 極簡安心陣",
      weightsText: "40% SPY + 40% 低波SPLV + 20% 短債SHY（不質押）",
      desc: "極簡三檔平時穩健持有，最大跌幅較純 SPY 大減約 16 個百分點（約 -34.5%），逢大跌短債轉 QQQ 後年化仍超越純 SPY（註：SPLV 於 2011 年前採歷史低波因子推估）。",
      weights: { SPY: 40, SPLV: 40, MOM_SPMO: 0, VT: 0, "0050_USD": 0, QQQ: 0, SPYG: 0, MOM_MTUM: 0, GLD: 0, SHY: 20, IEF: 0 },
      dipMode: 1,
      threshold: 35,
      pledgeRatio: 0,
      pledgeRate: 3.0,
      attackAsset: "QQQ",
      tranches: 3,
      interval: 1,
      rebalance: "annual",
      signal: "monthly"
    },
    {
      id: "recipe-fav-spy-spmo",
      tag: "🔥 極簡最愛二（含2015前模型）：核心動能 80/20",
      title: "僅 3 檔 ETF 雙引擎強攻陣",
      weightsText: "40% SPY + 40% 動能SPMO + 20% 短債SHY（不質押）",
      desc: "僅 3 檔極簡進攻！大盤搭配動能成長年化報酬衝上約 9.2%～9.4%（註：SPMO 於 2015 年前為動能模型推估；若介意模型回溯可優先採上方真數據路線）。",
      weights: { SPY: 40, SPLV: 0, MOM_SPMO: 40, VT: 0, "0050_USD": 0, QQQ: 0, SPYG: 0, MOM_MTUM: 0, GLD: 0, SHY: 20, IEF: 0 },
      dipMode: 1,
      threshold: 35,
      pledgeRatio: 0,
      pledgeRate: 3.0,
      attackAsset: "QQQ",
      tranches: 3,
      interval: 1,
      rebalance: "annual",
      signal: "monthly"
    }
  ];

  // 目前實驗室狀態（預設載入「真數據雙目標王：台美45/55 + 質押30%」）
  const state = {
    activeRecipeId: SWEET_SPOT_RECIPES[0].id,
    weights: { ...SWEET_SPOT_RECIPES[0].weights },
    dipMode: SWEET_SPOT_RECIPES[0].dipMode,
    threshold: SWEET_SPOT_RECIPES[0].threshold,
    pledgeRatio: SWEET_SPOT_RECIPES[0].pledgeRatio,
    pledgeRate: SWEET_SPOT_RECIPES[0].pledgeRate,
    attackAsset: SWEET_SPOT_RECIPES[0].attackAsset,
    tranches: SWEET_SPOT_RECIPES[0].tranches,
    interval: SWEET_SPOT_RECIPES[0].interval,
    rebalance: SWEET_SPOT_RECIPES[0].rebalance,
    signal: SWEET_SPOT_RECIPES[0].signal,
    logScale: true,
    showDipBand: false
  };

  // 預先計算固定基準組 (100% SPY, 100% QQQ)
  let benchmarkSpyResult = null;
  let benchmarkQqqResult = null;
  let currentSimResult = null;
  let currentNoDipResult = null;

  // ==========================================================================
  // 1. 前端高精準度回測引擎（與 C# BacktestEngine 狀態機邏輯 100% 對齊）
  // ==========================================================================
  function runClientBacktest(cfg) {
    const initialCapital = 10000;
    const rawSum = Object.values(cfg.weights).reduce((a, b) => a + b, 0);
    const normWeights = {};
    if (rawSum > 0) {
      for (const [k, v] of Object.entries(cfg.weights)) {
        if (v > 0) normWeights[k] = v / rawSum;
      }
    } else {
      normWeights.SPY = 1.0;
    }

    const holdings = {};
    for (const [k, w] of Object.entries(normWeights)) {
      holdings[k] = initialCapital * w;
    }
    const attackAsset = cfg.attackAsset || "QQQ";
    if (!(attackAsset in holdings)) holdings[attackAsset] = 0;

    let pendingCash = 0;
    let tranchesRemaining = 0;
    let monthsUntilNextTranche = 0;
    let dipActive = false;
    let recoveryTargetSpyPrice = 0;
    let debt = 0;
    let minMaintRatio = Infinity;
    const totalTranches = cfg.tranches || 3;
    const intervalMonths = cfg.interval || 1;
    const thresholdDecimal = -(Math.abs(cfg.threshold) / 100);
    const pledgeRatio = (cfg.pledgeRatio || 0) / 100;
    const pledgeRate = (cfg.pledgeRate !== undefined ? cfg.pledgeRate : 3.0) / 100;

    let peakEquity = initialCapital;
    let currentPeakIdx = -1;
    let maxDrawdown = 0;
    let mddPeakIdx = -1;
    let mddTroughIdx = 0;

    const n = DATA.periods.length;
    const monthlySeries = new Array(n);
    const triggerEvents = [];

    for (let i = 0; i < n; i++) {
      const ym = DATA.periods[i];
      const monthNum = parseInt(ym.slice(5, 7), 10);

      let startGross = pendingCash;
      for (const k of Object.keys(holdings)) startGross += holdings[k];
      const startEquity = startGross - debt;

      // 1. 當月資產依真實含息總報酬增長；若有質押借款則計提當月利息
      for (const k of Object.keys(holdings)) {
        if (holdings[k] > 0) {
          const r = DATA.returns[k][i];
          holdings[k] *= (1 + r);
        }
      }
      if (debt > 0) {
        debt *= (1 + pledgeRate / 12.0);
      }

      let endGross = pendingCash;
      for (const k of Object.keys(holdings)) endGross += holdings[k];
      const endEquity = Math.max(0, endGross - debt);
      const monthRet = startEquity > 0 ? (endEquity / startEquity) - 1 : 0;

      if (debt > 0.0001) {
        const maintPct = (endGross / debt) * 100;
        if (maintPct < minMaintRatio) minMaintRatio = maintPct;
      }

      if (endEquity >= peakEquity) {
        peakEquity = endEquity;
        currentPeakIdx = i;
      }
      const dd = peakEquity > 0 ? (endEquity / peakEquity) - 1 : 0;
      if (dd < maxDrawdown) {
        maxDrawdown = dd;
        mddPeakIdx = currentPeakIdx;
        mddTroughIdx = i;
      }

      const spyClose = DATA.spyTracker.close[i];
      const spyAth = DATA.spyTracker.ath[i];
      const spyDd = cfg.signal === "daily" ? DATA.spyTracker.dailyWorstDd[i] : DATA.spyTracker.monthDd[i];

      let eventAction = "";

      // 2. 動態逢低賣債／質押加碼狀態機
      if (cfg.dipMode !== 0) {
        if (dipActive) {
          if (spyClose >= recoveryTargetSpyPrice) {
            const repaidDebt = debt;
            // 回到前高：全出進攻部位並償還質押本息，淨值恢復原目標權重
            for (const k of Object.keys(holdings)) holdings[k] = 0;
            pendingCash = 0;
            tranchesRemaining = 0;
            monthsUntilNextTranche = 0;
            debt = 0;
            dipActive = false;
            for (const [k, w] of Object.entries(normWeights)) {
              holdings[k] = endEquity * w;
            }
            eventAction = `SPY 回到前高 (${spyClose.toFixed(2)} >= ${recoveryTargetSpyPrice.toFixed(2)})：獲利了結 ${attackAsset}${repaidDebt > 0 ? ` 並清償質押本息 $${repaidDebt.toFixed(0)}` : ""}，恢復原配置比例`;
            triggerEvents.push({
              ym,
              equity: endEquity,
              monthRet,
              dd,
              spyDd: DATA.spyTracker.monthDd[i],
              qqqWeight: 0,
              note: eventAction,
              type: "recover"
            });
          } else if (tranchesRemaining > 0 && pendingCash > 0) {
            monthsUntilNextTranche--;
            if (monthsUntilNextTranche <= 0) {
              const deployAmt = pendingCash / tranchesRemaining;
              pendingCash -= deployAmt;
              holdings[attackAsset] = (holdings[attackAsset] || 0) + deployAmt;
              tranchesRemaining--;
              monthsUntilNextTranche = intervalMonths;
              const batchNo = totalTranches - tranchesRemaining;
              const qqqW = endEquity > 0 ? holdings[attackAsset] / endEquity : 0;
              eventAction = `買入第 ${batchNo}/${totalTranches} 批 ${attackAsset}（投入 $${deployAmt.toFixed(0)}）`;
              triggerEvents.push({
                ym,
                equity: endEquity,
                monthRet,
                dd,
                spyDd: DATA.spyTracker.monthDd[i],
                qqqWeight: qqqW,
                note: eventAction,
                type: "tranche"
              });
            }
          }
        } else {
          if (spyDd <= thresholdDecimal) {
            let liquidated = 0;
            if (cfg.dipMode === 1) {
              if (holdings.SHY > 0) {
                liquidated += holdings.SHY;
                holdings.SHY = 0;
              }
            } else if (cfg.dipMode === 2) {
              for (const bKey of ["SHY", "IEF", "TLT", "AGG"]) {
                if (holdings[bKey] > 0) {
                  liquidated += holdings[bKey];
                  holdings[bKey] = 0;
                }
              }
            }
            // dipMode === 3 時 liquidated 維持為 0（留債不動，只用質押）

            const borrowAmt = Math.max(0, endEquity * pledgeRatio);
            const totalDeploy = liquidated + borrowAmt;

            if (totalDeploy > 0) {
              debt += borrowAmt;
              dipActive = true;
              recoveryTargetSpyPrice = spyAth;
              const firstTranche = totalDeploy / totalTranches;
              holdings[attackAsset] = (holdings[attackAsset] || 0) + firstTranche;
              pendingCash = totalDeploy - firstTranche;
              tranchesRemaining = totalTranches - 1;
              monthsUntilNextTranche = intervalMonths;
              const curGross = endGross + borrowAmt;
              const maintNow = borrowAmt > 0 ? (curGross / borrowAmt) * 100 : null;
              if (maintNow !== null && maintNow < minMaintRatio) minMaintRatio = maintNow;
              const qqqW = endEquity > 0 ? holdings[attackAsset] / endEquity : 0;
              eventAction = `觸發跌破 ${cfg.threshold}% (SPY ${(spyDd * 100).toFixed(2)}%${liquidated > 0 ? `｜賣債 $${liquidated.toFixed(0)}` : "｜留債不動"}${borrowAmt > 0 ? `＋質押借 $${borrowAmt.toFixed(0)}` : ""})：第 1/${totalTranches} 批買進 ${attackAsset}`;
              triggerEvents.push({
                ym,
                equity: endEquity,
                monthRet,
                dd,
                spyDd,
                qqqWeight: qqqW,
                note: eventAction,
                type: "trigger"
              });
            }
          }
        }
      }

      // 3. 常態再平衡（持有 QQQ 抄底期間暫停將 QQQ 平衡回債券）
      const shouldRebal =
        !dipActive &&
        ((cfg.rebalance === "annual" && monthNum === 12) ||
         (cfg.rebalance === "semiannual" && (monthNum === 6 || monthNum === 12)));

      if (shouldRebal) {
        for (const k of Object.keys(holdings)) holdings[k] = 0;
        for (const [k, w] of Object.entries(normWeights)) {
          holdings[k] = endEquity * w;
        }
      }

      const qqqWeightEnd = endEquity > 0 ? (holdings[attackAsset] || 0) / endEquity : 0;
      monthlySeries[i] = {
        ym,
        equity: endEquity,
        monthRet,
        dd,
        dipActive,
        qqqWeight: qqqWeightEnd
      };
    }

    // 計算 MDD 水下持續月數
    const mddPeakEquity = mddPeakIdx < 0 ? initialCapital : monthlySeries[mddPeakIdx].equity;
    let mddRecoveryIdx = -1;
    for (let i = mddTroughIdx + 1; i < n; i++) {
      if (monthlySeries[i].equity >= mddPeakEquity) {
        mddRecoveryIdx = i;
        break;
      }
    }
    const peakStartIdx = mddPeakIdx < 0 ? 0 : mddPeakIdx;
    const mddMonths = (mddRecoveryIdx >= 0 ? mddRecoveryIdx : (n - 1)) - peakStartIdx;

    // 計算逐年報酬率與各年度內最大跌幅 (Intra-Year MDD)
    const annualReturns = {};
    const annualMdds = {};
    let prevYrEndEquity = initialCapital;
    let curYrTrack = null;
    let yrPeakEq = initialCapital;
    let yrMddMin = 0;

    for (let i = 0; i < n; i++) {
      const yr = parseInt(DATA.periods[i].slice(0, 4), 10);
      if (yr !== curYrTrack) {
        if (curYrTrack !== null) {
          annualMdds[curYrTrack] = yrMddMin;
          prevYrEndEquity = monthlySeries[i - 1].equity;
        }
        curYrTrack = yr;
        yrPeakEq = prevYrEndEquity;
        yrMddMin = 0;
      }

      if (!(yr in annualReturns)) annualReturns[yr] = 1.0;
      annualReturns[yr] *= (1 + monthlySeries[i].monthRet);

      const eq = monthlySeries[i].equity;
      if (eq > yrPeakEq) yrPeakEq = eq;
      const yrDd = yrPeakEq > 0 ? (eq / yrPeakEq) - 1.0 : 0;
      if (yrDd < yrMddMin) yrMddMin = yrDd;
    }
    if (curYrTrack !== null) {
      annualMdds[curYrTrack] = yrMddMin;
    }

    let bestYr = 2000, bestYrRet = -999, worstYr = 2000, worstYrRet = 999;
    for (const yrStr of Object.keys(annualReturns)) {
      const yr = parseInt(yrStr, 10);
      annualReturns[yr] -= 1.0;
      if (annualReturns[yr] > bestYrRet) { bestYrRet = annualReturns[yr]; bestYr = yr; }
      if (annualReturns[yr] < worstYrRet) { worstYrRet = annualReturns[yr]; worstYr = yr; }
    }

    const finalEquity = monthlySeries[n - 1].equity;
    const multiple = finalEquity / initialCapital;
    const years = n / 12.0;
    const cagr = Math.pow(multiple, 1.0 / years) - 1.0;

    // 年化波動度與夏普比率 (超額報酬相對 SHY)
    let sumR = 0, sumEx = 0;
    for (let i = 0; i < n; i++) {
      sumR += monthlySeries[i].monthRet;
      sumEx += (monthlySeries[i].monthRet - DATA.returns.SHY[i]);
    }
    const meanR = sumR / n;
    const meanEx = sumEx / n;
    let varR = 0, varEx = 0;
    for (let i = 0; i < n; i++) {
      const d1 = monthlySeries[i].monthRet - meanR;
      const d2 = (monthlySeries[i].monthRet - DATA.returns.SHY[i]) - meanEx;
      varR += d1 * d1;
      varEx += d2 * d2;
    }
    const annVol = Math.sqrt(varR / (n - 1)) * Math.sqrt(12);
    const sdEx = Math.sqrt(varEx / (n - 1));
    const sharpe = sdEx > 0 ? (meanEx / sdEx) * Math.sqrt(12) : 0;
    const calmar = maxDrawdown < 0 ? cagr / Math.abs(maxDrawdown) : 0;

    function subCagr(y1, y2) {
      let p = 1.0, cnt = 0;
      for (let y = y1; y <= y2; y++) { p *= (1 + annualReturns[y]); cnt++; }
      return Math.pow(p, 1.0 / cnt) - 1.0;
    }

    return {
      normWeights,
      finalEquity,
      multiple,
      cagr,
      maxDrawdown,
      mddPeakYm: mddPeakIdx < 0 ? "1999-12" : DATA.periods[mddPeakIdx],
      mddTroughYm: DATA.periods[mddTroughIdx],
      mddRecoveryYm: mddRecoveryIdx >= 0 ? DATA.periods[mddRecoveryIdx] : "未完全復甦",
      mddMonths,
      annVol,
      sharpe,
      calmar,
      bestYr,
      bestYrRet,
      worstYr,
      worstYrRet,
      ret2022: annualReturns[2022] || 0,
      sub00_09: subCagr(2000, 2009),
      sub10_19: subCagr(2010, 2019),
      sub20_26: subCagr(2020, 2026),
      minMaintRatio: minMaintRatio < 1e8 ? minMaintRatio : null,
      monthlySeries,
      annualReturns,
      annualMdds,
      triggerEvents
    };
  }

  // ==========================================================================
  // 2. 初始化 UI 元件（滑桿進度同步、醍醐味推薦卡、分頁與主題切換）
  // ==========================================================================
  function syncRangeProgress(inputEl) {
    inputEl.style.setProperty("--attr-min", inputEl.min || 0);
    inputEl.style.setProperty("--attr-max", inputEl.max || 100);
    inputEl.style.setProperty("--control-value", inputEl.value);
  }

  function initSliders() {
    const container = document.getElementById("asset-sliders-container");
    container.innerHTML = "";
    for (const meta of ASSET_META) {
      const val = state.weights[meta.key] || 0;
      const item = document.createElement("div");
      item.className = "slider-item";
      item.innerHTML = `
        <div class="slider-label-row">
          <label for="slider-${meta.key}">${meta.label}</label>
          <span class="slider-val-badge" id="val-${meta.key}">${val}%</span>
        </div>
        <input type="range" id="slider-${meta.key}" data-asset="${meta.key}"
               min="0" max="100" step="5" value="${val}" aria-valuetext="${val}%">
      `;
      container.appendChild(item);
      const slider = item.querySelector("input");
      syncRangeProgress(slider);
      slider.addEventListener("input", () => {
        const v = parseInt(slider.value, 10);
        state.weights[meta.key] = v;
        state.activeRecipeId = null;
        slider.setAttribute("aria-valuetext", `${v}%`);
        document.getElementById(`val-${meta.key}`).textContent = `${v}%`;
        syncRangeProgress(slider);
        updateAllSimulationViews();
      });
    }

    const thRange = document.getElementById("threshold-range");
    syncRangeProgress(thRange);
    thRange.addEventListener("input", () => {
      state.threshold = parseInt(thRange.value, 10);
      state.activeRecipeId = null;
      thRange.setAttribute("aria-valuetext", `跌破 ${state.threshold}%`);
      document.getElementById("threshold-val-text").textContent = `-${state.threshold}%`;
      syncRangeProgress(thRange);
      updateAllSimulationViews();
    });

    const pledgeRange = document.getElementById("pledge-ratio-range");
    if (pledgeRange) {
      syncRangeProgress(pledgeRange);
      pledgeRange.addEventListener("input", () => {
        state.pledgeRatio = parseInt(pledgeRange.value, 10);
        state.activeRecipeId = null;
        pledgeRange.setAttribute("aria-valuetext", `${state.pledgeRatio}%`);
        document.getElementById("pledge-ratio-val-text").textContent = `${state.pledgeRatio}%`;
        syncRangeProgress(pledgeRange);
        updateAllSimulationViews();
      });
    }

    document.getElementById("pledge-rate-select")?.addEventListener("change", (e) => {
      state.pledgeRate = parseFloat(e.target.value);
      state.activeRecipeId = null;
      updateAllSimulationViews();
    });

    document.getElementById("attack-asset-select")?.addEventListener("change", (e) => {
      state.attackAsset = e.target.value;
      state.activeRecipeId = null;
      updateAllSimulationViews();
    });

    document.getElementById("dip-mode-select").addEventListener("change", (e) => {
      state.dipMode = parseInt(e.target.value, 10);
      state.activeRecipeId = null;
      updateAllSimulationViews();
    });

    document.getElementById("tranche-count-select").addEventListener("change", (e) => {
      state.tranches = parseInt(e.target.value, 10);
      state.activeRecipeId = null;
      updateAllSimulationViews();
    });

    document.getElementById("tranche-interval-select").addEventListener("change", (e) => {
      state.interval = parseInt(e.target.value, 10);
      state.activeRecipeId = null;
      updateAllSimulationViews();
    });

    document.getElementById("rebalance-select").addEventListener("change", (e) => {
      state.rebalance = e.target.value;
      state.activeRecipeId = null;
      updateAllSimulationViews();
    });

    document.getElementById("trigger-signal-select").addEventListener("change", (e) => {
      state.signal = e.target.value;
      state.activeRecipeId = null;
      updateAllSimulationViews();
    });

    document.getElementById("log-scale-toggle").addEventListener("change", (e) => {
      state.logScale = e.target.checked;
      drawEquityChart();
    });

    const bandToggle = document.getElementById("show-dip-band-toggle");
    if (bandToggle) {
      bandToggle.checked = state.showDipBand;
      bandToggle.addEventListener("change", (e) => {
        state.showDipBand = e.target.checked;
        drawEquityChart();
      });
    }

    document.getElementById("normalize-btn").addEventListener("click", () => {
      const sum = Object.values(state.weights).reduce((a, b) => a + b, 0);
      if (sum <= 0) return;
      let running = 0;
      const activeKeys = ASSET_META.map(m => m.key).filter(k => state.weights[k] > 0);
      activeKeys.forEach((k, idx) => {
        if (idx === activeKeys.length - 1) {
          state.weights[k] = Math.max(0, 100 - running);
        } else {
          const rounded = Math.round((state.weights[k] / sum) * 20) * 5;
          state.weights[k] = rounded;
          running += rounded;
        }
      });
      applyStateToControls();
      updateAllSimulationViews();
    });
  }

  function applyStateToControls() {
    for (const meta of ASSET_META) {
      const val = state.weights[meta.key] || 0;
      const slider = document.getElementById(`slider-${meta.key}`);
      if (slider) {
        slider.value = String(val);
        slider.setAttribute("aria-valuetext", `${val}%`);
        document.getElementById(`val-${meta.key}`).textContent = `${val}%`;
        syncRangeProgress(slider);
      }
    }
    const thRange = document.getElementById("threshold-range");
    thRange.value = String(state.threshold);
    document.getElementById("threshold-val-text").textContent = `-${state.threshold}%`;
    syncRangeProgress(thRange);

    document.getElementById("dip-mode-select").value = String(state.dipMode);
    const pledgeRange = document.getElementById("pledge-ratio-range");
    if (pledgeRange) {
      pledgeRange.value = String(state.pledgeRatio);
      pledgeRange.setAttribute("aria-valuetext", `${state.pledgeRatio}%`);
      document.getElementById("pledge-ratio-val-text").textContent = `${state.pledgeRatio}%`;
      syncRangeProgress(pledgeRange);
    }
    const pledgeRateEl = document.getElementById("pledge-rate-select");
    if (pledgeRateEl) pledgeRateEl.value = String(state.pledgeRate);
    const attackEl = document.getElementById("attack-asset-select");
    if (attackEl) attackEl.value = state.attackAsset;

    document.getElementById("tranche-count-select").value = String(state.tranches);
    document.getElementById("tranche-interval-select").value = String(state.interval);
    document.getElementById("rebalance-select").value = state.rebalance;
    document.getElementById("trigger-signal-select").value = state.signal;
  }

  function renderRecipeCards() {
    const container = document.getElementById("recipe-cards-container");
    container.innerHTML = "";
    for (const r of SWEET_SPOT_RECIPES) {
      const sim = runClientBacktest(r);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "recipe-card" + (state.activeRecipeId === r.id ? " is-active" : "");
      btn.dataset.recipeId = r.id;
      const savedDd = ((Math.abs(benchmarkSpyResult.maxDrawdown) - Math.abs(sim.maxDrawdown)) * 100);
      const totRetPct = (sim.multiple - 1) * 100;
      const spyTotPct = (benchmarkSpyResult.multiple - 1) * 100;
      const totDiffPct = totRetPct - spyTotPct;
      btn.innerHTML = `
        <div>
          <span class="recipe-tag">${r.tag}</span>
          <h3 class="recipe-title">${r.title}</h3>
          <p class="recipe-weights">${r.weightsText}</p>
          <p class="recipe-desc">${r.desc}</p>
        </div>
        <div class="recipe-metrics">
          <div class="rm-item">
            <span class="rm-label">年化／總報酬</span>
            <span class="rm-val text-pos">${(sim.cagr * 100).toFixed(2)}%</span>
            <small class="text-pos" style="font-weight:700">${totRetPct >= 0 ? "+" : ""}${Math.round(totRetPct).toLocaleString()}%</small>
          </div>
          <div class="rm-item">
            <span class="rm-label">最大跌幅保護</span>
            <span class="rm-val text-gold">${(sim.maxDrawdown * 100).toFixed(2)}%</span>
            <small class="${savedDd >= 0 ? "text-pos" : "text-neg"}">${savedDd >= 0 ? `較SPY少跌 ${savedDd.toFixed(1)}%` : `較SPY多跌 ${Math.abs(savedDd).toFixed(1)}%`}</small>
          </div>
          <div class="rm-item">
            <span class="rm-label">對標全押 SPY</span>
            <span class="rm-val ${totDiffPct >= 0 ? "text-pos" : "text-neg"}">${totDiffPct >= 0 ? "+" : ""}${Math.round(totDiffPct).toLocaleString()}%</span>
            <small style="color:var(--text-secondary)">SPY總報酬 +${Math.round(spyTotPct)}%</small>
          </div>
        </div>
      `;
      btn.addEventListener("click", () => {
        state.activeRecipeId = r.id;
        state.weights = { ...r.weights };
        state.dipMode = r.dipMode;
        state.threshold = r.threshold;
        state.pledgeRatio = r.pledgeRatio || 0;
        state.pledgeRate = r.pledgeRate || 3.0;
        state.attackAsset = r.attackAsset || "QQQ";
        state.tranches = r.tranches;
        state.interval = r.interval;
        state.rebalance = r.rebalance;
        state.signal = r.signal;
        applyStateToControls();
        activateTab(document.getElementById("tab-simulator"));
        updateAllSimulationViews();
      });
      container.appendChild(btn);
    }
  }

  // ==========================================================================
  // 3. 分頁控制（無障礙方向鍵導覽 + hidden="until-found" 同步）
  // ==========================================================================
  function activateTab(selectedTab) {
    const tabs = [...document.querySelectorAll('[role="tab"]')];
    for (const tab of tabs) {
      const isSelected = tab === selectedTab;
      tab.setAttribute("aria-selected", isSelected ? "true" : "false");
      const panel = document.getElementById(tab.dataset.panel);
      if (isSelected) {
        panel.removeAttribute("hidden");
      } else {
        panel.setAttribute("hidden", "until-found");
      }
    }
    selectedTab.scrollIntoView({ block: "nearest", inline: "nearest" });
    requestAnimationFrame(() => {
      drawEquityChart();
      drawDrawdownChart();
      drawAnnualMddChart();
      drawFrontierChart();
    });
  }

  function initTabs() {
    const tabs = [...document.querySelectorAll('[role="tab"]')];
    tabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => activateTab(tab));
      tab.addEventListener("keydown", (e) => {
        let nextIdx = -1;
        if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
        else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = tabs.length - 1;
        if (nextIdx >= 0) {
          e.preventDefault();
          tabs[nextIdx].focus();
          activateTab(tabs[nextIdx]);
        }
      });

      const panel = document.getElementById(tab.dataset.panel);
      panel.addEventListener("beforematch", () => activateTab(tab));
    });
  }

  // ==========================================================================
  // 4. 主題切換（遵循 Modern Web Guidance dark-mode-toggle）
  // ==========================================================================
  function initThemeToggle() {
    const meta = document.querySelector('meta[name="color-scheme"]');
    const btn = document.getElementById("theme-toggle-btn");
    const mq = window.matchMedia("(prefers-color-scheme: dark)");

    function isCurrentlyDark() {
      if (meta.content === "dark") return true;
      if (meta.content === "light") return false;
      return mq.matches;
    }

    function updateLabel() {
      document.getElementById("theme-toggle-label").textContent =
        isCurrentlyDark() ? "☀️ 切換為淺色主題" : "🌙 切換為深色看盤主題";
    }

    btn.addEventListener("click", () => {
      const target = isCurrentlyDark() ? "light" : "dark";
      const sys = mq.matches ? "dark" : "light";
      try {
        if (target === sys) {
          localStorage.removeItem("color-scheme");
          meta.content = "light dark";
        } else {
          localStorage.setItem("color-scheme", target);
          meta.content = target;
        }
      } catch (_) {
        meta.content = target;
      }
      updateLabel();
      requestAnimationFrame(() => {
        drawEquityChart();
        drawDrawdownChart();
        drawAnnualMddChart();
        drawFrontierChart();
      });
    });

    mq.addEventListener("change", () => {
      updateLabel();
      drawEquityChart();
      drawDrawdownChart();
      drawFrontierChart();
    });

    updateLabel();
  }

  // ==========================================================================
  // 5. 更新模擬結果 KPI、醍醐味診斷、觸發帳本與動態年/月表
  // ==========================================================================
  function fmtPct(val, digits = 2, showPlus = true) {
    const p = val * 100;
    const sign = showPlus && p > 0 ? "+" : "";
    return `${sign}${p.toFixed(digits)}%`;
  }

  function updateAllSimulationViews() {
    const sum = Object.values(state.weights).reduce((a, b) => a + b, 0);
    const sumEl = document.getElementById("weight-total-text");
    sumEl.textContent = `${sum}%`;
    sumEl.className = sum === 100 ? "text-pos" : "text-gold";
    document.getElementById("weight-warning").hidden = (sum === 100);

    document.querySelectorAll(".recipe-card").forEach(card => {
      card.classList.toggle("is-active", card.dataset.recipeId === state.activeRecipeId);
    });

    currentSimResult = runClientBacktest(state);
    currentNoDipResult = runClientBacktest({ ...state, dipMode: 0, pledgeRatio: 0 });

    renderBenchmarkCompareBanner();
    renderKpiCards();
    renderSweetSpotDiagnosis();
    renderStrategyMddAuditPanel();
    renderSimAnnualSummaryTable();
    renderTriggerLogTable();
    renderMatrixCrisisMddTable();
    renderAnnualComparisonTable();
    renderMonthlyDataTable();
    drawEquityChart();
    drawDrawdownChart();
    drawAnnualMddChart();
    drawFrontierChart();
  }

  function renderBenchmarkCompareBanner() {
    const el = document.getElementById("benchmark-compare-container");
    if (!el) return;
    const spy = benchmarkSpyResult;
    const qqq = benchmarkQqqResult;
    const cur = currentSimResult;

    const activeRec = SWEET_SPOT_RECIPES.find(r => r.id === state.activeRecipeId);
    const curTitle = activeRec ? activeRec.tag : "★ 您目前的自訂配置比例";

    const diffSpyCagrNum = (cur.cagr - spy.cagr) * 100;
    const diffQqqCagrNum = (cur.cagr - qqq.cagr) * 100;
    const spyTotPct = (spy.multiple - 1) * 100;
    const qqqTotPct = (qqq.multiple - 1) * 100;
    const curTotPct = (cur.multiple - 1) * 100;
    const diffSpyTot = curTotPct - spyTotPct;
    const savedSpyMddNum = (Math.abs(spy.maxDrawdown) - Math.abs(cur.maxDrawdown)) * 100;
    const savedQqqMddNum = (Math.abs(qqq.maxDrawdown) - Math.abs(cur.maxDrawdown)) * 100;

    el.innerHTML = `
      <div class="bm-card bm-spy">
        <div class="bm-head">
          <h3 class="bm-title">基準一：100% 全投入 SPY（標普 500）</h3>
          <span class="bm-badge">純大盤買進持有</span>
        </div>
        <div class="bm-stats">
          <div class="rm-item"><span class="rm-label">年化 / 27年總報酬</span><span class="rm-val">${(spy.cagr * 100).toFixed(2)}%</span><small class="text-pos" style="font-weight:700">+${spyTotPct.toFixed(1)}%</small></div>
          <div class="rm-item"><span class="rm-label">最大跌幅 (腰斬)</span><span class="rm-val text-neg">${(spy.maxDrawdown * 100).toFixed(2)}%</span></div>
          <div class="rm-item"><span class="rm-label">終值 / 套牢期</span><span class="rm-val">${spy.multiple.toFixed(2)}x <small style="font-weight:500;color:var(--text-secondary)">(${spy.mddMonths}月)</small></span></div>
        </div>
        <p class="bm-note">全期間總報酬 +${spyTotPct.toFixed(1)}%；2008 單年重挫 -36.8% 與長達 4.4 年套牢考驗人性。</p>
      </div>

      <div class="bm-card bm-qqq">
        <div class="bm-head">
          <h3 class="bm-title">基準二：100% 全投入 QQQ（那指 100）</h3>
          <span class="bm-badge">純科技股買進持有</span>
        </div>
        <div class="bm-stats">
          <div class="rm-item"><span class="rm-label">年化 / 27年總報酬</span><span class="rm-val">${(qqq.cagr * 100).toFixed(2)}%</span><small class="text-pos" style="font-weight:700">+${qqqTotPct.toFixed(1)}%</small></div>
          <div class="rm-item"><span class="rm-label">最大跌幅 (崩潰)</span><span class="rm-val text-neg">${(qqq.maxDrawdown * 100).toFixed(2)}%</span></div>
          <div class="rm-item"><span class="rm-label">終值 / 套牢期</span><span class="rm-val">${qqq.multiple.toFixed(2)}x <small style="font-weight:500;color:var(--text-secondary)">(${qqq.mddMonths}月)</small></span></div>
        </div>
        <p class="bm-note">2000 泡沫暴跌逾八成，水下套牢長達 14.6 年才回到原點。</p>
      </div>

      <div class="bm-card bm-active-route">
        <div class="bm-head">
          <h3 class="bm-title">${curTitle}</h3>
          <span class="bm-badge" style="color:var(--accent)">對標全押 SPY（不管漲跌）</span>
        </div>
        <div class="bm-stats">
          <div class="rm-item"><span class="rm-label">年化 / 27年總報酬</span><span class="rm-val text-pos">${(cur.cagr * 100).toFixed(2)}%</span><small class="${curTotPct >= 0 ? "text-pos" : "text-neg"}" style="font-weight:700">${curTotPct >= 0 ? "+" : ""}${curTotPct.toFixed(1)}%</small></div>
          <div class="rm-item"><span class="rm-label">最大跌幅保護</span><span class="rm-val text-gold">${(cur.maxDrawdown * 100).toFixed(2)}%</span></div>
          <div class="rm-item"><span class="rm-label">終值 / 套牢期</span><span class="rm-val">${cur.multiple.toFixed(2)}x <small style="font-weight:500;color:var(--text-secondary)">(${cur.mddMonths}月)</small></span></div>
        </div>
        <p class="bm-note">
          <strong>對決全押 SPY：</strong>總報酬 <strong class="${diffSpyTot >= 0 ? "text-pos" : "text-neg"}">${diffSpyTot >= 0 ? "+" : ""}${diffSpyTot.toFixed(1)}%</strong>（年化 <strong class="${diffSpyCagrNum >= 0 ? "text-pos" : "text-neg"}">${diffSpyCagrNum >= 0 ? "+" : ""}${diffSpyCagrNum.toFixed(2)}%</strong>｜對 QQQ ${diffQqqCagrNum >= 0 ? "+" : ""}${diffQqqCagrNum.toFixed(2)}%），最大跌幅 <strong class="${savedSpyMddNum >= 0 ? "text-pos" : "text-neg"}">${savedSpyMddNum >= 0 ? `比 SPY 少跌 ${savedSpyMddNum.toFixed(1)}%` : `比 SPY 多跌 ${Math.abs(savedSpyMddNum).toFixed(1)}%`}</strong>（比 QQQ 少跌 ${savedQqqMddNum.toFixed(1)}%）。
        </p>
      </div>
    `;
  }

  function renderKpiCards() {
    const s = currentSimResult;
    const spy = benchmarkSpyResult;
    const noDip = currentNoDipResult;

    const cagrDiffSpy = (s.cagr - spy.cagr) * 100;
    const totRetPct = (s.multiple - 1) * 100;
    const spyTotRetPct = (spy.multiple - 1) * 100;
    const totDiffSpy = totRetPct - spyTotRetPct;
    const cagrDiffDip = (s.cagr - noDip.cagr) * 100;
    const mddSavedSpy = (Math.abs(spy.maxDrawdown) - Math.abs(s.maxDrawdown)) * 100;

    const container = document.getElementById("kpi-cards-container");
    container.innerHTML = `
      <div class="kpi-card kpi-highlight">
        <div class="kpi-label">年化報酬率 (CAGR)</div>
        <div class="kpi-value ${s.cagr >= spy.cagr ? "text-pos" : ""}">${(s.cagr * 100).toFixed(2)}%</div>
        <div class="kpi-delta ${cagrDiffSpy >= 0 ? "text-pos" : "text-neg"}">
          對標全押 SPY (${(spy.cagr * 100).toFixed(2)}%)：${cagrDiffSpy >= 0 ? "+" : ""}${cagrDiffSpy.toFixed(2)}%
        </div>
      </div>
      <div class="kpi-card kpi-highlight">
        <div class="kpi-label">27 年累積總報酬 % (${s.multiple.toFixed(2)}x)</div>
        <div class="kpi-value ${totRetPct >= spyTotRetPct ? "text-pos" : ""}">${totRetPct >= 0 ? "+" : ""}${totRetPct.toFixed(1)}%</div>
        <div class="kpi-delta ${totDiffSpy >= 0 ? "text-pos" : "text-neg"}">
          對標全押 SPY (+${spyTotRetPct.toFixed(1)}%)：${totDiffSpy >= 0 ? "+" : ""}${totDiffSpy.toFixed(1)}%｜${s.minMaintRatio ? `維持率 <strong>${s.minMaintRatio.toFixed(0)}%</strong>` : `終值 $${Math.round(s.finalEquity).toLocaleString()}`}
        </div>
      </div>
      <div class="kpi-card kpi-highlight">
        <div class="kpi-label">最大跌幅保護 (MDD)</div>
        <div class="kpi-value text-gold">${(s.maxDrawdown * 100).toFixed(2)}%</div>
        <div class="kpi-delta ${mddSavedSpy >= 0 ? "text-pos" : "text-neg"}">
          較全押 SPY (-50.78%) ${mddSavedSpy >= 0 ? `少跌 ${mddSavedSpy.toFixed(2)}%` : `多跌 ${Math.abs(mddSavedSpy).toFixed(2)}%`}
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">最長水下套牢月數</div>
        <div class="kpi-value">${s.mddMonths} 個月</div>
        <div class="kpi-delta">純 SPY 為 ${spy.mddMonths} 個月｜抄底增益 ${cagrDiffDip >= 0 ? "+" : ""}${cagrDiffDip.toFixed(2)}%/年</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">卡瑪比率 / 夏普比率</div>
        <div class="kpi-value">${s.calmar.toFixed(2)} <span style="font-size:0.95rem;font-weight:600;color:var(--text-secondary)">/ ${s.sharpe.toFixed(2)}</span></div>
        <div class="kpi-delta">純 SPY 卡瑪 0.15 / 夏普 0.40｜波動 ${(s.annVol * 100).toFixed(1)}%</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">最慘單一年度體感</div>
        <div class="kpi-value ${s.worstYrRet > -0.15 ? "text-pos" : "text-neg"}">${fmtPct(s.worstYrRet, 2)}</div>
        <div class="kpi-delta">發生於 ${s.worstYr} 年（2022 升息年：${fmtPct(s.ret2022, 2)}）</div>
      </div>
    `;
  }

  function renderSweetSpotDiagnosis() {
    const s = currentSimResult;
    const spy = benchmarkSpyResult;
    const bondWeight = ((s.normWeights.SHY || 0) + (s.normWeights.IEF || 0) + (s.normWeights.TLT || 0) + (s.normWeights.AGG || 0)) * 100;
    const eqWeight = 100 - bondWeight;

    let verdict = "";
    const maintBadge = s.minMaintRatio
      ? `（危機質押期間最低總資產擔保維持率為 <strong>${s.minMaintRatio.toFixed(0)}%</strong>，遠高於券商追繳警戒線 130%）`
      : "";
    if (s.cagr >= spy.cagr && s.maxDrawdown >= -0.26) {
      verdict = `🏆 <strong>達成「真．雙目標醍醐味」！</strong> 27 年最大跌幅壓低至 <strong>${(s.maxDrawdown * 100).toFixed(2)}%</strong>（達成純 SPY 一半以下回檔保護！比 SPY 少跌 ${((Math.abs(spy.maxDrawdown) - Math.abs(s.maxDrawdown)) * 100).toFixed(1)} 個百分點），同時年化報酬達 <strong>${(s.cagr * 100).toFixed(2)}%（${s.multiple.toFixed(2)}x）</strong> 擊敗大盤${maintBadge}！`;
    } else if (s.cagr >= spy.cagr && s.maxDrawdown >= -0.35) {
      verdict = `✅ <strong>達成效率前緣超越大盤！</strong> 年化報酬率 <strong>${(s.cagr * 100).toFixed(2)}%（${s.multiple.toFixed(2)}x）</strong> 勝過純 SPY，最大跌幅降至 <strong>${(s.maxDrawdown * 100).toFixed(2)}%</strong>${maintBadge}。`;
    } else if (s.maxDrawdown < -0.38) {
      verdict = `⚠️ <strong>最大跌幅偏深警示（${(s.maxDrawdown * 100).toFixed(2)}%）</strong>：目前公債比例或質押觸發門檻（-${state.threshold}%）過早放大波動；建議把公債拉高至 40%～55%，且有質押時忍到 -35%～-38% 再扣板機${maintBadge}。`;
    } else {
      verdict = `🛡️ <strong>極高防禦安全性（最大跌幅 ${(s.maxDrawdown * 100).toFixed(2)}%）</strong>：回檔保護已達純 SPY 一半水準${maintBadge}，年化報酬為 ${(s.cagr * 100).toFixed(2)}%（${s.multiple.toFixed(2)}x）。若要貼近或超越純 SPY，可將模式切換為「全賣公債轉進」搭配 30% 危機質押。`;
    }

    document.getElementById("sweet-spot-diagnosis").innerHTML = `
      <div>${verdict}</div>
      <div class="subperiod-pills">
        <span class="sub-pill">📌 <strong>2000–2009 泡沫與海嘯十年</strong>：年化 <strong>${fmtPct(s.sub00_09)}</strong>（同期純 SPY 為 ${fmtPct(spy.sub00_09)}）</span>
        <span class="sub-pill">📌 <strong>2010–2019 擴張長牛十年</strong>：年化 <strong>${fmtPct(s.sub10_19)}</strong>（同期純 SPY 為 ${fmtPct(spy.sub10_19)}）</span>
        <span class="sub-pill">📌 <strong>2020–2026 疫情升息近七年（常態持有期）</strong>：年化 <strong>${fmtPct(s.sub20_26)}</strong>（同期純 SPY 為 ${fmtPct(spy.sub20_26)}）</span>
      </div>
    `;

    window.__LATEST_SIM_STATE__ = { s, spy, state };
    if (typeof window.renderCrossAssetEras === "function") {
      window.renderCrossAssetEras({ s, spy, state });
    }
  }

  function extractTopEpisodes(monthlySeries, initialCapital, topCount = 5) {
    const raw = [];
    let peakEq = initialCapital;
    let peakYm = "1999-12";
    let inDd = false;
    let worstDepth = 0;
    let troughYm = peakYm;

    for (let i = 0; i < monthlySeries.length; i++) {
      const m = monthlySeries[i];
      if (m.equity >= peakEq) {
        if (inDd && worstDepth < 0) {
          const pkIdx = peakYm === "1999-12" ? -1 : DATA.periods.indexOf(peakYm);
          raw.push({ peakYm, troughYm, recoveryYm: m.ym, depth: worstDepth, months: i - pkIdx });
        }
        peakEq = m.equity;
        peakYm = m.ym;
        inDd = false;
        worstDepth = 0;
      } else {
        inDd = true;
        const dd = peakEq > 0 ? (m.equity / peakEq) - 1 : 0;
        if (dd < worstDepth) {
          worstDepth = dd;
          troughYm = m.ym;
        }
      }
    }
    if (inDd && worstDepth < 0) {
      const lastIdx = monthlySeries.length - 1;
      const pkIdx = peakYm === "1999-12" ? -1 : DATA.periods.indexOf(peakYm);
      raw.push({ peakYm, troughYm, recoveryYm: null, depth: worstDepth, months: lastIdx - pkIdx });
    }
    return raw.sort((a, b) => a.depth - b.depth).slice(0, topCount);
  }

  function summarizeAnnualMddDist(annualMdds) {
    const vals = Object.values(annualMdds);
    const total = vals.length || 1;
    const avg = vals.reduce((a, b) => a + b, 0) / total;
    const worst = vals.reduce((a, b) => Math.min(a, b), 0);
    return {
      total,
      avg,
      worst,
      under5: vals.filter(d => d >= -0.05).length,
      b5to15: vals.filter(d => d < -0.05 && d >= -0.15).length,
      b15to25: vals.filter(d => d < -0.15 && d >= -0.25).length,
      over25: vals.filter(d => d < -0.25).length
    };
  }

  function renderStrategyMddAuditPanel() {
    const el = document.getElementById("strategy-mdd-audit-container");
    if (!el) return;
    const s = currentSimResult;
    const noDip = currentNoDipResult;
    const spy = benchmarkSpyResult;

    const curDist = summarizeAnnualMddDist(s.annualMdds);
    const noDipDist = summarizeAnnualMddDist(noDip.annualMdds);
    const spyDist = summarizeAnnualMddDist(spy.annualMdds);
    const episodes = extractTopEpisodes(s.monthlySeries, 10000, 5);

    const rows = [
      { label: "超穩年 (≤ 5%)", c: curDist.under5, sc: spyDist.under5, color: "var(--pos)" },
      { label: "可控年 (5%～15%)", c: curDist.b5to15, sc: spyDist.b5to15, color: "var(--accent)" },
      { label: "警戒年 (15%～25%)", c: curDist.b15to25, sc: spyDist.b15to25, color: "var(--gold)" },
      { label: "重挫年 (> 25%)", c: curDist.over25, sc: spyDist.over25, color: "var(--neg)" }
    ];

    el.innerHTML = `
      <div class="mdd-audit-card">
        <h4>🛡️ 策略年度內 MDD 壓力分佈體檢（2000–2026 共 27 年）</h4>
        <p class="mdd-audit-sub">檢驗此策略在每一個獨立年度內所承受的回撤深度頻率，對比同比例無抄底與 100% SPY。</p>
        <div class="mdd-summary-pills">
          <div class="mdd-pill-box">
            <span class="mdd-pill-label">27 年平均年度 MDD</span>
            <span class="mdd-pill-val text-gold">${(curDist.avg * 100).toFixed(2)}%</span>
          </div>
          <div class="mdd-pill-box">
            <span class="mdd-pill-label">無抄底平均年 MDD</span>
            <span class="mdd-pill-val">${(noDipDist.avg * 100).toFixed(2)}%</span>
          </div>
          <div class="mdd-pill-box">
            <span class="mdd-pill-label">100% SPY 平均年 MDD</span>
            <span class="mdd-pill-val text-neg">${(spyDist.avg * 100).toFixed(2)}%</span>
          </div>
        </div>
        <div class="mdd-dist-list">
          ${rows.map(r => `
            <div class="mdd-dist-row">
              <span>${r.label}</span>
              <div class="mdd-bar-track"><div class="mdd-bar-fill" style="width:${(r.c / curDist.total) * 100}%;background:${r.color}"></div></div>
              <span style="text-align:end"><strong>${r.c} 年</strong> <small style="color:var(--text-secondary)">(SPY ${r.sc} 年)</small></span>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="mdd-audit-card">
        <h4>📉 策略歷史前 5 大獨立深跌波段明細（Peak → Trough → 創高復甦）</h4>
        <p class="mdd-audit-sub">除全期最深這一次外，同步檢視其他 4 次股災波段的跌幅與套牢解套月數。</p>
        <table class="mdd-ep-table">
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">波段 MDD</th>
              <th scope="col">高點 → 谷底</th>
              <th scope="col">復甦創高</th>
              <th scope="col">套牢</th>
            </tr>
          </thead>
          <tbody>
            ${episodes.length === 0 ? `<tr><td colspan="5" style="text-align:center">無水下回撤紀錄</td></tr>` : episodes.map((ep, idx) => `
              <tr>
                <th scope="row">#${idx + 1}</th>
                <td class="${ep.depth <= -0.25 ? "text-neg" : "text-gold"}"><strong>${(ep.depth * 100).toFixed(2)}%</strong></td>
                <td>${ep.peakYm} → ${ep.troughYm}</td>
                <td>${ep.recoveryYm || "尚未復甦"}</td>
                <td><strong>${ep.months} 月</strong></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderTriggerLogTable() {
    const tbody = document.getElementById("trigger-events-tbody");
    const events = currentSimResult.triggerEvents;
    if (events.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--text-secondary)">目前設定未觸發任何賣債轉買 QQQ 事件（可能已關閉抄底、未配置可賣出之公債、或門檻過深）。</td></tr>`;
      return;
    }
    tbody.innerHTML = events.map(ev => `
      <tr>
        <th scope="row">${ev.ym}</th>
        <td>$${Math.round(ev.equity).toLocaleString()}</td>
        <td class="${ev.monthRet >= 0 ? "text-pos" : "text-neg"}">${fmtPct(ev.monthRet)}</td>
        <td class="text-neg">${fmtPct(ev.dd, 2, false)}</td>
        <td class="text-neg">${fmtPct(ev.spyDd, 2, false)}</td>
        <td><strong>${(ev.qqqWeight * 100).toFixed(1)}%</strong></td>
        <td style="text-align:start;white-space:normal;min-inline-size:280px">${ev.note}</td>
      </tr>
    `).join("");
  }

  // ==========================================================================
  // 6. 高解析度互動式 Canvas 圖表繪製（含滑鼠懸停十字準線 Tooltip）
  // ==========================================================================
  function setupHiDpiCanvas(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const cssW = rect.width || canvas.width;
    const cssH = Math.round(cssW * (canvas.getAttribute("height") / canvas.getAttribute("width")));
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: cssW, h: cssH };
  }

  function isDarkSchemeActive() {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta && meta.content === "dark") return true;
    if (meta && meta.content === "light") return false;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  function getThemeColors() {
    if (isDarkSchemeActive()) {
      return {
        text: "#f1f5f9",
        muted: "#94a3b8",
        grid: "rgba(148, 163, 184, 0.18)",
        border: "#334155",
        accent: "#60a5fa",
        accentFill: "rgba(96, 165, 250, 0.24)",
        spyLine: "#cbd5e1",
        spyFill: "rgba(203, 213, 225, 0.12)",
        pos: "#34d399",
        neg: "#f87171",
        gold: "#fbbf24"
      };
    }
    return {
      text: "#0f172a",
      muted: "#475569",
      grid: "rgba(100, 116, 139, 0.18)",
      border: "#cbd5e1",
      accent: "#1d4ed8",
      accentFill: "rgba(29, 78, 216, 0.18)",
      spyLine: "#64748b",
      spyFill: "rgba(100, 116, 139, 0.12)",
      pos: "#047857",
      neg: "#b91c1c",
      gold: "#d97706"
    };
  }

  function drawEquityChart() {
    const canvas = document.getElementById("equity-chart-canvas");
    if (!canvas || canvas.offsetParent === null) return;
    const { ctx, w, h } = setupHiDpiCanvas(canvas);
    const colors = getThemeColors();

    const pad = { top: 20, right: 24, bottom: 32, left: 68 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;
    if (pw <= 10 || ph <= 10) return;

    ctx.clearRect(0, 0, w, h);

    const n = DATA.periods.length;
    const sCur = currentSimResult.monthlySeries;
    const sNoDip = currentNoDipResult.monthlySeries;
    const sSpy = benchmarkSpyResult.monthlySeries;
    const sQqq = benchmarkQqqResult.monthlySeries;

    const useLog = state.logScale;
    const tx = (v) => useLog ? Math.log10(Math.max(v, 100)) : v;

    let minV = Infinity, maxV = -Infinity;
    for (let i = 0; i < n; i++) {
      for (const arr of [sCur, sNoDip, sSpy, sQqq]) {
        const val = tx(arr[i].equity);
        if (val < minV) minV = val;
        if (val > maxV) maxV = val;
      }
    }
    const rangeV = (maxV - minV) || 1;
    minV -= rangeV * 0.04;
    maxV += rangeV * 0.05;

    const xAt = (i) => pad.left + (i / (n - 1)) * pw;
    const yAt = (eq) => pad.top + (1 - (tx(eq) - minV) / (maxV - minV)) * ph;

    // 僅在使用者勾選「標示加碼持有期淡底色」時繪製低調背景帶
    if (state.showDipBand) {
      ctx.fillStyle = "rgba(245, 158, 11, 0.08)";
      let bandStart = -1;
      for (let i = 0; i < n; i++) {
        if (sCur[i].dipActive && bandStart < 0) bandStart = i;
        if ((!sCur[i].dipActive || i === n - 1) && bandStart >= 0) {
          const x1 = xAt(bandStart);
          const x2 = xAt(i);
          ctx.fillRect(x1, pad.top, Math.max(2, x2 - x1), ph);
          bandStart = -1;
        }
      }
    }

    // Y 軸網格線
    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    ctx.fillStyle = colors.muted;
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "right";
    const yTicks = useLog ? [2000, 5000, 10000, 20000, 40000, 80000, 140000] : (() => {
      const rawMax = Math.pow(10, maxV);
      const step = Math.pow(10, Math.floor(Math.log10(rawMax))) / 2;
      const arr = [];
      for (let v = 0; v <= rawMax * 1.05; v += step) arr.push(v);
      return arr;
    })();

    for (const tickVal of yTicks) {
      const tv = tx(tickVal);
      if (tv < minV || tv > maxV) continue;
      const y = pad.top + (1 - (tv - minV) / (maxV - minV)) * ph;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + pw, y);
      ctx.stroke();
      const label = tickVal >= 1000 ? `$${(tickVal / 1000).toFixed(0)}k` : `$${tickVal.toFixed(0)}`;
      ctx.fillText(label, pad.left - 8, y + 4);
    }

    // X 軸年份刻度
    ctx.textAlign = "center";
    for (let i = 0; i < n; i += 36) {
      const x = xAt(i);
      ctx.fillText(DATA.periods[i].slice(0, 4), x, pad.top + ph + 20);
    }
    ctx.fillText("2026", xAt(n - 1), pad.top + ph + 20);

    function plotLine(series, color, width, dash = []) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = xAt(i);
        const y = yAt(series[i].equity);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    plotLine(sQqq, "#a855f7", 1.4, [4, 4]);
    plotLine(sSpy, colors.spyLine, 1.8, []);
    if (state.dipMode !== 0) {
      plotLine(sNoDip, colors.gold, 1.8, [5, 3]);
    }
    plotLine(sCur, colors.accent, 2.8, []);

    // 圖例
    document.getElementById("equity-legend").innerHTML = `
      <span class="legend-item"><span class="legend-swatch" style="background:${colors.accent}"></span><strong>★ 目前自訂配置（終值 $${Math.round(currentSimResult.finalEquity).toLocaleString()}）</strong></span>
      ${state.dipMode !== 0 ? `<span class="legend-item"><span class="legend-swatch" style="background:${colors.gold}"></span>同比例不抄底對照（$${Math.round(currentNoDipResult.finalEquity).toLocaleString()}）</span>` : ""}
      <span class="legend-item"><span class="legend-swatch" style="background:${colors.spyLine}"></span>100% SPY 基準（$${Math.round(benchmarkSpyResult.finalEquity).toLocaleString()}）</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#a855f7"></span>100% QQQ 對照（$${Math.round(benchmarkQqqResult.finalEquity).toLocaleString()}）</span>
    `;

    canvas._chartMeta = { pad, pw, ph, n, sCur, sNoDip, sSpy, sQqq };
  }

  function drawDrawdownChart() {
    const canvas = document.getElementById("drawdown-chart-canvas");
    if (!canvas || canvas.offsetParent === null) return;
    const { ctx, w, h } = setupHiDpiCanvas(canvas);
    const colors = getThemeColors();

    const pad = { top: 16, right: 24, bottom: 30, left: 68 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;
    if (pw <= 10 || ph <= 10) return;

    ctx.clearRect(0, 0, w, h);

    const n = DATA.periods.length;
    const sCur = currentSimResult.monthlySeries;
    const sSpy = benchmarkSpyResult.monthlySeries;
    const sQqq = benchmarkQqqResult.monthlySeries;

    const minDd = -0.85;
    const xAt = (i) => pad.left + (i / (n - 1)) * pw;
    const yAt = (dd) => pad.top + (Math.abs(dd) / Math.abs(minDd)) * ph;

    // 網格線與 -30% 心理保護警戒線
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "right";
    for (const tick of [0, -0.15, -0.30, -0.50, -0.80]) {
      const y = yAt(tick);
      ctx.save();
      if (tick === -0.30) {
        ctx.strokeStyle = colors.gold;
        ctx.setLineDash([5, 4]);
      } else {
        ctx.strokeStyle = colors.grid;
      }
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + pw, y);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = tick === -0.30 ? colors.gold : colors.muted;
      ctx.fillText(`${(tick * 100).toFixed(0)}%`, pad.left - 8, y + 4);
    }

    ctx.textAlign = "center";
    ctx.fillStyle = colors.muted;
    for (let i = 0; i < n; i += 36) {
      ctx.fillText(DATA.periods[i].slice(0, 4), xAt(i), pad.top + ph + 20);
    }
    ctx.fillText("2026", xAt(n - 1), pad.top + ph + 20);

    // 純 QQQ 與 純 SPY 水下陰影線
    function plotDdLine(series, strokeColor, fillAlpha, width) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(xAt(0), yAt(0));
      for (let i = 0; i < n; i++) ctx.lineTo(xAt(i), yAt(series[i].dd));
      ctx.lineTo(xAt(n - 1), yAt(0));
      ctx.closePath();
      if (fillAlpha) {
        ctx.fillStyle = fillAlpha;
        ctx.fill();
      }
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = xAt(i), y = yAt(series[i].dd);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = width;
      ctx.stroke();
      ctx.restore();
    }

    plotDdLine(sQqq, "rgba(168, 85, 247, 0.55)", null, 1.2);
    plotDdLine(sSpy, colors.spyLine, colors.spyFill, 1.6);
    plotDdLine(sCur, colors.accent, colors.accentFill, 2.5);

    canvas._chartMeta = { pad, pw, ph, n, sCur, sSpy, sQqq };
  }

  function drawAnnualMddChart() {
    const canvas = document.getElementById("annual-mdd-chart-canvas");
    if (!canvas || canvas.offsetParent === null) return;
    const { ctx, w, h } = setupHiDpiCanvas(canvas);
    const colors = getThemeColors();

    const pad = { top: 20, right: 20, bottom: 32, left: 56 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;
    if (pw <= 10 || ph <= 10) return;

    const years = Object.keys(currentSimResult.annualReturns).map(Number).sort((a, b) => a - b);
    const m = years.length;
    const maxRet = Math.max(0.40, ...years.map(y => Math.max(currentSimResult.annualReturns[y], benchmarkSpyResult.annualReturns[y])));
    const minVal = Math.min(-0.42, ...years.map(y => Math.min(currentSimResult.annualMdds[y], benchmarkSpyResult.annualMdds[y], currentSimResult.annualReturns[y])));
    const span = maxRet - minVal;
    const yAt = (v) => pad.top + ((maxRet - v) / span) * ph;
    const yZero = yAt(0);

    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "right";
    for (const tick of [0.50, 0.30, 0.15, 0, -0.15, -0.30, -0.40]) {
      if (tick > maxRet + 0.05 || tick < minVal - 0.05) continue;
      const y = yAt(tick);
      ctx.save();
      ctx.strokeStyle = tick === 0 ? colors.border : colors.grid;
      ctx.lineWidth = tick === 0 ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + pw, y);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = tick === 0 ? colors.text : colors.muted;
      ctx.fillText(`${(tick * 100).toFixed(0)}%`, pad.left - 8, y + 4);
    }

    const slotW = pw / m;
    const barW = Math.max(6, Math.min(18, slotW * 0.62));

    years.forEach((yr, idx) => {
      const cx = pad.left + (idx + 0.5) * slotW;
      const simR = currentSimResult.annualReturns[yr];
      const spyR = benchmarkSpyResult.annualReturns[yr];
      const simM = currentSimResult.annualMdds[yr];
      const spyM = benchmarkSpyResult.annualMdds[yr];

      // 下半部：全押 SPY 當年內 MDD 背景寬柱
      ctx.fillStyle = "rgba(248, 113, 113, 0.24)";
      const ySpyMdd = yAt(spyM);
      ctx.fillRect(cx - barW * 0.62, yZero, barW * 1.24, ySpyMdd - yZero);

      // 下半部：目前策略當年內 MDD 前景實心柱
      ctx.fillStyle = colors.gold;
      const yCurMdd = yAt(simM);
      ctx.fillRect(cx - barW * 0.38, yZero, barW * 0.76, yCurMdd - yZero);

      // 上／下半部：策略當年報酬率實心柱
      if (simR >= 0) {
        const yRet = yAt(simR);
        ctx.fillStyle = colors.pos;
        ctx.fillRect(cx - barW * 0.38, yRet, barW * 0.76, yZero - yRet);
      } else {
        ctx.fillStyle = colors.accent;
        ctx.fillRect(cx - barW * 0.22, yZero, barW * 0.44, yAt(simR) - yZero);
      }

      // SPY 當年報酬圓點標記
      ctx.beginPath();
      ctx.arc(cx, yAt(spyR), 3.1, 0, Math.PI * 2);
      ctx.fillStyle = colors.spyLine;
      ctx.fill();

      if (idx % 2 === 0 || idx === m - 1) {
        ctx.textAlign = "center";
        ctx.fillStyle = colors.muted;
        ctx.fillText(String(yr).slice(2), cx, pad.top + ph + 18);
      }
    });

    canvas._annualMeta = { pad, pw, ph, years };

    const legend = document.getElementById("annual-mdd-legend");
    if (legend) {
      legend.innerHTML = `
        <span class="legend-item"><span class="legend-swatch" style="background:${colors.pos}"></span>★ 策略年度報酬</span>
        <span class="legend-item"><span class="legend-swatch" style="background:${colors.gold}"></span>★ 策略當年內 MDD（越短越抗跌）</span>
        <span class="legend-item"><span class="legend-swatch" style="background:rgba(248,113,113,0.45)"></span>100% SPY 當年內 MDD</span>
        <span class="legend-item"><span class="legend-swatch" style="background:${colors.spyLine}"></span>100% SPY 年報酬（圓點）</span>
      `;
    }
  }

  function bindTimeChartHover(canvasId, tooltipId, formatter) {
    const canvas = document.getElementById(canvasId);
    const tip = document.getElementById(tooltipId);
    canvas.addEventListener("mousemove", (e) => {
      const meta = canvas._chartMeta;
      if (!meta) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      if (mx < meta.pad.left || mx > meta.pad.left + meta.pw) {
        tip.hidden = true;
        return;
      }
      const idx = Math.min(meta.n - 1, Math.max(0, Math.round(((mx - meta.pad.left) / meta.pw) * (meta.n - 1))));
      tip.innerHTML = formatter(idx, meta);
      tip.hidden = false;
      const leftPos = mx + 16 + 260 > rect.width ? Math.max(8, mx - 265) : mx + 16;
      tip.style.left = `${leftPos}px`;
      tip.style.top = "18px";
    });
    canvas.addEventListener("mouseleave", () => { tip.hidden = true; });
  }

  // 分頁 2：效率前緣散佈雷達圖（支援懸停檢視與點擊套用比例！）
  function drawFrontierChart() {
    const canvas = document.getElementById("frontier-chart-canvas");
    if (!canvas || canvas.offsetParent === null) return;
    const { ctx, w, h } = setupHiDpiCanvas(canvas);
    const colors = getThemeColors();

    const pad = { top: 24, right: 32, bottom: 44, left: 68 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;
    if (pw <= 10 || ph <= 10) return;

    ctx.clearRect(0, 0, w, h);

    // X 軸：MDD (-65% 在左 -> -5% 在右，越右保護越強！)
    const minX = -65, maxX = -5;
    // Y 軸：CAGR (4% -> 11.2%)
    const minY = 4.0, maxY = 11.2;

    const xAt = (mddPct) => pad.left + ((Math.max(minX, Math.min(maxX, mddPct)) - minX) / (maxX - minX)) * pw;
    const yAt = (cagrPct) => pad.top + (1 - (Math.max(minY, Math.min(maxY, cagrPct)) - minY) / (maxY - minY)) * ph;

    // 網格線
    ctx.strokeStyle = colors.grid;
    ctx.fillStyle = colors.muted;
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "right";
    for (let yv = 5; yv <= 11; yv += 1) {
      const y = yAt(yv);
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + pw, y); ctx.stroke();
      ctx.fillText(`${yv.toFixed(1)}%`, pad.left - 8, y + 4);
    }

    ctx.textAlign = "center";
    for (let xv = -60; xv <= -10; xv += 10) {
      const x = xAt(xv);
      ctx.beginPath(); ctx.moveTo(x, pad.top); ctx.lineTo(x, pad.top + ph); ctx.stroke();
      ctx.fillText(`${xv}%`, x, pad.top + ph + 18);
    }
    ctx.fillText("最大跌幅 MDD（越往右回檔越淺、心理保護效果越強 ➔）", pad.left + pw / 2, pad.top + ph + 36);

    const interactivePoints = [];

    // 1. 繪製 3,300+ 背景配置雲團點
    ctx.fillStyle = "rgba(100, 116, 139, 0.22)";
    for (const pt of DATA.frontierCloud) {
      const px = xAt(pt.mdd);
      const py = yAt(pt.cagr);
      ctx.beginPath();
      ctx.arc(px, py, 2.4, 0, Math.PI * 2);
      ctx.fill();
      interactivePoints.push({ px, py, r: 4, item: pt, kind: "可行配置組合" });
    }

    // 2. 繪製單一標的基準參考點
    const refIds = ["B01_SPY", "B02_SPYG", "B06_SPLV", "B07_MOM_SPMO", "B04_0050_TWD"];
    for (const id of refIds) {
      const bm = DATA.matrixBenchmarks.find(b => b.id === id);
      if (!bm) continue;
      const px = xAt(bm.mdd);
      const py = yAt(bm.cagr);
      ctx.fillStyle = colors.text;
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = "600 11px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(bm.name.split(" ")[1] || bm.id, px + 7, py + 4);
      interactivePoints.push({ px, py, r: 8, item: { label: bm.name, weights: bm.weights, dipMode: bm.dipMode, cagr: bm.cagr, mdd: bm.mdd, calmar: bm.calmar }, kind: "單一基準標的" });
    }

    // 3. 繪製 Pareto 效率前緣頂點金紅連線
    const paretoPts = DATA.paretoFrontier.filter(p => p.cagr >= 6.5);
    if (paretoPts.length > 0) {
      ctx.save();
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      paretoPts.forEach((p, idx) => {
        const px = xAt(p.mdd), py = yAt(p.cagr);
        if (idx === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();

      for (const p of paretoPts) {
        const px = xAt(p.mdd), py = yAt(p.cagr);
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(px, py, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        interactivePoints.push({ px, py, r: 9, item: p, kind: "🏆 Pareto 效率前緣頂點" });
      }
      ctx.restore();
    }

    // 4. 繪製「★ 您目前的自訂配置」即時動態星標
    const curX = xAt(currentSimResult.maxDrawdown * 100);
    const curY = yAt(currentSimResult.cagr * 100);
    ctx.save();
    ctx.fillStyle = colors.accent;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(curX, curY, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = colors.accent;
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.textAlign = curX > w - 180 ? "right" : "left";
    ctx.fillText("★ 目前自訂配置", curX + (curX > w - 180 ? -12 : 12), curY - 8);
    ctx.restore();

    canvas._frontierPts = interactivePoints;
  }

  function initFrontierInteraction() {
    const canvas = document.getElementById("frontier-chart-canvas");
    const tip = document.getElementById("frontier-tooltip");

    function findNearest(e) {
      const pts = canvas._frontierPts;
      if (!pts) return null;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      let best = null, bestDist = 18;
      // 優先匹配 Pareto 頂點與基準點（排在陣列後方）
      for (let i = pts.length - 1; i >= 0; i--) {
        const d = Math.hypot(pts[i].px - mx, pts[i].py - my);
        if (d < bestDist) {
          bestDist = d;
          best = { ...pts[i], mx, my, rectW: rect.width };
        }
      }
      return best;
    }

    canvas.addEventListener("mousemove", (e) => {
      const hit = findNearest(e);
      if (!hit) {
        tip.hidden = true;
        return;
      }
      const fTotPct = (Math.pow(1 + hit.item.cagr / 100, DATA.periods.length / 12) - 1) * 100;
      tip.innerHTML = `
        <div style="font-weight:700;color:var(--accent)">${hit.kind}</div>
        <div style="margin:0.2rem 0;white-space:normal">${hit.item.label}</div>
        <div>年化報酬 CAGR：<strong>${hit.item.cagr.toFixed(2)}%</strong>｜總報酬：<strong>+${fTotPct.toFixed(1)}%</strong></div>
        <div>最大跌幅 MDD：<strong>${hit.item.mdd.toFixed(2)}%</strong>｜卡瑪：${hit.item.calmar.toFixed(2)}</div>
        <div style="margin-top:0.25rem;font-size:0.74rem;color:var(--gold)">💡 點擊此圓點立即套用至實驗室</div>
      `;
      tip.hidden = false;
      const leftPos = hit.mx + 16 + 290 > hit.rectW ? Math.max(8, hit.mx - 295) : hit.mx + 16;
      tip.style.left = `${leftPos}px`;
      tip.style.top = `${Math.max(12, hit.my - 25)}px`;
    });

    canvas.addEventListener("mouseleave", () => { tip.hidden = true; });

    canvas.addEventListener("click", (e) => {
      const hit = findNearest(e);
      if (!hit || !hit.item.weights) return;
      applyExternalWeightsAndMode(hit.item.weights, hit.item.dipMode ?? 2);
    });
  }

  function applyExternalWeightsAndMode(weightsDecimalMap, dipModeVal, thresholdPct = -38, annualRebal = true, dailyTrig = false) {
    const newW = {};
    for (const m of ASSET_META) newW[m.key] = 0;
    let supported = false;
    for (const [k, v] of Object.entries(weightsDecimalMap)) {
      if (k in newW) {
        newW[k] = Math.round(v * 100);
        supported = true;
      }
    }
    if (!supported) return;
    state.activeRecipeId = null;
    state.weights = newW;
    state.dipMode = dipModeVal;
    state.threshold = Math.round(Math.abs(thresholdPct));
    state.pledgeRatio = 0;
    state.pledgeRate = 3.0;
    state.attackAsset = "QQQ";
    state.rebalance = annualRebal ? "annual" : "none";
    state.signal = dailyTrig ? "daily" : "monthly";
    applyStateToControls();
    activateTab(document.getElementById("tab-simulator"));
    updateAllSimulationViews();
  }

  // ==========================================================================
  // 7. 分頁 2 Pareto 表、分頁 3 可排序 45 組矩陣表、分頁 4 年與月實際資料表
  // ==========================================================================
  function initParetoTable() {
    const tbody = document.getElementById("pareto-tbody");
    const yrs = DATA.periods.length / 12.0;
    const spyTotPct = (benchmarkSpyResult.multiple - 1) * 100;
    tbody.innerHTML = DATA.paretoFrontier.filter(p => p.cagr >= 7.0).map((p, idx) => {
      const totPct = (Math.pow(1 + p.cagr / 100, yrs) - 1) * 100;
      const diffSpyTot = totPct - spyTotPct;
      return `
      <tr>
        <th scope="row" style="white-space:normal;min-inline-size:260px">${p.label}</th>
        <td class="text-gold"><strong>${p.mdd.toFixed(2)}%</strong></td>
        <td class="text-pos"><strong>${p.cagr.toFixed(2)}%</strong></td>
        <td class="text-pos"><strong>+${totPct.toFixed(1)}%</strong></td>
        <td class="${diffSpyTot >= 0 ? "text-pos" : "text-neg"}"><strong>${diffSpyTot >= 0 ? "+" : ""}${diffSpyTot.toFixed(1)}%</strong></td>
        <td>${p.calmar.toFixed(2)}</td>
        <td>${p.sharpe.toFixed(2)}</td>
        <td>${p.mddMonths} 月</td>
        <td class="${p.ret2022 >= 0 ? "text-pos" : "text-neg"}">${p.ret2022.toFixed(2)}%</td>
        <td class="text-pos">+${p.sub00_09.toFixed(2)}%</td>
        <td class="text-pos">+${p.sub10_19.toFixed(2)}%</td>
        <td class="text-pos">+${p.sub20_26.toFixed(2)}%</td>
        <td>${p.mtumCagr.toFixed(2)}% / ${p.mtumMdd.toFixed(2)}%</td>
        <td><button type="button" class="btn-xs" data-pareto-idx="${idx}">套用驗證</button></td>
      </tr>
    `;
    }).join("");

    const filtered = DATA.paretoFrontier.filter(p => p.cagr >= 7.0);
    tbody.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-pareto-idx]");
      if (!btn) return;
      const p = filtered[parseInt(btn.dataset.paretoIdx, 10)];
      if (p) applyExternalWeightsAndMode(p.weights, p.dipMode);
    });
  }

  function initSortableMatrixTable() {
    const table = document.getElementById("matrix-sortable-table");
    const tbody = document.getElementById("matrix-tbody");
    const statusEl = document.getElementById("matrix-sort-status");

    const spyMatrixRef = DATA.matrixBenchmarks.find(x => x.id === "B01_SPY");
    const spyTotPct = spyMatrixRef ? (spyMatrixRef.multiple - 1) * 100 : (benchmarkSpyResult.multiple - 1) * 100;
    tbody.innerHTML = DATA.matrixBenchmarks.map((m, idx) => {
      const canApply = Object.keys(m.weights).some(k => ASSET_META.some(a => a.key === k));
      const totPct = (m.multiple - 1) * 100;
      const isSpyBase = m.id === "B01_SPY";
      const diffSpyTot = isSpyBase ? 0 : (totPct - spyTotPct);
      const diffClass = isSpyBase ? "" : (diffSpyTot >= 0 ? "text-pos" : "text-neg");
      const diffText = isSpyBase ? "0.0%（基準）" : `${diffSpyTot >= 0 ? "+" : ""}${diffSpyTot.toFixed(1)}%`;
      return `
        <tr data-category="${m.category}">
          <th scope="row" data-value="${m.name}">${m.name}</th>
          <td data-value="${totPct}" class="${totPct >= spyTotPct ? "text-pos" : ""}"><strong>${totPct >= 0 ? "+" : ""}${totPct.toFixed(1)}%</strong></td>
          <td data-value="${m.multiple}">${m.multiple.toFixed(2)}x</td>
          <td data-value="${m.cagr}" class="${m.cagr >= benchmarkSpyResult.cagr * 100 ? "text-pos" : ""}"><strong>${m.cagr.toFixed(2)}%</strong></td>
          <td data-value="${diffSpyTot}" class="${diffClass}"><strong>${diffText}</strong></td>
          <td data-value="${m.mdd}" class="${m.mdd >= -35 ? "text-gold" : "text-neg"}"><strong>${m.mdd.toFixed(2)}%</strong></td>
          <td data-value="${m.mddMonths}">${m.mddMonths} 月</td>
          <td data-value="${m.vol}">${m.vol.toFixed(1)}%</td>
          <td data-value="${m.sharpe}">${m.sharpe.toFixed(2)}</td>
          <td data-value="${m.calmar}">${m.calmar.toFixed(2)}</td>
          <td data-value="${m.worstYearRet}">${m.worstYear} (${m.worstYearRet.toFixed(1)}%)</td>
          <td>${canApply ? `<button type="button" class="btn-xs" data-matrix-idx="${idx}">套用</button>` : `<span style="color:var(--text-secondary)">基準</span>`}</td>
        </tr>
      `;
    }).join("");

    tbody.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-matrix-idx]");
      if (!btn) return;
      const m = DATA.matrixBenchmarks[parseInt(btn.dataset.matrixIdx, 10)];
      if (m) applyExternalWeightsAndMode(m.weights, m.dipMode, m.threshold, m.annualRebalance, m.dailyTrigger);
    });

    const collator = new Intl.Collator("zh-Hant-TW", { numeric: true, sensitivity: "base" });

    // 遵循 Modern Web Guidance sortable-table: 移動既有 <tr> DOM 節點，不重建 innerHTML
    table.tHead.querySelectorAll("button[data-sort-btn]").forEach(button => {
      button.addEventListener("click", () => {
        const th = button.closest("th");
        const direction = th.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";
        for (const header of table.tHead.rows[0].cells) header.removeAttribute("aria-sort");
        th.setAttribute("aria-sort", direction);

        const colIdx = th.cellIndex;
        const type = th.dataset.type;
        const factor = direction === "ascending" ? 1 : -1;

        const rows = [...tbody.rows];
        const keyed = rows.map(row => ({
          row,
          val: type === "number"
            ? parseFloat(row.cells[colIdx].dataset.value)
            : (row.cells[colIdx].dataset.value || row.cells[colIdx].textContent.trim())
        }));

        keyed.sort((a, b) => factor * (type === "number" ? (a.val - b.val) : collator.compare(a.val, b.val)));

        for (const item of keyed) {
          if (typeof tbody.moveBefore === "function") tbody.moveBefore(item.row, null);
          else tbody.appendChild(item.row);
        }

        statusEl.textContent = `已依 ${button.textContent.trim()} ${direction === "ascending" ? "遞增" : "遞減"}排序，共 ${rows.length} 列`;
      });
    });

    document.getElementById("matrix-category-filter").addEventListener("change", (e) => {
      const cat = e.target.value;
      for (const row of tbody.rows) {
        row.hidden = (cat !== "ALL" && !row.dataset.category.startsWith(cat));
      }
    });

    // 快速排序按鈕（專注策略 MDD / 卡瑪 / 年化）
    document.querySelectorAll("button[data-quick-sort]").forEach(qBtn => {
      qBtn.addEventListener("click", () => {
        const mode = qBtn.dataset.quickSort;
        const targetText = mode === "mdd" ? "最大跌幅" : (mode === "calmar" ? "卡瑪比率" : "年化報酬");
        const headerBtn = [...table.tHead.querySelectorAll("button[data-sort-btn]")].find(b => b.textContent.includes(targetText));
        if (!headerBtn) return;
        const th = headerBtn.closest("th");
        // 強制先標記為 ascending，觸發 headerBtn.click() 後即必切為 descending（最淺 MDD / 最高卡瑪 / 最高年化排在最前）
        th.setAttribute("aria-sort", "ascending");
        headerBtn.click();
      });
    });
  }

  function renderMatrixCrisisMddTable() {
    const tbody = document.getElementById("matrix-crisis-mdd-tbody");
    if (!tbody || !currentSimResult) return;
    const crisisYears = [2001, 2002, 2008, 2009, 2011, 2018, 2020, 2022, 2026];
    const items = [
      { name: "★ 您目前自訂策略（即時）", res: currentSimResult, highlight: true },
      { name: "同比例無抄底（純靜態持有）", res: currentNoDipResult, highlight: false },
      ...SWEET_SPOT_RECIPES.map(r => ({ name: r.tag, res: runClientBacktest(r), highlight: false })),
      { name: "基準：100% 全投 SPY", res: benchmarkSpyResult, highlight: false }
    ];

    tbody.innerHTML = items.map(it => {
      const mdds = it.res.annualMdds;
      const avgYrMdd = Object.values(mdds).reduce((a, b) => a + b, 0) / Object.keys(mdds).length;
      const yrCells = crisisYears.map(y => {
        const v = mdds[y];
        const cls = v <= -0.25 ? "text-neg" : (v <= -0.15 ? "text-gold" : (v >= -0.05 ? "text-pos" : ""));
        return `<td class="${cls}">${fmtPct(v, 2, false)}</td>`;
      }).join("");
      return `
        <tr${it.highlight ? ' style="background:color-mix(in srgb, var(--accent) 8%, transparent)"' : ""}>
          <th scope="row" style="white-space:normal;min-inline-size:240px">${it.name}</th>
          <td class="${it.res.maxDrawdown >= -0.25 ? "text-pos" : (it.res.maxDrawdown >= -0.35 ? "text-gold" : "text-neg")}"><strong>${fmtPct(it.res.maxDrawdown, 2, false)}</strong></td>
          ${yrCells}
          <td class="text-gold"><strong>${fmtPct(avgYrMdd, 2, false)}</strong></td>
        </tr>
      `;
    }).join("");
  }

  function renderSimAnnualSummaryTable() {
    const tbody = document.getElementById("sim-annual-summary-tbody");
    if (!tbody) return;
    const years = Object.keys(currentSimResult.annualReturns).map(Number).sort((a, b) => a - b);
    tbody.innerHTML = years.map(yr => {
      const simR = currentSimResult.annualReturns[yr];
      const spyR = benchmarkSpyResult.annualReturns[yr];
      const simM = currentSimResult.annualMdds[yr];
      const noDipM = currentNoDipResult.annualMdds[yr];
      const spyM = benchmarkSpyResult.annualMdds[yr];
      const savedMdd = (Math.abs(spyM) - Math.abs(simM)) * 100;
      return `
        <tr>
          <th scope="row">${yr}</th>
          <td class="${simR >= 0 ? "text-pos" : "text-neg"}" style="font-weight:700">${fmtPct(simR)}</td>
          <td class="${spyR >= 0 ? "text-pos" : "text-neg"}">${fmtPct(spyR)}</td>
          <td class="text-gold" style="font-weight:700">${fmtPct(simM, 2, false)}</td>
          <td>${fmtPct(noDipM, 2, false)}</td>
          <td class="${spyM <= -0.15 ? "text-neg" : ""}">${fmtPct(spyM, 2, false)}</td>
          <td class="${savedMdd >= 0 ? "text-pos" : "text-neg"}"><strong>${savedMdd >= 0 ? "+" : ""}${savedMdd.toFixed(2)}%</strong></td>
        </tr>
      `;
    }).join("");
  }

  function renderAnnualComparisonTable() {
    const tbody = document.getElementById("annual-data-tbody");
    const mddTbody = document.getElementById("annual-mdd-tbody");
    const cols = ["SPY", "SPYG", "QQQ", "0050_TWD", "SPLV", "MOM_SPMO", "MOM_MTUM", "GLD", "SHY", "IEF"];
    const byYear = {};
    const mddByYear = {};
    const cumByAsset = {};
    const yrPeakByAsset = {};
    for (const c of cols) cumByAsset[c] = 1.0;

    let curYr = null;
    for (let i = 0; i < DATA.periods.length; i++) {
      const yr = parseInt(DATA.periods[i].slice(0, 4), 10);
      if (yr !== curYr) {
        curYr = yr;
        byYear[yr] = {};
        mddByYear[yr] = {};
        for (const c of cols) {
          byYear[yr][c] = 1.0;
          yrPeakByAsset[c] = cumByAsset[c];
          mddByYear[yr][c] = 0.0;
        }
      }
      for (const c of cols) {
        const r = DATA.returns[c][i];
        byYear[yr][c] *= (1 + r);
        cumByAsset[c] *= (1 + r);
        if (cumByAsset[c] > yrPeakByAsset[c]) yrPeakByAsset[c] = cumByAsset[c];
        const dd = yrPeakByAsset[c] > 0 ? (cumByAsset[c] / yrPeakByAsset[c]) - 1.0 : 0.0;
        if (dd < mddByYear[yr][c]) mddByYear[yr][c] = dd;
      }
    }

    const years = Object.keys(byYear).map(Number).sort((a, b) => a - b);
    tbody.innerHTML = years.map(yr => {
      const cells = cols.map(c => {
        const r = byYear[yr][c] - 1.0;
        return `<td class="${r >= 0 ? "text-pos" : "text-neg"}">${fmtPct(r)}</td>`;
      }).join("");
      const simR = currentSimResult.annualReturns[yr];
      const spyR = byYear[yr].SPY - 1.0;
      const diffSpyR = simR - spyR;
      const simM = currentSimResult.annualMdds[yr];
      const spyM = mddByYear[yr].SPY;
      const savedM = (Math.abs(spyM) - Math.abs(simM)) * 100;
      return `
        <tr>
          <th scope="row">${yr}</th>
          ${cells}
          <td class="${simR >= 0 ? "text-pos" : "text-neg"}" style="font-weight:700">${fmtPct(simR)}</td>
          <td class="${diffSpyR >= 0 ? "text-pos" : "text-neg"}" style="font-weight:700">${fmtPct(diffSpyR)}</td>
          <td class="text-gold" style="font-weight:700">${fmtPct(simM, 2, false)}</td>
          <td class="${spyM <= -0.15 ? "text-neg" : ""}">${fmtPct(spyM, 2, false)}</td>
          <td class="${savedM >= 0 ? "text-pos" : "text-neg"}"><strong>${savedM >= 0 ? "+" : ""}${savedM.toFixed(2)}%</strong></td>
        </tr>
      `;
    }).join("");

    if (mddTbody) {
      mddTbody.innerHTML = years.map(yr => {
        const cells = cols.map(c => {
          const m = mddByYear[yr][c];
          return `<td class="${m <= -0.20 ? "text-neg" : (m <= -0.10 ? "text-gold" : "")}">${fmtPct(m, 2, false)}</td>`;
        }).join("");
        const simM = currentSimResult.annualMdds[yr];
        const spyM = mddByYear[yr].SPY;
        const savedM = (Math.abs(spyM) - Math.abs(simM)) * 100;
        return `
          <tr>
            <th scope="row">${yr}</th>
            ${cells}
            <td class="text-gold" style="font-weight:700">${fmtPct(simM, 2, false)}</td>
            <td class="${savedM >= 0 ? "text-pos" : "text-neg"}" style="font-weight:700">${savedM >= 0 ? "+" : ""}${savedM.toFixed(2)}%</td>
          </tr>
        `;
      }).join("");
    }
  }

  function initMonthlyFilter() {
    const sel = document.getElementById("monthly-year-filter");
    for (let y = 2026; y >= 2000; y--) {
      const opt = document.createElement("option");
      opt.value = String(y);
      opt.textContent = `${y} 年 (12 個月)`;
      sel.appendChild(opt);
    }
    sel.addEventListener("change", renderMonthlyDataTable);
  }

  function renderMonthlyDataTable() {
    const filterYr = document.getElementById("monthly-year-filter").value;
    const tbody = document.getElementById("monthly-data-tbody");
    const cols = ["SPY", "SPYG", "QQQ", "0050_TWD", "SPLV", "MOM_SPMO", "MOM_MTUM", "GLD", "SHY", "IEF"];

    const rowsHtml = [];
    for (let i = 0; i < DATA.periods.length; i++) {
      const ym = DATA.periods[i];
      if (filterYr !== "ALL" && !ym.startsWith(filterYr)) continue;
      const spyPx = DATA.spyTracker.close[i];
      const spyDd = DATA.spyTracker.monthDd[i];
      const simM = currentSimResult.monthlySeries[i].monthRet;
      const assetTds = cols.map(c => {
        const r = DATA.returns[c][i];
        return `<td class="${r >= 0 ? "text-pos" : "text-neg"}">${fmtPct(r)}</td>`;
      }).join("");
      rowsHtml.push(`
        <tr>
          <th scope="row">${ym}</th>
          <td>${spyPx.toFixed(2)}</td>
          <td class="${spyDd <= -0.38 ? "text-gold" : (spyDd < 0 ? "text-neg" : "")}"><strong>${fmtPct(spyDd, 2, false)}</strong></td>
          ${assetTds}
          <td class="${simM >= 0 ? "text-pos" : "text-neg"}" style="font-weight:700">${fmtPct(simM)}</td>
        </tr>
      `);
    }
    tbody.innerHTML = rowsHtml.join("");
  }

  function initCsvExport() {
    document.getElementById("export-custom-csv-btn").addEventListener("click", () => {
      const lines = ["\uFEFFYearMonth,Portfolio_Equity,Monthly_Return_Pct,Portfolio_Drawdown_Pct,Dip_QQQ_Active,QQQ_Weight_Pct,SPY_Close,SPY_Drawdown_Pct"];
      for (let i = 0; i < DATA.periods.length; i++) {
        const m = currentSimResult.monthlySeries[i];
        lines.push(`${m.ym},${m.equity.toFixed(2)},${(m.monthRet * 100).toFixed(4)},${(m.dd * 100).toFixed(4)},${m.dipActive},${(m.qqqWeight * 100).toFixed(2)},${DATA.spyTracker.close[i].toFixed(2)},${(DATA.spyTracker.monthDd[i] * 100).toFixed(2)}`);
      }
      const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `custom_sweetspot_backtest_2000_2026.csv`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  // ==========================================================================
  // 8. 啟動入口
  // ==========================================================================
  benchmarkSpyResult = runClientBacktest({ weights: { SPY: 100 }, dipMode: 0, rebalance: "none" });
  benchmarkQqqResult = runClientBacktest({ weights: { QQQ: 100 }, dipMode: 0, rebalance: "none" });

  initThemeToggle();
  initTabs();
  initSliders();
  initMonthlyFilter();
  initParetoTable();
  initSortableMatrixTable();
  initFrontierInteraction();
  initCsvExport();

  bindTimeChartHover("equity-chart-canvas", "equity-tooltip", (idx, meta) => `
    <div style="font-weight:700;margin-bottom:0.2rem">${DATA.periods[idx]}</div>
    <div style="color:var(--accent)">★ 目前自訂配置：<strong>$${Math.round(meta.sCur[idx].equity).toLocaleString()}</strong></div>
    ${state.dipMode !== 0 ? `<div style="color:var(--gold)">同比例無抄底：$${Math.round(meta.sNoDip[idx].equity).toLocaleString()}</div>` : ""}
    <div>100% SPY 基準：$${Math.round(meta.sSpy[idx].equity).toLocaleString()}</div>
    <div>100% QQQ 對照：$${Math.round(meta.sQqq[idx].equity).toLocaleString()}</div>
    ${meta.sCur[idx].dipActive ? `<div style="margin-top:0.2rem;color:var(--gold)">⚡ 持有抄底 QQQ 中 (權重 ${(meta.sCur[idx].qqqWeight * 100).toFixed(1)}%)</div>` : ""}
  `);

  bindTimeChartHover("drawdown-chart-canvas", "drawdown-tooltip", (idx, meta) => `
    <div style="font-weight:700;margin-bottom:0.2rem">${DATA.periods[idx]} 水下回檔深度</div>
    <div style="color:var(--accent)">★ 目前自訂配置：<strong>${(meta.sCur[idx].dd * 100).toFixed(2)}%</strong></div>
    <div>100% SPY 基準：${(meta.sSpy[idx].dd * 100).toFixed(2)}%</div>
    <div>100% QQQ 對照：${(meta.sQqq[idx].dd * 100).toFixed(2)}%</div>
  `);

  (function bindAnnualMddHover() {
    const canvas = document.getElementById("annual-mdd-chart-canvas");
    const tip = document.getElementById("annual-mdd-tooltip");
    if (!canvas || !tip) return;
    canvas.addEventListener("mousemove", (e) => {
      const meta = canvas._annualMeta;
      if (!meta) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      if (mx < meta.pad.left || mx > meta.pad.left + meta.pw) { tip.hidden = true; return; }
      const idx = Math.min(meta.years.length - 1, Math.max(0, Math.floor(((mx - meta.pad.left) / meta.pw) * meta.years.length)));
      const yr = meta.years[idx];
      const simR = currentSimResult.annualReturns[yr];
      const spyR = benchmarkSpyResult.annualReturns[yr];
      const simM = currentSimResult.annualMdds[yr];
      const noDipM = currentNoDipResult.annualMdds[yr];
      const spyM = benchmarkSpyResult.annualMdds[yr];
      const saved = (Math.abs(spyM) - Math.abs(simM)) * 100;
      tip.innerHTML = `
        <div style="font-weight:700;margin-bottom:0.2rem">${yr} 年策略 MDD 與報酬對比</div>
        <div>★ 策略年報酬：<strong>${fmtPct(simR)}</strong>（SPY：${fmtPct(spyR)}）</div>
        <div style="color:var(--gold)">★ 策略當年內 MDD：<strong>${fmtPct(simM, 2, false)}</strong></div>
        <div>同比例無抄底年 MDD：${fmtPct(noDipM, 2, false)}</div>
        <div>100% SPY 當年內 MDD：${fmtPct(spyM, 2, false)}</div>
        <div style="color:${saved >= 0 ? "var(--pos)" : "var(--neg)"};margin-top:0.15rem">當年少跌保護：<strong>${saved >= 0 ? "+" : ""}${saved.toFixed(2)}%</strong></div>
      `;
      tip.hidden = false;
      const leftPos = mx + 16 + 260 > rect.width ? Math.max(8, mx - 265) : mx + 16;
      tip.style.left = `${leftPos}px`;
      tip.style.top = "14px";
    });
    canvas.addEventListener("mouseleave", () => { tip.hidden = true; });
  })();

  renderRecipeCards();
  updateAllSimulationViews();

  window.addEventListener("resize", () => {
    drawEquityChart();
    drawDrawdownChart();
    drawAnnualMddChart();
    drawFrontierChart();
  });
})();
