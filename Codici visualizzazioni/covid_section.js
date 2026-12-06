// Section 02 – "When home is not safe" (A spike or a new normal?)
// Draws the chart made in Python and adds KPI cards, buttons, a tooltip,
// smooth transitions, guided and free exploration.

// ---------- 1. Settings ----------

const METRICS = [
  { key: "count", label: "Number of victims" },
  { key: "growth", label: "Relative growth" },
  { key: "share", label: "Age group share" },
];
const SEXES = [
  { key: "Total", label: "All" },
  { key: "Female", label: "Female" },
  { key: "Male", label: "Male" },
];
const KPI_YEARS = [
  { year: 2020, title: "2020 · Pandemic shock" },
  { year: 2022, title: "2022 · The drop" },
  { year: 2024, title: "2024 · Latest year" },
];
const METRIC_NOTES = {
  count: "How many victims contacted 1522 each year.",
  growth: "Change compared with 2019 (2019 = 100, 200 = twice as many).",
  share: "% aged 18–24 among victims whose age is known.",
};

// what each of the six Python lines shows: all ages, ages 18-24 or age not recorded
const ROLE = ["all", "young", "all", "young", "young", "unknown"];

// what the reader has chosen, and what the chart shows right now
const chosen = { metric: "count", sex: "Total", year: null };
let shown = { metric: "count", sex: "Total", year: null };

// same speed as the network section; no movement if the reader asked for less motion
const DURATION = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 650;

document.head.insertAdjacentHTML("beforeend", `<style>
  #covid-chart .scatterlayer .trace { transition: opacity 0.3s ease; }
  #covid-chart.covid-hide-0 .tracecovid0, #covid-chart.covid-hide-1 .tracecovid1,
  #covid-chart.covid-hide-2 .tracecovid2, #covid-chart.covid-hide-3 .tracecovid3,
  #covid-chart.covid-hide-4 .tracecovid4, #covid-chart.covid-hide-5 .tracecovid5 { opacity: 0 !important; }
  @keyframes covid-fade { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
  .covid-fade { animation: covid-fade 0.45s cubic-bezier(0.22, 1, 0.36, 1); }
  .covid-more { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.5s cubic-bezier(0.22, 1, 0.36, 1); }
  .covid-open .covid-more { grid-template-rows: 1fr; }
</style>`);

// ---------- 2. Chart ----------

const covidFig = COVID_DATA.figure;
const chart = document.getElementById("covid-chart");
const panel = document.getElementById("covid-panel");

// keep the buttons made in Python: our HTML buttons use what they contain
const metricButtons = covidFig.layout.updatemenus[0].buttons;
const sexButtons = covidFig.layout.updatemenus[1].buttons;
const COLORS = covidFig.data.map((t) => t.line.color);

// shorter axis title for the share view (the full one was cut off; the legend card explains it)
metricButtons[2].args[1]["yaxis.title.text"] = "% aged 18–24";

// page style: no Plotly buttons, no KPI boxes inside the chart, smaller chart
covidFig.layout.updatemenus = [];
covidFig.layout.annotations.forEach((a, i) => { if (i >= 2 && i <= 4) a.visible = false; });
covidFig.layout.paper_bgcolor = "rgba(0,0,0,0)";
covidFig.layout.font.family = "'Source Sans 3', system-ui, sans-serif";
covidFig.layout.height = 300;
covidFig.layout.margin = { t: 30, b: 70, l: 80, r: 20 };
covidFig.layout.yaxis.ticklabelstandoff = 10;  // a little space between the numbers and the chart
covidFig.layout.xaxis.ticklabelstandoff = 6;   // same for the years
covidFig.layout.legend.y = -0.2;               // legend and note on missing sex a bit lower, under the years
covidFig.layout.annotations[5].y = -0.2;

// each line gets a name (uid) for the fades, keeps all its points so it moves smoothly,
// and uses our own rounded tooltip instead of Plotly's hover box; a thin line marks the year
covidFig.data.forEach((t, i) => {
  t.uid = "covid" + i;
  t.line.simplify = false;
  t.hoverinfo = "none";
  delete t.hovertemplate;
});
covidFig.layout.hovermode = "x";
covidFig.layout.hoverdistance = -1;
covidFig.layout.spikedistance = -1;
Object.assign(covidFig.layout.xaxis, {
  showspikes: true, spikemode: "across", spikesnap: "data",
  spikecolor: "#52525b", spikethickness: 1, spikedash: "solid",
});
covidFig.layout.yaxis.range = yRange(chosen.metric, chosen.sex);
covidFig.layout.yaxis.autorange = false;

Plotly.newPlot(chart, covidFig.data, covidFig.layout, { displayModeBar: false, responsive: true });

// ---------- 3. Tooltip ----------

const tip = document.createElement("div");
tip.className = "hidden absolute pointer-events-none z-10 rounded-xl bg-[#18181b] border border-zinc-700 px-3 py-2 text-xs text-zinc-300 shadow-lg whitespace-nowrap";
chart.parentElement.classList.add("relative");
chart.parentElement.append(tip);

// "+82%" from an index where 2019 = 100
function change(index) {
  const value = Math.round(index - 100);
  return (value >= 0 ? "+" : "") + value + "%";
}

function tipLine(color, name, main, details) {
  return `
    <div class="flex items-start gap-2 mt-1.5">
      <span class="mt-1 h-2 w-2 rounded-full shrink-0" style="background:${color}"></span>
      <div>
        <div><span class="font-bold text-white">${name}</span> · ${main}</div>
        <div class="text-zinc-400">${details}</div>
      </div>
    </div>`;
}

function showTip(year) {
  const r = COVID_DATA.data.find((d) => d.Year === year && d.Sex === shown.sex);
  const who = shown.sex === "Total" ? "all victims" : shown.sex.toLowerCase() + " victims";
  const yoy = (v) => (v === null ? "" : ` · ${v >= 0 ? "+" : ""}${v.toFixed(1)}% vs previous year`);

  tip.innerHTML = `
    <div class="font-extrabold text-white">${year} <span class="font-normal text-zinc-400">· ${who}</span></div>
    ${tipLine(COLORS[0], "All ages", `${r.Total.toLocaleString("en-US")} victims`,
              `${change(r.Index_total)} vs 2019${yoy(r.YoY_total)}`)}
    ${tipLine(COLORS[1], "Ages 18–24", `${r["18-24"].toLocaleString("en-US")} victims`,
              `${change(r.Index_18_24)} vs 2019${yoy(r.YoY_18_24)}<br>${r.Share.toFixed(1)}% of victims with known age`)}
    ${tipLine(COLORS[5], "Age not recorded", `${r["Unknown age"].toLocaleString("en-US")} victims`,
              `${Math.round(r["Unknown age %"])}% of all victims`)}`;
  tip.classList.remove("hidden");
}

function moveTip(e) {
  const box = chart.parentElement.getBoundingClientRect();
  let left = e.clientX - box.left + 16;
  let top = e.clientY - box.top + 16;
  if (left + tip.offsetWidth > box.width) left = e.clientX - box.left - tip.offsetWidth - 16;
  if (top + tip.offsetHeight > box.height) top = e.clientY - box.top - tip.offsetHeight - 16;
  tip.style.left = left + "px";
  tip.style.top = top + "px";
}

chart.on("plotly_hover", (ev) => { showTip(ev.points[0].x); moveTip(ev.event); });
chart.on("plotly_unhover", () => tip.classList.add("hidden"));
chart.addEventListener("mousemove", moveTip);

// ---------- 4. KPI cards, buttons and legend (built once, then updated) ----------

const ON = "bg-[#dc2626] text-white";
const OFF = "text-zinc-300 hover:text-white";
const PILL = "px-4 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition-colors duration-300 ";

function buildControls() {
  document.getElementById("covid-kpis").innerHTML = KPI_YEARS.map((k) => `
    <div class="rounded-xl border border-zinc-800 bg-[#111111] px-4 py-2.5">
      <div class="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">${k.title}</div>
      <div class="flex items-baseline gap-2 mt-1">
        <span data-kpi="${k.year}" data-col="Index_total" class="font-display text-2xl font-bold text-white tabular-nums"></span>
        <span class="text-xs text-zinc-400">all ages</span>
      </div>
      <div class="flex items-baseline gap-2">
        <span data-kpi="${k.year}" data-col="Index_18_24" class="font-display text-lg font-bold text-[#ef4444] tabular-nums"></span>
        <span class="text-xs text-zinc-400">ages 18–24</span>
      </div>
      <div class="text-[10px] text-zinc-500 mt-1">vs 2019 · recorded counts</div>
    </div>`).join("");

  document.getElementById("covid-metric-btns").innerHTML = METRICS.map((m) =>
    `<button data-metric="${m.key}">${m.label}</button>`).join("");
  document.getElementById("covid-sex-btns").innerHTML = SEXES.map((s) =>
    `<button data-sex="${s.key}">${s.label}</button>`).join("");
  document.querySelectorAll("[data-metric]").forEach((b) => { b.onclick = () => choose({ metric: b.dataset.metric }); });
  document.querySelectorAll("[data-sex]").forEach((b) => { b.onclick = () => choose({ sex: b.dataset.sex }); });

  const box = document.getElementById("covid-metric-note");
  if (!box) return;
  box.innerHTML = `
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
      ${METRICS.map((m) => `
        <div data-note="${m.key}" class="rounded-xl border px-3 py-2 transition-colors duration-300">
          <div class="text-[11px] font-extrabold transition-colors duration-300">${m.label}</div>
          <div class="text-xs text-zinc-400 leading-snug mt-0.5">${METRIC_NOTES[m.key]}</div>
        </div>`).join("")}
    </div>
    <p id="covid-note-2024" class="text-xs text-zinc-400 mt-2"></p>`;
}

// numbers in the KPI cards slide to their new value (same easing as the network)
function countTo(el, to) {
  const from = el.value === undefined ? to : el.value;
  el.value = to;
  cancelAnimationFrame(el.anim);
  const t0 = performance.now();
  const frame = (t) => {
    const k = DURATION ? Math.min(1, (t - t0) / DURATION) : 1;
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    el.textContent = change(from + (to - from) * e);
    if (k < 1) el.anim = requestAnimationFrame(frame);
  };
  el.anim = requestAnimationFrame(frame);
}

function refreshControls() {
  document.querySelectorAll("[data-kpi]").forEach((el) => {
    const row = COVID_DATA.data.find((r) => r.Year === Number(el.dataset.kpi) && r.Sex === chosen.sex);
    countTo(el, row[el.dataset.col]);
  });
  document.querySelectorAll("[data-metric]").forEach((b) => { b.className = PILL + (b.dataset.metric === chosen.metric ? ON : OFF); });
  document.querySelectorAll("[data-sex]").forEach((b) => { b.className = PILL + (b.dataset.sex === chosen.sex ? ON : OFF); });

  document.querySelectorAll("[data-note]").forEach((card) => {
    const active = card.dataset.note === chosen.metric;
    card.classList.toggle("border-[#dc2626]", active);
    card.classList.toggle("bg-[#1a0b0d]", active);
    card.classList.toggle("border-zinc-800", !active);
    card.firstElementChild.className = "text-[11px] font-extrabold transition-colors duration-300 " + (active ? "text-[#ef4444]" : "text-zinc-400");
  });

  // number line inside the cards of the free exploration
  document.querySelectorAll("[data-stats]").forEach((el) => { el.textContent = eventStats(Number(el.dataset.stats)); });

  // the 18-24 drop in 2024 only shows in the count and growth views
  const note = document.getElementById("covid-note-2024");
  if (note) {
    const row = COVID_DATA.data.find((r) => r.Year === 2024 && r.Sex === chosen.sex);
    note.innerHTML = `<span class="font-bold text-zinc-200">Note on 2024:</span>
      the 18–24 line drops because age was not recorded for ${Math.round(row["Unknown age %"])}% of victims,
      not because fewer young people asked for help.`;
    note.classList.toggle("hidden", chosen.metric === "share");
  }
}

// ---------- 5. Changing the chart smoothly ----------

function visibleLines(metric) {
  const visible = metricButtons[METRICS.findIndex((m) => m.key === metric)].args[0].visible;
  return [0, 1, 2, 3, 4, 5].filter((i) => visible[i]);
}

function linesFor(sex) {
  return sexButtons[SEXES.findIndex((s) => s.key === sex)].args[0].y;
}

// y axis limits for a view: from 0 for counts and shares, around 100 for growth
function yRange(metric, sex) {
  const ys = linesFor(sex);
  const values = visibleLines(metric).flatMap((i) => ys[i]).filter((v) => v !== null);
  let low = Math.min(...values), high = Math.max(...values);
  if (metric === "growth") {
    low = Math.min(low, 100);
    high = Math.max(high, 100);
    const pad = (high - low) * 0.1;
    return [low - pad, high + pad];
  }
  return [0, high * 1.1];
}

// light grey band on one year (keeps the two shapes and six labels made in Python)
// for 2023 a dashed line also marks November 2023, when Giulia Cecchettin was killed
function highlightLayout(year) {
  const shapes = chart.layout.shapes.slice(0, 2);
  const annotations = chart.layout.annotations.slice(0, 6);
  if (year === null) return { shapes: shapes, annotations: annotations };

  shapes.push({
    type: "rect", xref: "x", yref: "paper",
    x0: year - 0.4, x1: year + 0.4, y0: 0, y1: 1,
    fillcolor: "#ffffff", opacity: 0.08, line: { width: 0 }, layer: "below",
  });
  if (year === 2023) {
    const november = 2023 + 10 / 12;
    shapes.push({
      type: "line", xref: "x", yref: "paper",
      x0: november, x1: november, y0: 0, y1: 1,
      line: { color: "#ef4444", width: 1.5, dash: "dash" },
    });
    annotations.push({
      x: november, y: 1, xref: "x", yref: "paper", yanchor: "bottom", showarrow: false,
      text: "Nov 2023", font: { color: "#ef4444", size: 11 },
    });
  }
  return { shapes: shapes, annotations: annotations };
}

function hideLine(i, hidden) {
  chart.classList.toggle("covid-hide-" + i, hidden);
}

async function draw(next) {
  if (next.year !== shown.year) await Plotly.relayout(chart, highlightLayout(next.year));

  const before = visibleLines(shown.metric);
  const after = visibleLines(next.metric);
  const ys = linesFor(next.sex);
  const range = yRange(next.metric, next.sex);

  // where a value of the new view will be on the screen, measured on the axis we see now
  const [a0, a1] = chart.layout.yaxis.range;
  const [b0, b1] = range;
  const onCurrentAxis = (v) => (v === null ? null : a0 + (v - b0) / (b1 - b0) * (a1 - a0));

  // 1. lines that stay slide to their new place, lines that go away fade out
  const moving = [], targets = [];
  before.forEach((i) => {
    const j = after.find((k) => ROLE[k] === ROLE[i]);
    if (j === undefined) hideLine(i, true);
    else { moving.push(i); targets.push({ y: ys[j].map(onCurrentAxis) }); }
  });
  await Plotly.animate(chart,
    { data: targets, traces: moving },
    { transition: { duration: DURATION, easing: "cubic-in-out" }, frame: { duration: DURATION, redraw: false }, mode: "immediate" });

  // 2. switch to the lines and the axis of the new view: on the screen nothing moves
  const entering = after.filter((j) => !before.some((i) => ROLE[i] === ROLE[j]));
  entering.forEach((j) => hideLine(j, true));
  const m = METRICS.findIndex((x) => x.key === next.metric);
  const s = SEXES.findIndex((x) => x.key === next.sex);
  await Plotly.update(chart,
    { visible: metricButtons[m].args[0].visible, y: ys },
    { ...sexButtons[s].args[1], ...metricButtons[m].args[1], "yaxis.range": range, "yaxis.autorange": false });
  before.forEach((i) => hideLine(i, false));

  // 3. new lines fade in
  setTimeout(() => entering.forEach((j) => hideLine(j, false)), 30);
  shown = next;
}

// one drawing at a time; if the reader clicks during an animation, draw the last choice after it
let drawing = false, again = false;
async function redraw() {
  if (drawing) { again = true; return; }
  drawing = true;
  do {
    again = false;
    await draw({ ...chosen });
  } while (again);
  drawing = false;
}

function choose(changes) {
  Object.assign(chosen, changes);
  refreshControls();
  redraw();
}

// ---------- 6. Average victims per year: before, during and after COVID ----------

const PERIODS = [
  { period: "2015-2019", label: "Before COVID", start: 2015, end: 2019 },
  { period: "2020-2021", label: "During COVID", start: 2020, end: 2021 },
  { period: "2022-2024", label: "After COVID", start: 2022, end: 2024 },
];

// average yearly number of victims (all sexes) in one period
function periodAverage(period) {
  const rows = COVID_DATA.data.filter((r) => r.Sex === "Total" && r.Period === period);
  let sum = 0;
  rows.forEach((r) => { sum = sum + r.Total; });
  return sum / rows.length;
}

// three small cards with a bar; the period of the selected year is highlighted
function periodsHTML(year) {
  const averages = PERIODS.map((p) => periodAverage(p.period));
  const max = Math.max(...averages);
  let html = "";
  PERIODS.forEach((p, i) => {
    const active = year >= p.start && year <= p.end;
    html += `
      <div class="rounded-xl border px-3 py-2 ${active ? "border-[#dc2626] bg-[#1a0b0d]" : "border-zinc-800"}">
        <div class="flex justify-between text-[11px] font-bold">
          <span class="${active ? "text-[#ef4444]" : "text-zinc-400"}">${p.label} · ${p.period.replace("-", "–")}</span>
          <span class="text-white tabular-nums">${Math.round(averages[i]).toLocaleString("en-US")}</span>
        </div>
        <div class="h-1.5 mt-2 rounded-full bg-zinc-800">
          <div class="h-full rounded-full ${active ? "bg-[#dc2626]" : "bg-zinc-500"}" style="width: ${averages[i] / max * 100}%"></div>
        </div>
      </div>`;
  });
  html += `<p class="text-[11px] text-zinc-500 leading-snug">The 2022–2024 average is pulled down by 2022.
    Both 2023 and 2024 are higher than any pandemic year.</p>`;
  return html;
}

// ---------- 7. Guided exploration ----------

let step = 0;

function showGuided() {
  const s = COVID_DATA.steps[step];
  const total = COVID_DATA.steps.length;

  panel.innerHTML = `
    <div class="covid-fade flex flex-col h-full gap-4">
      <div class="flex items-center justify-between">
        <span class="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#ef4444]">Step ${step + 1} of ${total}</span>
        <span class="text-xs font-extrabold px-3 py-1 rounded-full bg-[#dc2626] text-white">${s.year}</span>
      </div>
      <h3 class="font-display text-2xl font-bold text-white leading-tight">${s.title}</h3>
      <p class="text-sm text-zinc-300 leading-relaxed">${s.text}</p>
      <div class="mt-auto space-y-2">
        <span class="text-[10px] font-extrabold uppercase tracking-[0.16em] text-zinc-500">Victims per year, on average</span>
        ${periodsHTML(s.year)}
      </div>
      <div class="flex gap-2">
        <button id="covid-prev" class="flex-1 text-xs font-bold px-3 py-2 rounded-full border border-zinc-700 text-white hover:border-[#dc2626] transition-colors disabled:opacity-30">← Previous</button>
        <button id="covid-next" class="flex-1 text-xs font-bold px-3 py-2 rounded-full bg-[#dc2626] text-white hover:bg-[#b91c1c] transition-colors disabled:opacity-30">Next →</button>
      </div>
    </div>`;

  document.getElementById("covid-prev").disabled = (step === 0);
  document.getElementById("covid-next").disabled = (step === total - 1);
  document.getElementById("covid-prev").onclick = () => { step = step - 1; showGuided(); };
  document.getElementById("covid-next").onclick = () => { step = step + 1; showGuided(); };

  choose({ metric: s.metric, sex: "Total", year: s.year });
}

// ---------- 8. Free exploration ----------

// "15,708 victims · +82% vs 2019 · +81.7% vs previous year" for the sex chosen with the buttons
function eventStats(year) {
  const r = COVID_DATA.data.find((d) => d.Year === year && d.Sex === chosen.sex);
  const who = chosen.sex === "Total" ? "victims" : chosen.sex.toLowerCase() + " victims";
  const yoy = r.YoY_total === null ? "" : ` · ${r.YoY_total >= 0 ? "+" : ""}${r.YoY_total.toFixed(1)}% vs previous year`;
  return `${r.Total.toLocaleString("en-US")} ${who} · ${change(r.Index_total)} vs 2019${yoy}`;
}

function showFree() {
  let cards = "";
  COVID_DATA.events.forEach((e, i) => {
    cards += `
      <button class="covid-event block w-full text-left rounded-xl border border-zinc-800 px-3 py-2.5 hover:border-[#dc2626] transition-colors duration-300" data-i="${i}">
        <span class="text-[11px] font-extrabold text-[#ef4444]">${e.year}</span>
        <span class="block text-sm font-bold text-white">${e.title}</span>
        <span class="covid-more">
          <span class="block overflow-hidden">
            <span data-stats="${e.year}" class="block text-xs font-bold text-zinc-200 tabular-nums mt-2">${eventStats(e.year)}</span>
            <span class="block text-sm text-zinc-300 leading-relaxed mt-1">${e.text}</span>
          </span>
        </span>
      </button>`;
  });

  panel.innerHTML = `
    <div class="covid-fade flex flex-col gap-3">
      <div>
        <span class="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#ef4444]">Key moments</span>
        <p class="text-xs text-zinc-500 mt-1">Click a moment to see it on the chart.</p>
      </div>
      <div class="space-y-2">${cards}</div>
    </div>`;

  panel.querySelectorAll(".covid-event").forEach((card) => {
    card.onclick = () => {
      const e = COVID_DATA.events[card.dataset.i];
      panel.querySelectorAll(".covid-event").forEach((c) => {
        const open = c === card;
        c.classList.toggle("covid-open", open);
        c.classList.toggle("border-[#dc2626]", open);
        c.classList.toggle("bg-[#1a0b0d]", open);
      });
      choose({ year: e.year });
    };
  });
}

// ---------- 9. Switch between the two modes, and start ----------

const guidedBtn = document.getElementById("mode-guided");
const freeBtn = document.getElementById("mode-free");

function setMode(mode) {
  const on = "bg-[#dc2626] text-white border-[#dc2626]";
  const off = "text-zinc-300 border-zinc-700";
  guidedBtn.className = "text-xs font-bold px-4 py-1.5 rounded-full border transition-colors duration-300 " + (mode === "guided" ? on : off);
  freeBtn.className = "text-xs font-bold px-4 py-1.5 rounded-full border transition-colors duration-300 " + (mode === "free" ? on : off);
  if (mode === "guided") showGuided(); else showFree();
}

guidedBtn.onclick = () => setMode("guided");
freeBtn.onclick = () => setMode("free");

buildControls();
refreshControls();
setMode("guided");
