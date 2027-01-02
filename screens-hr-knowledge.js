/* HR · Онтология (слои, radial 2D/3D, рост/пауза) и Память (лента + 2D/3D дерево) — cortex-work */
(function () {
  const H = window.HR_DATA, O = window.HR_ONTO, M = window.HR_MEMORY, W = window.W, ic = window.ic, C = window.Charts, esc = W.esc;
  const st = () => window.ST.hr;
  const F0 = (v) => String(Math.round(v));
  const LAYER_COLORS = { base: '#8A93A3', org: '#5b9dff', cand: '#38c98f', funnel: '#22d3ee', interview: '#f2a93b', offer: '#e879f9', market: '#a78bfa', analytics: '#ef5350', asu: '#c4b5fd', process: '#ff8a4c' };
  const LAYER_SHORT = { base: 'Стандарты', org: 'Организация', cand: 'Кандидаты', funnel: 'Воронка', interview: 'Интервью', offer: 'Оффер', market: 'Рынок', analytics: 'Метрики', asu: 'ИИ · АСУ', process: 'Процессы' };
  const layerById = (id) => O.layers.find((l) => l.id === id);
  const layerLabel = (id) => (layerById(id) || {}).label || id;
  const clsById = Object.fromEntries(O.classes.map((c) => [c.id, c]));
  const clsName = (id) => (clsById[id] || {}).name || id;
  const fmtN = (n) => Number(n).toLocaleString('ru-RU');
  const isSem = (kind) => kind !== 'событие';
  const hashStr = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) & 0xffffff; return h; };
  const now = () => (window.performance && performance.now ? performance.now() : Date.now());

  /* камеры и анимация (живут между перерисовками) */
  const VIEW = {
    onto: { yaw: 0.62, pitch: 0.42, zoom: 1 },
    onto2d: { panX: 0, panY: 0 },
    mem: { yaw: 0.62, pitch: 0.3, zoom3: 1, zoom2: 1, panX: 0, panY: 0 }
  };
  const ANIM = {
    onto: { playing: false, k: Infinity, t0: 0, dur: 2600, total: 101, finished: false },
    mem: { playing: false, k: Infinity, t0: 0, dur: 2800, total: 1086, finished: false }
  };
  window.HR_VIEW_RESET = function (what) {
    if (what === 'onto') { VIEW.onto = { yaw: 0.62, pitch: 0.42, zoom: 1 }; VIEW.onto2d = { panX: 0, panY: 0 }; ANIM.onto = { playing: false, k: Infinity, t0: 0, dur: 2600, total: 101, finished: false }; }
    if (what === 'mem') { VIEW.mem = { yaw: 0.62, pitch: 0.3, zoom3: 1, zoom2: 1, panX: 0, panY: 0 }; ANIM.mem = { playing: false, k: Infinity, t0: 0, dur: 2800, total: 1086, finished: false }; }
  };
  window.HR_PLAY_TOGGLE = function (what) {
    const a = ANIM[what];
    if (a.playing) { a.playing = false; return; }
    let total = a.total;
    if (what === 'onto') { const T = buildOntoCloud(); total = T.order.length; }
    else total = M.nodes.length;
    if (!isFinite(a.k) || a.k >= total) a.k = 0;
    a.total = total;
    a.playing = true;
    a.t0 = now() - (a.k / Math.max(1, total)) * a.dur;
  };
  function advanceAnim(a) {
    if (!a.playing) return;
    const k = Math.floor(((now() - a.t0) / a.dur) * a.total);
    if (k >= a.total) { a.k = Infinity; a.playing = false; a.finished = true; }
    else a.k = Math.max(0, k);
  }

  const TABS = (active) => W.tabs([
    { label: 'Обзор', nav: 'overview', on: active === 'overview' },
    { label: 'Воронка', nav: 'funnel', on: active === 'funnel' },
    { label: 'Кандидаты', c: H.candidates.length, nav: 'candidates', on: active === 'candidates' },
    { label: 'Вакансии', c: H.vacancies.length, nav: 'vacancies', on: active === 'vacancies' },
    { label: 'Интервью', c: H.interviews.length, nav: 'interviews', on: active === 'interviews' },
    { label: 'Онтология', nav: 'ontology', on: active === 'ontology' },
    { label: 'Память', nav: 'memory', on: active === 'memory' }
  ], 'hr', '<span class="dot"></span> обновлено 14:32');

  /* унифицированная панель графов */
  const gseg = (active, path, opts) => '<span class="cw-gseg">' + opts.map((o) => '<button class="cw-gbtn' + (active === o ? ' on' : '') + '" data-set="' + path + '=' + o + '">' + o + '</button>').join('') + '</span>';
  const gbtn = (label, attrs, on) => '<button class="cw-gbtn' + (on ? ' on' : '') + '" ' + attrs + '>' + label + '</button>';
  function gbarOnto() {
    const mode = st().ontoMode || '2D';
    const playing = ANIM.onto.playing, labelsAll = !!st().ontoLabelsAll, spin = st().ontoSpin !== false;
    return '<div class="cw-gbar">' + gseg(mode, 'hr.ontoMode', ['2D', '3D', 'Цепочка']) +
      (mode !== 'Цепочка'
        ? gbtn(playing ? '⏸ пауза' : '▶ рост', 'data-act="ontoPlay" title="Вырастить граф по шагам"', playing) +
          gbtn('подписи', 'data-act="ontoLabels" title="Подписи: ' + (labelsAll ? 'все' : 'при наведении') + '"', labelsAll) +
          (mode === '3D' ? gbtn('вращение', 'data-act="ontoSpin" title="Авто-вращение: ' + (spin ? 'вкл' : 'выкл') + '"', spin) : '') +
          gbtn('сброс', 'data-act="ontoReset" title="Сбросить вид"') +
          '<span class="hint">тяните — ' + (mode === '3D' ? 'поворот' : 'сдвиг') + ' · колесо — масштаб · клик — класс</span>'
        : '<span class="hint">7 шагов найма · клик по полосе — фильтр графа</span>') + '</div>';
  }
  function gbarMem() {
    const mm = st().memMode || '2D';
    const playing = ANIM.mem.playing, labelsAll = !!st().memLabelsAll, spin = st().memSpin !== false;
    return '<div class="cw-gbar">' + gseg(mm, 'hr.memMode', ['2D', '3D']) +
      gbtn(playing ? '⏸ пауза' : '▶ рост', 'data-act="memPlay" title="Проиграть рост графа по шагам"', playing) +
      gbtn('подписи', 'data-act="memLabels" title="Подписи: ' + (labelsAll ? 'все' : 'при наведении') + '"', labelsAll) +
      (mm === '3D' ? gbtn('вращение', 'data-act="memSpin" title="Авто-вращение: ' + (spin ? 'вкл' : 'выкл') + '"', spin) : '') +
      gbtn('сброс', 'data-act="memReset" title="Сбросить вид"') +
      '<span class="hint">тяните — ' + (mm === '3D' ? 'поворот' : 'сдвиг') + ' · колесо — масштаб · клик — запись</span></div>';
  }

  /* ============================================================
     ОНТОЛОГИЯ · radial-дерево (BFS от «Вакансии»), 2D/3D на canvas
     ============================================================ */
  /* облако онтологии: force-directed раскладка в 3D (детерминированная) */
  let ontoCloud = null;
  function buildOntoCloud() {
    if (ontoCloud) return ontoCloud;
    const ids = O.classes.map((c) => c.id);
    const idx = {}; ids.forEach((id, i) => { idx[id] = i; });
    const n = ids.length;
    const deg = {}; ids.forEach((id) => { deg[id] = 0; });
    const edges = [];
    O.relations.forEach((r0) => {
      const a = idx[r0.s], b = idx[r0.t];
      if (a === undefined || b === undefined) return;
      deg[r0.s]++; deg[r0.t]++; edges.push([a, b]);
    });
    let seed = 987654321;
    const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const P = ids.map((id, i) => {
      const a = i * 2.399963;
      const r = 210 + (i % 9) * 18;
      return { x: Math.cos(a) * r, y: Math.sin(a) * r, z: (rnd() - 0.5) * 260, vx: 0, vy: 0, vz: 0 };
    });
    const REP = 260000, SPRING = 0.035, LEN = 170, GRAV = 0.0008, DAMP = 0.82;
    for (let it = 0; it < 520; it++) {
      for (let i = 0; i < n; i++) {
        const a = P[i];
        for (let j = i + 1; j < n; j++) {
          const b = P[j];
          let dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
          let d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < 1) { d2 = 1; dx = 0.6; dy = 0.6; dz = 0.3; }
          const f = REP / (d2 + 900);
          a.vx += dx * f; a.vy += dy * f; a.vz += dz * f;
          b.vx -= dx * f; b.vy -= dy * f; b.vz -= dz * f;
        }
      }
      for (let e = 0; e < edges.length; e++) {
        const a = P[edges[e][0]], b = P[edges[e][1]];
        const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
        const f = (d - LEN) * SPRING / d;
        a.vx += dx * f; a.vy += dy * f; a.vz += dz * f;
        b.vx -= dx * f; b.vy -= dy * f; b.vz -= dz * f;
      }
      for (let i = 0; i < n; i++) {
        const a = P[i];
        a.vx -= a.x * GRAV; a.vy -= a.y * GRAV; a.vz -= a.z * GRAV;
        a.vx *= DAMP; a.vy *= DAMP; a.vz *= DAMP;
        a.x += a.vx; a.y += a.vy; a.z += a.vz;
      }
    }
    const radii = P.map((q) => Math.sqrt(q.x * q.x + q.y * q.y + q.z * q.z)).sort((a, b) => a - b);
    const p90 = radii[Math.floor(radii.length * 0.92)] || 1;
    const maxR = p90 * 1.12;
    const pos = {};
    ids.forEach((id, i) => {
      const q = P[i];
      const rr0 = Math.sqrt(q.x * q.x + q.y * q.y + q.z * q.z) || 1;
      const sc = rr0 > maxR ? maxR / rr0 : 1 / maxR;
      const x = q.x * sc, y = q.y * sc, z = q.z * sc;
      pos[id] = { x: x, y: y, z: z, r: Math.sqrt(x * x + y * y + z * z) };
    });
    const order = ids.slice().sort((a, b) => pos[a].r - pos[b].r);
    const seq = {}; order.forEach((id, i) => { seq[id] = i; });
    const hub = ids.slice().sort((a, b) => deg[b] - deg[a]).slice(0, 12);
    ontoCloud = { pos, root: 'vacancy', maxR: maxR, order, seq, deg, hub, hubSet: new Set(hub), ids };
    return ontoCloud;
  }
  function rot3(x, y, z, yaw, pitch) {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const x1 = x * cy - z * sy;
    const z1 = x * sy + z * cy;
    const y2 = y * cp - z1 * sp;
    const z2 = y * sp + z1 * cp;
    return [x1, y2, z2];
  }
  function cssColors() {
    const el = document.querySelector('.cw'); const cs = el ? getComputedStyle(el) : null;
    const g = (n, def) => { const x = cs ? cs.getPropertyValue(n).trim() : ''; return x || def; };
    return { ink: g('--ink', '#17171C'), line: g('--line2', '#DCDCE2'), accent: g('--accent', '#FF5A1F'), muted: g('--muted', '#6C6C78'), surface: g('--surface', '#FFFFFF'), dim: g('--dim', '#A1A1AC') };
  }
  function canvasLabel(ctx, text, x, y, bg, border, ink) {
    ctx.font = '600 10px Onest, system-ui, sans-serif';
    const tw = ctx.measureText(text).width;
    const bx = Math.max(6, x - tw / 2 - 7), by = y;
    ctx.fillStyle = bg; ctx.strokeStyle = border; ctx.lineWidth = 1;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, tw + 14, 19, 6); else ctx.rect(bx, by, tw + 14, 19);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + 7, by + 10);
  }

  function drawOntoGraph(cv) {
    if (!cv) cv = document.getElementById('ontoGraph'); if (!cv) return;
    const cw = cv.clientWidth || 720, ch = cv.clientHeight || 470;
    const dpr = window.devicePixelRatio || 1;
    if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
    const ctx = cv.getContext('2d'); if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    const col = cssColors();
    const mode = st().ontoMode === '3D' ? '3D' : '2D';
    const layerF = st().ontoLayer || 'all';
    const labelsAll = !!st().ontoLabelsAll;
    const sel = O.classes.find((c) => c.name === st().ontoSel);
    const selId = sel ? sel.id : '';
    const near = new Set();
    if (sel) O.relations.forEach((r0) => { if (r0.s === sel.id) near.add(r0.t); if (r0.t === sel.id) near.add(r0.s); });
    const T = buildOntoCloud();
    const reveal = isFinite(ANIM.onto.k) ? ANIM.onto.k : Infinity;
    const vis = (id) => reveal === Infinity || (T.seq[id] || 0) < reveal;
    const fit = mode === '3D'
      ? (Math.min(cw, ch) * 0.44 / (T.maxR || 1)) * VIEW.onto.zoom
      : (Math.min(cw, ch) * 0.46 / (T.maxR || 1)) * VIEW.onto.zoom;
    const project = (id) => {
      const p = T.pos[id]; if (!p) return null;
      if (mode === '2D') return { x: cw / 2 + p.x * fit + VIEW.onto2d.panX, y: ch / 2 + p.z * fit + VIEW.onto2d.panY, z: 0, k: 1 };
      const r = rot3(p.x, p.y, p.z, VIEW.onto.yaw, VIEW.onto.pitch);
      const k = 1 - r[2] * 0.14;
      return { x: cw / 2 + r[0] * fit * k, y: ch / 2 + r[1] * fit * k, z: r[2], k };
    };
    const proj = {};
    T.ids.forEach((id) => { proj[id] = project(id); });
    /* рёбра */
    O.relations.forEach((r0, i) => {
      if (!vis(r0.s) || !vis(r0.t)) return;
      const a = proj[r0.s], b = proj[r0.t]; if (!a || !b) return;
      const touches = sel && (r0.s === sel.id || r0.t === sel.id);
      const dim = layerF !== 'all' && (clsById[r0.s] || {}).layer !== layerF && (clsById[r0.t] || {}).layer !== layerF;
      const isTree = false;
      ctx.strokeStyle = touches ? col.accent : col.muted;
      ctx.lineWidth = touches ? 1.4 : (isTree ? 1 : 0.8);
      ctx.globalAlpha = touches ? 0.95 : (dim ? 0.05 : (isTree ? 0.42 : 0.3));
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    });
    ctx.globalAlpha = 1;
    /* узлы */
    const items = O.classes.filter((c) => vis(c.id)).map((c) => ({ c, q: proj[c.id] })).sort((a, b) => (mode === '3D' ? b.q.z - a.q.z : 0));
    items.forEach((it) => {
      const c = it.c, q = it.q; if (!q) return;
      const isSel = c.id === selId; const isNear = near.has(c.id);
      const dim = layerF !== 'all' && c.layer !== layerF && !isSel && !isNear;
      const baseR = 2.7 + Math.min(4.6, (T.deg[c.id] || 1) * 0.42);
      const rr = mode === '3D' ? Math.max(1.8, baseR * q.k * (0.9 + (VIEW.onto.zoom - 0.7) * 0.3)) : Math.max(2.2, baseR * (0.55 + VIEW.onto.zoom * 0.45));
      ctx.globalAlpha = dim ? 0.16 : 1;
      ctx.beginPath(); ctx.arc(q.x, q.y, isSel ? rr + 2 : rr, 0, Math.PI * 2);
      ctx.fillStyle = isSel ? col.accent : (LAYER_COLORS[c.layer] || '#8A93A3'); ctx.fill();
      if (isSel || isNear) { ctx.strokeStyle = isSel ? col.accent : col.ink; ctx.lineWidth = isSel ? 1.6 : 0.7; ctx.stroke(); }
      if (cv.__hover === c.id) { ctx.strokeStyle = col.accent; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(q.x, q.y, rr + 3.4, 0, Math.PI * 2); ctx.stroke(); }
    });
    ctx.globalAlpha = 1;
    /* подписи */
    if (!labelsAll) {
      ctx.font = '500 9px Onest, system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      items.forEach((it) => {
        if (!it.q || !T.hubSet.has(it.c.id)) return;
        const dim = layerF !== 'all' && it.c.layer !== layerF;
        ctx.globalAlpha = dim ? 0.15 : 0.8;
        ctx.lineWidth = 2.4; ctx.strokeStyle = col.surface; ctx.lineJoin = 'round';
        const txt = it.c.name.length > 20 ? it.c.name.slice(0, 19) + '…' : it.c.name;
        ctx.strokeText(txt, it.q.x, it.q.y - 9); ctx.fillStyle = col.muted; ctx.fillText(txt, it.q.x, it.q.y - 9);
      });
      ctx.globalAlpha = 1;
    }
    if (labelsAll) {
      ctx.font = '500 8px Onest, system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      items.forEach((it) => {
        if (!it.q) return;
        const dim = layerF !== 'all' && it.c.layer !== layerF;
        ctx.globalAlpha = dim ? 0.2 : 0.92;
        ctx.lineWidth = 2.4; ctx.strokeStyle = col.surface; ctx.lineJoin = 'round';
        const txt = it.c.name.length > 18 ? it.c.name.slice(0, 17) + '…' : it.c.name;
        ctx.strokeText(txt, it.q.x, it.q.y - 9); ctx.fillStyle = col.muted; ctx.fillText(txt, it.q.x, it.q.y - 9);
      });
      ctx.globalAlpha = 1;
    }
    items.forEach((it) => {
      const c = it.c; const q = it.q;
      if (!q) return;
      if (!(cv.__hover === c.id || (sel && c.id === selId))) return;
      const txt = c.name.length > 32 ? c.name.slice(0, 31) + '…' : c.name;
      canvasLabel(ctx, txt, q.x, q.y + 11, col.surface, col.accent, col.ink);
    });
    /* точки для кликов */
    cv.__pts = items.filter((it) => it.q).map((it) => ({ id: it.c.id, name: it.c.name, x: it.q.x, y: it.q.y }));
    if (!cv.__bound) {
      cv.__bound = true;
      cv.style.touchAction = 'none';
      const hit = (ev) => {
        const r0 = cv.getBoundingClientRect();
        const x = ev.clientX - r0.left, y = ev.clientY - r0.top;
        let best = null, bd = 144;
        (cv.__pts || []).forEach((p) => { const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (d < bd) { bd = d; best = p; } });
        return best;
      };
      cv.addEventListener('pointerdown', (ev) => { cv.__drag = { x: ev.clientX, y: ev.clientY, moved: false }; try { cv.setPointerCapture(ev.pointerId); } catch (e) {} cv.style.cursor = 'grabbing'; });
      cv.addEventListener('pointermove', (ev) => {
        const d = cv.__drag;
        if (d) {
          const dx = ev.clientX - d.x, dy = ev.clientY - d.y;
          if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
          if ((st().ontoMode === '3D')) {
            VIEW.onto.yaw += dx * 0.008;
            VIEW.onto.pitch = Math.max(-0.25, Math.min(1.15, VIEW.onto.pitch + dy * 0.005));
          } else { VIEW.onto2d.panX += dx; VIEW.onto2d.panY += dy; }
          d.x = ev.clientX; d.y = ev.clientY;
          drawOntoGraph(cv);
        } else {
          const h = hit(ev); const id = h ? h.id : null;
          if (id !== cv.__hover) { cv.__hover = id; cv.style.cursor = id ? 'pointer' : 'grab'; drawOntoGraph(cv); }
        }
      });
      cv.addEventListener('pointerup', (ev) => {
        const d = cv.__drag; cv.__drag = null; cv.style.cursor = 'grab';
        if (d && !d.moved) {
          const h = hit(ev);
          if (h) { window.ST.hr.ontoSel = h.name; window.ST.modal = { key: 'ontoClass', ds: { id: h.id } }; if (window.APP_RERENDER) window.APP_RERENDER(); }
        }
      });
      cv.addEventListener('pointerleave', () => { if (cv.__hover) { cv.__hover = null; drawOntoGraph(cv); } });
      cv.addEventListener('wheel', (ev) => {
        ev.preventDefault();
        VIEW.onto.zoom = Math.max(0.5, Math.min(3, VIEW.onto.zoom * (ev.deltaY < 0 ? 1.09 : 0.92)));
        drawOntoGraph(cv);
      }, { passive: false });
    }
    if (!cv.__loop) {
      cv.__loop = true;
      let last = 0;
      const loop = (ts) => {
        if (!document.body.contains(cv)) return;
        if (ts - last > 32) {
          last = ts;
          const m3 = st().ontoMode === '3D';
          if (m3 && st().ontoSpin !== false && !cv.__drag) VIEW.onto.yaw += 0.0032;
          advanceAnim(ANIM.onto);
          const active = (m3 && st().ontoSpin !== false && !cv.__drag) || ANIM.onto.playing || ANIM.onto.k !== Infinity;
          if (active) drawOntoGraph(cv);
          if (ANIM.onto.finished) { ANIM.onto.finished = false; setTimeout(() => { if (window.APP_RERENDER) window.APP_RERENDER(); }, 0); return; }
        }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  }

  function layerLegend() {
    const layerF = st().ontoLayer || 'all';
    return O.layers.map((l) => {
      const n = O.classes.filter((c) => c.layer === l.id).length;
      return '<div class="cw-lrow click' + (layerF === l.id ? ' sel' : '') + '" data-act="ontoLayerPick" data-v="' + l.id + '"><span class="nm"><i class="cdot" style="background:' + (LAYER_COLORS[l.id] || '#8A93A3') + '"></i>' + esc(l.label) + '</span><span class="gap"></span><span class="vl"><b>' + n + '</b></span></div>';
    }).join('');
  }
  function ontoSelCard() {
    const sel = O.classes.find((c) => c.name === st().ontoSel);
    if (!sel) return '<div class="cw-note" style="padding:6px 0">Кликните узел в графе (2D или 3D) или полосу — покажем класс: полоса, свойства, связи и записи памяти.</div>';
    const l = layerById(sel.layer);
    const mem = M.nodes.filter((n) => (n.links || []).indexOf(sel.id) >= 0).length;
    return '<div class="cw-memcard"><div class="cw-memhead"><span class="cw-badge">' + esc(sel.kind) + '</span><span class="cw-mbadge" style="color:' + (LAYER_COLORS[sel.layer] || 'var(--muted)') + '">' + esc(l ? l.label : sel.layer) + '</span></div><b class="cw-mtitle">' + esc(sel.name) + '</b><div class="cw-mnote">' + esc(sel.desc) + '</div><div class="cw-fields"><div><span>Экземпляров</span><b>' + sel.n + '</b></div><div><span>Записей памяти</span><b>' + mem + '</b></div></div>' + ((sel.props || []).length ? '<div class="cw-note">Свойства: ' + esc(sel.props.map((p) => p.id + ': ' + p.type).join(', ')) + '</div>' : '') + '<div class="acts"><button class="cw-btn sm" data-modal="ontoClass" data-id="' + sel.id + '">Карточка</button><button class="cw-btn sm" data-act="gotoMemory">В память</button></div></div>';
  }

  function chainView() {
    const steps = [
      ['Источники', '5 каналов', 'hh · сайт · реферал', 'source'],
      ['Отклик', '312', '100%', 'application'],
      ['Скрининг', '148', '47%', 'screening'],
      ['Интервью', '64', '43%', 'interview'],
      ['Финал', '27', '42%', 'decision'],
      ['Оффер', '11', '41%', 'offer'],
      ['Выход', '8', '73%', 'hire']
    ];
    const stepsHtml = steps.map((s) => '<div class="cw-step"><span class="sl">' + s[0] + '</span><b>' + s[1] + '</b><span class="ss">' + s[2] + '</span><span class="sc">' + s[3] + '</span></div>').join('<span class="cw-arrow">→</span>');
    const layersHtml = O.layers.map((l) => {
      const items = O.classes.filter((c) => c.layer === l.id);
      return '<div class="cw-lrow click" data-set="hr.ontoLayer=' + l.id + '"><span class="nm"><i class="cdot" style="background:' + (LAYER_COLORS[l.id] || '#8A93A3') + '"></i>' + esc(l.label) + '</span><span class="gap"></span><span class="vl"><b>' + items.length + '</b> кл.</span><span class="sub" style="max-width:200px">' + esc(items.slice(0, 4).map((c) => c.name).join(', ')) + '</span></div>';
    }).join('');
    const shacl = [
      ['CandidateShape', 'name, stage ∈ 5, score 0–100, source, risk'],
      ['VacancyShape', 'title, dept, daysOpen ≥ 0, priority ∈ 3'],
      ['InterviewShape', 'candidate, date, status ∈ 3, score 0–100'],
      ['SourceShape', 'name, count ≥ 0, hired ≥ 0'],
      ['MemoryRecordShape', 'kind ∈ {семантическая, эпизодическая}, at, src']
    ].map((x) => '<div class="cw-lrow col"><div class="top"><span class="nm">' + x[0] + '</span><span class="gap"></span><span class="cw-badge ok">✓</span></div><div class="sub" style="white-space:normal">' + esc(x[1]) + '</div></div>').join('');
    const stdTiles = '<div class="cw-stdlist">' + O.standards.map((s) => '<div class="cw-stdrow" title="' + esc(s.what) + '"><b>' + esc(s.id) + '</b><span>' + esc(s.what) + '</span></div>').join('') + '</div>';
    return { stepsHtml, layersHtml, shacl, stdTiles };
  }

  function ontology() {
    const layerF = st().ontoLayer || 'all';
    const mode = st().ontoMode || '2D';
    const sel = st().ontoSel || '';
    const v = O.validation || {};
    const chain = chainView();
    let body = '';
    if (mode !== 'Цепочка') {
      const sub = mode === '3D' ? O.classes.length + ' классов · ' + O.layers.length + ' полос · radial 3D' : O.classes.length + ' классов · ' + O.relations.length + ' связей · слои по цвету';
      body = `
      <div class="cw-grid">
        <div class="s8 cw-col">
          ${W.w('Граф классов · ' + mode, `${gbarOnto()}<canvas id="ontoGraph" class="cw-ontocv"></canvas>`, { sub: sub, f: `<span>${sel ? 'Выбран: ' + esc(sel) : 'Корень — «Вакансия»; кольца — глубина связей; цвет — полоса'}</span>` })}
        </div>
        <div class="s4 cw-col">
          ${W.w('Полосы', `<div class="cw-list cw-legend">${layerLegend()}</div>`, { sub: '9 полос · клик — фильтр' })}
          ${W.w('Выбрано', ontoSelCard(), { sub: sel ? 'класс' : 'не выбрано' })}
        </div>
      </div>`;
    } else {
      body = `
      <div class="cw-grid">
        <div class="s7 cw-col">
          ${W.w('Цепочка найма: от источника до выхода', `${gbarOnto()}<div class="cw-chain">${chain.stepsHtml}</div>`, { sub: '312 откликов → 11 офферов → 8 выходов', f: '<span>Конверсия отклик → оффер 3,5% · узкое место скрининг → интервью 43%</span>' })}
          ${W.w('Классы по полосам', `<div class="cw-list cw-legend">${chain.layersHtml}</div>`, { sub: O.layers.length + ' полос · ' + O.classes.length + ' классов', f: '<span>Клик по полосе — фильтр графа</span>' })}
        </div>
        <div class="s5 cw-col">
          ${W.w('SHACL-контракты ядра', `<div class="cw-list">${chain.shacl}</div>`, { sub: '5 форм · pyshacl OK', f: '<span>ABox: ' + fmtN(v.aboxTriples || 0) + ' триплетов · TBox: ' + fmtN(v.tboxTriples || 0) + '</span>' })}
          ${W.w('Стандарты', `${chain.stdTiles}`, { sub: '8 стандартов' })}
        </div>
      </div>`;
    }
    return `
    <div class="cw" data-theme="${window.ST.theme}">
      ${W.rail(W.RAIL_HR, 'ontology', 'ОР', 'hr')}
      <div class="cw-shell">
        ${W.top('HR · Найм · Онтология', 'hr')}
        <div class="cw-body">
          <main class="cw-main">
            <div class="cw-head">
              <div><h1>${O.title}</h1><p>${esc(O.note)}</p></div>
              <div class="cw-head-r">
                <span class="cw-chip" style="cursor:default">${ic('ontology', 13)} Классов: <b>${O.classes.length}</b></span>
                <button class="cw-btn ghost sm" data-csv="hrOntology">${ic('download', 13)} Экспорт CSV</button>
                <button class="cw-btn primary sm" data-set="hr.sheet=ai">${ic('sparkle', 13)} Спросить ассистента</button>
              </div>
            </div>
            ${TABS('ontology')}
            <div class="cw-filters">
              ${W.filter('Полоса', layerF === 'all' ? 'Все ' + O.layers.length : layerLabel(layerF), 'hr.ontoLayer')}
              ${sel ? '<button class="cw-chip active" data-act="ontoClear">Класс: <b>' + esc(sel) + '</b> ' + ic('x', 12) + '</button>' : '<button class="cw-filter" data-act="ontoClear">' + ic('filter', 13) + ' Сбросить фильтр</button>'}
              <div class="sp"></div>
              <span class="cw-note" style="align-self:center">Слои · 2D/3D · рост · подписи · вращение · сброс — на панели графа</span>
            </div>
            <div class="cw-kpis k4">
              ${W.kpi('Классов', String(O.classes.length), '', 'TBox · ' + O.layers.length + ' полос · SHACL ✓')}
              ${W.kpi('Связей', String(O.relations.length), '', 'OWL ObjectProperty · кардинальность')}
              ${W.kpi('Экземпляров', fmtN(v.aboxTriples || 0), 'триплетов', 'ABox из демо-данных · pyshacl ✓')}
              ${W.kpi('Стандартов', String(O.standards.length), '', 'HR Open · ESCO · O*NET · ISO 30414')}
            </div>
            ${body}
          </main>
          ${W.sheetAI({
            domain: 'hr', screen: 'ontology',
            chat: W.bubbleAI('Онтология найма: <b>' + O.classes.length + ' классов</b> в ' + O.layers.length + ' полосах, ' + O.relations.length + ' связей. TBox + SHACL + ABox (' + fmtN(v.aboxTriples || 0) + ' триплетов) проходят проверку pyshacl.', '<span>классов <b>' + O.classes.length + '</b></span><span>связей <b>' + O.relations.length + '</b></span><span>ABox <b>' + fmtN(v.aboxTriples || 0) + '</b></span>'),
            sugg: ['Что такое онтология?', 'Где узкое место?', 'Какие вакансии под угрозой?']
          })}
        </div>
      </div>
    </div>`;
  }

  /* ============================================================
     ПАМЯТЬ · лента
     ============================================================ */
  const catOf = (t) => {
    const l = t.toLowerCase();
    if (/отказ|отклонён|отклонен|не пройден|не совпали/.test(l)) return 'Отказ';
    if (l.indexOf('отклик') === 0 || l.indexOf('резюме') === 0) return 'Отклик';
    if (l.indexOf('скрининг') >= 0 || l.indexOf('ожидания') >= 0) return 'Скрининг';
    if (l.indexOf('интервью') >= 0 || l.indexOf('фидбек') >= 0) return 'Интервью';
    if (l.indexOf('финал') >= 0 || l.indexOf('обсуждение оффера') >= 0) return 'Финал';
    if (l.indexOf('оффер') >= 0 || l.indexOf('контроффер') >= 0) return 'Оффер';
    return 'Прочее';
  };
  const periodRange = () => {
    const p = st().period;
    if (p.indexOf('Сентябрь') === 0) return ['2026-09-01', '2026-10-31'];
    if (p.indexOf('Октябрь') === 0) return ['2026-10-01', '2026-11-24'];
    return ['2026-09-01', '2026-12-31'];
  };
  function memoryList() {
    const stage = st().memStage, type = st().memType || 'Все';
    const r = periodRange();
    const base = H.feed.filter((e) => e.date >= r[0] && e.date <= r[1] && (type === 'Все' || catOf(e.text) === type));
    const filtered = base.filter((e) => stage === 'Все' || e.stage === stage);
    const sorted = filtered.slice().sort((a, b) => (b.date + b.id).localeCompare(a.date + a.id));
    const PAGE = 12;
    const pages = Math.max(1, Math.ceil(sorted.length / PAGE));
    const page = Math.min(Math.max(1, st().memPage || 1), pages);
    const slice = sorted.slice((page - 1) * PAGE, page * PAGE);
    const first = sorted.length ? (page - 1) * PAGE + 1 : 0, last = Math.min(page * PAGE, sorted.length);
    const rows = slice.map((e) => `
      <div class="cw-tr click" data-modal="event" data-id="${esc(e.id)}" style="grid-template-columns:46px 108px minmax(0,1.25fr) minmax(0,1fr) 78px">
        <span class="r" style="color:var(--muted)">${e.date.slice(8, 10)}.${e.date.slice(5, 7)}</span>
        <span class="nm">${esc(e.candidate)}</span>
        <span style="font-size:11.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(e.text)}</span>
        <span style="font-size:11px;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(e.role)}</span>
        <span><span class="cw-badge ${e.stage === 'оффер' ? 'ok' : e.stage === 'отклик' ? '' : 'neutral'}">${esc(e.stage)}</span></span>
      </div>`).join('') || '<div class="cw-note" style="padding:12px 8px">Нет событий под фильтр</div>';
    const start = new Date('2026-09-01T00:00:00');
    const bucket = (d) => { const dt = new Date(d + 'T00:00:00'); return Math.max(0, Math.min(11, Math.floor((dt - start) / 86400000 / 7))); };
    const counts = Array(12).fill(0);
    filtered.forEach((e) => counts[bucket(e.date)]++);
    const lab = (i) => { const dt = new Date(start.getTime() + i * 7 * 86400000); return String(dt.getDate()).padStart(2, '0') + '.' + String(dt.getMonth() + 1).padStart(2, '0'); };
    const chart = C.barsV({ rows: counts.map((v, i) => ({ label: i % 2 === 0 ? lab(i) : '', value: v })), w: 320, h: 146, pad: { l: 30, r: 6, t: 16, b: 24 }, barWidth: 13, yFmt: (v) => F0(v), valFmt: (v) => F0(v), ticks: 3, valueLabels: false });
    const maxSt = Math.max(1, ...H.stages.map((s) => base.filter((e) => e.stage === s).length));
    const stageList = H.stages.slice().reverse().map((s) => {
      const n = base.filter((e) => e.stage === s).length;
      return '<div class="cw-lrow click' + (stage === s ? ' sel' : '') + '" data-act="memStage" data-v="' + esc(s) + '"><span class="nm">' + esc(s) + '</span><span class="gap"></span><span class="vl"><b>' + n + '</b></span><div style="width:96px"><div class="cw-prog"><i class="accent" style="width:' + (n / maxSt * 100).toFixed(0) + '%"></i></div></div></div>';
    }).join('');
    const uniqCand = new Set(filtered.map((e) => e.candidate)).size;
    const refusals = filtered.filter((e) => catOf(e.text) === 'Отказ').length;
    const offersC = filtered.filter((e) => e.text.indexOf('оффер отправлен') === 0).length;
    return { rows, chart, stageList, filtered, page, pages, first, last, uniqCand, refusals, offersC, base, stage, type, peak: Math.max.apply(null, counts) };
  }

  function memoryTreeView() {
    const sel = st().memNode ? M.nodes.find((n) => n.id === st().memNode) : null;
    const topic = st().memTopic || 'all';
    const topicsHtml = M.topics.map((t) => '<div class="cw-lrow click' + (topic === t.id ? ' sel' : '') + '" data-act="memTopic" data-v="' + t.id + '"><span class="nm"><i class="cdot" style="background:' + t.color + '"></i>' + esc(t.label) + '</span><span class="gap"></span><span class="vl"><b>' + t.count + '</b></span></div>').join('');
    const t0 = sel ? M.topics.find((t) => t.id === sel.topic) : null;
    const body = sel
      ? '<div class="cw-memcard"><div class="cw-memhead"><span class="cw-badge ' + (isSem(sel.kind) ? 'warn' : '') + '">' + esc(sel.kind) + '</span><span class="cw-mbadge" style="color:' + (t0 ? t0.color : 'var(--muted)') + '">' + esc(t0 ? t0.label : sel.topic) + '</span></div><b class="cw-mtitle">' + esc(sel.label) + '</b><div class="cw-mnote">' + esc(sel.note) + '</div><div class="cw-fields"><div><span>Дата</span><b>' + esc(sel.at) + '</b></div><div><span>Источник</span><b>' + esc(sel.src) + '</b></div></div>' + ((sel.links || []).length ? '<div class="cw-note">Классы онтологии: ' + esc(sel.links.map(clsName).join(', ')) + '</div>' : '') + '<div class="acts"><button class="cw-btn sm" data-modal="memRecord" data-id="' + esc(sel.id) + '">Карточка</button><button class="cw-btn sm" data-set="hr.memView=Лента">В ленте</button></div></div>'
      : '<div class="cw-note" style="padding:6px 0">Кликните узел на дереве или тему — покажем запись памяти: тип, дату, источник, провенанс и связи с классами онтологии.</div>';
    return { topicsHtml, body };
  }

  function memoryConclusions() {
    const list = M.conclusions || [];
    const acts = list.reduce((s, c) => s + c.actions.length, 0);
    const avgConf = list.length ? Math.round(list.reduce((s, c) => s + c.confidence, 0) / list.length) : 0;
    const html = list.map((c, i) => {
      const facts = c.facts.map((f) => '<span class="cw-cfact">' + esc(f) + '</span>').join('');
      const why = c.why.map((w, k) => '<div class="cw-whyrow"><span class="cw-whyn">' + (k + 1) + '</span><div><b>' + esc(w.q) + '</b><span>' + esc(w.a) + '</span></div></div>').join('');
      const actsHtml = c.actions.map((a) => '<div class="cw-actrow"><span class="cw-badge' + (a.type.indexOf('Системное') === 0 ? ' ok' : a.type === 'Корректирующее' ? ' warn' : '') + '">' + esc(a.type) + '</span><div><b>' + esc(a.title) + '</b><span class="cw-actmeta">' + esc(a.owner) + ' · ' + esc(a.due) + ' · ' + esc(a.effect) + '</span></div></div>').join('');
      return '<div class="cw-conc">' +
        '<div class="cw-memhead"><span class="cw-badge alarm">вывод ' + (i + 1) + '</span><span class="cw-mbadge">' + esc(c.branch) + '</span><span class="cw-conc-conf">уверенность ' + c.confidence + '%</span></div>' +
        '<b class="cw-mtitle">' + esc(c.label) + '</b>' +
        '<div class="cw-mnote">' + esc(c.note) + '</div>' +
        '<div class="cw-cfacts">' + facts + '</div>' +
        '<div class="cw-whys">' + why + '</div>' +
        '<div class="cw-root"><span>Коренная причина</span><b>' + esc(c.root) + '</b></div>' +
        '<div class="cw-cacts">' + actsHtml + '</div>' +
        '<div class="cw-note">Эффект: ' + esc(c.effect) + ' · Подтверждено: ' + esc(c.evidence) + ' · цепочка «5 почему» синтезирована по данным (это вывод, а не запись журнала)</div>' +
      '</div>';
    }).join('');
    const facts = list.reduce((s, c) => s + c.facts.length, 0);
    return { list, html, avgConf, acts, facts };
  }

  function memory() {
    const view = st().memView || 'Лента';
    const v = M.meta.counts, k = M.meta.kinds;
    const head = `
      <div class="cw-head">
        <div><h1>Память компании</h1><p>${fmtN(v.total)} записей: ${v.semantic} семантических · ${fmtN(v.episodic)} эпизодических · ${v.topics} тем · ${M.meta.start.slice(8, 10)}.${M.meta.start.slice(5, 7)}–${M.meta.end.slice(8, 10)}.${M.meta.end.slice(5, 7)}.2026</p></div>
        <div class="cw-head-r">
          <span class="cw-chip" style="cursor:default">${ic('memory', 13)} Записей: <b>${fmtN(v.total)}</b></span>
          <button class="cw-btn ghost sm" data-csv="${view === 'Выводы' ? 'hrConclusions' : 'hrFeed'}">${ic('download', 13)} Экспорт CSV</button>
          <button class="cw-btn primary sm" data-set="hr.sheet=ai">${ic('sparkle', 13)} Спросить ассистента</button>
        </div>
      </div>`;
    let filters = '', kpis = '', grid = '';
    if (view === 'Лента') {
      const L = memoryList();
      filters = `
        <div class="cw-filters">
          ${W.filter('Период', st().period, 'hr.period')}
          ${W.filter('Этап', L.stage === 'Все' ? 'Все' : L.stage, 'hr.memStage')}
          ${W.filter('Тип события', L.type, 'hr.memType')}
          ${((st().memStage || 'Все') !== 'Все' || (st().memType || 'Все') !== 'Все') ? `<button class="cw-btn ghost sm" data-act="memClearFilters" title="Сбросить фильтр ленты">${ic('x', 12)} Сбросить фильтр</button>` : ''}
          <div class="sp"></div>
          ${W.seg(['Лента', 'Дерево', 'Выводы'], view, 'hr.memView')}
        </div>`;
      kpis = `<div class="cw-kpis k4">
        ${W.kpi('Событий', String(L.filtered.length), '', L.stage === 'Все' && L.type === 'Все' ? 'эпизоды за период' : 'под фильтр')}
        ${W.kpi('Кандидатов', String(L.uniqCand), '', 'уникальных в событиях')}
        ${W.kpi('Отказов', String(L.refusals), '', 'отказ · не пройден', L.refusals ? 'warn' : 'ok')}
        ${W.kpi('Офферов', String(L.offersC), '', 'отправлен · принят · отказ', 'ok')}
      </div>`;
      grid = `<div class="cw-grid">
        <div class="s8 cw-col">
          ${W.w('Лента событий', `<div class="cw-table"><div class="cw-tr head" style="grid-template-columns:46px 108px minmax(0,1.25fr) minmax(0,1fr) 78px"><span>Дата</span><span>Кандидат</span><span>Событие</span><span>Вакансия</span><span>Этап</span></div>${L.rows}</div>`, { sub: `${L.first}–${L.last} из ${L.filtered.length} · стр. ${L.page}/${L.pages}`, f: `<span>Свежие сверху · клик по строке — карточка</span><div class="cw-pager"><button data-act="memPage" data-v="-1"${L.page <= 1 ? ' disabled' : ''}>‹</button><button data-act="memPage" data-v="1"${L.page >= L.pages ? ' disabled' : ''}>›</button></div>` })}
        </div>
        <div class="s4 cw-col">
          ${W.w('События по неделям', `<div class="cw-chartpad">${L.chart}</div>`, { sub: 'шт · 12 недель', f: '<span>Пик: ' + L.peak + ' событий за неделю</span>' })}
          ${W.w('По этапам', `<div class="cw-list">${L.stageList}</div>`, { sub: `${L.base.length} событий`, f: '<span>Клик по этапу — фильтр</span>' })}
        </div>
      </div>`;
    } else if (view === 'Дерево') {
      const T = memoryTreeView();
      const mm = st().memMode || '2D';
      filters = `
        <div class="cw-filters">
          ${W.seg(['Лента', 'Дерево', 'Выводы'], view, 'hr.memView')}
          <div class="cw-seg">${['Все', 'Семантика', 'Эпизоды'].map((s) => '<button class="' + ((st().memScope || 'Все') === s ? 'on' : '') + '" data-set="hr.memScope=' + s + '">' + s + '</button>').join('')}</div>
          ${W.filter('Тема', (st().memTopic || 'all') === 'all' ? 'Все ' + v.topics : ((M.topics.find((t) => t.id === st().memTopic) || {}).label || ''), 'hr.memTopic')}
          ${((st().memScope || 'Все') !== 'Все' || (st().memTopic || 'all') !== 'all') ? `<button class="cw-btn ghost sm" data-act="memClearFilters" title="Сбросить фильтр памяти">${ic('x', 12)} Сбросить фильтр</button>` : ''}
          <div class="sp"></div>
          <span class="cw-note" style="align-self:center">2D/3D · рост · подписи · вращение · сброс — на панели графа</span>
        </div>`;
      const scopeV = st().memScope || 'Все', topicV = st().memTopic || 'all';
      const shown = M.nodes.filter((n) => n.id !== 'root' && !/^tp:/.test(n.id) && (scopeV === 'Все' || (scopeV === 'Семантика' ? n.kind !== 'событие' : n.kind === 'событие')) && (topicV === 'all' || n.topic === topicV)).length;
      kpis = `<div class="cw-kpis k4">
        ${W.kpi('На графике', fmtN(shown), '', 'записей после фильтров: ' + scopeV.toLowerCase() + (topicV === 'all' ? '' : ', тема'))}
        ${W.kpi('Семантических', String(v.semantic), '', 'сущности, факты, правила, решения')}
        ${W.kpi('Эпизодических', fmtN(v.episodic), '', 'события журнала найма')}
        ${W.kpi('Тем', String(v.topics), '', 'ветвей дерева памяти')}
      </div>`;
      grid = `<div class="cw-grid">
        <div class="s8 cw-col">
          ${W.w('Дерево памяти · ' + mm, `${gbarMem()}<canvas id="memTree" class="cw-memcanvas"></canvas>`, { sub: '2D/3D · темы → записи', f: '<span>Корень — компания, ветви — темы, точки — записи; цвет = тема, размер = тип записи</span>' })}
        </div>
        <div class="s4 cw-col">
          ${W.w('Темы памяти', `<div class="cw-list cw-topiclist">${T.topicsHtml}</div>`, { sub: v.topics + ' тем · клик — фильтр', f: '<span>Ветви: ' + M.topics.map((t) => t.label).slice(0, 4).join(' · ') + '…</span>' })}
          ${W.w('Запись', T.body, { sub: 'выбрано' })}
        </div>
      </div>`;
    } else {
      const K = memoryConclusions();
      filters = '<div class="cw-filters">' + W.seg(['Лента', 'Дерево', 'Выводы'], view, 'hr.memView') + '<div class="sp"></div><span class="cw-note" style="align-self:center">Выводы — разборы причин по данным экрана: воронка, отказы, вакансии, интервью, источники</span></div>';
      kpis = '<div class="cw-kpis k4">' +
        W.kpi('Выводы', String(K.list.length), '', 'разборов причин по данным') +
        W.kpi('Уверенность', K.avgConf + '%', '', 'средняя оценка по подтверждениям') +
        W.kpi('Фактов', String(K.facts), '', 'цифр из данных в разборах') +
        W.kpi('Мероприятий', String(K.acts), '', 'системные · корректирующие · предупреждающие') +
      '</div>';
      grid = '<div class="cw-grid"><div class="s12 cw-col">' + K.html + '</div></div>';
    }
    return `
    <div class="cw" data-theme="${window.ST.theme}">
      ${W.rail(W.RAIL_HR, 'memory', 'ОР', 'hr')}
      <div class="cw-shell">
        ${W.top('HR · Найм · Память', 'hr')}
        <div class="cw-body">
          <main class="cw-main">
            ${head}
            ${TABS('memory')}
            ${filters}
            ${kpis}
            ${grid}
          </main>
          ${W.sheetAI({
            domain: 'hr', screen: 'memory',
            chat: W.bubbleAI('В памяти <b>' + fmtN(v.total) + ' записей</b>: ' + v.semantic + ' семантических (сущности, факты, правила, решения — ' + k['сущность'] + '/' + k['факт'] + '/' + k['правило'] + '/' + k['решение'] + ') и ' + fmtN(v.episodic) + ' эпизодических событий. ' + v.topics + ' тем, провенанс у каждой записи.', '<span>всего <b>' + fmtN(v.total) + '</b></span><span>семантика <b>' + v.semantic + '</b></span><span>эпизоды <b>' + fmtN(v.episodic) + '</b></span>'),
            sugg: ['Что в памяти?', 'Где узкое место?', 'Какие вакансии под угрозой?']
          })}
        </div>
      </div>
    </div>`;
  }

  /* ============================================================
     ПАМЯТЬ · дерево (canvas 2D/3D)
     ============================================================ */
  let memCache = { key: null };
  function getMemLayout() {
    const scope = st().memScope || 'Все', topicF = st().memTopic || 'all';
    const key = scope + '|' + topicF;
    if (memCache.key === key) return memCache;
    const all = M.nodes;
    const pool = all.filter((n) => {
      if (n.id === 'root') return true;
      if (n.id.indexOf('tp:') === 0) return topicF === 'all' || n.topic === topicF;
      if (topicF !== 'all' && n.topic !== topicF) return false;
      if (scope === 'Семантика') return isSem(n.kind);
      if (scope === 'Эпизоды') return n.kind === 'событие';
      return true;
    });
    const poolIds = new Set(pool.map((n) => n.id));
    const topics = M.topics.filter((t) => topicF === 'all' || t.id === topicF);
    const R1 = 112, R2 = 215;
    const base = new Map();
    base.set('root', { x: 0, y: 0, z: 0 });
    const hubs = {};
    topics.forEach((t, i) => {
      const a = -Math.PI / 2 + i * 2 * Math.PI / Math.max(1, topics.length);
      hubs[t.id] = { a, x: Math.cos(a) * R1, z: Math.sin(a) * R1 };
      if (poolIds.has('tp:' + t.id)) base.set('tp:' + t.id, { x: hubs[t.id].x, y: 0, z: hubs[t.id].z });
    });
    const byTopic = {};
    pool.forEach((n) => { if (n.id === 'root' || n.id.indexOf('tp:') === 0) return; (byTopic[n.topic] = byTopic[n.topic] || []).push(n); });
    const span = topics.length <= 1 ? Math.PI * 1.55 : (Math.PI * 2 / topics.length) * 0.84;
    Object.keys(byTopic).forEach((tid) => {
      const arr = byTopic[tid];
      const h = hubs[tid] || { a: 0, x: 0, z: 0 };
      arr.forEach((n, i) => {
        const fr = arr.length === 1 ? 0.5 : i / (arr.length - 1);
        const jitter = ((hashStr(n.id) % 9) - 4) * 0.004;
        const ang = h.a + span * (fr - 0.5) + jitter;
        const sem = isSem(n.kind);
        const rad = sem ? (R1 + 24 + (hashStr(n.id) % 5) * 7) : (R1 + 28 + fr * (R2 - R1 - 26) + ((hashStr(n.id) % 3) * 4));
        const y3 = sem
          ? (n.kind === 'сущность' ? -22 : n.kind === 'правило' ? 14 : n.kind === 'решение' ? 24 : -8)
          : (((hashStr(n.id) % 61) - 30) / 30) * 24;
        base.set(n.id, { x: Math.cos(ang) * rad, y: y3, z: Math.sin(ang) * rad });
      });
    });
    const order = pool.slice().sort((a, b) => {
      if (a.id === 'root') return -1;
      if (b.id === 'root') return 1;
      return (a.at + a.id).localeCompare(b.at + b.id);
    }).map((n) => n.id);
    const seq = {}; order.forEach((id, i) => { seq[id] = i; });
    let rad = 1;
    base.forEach((q) => { rad = Math.max(rad, Math.sqrt(q.x * q.x + q.y * q.y + q.z * q.z)); });
    memCache = { key, pool, base, hubs, topics, order, seq, radius: rad };
    return memCache;
  }

  function drawMemoryTree() {
    const cv = document.getElementById('memTree'); if (!cv) return;
    const cw = cv.clientWidth || 640, ch = cv.clientHeight || 470;
    const dpr = window.devicePixelRatio || 1;
    if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
    const ctx = cv.getContext('2d'); if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    const col = cssColors();
    const mode = st().memMode || '2D';
    const sel = st().memNode;
    const labelsAll = !!st().memLabelsAll;
    const L = getMemLayout();
    const reveal = isFinite(ANIM.mem.k) ? ANIM.mem.k : Infinity;
    const vis = (id) => reveal === Infinity || (L.seq[id] || 0) < reveal;
    const topicColor = Object.fromEntries(M.topics.map((t) => [t.id, t.color]));
    const is3 = mode === '3D';
    const fitR = Math.min(cw, ch) * 0.5 / (L.radius || 220);
    const scale = is3 ? fitR * VIEW.mem.zoom3 : fitR * VIEW.mem.zoom2 * 1.0;
    const f = 700;
    const project = (p) => {
      if (!is3) return { x: cw / 2 + p.x * scale + VIEW.mem.panX, y: ch / 2 + p.z * scale + VIEW.mem.panY, z: 0, k: 1 };
      const r = rot3(p.x, p.y * 2.4, p.z, VIEW.mem.yaw, VIEW.mem.pitch);
      const k = 1 - (r[2] / (L.radius || 220)) * 0.16;
      return { x: cw / 2 + r[0] * scale * k, y: ch / 2 + r[1] * scale * k, z: r[2], k };
    };
    const proj = new Map();
    L.pool.forEach((n) => { if (!vis(n.id)) return; const p = L.base.get(n.id); if (p) proj.set(n.id, project(p)); });
    /* рёбра */
    L.pool.forEach((n) => {
      if (n.id === 'root' || !vis(n.id)) return;
      const p = proj.get(n.id); if (!p) return;
      let pp = null;
      if (n.id.indexOf('tp:') === 0) { const r0 = L.base.get('root'); pp = project(r0); }
      else if (n.parent && L.base.has(n.parent)) pp = project(L.base.get(n.parent));
      else if (L.hubs[n.topic]) pp = project({ x: L.hubs[n.topic].x, y: 0, z: L.hubs[n.topic].z });
      if (!pp) return;
      const touches = sel && n.id === sel;
      ctx.strokeStyle = touches ? col.accent : col.line;
      ctx.lineWidth = touches ? 1.4 : 0.7;
      ctx.globalAlpha = touches ? 0.8 : (isSem(n.kind) ? 0.34 : (is3 ? 0.1 : 0.13));
      ctx.beginPath(); ctx.moveTo(pp.x, pp.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    });
    ctx.globalAlpha = 1;
    /* узлы */
    const items = L.pool.filter((n) => vis(n.id)).map((n) => ({ n, q: proj.get(n.id) })).filter((x) => x.q);
    if (is3) items.sort((a, b) => b.q.z - a.q.z);
    items.forEach((it) => {
      const n = it.n, q = it.q;
      const isRoot = n.id === 'root';
      const isHub = n.id.indexOf('tp:') === 0;
      const r = (isRoot ? 6 : isHub ? 4.2 : (n.kind === 'событие' ? 2.1 : 3.1)) * (is3 ? q.k * (0.85 + (VIEW.mem.zoom3 - 0.6) * 0.25) : 1);
      const rr = Math.max(1.4, r);
      if (n.id === sel || cv.__hover === n.id) {
        ctx.beginPath(); ctx.arc(q.x, q.y, rr + 4, 0, Math.PI * 2);
        ctx.strokeStyle = n.id === sel ? col.accent : col.ink; ctx.lineWidth = n.id === sel ? 1.8 : 1.1; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(q.x, q.y, rr, 0, Math.PI * 2);
      ctx.fillStyle = isRoot ? col.ink : (topicColor[n.topic] || '#8A93A3'); ctx.globalAlpha = 0.94; ctx.fill(); ctx.globalAlpha = 1;
    });
    /* подписи тем */
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '600 10px Onest, system-ui, sans-serif';
    L.topics.forEach((t) => {
      if (!vis('tp:' + t.id)) return;
      const h = L.hubs[t.id]; if (!h) return;
      const q = project({ x: h.x, y: is3 ? 6 : 0, z: h.z });
      ctx.fillStyle = col.muted;
      ctx.fillText(t.label, q.x, q.y + (is3 ? 8 : 14));
    });
    if (vis('root')) {
      const c0 = project({ x: 0, y: 0, z: 0 });
      ctx.fillStyle = col.ink; ctx.font = '650 11px Onest, system-ui, sans-serif';
      ctx.fillText('Компания · Найм', c0.x, c0.y + 16);
    }
    /* подписи: все / выбранный / наведённый */
    if (labelsAll) {
      ctx.font = '500 8px Onest, system-ui, sans-serif';
      items.forEach((it) => {
        const n = it.n; if (!isSem(n.kind)) return; if (!it.q) return;
        ctx.strokeStyle = col.surface; ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
        const txt = n.label.length > 20 ? n.label.slice(0, 19) + '…' : n.label;
        ctx.strokeText(txt, it.q.x, it.q.y - 8); ctx.fillStyle = col.muted; ctx.fillText(txt, it.q.x, it.q.y - 8);
      });
    }
    const labelFor = (n) => {
      const q = proj.get(n.id); if (!q) return;
      const txt = n.label.length > 38 ? n.label.slice(0, 37) + '…' : n.label;
      canvasLabel(ctx, txt, q.x, q.y + 13, col.surface, col.accent, col.ink);
    };
    if (sel) { const n = M.nodes.find((x) => x.id === sel); if (n && vis(n.id)) labelFor(n); }
    if (cv.__hover && cv.__hover !== sel) { const n = L.pool.find((x) => x.id === cv.__hover); if (n && vis(n.id)) labelFor(n); }
    /* точки для кликов */
    cv.__pts = items.map((it) => ({ id: it.n.id, x: it.q.x, y: it.q.y }));
    if (!cv.__bound) {
      cv.__bound = true;
      cv.style.touchAction = 'none';
      const hit = (ev) => {
        const r0 = cv.getBoundingClientRect();
        const x = ev.clientX - r0.left, y = ev.clientY - r0.top;
        let best = null, bd = 144;
        (cv.__pts || []).forEach((p) => { const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y); if (d < bd) { bd = d; best = p.id; } });
        return best;
      };
      cv.addEventListener('pointerdown', (ev) => { cv.__drag = { x: ev.clientX, y: ev.clientY, moved: false }; try { cv.setPointerCapture(ev.pointerId); } catch (e) {} cv.style.cursor = 'grabbing'; });
      cv.addEventListener('pointermove', (ev) => {
        const d = cv.__drag;
        if (d) {
          const dx = ev.clientX - d.x, dy = ev.clientY - d.y;
          if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
          if ((st().memMode || '2D') === '3D') {
            VIEW.mem.yaw += dx * 0.008;
            VIEW.mem.pitch = Math.max(-0.25, Math.min(1.15, VIEW.mem.pitch + dy * 0.005));
          } else {
            VIEW.mem.panX += dx; VIEW.mem.panY += dy;
          }
          d.x = ev.clientX; d.y = ev.clientY;
          drawMemoryTree();
        } else {
          const id = hit(ev);
          if (id !== cv.__hover) { cv.__hover = id; cv.style.cursor = id ? 'pointer' : 'grab'; drawMemoryTree(); }
        }
      });
      cv.addEventListener('pointerup', (ev) => {
        const d = cv.__drag; cv.__drag = null; cv.style.cursor = 'grab';
        if (d && !d.moved) {
          const id = hit(ev);
          if (id) { window.ST.hr.memNode = id; if (window.APP_RERENDER) window.APP_RERENDER(); }
        }
      });
      cv.addEventListener('pointerleave', () => { if (cv.__hover) { cv.__hover = null; drawMemoryTree(); } });
      cv.addEventListener('wheel', (ev) => {
        ev.preventDefault();
        if ((st().memMode || '2D') === '3D') VIEW.mem.zoom3 = Math.max(0.5, Math.min(3, VIEW.mem.zoom3 * (ev.deltaY < 0 ? 1.09 : 0.92)));
        else VIEW.mem.zoom2 = Math.max(0.5, Math.min(3.2, VIEW.mem.zoom2 * (ev.deltaY < 0 ? 1.09 : 0.92)));
        drawMemoryTree();
      }, { passive: false });
    }
    const needLoop = is3 || ANIM.mem.playing || ANIM.mem.k !== Infinity;
    if (needLoop && !cv.__loop) {
      cv.__loop = true;
      let last = 0;
      const loop = (ts) => {
        if (!document.body.contains(cv)) return;
        if (ts - last > 32) {
          last = ts;
          const m3 = st().memMode === '3D';
          if (m3 && st().memSpin !== false && !cv.__drag) VIEW.mem.yaw += 0.0028;
          advanceAnim(ANIM.mem);
          const active = (m3 && st().memSpin !== false && !cv.__drag) || ANIM.mem.playing || ANIM.mem.k !== Infinity;
          if (active) drawMemoryTree();
          if (ANIM.mem.finished) { ANIM.mem.finished = false; setTimeout(() => { if (window.APP_RERENDER) window.APP_RERENDER(); }, 0); return; }
          if (!m3 && !active) { cv.__loop = false; return; }
        }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  }

  window.AFTER_RENDER_CB = function () {
    const S = window.ST;
    if (S.d !== 'hr') return;
    if (S.s === 'ontology') {
      const mode = S.hr.ontoMode || '2D';
      if (mode !== 'Цепочка') { const cv = document.getElementById('ontoGraph'); if (cv) drawOntoGraph(cv); }
    }
    if (S.s === 'memory' && S.hr.memView === 'Дерево') drawMemoryTree();
  };

  window.SCREENS.hr.ontology = ontology;
  window.SCREENS.hr.memory = memory;
})();
