
# Behind Every Call, a Story — 1522 Helpline Data Visualization

An interactive data storytelling and visualization project exploring calls made to **1522**, Italy's free and anonymous public helpline against violence and stalking, over the decade **2015–2024**.

---

## How to Run the Project

### 1. Interactive web dashboard (`dashboard.html`)

The dashboard is built with HTML5, Tailwind CSS, vanilla JavaScript, and custom SVG charts, and can be run in two ways:

* **Via local web server (recommended):** Start a local HTTP server from the root directory of the repository so `dashboard.html` can dynamically fetch `./regioni_1522_data.json`:

  ```bash
  # Using Python
  python -m http.server 8000
  ```

  Then open `http://localhost:8000/dashboard.html` in your browser (alternatively, use the **Live Server** extension in VS Code).
* **Directly in the browser:** Double-click `dashboard.html` to open it locally. If external `fetch()` requests are blocked by `file://` browser policies, the dashboard automatically falls back to its embedded dataset.

### 2. Python Data Processing & Charts Notebook

To reproduce the statistical aggregations, static Matplotlib figures, and the JSON payload consumed by the dashboard:

1. Install the required Python dependencies:

   ```bash
   pip install -r requirements.txt
   ```

   *(Main libraries: `pandas`, `numpy`, `matplotlib`, `jupyter`.)*
2. Open and run all cells in:

   ```text
   Codici visualizzazioni/4 Regions charts and comparison (Serena).ipynb
   ```
3. The notebook reads the cleaned CSV files (`Big Dataset.csv` and `Vittime_sesso_eta_regione_pulito.csv`) and exports the updated `regioni_1522_data.json` into the project root directory.

---

## Data Sources

All data analyzed in this project comes from official public releases by **ISTAT** (Italian National Institute of Statistics) and the **Department for Equal Opportunities** (Presidency of the Council of Ministers of Italy), covering the period **2015–2024**:

* **ISTAT — 1522 Anti-Violence and Stalking Helpline Data (2015–2024):** Regional and national annual call volumes, caller sex breakdown (`Female`, `Male`, `Not stated`), victim demographic profiles, and age-class distributions (with a specific focus on the **18–24 youth cohort**).
* **ISTAT — Resident Population Data (2015–2024):** Regional resident population figures used to compute population-normalized incidence rates per 100,000 inhabitants (`Mean Rate / 100k`).
* **Cleaned Project Datasets (`Dataset Puliti/`):**
  * `Big Dataset.csv` — Aggregated regional call totals, caller sex counts, and resident population (`2015–2024`).
  * `Vittime_sesso_eta_regione_pulito.csv` — Regional call counts broken down by sex and age group (`2015–2024`).

---

## Team Contributions

* **Serena:**

  * Designed and developed the overall structure and UI/UX of the interactive web dashboard (`dashboard.html`), implementing **Module A** (the interactive 1522 red handset dialer with DTMF audio/vibration feedback and service overview) and **Section 03** (*Sub-National Call Volume, Sex Distribution & Age Cohort 18–24*).
  * Built the interactive timeline controls (year slider, play/pause animation, and 10-year cumulative toggle), KPI cards, annual call volume line chart, 18–24 age cohort column chart, unit-scale sex pictogram (`1 unit = 50 calls`), and the 2015–2024 regional comparative summary matrix.
  * Conducted the sub-national data analysis for **Liguria** and developed the Python pipeline (`Codici visualizzazioni/4 Regions charts and comparison (Serena).ipynb`) that processes the cleaned ISTAT CSV files, generates the static Matplotlib charts, and exports `regioni_1522_data.json`.
* **Chiara:**
* **Camilla:**
* **Sabrina:**
