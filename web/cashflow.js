/* ==========================================================================
   實戰現金流專頁引擎：100萬美元打底 ＋ 每年投入20萬美元（股災全放成長位置）
   ========================================================================== */
(function () {
  "use strict";

  const DATA = window.MARKET_DATASET;
  if (!DATA) return;

  const ASSET_META = [
    { key: "SPY", label: "美股大盤 SPY（標普500基準）" },
    { key: "MOM_SPMO", label: "動能成長 SPMO（標普500動能，2015前為模型）" },
    { key: "SPLV", label: "美股低波 SPLV（標普500低波動，2011前為模型）" },
    { key: "VT", label: "全球股市 VT（2008-06前為VTSMX+VGTSX）" },
    { key: "0050_USD", label: "台灣 0050（換算真實美元匯率）" },
    { key: "QQQ", label: "科技龍頭 QQQ（那斯達克100）" },
    { key: "SPYG", label: "美股成長 SPYG（標普500成長）" },
    { key: "MOM_MTUM", label: "動能對照 MTUM（MSCI美國動能）" },
    { key: "GLD", label: "實體黃金 GLD（抗危機避險，2004-11前為GC=F/LBMA）" },
    { key: "SHY", label: "美國短債 SHY（1-3年期公債）" },
    { key: "IEF", label: "美國中債 IEF（7-10年期公債）" }
  ];

  const ASSET_SHORT = {
    SPY: "SPY",
    MOM_SPMO: "SPMO (動能成長)",
    SPLV: "SPLV (低波)",
    VT: "VT (全球股市)",
    SPYG: "SPYG (標普成長)",
    MOM_MTUM: "MTUM (美國動能)",
    "0050_USD": "台灣0050(USD)",
    "0050_TWD": "台灣0050(TWD)",
    QQQ: "QQQ (那指100)",
    GLD: "GLD (黃金)",
    SHY: "SHY (短債)",
    IEF: "IEF (中債)"
  };

  // 九大實戰配置路線（含黃金避險＋質押30%與經典永久組合對照）
  const CF_ROUTES = [
    {
      id: "cf-pledge-ustw-55bond",
      tag: "👑 雙目標王（真數據零模型）：台美 45/55 ＋ 質押 30%",
      title: "20% SPY + 25% 0050(USD) + 25% SHY + 30% IEF",
      weightsText: "平時 45股/55債｜破-38%全轉+質押30%攻QQQ",
      desc: "完全不用早年模型！平時過半公債護體、股災年新投入轉向成長核心，深跌-38%全轉債＋質押30%買QQQ（最低維持率約390%），終值超越SPY且MDD壓在純SPY一半以內！",
      weights: { SPY: 20, MOM_SPMO: 0, SPLV: 0, VT: 0, "0050_USD": 25, QQQ: 0, SPYG: 0, MOM_MTUM: 0, GLD: 0, SHY: 25, IEF: 30 },
      oldBondDip: "all_bonds",
      bondDipThPct: 38,
      pledgeRatio: 30,
      pledgeRate: 3.0,
      attackAsset: "QQQ",
      autoGrowth: "0050_USD"
    },
    {
      id: "cf-gold5-ustw-pledge",
      tag: "🥇 5% 黃金升級王（真數據零模型）：台美＋5% 金＋質押 30%",
      title: "15% SPY + 25% 0050(USD) + 5% GLD + 25% SHY + 30% IEF",
      weightsText: "平時 40股/5金/55債｜破-38%轉債留金+質押30%攻QQQ",
      desc: "零早年模型！挪 5% 給黃金 GLD 且深跌不賣黃金，累計 620 萬本金滾出 $3,823 萬美元（+516.7% 勝純 SPY），同時將 MDD 進一步壓至僅 -18.88%（維持率 398%）！",
      weights: { SPY: 15, MOM_SPMO: 0, SPLV: 0, VT: 0, "0050_USD": 25, QQQ: 0, SPYG: 0, MOM_MTUM: 0, GLD: 5, SHY: 25, IEF: 30 },
      oldBondDip: "all_bonds",
      bondDipThPct: 38,
      pledgeRatio: 30,
      pledgeRate: 3.0,
      attackAsset: "QQQ",
      autoGrowth: "0050_USD"
    },
    {
      id: "cf-pledge-ustw-60equity",
      tag: "⚡ 進取台美雙攻（真數據零模型）：60/40 ＋ 質押 30%",
      title: "40% SPY + 20% 0050(USD) + 20% SHY + 20% IEF",
      weightsText: "平時 60股/40債｜破-38%全轉+質押30%攻QQQ",
      desc: "六成股票保留長牛市動能，四成美債守備＋破-38%質押30%反擊（維持率約390%），27年現金流累積突破 4,100 萬美元大勝純SPY，同時回檔深砍近四成！",
      weights: { SPY: 40, MOM_SPMO: 0, SPLV: 0, VT: 0, "0050_USD": 20, QQQ: 0, SPYG: 0, MOM_MTUM: 0, GLD: 0, SHY: 20, IEF: 20 },
      oldBondDip: "all_bonds",
      bondDipThPct: 38,
      pledgeRatio: 30,
      pledgeRate: 3.0,
      attackAsset: "QQQ",
      autoGrowth: "0050_USD"
    },
    {
      id: "cf-gold10-factor-pledge",
      tag: "🛡️ 10% 黃金雙因子（含模型）：50/40/10 金 ＋ 質押 30%",
      title: "25% SPMO + 25% SPLV + 10% GLD + 20% SHY + 20% IEF",
      weightsText: "平時 50因子/10金/40債｜破-38%轉債留金+質押30%",
      desc: "動能+低波雙因子加上 10% 黃金抗通膨避險，620萬本金滾出 $3,949 萬美元（+537.0% 大勝純 SPY 的 +486.8%），且全期間 MDD 鎖死在僅 -18.47%（維持率 404%）！",
      weights: { SPY: 0, MOM_SPMO: 25, SPLV: 25, VT: 0, "0050_USD": 0, QQQ: 0, SPYG: 0, MOM_MTUM: 0, GLD: 10, SHY: 20, IEF: 20 },
      oldBondDip: "all_bonds",
      bondDipThPct: 38,
      pledgeRatio: 30,
      pledgeRate: 3.0,
      attackAsset: "QQQ",
      autoGrowth: "MOM_SPMO"
    },
    {
      id: "cf-pledge-keep-bonds",
      tag: "🔒 留債不動僅質押 30%（真數據）：台美 50/50",
      title: "30% SPY + 20% 0050(USD) + 25% SHY + 25% IEF",
      weightsText: "平時 50/50｜破-35%不賣債僅質押30%攻QQQ",
      desc: "驗證不賣債、只質押30%的實際威力：MDD 直接壓進 -20% 左右極安穩（維持率約394%），但因保留公債未轉進攻，總額會低於純 SPY；可與雙引擎路線直觀對照！",
      weights: { SPY: 30, MOM_SPMO: 0, SPLV: 0, VT: 0, "0050_USD": 20, QQQ: 0, SPYG: 0, MOM_MTUM: 0, GLD: 0, SHY: 25, IEF: 25 },
      oldBondDip: "pledge_only",
      bondDipThPct: 35,
      pledgeRatio: 30,
      pledgeRate: 3.0,
      attackAsset: "QQQ",
      autoGrowth: "0050_USD"
    },
    {
      id: "cf-ustw-vt20-pure",
      tag: "🌍 台美全球 20% VT 線（真數據零模型）",
      title: "50% SPY + 30% 0050(USD) + 20% VT",
      weightsText: "全股票台美全球線｜不質押、股災新錢買0050(USD)",
      desc: "不放早期因子模型、真實美元匯率計價！保留台美成長同時切 20% 進 VT：620萬滾出約 3,900+ 萬美元（贏過純 SPY 的 3,638 萬！）。",
      weights: { SPY: 50, MOM_SPMO: 0, SPLV: 0, VT: 20, "0050_USD": 30, QQQ: 0, SPYG: 0, MOM_MTUM: 0, GLD: 0, SHY: 0, IEF: 0 },
      oldBondDip: "none",
      bondDipThPct: 35,
      pledgeRatio: 0,
      pledgeRate: 3.0,
      attackAsset: "QQQ",
      autoGrowth: "0050_USD"
    },
    {
      id: "cf-permanent-gold",
      tag: "🏛️ 經典永久組合改良（0% 質押對照）：25%×4",
      title: "25% SPY + 25% GLD + 25% SHY + 25% IEF",
      weightsText: "0% 質押｜股災新錢投 SPY、不賣舊債",
      desc: "經典跨資產分散對照：將現金流 MDD 壓至僅 -12.41%（僅 SPY 四分之一），但 0% 槓桿下累積總資產為 $1,973 萬（+218.3%），直觀對比無槓桿抗震之收益代價。",
      weights: { SPY: 25, MOM_SPMO: 0, SPLV: 0, VT: 0, "0050_USD": 0, QQQ: 0, SPYG: 0, MOM_MTUM: 0, GLD: 25, SHY: 25, IEF: 25 },
      oldBondDip: "none",
      bondDipThPct: 38,
      pledgeRatio: 0,
      pledgeRate: 3.0,
      attackAsset: "QQQ",
      autoGrowth: "SPY"
    },
    {
      id: "cf-fav-spy-spmo",
      tag: "🔥 極簡最愛 A（含2015前模型）：3檔動能",
      title: "40% SPY + 40% SPMO + 20% 短債SHY",
      weightsText: "平時 40/40/20｜不質押、破-35%短債轉QQQ",
      desc: "僅 3 檔極簡 ETF，620萬滾出逾 4,000 萬美元（註：SPMO 於 2015 年前採用動能因子模型估算）。",
      weights: { SPY: 40, MOM_SPMO: 40, SPLV: 0, VT: 0, "0050_USD": 0, QQQ: 0, SPYG: 0, MOM_MTUM: 0, GLD: 0, SHY: 20, IEF: 0 },
      oldBondDip: "shy_only",
      bondDipThPct: 35,
      pledgeRatio: 0,
      pledgeRate: 3.0,
      attackAsset: "QQQ",
      autoGrowth: "MOM_SPMO"
    },
    {
      id: "cf-fav-spy-splv",
      tag: "⭐ 極簡最愛 B（含2011前模型）：3檔低波",
      title: "40% SPY + 40% SPLV + 20% 短債SHY",
      weightsText: "平時 40/40/20｜不質押、破-35%短債轉QQQ",
      desc: "極簡穩健睡眠陣！把最大跌幅壓在約 -30%（註：SPLV 於 2011 年前採用低波動因子模型估算）。",
      weights: { SPY: 40, MOM_SPMO: 0, SPLV: 40, VT: 0, "0050_USD": 0, QQQ: 0, SPYG: 0, MOM_MTUM: 0, GLD: 0, SHY: 20, IEF: 0 },
      oldBondDip: "shy_only",
      bondDipThPct: 35,
      pledgeRatio: 0,
      pledgeRate: 3.0,
      attackAsset: "QQQ",
      autoGrowth: "SPY"
    }
  ];

  // 預設選中第一張「雙目標王（真數據零模型）：台美45/55 ＋ 質押30%」
  const state = {
    activeRouteId: CF_ROUTES[0].id,
    initCapWan: 100,       // 100 萬美元 = $1,000,000
    annualAddWan: 20,      // 20 萬美元/年 = $200,000
    schedule: "monthly_2001",
    crashDcaMode: "regime", // "regime" | "calendar_year" | "off"
    growthSlotPref: "AUTO",
    crashThPct: 20,        // -20% 認定股災
    oldBondDip: CF_ROUTES[0].oldBondDip,
    bondDipThPct: CF_ROUTES[0].bondDipThPct,
    pledgeRatio: CF_ROUTES[0].pledgeRatio,
    pledgeRate: CF_ROUTES[0].pledgeRate,
    attackAsset: CF_ROUTES[0].attackAsset,
    weights: { ...CF_ROUTES[0].weights },
    logScale: false
  };

  let curSim = null;
  let staticDcaSim = null;
  let bmSpySim = null;
  let bmQqqSim = null;

  // 處理舊債反擊賣出 QQQ 後：當回到前高重設時，若原目標權重本身就有常態 QQQ（如 15% QQQ），也能精確按 normWeights 恢復！
  // (檢查點：下方 dipActive 回到前高時 `for (const k of Object.keys(holdings)) holdings[k] = 0; for (const [k, w] of Object.entries(normWeights)) holdings[k] = endEquity * w;` 已經完美支援常態 QQQ 權重恢復！)
  function resolveGrowthSlot(normWeights, pref) {
    if (pref && pref !== "AUTO") return pref;
    if ((normWeights.MOM_SPMO || 0) > 0) return "MOM_SPMO";
    if ((normWeights.SPYG || 0) > 0) return "SPYG";
    if ((normWeights.MOM_MTUM || 0) > 0) return "MOM_MTUM";
    if ((normWeights["0050_USD"] || 0) > 0 && (normWeights["0050_USD"] || 0) >= (normWeights.SPY || 0)) return "0050_USD";
    if ((normWeights["0050_TWD"] || 0) > 0 && (normWeights["0050_TWD"] || 0) >= (normWeights.SPY || 0)) return "0050_TWD";
    if ((normWeights.SPY || 0) > 0) return "SPY";
    return "MOM_SPMO";
  }

  // 精算月度現金流內部報酬率 IRR (年化)
  function computeAnnualizedIrr(initCap, contribs, finalVal) {
    const n = contribs.length;
    if (finalVal <= 0 || initCap + contribs.reduce((a, b) => a + b, 0) <= 0) return 0;
    let lo = -0.06, hi = 0.06;
    for (let iter = 0; iter < 70; iter++) {
      const mid = (lo + hi) / 2;
      let fv = initCap * Math.pow(1 + mid, n);
      for (let t = 0; t < n; t++) {
        if (contribs[t] > 0) {
          // 月初投入經歷 n - t 個月複利
          fv += contribs[t] * Math.pow(1 + mid, n - t);
        }
      }
      if (fv > finalVal) hi = mid;
      else lo = mid;
    }
    const rMonth = (lo + hi) / 2;
    return Math.pow(1 + rMonth, 12) - 1;
  }

  // 預先標記哪些日曆年度曾觸及股災門檻
  function buildCrashCalendarYears(crashThDecimal) {
    const set = new Set();
    for (let i = 0; i < DATA.periods.length; i++) {
      if (DATA.spyTracker.dailyWorstDd[i] <= crashThDecimal || DATA.spyTracker.monthDd[i] <= crashThDecimal) {
        set.add(parseInt(DATA.periods[i].slice(0, 4), 10));
      }
    }
    return set;
  }

  // ==========================================================================
  // 核心現金流回測引擎（100萬打底 ＋ 每年加碼20萬 ＋ 股災定期定額全放成長位）
  // ==========================================================================
  function runCashflowBacktest(cfg) {
    const initCap = cfg.initCapWan * 10000;
    const annualAdd = cfg.annualAddWan * 10000;
    const n = DATA.periods.length;

    const rawSum = Object.values(cfg.weights).reduce((a, b) => a + b, 0);
    const normWeights = {};
    if (rawSum > 0) {
      for (const [k, v] of Object.entries(cfg.weights)) {
        if (v > 0) normWeights[k] = v / rawSum;
      }
    } else {
      normWeights.SPY = 1.0;
    }

    const growthAsset = resolveGrowthSlot(normWeights, cfg.growthSlotPref);
    const attackAsset = cfg.attackAsset || "QQQ";
    const pledgeRatio = (cfg.pledgeRatio || 0) / 100;
    const pledgeRate = (cfg.pledgeRate !== undefined ? cfg.pledgeRate : 3.0) / 100;
    const crashThDec = -(Math.abs(cfg.crashThPct) / 100);
    const bondDipThDec = -(Math.abs(cfg.bondDipThPct) / 100);
    const crashYearsSet = buildCrashCalendarYears(crashThDec);

    const holdings = {};
    for (const [k, w] of Object.entries(normWeights)) {
      holdings[k] = initCap * w;
    }
    if (!(growthAsset in holdings)) holdings[growthAsset] = 0;
    if (!(attackAsset in holdings)) holdings[attackAsset] = 0;

    let pendingCash = 0;
    let tranchesRemaining = 0;
    let dipActive = false;
    let dipTargetAth = 0;
    let debt = 0;
    let minMaintRatio = Infinity;

    let crashRegimeActive = false;
    let crashTargetAth = 0;

    let peakEquity = initCap;
    let maxDrawdown = 0;
    let totalInvested = initCap;

    const contribs = new Array(n).fill(0);
    const monthlySeries = new Array(n);
    const annualLedger = {};
    let crashRedirectMonths = 0;
    let crashRedirectTotalUsd = 0;

    let prevYrEndEquity = initCap;
    let curYrTrack = null;
    let yrPeakEq = initCap;
    let yrMddMin = 0;

    for (let i = 0; i < n; i++) {
      const ym = DATA.periods[i];
      const yr = parseInt(ym.slice(0, 4), 10);
      const mNum = parseInt(ym.slice(5, 7), 10);

      if (yr !== curYrTrack) {
        if (curYrTrack !== null) {
          prevYrEndEquity = monthlySeries[i - 1].equity;
        }
        curYrTrack = yr;
        yrPeakEq = prevYrEndEquity;
        yrMddMin = 0;
      }

      if (!(yr in annualLedger)) {
        annualLedger[yr] = {
          year: yr,
          addedUsd: (yr === 2000 ? initCap : 0),
          crashRedirectUsd: 0,
          normalDcaUsd: 0,
          endEquity: 0,
          cumInvested: 0,
          intraYearMdd: 0
        };
      }

      const spyClose = DATA.spyTracker.close[i];
      const spyAth = DATA.spyTracker.ath[i];
      const spyMonthDd = DATA.spyTracker.monthDd[i];
      const spyDailyDd = DATA.spyTracker.dailyWorstDd[i];

      // 判定是否進入股災狀態
      if (cfg.crashDcaMode === "regime") {
        if (!crashRegimeActive && (spyDailyDd <= crashThDec || spyMonthDd <= crashThDec)) {
          crashRegimeActive = true;
          crashTargetAth = spyAth;
        }
      }

      // 1. 本月新增現金流投入（月初扣款）
      let addThisMonth = 0;
      if (cfg.schedule === "monthly_2001" && yr >= 2001) {
        addThisMonth = annualAdd / 12;
      } else if (cfg.schedule === "monthly_2000") {
        addThisMonth = annualAdd / 12;
      } else if (cfg.schedule === "annual_jan_2001" && yr >= 2001 && mNum === 1) {
        addThisMonth = annualAdd;
      }

      let isCrashRedirectMonth = false;
      if (addThisMonth > 0) {
        contribs[i] = addThisMonth;
        totalInvested += addThisMonth;
        annualLedger[yr].addedUsd += addThisMonth;

        if (cfg.crashDcaMode === "regime" && crashRegimeActive) {
          isCrashRedirectMonth = true;
        } else if (cfg.crashDcaMode === "calendar_year" && crashYearsSet.has(yr)) {
          isCrashRedirectMonth = true;
        }

        if (isCrashRedirectMonth) {
          holdings[growthAsset] = (holdings[growthAsset] || 0) + addThisMonth;
          crashRedirectMonths++;
          crashRedirectTotalUsd += addThisMonth;
          annualLedger[yr].crashRedirectUsd += addThisMonth;
        } else {
          for (const [k, w] of Object.entries(normWeights)) {
            holdings[k] = (holdings[k] || 0) + addThisMonth * w;
          }
          annualLedger[yr].normalDcaUsd += addThisMonth;
        }
      }

      // 2. 當月資產依真實含息報酬增長；若有質押借款則計提當月利息
      for (const k of Object.keys(holdings)) {
        if (holdings[k] > 0) {
          holdings[k] *= (1 + DATA.returns[k][i]);
        }
      }
      if (debt > 0) {
        debt *= (1 + pledgeRate / 12.0);
      }

      let endGross = pendingCash;
      for (const k of Object.keys(holdings)) endGross += holdings[k];
      const endEquity = Math.max(0, endGross - debt);

      if (debt > 0.0001) {
        const maintPct = (endGross / debt) * 100;
        if (maintPct < minMaintRatio) minMaintRatio = maintPct;
      }

      if (endEquity >= peakEquity) peakEquity = endEquity;
      const dd = peakEquity > 0 ? (endEquity / peakEquity) - 1 : 0;
      if (dd < maxDrawdown) maxDrawdown = dd;

      // 檢查股災週期是否已回到前高解除
      if (crashRegimeActive && spyClose >= crashTargetAth) {
        crashRegimeActive = false;
      }

      // 3. 帳上舊債券部位與危機質押逢深跌分三批轉買進攻標的（選配）
      if (cfg.oldBondDip !== "none") {
        if (dipActive) {
          if (spyClose >= dipTargetAth) {
            for (const k of Object.keys(holdings)) holdings[k] = 0;
            pendingCash = 0;
            tranchesRemaining = 0;
            debt = 0;
            dipActive = false;
            for (const [k, w] of Object.entries(normWeights)) {
              holdings[k] = endEquity * w;
            }
          } else if (tranchesRemaining > 0 && pendingCash > 0) {
            const amt = pendingCash / tranchesRemaining;
            pendingCash -= amt;
            holdings[attackAsset] = (holdings[attackAsset] || 0) + amt;
            tranchesRemaining--;
          }
        } else {
          if (spyMonthDd <= bondDipThDec) {
            let liq = 0;
            if (cfg.oldBondDip === "shy_only" || cfg.oldBondDip === "all_bonds") {
              const bondTargets = cfg.oldBondDip === "shy_only" ? ["SHY"] : ["SHY", "IEF"];
              for (const bk of bondTargets) {
                if (holdings[bk] > 0) {
                  liq += holdings[bk];
                  holdings[bk] = 0;
                }
              }
            }
            const borrowAmt = Math.max(0, endEquity * pledgeRatio);
            const totalDeploy = liq + borrowAmt;
            if (totalDeploy > 0) {
              debt += borrowAmt;
              dipActive = true;
              dipTargetAth = spyAth;
              const first = totalDeploy / 3;
              holdings[attackAsset] = (holdings[attackAsset] || 0) + first;
              pendingCash = totalDeploy - first;
              tranchesRemaining = 2;
              if (borrowAmt > 0) {
                const maintNow = ((endGross + borrowAmt) / debt) * 100;
                if (maintNow < minMaintRatio) minMaintRatio = maintNow;
              }
            }
          }
        }
      }

      // 4. 常態年底再平衡（處於股災累積成長股期間或持有抄底 QQQ 期間暫停將低檔成長股賣回債券）
      const holdOffRebal =
        dipActive ||
        (cfg.crashDcaMode === "regime" && crashRegimeActive) ||
        (cfg.crashDcaMode === "calendar_year" && crashYearsSet.has(yr) && spyMonthDd < -0.10);

      if (!holdOffRebal && mNum === 12) {
        for (const k of Object.keys(holdings)) holdings[k] = 0;
        for (const [k, w] of Object.entries(normWeights)) {
          holdings[k] = endEquity * w;
        }
      }

      annualLedger[yr].endEquity = endEquity;
      annualLedger[yr].cumInvested = totalInvested;
      if (endEquity > yrPeakEq) yrPeakEq = endEquity;
      const yrDd = yrPeakEq > 0 ? (endEquity / yrPeakEq) - 1 : 0;
      if (yrDd < yrMddMin) yrMddMin = yrDd;
      annualLedger[yr].intraYearMdd = yrMddMin;

      monthlySeries[i] = {
        ym,
        equity: endEquity,
        cumInvested: totalInvested,
        dd,
        isCrashRedirectMonth
      };
    }

    const finalEquity = monthlySeries[n - 1].equity;
    const netProfit = finalEquity - totalInvested;
    const multipleOnPrincipal = totalInvested > 0 ? finalEquity / totalInvested : 0;
    const irr = computeAnnualizedIrr(initCap, contribs, finalEquity);

    return {
      growthAsset,
      totalInvested,
      finalEquity,
      netProfit,
      multipleOnPrincipal,
      irr,
      maxDrawdown,
      crashRedirectMonths,
      crashRedirectTotalUsd,
      minMaintRatio: minMaintRatio < 1e8 ? minMaintRatio : null,
      monthlySeries,
      annualLedger
    };
  }

  // ==========================================================================
  // UI 同步與渲染
  // ==========================================================================
  function syncRange(el) {
    el.style.setProperty("--attr-min", el.min || 0);
    el.style.setProperty("--attr-max", el.max || 100);
    el.style.setProperty("--control-value", el.value);
  }

  function fmtWan(usd) {
    const wan = usd / 10000;
    return `$${Math.round(wan).toLocaleString()} 萬`;
  }

  function initControls() {
    const slidersWrap = document.getElementById("cf-sliders-container");
    slidersWrap.innerHTML = "";
    for (const meta of ASSET_META) {
      const val = state.weights[meta.key] || 0;
      const div = document.createElement("div");
      div.className = "slider-item";
      div.innerHTML = `
        <div class="slider-label-row">
          <label for="cfs-${meta.key}">${meta.label}</label>
          <span class="slider-val-badge" id="cfv-${meta.key}">${val}%</span>
        </div>
        <input type="range" id="cfs-${meta.key}" min="0" max="100" step="5" value="${val}" aria-valuetext="${val}%">
      `;
      slidersWrap.appendChild(div);
      const inp = div.querySelector("input");
      syncRange(inp);
      inp.addEventListener("input", () => {
        state.weights[meta.key] = parseInt(inp.value, 10);
        state.activeRouteId = null;
        document.getElementById(`cfv-${meta.key}`).textContent = `${inp.value}%`;
        syncRange(inp);
        refreshAll();
      });
    }

    function bindRange(id, valId, prop, fmtFn) {
      const el = document.getElementById(id);
      syncRange(el);
      el.addEventListener("input", () => {
        state[prop] = parseInt(el.value, 10);
        document.getElementById(valId).textContent = fmtFn(state[prop]);
        syncRange(el);
        refreshAll();
      });
    }

    bindRange("init-cap-range", "init-cap-val", "initCapWan", v => `$${v} 萬`);
    bindRange("annual-add-range", "annual-add-val", "annualAddWan", v => `$${v} 萬/年`);
    bindRange("crash-th-range", "crash-th-val", "crashThPct", v => `-${v}%`);
    bindRange("bond-dip-th-range", "bond-dip-th-val", "bondDipThPct", v => `-${v}%`);
    bindRange("cf-pledge-ratio-range", "cf-pledge-ratio-val", "pledgeRatio", v => `${v}%`);

    document.getElementById("cf-pledge-rate-select")?.addEventListener("change", e => {
      state.pledgeRate = parseFloat(e.target.value);
      state.activeRouteId = null;
      refreshAll();
    });
    document.getElementById("cf-attack-asset-select")?.addEventListener("change", e => {
      state.attackAsset = e.target.value;
      state.activeRouteId = null;
      refreshAll();
    });

    document.getElementById("contrib-schedule-select").addEventListener("change", e => {
      state.schedule = e.target.value;
      refreshAll();
    });
    document.getElementById("crash-dca-mode-select").addEventListener("change", e => {
      state.crashDcaMode = e.target.value;
      refreshAll();
    });
    document.getElementById("growth-slot-select").addEventListener("change", e => {
      state.growthSlotPref = e.target.value;
      refreshAll();
    });
    document.getElementById("old-bond-dip-select").addEventListener("change", e => {
      state.oldBondDip = e.target.value;
      refreshAll();
    });
    document.getElementById("cf-log-toggle").addEventListener("change", e => {
      state.logScale = e.target.checked;
      drawCfEquityChart();
    });

    document.getElementById("cf-normalize-btn").addEventListener("click", () => {
      const sum = Object.values(state.weights).reduce((a, b) => a + b, 0);
      if (sum <= 0) return;
      let running = 0;
      const active = ASSET_META.map(m => m.key).filter(k => state.weights[k] > 0);
      active.forEach((k, idx) => {
        if (idx === active.length - 1) state.weights[k] = Math.max(0, 100 - running);
        else {
          const r = Math.round((state.weights[k] / sum) * 20) * 5;
          state.weights[k] = r;
          running += r;
        }
      });
      syncSlidersFromState();
      refreshAll();
    });
  }

  function syncSlidersFromState() {
    for (const meta of ASSET_META) {
      const v = state.weights[meta.key] || 0;
      const inp = document.getElementById(`cfs-${meta.key}`);
      if (inp) {
        inp.value = String(v);
        document.getElementById(`cfv-${meta.key}`).textContent = `${v}%`;
        syncRange(inp);
      }
    }
    const obd = document.getElementById("old-bond-dip-select");
    if (obd) obd.value = state.oldBondDip;
    const bdr = document.getElementById("bond-dip-th-range");
    if (bdr) {
      bdr.value = String(state.bondDipThPct);
      document.getElementById("bond-dip-th-val").textContent = `-${state.bondDipThPct}%`;
      syncRange(bdr);
    }
    const prr = document.getElementById("cf-pledge-ratio-range");
    if (prr) {
      prr.value = String(state.pledgeRatio);
      document.getElementById("cf-pledge-ratio-val").textContent = `${state.pledgeRatio}%`;
      syncRange(prr);
    }
    const prate = document.getElementById("cf-pledge-rate-select");
    if (prate) prate.value = String(state.pledgeRate);
    const patt = document.getElementById("cf-attack-asset-select");
    if (patt) patt.value = state.attackAsset;
  }

  function renderRouteCards() {
    const wrap = document.getElementById("cf-recipe-cards");
    wrap.innerHTML = "";
    for (const r of CF_ROUTES) {
      const sim = runCashflowBacktest({
        ...state,
        weights: r.weights,
        oldBondDip: r.oldBondDip || state.oldBondDip,
        bondDipThPct: r.bondDipThPct || state.bondDipThPct,
        pledgeRatio: r.pledgeRatio !== undefined ? r.pledgeRatio : state.pledgeRatio,
        pledgeRate: r.pledgeRate || state.pledgeRate,
        attackAsset: r.attackAsset || state.attackAsset,
        growthSlotPref: state.growthSlotPref === "AUTO" ? "AUTO" : state.growthSlotPref
      });
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "recipe-card" + (state.activeRouteId === r.id ? " is-active" : "");
      const totRetPct = ((sim.finalEquity / sim.totalInvested) - 1) * 100;
      const spyTotRetPct = bmSpySim ? ((bmSpySim.finalEquity / bmSpySim.totalInvested) - 1) * 100 : 0;
      const diffSpyTotPct = totRetPct - spyTotRetPct;
      btn.innerHTML = `
        <div>
          <span class="recipe-tag">${r.tag}</span>
          <h3 class="recipe-title">${r.title}</h3>
          <p class="recipe-weights">${r.weightsText}</p>
          <p class="recipe-desc">${r.desc}</p>
        </div>
        <div class="recipe-metrics">
          <div class="rm-item">
            <span class="rm-label">終值 / 總報酬 %</span>
            <span class="rm-val text-pos">${fmtWan(sim.finalEquity)}</span>
            <small class="text-pos" style="font-weight:700">+${totRetPct.toFixed(1)}% (IRR ${(sim.irr * 100).toFixed(2)}%)</small>
          </div>
          <div class="rm-item">
            <span class="rm-label">對標全押 SPY</span>
            <span class="rm-val ${diffSpyTotPct >= 0 ? "text-pos" : "text-neg"}">${diffSpyTotPct >= 0 ? "+" : ""}${diffSpyTotPct.toFixed(1)}%</span>
            <small style="color:var(--text-secondary)">SPY總報酬 +${spyTotRetPct.toFixed(1)}%</small>
          </div>
          <div class="rm-item">
            <span class="rm-label">最大跌幅保護</span>
            <span class="rm-val text-gold">${(sim.maxDrawdown * 100).toFixed(2)}%</span>
          </div>
        </div>
      `;
      btn.addEventListener("click", () => {
        state.activeRouteId = r.id;
        state.weights = { ...r.weights };
        if (r.oldBondDip) state.oldBondDip = r.oldBondDip;
        if (r.bondDipThPct) state.bondDipThPct = r.bondDipThPct;
        if (r.pledgeRatio !== undefined) state.pledgeRatio = r.pledgeRatio;
        if (r.pledgeRate) state.pledgeRate = r.pledgeRate;
        if (r.attackAsset) state.attackAsset = r.attackAsset;
        syncSlidersFromState();
        refreshAll();
      });
      wrap.appendChild(btn);
    }
  }

  function refreshAll() {
    const sum = Object.values(state.weights).reduce((a, b) => a + b, 0);
    const sumEl = document.getElementById("cf-weight-total");
    sumEl.textContent = `${sum}%`;
    sumEl.className = sum === 100 ? "text-pos" : "text-gold";

    curSim = runCashflowBacktest(state);
    staticDcaSim = runCashflowBacktest({ ...state, crashDcaMode: "off", oldBondDip: "none", pledgeRatio: 0 });
    bmSpySim = runCashflowBacktest({ ...state, weights: { SPY: 100 }, crashDcaMode: "off", oldBondDip: "none", pledgeRatio: 0 });
    bmQqqSim = runCashflowBacktest({ ...state, weights: { QQQ: 100 }, crashDcaMode: "off", oldBondDip: "none", pledgeRatio: 0 });

    renderRouteCards();
    renderBenchmarkBanner();
    renderKpisAndDiagnosis();
    renderCfMddAudit();
    renderAnnualLedgerTable();
    drawCfEquityChart();
    drawCfDrawdownChart();
  }

  function renderBenchmarkBanner() {
    const el = document.getElementById("cf-benchmark-container");
    const activeRoute = CF_ROUTES.find(r => r.id === state.activeRouteId);
    const curTitle = activeRoute ? activeRoute.tag : "★ 您目前的自訂現金流路線";

    const diffSpyWan = Math.round((curSim.finalEquity - bmSpySim.finalEquity) / 10000);
    const spyTotPct = ((bmSpySim.finalEquity / bmSpySim.totalInvested) - 1) * 100;
    const qqqTotPct = ((bmQqqSim.finalEquity / bmQqqSim.totalInvested) - 1) * 100;
    const curTotPct = ((curSim.finalEquity / curSim.totalInvested) - 1) * 100;
    const diffSpyTotPct = curTotPct - spyTotPct;
    const diffSpyIrrPct = (curSim.irr - bmSpySim.irr) * 100;
    const savedSpyMdd = ((Math.abs(bmSpySim.maxDrawdown) - Math.abs(curSim.maxDrawdown)) * 100);
    const savedQqqMdd = ((Math.abs(bmQqqSim.maxDrawdown) - Math.abs(curSim.maxDrawdown)) * 100).toFixed(1);

    el.innerHTML = `
      <div class="bm-card bm-spy">
        <div class="bm-head">
          <h3 class="bm-title">基準一：100% 全投 SPY（相同現金流）</h3>
          <span class="bm-badge">本金 ${fmtWan(bmSpySim.totalInvested)}</span>
        </div>
        <div class="bm-stats">
          <div class="rm-item"><span class="rm-label">最終總資產</span><span class="rm-val">${fmtWan(bmSpySim.finalEquity)}</span></div>
          <div class="rm-item"><span class="rm-label">IRR / 總報酬 %</span><span class="rm-val">${(bmSpySim.irr * 100).toFixed(2)}%</span><small class="text-pos" style="font-weight:700">+${spyTotPct.toFixed(1)}%</small></div>
          <div class="rm-item"><span class="rm-label">最大跌幅 (痛感)</span><span class="rm-val text-neg">${(bmSpySim.maxDrawdown * 100).toFixed(2)}%</span></div>
        </div>
        <p class="bm-note">淨賺獲利 +${fmtWan(bmSpySim.netProfit)}（總報酬 +${spyTotPct.toFixed(1)}%），金融海嘯期間曾重挫近四成六。</p>
      </div>

      <div class="bm-card bm-qqq">
        <div class="bm-head">
          <h3 class="bm-title">基準二：100% 全投 QQQ（相同現金流）</h3>
          <span class="bm-badge">本金 ${fmtWan(bmQqqSim.totalInvested)}</span>
        </div>
        <div class="bm-stats">
          <div class="rm-item"><span class="rm-label">最終總資產</span><span class="rm-val">${fmtWan(bmQqqSim.finalEquity)}</span></div>
          <div class="rm-item"><span class="rm-label">IRR / 總報酬 %</span><span class="rm-val">${(bmQqqSim.irr * 100).toFixed(2)}%</span><small class="text-pos" style="font-weight:700">+${qqqTotPct.toFixed(1)}%</small></div>
          <div class="rm-item"><span class="rm-label">最大跌幅 (崩潰)</span><span class="rm-val text-neg">${(bmQqqSim.maxDrawdown * 100).toFixed(2)}%</span></div>
        </div>
        <p class="bm-note">雖受惠 2000–2002 低檔持續扣款終值高，但途中高達 -65.62% 的崩跌極難抱住。</p>
      </div>

      <div class="bm-card bm-active-route">
        <div class="bm-head">
          <h3 class="bm-title">${curTitle}</h3>
          <span class="bm-badge" style="color:var(--accent)">對標全押 SPY（不管漲跌）</span>
        </div>
        <div class="bm-stats">
          <div class="rm-item"><span class="rm-label">最終總資產</span><span class="rm-val text-pos">${fmtWan(curSim.finalEquity)}</span></div>
          <div class="rm-item"><span class="rm-label">IRR / 總報酬 %</span><span class="rm-val text-pos">${(curSim.irr * 100).toFixed(2)}%</span><small class="${curTotPct >= 0 ? "text-pos" : "text-neg"}" style="font-weight:700">${curTotPct >= 0 ? "+" : ""}${curTotPct.toFixed(1)}%</small></div>
          <div class="rm-item"><span class="rm-label">最大跌幅保護</span><span class="rm-val text-gold">${(curSim.maxDrawdown * 100).toFixed(2)}%</span></div>
        </div>
        <p class="bm-note">
          <strong>對決全押 SPY：</strong>資產 <strong class="${diffSpyWan >= 0 ? "text-pos" : "text-neg"}">${diffSpyWan >= 0 ? `+$${diffSpyWan.toLocaleString()} 萬` : `-$${Math.abs(diffSpyWan).toLocaleString()} 萬`}</strong>｜總報酬 <strong class="${diffSpyTotPct >= 0 ? "text-pos" : "text-neg"}">${diffSpyTotPct >= 0 ? "+" : ""}${diffSpyTotPct.toFixed(1)}%</strong>（IRR ${diffSpyIrrPct >= 0 ? "+" : ""}${diffSpyIrrPct.toFixed(2)}%），最大跌幅 <strong class="${savedSpyMdd >= 0 ? "text-pos" : "text-neg"}">${savedSpyMdd >= 0 ? `比 SPY 少跌 ${savedSpyMdd.toFixed(1)}%` : `比 SPY 多跌 ${Math.abs(savedSpyMdd).toFixed(1)}%`}</strong>（比 QQQ 少跌 ${savedQqqMdd}%）。
        </p>
      </div>
    `;
  }

  function renderKpisAndDiagnosis() {
    const bonusVsStatic = curSim.finalEquity - staticDcaSim.finalEquity;
    const growthLabel = ASSET_SHORT[curSim.growthAsset] || curSim.growthAsset;
    const totRetPct = ((curSim.finalEquity / curSim.totalInvested) - 1) * 100;
    const spyTotRetPct = ((bmSpySim.finalEquity / bmSpySim.totalInvested) - 1) * 100;
    const diffSpyTotPct = totRetPct - spyTotRetPct;
    const diffSpyIrrPct = (curSim.irr - bmSpySim.irr) * 100;
    const savedSpyMddPct = (Math.abs(bmSpySim.maxDrawdown) - Math.abs(curSim.maxDrawdown)) * 100;

    document.getElementById("cf-kpi-container").innerHTML = `
      <div class="kpi-card kpi-highlight">
        <div class="kpi-label">2026 最終累積總資產</div>
        <div class="kpi-value text-pos">${fmtWan(curSim.finalEquity)}</div>
        <div class="kpi-delta">約合 $${(curSim.finalEquity / 1e6).toFixed(2)}M 百萬美元（本金放大 ${curSim.multipleOnPrincipal.toFixed(2)} 倍）</div>
      </div>
      <div class="kpi-card kpi-highlight">
        <div class="kpi-label">累積總報酬率 % (淨賺/總本金)</div>
        <div class="kpi-value ${totRetPct >= spyTotRetPct ? "text-pos" : ""}">${totRetPct >= 0 ? "+" : ""}${totRetPct.toFixed(1)}%</div>
        <div class="kpi-delta ${diffSpyTotPct >= 0 ? "text-pos" : "text-neg"}">對標全押 SPY (+${spyTotRetPct.toFixed(1)}%)：${diffSpyTotPct >= 0 ? "+" : ""}${diffSpyTotPct.toFixed(1)}%</div>
      </div>
      <div class="kpi-card kpi-highlight">
        <div class="kpi-label">最大跌幅保護 (MDD)</div>
        <div class="kpi-value text-gold">${(curSim.maxDrawdown * 100).toFixed(2)}%</div>
        <div class="kpi-delta ${savedSpyMddPct >= 0 ? "text-pos" : "text-neg"}">較全押 SPY (${(bmSpySim.maxDrawdown * 100).toFixed(2)}%) ${savedSpyMddPct >= 0 ? `少跌 ${savedSpyMddPct.toFixed(1)}%` : `多跌 ${Math.abs(savedSpyMddPct).toFixed(1)}%`}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">資金內部年化報酬 (IRR)</div>
        <div class="kpi-value">${(curSim.irr * 100).toFixed(2)}%</div>
        <div class="kpi-delta ${diffSpyIrrPct >= 0 ? "text-pos" : "text-neg"}">對標 SPY (${(bmSpySim.irr * 100).toFixed(2)}%)：${diffSpyIrrPct >= 0 ? "+" : ""}${diffSpyIrrPct.toFixed(2)}%｜${curSim.minMaintRatio ? `維持率 <strong>${curSim.minMaintRatio.toFixed(0)}%</strong>` : "月度精確IRR"}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">累計總投入本金</div>
        <div class="kpi-value">${fmtWan(curSim.totalInvested)}</div>
        <div class="kpi-delta">打底 $${state.initCapWan}萬 ＋ 定期累計投入 $${Math.round((curSim.totalInvested - state.initCapWan * 10000) / 10000).toLocaleString()}萬</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">股災動態轉向額外增益</div>
        <div class="kpi-value ${bonusVsStatic >= 0 ? "text-pos" : "text-neg"}">${bonusVsStatic >= 0 ? "+" : ""}${fmtWan(bonusVsStatic)}</div>
        <div class="kpi-delta">淨獲利 ${curSim.netProfit >= 0 ? "+" : ""}${fmtWan(curSim.netProfit)}｜死板定投 ${fmtWan(staticDcaSim.finalEquity)}</div>
      </div>
    `;

    const maintTip = curSim.minMaintRatio
      ? `｜危機質押期間最低總資產維持率達 <strong>${curSim.minMaintRatio.toFixed(0)}%</strong>（未接近 130% 追繳線）。`
      : "";
    document.getElementById("cf-diagnosis-box").innerHTML = `
      <div>
        💡 <strong>股災定期定額與危機質押解析：</strong>在過去 27 年間，共有 <strong>${curSim.crashRedirectMonths} 個扣款期（累計將 ${fmtWan(curSim.crashRedirectTotalUsd)} 新投入資金）</strong>在股災低檔 100% 集中打入成長位置 <strong>【${growthLabel}】</strong>，搭配深跌轉債與危機質押機制，較死板按固定比例扣款<strong>額外多賺了 ${bonusVsStatic >= 0 ? "+" : ""}${fmtWan(bonusVsStatic)}美元</strong>${maintTip}
      </div>
    `;
  }

  function renderCfMddAudit() {
    const el = document.getElementById("cf-mdd-audit-container");
    if (!el) return;
    const yrs = Object.keys(curSim.annualLedger).map(Number).sort((a, b) => a - b);
    const curMdds = yrs.map(y => curSim.annualLedger[y].intraYearMdd || 0);
    const statMdds = yrs.map(y => staticDcaSim.annualLedger[y].intraYearMdd || 0);
    const spyMdds = yrs.map(y => bmSpySim.annualLedger[y].intraYearMdd || 0);

    const summarize = (arr) => ({
      avg: arr.reduce((a, b) => a + b, 0) / (arr.length || 1),
      under5: arr.filter(d => d >= -0.05).length,
      b5to15: arr.filter(d => d < -0.05 && d >= -0.15).length,
      b15to25: arr.filter(d => d < -0.15 && d >= -0.25).length,
      over25: arr.filter(d => d < -0.25).length
    });
    const cd = summarize(curMdds), sd = summarize(statMdds), bd = summarize(spyMdds);

    // 提取現金流前 3 大獨立水下波段
    const rawEps = [];
    let pkEq = state.initCapWan * 10000;
    let pkYm = "1999-12", inDd = false, wDepth = 0, trYm = pkYm;
    for (let i = 0; i < curSim.monthlySeries.length; i++) {
      const m = curSim.monthlySeries[i];
      if (m.equity >= pkEq) {
        if (inDd && wDepth < 0) {
          const pkIdx = pkYm === "1999-12" ? -1 : DATA.periods.indexOf(pkYm);
          rawEps.push({ peakYm: pkYm, troughYm: trYm, recoveryYm: m.ym, depth: wDepth, months: i - pkIdx });
        }
        pkEq = m.equity; pkYm = m.ym; inDd = false; wDepth = 0;
      } else {
        inDd = true;
        const dd = pkEq > 0 ? (m.equity / pkEq) - 1 : 0;
        if (dd < wDepth) { wDepth = dd; trYm = m.ym; }
      }
    }
    if (inDd && wDepth < 0) {
      const lastIdx = curSim.monthlySeries.length - 1;
      const pkIdx = pkYm === "1999-12" ? -1 : DATA.periods.indexOf(pkYm);
      rawEps.push({ peakYm: pkYm, troughYm: trYm, recoveryYm: null, depth: wDepth, months: lastIdx - pkIdx });
    }
    const topEps = rawEps.sort((a, b) => a.depth - b.depth).slice(0, 3);

    const rows = [
      { label: "超穩年 (≤ 5%)", c: cd.under5, sc: bd.under5, color: "var(--pos)" },
      { label: "可控年 (5%～15%)", c: cd.b5to15, sc: bd.b5to15, color: "var(--accent)" },
      { label: "警戒年 (15%～25%)", c: cd.b15to25, sc: bd.b15to25, color: "var(--gold)" },
      { label: "重挫年 (> 25%)", c: cd.over25, sc: bd.over25, color: "var(--neg)" }
    ];

    el.innerHTML = `
      <div class="mdd-audit-card">
        <h4>🛡️ 現金流策略年度內 MDD 壓力分佈（2000–2026 共 27 年）</h4>
        <p class="mdd-audit-sub">追蹤帳面總資產於每年內的最大回撤年數分佈，對比固定定期定額與全押 SPY。</p>
        <div class="mdd-summary-pills">
          <div class="mdd-pill-box"><span class="mdd-pill-label">目前策略均年 MDD</span><span class="mdd-pill-val text-gold">${(cd.avg * 100).toFixed(2)}%</span></div>
          <div class="mdd-pill-box"><span class="mdd-pill-label">無轉向均年 MDD</span><span class="mdd-pill-val">${(sd.avg * 100).toFixed(2)}%</span></div>
          <div class="mdd-pill-box"><span class="mdd-pill-label">全押 SPY 均年 MDD</span><span class="mdd-pill-val text-neg">${(bd.avg * 100).toFixed(2)}%</span></div>
        </div>
        <div class="mdd-dist-list">
          ${rows.map(r => `
            <div class="mdd-dist-row">
              <span>${r.label}</span>
              <div class="mdd-bar-track"><div class="mdd-bar-fill" style="width:${(r.c / yrs.length) * 100}%;background:${r.color}"></div></div>
              <span style="text-align:end"><strong>${r.c} 年</strong> <small style="color:var(--text-secondary)">(SPY ${r.sc} 年)</small></span>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="mdd-audit-card">
        <h4>📉 現金流策略前 3 大獨立深跌波段明細</h4>
        <p class="mdd-audit-sub">檢視累計滾存過程中經歷過最深的三次總資產水下回撤與復甦月數。</p>
        <table class="mdd-ep-table">
          <thead><tr><th scope="col">#</th><th scope="col">波段 MDD</th><th scope="col">高點 → 谷底</th><th scope="col">復甦創高</th><th scope="col">套牢</th></tr></thead>
          <tbody>
            ${topEps.map((ep, i) => `
              <tr>
                <th scope="row">#${i + 1}</th>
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

  function renderAnnualLedgerTable() {
    const tbody = document.getElementById("cf-annual-tbody");
    const years = Object.keys(curSim.annualLedger).map(Number).sort((a, b) => a - b);
    const growthLabel = ASSET_SHORT[curSim.growthAsset] || curSim.growthAsset;

    tbody.innerHTML = years.map(yr => {
      const row = curSim.annualLedger[yr];
      const spyRow = bmSpySim.annualLedger[yr];
      const staticRow = staticDcaSim.annualLedger[yr];
      const profit = row.endEquity - row.cumInvested;
      const cumRetPct = row.cumInvested > 0 ? (profit / row.cumInvested) * 100 : 0;
      const diffSpyYrWan = Math.round((row.endEquity - spyRow.endEquity) / 10000);
      const yrMddPct = (row.intraYearMdd || 0) * 100;
      const spyYrMddPct = (spyRow.intraYearMdd || 0) * 100;
      const savedYrMdd = Math.abs(spyYrMddPct) - Math.abs(yrMddPct);

      let modeBadge = "";
      if (yr === 2000 && row.crashRedirectUsd === 0 && row.normalDcaUsd === 0) {
        modeBadge = `<span style="color:var(--text-secondary)">首年打底 $${state.initCapWan}萬 按原比例建倉</span>`;
      } else if (row.crashRedirectUsd > 0 && row.normalDcaUsd === 0) {
        modeBadge = `<strong class="text-gold">⚡ 全年股災加碼：100% 全放【${growthLabel}】</strong>`;
      } else if (row.crashRedirectUsd > 0) {
        modeBadge = `<strong class="text-gold">⚡ 部分月份股災全放【${growthLabel}】(${fmtWan(row.crashRedirectUsd)})</strong>`;
      } else {
        modeBadge = `<span style="color:var(--text-secondary)">常態按設定比例定期買進</span>`;
      }

      return `
        <tr>
          <th scope="row">${yr}</th>
          <td>+${fmtWan(row.addedUsd)}</td>
          <td>${fmtWan(row.cumInvested)}</td>
          <td style="text-align:start">${modeBadge}</td>
          <td class="text-pos"><strong>${fmtWan(row.endEquity)}</strong></td>
          <td class="${profit >= 0 ? "text-pos" : "text-neg"}">${profit >= 0 ? "+" : ""}${fmtWan(profit)}</td>
          <td class="${cumRetPct >= 0 ? "text-pos" : "text-neg"}"><strong>${cumRetPct >= 0 ? "+" : ""}${cumRetPct.toFixed(1)}%</strong></td>
          <td class="text-gold"><strong>${yrMddPct.toFixed(2)}%</strong> <small class="${savedYrMdd >= 0 ? "text-pos" : "text-neg"}">(${savedYrMdd >= 0 ? `少跌${savedYrMdd.toFixed(1)}%` : `多跌${Math.abs(savedYrMdd).toFixed(1)}%`})</small></td>
          <td class="${spyYrMddPct <= -15 ? "text-neg" : ""}">${spyYrMddPct.toFixed(2)}%</td>
          <td>${fmtWan(spyRow.endEquity)} <small class="${diffSpyYrWan >= 0 ? "text-pos" : "text-neg"}">(${diffSpyYrWan >= 0 ? "+" : ""}${diffSpyYrWan.toLocaleString()}萬)</small></td>
          <td>${fmtWan(staticRow.endEquity)}</td>
        </tr>
      `;
    }).join("");
  }

  // ==========================================================================
  // 圖表繪製與主題切換
  // ==========================================================================
  function isDarkSchemeActive() {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta && meta.content === "dark") return true;
    if (meta && meta.content === "light") return false;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  function getThemeColors() {
    if (isDarkSchemeActive()) {
      return {
        text: "#f1f5f9", muted: "#94a3b8", grid: "rgba(148, 163, 184, 0.18)",
        accent: "#60a5fa", accentFill: "rgba(96, 165, 250, 0.24)",
        spyLine: "#cbd5e1", spyFill: "rgba(203, 213, 225, 0.12)",
        pos: "#34d399", gold: "#fbbf24"
      };
    }
    return {
      text: "#0f172a", muted: "#475569", grid: "rgba(100, 116, 139, 0.18)",
      accent: "#1d4ed8", accentFill: "rgba(29, 78, 216, 0.18)",
      spyLine: "#64748b", spyFill: "rgba(100, 116, 139, 0.12)",
      pos: "#047857", gold: "#d97706"
    };
  }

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

  function drawCfEquityChart() {
    const canvas = document.getElementById("cf-equity-canvas");
    if (!canvas) return;
    const { ctx, w, h } = setupHiDpiCanvas(canvas);
    const colors = getThemeColors();

    const pad = { top: 20, right: 24, bottom: 32, left: 76 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;
    ctx.clearRect(0, 0, w, h);

    const n = DATA.periods.length;
    const sCur = curSim.monthlySeries;
    const sStatic = staticDcaSim.monthlySeries;
    const sSpy = bmSpySim.monthlySeries;

    const useLog = state.logScale;
    const tx = v => useLog ? Math.log10(Math.max(v, 10000)) : v;

    let minV = useLog ? tx(Math.max(10000, state.initCapWan * 5000)) : 0;
    let maxV = -Infinity;
    for (let i = 0; i < n; i++) {
      for (const v of [sCur[i].equity, sStatic[i].equity, sSpy[i].equity, sCur[i].cumInvested]) {
        const tv = tx(v);
        if (tv < minV) minV = tv;
        if (tv > maxV) maxV = tv;
      }
    }
    maxV += (maxV - minV) * 0.06;

    const xAt = i => pad.left + (i / (n - 1)) * pw;
    const yAt = val => pad.top + (1 - (tx(val) - minV) / (maxV - minV)) * ph;

    // 網格線
    ctx.strokeStyle = colors.grid;
    ctx.fillStyle = colors.muted;
    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "right";

    const rawMaxUsd = Math.max(curSim.finalEquity, bmSpySim.finalEquity);
    const ticks = useLog
      ? [500000, 1000000, 2000000, 5000000, 10000000, 20000000, 40000000, 80000000]
      : (() => {
          const step = Math.pow(10, Math.floor(Math.log10(rawMaxUsd))) / 2;
          const arr = [];
          for (let v = 0; v <= rawMaxUsd * 1.06; v += step) arr.push(v);
          return arr;
        })();

    for (const tv of ticks) {
      if (tx(tv) < minV || tx(tv) > maxV) continue;
      const y = yAt(tv);
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + pw, y); ctx.stroke();
      ctx.fillText(`$${Math.round(tv / 10000).toLocaleString()}萬`, pad.left - 8, y + 4);
    }

    ctx.textAlign = "center";
    for (let i = 0; i < n; i += 36) ctx.fillText(DATA.periods[i].slice(0, 4), xAt(i), pad.top + ph + 20);
    ctx.fillText("2026", xAt(n - 1), pad.top + ph + 20);

    function plot(arr, getter, color, width, dash = []) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = xAt(i), y = yAt(getter(arr[i]));
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 累計總本金階梯線
    plot(sCur, d => d.cumInvested, colors.pos, 1.8, [3, 3]);
    // 100% SPY 對照線
    plot(sSpy, d => d.equity, colors.spyLine, 1.8, []);
    // 同比例死板定投線
    plot(sStatic, d => d.equity, colors.gold, 1.8, [5, 3]);
    // 目前策略總資產主線
    plot(sCur, d => d.equity, colors.accent, 2.8, []);

    document.getElementById("cf-equity-legend").innerHTML = `
      <span class="legend-item"><span class="legend-swatch" style="background:${colors.accent}"></span><strong>★ 目前策略總資產（${fmtWan(curSim.finalEquity)}）</strong></span>
      <span class="legend-item"><span class="legend-swatch" style="background:${colors.gold}"></span>同比例無股災轉向對照（${fmtWan(staticDcaSim.finalEquity)}）</span>
      <span class="legend-item"><span class="legend-swatch" style="background:${colors.spyLine}"></span>100% 全投 SPY 對照（${fmtWan(bmSpySim.finalEquity)}）</span>
      <span class="legend-item"><span class="legend-swatch" style="background:${colors.pos}"></span>累計投入總本金（${fmtWan(curSim.totalInvested)}）</span>
    `;

    canvas._meta = { pad, pw, n, sCur, sStatic, sSpy };
  }

  function drawCfDrawdownChart() {
    const canvas = document.getElementById("cf-dd-canvas");
    if (!canvas) return;
    const { ctx, w, h } = setupHiDpiCanvas(canvas);
    const colors = getThemeColors();

    const pad = { top: 16, right: 24, bottom: 30, left: 76 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;
    ctx.clearRect(0, 0, w, h);

    const n = DATA.periods.length;
    const minDd = -0.70;
    const xAt = i => pad.left + (i / (n - 1)) * pw;
    const yAt = dd => pad.top + (Math.abs(dd) / Math.abs(minDd)) * ph;

    ctx.font = "11px system-ui, sans-serif";
    ctx.textAlign = "right";
    for (const tick of [0, -0.15, -0.30, -0.45, -0.65]) {
      const y = yAt(tick);
      ctx.save();
      ctx.strokeStyle = tick === -0.30 ? colors.gold : colors.grid;
      if (tick === -0.30) ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + pw, y); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = tick === -0.30 ? colors.gold : colors.muted;
      ctx.fillText(`${(tick * 100).toFixed(0)}%`, pad.left - 8, y + 4);
    }

    ctx.textAlign = "center";
    ctx.fillStyle = colors.muted;
    for (let i = 0; i < n; i += 36) ctx.fillText(DATA.periods[i].slice(0, 4), xAt(i), pad.top + ph + 20);
    ctx.fillText("2026", xAt(n - 1), pad.top + ph + 20);

    function plotDd(series, stroke, fill, width) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(xAt(0), yAt(0));
      for (let i = 0; i < n; i++) ctx.lineTo(xAt(i), yAt(series[i].dd));
      ctx.lineTo(xAt(n - 1), yAt(0));
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = xAt(i), y = yAt(series[i].dd);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
      ctx.restore();
    }

    plotDd(bmQqqSim.monthlySeries, "rgba(168, 85, 247, 0.45)", null, 1.1);
    plotDd(bmSpySim.monthlySeries, colors.spyLine, colors.spyFill, 1.6);
    plotDd(curSim.monthlySeries, colors.accent, colors.accentFill, 2.4);

    canvas._meta = { pad, pw, n, sCur: curSim.monthlySeries, sSpy: bmSpySim.monthlySeries, sQqq: bmQqqSim.monthlySeries };
  }

  function bindHover(canvasId, tipId, fn) {
    const canvas = document.getElementById(canvasId);
    const tip = document.getElementById(tipId);
    canvas.addEventListener("mousemove", e => {
      const m = canvas._meta;
      if (!m) return;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      if (mx < m.pad.left || mx > m.pad.left + m.pw) { tip.hidden = true; return; }
      const idx = Math.min(m.n - 1, Math.max(0, Math.round(((mx - m.pad.left) / m.pw) * (m.n - 1))));
      tip.innerHTML = fn(idx, m);
      tip.hidden = false;
      tip.style.left = `${mx + 16 + 265 > rect.width ? Math.max(8, mx - 270) : mx + 16}px`;
      tip.style.top = "18px";
    });
    canvas.addEventListener("mouseleave", () => { tip.hidden = true; });
  }

  function initThemeAndExport() {
    const meta = document.querySelector('meta[name="color-scheme"]');
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const updateLabel = () => {
      document.getElementById("theme-toggle-label").textContent =
        isDarkSchemeActive() ? "☀️ 切換為淺色主題" : "🌙 切換為深色看盤主題";
    };
    document.getElementById("theme-toggle-btn").addEventListener("click", () => {
      const target = isDarkSchemeActive() ? "light" : "dark";
      const sys = mq.matches ? "dark" : "light";
      try {
        if (target === sys) { localStorage.removeItem("color-scheme"); meta.content = "light dark"; }
        else { localStorage.setItem("color-scheme", target); meta.content = target; }
      } catch (_) { meta.content = target; }
      updateLabel();
      requestAnimationFrame(() => { drawCfEquityChart(); drawCfDrawdownChart(); });
    });
    mq.addEventListener("change", () => { updateLabel(); drawCfEquityChart(); drawCfDrawdownChart(); });
    updateLabel();

    document.getElementById("export-cf-csv-btn").addEventListener("click", () => {
      const lines = ["\uFEFFYear,Added_USD,Cumulative_Invested_USD,Crash_Redirect_To_Growth_USD,YearEnd_Portfolio_USD,Net_Profit_USD,Pure_SPY_DCA_USD,Static_NoRedirect_USD"];
      for (const yr of Object.keys(curSim.annualLedger).map(Number).sort((a, b) => a - b)) {
        const r = curSim.annualLedger[yr];
        lines.push(`${yr},${Math.round(r.addedUsd)},${Math.round(r.cumInvested)},${Math.round(r.crashRedirectUsd)},${Math.round(r.endEquity)},${Math.round(r.endEquity - r.cumInvested)},${Math.round(bmSpySim.annualLedger[yr].endEquity)},${Math.round(staticDcaSim.annualLedger[yr].endEquity)}`);
      }
      const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "cashflow_1M_plus_200k_annual_2000_2026.csv";
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  initThemeAndExport();
  initControls();
  bindHover("cf-equity-canvas", "cf-equity-tooltip", (idx, m) => `
    <div style="font-weight:700;margin-bottom:0.2rem">${DATA.periods[idx]}</div>
    <div style="color:var(--accent)">★ 目前策略總資產：<strong>${fmtWan(m.sCur[idx].equity)}</strong></div>
    <div style="color:var(--gold)">同比例無轉向：${fmtWan(m.sStatic[idx].equity)}</div>
    <div>100% 全投 SPY：${fmtWan(m.sSpy[idx].equity)}</div>
    <div style="color:var(--pos)">累計投入本金：${fmtWan(m.sCur[idx].cumInvested)}</div>
    ${m.sCur[idx].isCrashRedirectMonth ? `<div style="margin-top:0.2rem;color:var(--gold)">⚡ 當月股災定投 100% 全放成長位置</div>` : ""}
  `);
  bindHover("cf-dd-canvas", "cf-dd-tooltip", (idx, m) => `
    <div style="font-weight:700;margin-bottom:0.2rem">${DATA.periods[idx]} 水下回檔</div>
    <div style="color:var(--accent)">★ 目前策略：<strong>${(m.sCur[idx].dd * 100).toFixed(2)}%</strong></div>
    <div>100% SPY 定投：${(m.sSpy[idx].dd * 100).toFixed(2)}%</div>
    <div>100% QQQ 定投：${(m.sQqq[idx].dd * 100).toFixed(2)}%</div>
  `);

  refreshAll();
  window.addEventListener("resize", () => { drawCfEquityChart(); drawCfDrawdownChart(); });
})();
