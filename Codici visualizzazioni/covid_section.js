// Section 02 – "When home is not safe" (A spike or a new normal?)
// Draws the chart made in Python and adds KPI cards, buttons, a tooltip,
// smooth changes between views, guided and free exploration.

// ---------- 1. Settings ----------

var METRICS = [
  { key: "count", label: "Number of victims", note: "How many victims contacted 1522 each year." },
  { key: "growth", label: "Relative growth", note: "Change compared with 2019 (2019 = 100, 200 = twice as many)." },
  { key: "share", label: "Age group share", note: "% aged 18–24 among victims whose age is known." },
];
var SEXES = [
  { key: "Total", label: "All" },
  { key: "Female", label: "Female" },
  { key: "Male", label: "Male" },
];
var KPI_YEARS = [
  { year: 2020, title: "2020 · Pandemic shock" },
  { year: 2022, title: "2022 · The drop" },
  { year: 2024, title: "2024 · Latest year" },
];

// what each of the six Python lines shows: all ages, ages 18-24 or age not recorded
var ROLE = ["all", "young", "all", "young", "young", "unknown"];

// colour of the 18-24 line: red for all victims, pink and blue (as in Serena's section) for female and male
var YOUNG_COLORS = { Total: "#F60122", Female: "#ec4899", Male: "#3b82f6" };

// what the reader has chosen, and what the chart shows right now
var chosen = { metric: "count", sex: "Total", year: null };
var shown = { metric: "count", sex: "Total", year: null, mode: "guided" };
var busy = false; // true while the lines are moving
var currentMode = "guided"; // "guided" or "free"

// dated events marked on the chart with a dashed red line in the free exploration
// (x = year + months passed / 12; side = where the label goes, so it does not cover "Pandemic shock")
var MARKERS = [
  { year: 2019, x: 2019 + 7 / 12, label: "Aug 2019", side: "right" },   // Codice Rosso law (9 August 2019)
  { year: 2023, x: 2023 + 10 / 12, label: "Nov 2023", side: "center" }, // murder of Giulia Cecchettin
];

// how long the lines take to move, in milliseconds (0 if the reader asked for less motion)
var DURATION = 650;
if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) DURATION = 0;

// styles for the animations: a <style> block added to the head of the page
document.head.insertAdjacentHTML("beforeend", `<style>
  /* lines of the chart fade in and out, and change colour gently */
  #covid-chart .scatterlayer .trace { transition: opacity 0.3s ease; }
  #covid-chart .scatterlayer .trace path, #covid-chart .scatterlayer .trace .point { transition: stroke 0.5s ease, fill 0.5s ease; }
  /* a line is hidden when the chart has the class covid-hide-<number of the line> */
  #covid-chart.covid-hide-0 .tracecovid0, #covid-chart.covid-hide-1 .tracecovid1,
  #covid-chart.covid-hide-2 .tracecovid2, #covid-chart.covid-hide-3 .tracecovid3,
  #covid-chart.covid-hide-4 .tracecovid4, #covid-chart.covid-hide-5 .tracecovid5 { opacity: 0 !important; }
  /* new content in the panel slides in gently */
  .covid-fade { animation: covid-fade 0.45s ease-out; }
  @keyframes covid-fade { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
  /* the text of a key moment opens smoothly */
  .covid-more { display: grid; grid-template-rows: 0fr; transition: grid-template-rows 0.5s ease-out; }
  .covid-open .covid-more { grid-template-rows: 1fr; }
</style>`);

// ---------- 2. Small helpers ----------

// the row of the data for one year and one sex (like a filter in pandas)
function getRow(year, sex) {
  for (let i = 0; i < COVID_DATA.data.length; i++) {
    var row = COVID_DATA.data[i];
    if (row.Year === year && row.Sex === sex) return row;
  }
}

// position of a key in a list: positionOf(METRICS, "growth") gives 1
function positionOf(list, key) {
  for (let i = 0; i < list.length; i++) {
    if (list[i].key === key) return i;
  }
}

// "+82%" from an index where 2019 = 100
function change(index) {
  var value = Math.round(index - 100);
  if (value >= 0) return "+" + value + "%";
  return value + "%";
}

// " · +81.7% vs previous year" (nothing for 2015, which has no previous year)
function versusLastYear(value) {
  if (value === null) return "";
  if (value >= 0) return " · +" + value.toFixed(1) + "% vs previous year";
  return " · " + value.toFixed(1) + "% vs previous year";
}

// ---------- 3. Chart ----------

var covidFig = COVID_DATA.figure;
var chart = document.getElementById("covid-chart");
var panel = document.getElementById("covid-panel");

// keep the buttons made in Python: our HTML buttons use what they contain
var metricButtons = covidFig.layout.updatemenus[0].buttons;
var sexButtons = covidFig.layout.updatemenus[1].buttons;
metricButtons[2].args[1]["yaxis.title.text"] = "% aged 18–24"; // the full title was cut off

// page style: no Plotly buttons, no KPI boxes inside the chart, smaller chart
covidFig.layout.updatemenus = [];
covidFig.layout.annotations[2].visible = false;
covidFig.layout.annotations[3].visible = false;
covidFig.layout.annotations[4].visible = false;
covidFig.layout.paper_bgcolor = "rgba(0,0,0,0)";
covidFig.layout.font.family = "'Source Sans 3', system-ui, sans-serif";
covidFig.layout.height = 300;
covidFig.layout.margin = { t: 30, b: 70, l: 80, r: 20 };
covidFig.layout.yaxis.ticklabelstandoff = 10; // space between the numbers and the chart
covidFig.layout.xaxis.ticklabelstandoff = 6;  // same for the years
covidFig.layout.legend.y = -0.2;              // legend and note on missing sex under the years
covidFig.layout.annotations[5].y = -0.2;

// each line gets a name (for the fades), keeps all its points (so it moves smoothly)
// and uses our tooltip instead of Plotly's hover box
for (let i = 0; i < covidFig.data.length; i++) {
  covidFig.data[i].uid = "covid" + i;
  covidFig.data[i].line.simplify = false;
  covidFig.data[i].hoverinfo = "none";
  delete covidFig.data[i].hovertemplate;
}

// hover anywhere in the column of a year; a thin vertical line marks it
covidFig.layout.hovermode = "x";
covidFig.layout.hoverdistance = -1;
covidFig.layout.spikedistance = -1;
covidFig.layout.xaxis.showspikes = true;
covidFig.layout.xaxis.spikemode = "across";
covidFig.layout.xaxis.spikesnap = "data";
covidFig.layout.xaxis.spikecolor = "#52525b";
covidFig.layout.xaxis.spikethickness = 1;
covidFig.layout.xaxis.spikedash = "solid";

// fixed limits for the y axis: we choose them ourselves, so the lines can move smoothly
covidFig.layout.yaxis.range = yRange("count", "Total");
covidFig.layout.yaxis.autorange = false;

Plotly.newPlot("covid-chart", covidFig.data, covidFig.layout, { displayModeBar: false, responsive: true });

// ---------- 4. Tooltip ----------

// the tooltip is a small box placed over the chart, hidden until the mouse is on a year
var tip = document.createElement("div");
tip.className = "hidden absolute pointer-events-none z-10 rounded-xl bg-[#18181b] border border-zinc-700 px-3 py-2 text-xs text-zinc-300 shadow-lg whitespace-nowrap";
chart.parentElement.classList.add("relative");
chart.parentElement.appendChild(tip);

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
  var r = getRow(year, shown.sex);
  var who = "all victims";
  if (shown.sex !== "Total") who = shown.sex.toLowerCase() + " victims";

  tip.innerHTML =
    `<div class="font-extrabold text-white">${year} <span class="font-normal text-zinc-400">· ${who}</span></div>` +
    tipLine(covidFig.data[0].line.color, "All ages",
            r.Total.toLocaleString("en-US") + " victims",
            change(r.Index_total) + " vs 2019" + versusLastYear(r.YoY_total)) +
    tipLine(YOUNG_COLORS[shown.sex], "Ages 18–24",
            r["18-24"].toLocaleString("en-US") + " victims",
            change(r.Index_18_24) + " vs 2019" + versusLastYear(r.YoY_18_24) +
            "<br>" + r.Share.toFixed(1) + "% of victims with known age") +
    tipLine(covidFig.data[5].line.color, "Age not recorded",
            r["Unknown age"].toLocaleString("en-US") + " victims",
            Math.round(r["Unknown age %"]) + "% of all victims");
  tip.classList.remove("hidden");
}

// the tooltip follows the mouse, and moves to the other side near the edges
function moveTip(e) {
  var box = tip.parentElement.getBoundingClientRect();
  var left = e.clientX - box.left + 16;
  var top = e.clientY - box.top + 16;
  if (left + tip.offsetWidth > box.width) left = e.clientX - box.left - tip.offsetWidth - 16;
  if (top + tip.offsetHeight > box.height) top = e.clientY - box.top - tip.offsetHeight - 16;
  tip.style.left = left + "px";
  tip.style.top = top + "px";
}

chart.on("plotly_hover", function (event) {
  showTip(event.points[0].x);
  moveTip(event.event);
});
chart.on("plotly_unhover", function () {
  tip.classList.add("hidden");
});
chart.onmousemove = moveTip;

// ---------- 5. KPI cards, buttons and legend ----------

var ON = "bg-[#dc2626] text-white";
var OFF = "text-zinc-300 hover:text-white";
var PILL = "px-4 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap transition-colors duration-300 ";

// the HTML is written once; refreshControls() then changes only numbers and colours
function buildControls() {
  var html = "";
  for (let i = 0; i < KPI_YEARS.length; i++) {
    html += `
      <div class="rounded-xl border border-zinc-800 bg-[#111111] px-4 py-2.5">
        <div class="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">${KPI_YEARS[i].title}</div>
        <div class="flex items-baseline gap-2 mt-1">
          <span id="covid-kpi-all-${i}" class="font-display text-2xl font-bold text-white tabular-nums"></span>
          <span class="text-xs text-zinc-400">all ages</span>
        </div>
        <div class="flex items-baseline gap-2">
          <span id="covid-kpi-young-${i}" class="font-display text-lg font-bold text-[#ef4444] tabular-nums transition-colors duration-300"></span>
          <span class="text-xs text-zinc-400">ages 18–24</span>
        </div>
        <div class="text-[10px] text-zinc-500 mt-1">vs 2019 · recorded counts</div>
      </div>`;
  }
  document.getElementById("covid-kpis").innerHTML = html;

  html = "";
  for (let i = 0; i < METRICS.length; i++) {
    html += `<button id="covid-btn-${METRICS[i].key}" onclick="choose('metric', '${METRICS[i].key}')">${METRICS[i].label}</button>`;
  }
  document.getElementById("covid-metric-btns").innerHTML = html;

  html = "";
  for (let i = 0; i < SEXES.length; i++) {
    html += `<button id="covid-btn-${SEXES[i].key}" onclick="choose('sex', '${SEXES[i].key}')">${SEXES[i].label}</button>`;
  }
  document.getElementById("covid-sex-btns").innerHTML = html;

  var box = document.getElementById("covid-metric-note");
  if (!box) return;
  html = `<div class="grid grid-cols-1 sm:grid-cols-3 gap-2">`;
  for (let i = 0; i < METRICS.length; i++) {
    html += `
      <div id="covid-note-${METRICS[i].key}">
        <div>${METRICS[i].label}</div>
        <div class="text-xs text-zinc-400 leading-snug mt-0.5">${METRICS[i].note}</div>
      </div>`;
  }
  html += `</div><p id="covid-note-2024"></p>`;
  box.innerHTML = html;
}

function refreshControls() {
  // KPI cards: change compared with 2019 for the chosen sex
  for (let i = 0; i < KPI_YEARS.length; i++) {
    var row = getRow(KPI_YEARS[i].year, chosen.sex);
    document.getElementById("covid-kpi-all-" + i).textContent = change(row.Index_total);
    var young = document.getElementById("covid-kpi-young-" + i);
    young.textContent = change(row.Index_18_24);
    // same colour as the 18-24 line: red for all (the class), pink for female, blue for male
    if (chosen.sex === "Total") young.style.color = "";
    else young.style.color = YOUNG_COLORS[chosen.sex];
  }

  // buttons and legend cards: the chosen one is red
  for (let i = 0; i < METRICS.length; i++) {
    var key = METRICS[i].key;
    var button = document.getElementById("covid-btn-" + key);
    var card = document.getElementById("covid-note-" + key);
    if (key === chosen.metric) {
      button.className = PILL + ON;
      if (card) {
        card.className = "rounded-xl border border-[#dc2626] bg-[#1a0b0d] px-3 py-2 transition-colors duration-300";
        card.firstElementChild.className = "text-[11px] font-extrabold text-[#ef4444]";
      }
    } else {
      button.className = PILL + OFF;
      if (card) {
        card.className = "rounded-xl border border-zinc-800 px-3 py-2 transition-colors duration-300";
        card.firstElementChild.className = "text-[11px] font-extrabold text-zinc-400";
      }
    }
  }
  for (let i = 0; i < SEXES.length; i++) {
    var sexButton = document.getElementById("covid-btn-" + SEXES[i].key);
    if (SEXES[i].key === chosen.sex) sexButton.className = PILL + ON;
    else sexButton.className = PILL + OFF;
  }

  // the 18-24 drop in 2024 only shows in the count and growth views
  var note = document.getElementById("covid-note-2024");
  if (note) {
    var row2024 = getRow(2024, chosen.sex);
    note.innerHTML = `<span class="font-bold text-zinc-200">Note on 2024:</span>
      the 18–24 line drops because age was not recorded for ${Math.round(row2024["Unknown age %"])}% of victims,
      not because fewer young people asked for help.`;
    if (chosen.metric === "share") note.className = "hidden";
    else note.className = "text-xs text-zinc-400 mt-2";
  }

  // number line inside the cards of the free exploration (only when they are on the page)
  for (let i = 0; i < COVID_DATA.events.length; i++) {
    var stats = document.getElementById("covid-stats-" + i);
    if (stats) stats.textContent = eventStats(COVID_DATA.events[i].year);
  }
}

// ---------- 6. Changing the chart smoothly ----------

// numbers of the lines that are visible in a view: visibleLines("count") gives [0, 1, 5]
function visibleLines(metric) {
  var visible = metricButtons[positionOf(METRICS, metric)].args[0].visible;
  var lines = [];
  for (let i = 0; i < visible.length; i++) {
    if (visible[i]) lines.push(i);
  }
  return lines;
}

// values of the six lines for one sex (prepared in Python, inside the sex buttons)
function linesFor(sex) {
  return sexButtons[positionOf(SEXES, sex)].args[0].y;
}

// y axis limits for a view: from 0 for counts and shares, around 100 for growth
function yRange(metric, sex) {
  var ys = linesFor(sex);
  var lines = visibleLines(metric);
  var low = 100; // growth: the axis always shows the 2019 line (100)
  var high = 0;
  for (let i = 0; i < lines.length; i++) {
    var values = ys[lines[i]];
    for (let j = 0; j < values.length; j++) {
      if (values[j] !== null && values[j] < low) low = values[j];
      if (values[j] !== null && values[j] > high) high = values[j];
    }
  }
  if (metric === "growth") {
    if (high < 100) high = 100;
    var pad = (high - low) * 0.1;
    return [low - pad, high + pad];
  }
  return [0, high * 1.1];
}

// the line of a view that shows the same thing as line i (-1 if there is none)
function partner(i, lines) {
  for (let k = 0; k < lines.length; k++) {
    if (ROLE[lines[k]] === ROLE[i]) return lines[k];
  }
  return -1;
}

// light grey band on one year (keeps the two shapes and six labels made in Python);
// in the free exploration, a dashed red line also marks the month of the event (see MARKERS)
function highlightLayout(year) {
  var shapes = chart.layout.shapes.slice(0, 2);
  var annotations = chart.layout.annotations.slice(0, 6);
  if (year === null) return { shapes: shapes, annotations: annotations };

  shapes.push({
    type: "rect", xref: "x", yref: "paper",
    x0: year - 0.4, x1: year + 0.4, y0: 0, y1: 1,
    fillcolor: "#ffffff", opacity: 0.08, line: { width: 0 }, layer: "below",
  });
  for (let i = 0; i < MARKERS.length; i++) {
    var marker = MARKERS[i];
    if (marker.year === year && currentMode === "free") {
      shapes.push({
        type: "line", xref: "x", yref: "paper",
        x0: marker.x, x1: marker.x, y0: 0, y1: 1,
        line: { color: "#ef4444", width: 1.5, dash: "dash" },
      });
      annotations.push({
        x: marker.x, y: 1, xref: "x", yref: "paper", xanchor: marker.side, yanchor: "bottom", showarrow: false,
        text: marker.label, font: { color: "#ef4444", size: 11 },
      });
    }
  }
  return { shapes: shapes, annotations: annotations };
}

// colours of the six lines for one sex: only the 18-24 lines change
function lineColors(sex) {
  var colors = [];
  for (let i = 0; i < ROLE.length; i++) {
    if (ROLE[i] === "young") colors.push(YOUNG_COLORS[sex]);
    else colors.push(covidFig.data[i].line.color);
  }
  return colors;
}

// hide or show line i (the fade is in the <style> block of section 1)
function hideLine(i) { chart.classList.add("covid-hide-" + i); }
function showLine(i) { chart.classList.remove("covid-hide-" + i); }

function draw() {
  var next = { metric: chosen.metric, sex: chosen.sex, year: chosen.year, mode: currentMode };
  // new year highlighted, or new mode (the dashed lines only show in the free exploration)
  if (next.year !== shown.year || next.mode !== shown.mode) Plotly.relayout(chart, highlightLayout(next.year));

  // only the highlighted year changed: no lines to move
  if (next.metric === shown.metric && next.sex === shown.sex) {
    shown = next;
    return;
  }

  // the 18-24 line takes the colour of the new sex while it moves
  if (next.sex !== shown.sex) {
    var colors = lineColors(next.sex);
    Plotly.restyle(chart, { "line.color": colors, "marker.color": colors });
  }

  busy = true;
  var before = visibleLines(shown.metric);
  var after = visibleLines(next.metric);
  var ys = linesFor(next.sex);
  var range = yRange(next.metric, next.sex);

  // where a value of the new view will be on the screen, measured on the axis we see now
  var a0 = chart.layout.yaxis.range[0];
  var a1 = chart.layout.yaxis.range[1];
  function onCurrentAxis(v) {
    if (v === null) return null;
    return a0 + (v - range[0]) / (range[1] - range[0]) * (a1 - a0);
  }

  // 1. lines that stay slide to their new place, lines that go away fade out
  var moving = [];
  var targets = [];
  for (let k = 0; k < before.length; k++) {
    var i = before[k];
    var j = partner(i, after);
    if (j === -1) {
      hideLine(i);
    } else {
      var newY = [];
      for (let n = 0; n < ys[j].length; n++) newY.push(onCurrentAxis(ys[j][n]));
      moving.push(i);
      targets.push({ y: newY });
    }
  }

  Plotly.animate(chart,
    { data: targets, traces: moving },
    { transition: { duration: DURATION, easing: "cubic-in-out" }, frame: { duration: DURATION, redraw: false }, mode: "immediate" }
  ).then(function () {
    // 2. switch to the lines and the axis of the new view: on the screen nothing moves
    var entering = [];
    for (let k = 0; k < after.length; k++) {
      if (partner(after[k], before) === -1) {
        entering.push(after[k]);
        hideLine(after[k]);
      }
    }
    var m = positionOf(METRICS, next.metric);
    var s = positionOf(SEXES, next.sex);
    var layout = Object.assign({}, sexButtons[s].args[1], metricButtons[m].args[1]);
    layout["yaxis.range"] = range;
    Plotly.update(chart, { visible: metricButtons[m].args[0].visible, y: ys }, layout);
    for (let k = 0; k < before.length; k++) showLine(before[k]);

    // 3. new lines fade in
    setTimeout(function () {
      for (let k = 0; k < entering.length; k++) showLine(entering[k]);
    }, 30);

    shown = next;
    busy = false;
    // if the reader changed something while the lines were moving, draw again
    if (chosen.metric !== shown.metric || chosen.sex !== shown.sex || chosen.year !== shown.year) draw();
  });
}

function refresh() {
  refreshControls();
  if (!busy) draw();
}

// called by the buttons: choose('metric', 'growth'), choose('sex', 'Female')
function choose(what, value) {
  chosen[what] = value;
  refresh();
}

// ---------- 7. Average victims per year: before, during and after COVID ----------

var PERIODS = [
  { period: "2015-2019", label: "Before COVID", start: 2015, end: 2019 },
  { period: "2020-2021", label: "During COVID", start: 2020, end: 2021 },
  { period: "2022-2024", label: "After COVID", start: 2022, end: 2024 },
];

// average yearly number of victims (all sexes) in one period
function periodAverage(p) {
  var sum = 0;
  for (let year = p.start; year <= p.end; year++) sum = sum + getRow(year, "Total").Total;
  return sum / (p.end - p.start + 1);
}

// three small cards with a bar; the period of the selected year is highlighted
function periodsHTML(year) {
  var averages = [];
  var max = 0;
  for (let i = 0; i < PERIODS.length; i++) {
    averages.push(periodAverage(PERIODS[i]));
    if (averages[i] > max) max = averages[i];
  }

  var html = "";
  for (let i = 0; i < PERIODS.length; i++) {
    var p = PERIODS[i];
    var active = year >= p.start && year <= p.end;
    var card = "border-zinc-800", label = "text-zinc-400", bar = "bg-zinc-500";
    if (active) { card = "border-[#dc2626] bg-[#1a0b0d]"; label = "text-[#ef4444]"; bar = "bg-[#dc2626]"; }
    html += `
      <div class="rounded-xl border px-3 py-2 ${card}">
        <div class="flex justify-between text-[11px] font-bold">
          <span class="${label}">${p.label} · ${p.start}–${p.end}</span>
          <span class="text-white tabular-nums">${Math.round(averages[i]).toLocaleString("en-US")}</span>
        </div>
        <div class="h-1.5 mt-2 rounded-full bg-zinc-800">
          <div class="h-full rounded-full ${bar}" style="width: ${averages[i] / max * 100}%"></div>
        </div>
      </div>`;
  }
  html += `<p class="text-[11px] text-zinc-500 leading-snug">The 2022–2024 average is pulled down by 2022.
    Both 2023 and 2024 are higher than any pandemic year.</p>`;
  return html;
}

// ---------- 8. Guided exploration ----------

var step = 0;

function showGuided() {
  var s = COVID_DATA.steps[step];
  var total = COVID_DATA.steps.length;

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
        <button id="covid-prev" onclick="previousStep()" class="flex-1 text-xs font-bold px-3 py-2 rounded-full border border-zinc-700 text-white hover:border-[#dc2626] transition-colors disabled:opacity-30">← Previous</button>
        <button id="covid-next" onclick="nextStep()" class="flex-1 text-xs font-bold px-3 py-2 rounded-full bg-[#dc2626] text-white hover:bg-[#b91c1c] transition-colors disabled:opacity-30">Next →</button>
      </div>
    </div>`;

  document.getElementById("covid-prev").disabled = (step === 0);
  document.getElementById("covid-next").disabled = (step === total - 1);

  // the chart follows the step: all sexes, the metric of the step, its year highlighted
  chosen.metric = s.metric;
  chosen.sex = "Total";
  chosen.year = s.year;
  refresh();
}

function previousStep() { step = step - 1; showGuided(); }
function nextStep() { step = step + 1; showGuided(); }

// ---------- 9. Free exploration ----------

var CARD = "block w-full text-left rounded-xl border px-3 py-2.5 hover:border-[#dc2626] transition-colors duration-300 ";

// "15,708 victims · +82% vs 2019 · +81.7% vs previous year", for the sex chosen with the buttons
function eventStats(year) {
  var r = getRow(year, chosen.sex);
  var who = "victims";
  if (chosen.sex !== "Total") who = chosen.sex.toLowerCase() + " victims";
  return r.Total.toLocaleString("en-US") + " " + who + " · " + change(r.Index_total) + " vs 2019" + versusLastYear(r.YoY_total);
}

function showFree() {
  var cards = "";
  for (let i = 0; i < COVID_DATA.events.length; i++) {
    var e = COVID_DATA.events[i];
    cards += `
      <button id="covid-event-${i}" onclick="openMoment(${i})" class="${CARD}border-zinc-800">
        <span class="text-[11px] font-extrabold text-[#ef4444]">${e.year}</span>
        <span class="block text-sm font-bold text-white">${e.title}</span>
        <span class="covid-more">
          <span class="block overflow-hidden">
            <span id="covid-stats-${i}" class="block text-xs font-bold text-zinc-200 tabular-nums mt-2">${eventStats(e.year)}</span>
            <span class="block text-sm text-zinc-300 leading-relaxed mt-1">${e.text}</span>
          </span>
        </span>
      </button>`;
  }

  panel.innerHTML = `
    <div class="covid-fade flex flex-col gap-3">
      <div>
        <span class="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#ef4444]">Key moments</span>
        <p class="text-xs text-zinc-500 mt-1">Click a moment to see it on the chart.</p>
      </div>
      <div class="space-y-2">${cards}</div>
    </div>`;
}

// open the card that was clicked, close the others, and highlight its year on the chart
function openMoment(index) {
  for (let i = 0; i < COVID_DATA.events.length; i++) {
    var card = document.getElementById("covid-event-" + i);
    if (i === index) card.className = CARD + "covid-open border-[#dc2626] bg-[#1a0b0d]";
    else card.className = CARD + "border-zinc-800";
  }
  choose("year", COVID_DATA.events[index].year);
}

// ---------- 10. Switch between the two modes, and start ----------

var guidedBtn = document.getElementById("mode-guided");
var freeBtn = document.getElementById("mode-free");
var MODE = "text-xs font-bold px-4 py-1.5 rounded-full border transition-colors duration-300 ";
var MODE_ON = "bg-[#dc2626] text-white border-[#dc2626]";
var MODE_OFF = "text-zinc-300 border-zinc-700";

function setMode(mode) {
  currentMode = mode;
  if (mode === "guided") {
    guidedBtn.className = MODE + MODE_ON;
    freeBtn.className = MODE + MODE_OFF;
    showGuided();
  } else {
    guidedBtn.className = MODE + MODE_OFF;
    freeBtn.className = MODE + MODE_ON;
    showFree();
    choose("year", null); // no year highlighted until the reader clicks a moment
  }
}

guidedBtn.onclick = function () { setMode("guided"); };
freeBtn.onclick = function () { setMode("free"); };

buildControls();
refreshControls();
setMode("guided");
