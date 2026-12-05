// Section 01B – "A spike or a new normal?"
// Draws the chart made in Python and adds the guided and free exploration.

// ---------- 1. Chart ----------

const covidFig = COVID_DATA.figure;
covidFig.layout.paper_bgcolor = "rgba(0,0,0,0)";
covidFig.layout.font.family = "'Source Sans 3', system-ui, sans-serif";
covidFig.layout.margin.t = 250;
Plotly.newPlot("covid-chart", covidFig.data, covidFig.layout, { displayModeBar: false, responsive: true });

const chart = document.getElementById("covid-chart");
const panel = document.getElementById("covid-panel");

// ---------- 2. Functions that change the chart ----------

// press one of the metric buttons made in Python (0 = count, 1 = growth, 2 = share)
function showMetric(metric) {
  const index = { count: 0, growth: 1, share: 2 }[metric];
  const button = covidFig.layout.updatemenus[0].buttons[index];
  Plotly.update(chart, button.args[0], { ...button.args[1], "updatemenus[0].active": index });
}

// go back to "All" sexes
function showAllSexes() {
  const button = covidFig.layout.updatemenus[1].buttons[0];
  Plotly.update(chart, button.args[0], { ...button.args[1], "updatemenus[1].active": 0 });
}

// light grey band on one year (keeps the two shapes made in Python)
function highlightYear(year) {
  const shapes = chart.layout.shapes.slice(0, 2);
  shapes.push({
    type: "rect", xref: "x", yref: "paper",
    x0: year - 0.4, x1: year + 0.4, y0: 0, y1: 1,
    fillcolor: "#ffffff", opacity: 0.08, line: { width: 0 }, layer: "below",
  });
  Plotly.relayout(chart, { shapes: shapes });
}
// ---------- 3. Average victims per year: before, during and after COVID ----------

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
  return html;
}

// ---------- 4. Guided exploration ----------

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

  showAllSexes();
  showMetric(s.metric);
  highlightYear(s.year);
}

// ---------- 5. Free exploration ----------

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

// ---------- 6. Switch between the two modes ----------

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
setMode("guided");