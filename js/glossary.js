/* 前沿追踪 · 技术词典与出处(无依赖,纯 DOM + SVG) */
(function () {
  "use strict";
  const FT = window.FT || {};
  const SVGNS = "http://www.w3.org/2000/svg";
  const $ = (s, r = document) => r.querySelector(s);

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
    for (const k in attrs || {}) { const v = attrs[k]; if (v != null && v !== false) n.setAttribute(k, v); }
    kids.flat().forEach((c) => c != null && c !== false && n.append(c.nodeType ? c : document.createTextNode(c)));
    return n;
  }
  const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : null);
  const parseDate = (d) => {
    if (!d) return NaN;
    const [y, m, dd] = String(d).split("-").map(Number);
    return Date.UTC(y, (m || 1) - 1, dd || 15);
  };
  const yearOf = (d) => (d ? +String(d).slice(0, 4) : null);

  /* ---------- 数据(空值保护) ---------- */
  const cats = FT.glossaryCats || [];
  const catById = Object.fromEntries(cats.map((c) => [c.id, c]));
  const all = (FT.glossary || []).filter((e) => e && e.id && e.term).map((e) => Object.assign({}, e, {
    ts: parseDate(e.firstDate), links: (e.links || []).filter((l) => l && safeUrl(l.url)),
    models: e.models || [], lineage: e.lineage || [], aliases: e.aliases || [],
  }));
  const byId = Object.fromEntries(all.map((e) => [e.id, e]));
  const color = (e) => (catById[e.cat] || {}).color || "#6b7280";
  // 与 app.js 一致的节点 key:家族版本按日期稳定排序后的下标
  const famById = {};
  (FT.families || []).forEach((f) => {
    const vs = (f.versions || []).slice().sort((a, b) => parseDate(a.d) - parseDate(b.d));
    let seq = 0;
    famById[f.id] = { f, keyByVer: Object.fromEntries(vs.map((n) => [n.v, f.id + "::" + (n.id ? n.id : seq++)])) };
  });
  function nodeLink(fam, ver) {
    const r = famById[fam];
    if (!r || !(ver in r.keyByVer)) return null;
    return { href: "index.html#" + new URLSearchParams({ view: "timeline", fam, node: r.keyByVer[ver] }), fam: r.f };
  }
  const FIRST = "首次提出";
  const newN = all.filter((e) => e.isNew).length;

  /* ---------- 状态 ---------- */
  const state = { cat: "all", order: "desc", onlyNew: false, q: "", sel: null, drawer: false };
  const ORD = { desc: "最新提出在上", asc: "经典溯源正序", group: "按领域分组" };

  function filtered() {
    const q = state.q.trim().toLowerCase();
    let list = all.filter((e) => (state.cat === "all" || e.cat === state.cat) && (!state.onlyNew || e.isNew));
    if (q) list = list.filter((e) => [e.term, e.fullName, e.aliases.join(" "), e.firstBy, e.originWork, e.summary, e.mechanism].join(" ").toLowerCase().includes(q));
    const byT = (a, b) => (isNaN(a.ts) ? 1 : isNaN(b.ts) ? -1 : state.order === "asc" ? a.ts - b.ts : b.ts - a.ts);
    list.sort(byT);
    if (state.order === "group") {
      const ci = (e) => { const i = cats.findIndex((c) => c.id === e.cat); return i < 0 ? 999 : i; };
      list.sort((a, b) => ci(a) - ci(b) || byT(a, b));
    }
    return list;
  }

  function readHash() {
    const id = decodeURIComponent(location.hash.slice(1));
    const e = byId[id];
    if (!e) return false;
    if (state.cat !== "all" && state.cat !== e.cat) state.cat = "all";
    if (state.onlyNew && !e.isNew) state.onlyNew = false;
    if (state.q && !filteredHas(e)) { state.q = ""; $("#q").value = ""; }
    state.sel = e.id;
    return true;
  }
  const filteredHas = (e) => filtered().includes(e);
  const writeHash = () => state.sel && history.replaceState(null, "", "#" + encodeURIComponent(state.sel));

  /* ---------- 渲染 ---------- */
  function render(o) {
    o = o || {};
    const list = filtered();
    if (!list.some((e) => e.id === state.sel)) state.sel = list.length ? list[0].id : null;
    writeHash();
    const cur = byId[state.sel];
    document.body.style.setProperty("--c", cur ? color(cur) : "#6c7bf0");
    renderSide(list);
    const main = $("#main"), top = main.scrollTop;
    main.style.scrollBehavior = "auto";
    main.replaceChildren();
    renderMain(main, list);
    main.scrollTop = o.keepScroll ? top : 0;
    main.style.scrollBehavior = "";
    if (o.reveal) reveal(o.smooth);
    renderDetail(list);
  }
  function select(id, o) {
    state.sel = id;
    if (o && o.user) state.drawer = true;
    render({ keepScroll: true, reveal: o && o.reveal, smooth: true });
  }
  function reveal(smooth) {
    const main = $("#main"), n = main.querySelector(".vt-item.sel");
    if (!n) return;
    const r = n.getBoundingClientRect(), b = main.getBoundingClientRect();
    main.scrollTo({ top: Math.max(0, main.scrollTop + r.top - b.top - main.clientHeight / 2 + r.height / 2), behavior: smooth ? "smooth" : "instant" });
    const sn = $("#side .fam[aria-current=true]");
    if (sn) sn.scrollIntoView({ block: "nearest", behavior: smooth ? "smooth" : "instant" });
  }

  function renderSide(list) {
    const cnt = (id) => all.filter((e) => id === "all" || e.cat === id).length;
    const catBtn = (id, name, en, c) => el("button", { class: "cat", style: "--c:" + c, "aria-pressed": state.cat === id, onclick: () => { state.cat = id; render(); } },
      el("span", { class: "dot" }), el("span", { class: "nm" }, name, en && el("small", null, en)), el("span", { class: "n" }, cnt(id)));
    $("#side").replaceChildren(...[
      el("h4", null, "技术领域"),
      catBtn("all", "全部词条", "All Terms", "#111827"),
      cats.map((c) => catBtn(c.id, c.name, c.en, c.color)),
      el("h4", null, el("span", null, "词条"), el("span", null, list.length)),
      list.length ? list.map((e) => el("button", { class: "fam", style: "--c:" + color(e), "aria-current": e.id === state.sel, title: e.fullName || e.term, onclick: () => select(e.id, { reveal: true, user: true }) },
        el("span", { class: "dot" }), el("span", { class: "nm" }, el("b", null, e.term)),
        e.isNew && el("span", { class: "nw", title: "2025–26 新术语" }),
        el("span", { class: "lv" }, e.firstDate || "—"))) : el("p", { class: "note", style: "margin:6px 10px" }, all.length ? "无匹配词条" : "词典数据尚未载入"),
      el("div", { class: "foot" }, "词条总数 ", el("b", null, all.length), " · 2025–26 新术语 ", el("b", null, newN), el("br"), "数据截至 ", el("b", null, (FT.meta || {}).dataAsOf || "—")),
    ].flat());
  }

  function seg(opts, cur, on) {
    return el("div", { class: "seg", role: "group" }, opts.map(([v, label]) => el("button", { "aria-pressed": v === cur, onclick: () => on(v) }, label)));
  }
  function mobileNav(list) {
    return el("div", { class: "mnav" },
      el("select", { "aria-label": "领域", onchange: (e) => { state.cat = e.target.value; render(); } },
        el("option", { value: "all", selected: state.cat === "all" }, "全部词条"), cats.map((c) => el("option", { value: c.id, selected: c.id === state.cat }, c.name))),
      el("select", { "aria-label": "词条", onchange: (e) => select(e.target.value, { reveal: true, user: true }) },
        list.map((e) => el("option", { value: e.id, selected: e.id === state.sel }, e.term + " · " + (e.firstDate || "—")))));
  }

  function renderMain(root, list) {
    const ys = all.map((e) => yearOf(e.firstDate)).filter(Boolean);
    const span = ys.length ? (Math.min(...ys) === Math.max(...ys) ? Math.min(...ys) : Math.min(...ys) + "–" + String(Math.max(...ys)).slice(2)) : "—";
    root.append(mobileNav(list),
      el("div", { class: "head" },
        el("div", null, el("div", { class: "eyebrow" }, "Glossary & Origins"), el("h1", null, "前沿技术词典与出处"),
          el("p", null, "收录 MoE、GRPO、MLA、Loop Transformer 等关键技术名词,标注首次提出的时间、机构与原始论文,并关联到采用它们的模型版本。")),
        el("div", { class: "stats" },
          el("div", null, el("b", null, all.length), el("span", null, "词条总数")),
          el("div", null, el("b", null, newN), el("span", null, "2025–26 新术语")),
          el("div", null, el("b", null, span), el("span", null, "首次提出跨度")))),
      el("div", { class: "bar" },
        el("div", { class: "legend" },
          el("span", null, dotSvg(false), "经典术语"), el("span", null, dotSvg(true), "2025–26 新术语")),
        el("div", { class: "tools" },
          seg(Object.entries(ORD), state.order, (v) => { state.order = v; render({ reveal: v === "asc" }); }),
          seg([[false, "全部术语"], [true, "仅看 2025–26 新术语"]], state.onlyNew, (v) => { state.onlyNew = v; render(); }))));
    if (!list.length) {
      root.append(el("div", { class: "empty-tl" }, all.length ? "没有符合当前筛选的词条" : "技术词典数据(js/data/glossary.js)尚未载入"));
      return;
    }
    const narrow = innerWidth <= 760, GUT = narrow ? 72 : 132, SX = narrow ? 44 : 92;
    const wrap = el("div", { class: "vt", style: "--gut:" + GUT + "px" });
    const svg = sv("svg", { class: "vt-svg", "aria-hidden": "true" });
    const ul = el("div", { class: "vt-list", role: "list", "aria-label": "技术词条时间线" });
    wrap.append(svg, ul);
    root.append(wrap);
    const heads = [], items = [];
    let prevK = null, prev = null;
    const grp = state.order === "group";
    list.forEach((e) => {
      const k = grp ? e.cat : String(yearOf(e.firstDate) || "未知");
      if (k !== prevK) {
        const n = list.filter((x) => (grp ? x.cat : String(yearOf(x.firstDate) || "未知")) === k).length;
        const c = catById[k];
        const row = el("div", { class: "g-row", style: c ? "--c:" + c.color : null },
          grp && el("span", { class: "gh" }, c ? c.name : "未分类", el("small", null, n + " 条")));
        ul.append(row);
        heads.push({ row, label: grp ? null : k, cnt: n, c: c ? c.color : null });
        prevK = k;
      }
      const gap = prev && !isNaN(prev.ts) && !isNaN(e.ts) ? Math.abs(e.ts - prev.ts) / 2.63e9 : 0;
      const mt = prev && (grp ? prev.cat === e.cat : yearOf(prev.firstDate) === yearOf(e.firstDate)) ? 12 + Math.min(28, Math.sqrt(gap) * 6) : 0;
      const card = el("button", { class: "vt-item full" + (state.sel === e.id ? " sel" : ""), role: "listitem", id: "t-" + e.id,
        style: `margin-top:${mt.toFixed(0)}px;--c:${color(e)}`, onclick: () => select(e.id, { user: true }),
        "aria-label": `${e.term},首次提出 ${e.firstDate || "未知"}` },
        el("div", { class: "r1" }, el("span", { class: "v" }, e.term), el("span", { class: "d" }, e.firstDate || "—")),
        e.fullName && el("span", { class: "fn" }, e.fullName),
        (e.firstBy || e.originWork) && el("div", { class: "origin" }, el("b", null, "首次提出:"), [e.firstBy, e.originWork].filter(Boolean).join(" · ")),
        e.summary && el("p", { class: "t" }, e.summary),
        el("div", { class: "meta" },
          e.isNew && el("span", { class: "newt" }, "2025–26 新术语"),
          catById[e.cat] && el("span", { class: "mt c" }, catById[e.cat].name),
          e.models.length > 0 && el("span", { class: "mt" }, "关联模型 " + e.models.length),
          e.models.some((m) => m.role === FIRST) && el("span", { class: "mt" }, "含源头模型")));
      ul.append(card);
      items.push({ e, card });
      prev = e;
    });
    drawSpine(svg, wrap, heads, items, SX, GUT, narrow);
  }
  function dotSvg(isNew) {
    return sv("svg", { width: 18, height: 18, viewBox: "-9 -9 18 18" }, sv("circle", { class: "halo", r: 8.5 }), sv("circle", { class: "pt-full", r: 4.5 }), isNew && sv("circle", { class: "pulse", r: 6 }));
  }
  function drawSpine(svg, wrap, heads, items, SX, GUT, narrow) {
    const W = wrap.clientWidth, H = wrap.scrollHeight;
    svg.setAttribute("width", W); svg.setAttribute("height", H);
    const pts = items.map(({ e, card }) => ({ e, y: card.offsetTop + 22 }));
    svg.append(sv("line", { class: "spine", x1: SX, x2: SX, y1: heads[0].row.offsetTop + 8, y2: H - 6 }));
    heads.forEach(({ row, label, cnt, c }) => {
      const y = row.offsetTop + row.offsetHeight - 14;
      svg.append(sv("line", { class: "ygrid", x1: SX + 10, x2: W, y1: y + (label ? 0 : 12), y2: y + (label ? 0 : 12) }),
        sv("line", { class: "tick", x1: SX - 6, x2: SX + 6, y1: y, y2: y }));
      if (label) svg.append(sv("text", { class: "ylab", style: narrow ? "font-size:16px" : null, x: SX - 12, y: y + 7, "text-anchor": "end" }, label),
        sv("text", { class: "ycnt", x: SX - 12, y: y + 22, "text-anchor": "end" }, cnt + " 条"));
      else svg.append(sv("circle", { cx: SX, cy: y, r: 4, fill: c || "#9ca3af" }));
    });
    pts.forEach(({ e, y }) => {
      const sel = e.id === state.sel, mx = (SX + GUT) / 2;
      const g = sv("g", { style: "--c:" + color(e) });
      g.append(sv("path", { class: "leader" + (sel ? " sel" : ""), d: `M${SX + 9},${y} C${mx},${y} ${mx},${y} ${GUT},${y}` }));
      const d = sv("g", { transform: `translate(${SX},${y})` });
      d.append(sv("circle", { class: "halo", r: 11 }), sv("circle", { class: "pt-full", r: 6 }));
      if (e.isNew) d.append(sv("circle", { class: "pulse", r: 9 }));
      if (sel) d.append(sv("circle", { class: "pt-sel", r: 14 }));
      g.append(d);
      svg.append(g);
    });
  }

  /* ---------- 详情 ---------- */
  function setDrawer(open) {
    state.drawer = open;
    $("#detail").classList.toggle("open", open);
    $("#scrim").hidden = !(open && matchMedia("(max-width:1180px)").matches);
  }
  function renderDetail(list) {
    const d = $("#detail"), e = byId[state.sel];
    if (!e) { d.replaceChildren(el("div", { class: "hint" }, all.length ? "选择一个词条查看出处档案" : "技术词典数据尚未载入")); setDrawer(false); return; }
    const i = list.indexOf(e), c = catById[e.cat];
    d.style.setProperty("--c", color(e));
    const sec = (t, b) => el("div", { class: "sec" }, el("h3", null, t), b);
    const kids = [
      el("button", { class: "close", "aria-label": "关闭详情", onclick: () => setDrawer(false) }, "✕"),
      el("div", { class: "dh" },
        el("div", { class: "fm" }, el("span", { class: "dot" }), c ? c.name : "未分类"),
        el("h2", null, e.term),
        e.fullName && el("div", { class: "date", style: "font-family:var(--sans)" }, e.fullName)),
      el("div", { class: "tags" },
        e.isNew && el("span", { class: "tag front" }, "2025–26 新术语"),
        c && el("span", { class: "tag full" }, c.name + (c.en ? " · " + c.en : ""))),
      e.aliases.length > 0 && el("div", { class: "als" }, e.aliases.map((a) => el("span", null, a))),
      el("div", { class: "obox" }, el("h3", null, "首次提出出处"),
        el("dl", null,
          el("dt", null, "提出时间"), el("dd", { class: "mono" }, e.firstDate || "未知"),
          el("dt", null, "机构 / 作者"), el("dd", null, e.firstBy || "未知"),
          el("dt", null, "首发工作"), el("dd", null, e.originWork || "未知"))),
      e.summary && sec("核心定义", el("p", { class: "tl", style: "margin-top:0" }, e.summary)),
      e.mechanism && sec("原理解析", el("p", null, e.mechanism)),
    ];
    if (e.lineage.length) kids.push(sec("技术演进脉络", el("ol", { class: "lin" }, e.lineage.map((s) => {
      const lk = s.fam && s.ver ? nodeLink(s.fam, s.ver) : null;
      return el("li", null, el("span", { class: "ld" }, s.d || ""), s.label || "",
        s.ref && el("span", { class: "lr" }, s.ref),
        lk && el("a", { href: lk.href }, lk.fam.name + " · " + s.ver + " →"));
    }))));
    if (e.models.length) {
      const ms = e.models.slice().sort((a, b) => (b.role === FIRST) - (a.role === FIRST));
      kids.push(sec("代表应用模型", el("div", { class: "mods" }, ms.map((m) => {
        const lk = nodeLink(m.fam, m.ver), cls = "mod" + (m.role === FIRST ? " first" : "") + (lk ? "" : " miss");
        const body = [el("small", null, lk ? lk.fam.name : m.fam), m.ver, m.role && el("em", null, m.role)];
        return lk ? el("a", { class: cls, href: lk.href }, body) : el("span", { class: cls, title: "未在模型数据中找到该版本" }, body);
      }))));
    }
    kids.push(sec("原始论文与官方出处", e.links.length
      ? el("div", { class: "lk" }, e.links.map((l) => el("a", { href: l.url, target: "_blank", rel: "noopener noreferrer" }, el("span", null, l.label || l.url), el("span", null, "↗"))))
      : el("p", { class: "na" }, "暂无可核实的链接")));
    kids.push(el("div", { class: "acts" },
      el("button", { disabled: i <= 0, onclick: () => step(-1) }, "← 上一词条"),
      el("button", { disabled: i < 0 || i >= list.length - 1, onclick: () => step(1) }, "下一词条 →")));
    const same = d.dataset.key === e.id, st = d.scrollTop;
    d.replaceChildren(...kids.filter(Boolean));
    d.dataset.key = e.id;
    d.scrollTop = same ? st : 0;
    setDrawer(state.drawer);
  }
  function step(dir) {
    const list = filtered(), i = list.findIndex((e) => e.id === state.sel), nx = list[i < 0 ? 0 : i + dir];
    if (nx) select(nx.id, { reveal: true });
  }

  /* ---------- 交互 ---------- */
  const qEl = $("#q");
  qEl.addEventListener("input", () => { state.q = qEl.value; render(); });
  qEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { const l = filtered(); if (l[0]) select(l[0].id, { reveal: true, user: true }); qEl.blur(); }
    else if (e.key === "Escape") { if (qEl.value) { qEl.value = ""; state.q = ""; render({ keepScroll: true }); } qEl.blur(); }
  });
  document.addEventListener("keydown", (e) => {
    const typing = /input|textarea|select/i.test(document.activeElement.tagName);
    if (e.key === "/" && !typing) { e.preventDefault(); qEl.focus(); }
    else if (e.key === "Escape" && state.drawer) setDrawer(false);
    else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !typing) { e.preventDefault(); step(e.key === "ArrowDown" ? 1 : -1); }
  });
  $("#scrim").onclick = () => setDrawer(false);
  $("#asof").textContent = "数据截至 " + ((FT.meta || {}).dataAsOf || "—");
  let rt;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => render({ keepScroll: true }), 150); });
  addEventListener("hashchange", () => { if (readHash()) render({ reveal: true }); });
  const fromHash = readHash();
  render({ reveal: fromHash });
})();
