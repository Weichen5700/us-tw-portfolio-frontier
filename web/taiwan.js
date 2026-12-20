/* ==========================================================================
   臺股對應線實驗室：雙線對照與 40/40/20 落地臺股回測引擎
   ========================================================================== */
(function () {
  "use strict";

  const TW_DATA = window.TAIWAN_DATASET;
  if (!TW_DATA) {
    console.error("未能載入臺股真實資料集 window.TAIWAN_DATASET");
    return;
  }

  const ASSET_META = [
    { key: "TW_0050", label: "0050 元大台灣50（大盤基準）" },
    { key: "TW_006208", label: "006208 富邦台50（低內扣大盤）" },
    { key: "TW_00713", label: "00713 元大台灣高息低波（低波防守）" },
    { key: "TW_0052", label: "0052 富邦科技（臺股科技龍頭／類QQQ）" },
    { key: "TW_00733", label: "00733 富邦臺灣中小（中小動能因子）" },
    { key: "TW_0056", label: "0056 元大高股息（長天期高息對照）" },
    { key: "TW_00905", label: "00905 FT臺灣Smart（多因子動能）" },
    { key: "TW_00719B", label: "00719B 元大美債1-3（短債保護／類SHY）" },
    { key: "TW_00865B", label: "00865B 國泰US短期公債（免配息累積型）" },
    { key: "TW_00697B", label: "00697B 元大美債7-10（中債護盾／類IEF）" },
    { key: "TW_00635U", label: "00635U 期元大S&P黃金（黃金避險／類GLD）" }
  ];

  // 美股 ⇄ 臺股對應指南資料（全部核對自實證資料與掛牌紀錄）
  const MAPPING_ROWS = [
    { role: "核心市值大盤", us: "SPY / CSPX", tw: "0050（或 006208）", ipo: "2003-06 / 2012-07", fee: "約 0.14% / 0.19%", key: "TW_0050", note: "最純粹的臺灣前 50 大市值權值核心，006208 費用略低但兩者績效幾近一致。" },
    { role: "低波動防守", us: "SPLV", tw: "00713（元大台灣高息低波）", ipo: "2017-09", fee: "約 0.34%", key: "TW_00713", note: "實盤表現比美股 SPLV 更亮眼！2018–2026 年化達 15.52%，MDD 壓在僅 -16.28%。" },
    { role: "科技成長／反擊", us: "QQQ / CNDX", tw: "0052（富邦科技）", ipo: "2006-09", fee: "約 0.185%", key: "TW_0052", note: "臺股科技龍頭權重最高（涵蓋台積電等核心半導體），適合取代進攻腳或危機抄底標的。" },
    { role: "動能因子衛星", us: "SPMO", tw: "00733（或 00905）", ipo: "2018-05 / 2022-04", fee: "約 0.34%", key: "TW_00733", note: "00733 偏中小型動能輪動（波動較高）；00905 則為多因子大中型（2022 後年化亮眼但歷史較短）。" },
    { role: "黃金抗震避險", us: "GLD / IAU", tw: "00635U（期元大S&P黃金）", ipo: "2015-04", fee: "約 1.15%", key: "TW_00635U", note: "臺股唯一直接追蹤標普高盛黃金期貨 ETF；含期貨轉倉成本故長期年化略低於美股現貨型 GLD，但仍有優異避險分散效用。" },
    { role: "短期美債護盾", us: "SHY / IBTA", tw: "00719B（或 00865B）", ipo: "2018-02 / 2019-11", fee: "約 0.12%～0.16%", key: "TW_00719B", note: "臺股券商直接下單美債！00719B 流動性佳；00865B 為不配息累積型可省二代健保與股利稅。" },
    { role: "中期美債護盾", us: "IEF / CBU0", tw: "00697B（元大美債7-10）", ipo: "2017-06", fee: "約 0.24%", key: "TW_00697B", note: "2022 升息期受匯率與利率影響較大，長週期降息股災可提供額外避險保護。" }
  ];

  // 九大臺股實戰配置路線（含美債＋質押 30%、黃金 00635U 避險與原版 40/40/20 對照）
  const TW_ROUTES = [
    {
      id: "tw-pledge-60-40",
      tag: "👑 臺股雙目標質押王：60/40 ＋ 質押 30%",
      title: "35% 0050 + 25% 00713 + 40% 雙美債（破30%轉債+質押30%）",
      weightsText: "35% 0050 + 25% 00713 + 20% 00719B + 20% 00697B",
      desc: "2018–2026 實盤年化 17.92%、MDD 僅 -11.66%（不到 0050 -29.33% 的一半！維持率 451%）；就算拉長到 2008–2026 涵蓋金融海嘯，單筆終值亦追近 100% 0050（964萬 vs 1023萬）且少跌逾 10%！",
      weights: { TW_0050: 35, TW_006208: 0, TW_00713: 25, TW_0052: 0, TW_00733: 0, TW_0056: 0, TW_00905: 0, TW_00719B: 20, TW_00865B: 0, TW_00697B: 20, TW_00635U: 0 },
      dipMode: "all",
      thresholdPct: 30,
      pledgeRatio: 30,
      pledgeRate: 2.5
    },
    {
      id: "tw-gold5-pledge",
      tag: "🥇 臺股 5% 黃金護盾（實盤）：55股/5金/40債＋質押30%",
      title: "30% 0050 + 25% 00713 + 5% 00635U + 40% 雙美債",
      weightsText: "30% 0050 + 25% 00713 + 5% 00635U + 20% 00719B + 20% 00697B",
      desc: "加入 5% 00635U 黃金且逢大跌保留黃金不賣出（僅轉美債＋質押 30%）：2018–2026 實盤年化達 17.27%、MDD 更縮減至僅 -10.94%（維持率 433%）！",
      weights: { TW_0050: 30, TW_006208: 0, TW_00713: 25, TW_0052: 0, TW_00733: 0, TW_0056: 0, TW_00905: 0, TW_00719B: 20, TW_00865B: 0, TW_00697B: 20, TW_00635U: 5 },
      dipMode: "all",
      thresholdPct: 30,
      pledgeRatio: 30,
      pledgeRate: 2.5
    },
    {
      id: "tw-gold10-pledge",
      tag: "🛡️ 臺股 10% 黃金減震：50股/10金/40債＋質押30%",
      title: "30% 0050 + 20% 00713 + 10% 00635U + 40% 雙美債",
      weightsText: "30% 0050 + 20% 00713 + 10% 00635U + 20% 00719B + 20% 00697B",
      desc: "提高黃金避險比重至 10%：2018–2026 實盤年化 16.98%、MDD 鎖死於 -10.90%；拉長至 2008 涵蓋金融海嘯長週期時更把 MDD 進一步壓低到 -32.71%（維持率 357%～433%）！",
      weights: { TW_0050: 30, TW_006208: 0, TW_00713: 20, TW_0052: 0, TW_00733: 0, TW_0056: 0, TW_00905: 0, TW_00719B: 20, TW_00865B: 0, TW_00697B: 20, TW_00635U: 10 },
      dipMode: "all",
      thresholdPct: 30,
      pledgeRatio: 30,
      pledgeRate: 2.5
    },
    {
      id: "tw-orig-lowvol",
      tag: "💎 臺股低波原版 40/40/20（可開質押對照）",
      title: "對照 40% SPY + 40% SPLV + 20% SHY",
      weightsText: "40% 0050 + 40% 00713 + 20% 00719B",
      desc: "極簡 3 檔！不開質押時實盤年化約 16.2%、MDD -15.2%；若開啟破30%全轉00719B＋質押30%攻0052，2018實盤衝上 19.48% 且回檔仍鎖在 -15.19%！",
      weights: { TW_0050: 40, TW_006208: 0, TW_00713: 40, TW_0052: 0, TW_00733: 0, TW_0056: 0, TW_00905: 0, TW_00719B: 20, TW_00865B: 0, TW_00697B: 0, TW_00635U: 0 },
      dipMode: "none",
      thresholdPct: 30,
      pledgeRatio: 0,
      pledgeRate: 2.5
    },
    {
      id: "tw-tech-attack",
      tag: "🔥 臺股科技強攻 40/40/20",
      title: "對照 40% SPY + 40% SPMO + 20% SHY",
      weightsText: "40% 0050 + 40% 0052(富邦科技) + 20% 00719B",
      desc: "以 0052 富邦科技擔任臺股進攻核心：實盤年化高達 21.7%（幾乎追平 100% 0050 的 22.1%），同時靠兩成短債把最大跌幅從 -29.3% 壓進 -22.6%！",
      weights: { TW_0050: 40, TW_006208: 0, TW_00713: 0, TW_0052: 40, TW_00733: 0, TW_0056: 0, TW_00905: 0, TW_00719B: 20, TW_00865B: 0, TW_00697B: 0, TW_00635U: 0 },
      dipMode: "none",
      thresholdPct: 30,
      pledgeRatio: 0,
      pledgeRate: 2.5
    },
    {
      id: "tw-tech-lowvol",
      tag: "⚡ 臺股科技＋低波 40/40/20",
      title: "科技成長 ＋ 高息低波對沖雙引擎",
      weightsText: "40% 0052 + 40% 00713 + 20% 00719B",
      desc: "把大盤換成 0052 直接對沖 00713：年化躍升至 19.2%，而最大跌幅依然鎖死在僅 -15.95%，兼顧 AI 龍頭爆發力與睡得著覺的低回檔！",
      weights: { TW_0050: 0, TW_006208: 0, TW_00713: 40, TW_0052: 40, TW_00733: 0, TW_0056: 0, TW_00905: 0, TW_00719B: 20, TW_00865B: 0, TW_00697B: 0, TW_00635U: 0 },
      dipMode: "none",
      thresholdPct: 30,
      pledgeRatio: 0,
      pledgeRate: 2.5
    },
    {
      id: "tw-mom-00733",
      tag: "🧭 臺股中小動能 40/40/20",
      title: "純動能因子對照（00733 富邦臺灣中小）",
      weightsText: "40% 0050 + 40% 00733 + 20% 00719B",
      desc: "以 00733 直接對應動能選股邏輯（分散半導體權值股過度集中風險），實盤年化約 16.8%，MDD -23.0%。",
      weights: { TW_0050: 40, TW_006208: 0, TW_00713: 0, TW_0052: 0, TW_00733: 40, TW_0056: 0, TW_00905: 0, TW_00719B: 20, TW_00865B: 0, TW_00697B: 0, TW_00635U: 0 },
      dipMode: "none",
      thresholdPct: 30,
      pledgeRatio: 0,
      pledgeRate: 2.5
    },
    {
      id: "tw-permanent-gold",
      tag: "🏛️ 臺股永久改良（0% 質押對照）：25%×4",
      title: "25% 0050 + 25% 00635U + 50% 雙美債（不質押）",
      weightsText: "25% 0050 + 25% 00635U + 25% 00719B + 25% 00697B",
      desc: "臺灣掛牌標的即可組出的全天候跨資產四等分對照：不借貸不轉債，直觀對照加入 25% 黃金＋50% 雙債後的波動降幅與長期收益表現。",
      weights: { TW_0050: 25, TW_006208: 0, TW_00713: 0, TW_0052: 0, TW_00733: 0, TW_0056: 0, TW_00905: 0, TW_00719B: 25, TW_00865B: 0, TW_00697B: 25, TW_00635U: 25 },
      dipMode: "none",
      thresholdPct: 30,
      pledgeRatio: 0,
      pledgeRate: 2.5
    },
    {
      id: "tw-pledge-50-50-keep",
      tag: "🔒 留債不動僅質押 30%（50/50 對照）",
      title: "30% 0050 + 20% 00713 + 50% 雙美債（不賣債只借 30%）",
      weightsText: "30% 0050 + 20% 00713 + 25% 00719B + 25% 00697B",
      desc: "測試不賣出美債 ETF、只拿淨值 30% 質押買進 0052：2018–2026 實盤 MDD 鎖在僅 -10.8% 左右極穩，惟 2008 長週期總報酬會低於 0050，可直觀比較「轉債與否」差異。",
      weights: { TW_0050: 30, TW_006208: 0, TW_00713: 20, TW_0052: 0, TW_00733: 0, TW_0056: 0, TW_00905: 0, TW_00719B: 25, TW_00865B: 0, TW_00697B: 25, TW_00635U: 0 },
      dipMode: "keep_pledge",
      thresholdPct: 28,
      pledgeRatio: 30,
      pledgeRate: 2.5
    }
  ];

  const US_PARALLELS = {
    us_spy_splv: { label: "美股：40% SPY + 40% SPLV + 20% SHY", weights: { US_SPY_USD: 0.4, US_SPLV_USD: 0.4, US_SHY_USD: 0.2 } },
    us_spy_spmo: { label: "美股：40% SPY + 40% SPMO + 20% SHY", weights: { US_SPY_USD: 0.4, US_SPMO_USD: 0.4, US_SHY_USD: 0.2 } },
    us_spy_0050_vt: { label: "美股：40% SPY + 20% 0050(USD) + 20% VT + 20% SHY", weights: { US_SPY_USD: 0.4, TW_0050: 0.2, US_VT_USD: 0.2, US_SHY_USD: 0.2 } },
    us_gold5_lowvol: { label: "美股：35% SPY + 40% SPLV + 5% GLD + 20% SHY", weights: { US_SPY_USD: 0.35, US_SPLV_USD: 0.40, US_GLD_USD: 0.05, US_SHY_USD: 0.20 } },
    us_gold10_factor: { label: "美股：25% SPMO + 25% SPLV + 10% GLD + 20% SHY + 20% IEF", weights: { US_SPMO_USD: 0.25, US_SPLV_USD: 0.25, US_GLD_USD: 0.10, US_SHY_USD: 0.20, US_IEF_USD: 0.20 } },
    us_permanent: { label: "美股：25% SPY + 25% GLD + 25% SHY + 25% IEF (永久組合)", weights: { US_SPY_USD: 0.25, US_GLD_USD: 0.25, US_SHY_USD: 0.25, US_IEF_USD: 0.25 } }
  };

  const state = {
    activeRouteId: TW_ROUTES[0].id,
    windowMode: "live_2018",
    investMode: "lump",
    usParallelKey: "us_spy_splv",
    dipMode: TW_ROUTES[0].dipMode,
    thresholdPct: TW_ROUTES[0].thresholdPct,
    pledgeRatio: TW_ROUTES[0].pledgeRatio,
    pledgeRate: TW_ROUTES[0].pledgeRate,
    logScale: false,
    weights: { ...TW_ROUTES[0].weights }
  };

  let resTw = null, res0050 = null, resSpy = null, resUsParallel = null;

  function computeIrr(initCap, contribs, finalVal) {
    const n = contribs.length;
    if (finalVal <= 0) return 0;
    let lo = -0.06, hi = 0.06;
    for (let it = 0; it < 70; it++) {
      const mid = (lo + hi) / 2;
      let fv = initCap * Math.pow(1 + mid, n);
      for (let t = 0; t < n; t++) if (contribs[t] > 0) fv += contribs[t] * Math.pow(1 + mid, n - t);
      if (fv > finalVal) hi = mid; else lo = mid;
    }
    return Math.pow(1 + ((lo + hi) / 2), 12) - 1;
  }

  function runTrackSim(startIdx, weightsMap, investMode, dipMode, thresholdPct, isUsBench = false, pledgeRatioPct = 0, pledgeRatePct = 2.5) {
    const periods = TW_DATA.periods;
    const totalLen = periods.length;
    const len = totalLen - startIdx;
    const yrs = len / 12.0;

    const rawSum = Object.values(weightsMap).reduce((a, b) => a + b, 0);
    const normW = {};
    if (rawSum > 0) {
      for (const [k, v] of Object.entries(weightsMap)) if (v > 0) normW[k] = v / rawSum;
    }

    const initCap = 100; // 單位：萬（新臺幣或美元基準同為 100 萬起）
    const monthlyAdd = investMode === "cashflow" ? (20 / 12) : 0;

    const hold = {};
    for (const k of Object.keys(normW)) hold[k] = initCap * normW[k];
    const growthTarget = isUsBench ? "US_QQQ_USD" : "TW_0052";
    if (!(growthTarget in hold)) hold[growthTarget] = 0;

    let pending = 0, rem = 0, dipActive = false, dipAth = 0;
    let crashActive = false, crashAth = 0;
    let debt = 0, minMaintRatio = Infinity;
    let peak = initCap, mdd = 0, totalIn = initCap;
    let localRefPeak = TW_DATA.tw0050Tracker.close[startIdx];
    const thDec = -(Math.abs(thresholdPct) / 100);
    const pledgeRatio = (pledgeRatioPct || 0) / 100;
    const pledgeRate = (pledgeRatePct !== undefined ? pledgeRatePct : 2.5) / 100;
    const dipEnabled = !isUsBench && dipMode && dipMode !== "none" && dipMode !== 0 && dipMode !== "0";

    const contribs = new Array(len).fill(0);
    const series = new Array(len);
    const annualRets = {};
    const annualMdds = {};
    let prevYrEq = initCap;
    let curYrTrack = null;
    let yrPeakEq = initCap;
    let yrMddMin = 0;

    for (let k = 0; k < len; k++) {
      const i = startIdx + k;
      const ym = periods[i];
      const yr = parseInt(ym.slice(0, 4), 10);
      const mo = parseInt(ym.slice(5, 7), 10);
      if (yr !== curYrTrack) {
        if (curYrTrack !== null) {
          annualMdds[curYrTrack] = yrMddMin;
          prevYrEq = series[k - 1].eq;
        }
        curYrTrack = yr;
        yrPeakEq = prevYrEq;
        yrMddMin = 0;
      }
      const refPx = TW_DATA.tw0050Tracker.close[i];
      if (refPx > localRefPeak) localRefPeak = refPx;
      const refDd = (refPx / localRefPeak) - 1;

      if (investMode === "cashflow" && !isUsBench && !crashActive && refDd <= -0.20) {
        crashActive = true;
        crashAth = localRefPeak;
      }

      // 若為 100萬+年20萬模式，滿第一年後（k >= 12）每月投入 20/12 萬
      if (investMode === "cashflow" && k >= 12) {
        contribs[k] = monthlyAdd;
        totalIn += monthlyAdd;
        if (!isUsBench && crashActive) {
          hold[growthTarget] = (hold[growthTarget] || 0) + monthlyAdd;
        } else {
          for (const [ak, w] of Object.entries(normW)) hold[ak] = (hold[ak] || 0) + monthlyAdd * w;
        }
      }

      let startGross = pending;
      for (const ak of Object.keys(hold)) startGross += hold[ak];
      const startNoAdd = startGross - debt;

      for (const ak of Object.keys(hold)) {
        if (hold[ak] > 0) hold[ak] *= (1 + TW_DATA.returns[ak][i]);
      }
      if (debt > 0) {
        debt *= (1 + pledgeRate / 12.0);
      }

      let endGross = pending;
      for (const ak of Object.keys(hold)) endGross += hold[ak];
      const eq = Math.max(0, endGross - debt);
      const mRet = startNoAdd > 0 ? (eq / startNoAdd) - 1 : 0;

      if (debt > 0.0001) {
        const maint = (endGross / debt) * 100;
        if (maint < minMaintRatio) minMaintRatio = maint;
      }

      if (!(yr in annualRets)) annualRets[yr] = 1.0;
      annualRets[yr] *= (1 + mRet);

      if (eq > peak) peak = eq;
      const dd = peak > 0 ? (eq / peak) - 1 : 0;
      if (dd < mdd) mdd = dd;

      if (crashActive && refPx >= crashAth) crashActive = false;

      if (dipEnabled) {
        if (dipActive) {
          if (refPx >= dipAth) {
            for (const ak of Object.keys(hold)) hold[ak] = 0;
            pending = 0; rem = 0; debt = 0; dipActive = false;
            for (const [ak, w] of Object.entries(normW)) hold[ak] = eq * w;
          } else if (rem > 0 && pending > 0) {
            const amt = pending / rem;
            pending -= amt;
            hold[growthTarget] += amt;
            rem--;
          }
        } else if (refDd <= thDec) {
          let liq = 0;
          if (dipMode === "all") {
            for (const bk of ["TW_00719B", "TW_00865B", "TW_00697B"]) {
              if (hold[bk] > 0) { liq += hold[bk]; hold[bk] = 0; }
            }
          }
          const borrow = Math.max(0, eq * pledgeRatio);
          const totalDeploy = liq + borrow;
          if (totalDeploy > 0) {
            debt += borrow;
            dipActive = true; dipAth = localRefPeak;
            const f = totalDeploy / 3;
            hold[growthTarget] += f;
            pending = totalDeploy - f;
            rem = 2;
            if (borrow > 0) {
              const maintNow = ((endGross + borrow) / debt) * 100;
              if (maintNow < minMaintRatio) minMaintRatio = maintNow;
            }
          }
        }
      }

      if (!dipActive && !crashActive && mo === 12) {
        for (const ak of Object.keys(hold)) hold[ak] = 0;
        for (const [ak, w] of Object.entries(normW)) hold[ak] = eq * w;
      }

      series[k] = { ym, eq, dd, mRet, totalIn };
      if (eq > yrPeakEq) yrPeakEq = eq;
      const yrDd = yrPeakEq > 0 ? (eq / yrPeakEq) - 1 : 0;
      if (yrDd < yrMddMin) yrMddMin = yrDd;
    }
    if (curYrTrack !== null) annualMdds[curYrTrack] = yrMddMin;

    for (const yr of Object.keys(annualRets)) annualRets[yr] -= 1;
    const finalEq = series[len - 1].eq;
    const rate = investMode === "lump"
      ? (Math.pow(finalEq / initCap, 1 / yrs) - 1)
      : computeIrr(initCap, contribs, finalEq);

    return {
      len, yrs, totalIn, finalEq, multiple: finalEq / totalIn, rate, mdd,
      minMaintRatio: minMaintRatio < 1e8 ? minMaintRatio : null,
      series, annualRets, annualMdds
    };
  }

  function getStartIndex() {
    return state.windowMode === "live_2018"
      ? TW_DATA.periods.indexOf(TW_DATA.fullLiveStartPeriod)
      : 0;
  }

  function syncRange(el) {
    el.style.setProperty("--attr-min", el.min || 0);
    el.style.setProperty("--attr-max", el.max || 100);
    el.style.setProperty("--control-value", el.value);
  }

  function renderMappingTable() {
    const startIdx = TW_DATA.periods.indexOf("2018-06");
    document.getElementById("tw-mapping-tbody").innerHTML = MAPPING_ROWS.map(row => {
      const sim = runTrackSim(startIdx, { [row.key]: 1 }, "lump", 0, 30, false);
      return `
        <tr>
          <th scope="row">${row.role}</th>
          <td><code>${row.us}</code></td>
          <td><strong>${row.tw}</strong></td>
          <td>${row.ipo}</td>
          <td>${row.fee}</td>
          <td><strong class="text-pos">${(sim.rate * 100).toFixed(2)}%</strong> / <span class="text-gold">${(sim.mdd * 100).toFixed(2)}%</span></td>
          <td style="text-align:start;white-space:normal;min-inline-size:260px">${row.note}</td>
        </tr>
      `;
    }).join("");
  }

  function initControls() {
    const wrap = document.getElementById("tw-sliders-container");
    wrap.innerHTML = "";
    for (const m of ASSET_META) {
      const val = state.weights[m.key] || 0;
      const div = document.createElement("div");
      div.className = "slider-item";
      div.innerHTML = `
        <div class="slider-label-row">
          <label for="tws-${m.key}">${m.label}</label>
          <span class="slider-val-badge" id="twv-${m.key}">${val}%</span>
        </div>
        <input type="range" id="tws-${m.key}" min="0" max="100" step="5" value="${val}" aria-valuetext="${val}%">
      `;
      wrap.appendChild(div);
      const inp = div.querySelector("input");
      syncRange(inp);
      inp.addEventListener("input", () => {
        state.weights[m.key] = parseInt(inp.value, 10);
        state.activeRouteId = null;
        document.getElementById(`twv-${m.key}`).textContent = `${inp.value}%`;
        syncRange(inp);
        refreshAll();
      });
    }

    const th = document.getElementById("tw-th-range");
    syncRange(th);
    th.addEventListener("input", () => {
      state.thresholdPct = parseInt(th.value, 10);
      state.activeRouteId = null;
      document.getElementById("tw-th-val").textContent = `-${state.thresholdPct}%`;
      syncRange(th);
      refreshAll();
    });

    const pr = document.getElementById("tw-pledge-range");
    if (pr) {
      syncRange(pr);
      pr.addEventListener("input", () => {
        state.pledgeRatio = parseInt(pr.value, 10);
        state.activeRouteId = null;
        pr.setAttribute("aria-valuetext", `${state.pledgeRatio}%`);
        document.getElementById("tw-pledge-val").textContent = `${state.pledgeRatio}%`;
        syncRange(pr);
        refreshAll();
      });
    }

    document.getElementById("tw-pledge-rate-select")?.addEventListener("change", e => {
      state.pledgeRate = parseFloat(e.target.value);
      state.activeRouteId = null;
      refreshAll();
    });

    document.getElementById("tw-window-select").addEventListener("change", e => {
      state.windowMode = e.target.value;
      refreshAll();
    });
    document.getElementById("tw-invest-mode-select").addEventListener("change", e => {
      state.investMode = e.target.value;
      refreshAll();
    });
    document.getElementById("tw-us-parallel-select").addEventListener("change", e => {
      state.usParallelKey = e.target.value;
      refreshAll();
    });
    document.getElementById("tw-dip-mode-select").addEventListener("change", e => {
      state.dipMode = e.target.value;
      state.activeRouteId = null;
      refreshAll();
    });
    document.getElementById("tw-log-toggle").addEventListener("change", e => {
      state.logScale = e.target.checked;
      drawEquityChart();
    });

    document.getElementById("tw-normalize-btn").addEventListener("click", () => {
      const sum = Object.values(state.weights).reduce((a, b) => a + b, 0);
      if (sum <= 0) return;
      let run = 0;
      const act = ASSET_META.map(x => x.key).filter(k => state.weights[k] > 0);
      act.forEach((k, idx) => {
        if (idx === act.length - 1) state.weights[k] = Math.max(0, 100 - run);
        else {
          const r = Math.round((state.weights[k] / sum) * 20) * 5;
          state.weights[k] = r;
          run += r;
        }
      });
      syncSliders();
      refreshAll();
    });
  }

  function syncSliders() {
    for (const m of ASSET_META) {
      const v = state.weights[m.key] || 0;
      const inp = document.getElementById(`tws-${m.key}`);
      if (inp) {
        inp.value = String(v);
        document.getElementById(`twv-${m.key}`).textContent = `${v}%`;
        syncRange(inp);
      }
    }
    const dm = document.getElementById("tw-dip-mode-select");
    if (dm) dm.value = String(state.dipMode);
    const th = document.getElementById("tw-th-range");
    if (th) {
      th.value = String(state.thresholdPct);
      document.getElementById("tw-th-val").textContent = `-${state.thresholdPct}%`;
      syncRange(th);
    }
    const pr = document.getElementById("tw-pledge-range");
    if (pr) {
      pr.value = String(state.pledgeRatio);
      pr.setAttribute("aria-valuetext", `${state.pledgeRatio}%`);
      document.getElementById("tw-pledge-val").textContent = `${state.pledgeRatio}%`;
      syncRange(pr);
    }
    const prate = document.getElementById("tw-pledge-rate-select");
    if (prate) prate.value = String(state.pledgeRate);
  }

  function renderRouteCards() {
    const startIdx = getStartIndex();
    const wrap = document.getElementById("tw-recipe-cards");
    wrap.innerHTML = "";
    for (const r of TW_ROUTES) {
      const rDip = r.dipMode !== undefined ? r.dipMode : state.dipMode;
      const rTh = r.thresholdPct !== undefined ? r.thresholdPct : state.thresholdPct;
      const rPr = r.pledgeRatio !== undefined ? r.pledgeRatio : state.pledgeRatio;
      const rPrate = r.pledgeRate !== undefined ? r.pledgeRate : state.pledgeRate;
      const sim = runTrackSim(startIdx, r.weights, state.investMode, rDip, rTh, false, rPr, rPrate);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "recipe-card" + (state.activeRouteId === r.id ? " is-active" : "");
      const savedMdd = ((Math.abs(res0050.mdd) - Math.abs(sim.mdd)) * 100).toFixed(1);
      const totalRetPct = (sim.multiple - 1) * 100;
      const spyTotalPct = typeof resSpy !== "undefined" && resSpy ? (resSpy.multiple - 1) * 100 : null;
      const diffSpyTotal = spyTotalPct !== null ? totalRetPct - spyTotalPct : null;
      btn.innerHTML = `
        <div>
          <span class="recipe-tag">${r.tag}</span>
          <h3 class="recipe-title">${r.title}</h3>
          <p class="recipe-weights">${r.weightsText}</p>
          <p class="recipe-desc">${r.desc}</p>
        </div>
        <div class="recipe-metrics">
          <div class="rm-item"><span class="rm-label">${state.investMode === "lump" ? "年化報酬" : "年化 IRR"}</span><span class="rm-val ${sim.rate >= 0 ? "text-pos" : "text-neg"}">${sim.rate >= 0 ? "+" : ""}${(sim.rate * 100).toFixed(2)}%</span></div>
          <div class="rm-item"><span class="rm-label">累積總報酬</span><span class="rm-val ${totalRetPct >= 0 ? "text-pos" : "text-neg"}">${totalRetPct >= 0 ? "+" : ""}${totalRetPct.toFixed(1)}%</span></div>
          <div class="rm-item"><span class="rm-label">最大跌幅保護</span><span class="rm-val text-gold">${(sim.mdd * 100).toFixed(2)}%</span></div>
          ${diffSpyTotal !== null ? `<div class="rm-item"><span class="rm-label">對標全押 SPY</span><span class="rm-val ${diffSpyTotal >= 0 ? "text-pos" : "text-neg"}">${diffSpyTotal >= 0 ? "+" : ""}${diffSpyTotal.toFixed(1)}%</span></div>` : ""}
          <div class="rm-item"><span class="rm-label">較0050少跌</span><span class="rm-val ${savedMdd >= 0 ? "text-pos" : "text-neg"}">${savedMdd >= 0 ? "+" : ""}${savedMdd}%</span></div>
          <div class="rm-item"><span class="rm-label">資金放大</span><span class="rm-val">${sim.multiple.toFixed(2)}x</span></div>
        </div>
      `;
      btn.addEventListener("click", () => {
        state.activeRouteId = r.id;
        state.weights = { ...r.weights };
        if (r.dipMode !== undefined) state.dipMode = r.dipMode;
        if (r.thresholdPct !== undefined) state.thresholdPct = r.thresholdPct;
        if (r.pledgeRatio !== undefined) state.pledgeRatio = r.pledgeRatio;
        if (r.pledgeRate !== undefined) state.pledgeRate = r.pledgeRate;
        syncSliders();
        refreshAll();
      });
      wrap.appendChild(btn);
    }
  }

  function refreshAll() {
    const startIdx = getStartIndex();
    const isLong = state.windowMode === "long_2008";
    document.getElementById("tw-proxy-notice").hidden = !isLong;
    document.getElementById("tw-window-desc").textContent = isLong
      ? "目前檢視區間：2008-01 至 2026-12（19.0 年長週期，涵蓋 2008 金融海嘯；00713/00635U/美債於掛牌前以實證替代基準銜接）。"
      : "目前檢視區間：2018-06 至 2026-12（8.58 年，9 檔臺股核心 ETF 含黃金 00635U 全員 100% 掛牌實盤、零模型推估）。";

    const sum = Object.values(state.weights).reduce((a, b) => a + b, 0);
    const sumEl = document.getElementById("tw-weight-total");
    sumEl.textContent = `${sum}%`;
    sumEl.className = sum === 100 ? "text-pos" : "text-gold";

    res0050 = runTrackSim(startIdx, { TW_0050: 1 }, state.investMode, "none", 30, false, 0, 2.5);
    resSpy = runTrackSim(startIdx, { US_SPY_USD: 1 }, state.investMode, "none", 30, true, 0, 2.5);
    const usPar = US_PARALLELS[state.usParallelKey];
    resUsParallel = runTrackSim(startIdx, usPar.weights, state.investMode, "none", 30, true, 0, 2.5);
    resTw = runTrackSim(startIdx, state.weights, state.investMode, state.dipMode, state.thresholdPct, false, state.pledgeRatio, state.pledgeRate);

    renderRouteCards();
    renderBenchmarkCards(usPar.label);
    renderKpiAndDiagnosis(usPar.label);
    renderTwMddAudit();
    renderAnnualTable(startIdx);
    drawEquityChart();
    drawDdChart();
  }

  function renderBenchmarkCards(usParLabel) {
    const rateLbl = state.investMode === "lump" ? "年化報酬" : "年化 IRR";
    const fmtEq = v => `$${Math.round(v).toLocaleString()} 萬`;
    const activeRoute = TW_ROUTES.find(r => r.id === state.activeRouteId);
    const curTitle = activeRoute ? activeRoute.tag : "★ 目前臺股自訂配置";
    const savedVs50 = ((Math.abs(res0050.mdd) - Math.abs(resTw.mdd)) * 100).toFixed(1);
    const savedVsSpy = ((Math.abs(resSpy.mdd) - Math.abs(resTw.mdd)) * 100).toFixed(1);

    const tot0050 = (res0050.multiple - 1) * 100;
    const totSpy = (resSpy.multiple - 1) * 100;
    const totUsPar = (resUsParallel.multiple - 1) * 100;
    const totTw = (resTw.multiple - 1) * 100;

    const fmtSigned = (v, d = 1) => `${v >= 0 ? "+" : ""}${v.toFixed(d)}%`;
    const clsSigned = v => (v >= 0 ? "text-pos" : "text-neg");

    const diff0050VsSpy = tot0050 - totSpy;
    const diffUsParVsSpy = totUsPar - totSpy;
    const diffTwVsSpy = totTw - totSpy;
    const diffRateTwVsSpy = (resTw.rate - resSpy.rate) * 100;

    document.getElementById("tw-benchmark-container").innerHTML = `
      <div class="bm-card bm-spy">
        <div class="bm-head"><h3 class="bm-title">🇹🇼 100% 0050（臺股大盤）</h3><span class="bm-badge">原幣 TWD</span></div>
        <div class="bm-stats">
          <div class="rm-item"><span class="rm-label">${rateLbl}</span><span class="rm-val ${clsSigned(res0050.rate)}">${fmtSigned(res0050.rate * 100, 2)}</span></div>
          <div class="rm-item"><span class="rm-label">累積總報酬</span><span class="rm-val ${clsSigned(tot0050)}">${fmtSigned(tot0050, 1)}</span></div>
          <div class="rm-item"><span class="rm-label">最大跌幅</span><span class="rm-val text-neg">${(res0050.mdd * 100).toFixed(2)}%</span></div>
          <div class="rm-item"><span class="rm-label">累積資產</span><span class="rm-val">${fmtEq(res0050.finalEq)}</span></div>
          <div class="rm-item"><span class="rm-label">對標全押SPY</span><span class="rm-val ${clsSigned(diff0050VsSpy)}">${fmtSigned(diff0050VsSpy, 1)}</span></div>
          <div class="rm-item"><span class="rm-label">放大倍數</span><span class="rm-val">${res0050.multiple.toFixed(2)}x</span></div>
        </div>
        <p class="bm-note">本金 ${fmtEq(res0050.totalIn)}；總報酬對標全押 SPY <strong class="${clsSigned(diff0050VsSpy)}">${fmtSigned(diff0050VsSpy, 1)}</strong>。</p>
      </div>

      <div class="bm-card bm-qqq">
        <div class="bm-head"><h3 class="bm-title">🇺🇸 100% SPY（全押基準）</h3><span class="bm-badge">美元 USD</span></div>
        <div class="bm-stats">
          <div class="rm-item"><span class="rm-label">${rateLbl}</span><span class="rm-val ${clsSigned(resSpy.rate)}">${fmtSigned(resSpy.rate * 100, 2)}</span></div>
          <div class="rm-item"><span class="rm-label">累積總報酬</span><span class="rm-val ${clsSigned(totSpy)}">${fmtSigned(totSpy, 1)}</span></div>
          <div class="rm-item"><span class="rm-label">最大跌幅</span><span class="rm-val text-neg">${(resSpy.mdd * 100).toFixed(2)}%</span></div>
          <div class="rm-item"><span class="rm-label">累積資產</span><span class="rm-val">${fmtEq(resSpy.finalEq)}</span></div>
          <div class="rm-item"><span class="rm-label">對標基準</span><span class="rm-val">0.0%</span></div>
          <div class="rm-item"><span class="rm-label">放大倍數</span><span class="rm-val">${resSpy.multiple.toFixed(2)}x</span></div>
        </div>
        <p class="bm-note">同期純美股標普 500 全押對標基準線（不論漲跌）。</p>
      </div>

      <div class="bm-card" style="border-inline-start:4px solid var(--gold)">
        <div class="bm-head"><h3 class="bm-title">🇺🇸 美股平行對照線</h3><span class="bm-badge">同架構</span></div>
        <div class="bm-stats">
          <div class="rm-item"><span class="rm-label">${rateLbl}</span><span class="rm-val ${clsSigned(resUsParallel.rate)}">${fmtSigned(resUsParallel.rate * 100, 2)}</span></div>
          <div class="rm-item"><span class="rm-label">累積總報酬</span><span class="rm-val ${clsSigned(totUsPar)}">${fmtSigned(totUsPar, 1)}</span></div>
          <div class="rm-item"><span class="rm-label">最大跌幅</span><span class="rm-val text-gold">${(resUsParallel.mdd * 100).toFixed(2)}%</span></div>
          <div class="rm-item"><span class="rm-label">累積資產</span><span class="rm-val">${fmtEq(resUsParallel.finalEq)}</span></div>
          <div class="rm-item"><span class="rm-label">對標全押SPY</span><span class="rm-val ${clsSigned(diffUsParVsSpy)}">${fmtSigned(diffUsParVsSpy, 1)}</span></div>
          <div class="rm-item"><span class="rm-label">放大倍數</span><span class="rm-val">${resUsParallel.multiple.toFixed(2)}x</span></div>
        </div>
        <p class="bm-note">${usParLabel}（總報酬對標 SPY <strong class="${clsSigned(diffUsParVsSpy)}">${fmtSigned(diffUsParVsSpy, 1)}</strong>）</p>
      </div>

      <div class="bm-card bm-active-route">
        <div class="bm-head"><h3 class="bm-title">${curTitle}</h3><span class="bm-badge" style="color:var(--accent)">🇹🇼 臺股線</span></div>
        <div class="bm-stats">
          <div class="rm-item"><span class="rm-label">${rateLbl}</span><span class="rm-val ${clsSigned(resTw.rate)}">${fmtSigned(resTw.rate * 100, 2)}</span></div>
          <div class="rm-item"><span class="rm-label">累積總報酬</span><span class="rm-val ${clsSigned(totTw)}">${fmtSigned(totTw, 1)}</span></div>
          <div class="rm-item"><span class="rm-label">最大跌幅保護</span><span class="rm-val text-gold">${(resTw.mdd * 100).toFixed(2)}%</span></div>
          <div class="rm-item"><span class="rm-label">累積資產</span><span class="rm-val">${fmtEq(resTw.finalEq)}</span></div>
          <div class="rm-item"><span class="rm-label">對標全押SPY</span><span class="rm-val ${clsSigned(diffTwVsSpy)}">${fmtSigned(diffTwVsSpy, 1)}</span></div>
          <div class="rm-item"><span class="rm-label">放大倍數</span><span class="rm-val">${resTw.multiple.toFixed(2)}x</span></div>
        </div>
        <p class="bm-note">總報酬對標全押 SPY <strong class="${clsSigned(diffTwVsSpy)}">${fmtSigned(diffTwVsSpy, 1)}</strong>（年化差 ${fmtSigned(diffRateTwVsSpy, 2)}）；最大跌幅比 0050 少跌 ${savedVs50}%、比 SPY 少跌 ${savedVsSpy}%。</p>
      </div>
    `;
  }

  function renderKpiAndDiagnosis(usParLabel) {
    const rateLbl = state.investMode === "lump" ? "年化報酬率 (CAGR)" : "資金內部年化報酬 (IRR)";
    const savedVs50 = ((Math.abs(res0050.mdd) - Math.abs(resTw.mdd)) * 100).toFixed(2);
    const savedVsSpy = ((Math.abs(resSpy.mdd) - Math.abs(resTw.mdd)) * 100).toFixed(2);
    const diffUs = ((resTw.rate - resUsParallel.rate) * 100).toFixed(2);
    const diffRateSpy = (resTw.rate - resSpy.rate) * 100;
    const totTw = (resTw.multiple - 1) * 100;
    const totSpy = (resSpy.multiple - 1) * 100;
    const diffTotSpy = totTw - totSpy;
    const fmtSigned = (v, d = 1) => `${v >= 0 ? "+" : ""}${v.toFixed(d)}%`;

    document.getElementById("tw-kpi-container").innerHTML = `
      <div class="kpi-card kpi-highlight">
        <div class="kpi-label">${rateLbl}</div>
        <div class="kpi-value ${resTw.rate >= 0 ? "text-pos" : "text-neg"}">${fmtSigned(resTw.rate * 100, 2)}</div>
        <div class="kpi-delta">對標全押 SPY：${fmtSigned(diffRateSpy, 2)}｜平行美股：${diffUs >= 0 ? "+" : ""}${diffUs}%</div>
      </div>
      <div class="kpi-card kpi-highlight">
        <div class="kpi-label">累積總報酬 %（對標全押 SPY）</div>
        <div class="kpi-value ${totTw >= 0 ? "text-pos" : "text-neg"}">${fmtSigned(totTw, 1)}</div>
        <div class="kpi-delta">全押 SPY ${fmtSigned(totSpy, 1)}｜總報酬差 <strong class="${diffTotSpy >= 0 ? "text-pos" : "text-neg"}">${fmtSigned(diffTotSpy, 1)}</strong></div>
      </div>
      <div class="kpi-card kpi-highlight">
        <div class="kpi-label">臺股最大跌幅保護 (MDD)</div>
        <div class="kpi-value text-gold">${(resTw.mdd * 100).toFixed(2)}%</div>
        <div class="kpi-delta text-pos">比 0050 (${(res0050.mdd * 100).toFixed(2)}%) 少跌 ${savedVs50}%｜比 SPY 少跌 ${savedVsSpy}%</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">累積終值（本金 $${Math.round(resTw.totalIn).toLocaleString()} 萬）</div>
        <div class="kpi-value">$${Math.round(resTw.finalEq).toLocaleString()} 萬</div>
        <div class="kpi-delta">放大 ${resTw.multiple.toFixed(2)} 倍｜${resTw.minMaintRatio ? `最低維持率 <strong>${resTw.minMaintRatio.toFixed(0)}%</strong>` : `歷時 ${resTw.yrs.toFixed(1)} 年`}</div>
      </div>
    `;

    const maintTip = resTw.minMaintRatio
      ? `；危機質押期間最低總資產擔保維持率為 <strong>${resTw.minMaintRatio.toFixed(0)}%</strong>（遠高於臺股證券追繳線 130%）`
      : "";
    document.getElementById("tw-diagnosis-box").innerHTML = `
      <div>
        💡 <strong>雙線對照判讀：</strong>這套臺股組合在 ${resTw.yrs.toFixed(1)} 年間繳出 <strong>${(resTw.rate * 100).toFixed(2)}%</strong> 年化報酬率與 <strong>${(resTw.mdd * 100).toFixed(2)}%</strong> 最大跌幅${maintTip}；同期 100% 0050 雖然受益於近年半導體爆發而有 ${(res0050.rate * 100).toFixed(2)}% 年化，但須承受 ${(res0050.mdd * 100).toFixed(2)}% 回檔。
      </div>
    `;
  }

  function renderTwMddAudit() {
    const el = document.getElementById("tw-mdd-audit-container");
    if (!el) return;
    const yrs = Object.keys(resTw.annualMdds).map(Number).sort((a, b) => a - b);
    const summarize = (mddObj) => {
      const arr = yrs.map(y => mddObj[y] ?? 0);
      return {
        avg: arr.reduce((a, b) => a + b, 0) / (arr.length || 1),
        under5: arr.filter(d => d >= -0.05).length,
        b5to15: arr.filter(d => d < -0.05 && d >= -0.15).length,
        b15to25: arr.filter(d => d < -0.15 && d >= -0.25).length,
        over25: arr.filter(d => d < -0.25).length
      };
    };
    const td = summarize(resTw.annualMdds);
    const d50 = summarize(res0050.annualMdds);
    const dSpy = summarize(resSpy.annualMdds);

    const rawEps = [];
    let pkEq = 100;
    let pkYm = "起始基準", inDd = false, wDepth = 0, trYm = pkYm, pkIdx = -1;
    for (let k = 0; k < resTw.series.length; k++) {
      const m = resTw.series[k];
      if (m.eq >= pkEq) {
        if (inDd && wDepth < 0) {
          rawEps.push({ peakYm: pkYm, troughYm: trYm, recoveryYm: m.ym, depth: wDepth, months: k - pkIdx });
        }
        pkEq = m.eq; pkYm = m.ym; pkIdx = k; inDd = false; wDepth = 0;
      } else {
        inDd = true;
        const dd = pkEq > 0 ? (m.eq / pkEq) - 1 : 0;
        if (dd < wDepth) { wDepth = dd; trYm = m.ym; }
      }
    }
    if (inDd && wDepth < 0) {
      rawEps.push({ peakYm: pkYm, troughYm: trYm, recoveryYm: null, depth: wDepth, months: (resTw.series.length - 1) - pkIdx });
    }
    const topEps = rawEps.sort((a, b) => a.depth - b.depth).slice(0, 3);

    const rows = [
      { label: "超穩年 (≤ 5%)", c: td.under5, c50: d50.under5, color: "var(--pos)" },
      { label: "可控年 (5%～15%)", c: td.b5to15, c50: d50.b5to15, color: "var(--accent)" },
      { label: "警戒年 (15%～25%)", c: td.b15to25, c50: d50.b15to25, color: "var(--gold)" },
      { label: "重挫年 (> 25%)", c: td.over25, c50: d50.over25, color: "var(--neg)" }
    ];

    el.innerHTML = `
      <div class="mdd-audit-card">
        <h4>🛡️ 臺股策略年度內 MDD 壓力分佈（共 ${yrs.length} 個年度）</h4>
        <p class="mdd-audit-sub">對照目前臺股路線、100% 0050 與 100% SPY 於各年度內之平均回撤與分佈年數。</p>
        <div class="mdd-summary-pills">
          <div class="mdd-pill-box"><span class="mdd-pill-label">目前策略均年 MDD</span><span class="mdd-pill-val text-gold">${(td.avg * 100).toFixed(2)}%</span></div>
          <div class="mdd-pill-box"><span class="mdd-pill-label">0050 均年 MDD</span><span class="mdd-pill-val text-neg">${(d50.avg * 100).toFixed(2)}%</span></div>
          <div class="mdd-pill-box"><span class="mdd-pill-label">SPY 均年 MDD</span><span class="mdd-pill-val">${(dSpy.avg * 100).toFixed(2)}%</span></div>
        </div>
        <div class="mdd-dist-list">
          ${rows.map(r => `
            <div class="mdd-dist-row">
              <span>${r.label}</span>
              <div class="mdd-bar-track"><div class="mdd-bar-fill" style="width:${(r.c / (yrs.length || 1)) * 100}%;background:${r.color}"></div></div>
              <span style="text-align:end"><strong>${r.c} 年</strong> <small style="color:var(--text-secondary)">(0050 ${r.c50}年)</small></span>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="mdd-audit-card">
        <h4>📉 臺股策略前 3 大獨立深跌波段明細</h4>
        <p class="mdd-audit-sub">檢視該時間窗內最深三次獨立水下回撤波段與創高解套月數。</p>
        <table class="mdd-ep-table">
          <thead><tr><th scope="col">#</th><th scope="col">波段 MDD</th><th scope="col">高點 → 谷底</th><th scope="col">復甦創高</th><th scope="col">套牢</th></tr></thead>
          <tbody>
            ${topEps.length === 0 ? `<tr><td colspan="5" style="text-align:center">無水下回撤紀錄</td></tr>` : topEps.map((ep, i) => `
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

  function renderAnnualTable(startIdx) {
    const yrs = Object.keys(resTw.annualRets).map(Number).sort((a, b) => a - b);
    const bench = {};
    const benchMdd = {};
    for (const k of ["TW_0050", "TW_0052", "TW_00713", "TW_00733", "TW_00635U", "TW_00719B"]) {
      const simB = runTrackSim(startIdx, { [k]: 1 }, state.investMode, 0, 30, false);
      bench[k] = simB.annualRets;
      benchMdd[k] = simB.annualMdds;
    }
    const fmt = v => v === undefined ? "<td>—</td>" : `<td class="${v >= 0 ? "text-pos" : "text-neg"}">${v >= 0 ? "+" : ""}${(v * 100).toFixed(2)}%</td>`;
    const fmtMdd = v => v === undefined ? "<td>—</td>" : `<td class="${v <= -0.20 ? "text-neg" : (v <= -0.10 ? "text-gold" : "")}">${(v * 100).toFixed(2)}%</td>`;

    document.getElementById("tw-annual-tbody").innerHTML = yrs.map(y => {
      const twRet = resTw.annualRets[y];
      const spyRet = resSpy.annualRets[y];
      const diffSpy = (typeof twRet === "number" && typeof spyRet === "number") ? (twRet - spyRet) * 100 : null;
      const diffCell = diffSpy === null
        ? "<td>—</td>"
        : `<td class="${diffSpy >= 0 ? "text-pos" : "text-neg"}">${diffSpy >= 0 ? "+" : ""}${diffSpy.toFixed(2)}%</td>`;
      const twM = resTw.annualMdds[y];
      const m50 = benchMdd.TW_0050[y];
      return `
      <tr>
        <th scope="row">${y}</th>
        <td class="${twRet >= 0 ? "text-pos" : "text-neg"}" style="font-weight:700">${twRet >= 0 ? "+" : ""}${(twRet * 100).toFixed(2)}%</td>
        ${fmt(bench.TW_0050[y])}
        ${fmt(bench.TW_0052[y])}
        ${fmt(bench.TW_00713[y])}
        ${fmt(bench.TW_00733[y])}
        ${fmt(bench.TW_00635U[y])}
        ${fmt(bench.TW_00719B[y])}
        ${fmt(resUsParallel.annualRets[y])}
        ${fmt(spyRet)}
        ${diffCell}
        <td class="text-gold" style="font-weight:700">${twM !== undefined ? `${(twM * 100).toFixed(2)}%` : "—"}</td>
        ${fmtMdd(m50)}
      </tr>
    `;
    }).join("");

    const mddTbody = document.getElementById("tw-annual-mdd-tbody");
    if (mddTbody) {
      mddTbody.innerHTML = yrs.map(y => {
        const twM = resTw.annualMdds[y];
        const spyM = resSpy.annualMdds[y];
        const savedSpy = (typeof twM === "number" && typeof spyM === "number") ? (Math.abs(spyM) - Math.abs(twM)) * 100 : null;
        return `
        <tr>
          <th scope="row">${y}</th>
          <td class="text-gold" style="font-weight:700">${twM !== undefined ? `${(twM * 100).toFixed(2)}%` : "—"}</td>
          ${fmtMdd(benchMdd.TW_0050[y])}
          ${fmtMdd(benchMdd.TW_0052[y])}
          ${fmtMdd(benchMdd.TW_00713[y])}
          ${fmtMdd(benchMdd.TW_00733[y])}
          ${fmtMdd(benchMdd.TW_00635U[y])}
          ${fmtMdd(benchMdd.TW_00719B[y])}
          ${fmtMdd(resUsParallel.annualMdds[y])}
          ${fmtMdd(spyM)}
          <td class="${savedSpy !== null && savedSpy >= 0 ? "text-pos" : "text-neg"}" style="font-weight:700">${savedSpy === null ? "—" : `${savedSpy >= 0 ? "+" : ""}${savedSpy.toFixed(2)}%`}</td>
        </tr>
      `;
      }).join("");
    }
  }

  function isDarkSchemeActive() {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta && meta.content === "dark") return true;
    if (meta && meta.content === "light") return false;
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  function getThemeColors() {
    return isDarkSchemeActive()
      ? { text: "#f1f5f9", muted: "#94a3b8", grid: "rgba(148,163,184,0.18)", accent: "#60a5fa", accentFill: "rgba(96,165,250,0.22)", spyLine: "#cbd5e1", spyFill: "rgba(203,213,225,0.12)", gold: "#fbbf24" }
      : { text: "#0f172a", muted: "#475569", grid: "rgba(100,116,139,0.18)", accent: "#1d4ed8", accentFill: "rgba(29,78,216,0.18)", spyLine: "#64748b", spyFill: "rgba(100,116,139,0.12)", gold: "#d97706" };
  }

  function setupHiDpi(canvas) {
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

  function drawEquityChart() {
    const canvas = document.getElementById("tw-equity-canvas");
    if (!canvas) return;
    const { ctx, w, h } = setupHiDpi(canvas);
    const c = getThemeColors();
    const pad = { top: 20, right: 24, bottom: 32, left: 72 };
    const pw = w - pad.left - pad.right, ph = h - pad.top - pad.bottom;
    ctx.clearRect(0, 0, w, h);

    const n = resTw.series.length;
    const tx = v => state.logScale ? Math.log10(Math.max(v, 50)) : v;
    let minV = state.logScale ? tx(70) : 0, maxV = -Infinity;
    for (let i = 0; i < n; i++) {
      for (const s of [resTw.series[i].eq, res0050.series[i].eq, resSpy.series[i].eq, resUsParallel.series[i].eq]) {
        const tv = tx(s);
        if (tv < minV) minV = tv;
        if (tv > maxV) maxV = tv;
      }
    }
    maxV += (maxV - minV) * 0.06;
    const xAt = i => pad.left + (i / (n - 1)) * pw;
    const yAt = v => pad.top + (1 - (tx(v) - minV) / (maxV - minV)) * ph;

    ctx.strokeStyle = c.grid; ctx.fillStyle = c.muted; ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "right";
    const rawMax = Math.max(resTw.finalEq, res0050.finalEq, resSpy.finalEq);
    const step = state.logScale ? 0 : Math.pow(10, Math.floor(Math.log10(rawMax))) / 2;
    const ticks = state.logScale ? [100, 200, 400, 800, 1600, 3200] : (() => { const a = []; for (let v = 0; v <= rawMax * 1.05; v += step) a.push(v); return a; })();
    for (const tv of ticks) {
      if (tx(tv) < minV || tx(tv) > maxV) continue;
      const y = yAt(tv);
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + pw, y); ctx.stroke();
      ctx.fillText(`$${Math.round(tv)}萬`, pad.left - 8, y + 4);
    }

    ctx.textAlign = "center";
    const stride = n > 120 ? 36 : 12;
    for (let i = 0; i < n; i += stride) ctx.fillText(resTw.series[i].ym.slice(0, 4), xAt(i), pad.top + ph + 20);
    ctx.fillText("2026", xAt(n - 1), pad.top + ph + 20);

    function plot(series, color, width, dash = []) {
      ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash);
      ctx.beginPath();
      for (let i = 0; i < n; i++) { const x = xAt(i), y = yAt(series[i].eq); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.stroke(); ctx.restore();
    }

    plot(resSpy.series, "#a855f7", 1.5, [4, 4]);
    plot(res0050.series, c.spyLine, 1.8, []);
    plot(resUsParallel.series, c.gold, 1.8, [5, 3]);
    plot(resTw.series, c.accent, 2.8, []);

    document.getElementById("tw-equity-legend").innerHTML = `
      <span class="legend-item"><span class="legend-swatch" style="background:${c.accent}"></span><strong>★ 目前臺股配置（$${Math.round(resTw.finalEq).toLocaleString()}萬）</strong></span>
      <span class="legend-item"><span class="legend-swatch" style="background:${c.gold}"></span>美股平行配置（$${Math.round(resUsParallel.finalEq).toLocaleString()}萬）</span>
      <span class="legend-item"><span class="legend-swatch" style="background:${c.spyLine}"></span>100% 0050（$${Math.round(res0050.finalEq).toLocaleString()}萬）</span>
      <span class="legend-item"><span class="legend-swatch" style="background:#a855f7"></span>100% SPY USD（$${Math.round(resSpy.finalEq).toLocaleString()}萬）</span>
    `;
    canvas._meta = { pad, pw, n };
  }

  function drawDdChart() {
    const canvas = document.getElementById("tw-dd-canvas");
    if (!canvas) return;
    const { ctx, w, h } = setupHiDpi(canvas);
    const c = getThemeColors();
    const pad = { top: 16, right: 24, bottom: 30, left: 72 };
    const pw = w - pad.left - pad.right, ph = h - pad.top - pad.bottom;
    ctx.clearRect(0, 0, w, h);

    const n = resTw.series.length;
    const minDd = -0.60;
    const xAt = i => pad.left + (i / (n - 1)) * pw;
    const yAt = dd => pad.top + (Math.abs(dd) / Math.abs(minDd)) * ph;

    ctx.font = "11px system-ui, sans-serif"; ctx.textAlign = "right";
    for (const tk of [0, -0.15, -0.30, -0.45, -0.60]) {
      const y = yAt(tk);
      ctx.save(); ctx.strokeStyle = tk === -0.30 ? c.gold : c.grid; if (tk === -0.30) ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + pw, y); ctx.stroke(); ctx.restore();
      ctx.fillStyle = tk === -0.30 ? c.gold : c.muted;
      ctx.fillText(`${(tk * 100).toFixed(0)}%`, pad.left - 8, y + 4);
    }

    ctx.textAlign = "center"; ctx.fillStyle = c.muted;
    const stride = n > 120 ? 36 : 12;
    for (let i = 0; i < n; i += stride) ctx.fillText(resTw.series[i].ym.slice(0, 4), xAt(i), pad.top + ph + 20);
    ctx.fillText("2026", xAt(n - 1), pad.top + ph + 20);

    function plotDd(series, stroke, fill, width) {
      ctx.save(); ctx.beginPath(); ctx.moveTo(xAt(0), yAt(0));
      for (let i = 0; i < n; i++) ctx.lineTo(xAt(i), yAt(series[i].dd));
      ctx.lineTo(xAt(n - 1), yAt(0)); ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      ctx.beginPath();
      for (let i = 0; i < n; i++) { const x = xAt(i), y = yAt(series[i].dd); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); ctx.restore();
    }

    plotDd(resSpy.series, "rgba(168,85,247,0.45)", null, 1.2);
    plotDd(res0050.series, c.spyLine, c.spyFill, 1.5);
    plotDd(resTw.series, c.accent, c.accentFill, 2.5);
    canvas._meta = { pad, pw, n };
  }

  function bindHover(id, tipId, fn) {
    const canvas = document.getElementById(id), tip = document.getElementById(tipId);
    canvas.addEventListener("mousemove", e => {
      const m = canvas._meta; if (!m) return;
      const rect = canvas.getBoundingClientRect(), mx = e.clientX - rect.left;
      if (mx < m.pad.left || mx > m.pad.left + m.pw) { tip.hidden = true; return; }
      const idx = Math.min(m.n - 1, Math.max(0, Math.round(((mx - m.pad.left) / m.pw) * (m.n - 1))));
      tip.innerHTML = fn(idx); tip.hidden = false;
      tip.style.left = `${mx + 16 + 260 > rect.width ? Math.max(8, mx - 265) : mx + 16}px`;
      tip.style.top = "18px";
    });
    canvas.addEventListener("mouseleave", () => { tip.hidden = true; });
  }

  function initThemeAndExport() {
    const meta = document.querySelector('meta[name="color-scheme"]');
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const upd = () => { document.getElementById("theme-toggle-label").textContent = isDarkSchemeActive() ? "☀️ 切換為淺色主題" : "🌙 切換為深色看盤主題"; };
    document.getElementById("theme-toggle-btn").addEventListener("click", () => {
      const t = isDarkSchemeActive() ? "light" : "dark", sys = mq.matches ? "dark" : "light";
      try { if (t === sys) { localStorage.removeItem("color-scheme"); meta.content = "light dark"; } else { localStorage.setItem("color-scheme", t); meta.content = t; } } catch (_) { meta.content = t; }
      upd(); requestAnimationFrame(() => { drawEquityChart(); drawDdChart(); });
    });
    mq.addEventListener("change", () => { upd(); drawEquityChart(); drawDdChart(); });
    upd();

    document.getElementById("export-tw-csv-btn").addEventListener("click", () => {
      const lines = ["\uFEFFYearMonth,TW_Portfolio_Wan,TW_MonthlyRet_Pct,TW_DD_Pct,0050_Wan,SPY_USD_Wan,US_Parallel_Wan"];
      for (let i = 0; i < resTw.series.length; i++) {
        lines.push(`${resTw.series[i].ym},${resTw.series[i].eq.toFixed(2)},${(resTw.series[i].mRet * 100).toFixed(4)},${(resTw.series[i].dd * 100).toFixed(4)},${res0050.series[i].eq.toFixed(2)},${resSpy.series[i].eq.toFixed(2)},${resUsParallel.series[i].eq.toFixed(2)}`);
      }
      const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = `taiwan_track_${state.windowMode}_${state.investMode}.csv`; a.click(); URL.revokeObjectURL(url);
    });
  }

  initThemeAndExport();
  renderMappingTable();
  initControls();
  bindHover("tw-equity-canvas", "tw-equity-tooltip", i => `
    <div style="font-weight:700;margin-bottom:0.2rem">${resTw.series[i].ym}</div>
    <div style="color:var(--accent)">★ 目前臺股配置：<strong>$${Math.round(resTw.series[i].eq).toLocaleString()}萬</strong></div>
    <div style="color:var(--gold)">美股平行配置：$${Math.round(resUsParallel.series[i].eq).toLocaleString()}萬</div>
    <div>100% 0050：$${Math.round(res0050.series[i].eq).toLocaleString()}萬</div>
    <div>100% SPY(USD)：$${Math.round(resSpy.series[i].eq).toLocaleString()}萬</div>
  `);
  bindHover("tw-dd-canvas", "tw-dd-tooltip", i => `
    <div style="font-weight:700;margin-bottom:0.2rem">${resTw.series[i].ym} 水下回檔</div>
    <div style="color:var(--accent)">★ 目前臺股配置：<strong>${(resTw.series[i].dd * 100).toFixed(2)}%</strong></div>
    <div>100% 0050：${(res0050.series[i].dd * 100).toFixed(2)}%</div>
    <div>100% SPY(USD)：${(resSpy.series[i].dd * 100).toFixed(2)}%</div>
  `);
  refreshAll();
  window.addEventListener("resize", () => { drawEquityChart(); drawDdChart(); });
})();
