/* SVG chart helpers для design-lab (без зависимостей) */
window.Charts = (() => {
  let uid = 0;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const r2 = (n) => Math.round(n * 100) / 100;
  const D = (n) => String(n).replace('.', ',');

  function nice(min, max, count = 4) {
    if (min === max) { max = min + 1; }
    const span = max - min;
    const step0 = span / count;
    const mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const norm = step0 / mag;
    const step = (norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1) * mag;
    const lo = Math.floor(min / step) * step;
    const hi = Math.ceil(max / step) * step;
    const ticks = [];
    for (let v = lo; v <= hi + step / 2; v += step) ticks.push(+v.toFixed(10));
    return { min: lo, max: hi, ticks, step };
  }

  function line(o) {
    const w = o.w || 640, h = o.h || 220, p = Object.assign({ l: 44, r: 18, t: 14, b: 26 }, o.pad || {});
    const vals = o.values, n = vals.length;
    const W = w - p.l - p.r, H = h - p.t - p.b;
    const dataMin = Math.min(...vals), dataMax = Math.max(...vals);
    const nz = o.yNice !== false ? nice(o.yMin ?? dataMin, o.yMax ?? dataMax, o.ticks || 4) : { min: o.yMin ?? dataMin, max: o.yMax ?? dataMax, ticks: [] };
    const yMin = o.yMin ?? nz.min, yMax = o.yMax ?? nz.max;
    const ticks = o.ticksList || nz.ticks;
    const X = (i) => p.l + (n <= 1 ? 0 : (i / (n - 1)) * W);
    const Y = (v) => p.t + H - ((v - yMin) / (yMax - yMin || 1)) * H;
    const path = vals.map((v, i) => (i ? 'L' : 'M') + r2(X(i)) + ' ' + r2(Y(v))).join(' ');
    const baseline = p.t + H;
    const id = 'g' + (++uid);
    let out = '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="xMidYMid meet" role="img">';
    out += '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (o.color || 'var(--c-chart)') + '" stop-opacity="' + (o.areaOpacity ?? 0.22) + '"/><stop offset="1" stop-color="' + (o.color || 'var(--c-chart)') + '" stop-opacity="0"/></linearGradient></defs>';
    for (const t of ticks) {
      const y = r2(Y(t));
      out += '<line class="grid" x1="' + p.l + '" x2="' + (w - p.r) + '" y1="' + y + '" y2="' + y + '"/>';
      out += '<text class="ax ax-y" x="' + (p.l - 8) + '" y="' + (y + 3.5) + '" text-anchor="end">' + esc(o.yFmt ? o.yFmt(t) : D(r2(t))) + '</text>';
    }
    if (o.threshold) {
      const ty = r2(Y(o.threshold.value));
      out += '<line class="thr" x1="' + p.l + '" x2="' + (w - p.r) + '" y1="' + ty + '" y2="' + ty + '"/>';
      out += '<text class="ax ax-thr" x="' + (w - p.r) + '" y="' + (ty - 6) + '" text-anchor="end">' + esc(o.threshold.label || '') + '</text>';
    }
    if (o.area !== false) out += '<path d="' + path + ' L' + r2(X(n - 1)) + ' ' + baseline + ' L' + r2(X(0)) + ' ' + baseline + ' Z" fill="url(#' + id + ')"/>';
    out += '<path class="ln" d="' + path + '" fill="none" stroke="' + (o.color || 'var(--c-chart)') + '" stroke-width="' + (o.strokeWidth || 2) + '" stroke-linejoin="round" stroke-linecap="round"/>';
    if (o.markerIndex != null) {
      const mx = r2(X(o.markerIndex)), my = r2(Y(vals[o.markerIndex]));
      out += '<line class="mk" x1="' + mx + '" x2="' + mx + '" y1="' + p.t + '" y2="' + baseline + '"/>';
      out += '<circle class="mk-dot" cx="' + mx + '" cy="' + my + '" r="4.5" fill="' + (o.color || 'var(--c-chart)') + '"/>';
      if (o.markerLabel) {
        const anchor = o.markerIndex > n * 0.75 ? 'end' : 'start';
        const tx = mx + (anchor === 'end' ? -8 : 8);
        out += '<text class="ax ax-mk" x="' + tx + '" y="' + (p.t + 12) + '" text-anchor="' + anchor + '">' + esc(o.markerLabel) + '</text>';
      }
    }
    if (o.lastDot) {
      const lx = r2(X(n - 1)), ly = r2(Y(vals[n - 1]));
      out += '<circle cx="' + lx + '" cy="' + ly + '" r="3.5" fill="' + (o.color || 'var(--c-chart)') + '"/>';
      if (o.lastLabel) out += '<text class="ax ax-last" x="' + (lx - 6) + '" y="' + (ly - 8) + '" text-anchor="end">' + esc(o.lastLabel) + '</text>';
    }
    const step = o.xEvery || 1;
    const labels = o.labels || [];
    for (let i = 0; i < n; i++) {
      if (i % step !== 0 && i !== n - 1) continue;
      if (labels[i] === undefined) continue;
      out += '<text class="ax ax-x" x="' + r2(X(i)) + '" y="' + (h - 8) + '" text-anchor="middle">' + esc(labels[i]) + '</text>';
    }
    return out + '</svg>';
  }

  function barsV(o) {
    const w = o.w || 600, h = o.h || 220, p = Object.assign({ l: 40, r: 12, t: 18, b: 30 }, o.pad || {});
    const rows = o.rows, n = rows.length;
    const W = w - p.l - p.r, H = h - p.t - p.b;
    const maxV = o.max ?? Math.max(...rows.map(r => r.value));
    const nz = nice(0, maxV, o.ticks || 4);
    const yMax = o.yMax ?? nz.max;
    const Y = (v) => p.t + H - (v / yMax) * H;
    const slot = W / n, bw = Math.min(o.barWidth || 26, slot * 0.56);
    let out = '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="xMidYMid meet" role="img">';
    for (const t of nz.ticks) {
      const y = r2(Y(t));
      out += '<line class="grid" x1="' + p.l + '" x2="' + (w - p.r) + '" y1="' + y + '" y2="' + y + '"/>';
      out += '<text class="ax ax-y" x="' + (p.l - 8) + '" y="' + (y + 3.5) + '" text-anchor="end">' + esc(o.yFmt ? o.yFmt(t) : D(t)) + '</text>';
    }
    if (o.target) {
      const ty = r2(Y(o.target.value));
      out += '<line class="thr" x1="' + p.l + '" x2="' + (w - p.r) + '" y1="' + ty + '" y2="' + ty + '"/>';
      if (o.target.label) out += '<text class="ax ax-thr" x="' + (w - p.r) + '" y="' + (ty - 6) + '" text-anchor="end">' + esc(o.target.label) + '</text>';
    }
    rows.forEach((row, i) => {
      const cx = p.l + slot * (i + 0.5);
      const y = r2(Y(row.value)), bh = Math.max(2, p.t + H - y);
      const color = row.color || o.color || 'var(--c-chart)';
      out += '<rect x="' + r2(cx - bw / 2) + '" y="' + y + '" width="' + r2(bw) + '" height="' + r2(bh) + '" rx="' + (o.rx ?? 3) + '" fill="' + color + '"' + (row.opacity ? ' opacity="' + row.opacity + '"' : '') + '><title>' + esc(row.label + ': ' + (o.valFmt ? o.valFmt(row.value) : D(row.value))) + '</title></rect>';
      if (o.valueLabels !== false) out += '<text class="ax ax-val" x="' + r2(cx) + '" y="' + (y - 6) + '" text-anchor="middle">' + esc(o.valFmt ? o.valFmt(row.value) : D(row.value)) + '</text>';
      out += '<text class="ax ax-x" x="' + r2(cx) + '" y="' + (h - 9) + '" text-anchor="middle">' + esc(row.label) + '</text>';
    });
    return out + '</svg>';
  }

  function barsH(o) {
    const w = o.w || 520, h = o.h || 200;
    const rows = o.rows, n = rows.length;
    const lw = o.labelW || 86, vw = o.valueW || 56, top = 6;
    const rowH = (h - top * 2) / n, bh = Math.min(o.barH || 12, rowH * 0.5);
    const maxV = o.max ?? Math.max(...rows.map(r => r.value));
    const W = w - lw - vw - 8;
    let out = '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="xMidYMid meet" role="img">';
    rows.forEach((row, i) => {
      const cy = top + rowH * (i + 0.5);
      const y = cy - bh / 2;
      const bw = Math.max(2, (row.value / maxV) * W);
      out += '<text class="ax ax-lab" x="0" y="' + r2(cy + 3.5) + '">' + esc(row.label) + '</text>';
      out += '<rect class="trk" x="' + lw + '" y="' + r2(y) + '" width="' + W + '" height="' + bh + '" rx="' + bh / 2 + '"/>';
      out += '<rect x="' + lw + '" y="' + r2(y) + '" width="' + r2(bw) + '" height="' + bh + '" rx="' + bh / 2 + '" fill="' + (row.color || o.color || 'var(--c-chart)') + '"><title>' + esc(row.label + ': ' + (o.valFmt ? o.valFmt(row.value) : D(row.value))) + '</title></rect>';
      out += '<text class="ax ax-val" x="' + (w - 2) + '" y="' + r2(cy + 3.5) + '" text-anchor="end">' + esc(o.valFmt ? o.valFmt(row.value) : D(row.value)) + '</text>';
    });
    return out + '</svg>';
  }

  function donut(o) {
    const size = o.size || 150, th = o.thickness || 16, r = (size - th) / 2, c = 2 * Math.PI * r;
    const segs = o.segments, total = segs.reduce((s, x) => s + x.value, 0) || 1;
    let off = 0;
    let out = '<svg class="chart donut" viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '" role="img">';
    out += '<g transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')">';
    out += '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="var(--c-track)" stroke-width="' + th + '"/>';
    segs.forEach((s) => {
      const len = (s.value / total) * c;
      out += '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + s.color + '" stroke-width="' + th + '" stroke-dasharray="' + r2(Math.max(0, len - 1.5)) + ' ' + r2(c - Math.max(0, len - 1.5)) + '" stroke-dashoffset="' + r2(-off) + '"><title>' + esc(s.label + ': ' + Math.round(s.value / total * 1000) / 10 + '%') + '</title></circle>';
      off += len;
    });
    out += '</g>';
    if (o.center) {
      out += '<text class="dn-v" x="' + size / 2 + '" y="' + (size / 2 + 2) + '" text-anchor="middle">' + esc(o.center.value) + '</text>';
      if (o.center.label) out += '<text class="dn-l" x="' + size / 2 + '" y="' + (size / 2 + 18) + '" text-anchor="middle">' + esc(o.center.label) + '</text>';
    }
    return out + '</svg>';
  }

  function gauge(o) {
    const size = o.size || 160, th = o.thickness || 10, cx = size / 2, cy = size / 2 + (o.dy ?? 6);
    const r = (size - th) / 2 - 4;
    const a0 = 210, a1 = -30;
    const pt = (ang) => { const a = ang * Math.PI / 180; return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; };
    const frac = Math.max(0, Math.min(1, (o.value - (o.min ?? 0)) / ((o.max ?? 100) - (o.min ?? 0))));
    const aV = a0 + (a1 - a0) * frac;
    const arc = (s, e) => { const [x1, y1] = pt(s), [x2, y2] = pt(e); const large = Math.abs(e - s) > 180 ? 1 : 0; return 'M' + r2(x1) + ' ' + r2(y1) + ' A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + r2(x2) + ' ' + r2(y2); };
    let out = '<svg class="chart gauge" viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '" role="img">';
    if (o.band) {
      const b0 = a0 + (a1 - a0) * ((o.band[0] - (o.min ?? 0)) / ((o.max ?? 100) - (o.min ?? 0)));
      const b1 = a0 + (a1 - a0) * ((o.band[1] - (o.min ?? 0)) / ((o.max ?? 100) - (o.min ?? 0)));
      out += '<path d="' + arc(b0, b1) + '" fill="none" stroke="var(--c-band)" stroke-width="' + (th + 4) + '" stroke-linecap="butt"/>';
    }
    out += '<path d="' + arc(a0, a1) + '" fill="none" stroke="var(--c-track)" stroke-width="' + th + '" stroke-linecap="round"/>';
    out += '<path d="' + arc(a0, aV) + '" fill="none" stroke="' + (o.color || 'var(--c-chart)') + '" stroke-width="' + th + '" stroke-linecap="round"/>';
    if (o.center) {
      out += '<text class="gg-v" x="' + cx + '" y="' + (cy + (o.valueDy ?? 2)) + '" text-anchor="middle">' + esc(o.center.value) + '</text>';
      if (o.center.unit) out += '<text class="gg-u" x="' + cx + '" y="' + (cy + 18) + '" text-anchor="middle">' + esc(o.center.unit) + '</text>';
    }
    if (o.label) out += '<text class="gg-l" x="' + cx + '" y="' + (size - 6) + '" text-anchor="middle">' + esc(o.label) + '</text>';
    return out + '</svg>';
  }

  function heat(o) {
    /* rows: [{label, cells:[{value, title, color?}]}] — HTML grid */
    const min = o.min, max = o.max;
    const t = (v) => Math.max(0, Math.min(1, (v - min) / (max - min)));
    let out = '<div class="heat" style="grid-template-columns: ' + (o.labelW || 74) + 'px repeat(' + o.cols + ', 1fr)">';
    if (o.colLabels) {
      out += '<span></span>';
      for (const c of o.colLabels) out += '<span class="heat-col">' + c + '</span>';
    }
    for (const row of o.rows) {
      out += '<span class="heat-row">' + row.label + '</span>';
      for (const c of row.cells) out += '<span class="heat-cell" style="--t:' + t(c.value).toFixed(3) + '" title="' + (c.title || '') + '"><i>' + (c.value ?? '') + '</i></span>';
    }
    return out + '</div>';
  }


  function barsPair(o) {
    const w = o.w || 600, h = o.h || 200, p = Object.assign({ l: 40, r: 12, t: 20, b: 28 }, o.pad || {});
    const rows = o.rows, n = rows.length;
    const W = w - p.l - p.r, H = h - p.t - p.b;
    const maxV = o.max ?? Math.max(...rows.flatMap((r) => [r.a, r.b]));
    const nz = nice(0, maxV, o.ticks || 4);
    const yMax = o.yMax ?? nz.max;
    const Y = (v) => p.t + H - (v / yMax) * H;
    const slot = W / n, bw = Math.min(o.barWidth || 16, slot * 0.28), gap = Math.min(4, slot * 0.06);
    let out = '<svg class="chart" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="xMidYMid meet" role="img">';
    for (const t of nz.ticks) {
      const y = r2(Y(t));
      out += '<line class="grid" x1="' + p.l + '" x2="' + (w - p.r) + '" y1="' + y + '" y2="' + y + '"/>';
      out += '<text class="ax ax-y" x="' + (p.l - 8) + '" y="' + (y + 3.5) + '" text-anchor="end">' + esc(o.yFmt ? o.yFmt(t) : D(t)) + '</text>';
    }
    rows.forEach((row, i) => {
      const cx = p.l + slot * (i + 0.5);
      const xa = cx - bw - gap / 2, xb = cx + gap / 2;
      const ya = r2(Y(row.a)), yb = r2(Y(row.b));
      const vf = (v) => (o.valFmt ? o.valFmt(v) : D(v));
      out += '<rect x="' + r2(xa) + '" y="' + ya + '" width="' + r2(bw) + '" height="' + r2(p.t + H - ya) + '" rx="2" fill="' + (o.colorA || 'var(--accent)') + '"><title>' + esc((o.labelA || 'факт') + ': ' + vf(row.a)) + '</title></rect>';
      out += '<rect x="' + r2(xb) + '" y="' + yb + '" width="' + r2(bw) + '" height="' + r2(p.t + H - yb) + '" rx="2" fill="' + (o.colorB || 'var(--c-unalloc)') + '"><title>' + esc((o.labelB || 'план') + ': ' + vf(row.b)) + '</title></rect>';
      if (o.comboLabels) out += '<text class="ax ax-val" x="' + r2(cx) + '" y="' + r2(Math.min(ya, yb) - 6) + '" text-anchor="middle">' + esc(vf(row.a) + ' / ' + vf(row.b)) + '</text>';
      else if (o.valueLabels !== false) out += '<text class="ax ax-val" x="' + r2(cx) + '" y="' + r2(Math.min(ya, yb) - 6) + '" text-anchor="middle">' + esc(vf(row.a)) + '</text>';
      if (o.planLabels) out += '<text class="ax" x="' + r2(xb) + '" y="' + r2(Math.max(ya, yb) - 6) + '" text-anchor="middle" style="fill:var(--c-axis)">' + esc(vf(row.b)) + '</text>';
      out += '<text class="ax ax-x" x="' + r2(cx) + '" y="' + (h - 9) + '" text-anchor="middle">' + esc(row.label) + '</text>';
    });
    return out + '</svg>';
  }

  return { line, barsV, barsH, barsPair, donut, gauge, heat, nice };
})();
