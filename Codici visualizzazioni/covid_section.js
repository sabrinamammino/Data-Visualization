// Section 02 – "When home is not safe" (A spike or a new normal?)
// Draws the chart made in Python and adds KPI cards, buttons, guided and free exploration.

// ---------- 1. Chart ----------

const covidFig = COVID_DATA.figure;

// keep the buttons made in Python: we use them from our own HTML buttons
const metricButtons = covidFig.layout.updatemenus[0].buttons;
const sexButtons = covidFig.layout.updatemenus[1].buttons;

// page style: no Plotly buttons, no KPI boxes inside the chart, smaller chart
covidFig.layout.updatemenus = [];
covidFig.layout.annotations.forEach((a, i) => { if (i >= 2 && i <= 4) a.visible = false; });
covidFig.layout.paper_bgcolor = "rgba(0,0,0,0)";
covidFig.layout.font.family = "'Source Sans 3', system-ui, sans-serif";
covidFig.layout.height = 300;
covidFig.layout.margin = { t: 30, b: 60, l: 70, r: 20 };

Plotly.newPlot("covid-chart", covidFig.data, covidFig.layout, { displayModeBar: false, responsive: true });

const chart = document.getElementById("covid-chart");
const panel = document.getElementById("covid-panel");

// ---------- 2. KPI cards and buttons (HTML) ----------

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

let currentMetric = "count";
let currentSex = "Total";

const ON = "bg-[#dc2626] text-white";
const OFF = "text-zinc-300 hover:text-white";

// "+82%" from an index where 2019 = 100
function change(index) {
  const value = Math.round(index - 100);
  return (value >= 0 ? "+" : "") + value + "%";
}

function renderKPIs() {
  let html = "";
  KPI_YEARS.forEach((k) => {
    const row = COVID_DATA.data.find((r) => r.Year === k.year && r.Sex === currentSex);
    html += `
      <div class="rounded-xl border border-zinc-800 bg-[#111111] px-4 py-2.5">
        <div class="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">${k.title}</div>
        <div class="flex items-baseline gap-2 mt-1">
          <span class="font-display text-2xl font-bold text-white tabular-nums">${change(row.Index_total)}</span>
          <span class="text-xs text-zinc-400">all ages</span>
        </div>
        <div class="flex items-baseline gap-2">
          <span class="font-display text-lg font-bold text-[#ef4444] tabular-nums">${change(row.Index_18_24)}</span>
          <span class="text-xs text-zinc-400">ages 18–24</span>
        </div>
        <div class="text-[10px] text-zinc-500 mt-1">vs 2019 · recorded counts</div>
      </div>`;
  });
  document.getElementById("covid-kpis").innerHTML = html;
}

function renderButtons() {
  let metricHtml = "";
  METRICS.forEach((m) => {
    metricHtml += `<button data-metric="${m.key}" class="px-4 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition-colors ${m.key === currentMetric ? ON : OFF}">${m.label}</button>`;
  });
  document.getElementById("covid-metric-btns").innerHTML = metricHtml;

  let sexHtml = "";
  SEXES.forEach((s) => {
    sexHtml += `<button data-sex="${s.key}" class="px-4 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition-colors ${s.key === currentSex ? ON : OFF}">${s.label}</button>`;
  });
  document.getElementById("covid-sex-btns").innerHTML = sexHtml;

  document.querySelectorAll("[data-metric]").forEach((b) => { b.onclick = () => showMetric(b.dataset.metric); });
  document.querySelectorAll("[data-sex]").forEach((b) => { b.onclick = () => showSex(b.dataset.sex); });
}

// "How to read" legend under the chart: the selected metric is highlighted
function renderNote() {
  const box = document.getElementById("covid-metric-note");
  if (!box) return;

  let html = `<div class="grid grid-cols-1 sm:grid-cols-3 gap-2">`;
  METRICS.forEach((m) => {
    const active = m.key === currentMetric;
    html += `
      <div class="rounded-xl border px-3 py-2 ${active ? "border-[#dc2626] bg-[#1a0b0d]" : "border-zinc-800"}">
        <div class="text-[11px] font-extrabold ${active ? "text-[#ef4444]" : "text-zinc-400"}">${m.label}</div>
        <div class="text-xs text-zinc-400 leading-snug mt-0.5">${METRIC_NOTES[m.key]}</div>
      </div>`;
  });
  html += `</div>`;

  // the 18-24 drop in 2024 only shows in the count and growth views
  if (currentMetric !== "share") {
    const row = COVID_DATA.data.find((r) => r.Year === 2024 && r.Sex === currentSex);
    html += `
      <p class="text-xs text-zinc-400 mt-2">
        <span class="font-bold text-zinc-200">Note on 2024:</span>
        the 18–24 line drops because age was not recorded for ${Math.round(row["Unknown age %"])}% of victims,
        not because fewer young people asked for help.
      </p>`;
  }
  box.innerHTML = html;
}

// ---------- 3. Functions that change the chart ----------

function showMetric(metric) {
  const index = METRICS.findIndex((m) => m.key === metric);
  const button = metricButtons[index];
  Plotly.update(chart, button.args[0], button.args[1]);
  currentMetric = metric;
  renderButtons();
  renderNote();
}

function showSex(sex) {
  const index = SEXES.findIndex((s) => s.key === sex);
  const button = sexButtons[index];
  Plotly.update(chart, button.args[0], button.args[1]);
  currentSex = sex;
  renderButtons();
  renderKPIs();
  renderNote();
}

// light grey band on one year (keeps the two shapes and six labels made in Python)
// for 2023 a dashed line also marks November 2023, when Giulia Cecchettin was killed
function highlightYear(year) {
  const shapes = chart.layout.shapes.slice(0, 2);
  const annotations = chart.layout.annotations.slice(0, 6);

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

  Plotly.relayout(chart, { shapes: shapes, annotations: annotations });
}

// ---------- 4. Average victims per year: before, during and after COVID ----------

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

// ---------- 5. Guided exploration ----------

let step = 0;

function showGuided() {
  const s = COVID_DATA.steps[step];
  const total = COVID_DATA.steps.length;

  panel.innerHTML = `
    <div class="flex flex-col h-full gap-4">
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
        <button id="covid-prev" class="flex-1 text-xs font-bold px-3 py-2 rounded-full border border-zinc-700 text-white hover:border-[#dc2626] disabled:opacity-30">← Previous</button>
        <button id="covid-next" class="flex-1 text-xs font-bold px-3 py-2 rounded-full bg-[#dc2626] text-white hover:bg-[#b91c1c] disabled:opacity-30">Next →</button>
      </div>
    </div>`;

  document.getElementById("covid-prev").disabled = (step === 0);
  document.getElementById("covid-next").disabled = (step === total - 1);
  document.getElementById("covid-prev").onclick = () => { step = step - 1; showGuided(); };
  document.getElementById("covid-next").onclick = () => { step = step + 1; showGuided(); };

  showSex("Total");
  showMetric(s.metric);
  highlightYear(s.year);
}

// ---------- 6. Free exploration ----------

function showFree() {
  let cards = "";
  COVID_DATA.events.forEach((e, i) => {
    cards += `
      <button class="covid-event w-full text-left rounded-xl border border-zinc-800 px-3 py-2.5 hover:border-[#dc2626]" data-i="${i}">
        <span class="text-[11px] font-extrabold text-[#ef4444]">${e.year}</span>
        <span class="block text-sm font-bold text-white">${e.title}</span>
      </button>`;
  });

  panel.innerHTML = `
    <div class="flex flex-col gap-3">
      <span class="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#ef4444]">Timeline</span>
      <div class="space-y-2">${cards}</div>
      <p id="covid-event-text" class="text-sm text-zinc-300 leading-relaxed">Click an event to see it on the chart.</p>
    </div>`;

  panel.querySelectorAll(".covid-event").forEach((card) => {
    card.onclick = () => {
      const e = COVID_DATA.events[card.dataset.i];
      document.getElementById("covid-event-text").textContent = e.text;
      panel.querySelectorAll(".covid-event").forEach((c) => c.classList.remove("border-[#dc2626]", "bg-[#1a0b0d]"));
      card.classList.add("border-[#dc2626]", "bg-[#1a0b0d]");
      highlightYear(e.year);
    };
  });
}

// ---------- 7. Switch between the two modes ----------

const guidedBtn = document.getElementById("mode-guided");
const freeBtn = document.getElementById("mode-free");

function setMode(mode) {
  const on = "bg-[#dc2626] text-white border-[#dc2626]";
  const off = "text-zinc-300 border-zinc-700";
  guidedBtn.className = "text-xs font-bold px-4 py-1.5 rounded-full border " + (mode === "guided" ? on : off);
  freeBtn.className = "text-xs font-bold px-4 py-1.5 rounded-full border " + (mode === "free" ? on : off);
  if (mode === "guided") showGuided(); else showFree();
}

guidedBtn.onclick = () => setMode("guided");
freeBtn.onclick = () => setMode("free");

renderButtons();
renderKPIs();
renderNote();
setMode("guided");
