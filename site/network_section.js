// Section 05 – "Does violence have a dialect?" (Sabrina)
// Data: network_data.js, made in Python by scripts/export_network_data.py (same steps as notebooks/04_network_analysis.ipynb).
// Drawn here in SVG: period, layout and colour switches, region selection, the two tests.
(function () {
  const NET = window.NETWORK_DATA;
  const SVGNS = "http://www.w3.org/2000/svg";
  const W = 720, H = 420;

  // Three hues validated for the dark surface (all-pairs CVD ΔE ≥ 12.8).
  const MACROS = ["North", "Centre", "South & islands"];
  const MACRO_COL = { "North": "#338ced", "Centre": "#00a888", "South & islands": "#e76624" };
  const EXTRA_COL = "#a1a1aa";
  const SHORT = { "Physical violence": "Physical", "Psychological violence": "Psychological", "Economic violence": "Economic",
                  "Sexual violence": "Sexual", "Threats": "Threats", "Stalking": "Stalking" };

  const INSIGHT = {
    after: `<strong class="text-white">After COVID: three groups, and they cut across the map.</strong>
            Sicilia and Sardegna sit with the North; Veneto and Marche with the South; Lazio with Toscana, Umbria and Calabria.
            Switch the colours to North / Centre / South to see who moves.`,
    covid: `<strong class="text-white">During COVID: no clear groups.</strong>
            Random networks form groups just as clean about 70% of the time. And the groups do not last:
            the 2023–24 groups split this network no better than chance (0.03).`,
  };
  const VERDICT1 = { after: "Geography explains less than half as much as the groups found in the data.",
                     covid: "Neither grouping is strong, and geography explains nothing." };
  const VERDICT2 = { after: `<strong class="text-white">Only 3%</strong> do as well: the groups are real.`,
                     covid: `<strong class="text-white">About 70%</strong> do as well: no clearer than chance.` };

  const LEFT_ON_MAP = new Set(["Valle d'Aosta", "Piemonte", "Liguria", "Sardegna", "Campania", "Lazio", "Toscana"]);
  const state = { period: "after", place: "map", colour: "groups", sel: null };
  const svg = document.getElementById("net-svg");
  const tip = document.getElementById("net-tip");
  const stage = document.getElementById("net-stage");
  const regions = NET.regions;

  // ---------- helpers ----------
  const el = (tag, attrs = {}) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const pct = (x) => (x * 100).toFixed(1) + "%";

  // groups of a period, each with a colour: matched to the macro area it overlaps most (so if the
  // groups followed geography the two colourings would look the same)
  function groupInfo(pkey) {
    const groups = NET.periods[pkey].groups;
    const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
    let best = perms[0], bestScore = -1;
    perms.forEach((pm) => {
      let s = 0;
      groups.slice(0, 3).forEach((g, i) => { s += g.filter((r) => NET.macro[r] === MACROS[pm[i]]).length; });
      if (s > bestScore) { bestScore = s; best = pm; }
    });
    const of = {};
    const list = groups.map((g, i) => ({ members: g, colour: i < 3 ? MACRO_COL[MACROS[best[i]]] : EXTRA_COL, n: i + 1 }));
    list.forEach((g) => g.members.forEach((r) => { of[r] = g; }));
    return { list, of };
  }

  function degrees(pkey) {
    const d = Object.fromEntries(regions.map((r) => [r, 0]));
    NET.periods[pkey].edges.forEach(([u, v]) => { d[u]++; d[v]++; });
    return d;
  }

  function neighbours(pkey, r) {
    const out = [];
    NET.periods[pkey].edges.forEach(([u, v]) => { if (u === r) out.push(v); if (v === r) out.push(u); });
    return out.sort();
  }

  // fit coordinates into the drawing box, keeping the aspect ratio
  function fit(coords, padL, padR, padT, padB) {
    const xs = regions.map((r) => coords[r][0]), ys = regions.map((r) => coords[r][1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const k = Math.min((W - padL - padR) / (x1 - x0 || 1), (H - padT - padB) / (y1 - y0 || 1));
    const offX = padL + ((W - padL - padR) - (x1 - x0) * k) / 2;
    const offY = padT + ((H - padT - padB) - (y1 - y0) * k) / 2;
    return Object.fromEntries(regions.map((r) => [r, [offX + (coords[r][0] - x0) * k, offY + (coords[r][1] - y0) * k]]));
  }

  function targets() {
    if (state.place === "map") {
      const c = Object.fromEntries(regions.map((r) => {
        const [lon, lat] = NET.geo[r];
        return [r, [lon * Math.cos(42 * Math.PI / 180), -lat]];
      }));
      return fit(c, 120, 120, 16, 16);
    }
    const kk = NET.periods[state.period].kk;
    return fit(Object.fromEntries(regions.map((r) => [r, [kk[r][0], -kk[r][1]]])), 30, 140, 16, 16);
  }

  function shapeFor(macro, r) {
    if (macro === "North") return el("circle", { r });
    if (macro === "Centre") { const s = r * 0.9; return el("rect", { x: -s, y: -s, width: 2 * s, height: 2 * s, rx: 2 }); }
    const d = r * 1.25;
    return el("path", { d: `M0,${-d} L${d},0 L0,${d} L${-d},0 Z` });
  }

  // ---------- drawing ----------
  const gEdges = el("g"), gNodes = el("g");
  svg.append(gEdges, gNodes);
  let pos = targets();
  let goal = pos;   // where the nodes are going (labels are placed for the final positions)
  const nodeEls = {};
  let edgeEls = [];

  regions.forEach((r) => {
    const g = el("g", { class: "net-node", tabindex: "0", role: "button", "aria-label": r });
    g.style.cursor = "pointer";
    g.append(el("circle", { r: 16, fill: "transparent" }));          // larger hit target
    const label = el("text", { x: 12, y: 4, "font-size": 11.5, "font-weight": 600, fill: "#d4d4d8" });
    label.textContent = r;
    g.append(label);
    g.addEventListener("click", () => select(state.sel === r ? null : r));
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(state.sel === r ? null : r); } });
    g.addEventListener("mouseenter", () => showTip(r));
    g.addEventListener("mousemove", moveTip);
    g.addEventListener("mouseleave", () => tip.classList.add("hidden"));
    gNodes.append(g);
    nodeEls[r] = { g, label, shape: null };
  });

  function drawEdges() {
    gEdges.innerHTML = "";
    edgeEls = NET.periods[state.period].edges.map(([u, v, w]) => {
      const line = el("path", { fill: "none", "stroke-width": (1 + (w - 2 / 3) * 3).toFixed(2), "stroke-linecap": "round" });
      gEdges.append(line);
      return { u, v, line };
    });
  }

  function place() {
    regions.forEach((r) => nodeEls[r].g.setAttribute("transform", `translate(${pos[r][0].toFixed(1)},${pos[r][1].toFixed(1)})`));
    // slightly curved links: straight lines from the same region can run over other regions
    // and look like links that do not exist; each curve bends by 18% of its length
    edgeEls.forEach(({ u, v, line }) => {
      const [x1, y1] = pos[u], [x2, y2] = pos[v];
      const cx = (x1 + x2) / 2 - (y2 - y1) * 0.18, cy = (y1 + y2) / 2 + (x2 - x1) * 0.18;
      line.setAttribute("d", `M${x1.toFixed(1)},${y1.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`);
    });
  }

  let anim = null;
  function moveTo(next) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (anim) cancelAnimationFrame(anim);
    if (reduce) { pos = next; place(); return; }
    const from = pos, t0 = performance.now(), dur = 650;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      pos = Object.fromEntries(regions.map((r) => [r, [from[r][0] + (next[r][0] - from[r][0]) * e, from[r][1] + (next[r][1] - from[r][1]) * e]]));
      place();
      if (k < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  // put each label right, left, above or below its node, avoiding nodes and labels already placed
  function placeLabels(P) {
    const deg = degrees(state.period), boxes = [], res = {};
    const radius = (r) => 4 + 1.5 * Math.sqrt(deg[r]);
    regions.forEach((r) => { const k = radius(r); boxes.push([P[r][0] - k, P[r][1] - k, P[r][0] + k, P[r][1] + k]); });
    const hit = (b) => boxes.some((o) => !(b[2] <= o[0] || b[0] >= o[2] || b[3] <= o[1] || b[1] >= o[3]));
    [...regions].sort((a, b) => deg[b] - deg[a]).forEach((r) => {
      const k = radius(r), w = r.length * 6.3, h = 13, [x, y] = P[r];
      const c = [
        { side: "R", box: [x + k + 5, y - h / 2, x + k + 5 + w, y + h / 2] },
        { side: "L", box: [x - k - 5 - w, y - h / 2, x - k - 5, y + h / 2] },
        { side: "U", box: [x - w / 2, y - k - 3 - h, x + w / 2, y - k - 3] },
        { side: "D", box: [x - w / 2, y + k + 3, x + w / 2, y + k + 3 + h] },
      ];
      if (state.place === "map" && LEFT_ON_MAP.has(r)) c.unshift(c.splice(1, 1)[0]);
      const pick = c.find((o) => !hit(o.box) && o.box[0] >= 0 && o.box[2] <= W) || c[0];
      boxes.push(pick.box);
      res[r] = pick.side;
    });
    return res;
  }

  function styleNodes() {
    const gi = groupInfo(state.period), deg = degrees(state.period), sides = placeLabels(goal);
    const near = state.sel ? new Set([state.sel, ...neighbours(state.period, state.sel)]) : null;
    regions.forEach((r) => {
      const n = nodeEls[r];
      if (n.shape) n.shape.remove();
      const rad = 4 + 1.5 * Math.sqrt(deg[r]);
      n.shape = shapeFor(NET.macro[r], rad);
      n.shape.setAttribute("fill", state.colour === "groups" ? gi.of[r].colour : MACRO_COL[NET.macro[r]]);
      n.shape.setAttribute("stroke", r === state.sel ? "#ffffff" : "#09090b");
      n.shape.setAttribute("stroke-width", r === state.sel ? 2.5 : 2);
      n.g.insertBefore(n.shape, n.label);
      const side = sides[r];
      n.label.setAttribute("x", side === "R" ? rad + 5 : side === "L" ? -(rad + 5) : 0);
      n.label.setAttribute("y", side === "U" ? -(rad + 6) : side === "D" ? rad + 13 : 4);
      n.label.setAttribute("text-anchor", side === "R" ? "start" : side === "L" ? "end" : "middle");
      n.label.setAttribute("fill", r === state.sel ? "#ffffff" : "#d4d4d8");
      n.label.setAttribute("font-weight", r === state.sel ? 800 : 600);
      n.g.style.opacity = !near || near.has(r) ? 1 : 0.22;
    });
    edgeEls.forEach(({ u, v, line }) => {
      const on = state.sel && (u === state.sel || v === state.sel);
      line.setAttribute("stroke", on ? "#fafafa" : "#71717a");
      line.setAttribute("stroke-opacity", state.sel ? (on ? 0.9 : 0.05) : 0.3);
    });
  }

  // ---------- legend, info card, tests ----------
  const swatch = (c) => `<span class="inline-block w-2.5 h-2.5 rounded-full mr-1.5 align-middle" style="background:${c}"></span>`;

  function renderLegend() {
    const gi = groupInfo(state.period);
    const items = state.colour === "groups"
      ? gi.list.map((g) => `<span>${swatch(g.colour)}Group ${g.n} · ${g.members.length} regions</span>`)
      : MACROS.map((m) => `<span>${swatch(MACRO_COL[m])}${m}</span>`);
    document.getElementById("net-legend").innerHTML =
      `<span class="text-[10px] font-extrabold uppercase tracking-[0.14em] text-zinc-500 mr-1">${state.colour === "groups" ? "Groups in the data" : "Macro area"}</span>` + items.join("");
  }

  function renderInfo() {
    const box = document.getElementById("net-info");
    const p = NET.periods[state.period];
    if (!state.sel) {
      box.innerHTML = `<div class="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#ef4444] mb-1.5">${p.label}</div>
        <p>${INSIGHT[state.period]}</p>
        <p class="text-xs text-zinc-500 mt-2">Click a region, or find one above, to see what it reports.</p>`;
      return;
    }
    const r = state.sel, gi = groupInfo(state.period), nb = neighbours(state.period, r);
    const rows = p.types.map((t) => {
      const above = p.above[r].includes(t);
      return `<tr class="${above ? "text-white font-bold" : "text-zinc-500"}">
        <td class="py-0.5 pr-2">${above ? "▲ " : ""}${SHORT[t] || t}</td>
        <td class="py-0.5 px-2 text-right tabular-nums">${pct(p.shares[r][t])}</td>
        <td class="py-0.5 pl-2 text-right tabular-nums text-zinc-500 font-normal">${pct(p.italy[t])}</td></tr>`;
    }).join("");
    box.innerHTML = `
      <div class="flex items-center justify-between gap-2">
        <span class="font-display text-xl font-bold text-white">${r}</span>
        <button type="button" id="net-clear" class="text-[11px] font-bold text-zinc-400 hover:text-white">Clear ✕</button>
      </div>
      <div class="text-xs text-zinc-400 mt-0.5">${NET.macro[r]} · ${swatch(gi.of[r].colour)}Group ${gi.of[r].n}</div>
      <table class="w-full text-xs mt-2.5">
        <thead><tr class="text-[10px] uppercase tracking-wider text-zinc-500"><th class="text-left font-bold pb-1">Kind of violence</th><th class="text-right font-bold pb-1 px-2">${r.length > 10 ? "Region" : r}</th><th class="text-right font-bold pb-1 pl-2">Italy</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p class="text-xs text-zinc-400 mt-2.5"><span class="text-zinc-200 font-bold">${nb.length} strong links:</span> ${nb.length ? nb.join(", ") : "none"}.</p>`;
    document.getElementById("net-clear").onclick = () => select(null);
  }

  function renderTests() {
    const p = NET.periods[state.period], MAX = 0.4;
    const bar = (label, v, colour) => `
      <div>
        <div class="flex justify-between text-xs"><span class="text-zinc-300">${label}</span><span class="text-white font-bold tabular-nums">${v.toFixed(2)}</span></div>
        <div class="h-2 mt-1 rounded-full bg-zinc-800"><div class="h-full rounded-full" style="width:${Math.max(1.5, v / MAX * 100)}%;background:${colour}"></div></div>
      </div>`;
    document.getElementById("net-test1").innerHTML =
      bar("Groups in the data", p.M, "#ef4444") + bar("North / Centre / South", Math.max(0, p.M_geo), "#71717a") +
      `<p class="text-xs text-zinc-300 pt-0.5">${VERDICT1[state.period]}</p>`;

    // histogram of the 300 random modularities, with the real value
    const hist = document.getElementById("net-hist");
    const vals = p.fake, lo = Math.min(...vals, p.M) - 0.01, hi = Math.max(...vals, p.M) + 0.01, nb = 24;
    const counts = new Array(nb).fill(0);
    vals.forEach((v) => { counts[Math.min(nb - 1, Math.floor((v - lo) / (hi - lo) * nb))]++; });
    const cmax = Math.max(...counts), x = (v) => 6 + (v - lo) / (hi - lo) * 288, bw = 288 / nb;
    let s = `<line x1="6" y1="78" x2="294" y2="78" stroke="#52525b" stroke-width="1"/>`;
    counts.forEach((c, i) => {
      if (!c) return;
      const h = c / cmax * 58, a = lo + i * (hi - lo) / nb;
      s += `<rect x="${(6 + i * bw + 1).toFixed(1)}" y="${(78 - h).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="#52525b"><title>${c} random networks with modularity ${a.toFixed(2)}–${(a + (hi - lo) / nb).toFixed(2)}</title></rect>`;
    });
    const xr = x(p.M), anchor = xr > 220 ? "end" : "start", tx = xr > 220 ? xr - 5 : xr + 5;
    s += `<line x1="${xr.toFixed(1)}" y1="12" x2="${xr.toFixed(1)}" y2="78" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round"/>
          <text x="${tx.toFixed(1)}" y="20" text-anchor="${anchor}" font-size="10.5" font-weight="700" fill="#fafafa">Real Italy ${p.M.toFixed(2)}</text>
          <text x="6" y="92" font-size="9.5" fill="#a1a1aa">${lo.toFixed(2)}</text>
          <text x="294" y="92" text-anchor="end" font-size="9.5" fill="#a1a1aa">${hi.toFixed(2)}</text>
          <text x="150" y="92" text-anchor="middle" font-size="9.5" fill="#a1a1aa">modularity of random networks</text>`;
    hist.innerHTML = s;
    document.getElementById("net-test2").innerHTML = VERDICT2[state.period];
  }

  // ---------- tooltip ----------
  function showTip(r) {
    const gi = groupInfo(state.period), d = degrees(state.period)[r];
    tip.innerHTML = `<strong class="text-white">${r}</strong> · ${NET.macro[r]}<br>Group ${gi.of[r].n} · ${d} strong links<br>
      <span class="text-zinc-400">Above Italy: ${NET.periods[state.period].above[r].map((t) => SHORT[t] || t).join(", ") || "none"}</span>`;
    tip.classList.remove("hidden");
  }
  function moveTip(e) {
    const b = stage.getBoundingClientRect();
    let left = e.clientX - b.left + 14, top = e.clientY - b.top + 14;
    if (left + tip.offsetWidth > b.width) left = e.clientX - b.left - tip.offsetWidth - 14;
    tip.style.left = left + "px"; tip.style.top = top + "px";
  }

  // ---------- controls ----------
  const find = document.getElementById("net-find");
  find.innerHTML = `<option value="">—</option>` + [...regions].sort().map((r) => `<option>${r}</option>`).join("");
  find.addEventListener("change", () => select(find.value || null));

  function syncControls() {
    document.querySelectorAll("#sec-network .net-seg").forEach((seg) => {
      seg.querySelectorAll("button").forEach((b) => {
        const on = state[seg.dataset.key] === b.dataset.val;
        b.setAttribute("aria-pressed", on);
        b.className = "px-3 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors " +
          (on ? "bg-[#dc2626] text-white" : "text-zinc-300 hover:text-white");
      });
    });
    find.value = state.sel || "";
  }

  document.querySelectorAll("#sec-network .net-seg").forEach((seg) => {
    seg.classList.add("inline-flex", "p-1", "rounded-full", "bg-[#111111]", "border", "border-zinc-800", "gap-1");
    seg.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      const key = seg.dataset.key, val = b.dataset.val;
      if (state[key] === val) return;
      state[key] = val;
      if (key === "period") drawEdges();
      if (key === "period" || key === "place") { goal = targets(); moveTo(goal); }
      render();
    });
  });

  function select(r) { state.sel = r; render(); }

  function render() {
    syncControls(); styleNodes(); renderLegend(); renderInfo(); renderTests(); place();
  }

  drawEdges();
  render();
})();
