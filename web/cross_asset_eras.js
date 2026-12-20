(() => {
  "use strict";

  const ERA_ASSETS = [
    { key: "SPY", name: "美股大盤 SPY", group: "core", badge: "2000全實盤", note: "標普 500 大型股（100% 實盤 ETF）" },
    { key: "IWM", name: "美股小型股 IWM", group: "core", badge: "00-06實盤", note: "羅素 2000 小型股（2000-05 前接 ^RUTTR 含息扣費）" },
    { key: "QQQ", name: "科技龍頭 QQQ", group: "eq", badge: "2000全實盤", note: "那斯達克 100 科技成長股（100% 實盤 ETF）" },
    { key: "SPLV", name: "美股低波 SPLV", group: "eq", badge: "11-06實盤", note: "標普 500 低波動（2011-05 前為 CRSP+板塊模型）" },
    { key: "MOM_SPMO", name: "動能因子 SPMO", group: "eq", badge: "15-11實盤", note: "標普 500 動能因子（2015-10 前為 CRSP 動能模型）" },
    { key: "0050_USD", name: "台灣 0050 (USD)", group: "eq", badge: "美元總報酬", note: "台灣大型股美元換算含息報酬（2004前接 EWT/TWII）" },
    { key: "VT", name: "全球股市 VT", group: "eq", badge: "08-07實盤", note: "全世界股票（2008-06 前為 55% VTSMX + 45% VGTSX）" },
    { key: "GLD", name: "實體黃金 GLD", group: "core", badge: "04-12實盤", note: "實體黃金（2004-11 前為 COMEX 期貨與 LBMA 定價扣費）" },
    { key: "PDBC", name: "大宗商品 PDBC*", group: "core", badge: "14-12實盤", note: "2014-12 起 PDBC 實盤；2006-03~2014-11 接同宗 DBC；更早為 ^SPGSCI+國庫券*" },
    { key: "SHY", name: "美國短債 SHY (1-3Y)", group: "core", badge: "02-08實盤", note: "短期美國公債 / 現金保護墊（2002-07 前為 VFISX）" },
    { key: "IEF", name: "美國中債 IEF (7-10Y)", group: "core", badge: "02-08實盤", note: "中期美國公債降息護盾（2002-07 前為 VFITX+VUSTX）" },
    { key: "TLT", name: "美國長債 TLT (20+Y)", group: "core", badge: "02-08實盤", note: "20+年超長期美債（2002-07 前為先鋒長債 VUSTX）" },
    { key: "AGG", name: "綜合債券 AGG", group: "bond", badge: "03-10實盤", note: "美國整體投資級債市（2003-09 前為先鋒總債 VBMFX）" }
  ];

  const ERAS = [
    { id: "p00_09", y0: 2000, y1: 2009, title: "2000–2009", sub: "泡沫與海嘯十年 (10Y)" },
    { id: "p10_19", y0: 2010, y1: 2019, title: "2010–2019", sub: "擴張長牛十年 (10Y)" },
    { id: "p20_26", y0: 2020, y1: 2026, title: "2020–2026", sub: "疫情升息近七年 (7Y)" },
    { id: "pAll", y0: 2000, y1: 2026, title: "2000–2026", sub: "27 年全期表現" }
  ];

  const uiState = {
    scope: "core",       // "core" | "all"
    metricMode: "cagr",  // "cagr" | "cum"
    sortKey: "default",  // "default" | "p00_09" | "p10_19" | "p20_26" | "pAll" | "mddAll"
    sortAsc: false
  };

  function calcMonthlySliceStats(periods, monthlyRets, startYm, endYm) {
    let eq = 1.0;
    let peak = 1.0;
    let mdd = 0.0;
    let months = 0;

    for (let i = 0; i < periods.length; i++) {
      const ym = periods[i];
      if (ym < startYm || ym > endYm) continue;
      eq *= (1.0 + monthlyRets[i]);
      if (eq > peak) peak = eq;
      const dd = peak > 0 ? (eq / peak) - 1.0 : 0;
      if (dd < mdd) mdd = dd;
      months++;
    }

    const years = months / 12.0;
    const cagr = years > 0 && eq > 0 ? Math.pow(eq, 1.0 / years) - 1.0 : 0;
    return {
      months,
      multiple: eq,
      cumRet: eq - 1.0,
      cagr,
      mdd
    };
  }

  function calcSeriesByYearRange(periods, monthlyRets, y0, y1) {
    return calcMonthlySliceStats(periods, monthlyRets, `${y0}-01`, `${y1}-12`);
  }

  function fmtSigned(pctDecimal, digits = 2) {
    const v = pctDecimal * 100;
    return `${v >= 0 ? "+" : ""}${v.toFixed(digits)}%`;
  }

  function fmtDollar(mult) {
    return `$${Math.round(10000 * mult).toLocaleString("en-US")}`;
  }

  function colorClass(val) {
    return val >= 0 ? "text-pos" : "text-neg";
  }

  function buildAssetStats(DATA) {
    const rows = [];
    for (const meta of ERA_ASSETS) {
      const rets = DATA.returns[meta.key];
      if (!rets) continue;
      rows.push({
        ...meta,
        isCurrent: false,
        stats: {
          p00_09: calcSeriesByYearRange(DATA.periods, rets, 2000, 2009),
          p10_19: calcSeriesByYearRange(DATA.periods, rets, 2010, 2019),
          p20_26: calcSeriesByYearRange(DATA.periods, rets, 2020, 2026),
          pAll: calcSeriesByYearRange(DATA.periods, rets, 2000, 2026)
        }
      });
    }
    return rows;
  }

  function buildCurrentStrategyRow(DATA, latest) {
    if (!latest || !latest.s || !latest.s.monthlySeries) return null;
    const rets = latest.s.monthlySeries.map(pt => pt.monthRet);
    return {
      key: "__CURRENT__",
      name: "★ 目前自訂實驗策略",
      group: "current",
      badge: "即時連動",
      note: "跟隨左側權重、破 38% 加碼與質押設定動態重算",
      isCurrent: true,
      stats: {
        p00_09: calcSeriesByYearRange(DATA.periods, rets, 2000, 2009),
        p10_19: calcSeriesByYearRange(DATA.periods, rets, 2010, 2019),
        p20_26: calcSeriesByYearRange(DATA.periods, rets, 2020, 2026),
        pAll: calcSeriesByYearRange(DATA.periods, rets, 2000, 2026)
      }
    };
  }

  function renderEraBarChart(DATA, currentRow, allRows) {
    const canvas = document.getElementById("cross-asset-era-chart");
    if (!canvas) return;

    const chartKeys = ["SPY", "IWM", "GLD", "PDBC", "SHY", "IEF", "TLT"];
    const seriesPalette = {
      __CURRENT__: "#22d3ee",
      SPY: "#38bdf8",
      IWM: "#a78bfa",
      GLD: "#f59e0b",
      PDBC: "#f97316",
      SHY: "#94a3b8",
      IEF: "#10b981",
      TLT: "#f43f5e"
    };
    const shortLabels = {
      __CURRENT__: "目前策略",
      SPY: "SPY大盤",
      IWM: "IWM小型",
      GLD: "GLD黃金",
      PDBC: "PDBC大宗",
      SHY: "SHY短債",
      IEF: "IEF中債",
      TLT: "TLT長債"
    };

    const items = [];
    if (currentRow) items.push(currentRow);
    for (const k of chartKeys) {
      const found = allRows.find(r => r.key === k);
      if (found) items.push(found);
    }

    const eraGroups = ERAS.slice(0, 3);
    const dpr = window.devicePixelRatio || 1;
    const availW = canvas.parentElement ? Math.max(280, canvas.parentElement.clientWidth - 22) : 760;
    const width = canvas.clientWidth > 0 ? Math.min(canvas.clientWidth, availW) : availW;
    const height = 270;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = "100%";
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    const textCol = isLight ? "#1e293b" : "#cbd5e1";
    const mutedCol = isLight ? "#64748b" : "#94a3b8";
    const gridCol = isLight ? "rgba(15,23,42,0.08)" : "rgba(148,163,184,0.14)";
    const zeroCol = isLight ? "rgba(15,23,42,0.35)" : "rgba(226,232,240,0.4)";

    ctx.clearRect(0, 0, width, height);

    const pad = { top: 36, right: 16, bottom: 38, left: 48 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const useCum = uiState.metricMode === "cum";
    const values = [];
    for (const eg of eraGroups) {
      for (const it of items) {
        const st = it.stats[eg.id];
        values.push(useCum ? st.cumRet * 100 : st.cagr * 100);
      }
    }
    const maxV = Math.max(10, ...values) * 1.12;
    const minV = Math.min(-5, ...values) * 1.12;
    const range = maxV - minV || 1;
    const yOf = val => pad.top + ((maxV - val) / range) * plotH;
    const yZero = yOf(0);

    // Gridlines
    ctx.font = "11px 'JetBrains Mono', monospace";
    ctx.textBaseline = "middle";
    const step = useCum ? 50 : 5;
    const startTick = Math.ceil(minV / step) * step;
    for (let v = startTick; v <= maxV; v += step) {
      const y = yOf(v);
      ctx.strokeStyle = v === 0 ? zeroCol : gridCol;
      ctx.lineWidth = v === 0 ? 1.4 : 1;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(width - pad.right, y);
      ctx.stroke();

      ctx.fillStyle = mutedCol;
      ctx.textAlign = "right";
      ctx.fillText(`${v}%`, pad.left - 6, y);
    }

    // Legend row at top
    ctx.font = "600 11px 'Inter', 'Noto Sans TC', sans-serif";
    ctx.textAlign = "left";
    let lx = pad.left;
    const ly = 14;
    for (const it of items) {
      const label = shortLabels[it.key] || it.key;
      const itemW = ctx.measureText(label).width + 22;
      if (lx + itemW > width - 8) break;
      ctx.fillStyle = seriesPalette[it.key] || "#94a3b8";
      ctx.fillRect(lx, ly - 5, 10, 10);
      ctx.fillStyle = textCol;
      ctx.fillText(label, lx + 14, ly);
      lx += itemW;
    }

    // Grouped bars
    const groupW = plotW / eraGroups.length;
    const innerPad = Math.max(10, groupW * 0.12);
    const barGap = 3;
    const barW = Math.max(5, Math.min(24, (groupW - innerPad * 2 - barGap * (items.length - 1)) / items.length));

    eraGroups.forEach((eg, gIdx) => {
      const totalBarsW = items.length * barW + (items.length - 1) * barGap;
      const startX = pad.left + gIdx * groupW + (groupW - totalBarsW) / 2;

      items.forEach((it, iIdx) => {
        const st = it.stats[eg.id];
        const v = useCum ? st.cumRet * 100 : st.cagr * 100;
        const x = startX + iIdx * (barW + barGap);
        const yVal = yOf(v);
        const barTop = Math.min(yVal, yZero);
        const barH = Math.max(2, Math.abs(yVal - yZero));

        ctx.fillStyle = seriesPalette[it.key] || "#94a3b8";
        ctx.beginPath();
        ctx.roundRect(x, barTop, barW, barH, 2);
        ctx.fill();

        if (it.isCurrent) {
          ctx.strokeStyle = isLight ? "#0f172a" : "#ffffff";
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      });

      // Era label at bottom
      ctx.fillStyle = textCol;
      ctx.font = "700 12px 'Inter', 'Noto Sans TC', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(eg.title, pad.left + gIdx * groupW + groupW / 2, height - 21);
      ctx.fillStyle = mutedCol;
      ctx.font = "10px 'Inter', 'Noto Sans TC', sans-serif";
      ctx.fillText(eg.sub, pad.left + gIdx * groupW + groupW / 2, height - 8);
    });
  }

  function applyQuickAssetPreset(assetKey) {
    if (!window.MARKET_DATASET?.returns?.[assetKey]) return;
    const sliders = document.querySelectorAll('#asset-sliders-container input[type="range"][data-asset]');
    if (!sliders.length) return;

    let changed = false;
    sliders.forEach(sl => {
      const k = sl.getAttribute("data-asset");
      const nextVal = k === assetKey ? "100" : "0";
      if (sl.value !== nextVal) {
        sl.value = nextVal;
        sl.dispatchEvent(new Event("input", { bubbles: true }));
        changed = true;
      }
    });
    if (!changed) {
      const targetSlider = document.querySelector(`#asset-sliders-container input[type="range"][data-asset="${assetKey}"]`);
      targetSlider?.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }

  function sortRows(rows) {
    if (uiState.sortKey === "default") return rows;
    const mult = uiState.sortAsc ? 1 : -1;
    return [...rows].sort((a, b) => {
      let va = 0;
      let vb = 0;
      if (uiState.sortKey === "mddAll") {
        va = a.stats.pAll.mdd;
        vb = b.stats.pAll.mdd;
      } else {
        const metricField = uiState.metricMode === "cum" ? "cumRet" : "cagr";
        va = a.stats[uiState.sortKey][metricField];
        vb = b.stats[uiState.sortKey][metricField];
      }
      return (va - vb) * mult;
    });
  }

  function renderCrossAssetEras(latestArg) {
    const host = document.getElementById("cross-asset-era-card");
    const DATA = window.MARKET_DATASET;
    if (!host || !DATA || !DATA.returns) return;

    const latest = latestArg || window.__LATEST_SIM_STATE__;
    const allRows = buildAssetStats(DATA);
    const currentRow = buildCurrentStrategyRow(DATA, latest);

    const visibleRows = sortRows(
      uiState.scope === "core"
        ? allRows.filter(r => r.group === "core")
        : allRows
    );
    const renderList = currentRow ? [currentRow, ...visibleRows] : visibleRows;

    const tbody = document.getElementById("cross-asset-era-tbody");
    if (tbody) {
      const renderEraCell = (st, isFullPeriod = false) => {
        const primary = uiState.metricMode === "cum"
          ? `${fmtSigned(st.cumRet, 1)} <span class="era-mult">(${fmtDollar(st.multiple)})</span>`
          : `${fmtSigned(st.cagr, 2)}<span class="era-yr-unit">/年</span>`;
        const secondary = uiState.metricMode === "cum"
          ? `年化 ${fmtSigned(st.cagr, 2)} · 區間 MDD ${(st.mdd * 100).toFixed(1)}%`
          : isFullPeriod
            ? `累積 ${fmtSigned(st.cumRet, 0)} (${st.multiple.toFixed(2)}x) · MDD ${(st.mdd * 100).toFixed(1)}%`
            : `累積 ${fmtSigned(st.cumRet, 1)} · 期間 MDD ${(st.mdd * 100).toFixed(1)}%`;

        const cls = uiState.metricMode === "cum" ? colorClass(st.cumRet) : colorClass(st.cagr);
        return `
          <div class="era-cell-stack">
            <strong class="${cls}">${primary}</strong>
            <span class="era-submeta">${secondary}</span>
          </div>
        `;
      };

      tbody.innerHTML = renderList.map(row => `
        <tr class="${row.isCurrent ? "era-row-current" : ""}">
          <td>
            <div class="era-asset-cell">
              <div class="era-asset-title">
                <strong>${row.name}</strong>
                <span class="era-source-badge">${row.badge}</span>
              </div>
              <div class="era-asset-note">${row.note}</div>
            </div>
          </td>
          <td>${renderEraCell(row.stats.p00_09)}</td>
          <td>${renderEraCell(row.stats.p10_19)}</td>
          <td>${renderEraCell(row.stats.p20_26)}</td>
          <td>${renderEraCell(row.stats.pAll, true)}</td>
          <td class="text-neg font-mono"><strong>${(row.stats.pAll.mdd * 100).toFixed(2)}%</strong></td>
          <td>
            ${row.isCurrent
              ? '<span class="era-cur-tag">目前左側設定</span>'
              : `<button type="button" class="era-try-btn" data-try-asset="${row.key}" title="將實驗室設為 100% ${row.name}">100% 試看</button>`
            }
          </td>
        </tr>
      `).join("");

      tbody.querySelectorAll("button[data-try-asset]").forEach(btn => {
        btn.addEventListener("click", () => {
          applyQuickAssetPreset(btn.getAttribute("data-try-asset"));
        });
      });
    }

    // PDBC pure live-listing verification footnote
    const footEl = document.getElementById("cross-asset-era-footnote");
    if (footEl && DATA.returns.PDBC) {
      const sinceDbc = calcMonthlySliceStats(DATA.periods, DATA.returns.PDBC, "2006-03", "2026-12");
      const sincePdbc = calcMonthlySliceStats(DATA.periods, DATA.returns.PDBC, "2014-12", "2026-12");
      footEl.innerHTML = `
        <strong>📌 大宗商品 PDBC 純實盤期間校驗與資料透明說明：</strong>
        <span><code>2014-12</code> PDBC 正式掛牌以來（${sincePdbc.months} 個月）：年化 <strong>${fmtSigned(sincePdbc.cagr)}</strong>（累積 ${fmtSigned(sincePdbc.cumRet, 1)} / ${sincePdbc.multiple.toFixed(2)}x，實盤 MDD ${(sincePdbc.mdd * 100).toFixed(2)}%）；</span>
        <span>自 <code>2006-03</code> 同宗 DBC 掛牌起（${sinceDbc.months} 個月）：年化 <strong>${fmtSigned(sinceDbc.cagr)}</strong>（累積 ${fmtSigned(sinceDbc.cumRet, 1)} / ${sinceDbc.multiple.toFixed(2)}x，MDD ${(sinceDbc.mdd * 100).toFixed(2)}%）。</span>
        <span><code>2000-01～2006-02</code> 無商品 ETF 前，係以 <code>^SPGSCI</code> 指數＋3M 美國國庫券利率 <code>^IRX</code> 扣除 0.59% 年費建構以利 27 年完整跨時代對照；小型股 <code>IWM</code> 自 <code>2000-06</code> 實盤（前 5 月接 <code>^RUTTR</code> 含息指數），長債 <code>TLT</code> 自 <code>2002-08</code> 實盤（前接先鋒長債 <code>VUSTX</code>）。</span>
      `;
    }

    renderEraBarChart(DATA, currentRow, allRows);
  }

  function initCrossAssetControls() {
    const scopeBtns = document.querySelectorAll("[data-era-scope]");
    scopeBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        uiState.scope = btn.getAttribute("data-era-scope");
        scopeBtns.forEach(b => b.classList.toggle("active", b === btn));
        renderCrossAssetEras();
      });
    });

    const metricBtns = document.querySelectorAll("[data-era-metric]");
    metricBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        uiState.metricMode = btn.getAttribute("data-era-metric");
        metricBtns.forEach(b => b.classList.toggle("active", b === btn));
        renderCrossAssetEras();
      });
    });

    const sortBtns = document.querySelectorAll("#cross-asset-era-table th button[data-era-sort]");
    sortBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-era-sort");
        if (uiState.sortKey === key) {
          uiState.sortAsc = !uiState.sortAsc;
        } else {
          uiState.sortKey = key;
          uiState.sortAsc = false;
        }
        sortBtns.forEach(b => {
          const k = b.getAttribute("data-era-sort");
          b.classList.toggle("active", k === uiState.sortKey);
          const arrow = k === uiState.sortKey ? (uiState.sortAsc ? " ↑" : " ↓") : "";
          b.textContent = `${b.getAttribute("data-label")}${arrow}`;
        });
        renderCrossAssetEras();
      });
    });

    window.addEventListener("resize", () => renderCrossAssetEras());
    document.getElementById("theme-toggle-btn")?.addEventListener("click", () => {
      setTimeout(() => renderCrossAssetEras(), 30);
    });
  }

  window.renderCrossAssetEras = renderCrossAssetEras;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      initCrossAssetControls();
      renderCrossAssetEras();
    });
  } else {
    initCrossAssetControls();
    renderCrossAssetEras();
  }
})();
