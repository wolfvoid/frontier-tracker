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
    f.versions.forEach((n, i) => {
      n.fam = f;
      n.key = f.id + "::" + i;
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

  /* ---------- 状态 ---------- */
  const state = { view: "timeline", cat: cats[0].id, fam: null, sel: null, cmp: [], ppm: 30, q: "" };
  state.fam = famsOf(state.cat)[0].id;
  const catColor = () => catById[state.cat].color;

  function readHash() {
    const p = new URLSearchParams(location.hash.slice(1));
    if (famById[p.get("fam")]) { state.fam = p.get("fam"); state.cat = famById[state.fam].cat; }
    else if (catById[p.get("cat")]) { state.cat = p.get("cat"); state.fam = famsOf(state.cat)[0].id; }
    if (["timeline", "overview", "compare"].includes(p.get("view"))) state.view = p.get("view");
    if (nodeById[p.get("node")]) state.sel = p.get("node");
    if (p.get("cmp")) state.cmp = p.get("cmp").split(",").filter((k) => nodeById[k]).slice(0, 4);
  }
  function writeHash() {
    const p = new URLSearchParams({ view: state.view, fam: state.fam });
    if (state.sel) p.set("node", state.sel);
    if (state.cmp.length) p.set("cmp", state.cmp.join(","));
    history.replaceState(null, "", "#" + p.toString());
  }

  /* ---------- 主题 ---------- */
  function setTheme(t) {
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem("ft-theme", t); } catch (e) {}
  }
  try { const t = localStorage.getItem("ft-theme"); if (t) setTheme(t); } catch (e) {}
  $("#theme").onclick = () => setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");

  /* ---------- 渲染入口 ---------- */
  function render(opts) {
    writeHash();
    document.querySelectorAll("#views button").forEach((b) => b.setAttribute("aria-selected", b.dataset.view === state.view));
    document.body.style.setProperty("--c", catColor());
    renderSide();
    const main = $("#main");
    const keep = opts && opts.keepScroll;
    const top = main.scrollTop;
    main.replaceChildren();
    if (state.view === "timeline") renderTimeline(main);
    else if (state.view === "overview") renderOverview(main);
    else renderCompare(main);
    if (keep) main.scrollTop = top;
    renderDetail();
  }
  function select(key, o) {
    state.sel = key;
    if (key) { const f = nodeById[key].fam; state.fam = f.id; state.cat = f.cat; }
    render({ keepScroll: true });
    if (o && o.reveal) revealSelected(true);
  }
  function revealSelected(smooth) {
    const c = $(".canvas"), n = c && c.querySelector(".node.sel");
    if (!n) return;
    const x = +n.dataset.x;
    c.scrollTo({ left: Math.max(0, x - c.clientWidth / 2), behavior: smooth ? "smooth" : "auto" });
  }

  /* ---------- 侧栏 ---------- */
  function renderSide() {
    const side = $("#side");
    side.replaceChildren(...[
      el("div", { class: "cats" }, cats.map((c) =>
        el("button", { class: "cat", style: "--c:" + c.color, "aria-pressed": c.id === state.cat, title: c.desc, onclick: () => {
          state.cat = c.id; state.fam = famsOf(c.id)[0].id; state.sel = null;
          render();
        } }, el("span", { class: "dot", style: "--c:" + c.color }),
          el("span", { class: "nm" }, c.name, el("small", null, c.en)),
          el("span", { class: "n" }, famsOf(c.id).length))
      )),
      el("h4", null, "模型家族"),
      famsOf(state.cat).map((f) =>
        el("button", { class: "fam", style: "--c:" + catColor(), "aria-current": f.id === state.fam && state.view === "timeline", onclick: () => {
          state.fam = f.id; state.sel = null; state.view = "timeline"; render();
        } }, el("span", { class: "dot", style: "--c:" + catColor() }),
          el("span", { class: "nm" }, el("b", null, f.name), el("small", null, f.org)),
          el("span", { class: "lv", title: f.latest.v }, f.latest.v))
      )
    ].flat());
  }

  /* ---------- 家族时间线 ---------- */
  function legend() {
    const c = catColor();
    const dotFull = sv("svg", { width: 16, height: 16 }, sv("circle", { cx: 8, cy: 8, r: 6, fill: c }));
    const dotLight = sv("svg", { width: 16, height: 16 }, sv("circle", { cx: 8, cy: 8, r: 4.5, fill: "none", stroke: c, "stroke-width": 1.6 }));
    return el("div", { class: "legend" },
      el("span", null, dotFull, "有技术披露的完整节点"),
      el("span", null, dotLight, "无公开技术披露(仅保留节点)"));
  }

  function renderTimeline(root) {
    const f = famById[state.fam], c = catColor();
    const fullN = f.versions.filter((v) => v.full).length;
    const y0 = new Date(f.versions[0].ts).getUTCFullYear(), y1 = new Date(f.latest.ts).getUTCFullYear();
    root.append(
      el("div", { class: "head" },
        el("div", null, el("h1", null, f.name), el("div", { class: "org" }, f.org + " · " + catById[f.cat].name), el("p", null, f.desc)),
        el("div", { class: "stats" },
          el("div", null, el("b", null, f.versions.length), el("span", null, "版本节点")),
          el("div", null, el("b", null, fullN), el("span", null, "完整披露")),
          el("div", null, el("b", null, y0 === y1 ? y0 : y0 + "–" + y1), el("span", null, "跨度")))),
      el("div", { class: "bar" }, legend(),
        el("div", { class: "btns" },
          el("button", { onclick: () => { state.ppm = Math.max(10, state.ppm * 0.8); render({ keepScroll: true }); }, title: "缩小" }, "－"),
          el("button", { onclick: () => { state.ppm = Math.min(120, state.ppm * 1.25); render({ keepScroll: true }); }, title: "放大" }, "＋"),
          el("button", { onclick: () => { state.ppm = 0; render(); } }, "适应宽度"))));
    const canvas = el("div", { class: "canvas", style: "--c:" + c });
    root.append(canvas);
    const W = Math.max(canvas.clientWidth || root.clientWidth - 52 || 900, 600);
    drawTimeline(canvas, f, W);
    root.append(el("p", { class: "ov-note", style: "margin-top:14px" }, "点击节点查看详情;← → 键在节点间移动;实心点为完整披露节点,空心点为仅保留的轻量节点。"));
    if (state.sel && nodeById[state.sel].fam === f) revealSelected();
    else canvas.scrollLeft = canvas.scrollWidth;
  }

  function drawTimeline(canvas, f, viewW) {
    const vs = f.versions, pad = 70, H = 440, mid = 215;
    const t0 = vs[0].ts - 2 * MONTH, t1 = f.latest.ts + 4 * MONTH;
    if (!state.ppm) state.ppm = Math.max(10, Math.min(120, (viewW - pad * 2) / ((t1 - t0) / MONTH)));
    const ppm = state.ppm;
    const W = Math.max(viewW, pad * 2 + ((t1 - t0) / MONTH) * ppm);
    const X = (t) => pad + ((t - t0) / MONTH) * ppm;
    const svg = sv("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "group", "aria-label": f.name + " 发布时间线" });
    // 年份网格
    for (let y = new Date(t0).getUTCFullYear(); y <= new Date(t1).getUTCFullYear() + 1; y++) {
      const x = X(Date.UTC(y, 0, 1));
      if (x < 0 || x > W) continue;
      svg.append(sv("line", { class: "grid", x1: x, x2: x, y1: 16, y2: H - 30 }), sv("text", { class: "yr", x: x + 6, y: H - 12 }, y));
    }
    svg.append(sv("line", { class: "axis", x1: pad - 30, x2: X(t1), y1: mid, y2: mid }));
    // 标签泳道: 上1 下1 上2 下2 上3 下3
    const lanes = [-1, 1, -2, 2, -3, 3].map((l) => ({ l, right: -1e9 }));
    const items = vs.map((n) => {
      const w = Math.max(92, textW(n.v, 12) + 26), x = X(n.ts);
      let lane = lanes.find((k) => k.right + 10 < x - w / 2);
      if (!lane) lane = lanes.reduce((a, b) => (a.right < b.right ? a : b));
      lane.right = x + w / 2;
      return { n, x, w, l: lane.l };
    });
    const layer1 = sv("g"), layer2 = sv("g");
    svg.append(layer1, layer2);
    items.forEach(({ n, x, w, l }) => {
      const ly = mid + l * 62 - (l < 0 ? 22 : -22) + (l < 0 ? 0 : 0);
      const boxY = l < 0 ? mid + l * 62 - 14 : mid + l * 62 - 8;
      layer1.append(sv("line", { class: "leader", x1: x, x2: x, y1: mid, y2: l < 0 ? boxY + 40 : boxY }));
      const g = sv("g", { class: "node lab " + (n.full ? "full" : "light") + (state.sel === n.key ? " sel" : ""), tabindex: 0, role: "button",
        "data-key": n.key, "data-x": x, "aria-label": `${f.name} ${n.v} ${n.d}${n.full ? "" : ",无公开技术披露"}`,
        onclick: () => select(n.key), onkeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(n.key); } else if (e.key === "ArrowRight") { e.preventDefault(); step(n, 1); } else if (e.key === "ArrowLeft") { e.preventDefault(); step(n, -1); } },
        onmouseenter: (e) => tip(e, n), onmousemove: (e) => tip(e, n), onmouseleave: () => ($("#tip").hidden = true) });
      g.append(
        sv("rect", { x: x - w / 2, y: boxY, width: w, height: 40, rx: 9 }),
        sv("text", { class: "v", x: x, y: boxY + 17, "text-anchor": "middle" }, n.v),
        sv("text", { class: "d", x: x, y: boxY + 32, "text-anchor": "middle" }, n.d));
      layer2.append(g);
      // 轴上的点
      const pt = sv("g", { class: "node", style: "pointer-events:none" });
      if (n.full) pt.append(sv("circle", { class: "halo", cx: x, cy: mid, r: 15 }), sv("circle", { class: "pt-full", cx: x, cy: mid, r: 8 }));
      else pt.append(sv("circle", { class: "pt-light", cx: x, cy: mid, r: 5 }));
      if (n.front) pt.append(sv("circle", { class: "front", cx: x, cy: mid, r: 10 }));
      layer2.append(pt);
      if (n.front) {
        const bx = x - 30, by = l < 0 ? mid + 16 : mid - 34;
        layer2.append(sv("g", { style: "pointer-events:none" }, sv("rect", { class: "badge", x: bx, y: by, width: 60, height: 18, rx: 9 }), sv("text", { class: "badge-t", x: x, y: by + 12.5, "text-anchor": "middle" }, "最前沿")));
      }
    });
    canvas.replaceChildren(svg);
  }
  function step(n, d) {
    const vs = n.fam.versions, i = vs.indexOf(n) + d;
    if (vs[i]) { select(vs[i].key, { reveal: true }); const t = $(`.node[data-key="${vs[i].key}"]`); t && t.focus(); }
  }
  function tip(e, n) {
    const t = $("#tip");
    t.replaceChildren(el("b", null, n.fam.name + " · " + n.v), el("span", null, fmtDate(n.d) + (n.full ? "" : " · 无公开技术披露")), el("div", null, n.t));
    t.hidden = false;
    const x = Math.min(e.clientX + 14, innerWidth - 300), y = Math.min(e.clientY + 16, innerHeight - 110);
    t.style.left = x + "px"; t.style.top = y + "px";
  }

  /* ---------- 大类图谱(泳道) ---------- */
  function renderOverview(root) {
    const c = catById[state.cat], list = famsOf(c.id);
    root.append(el("div", { class: "head" }, el("div", null, el("h1", null, c.name), el("div", { class: "org" }, c.en), el("p", null, c.desc + " " + c.rule))));
    root.append(el("div", { class: "bar" }, legend(), el("span", null, "点击行名进入家族时间线,点击节点查看详情")));
    const canvas = el("div", { class: "canvas", style: "--c:" + c.color });
    root.append(canvas);
    const all = list.flatMap((f) => f.versions);
    const t0 = Math.min(...all.map((n) => n.ts)) - 2 * MONTH, t1 = Math.max(...all.map((n) => n.ts)) + 8 * MONTH;
    const left = 190, rowH = 52, top = 34;
    const W = Math.max(canvas.clientWidth || 900, 760), H = top + list.length * rowH + 16;
    const X = (t) => left + ((t - t0) / (t1 - t0)) * (W - left - 30);
    const svg = sv("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}` });
    for (let y = new Date(t0).getUTCFullYear() + 1; y <= new Date(t1).getUTCFullYear(); y++) {
      const x = X(Date.UTC(y, 0, 1));
      svg.append(sv("line", { class: "grid", x1: x, x2: x, y1: top - 8, y2: H - 8 }), sv("text", { class: "yr", x: x + 5, y: 22 }, y));
    }
    list.forEach((f, i) => {
      const cy = top + i * rowH + rowH / 2;
      const g = sv("g", { class: "row" });
      g.append(sv("rect", { class: "rowbg", x: 6, y: cy - rowH / 2 + 2, width: W - 12, height: rowH - 4, rx: 10 }),
        sv("text", { class: "rl", x: 18, y: cy - 2, onclick: () => { state.fam = f.id; state.sel = null; state.view = "timeline"; render(); } }, f.name),
        sv("text", { class: "rs", x: 18, y: cy + 13 }, f.org),
        sv("line", { class: "span", x1: X(f.versions[0].ts), x2: X(f.latest.ts), y1: cy, y2: cy }));
      f.versions.forEach((n) => {
        const x = X(n.ts);
        const ng = sv("g", { class: "node" + (state.sel === n.key ? " sel" : ""), tabindex: 0, role: "button", "aria-label": `${f.name} ${n.v}`,
          onclick: () => select(n.key), onkeydown: (e) => { if (e.key === "Enter") select(n.key); },
          onmouseenter: (e) => tip(e, n), onmousemove: (e) => tip(e, n), onmouseleave: () => ($("#tip").hidden = true) });
        ng.append(sv("circle", { cx: x, cy, r: 11, fill: "transparent" }));
        if (n.full) ng.append(sv("circle", { class: "halo", cx: x, cy, r: 10 }), sv("circle", { class: "pt-full", cx: x, cy, r: 5.5 }));
        else ng.append(sv("circle", { class: "pt-light", cx: x, cy, r: 3.8 }));
        if (n.front) ng.append(sv("circle", { class: "front", cx: x, cy, r: 7 }));
        g.append(ng);
      });
      g.append(sv("text", { class: "lt", x: X(f.latest.ts) + 14, y: cy + 4 }, f.latest.v));
      svg.append(g);
    });
    canvas.append(svg);
  }

  /* ---------- 对比视图 ---------- */
  function renderCompare(root) {
    const c = catById[state.cat];
    const cand = famsOf(c.id).map((f) => f.latest);
    state.cmp.forEach((k) => { const n = nodeById[k]; if (n && !cand.includes(n) && n.fam.cat === c.id) cand.push(n); });
    if (!state.cmp.length) state.cmp = cand.slice().sort((a, b) => b.ts - a.ts).slice(0, 3).map((n) => n.key);
    root.append(el("div", { class: "head" }, el("div", null, el("h1", null, "前沿对比"), el("div", { class: "org" }, c.name + " · 最多同时对比 4 个版本"),
      el("p", null, "默认列出各家族当前最前沿版本;也可在详情卡片中把任意历史版本加入对比。"))));
    root.append(el("div", { class: "chips" }, cand.map((n) =>
      el("button", { class: "chip", style: "--c:" + c.color, "aria-pressed": state.cmp.includes(n.key), onclick: () => toggleCmp(n.key) },
        n.fam.name, el("small", null, n.v)))));
    const cols = state.cmp.map((k) => nodeById[k]).filter(Boolean);
    if (!cols.length) { root.append(el("div", { class: "empty-cmp" }, "请选择上方版本加入对比")); return; }
    const NA = el("span", { class: "na" }, "官方未披露 / 不适用");
    const rows = [
      ["发布时间", (n) => fmtDate(n.d)],
      ["披露状态", (n) => (n.full ? "有技术披露" : "无公开技术披露")],
      ["核心定位", (n) => n.t],
      ["效果亮点", (n) => n.hl || (n.full ? NA.cloneNode(true) : "—")],
      ["新增功能", (n) => (n.feat ? el("ul", null, n.feat.map((x) => el("li", null, x))) : "—")],
      ["架构 / 结构", (n) => n.arch || (n.full ? NA.cloneNode(true) : "—")],
      ["训练方法", (n) => n.train || (n.full ? NA.cloneNode(true) : "—")],
      ["链接", (n) => (n.links.length ? el("div", null, n.links.map((l) => el("div", null, el("a", { href: l.url, target: "_blank", rel: "noopener noreferrer" }, l.label)))) : "—")],
    ];
    const grid = el("div", { class: "cmp", style: `grid-template-columns:110px repeat(${cols.length},minmax(0,1fr));--c:${c.color}` });
    grid.append(el("div", { class: "cell rowh" }, ""));
    cols.forEach((n) => grid.append(el("div", { class: "cell colh" }, el("div", { class: "org", style: "color:var(--muted);font-size:12px" }, n.fam.org),
      el("h3", { onclick: () => { state.view = "timeline"; select(n.key, { reveal: true }); } }, n.fam.name + " " + n.v),
      el("button", { class: "x", "aria-label": "移除", onclick: () => toggleCmp(n.key) }, "✕"))));
    rows.forEach(([h, fn]) => {
      grid.append(el("div", { class: "cell rowh" }, h));
      cols.forEach((n) => grid.append(el("div", { class: "cell" }, fn(n))));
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
  function renderDetail() {
    const d = $("#detail");
    const n = state.sel && nodeById[state.sel];
    d.classList.toggle("empty", !n);
    if (!n) {
      d.style.setProperty("--c", catColor());
      d.replaceChildren(el("div", { class: "hint" },
        (() => { const s = sv("svg", { width: 40, height: 40, viewBox: "0 0 24 24" }, sv("path", { d: "M3 17 9 9l4 5 3-4 5 7", fill: "none", stroke: "currentColor", "stroke-width": 1.4, "stroke-linecap": "round", "stroke-linejoin": "round" })); return s; })(),
        el("div", null, "选择一个节点查看详细技术卡片")));
      return;
    }
    const c = catById[n.fam.cat].color, vs = n.fam.versions, i = vs.indexOf(n);
    d.style.setProperty("--c", c);
    const sec = (title, body) => el("div", { class: "sec" }, el("h3", null, title), body);
    const NA = () => el("p", { class: "na" }, "官方未披露");
    const kids = [
      el("div", { class: "dh" },
        el("div", { class: "fm" }, el("span", { class: "dot" }), n.fam.name + " · " + n.fam.org),
        el("h2", null, n.v),
        el("div", { class: "date" }, fmtDate(n.d))),
      el("div", { class: "tags" },
        n.front && el("span", { class: "tag front" }, "最前沿"),
        el("span", { class: "tag" + (n.full ? " full" : "") }, n.full ? "有技术披露" : "无公开技术披露"),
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
      kids.push(el("div", { class: "undisc" }, el("b", null, "无公开技术披露"), "该版本为迭代发布,官方未提供对应的技术报告或结构、训练细节;此处仅保留节点,不作推测。"));
      if (n.links.length) kids.push(sec("官方发布公告", linkList(n)));
    }
    kids.push(el("div", { class: "acts" },
      el("button", { disabled: i === 0, onclick: () => select(vs[i - 1].key, { reveal: true }) }, "← 上一版本"),
      el("button", { class: "pri", onclick: () => { if (!state.cmp.includes(n.key)) { if (state.cmp.length >= 4) state.cmp.shift(); state.cmp.push(n.key); } state.view = "compare"; state.cat = n.fam.cat; render(); } }, "加入对比"),
      el("button", { disabled: i === vs.length - 1, onclick: () => select(vs[i + 1].key, { reveal: true }) }, "下一版本 →")));
    d.replaceChildren(...kids.filter(Boolean));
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
    fams.forEach((f) => {
      const fh = (f.name + " " + f.org + " " + f.desc).toLowerCase();
      if (fh.includes(q)) out.push({ type: "fam", f });
      f.versions.forEach((n) => {
        const h = [n.v, n.t, n.hl, n.arch, n.train, n.note, (n.feat || []).join(" "), f.name, f.org].join(" ").toLowerCase();
        if (h.includes(q)) out.push({ type: "node", n, score: n.v.toLowerCase().includes(q) ? 0 : 1 });
      });
    });
    return out.sort((a, b) => (a.type === b.type ? (a.score || 0) - (b.score || 0) : a.type === "fam" ? -1 : 1)).slice(0, 30);
  }
  function showResults() {
    resList = search(qEl.value);
    resIdx = resList.length ? 0 : -1;
    if (!qEl.value.trim()) { resEl.hidden = true; return; }
    resEl.hidden = false;
    resEl.replaceChildren(...(resList.length ? resList.map((r, i) => {
      const f = r.type === "fam" ? r.f : r.n.fam, color = catById[f.cat].color;
      return el("button", { class: "r" + (i === 0 ? " on" : ""), onclick: () => pick(r) },
        el("span", { class: "dot", style: "--c:" + color }),
        el("span", null, r.type === "fam" ? f.name + " (家族)" : f.name + " · " + r.n.v),
        el("small", null, r.type === "fam" ? f.org : r.n.d));
    }) : [el("div", { class: "empty" }, "没有匹配结果")]));
  }
  function pick(r) {
    resEl.hidden = true; qEl.value = ""; qEl.blur();
    state.view = "timeline";
    if (r.type === "fam") { state.fam = r.f.id; state.cat = r.f.cat; state.sel = null; render(); }
    else { state.sel = r.n.key; state.fam = r.n.fam.id; state.cat = r.n.fam.cat; render(); revealSelected(); }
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
    else if (e.key === "Escape" && state.sel && document.activeElement === document.body) { state.sel = null; render({ keepScroll: true }); }
  });

  /* ---------- 视图切换 & 启动 ---------- */
  document.querySelectorAll("#views button").forEach((b) => (b.onclick = () => { state.view = b.dataset.view; render(); }));
  let rt;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { if (state.view !== "compare") render({ keepScroll: true }); }, 150); });
  addEventListener("hashchange", () => { readHash(); render({ keepScroll: true }); });
  readHash();
  document.title = `前沿追踪 · ${fams.length} 个模型家族 · 数据截至 ${FT.meta.dataAsOf}`;
  render();
})();
