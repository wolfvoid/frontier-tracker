/* 前沿追踪 · 界面逻辑(无依赖,纯 DOM + SVG) */
(function () {
  "use strict";
  const FT = window.FT;
  const SVGNS = "http://www.w3.org/2000/svg";
  const DAY = 864e5, MONTH = 30.4375 * DAY;
  const $ = (s, r = document) => r.querySelector(s);

  /* ---------- 小工具 ---------- */
  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (k.startsWith("aria-") && typeof v === "boolean") { n.setAttribute(k, String(v)); continue; }
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "style") n.style.cssText = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    kids.flat().forEach((c) => c != null && c !== false && n.append(c.nodeType ? c : document.createTextNode(c)));
    return n;
  }
  function sv(tag, attrs, ...kids) {
    const n = document.createElementNS(SVGNS, tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v);
    }
    kids.flat().forEach((c) => c != null && c !== false && n.append(c.nodeType ? c : document.createTextNode(c)));
    return n;
  }
  const safeUrl = (u) => (/^https?:\/\//i.test(u) ? u : null);
  const parseDate = (d) => {
    const [y, m, dd] = d.split("-").map(Number);
    return Date.UTC(y, (m || 1) - 1, dd || 15);
  };
  const fmtDate = (d) => {
    const [y, m, dd] = d.split("-");
    return y + "年" + (m ? +m + "月" : "") + (dd ? +dd + "日" : "");
  };
  const textW = (s, base) => [...s].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? base * 1.05 : base * 0.58), 0);

  /* ---------- 数据预处理 ---------- */
  const cats = FT.categories;
  const catById = Object.fromEntries(cats.map((c) => [c.id, c]));
  const fams = FT.families;
  const famById = {};
  const nodeById = {};
  fams.forEach((f) => {
    f.versions.sort((a, b) => parseDate(a.d) - parseDate(b.d));
    let seq = 0;
    f.versions.forEach((n, i) => {
      n.fam = f;
      n.key = f.id + "::" + (n.id ? n.id : seq++);
      n.ts = parseDate(n.d);
      n.full = !!(n.arch || n.train);
      n.links = (n.links || []).filter((l) => safeUrl(l.url));
      n.front = i === f.versions.length - 1;
      nodeById[n.key] = n;
    });
    f.latest = f.versions[f.versions.length - 1];
    famById[f.id] = f;
  });
  const famsOf = (c) => fams.filter((f) => f.cat === c);

  /* ---------- 技术词典反向索引(词典数据可能尚未写入,做空值保护) ---------- */
  const gCats = FT.glossaryCats || [], gList = (FT.glossary || []).filter((e) => e && e.id && e.term);
  const gCatById = Object.fromEntries(gCats.map((c) => [c.id, c]));
  const gColor = (e) => (gCatById[e.cat] || {}).color || "#6b7280";
  const gHref = (e) => "glossary.html#" + encodeURIComponent(e.id);
  const gByNode = {};
  gList.forEach((e) => (e.models || []).forEach((m) => {
    const f = famById[m.fam], n = f && f.versions.find((x) => x.v === m.ver);
    if (n) (gByNode[n.key] = gByNode[n.key] || []).push({ e, role: m.role || "" });
  }));
  const FIRST = "首次提出";

  /* ---------- 状态 ---------- */
  const state = { view: "timeline", cat: cats[0].id, fam: null, sel: null, cmp: [], desc: true, onlyFull: false, drawer: false };
  state.fam = famsOf(state.cat)[0].id;
  const catColor = () => catById[state.cat].color;
  const PAPER = /arxiv|论文|报告|paper|report|技术/i;
  const paperN = (n) => n.links.filter((l) => PAPER.test(l.url + " " + l.label)).length;

  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1));
    if (famById[p.get("fam")]) { state.fam = p.get("fam"); state.cat = famById[state.fam].cat; }
    else if (catById[p.get("cat")]) { state.cat = p.get("cat"); state.fam = famsOf(state.cat)[0].id; }
    if (["timeline", "overview", "compare"].includes(p.get("view"))) state.view = p.get("view");
    const nd = nodeById[p.get("node")];
    if (nd) { state.sel = nd.key; state.fam = nd.fam.id; state.cat = nd.fam.cat; }
    if (p.get("cmp")) state.cmp = p.get("cmp").split(",").filter((k) => nodeById[k]).slice(0, 4);
    if (p.get("ord") === "asc") state.desc = false;
    if (p.get("flt") === "full") state.onlyFull = true;
  }
  function writeHash() {
    const p = new URLSearchParams({ view: state.view, fam: state.fam });
    if (state.sel) p.set("node", state.sel);
    if (state.cmp.length) p.set("cmp", state.cmp.join(","));
    if (!state.desc) p.set("ord", "asc");
    if (state.onlyFull) p.set("flt", "full");
    history.replaceState(null, "", "#" + p.toString());
  }

  /* 白底为唯一主视觉:清除旧版深色主题残留 */
  document.documentElement.dataset.theme = "light";
  try { localStorage.removeItem("ft-theme"); } catch (e) {}

  /* 当前家族中可见(按筛选)的节点,按展示顺序 */
  function shown(f) {
    const vs = f.versions.filter((n) => !state.onlyFull || n.full);
    return state.desc ? vs.slice().reverse() : vs;
  }
  /* 确保有选中节点:默认选中最前沿 */
  function ensureSel() {
    const f = famById[state.fam];
    const cur = state.sel && nodeById[state.sel];
    if (cur && cur.fam === f && (!state.onlyFull || cur.full || state.view !== "timeline")) return;
    if (cur && cur.fam !== f && state.view !== "timeline") return;
    const vis = f.versions.filter((n) => !state.onlyFull || n.full);
    state.sel = (vis.length ? vis[vis.length - 1] : f.latest).key;
  }

  /* ---------- 渲染入口 ---------- */
  let lastRendered = "";
  function render(opts) {
    opts = opts || {};
    ensureSel();
    writeHash();
    document.querySelectorAll("#views button").forEach((b) => b.setAttribute("aria-selected", b.dataset.view === state.view));
    document.body.style.setProperty("--c", catColor());
    renderSide();
    const main = $("#main");
    const sig = state.view + "|" + (state.view === "timeline" ? state.fam + state.desc + state.onlyFull : state.cat);
    const keep = opts.keepScroll && sig === lastRendered;
    const top = main.scrollTop;
    main.style.scrollBehavior = "auto";
    main.replaceChildren(mobileNav());
    if (state.view === "timeline") renderTimeline(main);
    else if (state.view === "overview") renderOverview(main);
    else renderCompare(main);
    main.scrollTop = keep ? top : 0;
    main.style.scrollBehavior = "";
    if (state.view === "timeline" && sig !== lastRendered && !state.desc) revealSelected(false);
    if (opts.reveal) revealSelected(true);
    lastRendered = sig;
    renderDetail();
  }
  function select(key, o) {
    state.sel = key;
    const f = nodeById[key].fam;
    state.fam = f.id; state.cat = f.cat;
    if (o && o.user) state.drawer = true;
    render({ keepScroll: true, reveal: o && o.reveal });
  }
  function revealSelected(smooth) {
    const main = $("#main");
    let n;
    if (state.view === "timeline") n = main.querySelector(".vt-item.sel");
    else if (state.view === "overview") n = main.querySelector(".ov-body .node.sel");
    if (!n) return;
    if (state.view === "overview") {
      const ov = main.querySelector(".ov"), r = n.getBoundingClientRect(), b = ov.getBoundingClientRect();
      ov.scrollTo({ top: ov.scrollTop + r.top - b.top - ov.clientHeight / 2, left: ov.scrollLeft + r.left - b.left - ov.clientWidth / 2, behavior: smooth ? "smooth" : "instant" });
      return;
    }
    const r = n.getBoundingClientRect(), b = main.getBoundingClientRect();
    main.scrollTo({ top: Math.max(0, main.scrollTop + r.top - b.top - main.clientHeight / 2 + r.height / 2), behavior: smooth ? "smooth" : "instant" });
  }
  function goFam(id) { state.fam = id; state.cat = famById[id].cat; state.sel = null; state.view = "timeline"; render(); }
  function goCat(id) { state.cat = id; state.fam = famsOf(id)[0].id; state.sel = null; render(); }

  /* ---------- 侧栏 ---------- */
  function renderSide() {
    const side = $("#side"), list = famsOf(state.cat);
    side.replaceChildren(...[
      el("h4", null, "模型大类"),
      el("div", { class: "cats" }, cats.map((c) =>
        el("button", { class: "cat", style: "--c:" + c.color, "aria-pressed": c.id === state.cat, title: c.desc, onclick: () => goCat(c.id) },
          el("span", { class: "dot" }),
          el("span", { class: "nm" }, c.name, el("small", null, c.en)),
          el("span", { class: "n" }, famsOf(c.id).length)))),
      el("h4", null, el("span", null, "模型家族"), el("span", null, list.length)),
      list.map((f) =>
        el("button", { class: "fam", "aria-current": f.id === state.fam && state.view === "timeline", title: f.name + " · " + f.org, onclick: () => goFam(f.id) },
          el("span", { class: "dot" }),
          el("span", { class: "nm" }, el("b", null, f.name), el("small", null, f.org)),
          el("span", { class: "lv", title: "最新:" + f.latest.v }, f.latest.v))),
      el("div", { class: "foot" }, "数据截至 ", el("b", null, FT.meta.dataAsOf), el("br"),
        `共 ${cats.length} 个大类 · ${fams.length} 个家族 · ${Object.keys(nodeById).length} 个版本节点`),
    ].flat());
  }
  function mobileNav() {
    return el("div", { class: "mnav" },
      el("select", { "aria-label": "大类", onchange: (e) => goCat(e.target.value) }, cats.map((c) => el("option", { value: c.id, selected: c.id === state.cat }, c.name))),
      el("select", { "aria-label": "家族", onchange: (e) => goFam(e.target.value) }, famsOf(state.cat).map((f) => el("option", { value: f.id, selected: f.id === state.fam }, f.name))));
  }

  /* ---------- 图例与工具 ---------- */
  function legend() {
    const s = (...k) => sv("svg", { width: 18, height: 18, viewBox: "-9 -9 18 18" }, ...k);
    return el("div", { class: "legend" },
      el("span", null, s(sv("circle", { class: "halo", r: 8.5 }), sv("circle", { class: "pt-full", r: 5 })), "有技术披露"),
      el("span", null, s(sv("circle", { class: "pt-light", r: 4.5 })), "无公开技术披露"),
      el("span", null, s(sv("circle", { class: "pt-full", r: 4 }), sv("circle", { class: "pulse", r: 6 })), "最前沿"));
  }
  function seg(opts, cur, on) {
    return el("div", { class: "seg", role: "group" }, opts.map(([v, label]) =>
      el("button", { "aria-pressed": v === cur, onclick: () => on(v) }, label)));
  }
  function orderSeg() {
    return seg([[true, "最新在上"], [false, "时间正序"]], state.desc, (v) => { state.desc = v; render(); });
  }

  /* ---------- 家族时间线(竖向) ---------- */
  function renderTimeline(root) {
    const f = famById[state.fam];
    const fullN = f.versions.filter((v) => v.full).length;
    const y0 = new Date(f.versions[0].ts).getUTCFullYear(), y1 = new Date(f.latest.ts).getUTCFullYear();
    root.append(
      el("div", { class: "head" },
        el("div", null, el("div", { class: "eyebrow" }, catById[f.cat].name), el("h1", null, f.name), el("div", { class: "org" }, f.org), el("p", null, f.desc)),
        el("div", { class: "stats" },
          el("div", null, el("b", null, f.versions.length), el("span", null, "版本节点")),
          el("div", null, el("b", null, fullN), el("span", null, "技术披露")),
          el("div", null, el("b", null, y0 === y1 ? y0 : y0 + "–" + String(y1).slice(2)), el("span", null, "时间跨度")))),
      el("div", { class: "bar" }, legend(),
        el("div", { class: "tools" }, orderSeg(),
          seg([[false, "全部节点"], [true, "仅看有技术披露"]], state.onlyFull, (v) => { state.onlyFull = v; state.sel = null; render(); }))));
    const list = shown(f);
    if (!list.length) { root.append(el("div", { class: "empty-tl" }, "该家族暂无有技术披露的节点")); return; }
    const narrow = innerWidth <= 760, GUT = narrow ? 72 : 132, SX = narrow ? 44 : 92;
    const wrap = el("div", { class: "vt", style: "--gut:" + GUT + "px" });
    const svg = sv("svg", { class: "vt-svg", "aria-hidden": "true" });
    const ul = el("div", { class: "vt-list", role: "list", "aria-label": f.name + " 版本时间线" });
    wrap.append(svg, ul);
    root.append(wrap);
    const yearRows = [], items = [];
    let prevY = null, prev = null;
    list.forEach((n) => {
      const yr = new Date(n.ts).getUTCFullYear();
      if (yr !== prevY) {
        const r = el("div", { class: "yr-row" });
        ul.append(r);
        yearRows.push({ yr, r, cnt: list.filter((x) => new Date(x.ts).getUTCFullYear() === yr).length });
        prevY = yr;
      }
      // 呼吸感间距:间隔越长越松,但最小间距固定,杜绝重叠
      const gapM = prev ? Math.abs(n.ts - prev.ts) / MONTH : 0;
      const mt = prev && new Date(prev.ts).getUTCFullYear() === yr ? 12 + Math.min(34, Math.sqrt(gapM) * 7) : 0;
      const pn = paperN(n);
      const card = el("button", {
        class: "vt-item " + (n.full ? "full" : "light") + (state.sel === n.key ? " sel" : ""), role: "listitem",
        style: "margin-top:" + mt.toFixed(0) + "px", "data-key": n.key,
        "aria-label": `${f.name} ${n.v},${fmtDate(n.d)}${n.full ? "" : ",无公开技术披露"}${n.front ? ",最前沿" : ""}`,
        onclick: () => select(n.key, { user: true }),
      },
        el("div", { class: "r1" }, el("span", { class: "v" }, n.v), el("span", { class: "d" }, n.d)),
        el("p", { class: "t" }, n.t),
        el("div", { class: "meta" },
          n.front && el("span", { class: "mt fr" }, "最前沿"),
          (gByNode[n.key] || []).filter((x) => x.role === FIRST).slice(0, 3).map((x) =>
            el("span", { class: "mt gf", style: "--g:" + gColor(x.e), title: "首次提出 " + (x.e.fullName || x.e.term) }, "首发 " + x.e.term)),
          n.full ? [n.arch && el("span", { class: "mt c" }, "架构"), n.train && el("span", { class: "mt c" }, "训练"),
            pn > 0 && el("span", { class: "mt" }, "论文/报告 " + pn), n.feat && n.feat.length > 0 && el("span", { class: "mt" }, "新功能 " + n.feat.length)]
            : el("span", { class: "mt nd" }, "无公开技术披露"),
          !n.full && n.links.length > 0 && el("span", { class: "mt" }, "公告 " + n.links.length)));
      ul.append(card);
      items.push({ n, card });
      prev = n;
    });
    drawSpine(svg, wrap, yearRows, items, SX, GUT);
  }
  function drawSpine(svg, wrap, yearRows, items, SX, GUT) {
    const W = wrap.clientWidth, H = wrap.scrollHeight;
    svg.setAttribute("width", W); svg.setAttribute("height", H);
    const pts = items.map(({ n, card }) => ({ n, y: card.offsetTop + 22, sel: state.sel === n.key }));
    const yFirst = pts[0].y, yLast = pts[pts.length - 1].y;
    svg.append(sv("line", { class: "spine", x1: SX, x2: SX, y1: Math.min(yearRows[0].r.offsetTop + 8, yFirst), y2: H - 6 }));
    svg.append(sv("line", { class: "spine-hot", x1: SX, x2: SX, y1: yFirst, y2: yLast }));
    yearRows.forEach(({ yr, r, cnt }) => {
      const y = r.offsetTop + r.offsetHeight - 14;
      svg.append(sv("line", { class: "ygrid", x1: SX + 10, x2: W, y1: y, y2: y }),
        sv("line", { class: "tick", x1: SX - 6, x2: SX + 6, y1: y, y2: y }),
        sv("text", { class: "ylab", style: SX < 60 ? "font-size:16px" : null, x: SX - 12, y: y + 7, "text-anchor": "end" }, yr),
        sv("text", { class: "ycnt", x: SX - 12, y: y + 22, "text-anchor": "end" }, cnt + " 版"));
    });
    pts.forEach(({ n, y, sel }) => {
      const x2 = GUT, mx = (SX + x2) / 2;
      svg.append(sv("path", { class: "leader" + (n.full ? "" : " light") + (sel ? " sel" : ""), d: `M${SX + 9},${y} C${mx},${y} ${mx},${y} ${x2},${y}` }));
      const g = sv("g", { transform: `translate(${SX},${y})` });
      if (n.full) g.append(sv("circle", { class: "halo", r: 11 }), sv("circle", { class: "pt-full", r: 6 }));
      else g.append(sv("circle", { r: 7, fill: "#fff" }), sv("circle", { class: "pt-light", r: 4.5 }));
      if (n.front) g.append(sv("circle", { class: "pulse", r: 9 }));
      if (sel) g.append(sv("circle", { class: "pt-sel", r: 14 }));
      svg.append(g);
    });
  }
  function step(d) {
    if (state.view !== "timeline") return;
    const list = shown(famById[state.fam]), i = list.findIndex((n) => n.key === state.sel);
    const nx = list[i < 0 ? 0 : i + d];
    if (nx) select(nx.key, { reveal: true });
  }
  function tip(e, n) {
    const t = $("#tip");
    t.replaceChildren(el("b", null, n.fam.name + " · " + n.v), el("span", null, fmtDate(n.d) + (n.full ? " · 有技术披露" : " · 无公开技术披露") + (n.front ? " · 最前沿" : "")), el("div", null, n.t));
    t.hidden = false;
    const x = Math.min(e.clientX + 14, innerWidth - 300), y = Math.min(e.clientY + 16, innerHeight - 120);
    t.style.left = x + "px"; t.style.top = y + "px";
  }
  const hideTip = () => ($("#tip").hidden = true);

  /* ---------- 大类图谱(竖向泳道) ---------- */
  function renderOverview(root) {
    const c = catById[state.cat], list = famsOf(c.id);
    const all = list.flatMap((f) => f.versions);
    root.append(el("div", { class: "head" },
      el("div", null, el("div", { class: "eyebrow" }, c.en), el("h1", null, c.name), el("p", null, c.desc + " " + c.rule)),
      el("div", { class: "stats" },
        el("div", null, el("b", null, list.length), el("span", null, "模型家族")),
        el("div", null, el("b", null, all.length), el("span", null, "版本节点")))));
    root.append(el("div", { class: "bar" }, legend(), el("div", { class: "tools" }, orderSeg())));
    const yA = new Date(Math.min(...all.map((n) => n.ts))).getUTCFullYear(), yB = new Date(Math.max(...all.map((n) => n.ts))).getUTCFullYear();
    const NM = (yB - yA + 1) * 12, ROW = 15, EMPTY = 5, PAD = 18;
    const mIdx = (n) => { const d = new Date(n.ts); return (d.getUTCFullYear() - yA) * 12 + d.getUTCMonth(); };
    // 每月高度 = 该月任一家族的最大发布数 × 行高,保证同列同月不重叠且各列时间对齐
    const mh = new Array(NM).fill(EMPTY);
    const byFam = list.map((f) => {
      const cnt = {};
      return f.versions.map((n) => { const m = mIdx(n); const k = (cnt[m] = (cnt[m] || 0) + 1) - 1; mh[m] = Math.max(mh[m], (k + 1) * ROW + 4); return { n, m, k }; });
    });
    const acc = [0]; mh.forEach((h, i) => (acc[i + 1] = acc[i] + h));
    const TOT = acc[NM], H = TOT + PAD * 2;
    const Y = (raw) => PAD + (state.desc ? TOT - raw : raw);
    const nodeY = (m, k) => Y(acc[m] + 2 + k * ROW + ROW / 2);
    const colW = 156, AX = 70, W = list.length * colW;
    const ov = el("div", { class: "ov", style: `grid-template-columns:${AX}px ${W}px;--c:${c.color}` });
    ov.append(el("div", { class: "ov-corner" }, state.desc ? "↓ 过去" : "↓ 现在"));
    ov.append(el("div", { class: "ov-head" }, list.map((f) =>
      el("button", { class: "ov-h" + (f.id === state.fam ? " cur" : ""), style: `width:${colW}px`, title: "进入 " + f.name + " 竖向时间线", onclick: () => goFam(f.id) },
        el("b", null, f.name), el("small", null, f.org), el("em", null, f.versions.length + " 版 · " + f.latest.v)))));
    const axis = sv("svg", { class: "ov-axis", width: AX, height: H });
    const body = sv("svg", { class: "ov-body", width: W, height: H, role: "group", "aria-label": c.name + " 图谱" });
    for (let y = yA; y <= yB; y++) {
      const a = Y(acc[(y - yA) * 12]), b = Y(acc[(y - yA + 1) * 12]), top = Math.min(a, b), hgt = Math.abs(b - a);
      if ((y - yA) % 2) body.append(sv("rect", { class: "band", x: 0, y: top, width: W, height: hgt }));
      body.append(sv("line", { class: "ygrid", x1: 0, x2: W, y1: top, y2: top }));
      axis.append(sv("line", { class: "ygrid", x1: AX - 12, x2: AX, y1: top, y2: top }), sv("text", { x: AX - 14, y: top + 18, "text-anchor": "end" }, y));
    }
    list.forEach((f, ci) => {
      const cx = ci * colW + 26;
      body.append(sv("line", { class: "col", x1: (ci + 1) * colW, x2: (ci + 1) * colW, y1: 0, y2: H }));
      const ys = byFam[ci].map(({ m, k }) => nodeY(m, k));
      body.append(sv("line", { class: "span", x1: cx, x2: cx, y1: Math.min(...ys), y2: Math.max(...ys) }));
      byFam[ci].forEach(({ n }, i) => {
        const cy = ys[i];
        const g = sv("g", { class: "node" + (state.sel === n.key ? " sel" : ""), tabindex: 0, role: "button", transform: `translate(${cx},${cy})`,
          "aria-label": `${f.name} ${n.v} ${n.d}${n.full ? "" : ",无公开技术披露"}`,
          onclick: () => select(n.key, { user: true }), onkeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(n.key, { user: true }); } },
          onmouseenter: (e) => tip(e, n), onmousemove: (e) => tip(e, n), onmouseleave: hideTip });
        g.append(sv("rect", { x: -10, y: -ROW / 2, width: colW - 22, height: ROW, fill: "transparent" }));
        if (n.full) g.append(sv("circle", { class: "halo", r: 7.5 }), sv("circle", { class: "pt-full", r: 4.5 }));
        else g.append(sv("circle", { r: 5, fill: "#fff" }), sv("circle", { class: "pt-light", r: 3.5 }));
        if (n.front) g.append(sv("circle", { class: "pulse", r: 7 }));
        g.append(sv("circle", { class: "pt-sel", r: 9.5 }));
        // 版本标签:按列宽截断,完整内容见 tooltip
        let lab = n.v; const max = colW - 44;
        while (lab.length > 1 && textW(lab, 11) > max) lab = lab.slice(0, -1);
        if (lab !== n.v) lab = lab.slice(0, -1) + "…";
        g.append(sv("text", { class: "lt", x: 12, y: 4, style: n.full || n.front ? "" : "fill:var(--muted)" }, lab));
        body.append(g);
      });
    });
    ov.append(axis, body);
    root.append(ov);
    root.append(el("p", { class: "note" }, "时间自上而下流淌,每列为一个模型家族;同月多次发布按行错开以避免重叠。点击列头进入该家族竖向时间线,点击节点查看详情。"));
    requestAnimationFrame(() => revealSelected(false));
  }

  /* ---------- 对比视图 ---------- */
  function renderCompare(root) {
    const c = catById[state.cat];
    const cand = famsOf(c.id).map((f) => f.latest).sort((a, b) => b.ts - a.ts);
    state.cmp.forEach((k) => { const n = nodeById[k]; if (n && !cand.includes(n)) cand.push(n); });
    if (!state.cmp.length) { state.cmp = cand.slice(0, 4).map((n) => n.key); writeHash(); }
    root.append(el("div", { class: "head" }, el("div", null, el("div", { class: "eyebrow" }, c.name), el("h1", null, "前沿对比"),
      el("p", null, "默认列出本大类最新发布的前沿版本,最多同时对比 4 个;也可在详情卡片中把任意历史版本加入对比。"))));
    root.append(el("div", { class: "chips" }, cand.map((n) =>
      el("button", { class: "chip", style: "--c:" + catById[n.fam.cat].color, "aria-pressed": state.cmp.includes(n.key), onclick: () => toggleCmp(n.key) },
        n.fam.name, el("small", null, n.v)))));
    const cols = state.cmp.map((k) => nodeById[k]).filter(Boolean);
    if (!cols.length) { root.append(el("div", { class: "empty-cmp" }, "请选择上方版本加入对比")); return; }
    const NA = () => el("span", { class: "na" }, "官方未披露");
    const rows = [
      ["发布时间", (n) => el("span", { class: "d" }, fmtDate(n.d))],
      ["披露状态", (n) => el("span", { class: "tag" + (n.full ? " full" : " nd"), style: "--c:" + catById[n.fam.cat].color }, n.full ? "有技术披露" : "无公开技术披露")],
      ["核心定位", (n) => n.t],
      ["效果亮点", (n) => n.hl || NA()],
      ["新增功能", (n) => (n.feat ? el("ul", null, n.feat.map((x) => el("li", null, x))) : "—")],
      ["架构 / 结构", (n) => n.arch || NA()],
      ["训练方法", (n) => n.train || NA()],
      ["链接", (n) => (n.links.length ? el("div", null, n.links.map((l) => el("div", null, el("a", { href: l.url, target: "_blank", rel: "noopener noreferrer" }, l.label + " ↗")))) : "—")],
    ];
    const grid = el("div", { class: "cmp", style: `grid-template-columns:96px repeat(${cols.length},minmax(0,1fr));--n:${cols.length}` });
    grid.append(el("div", { class: "cell rowh" }, ""));
    cols.forEach((n) => grid.append(el("div", { class: "cell colh", style: "--c:" + catById[n.fam.cat].color },
      el("div", { class: "org" }, n.fam.name + " · " + n.fam.org),
      el("h3", { title: "在竖向时间线中定位", onclick: () => { state.view = "timeline"; state.onlyFull = state.onlyFull && n.full; select(n.key, { reveal: true }); } }, n.v),
      el("button", { class: "x", "aria-label": "移除", onclick: () => toggleCmp(n.key) }, "✕"))));
    rows.forEach(([h, fn]) => {
      grid.append(el("div", { class: "cell rowh" }, h));
      cols.forEach((n) => grid.append(el("div", { class: "cell", style: "--c:" + catById[n.fam.cat].color }, fn(n))));
    });
    root.append(grid);
  }
  function toggleCmp(key) {
    const i = state.cmp.indexOf(key);
    if (i >= 0) state.cmp.splice(i, 1);
    else { if (state.cmp.length >= 4) state.cmp.shift(); state.cmp.push(key); }
    render({ keepScroll: true });
  }

  /* ---------- 详情卡片 ---------- */
  function setDrawer(open) {
    state.drawer = open;
    $("#detail").classList.toggle("open", open);
    $("#scrim").hidden = !(open && matchMedia("(max-width:1180px)").matches);
  }
  function renderDetail() {
    const d = $("#detail");
    const n = state.sel && nodeById[state.sel];
    if (!n) { d.replaceChildren(el("div", { class: "hint" }, "选择一个节点查看详细技术卡片")); setDrawer(false); return; }
    const c = catById[n.fam.cat].color, vs = n.fam.versions, i = vs.indexOf(n);
    d.style.setProperty("--c", c);
    const sec = (title, body) => el("div", { class: "sec" }, el("h3", null, title), body);
    const NA = () => el("p", { class: "na" }, "官方未披露");
    const kids = [
      el("button", { class: "close", "aria-label": "关闭详情", onclick: () => setDrawer(false) }, "✕"),
      el("div", { class: "dh" },
        el("div", { class: "fm" }, el("span", { class: "dot" }), n.fam.name + " · " + n.fam.org),
        el("h2", null, n.v),
        el("div", { class: "date" }, fmtDate(n.d) + " · 第 " + (i + 1) + " / " + vs.length + " 版")),
      el("div", { class: "tags" },
        n.front && el("span", { class: "tag front" }, "最前沿"),
        el("span", { class: "tag" + (n.full ? " full" : " nd") }, n.full ? "有技术披露" : "无公开技术披露"),
        el("span", { class: "tag" }, catById[n.fam.cat].name)),
      el("p", { class: "tl" }, n.t),
    ];
    if (n.full) {
      kids.push(
        n.hl && sec("效果亮点", el("p", null, n.hl)),
        n.feat && sec("新增功能", el("ul", null, n.feat.map((x) => el("li", null, x)))),
        sec("架构 / 结构变化", n.arch ? el("p", null, n.arch) : NA()),
        sec("训练方法", n.train ? el("p", null, n.train) : NA()));
      if (n.note) kids.push(sec("备注", el("p", null, n.note)));
      kids.push(sec("技术报告 / 论文 / 博客", n.links.length ? linkList(n) : el("p", { class: "na" }, "暂无可核实的官方链接")));
    } else {
      if (n.hl) kids.push(sec("效果亮点", el("p", null, n.hl)));
      if (n.feat) kids.push(sec("新增功能", el("ul", null, n.feat.map((x) => el("li", null, x)))));
      kids.push(el("div", { class: "undisc" }, el("b", null, "无公开技术披露"), "官方未提供该版本的技术报告或结构、训练细节;此处仅保留节点,不作推测。"));
      if (n.note) kids.push(sec("备注", el("p", null, n.note)));
      if (n.links.length) kids.push(sec("官方发布公告", linkList(n)));
    }
    const gl = (gByNode[n.key] || []).slice().sort((a, b) => (b.role === FIRST) - (a.role === FIRST));
    if (gl.length) kids.push(sec("关联技术词条与首次出处", el("div", { class: "gref" }, gl.map(({ e, role }) =>
      el("a", { class: "gref-i" + (role === FIRST ? " first" : ""), href: gHref(e), style: "--g:" + gColor(e) },
        el("span", { class: "gref-t" }, el("span", { class: "dot", style: "--c:" + gColor(e) }), el("b", null, e.term), role && el("em", null, role)),
        el("small", null, "首次提出:" + [e.firstDate, e.firstBy].filter(Boolean).join(" · ")))))));
    kids.push(el("div", { class: "acts" },
      el("button", { disabled: i === 0, onclick: () => select(vs[i - 1].key, { reveal: true }) }, "← 更早"),
      el("button", { class: "pri", onclick: () => { if (!state.cmp.includes(n.key)) { if (state.cmp.length >= 4) state.cmp.shift(); state.cmp.push(n.key); } state.view = "compare"; state.cat = n.fam.cat; setDrawer(false); render(); } }, "加入对比"),
      el("button", { disabled: i === vs.length - 1, onclick: () => select(vs[i + 1].key, { reveal: true }) }, "更新 →")));
    const st = d.scrollTop, same = d.dataset.key === n.key;
    d.replaceChildren(...kids.filter(Boolean));
    d.dataset.key = n.key;
    d.scrollTop = same ? st : 0;
    setDrawer(state.drawer);
  }
  function linkList(n) {
    return el("div", { class: "lk" }, n.links.map((l) =>
      el("a", { href: l.url, target: "_blank", rel: "noopener noreferrer" }, el("span", null, l.label), el("span", null, "↗"))));
  }

  /* ---------- 搜索 ---------- */
  const qEl = $("#q"), resEl = $("#results");
  let resIdx = -1, resList = [];
  function search(q) {
    q = q.trim().toLowerCase();
    if (!q) return [];
    const out = [];
    gList.forEach((e) => {
      const h = [e.term, e.fullName, (e.aliases || []).join(" "), e.firstBy, e.originWork, e.summary, e.mechanism].join(" ").toLowerCase();
      if (h.includes(q)) out.push({ type: "gl", e, score: (e.term + " " + (e.aliases || []).join(" ")).toLowerCase().includes(q) ? 0 : 1 });
    });
    fams.forEach((f) => {
      const fh = (f.name + " " + f.org + " " + f.desc).toLowerCase();
      if (fh.includes(q)) out.push({ type: "fam", f });
      f.versions.forEach((n) => {
        const h = [n.v, n.t, n.hl, n.arch, n.train, n.note, (n.feat || []).join(" "), f.name, f.org].join(" ").toLowerCase();
        if (h.includes(q)) out.push({ type: "node", n, score: n.v.toLowerCase().includes(q) ? 0 : 1 });
      });
    });
    const rank = { gl: 0, fam: 1, node: 2 };
    out.sort((a, b) => (a.type === b.type ? (a.score || 0) - (b.score || 0) : rank[a.type] - rank[b.type]));
    const g = out.filter((r) => r.type === "gl").slice(0, 6);
    return g.concat(out.filter((r) => r.type !== "gl").slice(0, 30 - g.length));
  }
  function showResults() {
    resList = search(qEl.value);
    resIdx = resList.length ? 0 : -1;
    if (!qEl.value.trim()) { resEl.hidden = true; return; }
    resEl.hidden = false;
    const rows = [];
    let grp = null;
    resList.forEach((r, i) => {
      const gname = r.type === "gl" ? "技术出处 · 首次提出" : "模型家族与版本";
      if (gname !== grp && gList.length && resList.some((x) => x.type === "gl")) rows.push(el("div", { class: "rg" }, gname));
      grp = gname;
      rows.push(resRow(r, i));
    });
    resEl.replaceChildren(...(rows.length ? rows : [el("div", { class: "empty" }, "没有匹配结果")]));
  }
  function resRow(r, i) {
    if (r.type === "gl") {
      const e = r.e;
      return el("button", { class: "r gl" + (i === 0 ? " on" : ""), onclick: () => pick(r) },
        el("span", { class: "dot", style: "--c:" + gColor(e) }),
        el("span", { class: "gl-b" },
          el("span", { class: "gl-h" }, el("b", null, e.term), e.isNew && el("span", { class: "newt" }, "新术语"), el("small", null, e.firstDate || "")),
          el("span", { class: "gl-o" }, "首次提出:" + [e.firstDate, e.originWork].filter(Boolean).join(" · ") + (e.firstBy ? "(" + e.firstBy + ")" : "")),
          e.summary && el("span", { class: "gl-s" }, e.summary)));
    }
    {
      const f = r.type === "fam" ? r.f : r.n.fam, color = catById[f.cat].color;
      return el("button", { class: "r" + (i === 0 ? " on" : ""), onclick: () => pick(r) },
        el("span", { class: "dot", style: "--c:" + color }),
        el("span", null, r.type === "fam" ? f.name + " (家族)" : f.name + " · " + r.n.v),
        el("small", null, r.type === "fam" ? f.org : r.n.d));
    }
  }
  function pick(r) {
    if (r.type === "gl") { location.href = gHref(r.e); return; }
    resEl.hidden = true; qEl.value = ""; qEl.blur();
    state.view = "timeline";
    if (r.type === "fam") goFam(r.f.id);
    else { if (!r.n.full) state.onlyFull = false; select(r.n.key, { reveal: true, user: true }); }
  }
  qEl.addEventListener("input", showResults);
  qEl.addEventListener("keydown", (e) => {
    const items = resEl.querySelectorAll(".r");
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!items.length) return;
      items[resIdx] && items[resIdx].classList.remove("on");
      resIdx = (resIdx + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      items[resIdx].classList.add("on"); items[resIdx].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && resList[resIdx]) pick(resList[resIdx]);
    else if (e.key === "Escape") { resEl.hidden = true; qEl.blur(); }
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".search")) resEl.hidden = true; });
  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement !== qEl && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); qEl.focus(); }
    else if (e.key === "Escape") { if (state.drawer) setDrawer(false); }
    else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && state.view === "timeline" && !/input|textarea|select/i.test(document.activeElement.tagName)) {
      e.preventDefault(); step(e.key === "ArrowDown" ? 1 : -1);
    }
  });

  /* ---------- 视图切换 & 启动 ---------- */
  document.querySelectorAll("#views button").forEach((b) => (b.onclick = () => { state.view = b.dataset.view; state.drawer = false; render(); }));
  let rt;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { if (state.view !== "compare") render({ keepScroll: true }); }, 150); });
  $("#scrim").onclick = () => setDrawer(false);
  $("#asof").textContent = "数据截至 " + FT.meta.dataAsOf;
  addEventListener("hashchange", () => { readHash(); render({ keepScroll: true }); });
  readHash();
  document.title = `前沿追踪 · ${fams.length} 个模型家族 · 数据截至 ${FT.meta.dataAsOf}`;
  render();
})();
