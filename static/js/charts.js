/**
 * DocuVault Vanilla SVG Chart Library
 * Zero external dependencies. Crisp responsive SVG visualizations with hover tooltips.
 */
(function (global) {
  "use strict";

  const PALETTE = [
    "#2457C5", // Accent cobalt
    "#23845B", // Success green
    "#A66A16", // Warning amber
    "#66717D", // Neutral slate
    "#1948AA", // Deep cobalt
    "#89939E", // Muted slate
    "#C23B42", // Danger red
    "#3B6CD4", // Soft cobalt
  ];

  let tooltipEl = null;

  function getTooltip() {
    if (!tooltipEl) {
      tooltipEl = document.createElement("div");
      tooltipEl.className = "chart-tooltip";
      document.body.appendChild(tooltipEl);
    }
    return tooltipEl;
  }

  function showTooltip(event, text) {
    const tip = getTooltip();
    tip.textContent = text;
    tip.classList.add("is-visible");
    positionTooltip(event);
  }

  function positionTooltip(event) {
    const tip = getTooltip();
    const x = event.clientX + 12;
    const y = event.clientY - 34;
    tip.style.left = `${Math.min(x, window.innerWidth - tip.offsetWidth - 12)}px`;
    tip.style.top = `${Math.max(8, y)}px`;
  }

  function hideTooltip() {
    if (tooltipEl) tooltipEl.classList.remove("is-visible");
  }

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    return el;
  }

  function renderNoData(container, message = "No data available yet") {
    container.innerHTML = `
      <div class="empty-state" style="padding:2.5rem 1rem;">
        <p style="margin:0;color:var(--text-muted);font-size:var(--text-sm);">${global.UI.escapeHtml(message)}</p>
      </div>
    `;
  }

  /**
   * Line / Area Chart for Monthly Trends
   * data: [{ label: string, value: number }]
   */
  function renderLineChart(container, data, options = {}) {
    if (!container) return;
    if (!Array.isArray(data) || data.length === 0) {
      renderNoData(container, options.emptyMessage || "No trend data available yet.");
      return;
    }

    const width = options.width || 640;
    const height = options.height || 240;
    const pad = { top: 20, right: 24, bottom: 38, left: 44 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const maxVal = Math.max(...data.map((d) => Number(d.value) || 0), 1);
    const yMax = Math.ceil(maxVal * 1.15);
    const ticks = 4;

    const svg = svgEl("svg", {
      viewBox: `0 0 ${width} ${height}`,
      role: "img",
      "aria-label": options.ariaLabel || "Trend line chart",
    });

    // Grid lines + Y labels
    for (let i = 0; i <= ticks; i++) {
      const val = Math.round((yMax / ticks) * i);
      const y = pad.top + plotH - (val / yMax) * plotH;
      svg.appendChild(
        svgEl("line", {
          x1: pad.left,
          y1: y,
          x2: width - pad.right,
          y2: y,
          stroke: "#E1E5E9",
          "stroke-dasharray": i === 0 ? "" : "4 4",
        })
      );
      const label = svgEl("text", {
        x: pad.left - 10,
        y: y + 4,
        "text-anchor": "end",
        fill: "#66717D",
        "font-size": "11",
      });
      label.textContent = String(val);
      svg.appendChild(label);
    }

    const points = data.map((d, idx) => {
      const x =
        data.length === 1
          ? pad.left + plotW / 2
          : pad.left + (idx / (data.length - 1)) * plotW;
      const y = pad.top + plotH - ((Number(d.value) || 0) / yMax) * plotH;
      return { x, y, label: d.label, value: Number(d.value) || 0 };
    });

    // Subtle area fill
    if (points.length > 1) {
      const areaPath =
        `M ${points[0].x} ${pad.top + plotH} ` +
        points.map((p) => `L ${p.x} ${p.y}`).join(" ") +
        ` L ${points[points.length - 1].x} ${pad.top + plotH} Z`;
      svg.appendChild(
        svgEl("path", {
          d: areaPath,
          fill: "rgba(36, 87, 197, 0.06)",
        })
      );

      const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
      svg.appendChild(
        svgEl("path", {
          d: linePath,
          fill: "none",
          stroke: "#2457C5",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        })
      );
    }

    // X axis labels + interactive dots
    const labelStep = Math.ceil(points.length / 8);
    points.forEach((p, idx) => {
      if (idx % labelStep === 0 || idx === points.length - 1) {
        const text = svgEl("text", {
          x: p.x,
          y: height - 12,
          "text-anchor": "middle",
          fill: "#66717D",
          "font-size": "11",
        });
        text.textContent = p.label;
        svg.appendChild(text);
      }

      const dot = svgEl("circle", {
        cx: p.x,
        cy: p.y,
        r: "4.5",
        fill: "#ffffff",
        stroke: "#2457C5",
        "stroke-width": "2",
        style: "cursor:pointer;",
      });
      dot.addEventListener("mouseenter", (e) => {
        dot.setAttribute("r", "6");
        showTooltip(e, `${p.label}: ${p.value} document${p.value === 1 ? "" : "s"}`);
      });
      dot.addEventListener("mousemove", positionTooltip);
      dot.addEventListener("mouseleave", () => {
        dot.setAttribute("r", "4.5");
        hideTooltip();
      });
      svg.appendChild(dot);
    });

    container.innerHTML = "";
    container.appendChild(svg);
  }

  /**
   * Vertical Bar Chart
   * data: [{ label: string, value: number }]
   */
  function renderBarChart(container, data, options = {}) {
    if (!container) return;
    if (!Array.isArray(data) || data.length === 0) {
      renderNoData(container, options.emptyMessage || "No data available yet.");
      return;
    }

    const width = options.width || 600;
    const height = options.height || 240;
    const pad = { top: 20, right: 20, bottom: 42, left: 42 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const maxVal = Math.max(...data.map((d) => Number(d.value) || 0), 1);
    const yMax = Math.ceil(maxVal * 1.15);
    const ticks = 4;

    const svg = svgEl("svg", {
      viewBox: `0 0 ${width} ${height}`,
      role: "img",
      "aria-label": options.ariaLabel || "Bar chart",
    });

    for (let i = 0; i <= ticks; i++) {
      const val = Math.round((yMax / ticks) * i);
      const y = pad.top + plotH - (val / yMax) * plotH;
      svg.appendChild(
        svgEl("line", {
          x1: pad.left,
          y1: y,
          x2: width - pad.right,
          y2: y,
          stroke: "#E1E5E9",
          "stroke-dasharray": i === 0 ? "" : "4 4",
        })
      );
      const label = svgEl("text", {
        x: pad.left - 8,
        y: y + 4,
        "text-anchor": "end",
        fill: "#66717D",
        "font-size": "11",
      });
      label.textContent = String(val);
      svg.appendChild(label);
    }

    const slotW = plotW / data.length;
    const barW = Math.min(48, Math.max(16, slotW * 0.56));

    data.forEach((d, idx) => {
      const val = Number(d.value) || 0;
      const barH = (val / yMax) * plotH;
      const x = pad.left + idx * slotW + (slotW - barW) / 2;
      const y = pad.top + plotH - barH;
      const color = options.singleColor || PALETTE[idx % PALETTE.length];

      const rect = svgEl("rect", {
        x,
        y,
        width: barW,
        height: Math.max(barH, 2),
        rx: "5",
        fill: color,
        style: "cursor:pointer;transition:opacity 120ms ease;",
      });
      rect.addEventListener("mouseenter", (e) => {
        rect.setAttribute("opacity", "0.85");
        showTooltip(e, `${d.label}: ${val}`);
      });
      rect.addEventListener("mousemove", positionTooltip);
      rect.addEventListener("mouseleave", () => {
        rect.setAttribute("opacity", "1");
        hideTooltip();
      });
      svg.appendChild(rect);

      const truncated = d.label.length > 14 ? `${d.label.slice(0, 13)}…` : d.label;
      const xLabel = svgEl("text", {
        x: x + barW / 2,
        y: height - 14,
        "text-anchor": "middle",
        fill: "#66717D",
        "font-size": "11",
      });
      xLabel.textContent = truncated;
      svg.appendChild(xLabel);
    });

    container.innerHTML = "";
    container.appendChild(svg);
  }

  /**
   * Donut Chart with Legend
   * data: [{ label: string, value: number }]
   */
  function renderDonutChart(container, data, options = {}) {
    if (!container) return;
    const filtered = (Array.isArray(data) ? data : []).filter((d) => Number(d.value) > 0);
    if (filtered.length === 0) {
      renderNoData(container, options.emptyMessage || "No category distribution yet.");
      return;
    }

    const total = filtered.reduce((acc, d) => acc + Number(d.value), 0);
    const size = 180;
    const stroke = 28;
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;

    const svg = svgEl("svg", {
      viewBox: `0 0 ${size} ${size}`,
      width: String(size),
      height: String(size),
      style: "flex-shrink:0;",
      role: "img",
      "aria-label": options.ariaLabel || "Distribution donut chart",
    });

    let offset = 0;
    filtered.forEach((d, idx) => {
      const value = Number(d.value);
      const frac = value / total;
      const dash = frac * circumference;
      const color = PALETTE[idx % PALETTE.length];

      const circle = svgEl("circle", {
        cx: size / 2,
        cy: size / 2,
        r: radius,
        fill: "transparent",
        stroke: color,
        "stroke-width": stroke,
        "stroke-dasharray": `${dash} ${circumference - dash}`,
        "stroke-dashoffset": String(-offset),
        transform: `rotate(-90 ${size / 2} ${size / 2})`,
        style: "cursor:pointer;",
      });

      const pct = Math.round(frac * 100);
      circle.addEventListener("mouseenter", (e) => {
        showTooltip(e, `${d.label}: ${value} (${pct}%)`);
      });
      circle.addEventListener("mousemove", positionTooltip);
      circle.addEventListener("mouseleave", hideTooltip);
      svg.appendChild(circle);

      offset += dash;
    });

    const centerVal = svgEl("text", {
      x: size / 2,
      y: size / 2 + 2,
      "text-anchor": "middle",
      fill: "#17212B",
      "font-size": "24",
      "font-weight": "700",
    });
    centerVal.textContent = String(total);
    svg.appendChild(centerVal);

    const centerLbl = svgEl("text", {
      x: size / 2,
      y: size / 2 + 20,
      "text-anchor": "middle",
      fill: "#64748b",
      "font-size": "11",
    });
    centerLbl.textContent = options.centerLabel || "Total";
    svg.appendChild(centerLbl);

    const legend = document.createElement("div");
    legend.className = "donut-legend";
    legend.innerHTML = filtered
      .map((d, idx) => {
        const value = Number(d.value);
        const pct = Math.round((value / total) * 100);
        const color = PALETTE[idx % PALETTE.length];
        return `
          <div class="legend-item">
            <span class="legend-label">
              <span class="legend-dot" style="background:${color};"></span>
              <span class="truncate">${global.UI.escapeHtml(d.label)}</span>
            </span>
            <span class="font-semibold" style="color:var(--text-primary);white-space:nowrap;">${value} <span class="text-muted font-medium">(${pct}%)</span></span>
          </div>
        `;
      })
      .join("");

    const wrap = document.createElement("div");
    wrap.className = "donut-layout";
    wrap.appendChild(svg);
    wrap.appendChild(legend);

    container.innerHTML = "";
    container.appendChild(wrap);
  }

  /**
   * Horizontal Progress Bars (for Contributors / Ranked Counts)
   * data: [{ label: string, value: number, sublabel?: string }]
   */
  function renderHorizontalBars(container, data, options = {}) {
    if (!container) return;
    if (!Array.isArray(data) || data.length === 0) {
      renderNoData(container, options.emptyMessage || "No contributor data yet.");
      return;
    }

    const maxVal = Math.max(...data.map((d) => Number(d.value) || 0), 1);
    const list = document.createElement("div");
    list.className = "bar-list";

    list.innerHTML = data
      .map((d, idx) => {
        const val = Number(d.value) || 0;
        const pct = Math.max(4, Math.round((val / maxVal) * 100));
        const color = options.singleColor || PALETTE[idx % PALETTE.length];
        return `
          <div>
            <div class="bar-item-header">
              <span class="font-medium truncate" style="color:var(--text-primary);">${global.UI.escapeHtml(d.label)}</span>
              <span class="text-muted font-medium" style="white-space:nowrap;">${val} ${global.UI.escapeHtml(options.unit || "")}</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill" style="width:${pct}%;background-color:${color};"></div>
            </div>
          </div>
        `;
      })
      .join("");

    container.innerHTML = "";
    container.appendChild(list);
  }

  global.Charts = {
    renderLineChart,
    renderBarChart,
    renderDonutChart,
    renderHorizontalBars,
  };
})(window);
