
# One number, one Italy?

### Ten years of the 1522 anti-violence helpline in Italy (2015–2024)

1522 is Italy's free, anonymous helpline against violence and stalking. It's open 24 hours a day, every day of the year. Every person who contacts it adds a number to the official statistics, and behind each number there is a story.

We wanted to understand what those numbers say. **How has the number of people asking 1522 for help changed over ten years? Did the COVID-19 pandemic leave a mark? And does the picture look the same in every part of Italy?**

This project answers those questions with an interactive website built on official ISTAT data. 

To make the project personal, we also decided to look closely at where we come from and at people like us. We are four students from four different regions (Lazio, Liguria, Basilicata and Sicilia), so the story ends close to home. We follow our four regions one at a time across the ten years, from 2015 to 2024, and we focus on our own generation, people aged 18 to 24. **How many people asked 1522 for help in each of our regions, and how many of them were our age? Does the picture change from one region to another (normalising the data by population, as victims per 100,000 residents)?**

## The story, screen by screen

The site is a single page. You move through it one screen at a time.

1. **Dial 1522.** The site opens with a red telephone. Dial the real number and press call: the phone vibrates and the story begins.
2. **Who answers.** What the 1522 service is: free, anonymous, open 24/7, in eleven languages.
3. **The question.** Is there one Italy of the 1522? In ten years the number of victims who contacted the service more than doubled. We look at the answer from three sides (how much, when, what) and from our four home regions.
4. **01 – Where the voices come from.** Two interactive Tableau maps of Italy, with a year slider: victims who contacted 1522 per 100,000 residents in each region, and their age.
5. **02 – When home is not safe.** A Plotly chart made in Python that follows ten years of data before, during and after COVID-19 and asks whether the 2020 rise was a peak or a new normal, with a focus on our generation (18–24). You can follow a guided tour or explore the key moments freely.
6. **03 – From our homes, at our age.** Our four regions (Lazio, Liguria, Basilicata and Sicilia) one at a time, year by year from 2015 to 2024, with a play button and a 10-year cumulative view.
7. **04 – Side by side.** A table that compares the four regions over ten years. Selecting a row shows that region's victims per year, by sex and aged 18–24.
8. **05 – Does violence have a dialect?** A network of the 20 regions: two regions are linked when they report more than Italy as a whole of the same kinds of violence. It tests whether the groups follow the North–South line, during COVID-19 and after.
9. **06 – Back to the phone.** The answer to our question, in three findings.

## How to run it

### The website

The whole site lives in `dashboard.html`.

**Option 1, recommended: a small local server.** From the main folder of the repository, run:

```bash
python -m http.server 8000
```

Then open [http://localhost:8000/dashboard.html](http://localhost:8000/dashboard.html). In VS Code, the *Live Server* extension does the same job.

**Option 2: double-click `dashboard.html`.** This works too. If the browser blocks `regioni_1522_data.json` (some browsers do with local files), the page uses a copy of the same data stored inside the HTML.

You need an internet connection either way: Tailwind CSS, Plotly, the Google fonts and the Tableau Public maps all load online.

### The Python code

Install the libraries:

```bash
pip install -r requirements.txt
```

The project uses `pandas`, `numpy`, `openpyxl`, `matplotlib`, `plotly`, `networkx` and `jupyter`.

Then run the notebooks in this order (*Run All* in each one):

| # | Notebook                                                                  | Run it from                 | Output                                                                                                                                                        |
| :-: | ------------------------------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 | `File Python.ipynb`                                                     | Main folder                 | `Dataset Puliti/Big Dataset.csv` / `.xlsx` – victims by region, year and sex, with reason for contact, type of violence, population and rate per 100,000 |
| 2 | `Secondo dataset (Vittime,sesso, classi età, regione).ipynb`           | Main folder                 | `Dataset Puliti/Vittime_sesso_eta_regione_pulito.csv` / `.xlsx`                                                                                           |
| 3 | `Terzo dataset (sesso, tipo violenza, stato d'animo).ipynb`             | Main folder                 | `Dataset Puliti/Vittime_sesso_tipo_violenza_stato_animo_pulito.csv` / `.xlsx`                                                                             |
| 4 | `Codici visualizzazioni/Covid insight + linechart.ipynb`                | `Codici visualizzazioni/` | `covid_data.js` – Plotly chart for the COVID section, with its data and texts                                                                              |
| 5 | `Codici visualizzazioni/4 Regions charts and comparison (Serena).ipynb` | `Codici visualizzazioni/` | `regioni_1522_data.json` – data for the four-regions section, plus the Matplotlib versions of its charts                                                   |
| 6 | `network/network_analysis.ipynb`                                        | `network/`                | The network of the regions, step by step: links, Louvain communities, the North/Centre/South test and the 300 random networks                          |
| 7 | `network/export_network_data.py`                                        | Anywhere                  | `network/network_data.js` – data for the network section (2020–21 and 2023–24)                                                                             |

The Excel files in `Dataset Puliti/` feed the Tableau Public workbook behind the maps ([victims per 100,000 residents](https://public.tableau.com/views/CALLSMAPtwbx/1_Victimsper100kresidents), [age of victims](https://public.tableau.com/views/CALLSMAPtwbx/2_Ageofvictims)).

## How we cleaned the data

The original ISTAT files are long tables with one row per combination of territory, sex, category and year. Before we could visualise them, we did the following:

* **Dropped columns that carry no information.** These are columns with a single value (frequency, indicator, observation status) and the coded columns that just repeat their Italian label (for example `SEX` next to `Sesso`).
* **Kept only the 20 regions.** We removed the Italy total and the five macro-areas, so nothing is counted twice. We merged the provinces of Bolzano and Trento with Trentino-Alto Adige into a single region. Victims with no recorded region stay in the data as "not specified".
* **Built one dataset out of two.** We pivoted "reason for contact" and "type of violence" into columns and joined them into the  *Big Dataset* . Both tables contained the same total, so we kept it only once, as `Total victims`.
* **Added population and rates.** From the ISTAT population file we added up the age classes to get each region's population by year and sex. We joined it on the region code (names are spelled differently in the two files) and computed victims per 100,000 residents.
* **Made names consistent.** We translated columns and values into English, kept region names in Italian, and added the ISTAT region code used by maps.
* **For the COVID section,** we added up all territories to get national totals. We measured the share of 18–24 year olds only among victims whose age is known, and indexed each series to 2019, the last year before the pandemic.

Every step is explained in the notebooks, next to the code that does it.

## Data sources

* **ISTAT – 1522 public utility number.** Annual data on victims who contacted the service, 2015–2024: by sex, age class and region; by type of violence and region; by reason for contact and region; and by type of violence and emotional state (national level only). The service is promoted by the Department for Equal Opportunities of the Italian Presidency of the Council of Ministers. [istat.it – Numero di pubblica utilità 1522](https://www.istat.it/statistiche-per-temi/focus/violenza-sulle-donne/la-fuoriuscita/numero-di-pubblica-utilita-1522/)
* **ISTAT – Resident population on 1 January, 2015–2024,** by region, sex and age class (`popolazione regioni istat 1522.xlsx`), used for the rates per 100,000 residents.

## What the data cannot tell us

* **These are people who asked for help, not all violence.** The counts are victims who contacted 1522. A rise can mean more violence, but also more awareness, more campaigns or more trust in the service. The same applies to differences between regions.
* **Some victims have no region.** They are excluded from regional rates, so those rates slightly underestimate the real numbers.
* **More and more ages are missing.** The share of victims with no recorded age grows from about 8% in 2019 to 41% in 2024, so age groups have to be read with care.
* **The categories changed in 2023.** Stalking became its own type of violence and some categories, such as threats, shrank sharply. Comparisons across 2023 should be made with caution.
* **Small numbers move a lot.** In Basilicata, and for men in general, a handful of cases can change a percentage considerably.
* **Emotional state is only available for Italy as a whole,** not for single regions.

## Team: The Quixotic Minds

* **Serena Suanno (Liguria):** structured the base and the interface of the website in HTML, which the other sections were built on, and created the charts and the table for the four regions (Lazio, Liguria, Basilicata and Sicilia) part.
* **Chiara Rossi (Lazio):** analysed the number of victims who contacted 1522 before, during and after COVID-19, with a focus on the 18–24 age group, and created the interactive chart of section 02 ("When home is not safe") with a guided tour and the key moments of the decade.
* **Camilla De Marco (Basilicata):** created the two interactive Tableau maps of Italy (section 01), one showing the victims who contacted 1522 per 100,000 residents and one showing their age, with a year filter and an age-group selector.
* **Sabrina Mammino (Sicilia):** focused on the dataset cleaning and the network analysis of the regions, finding the communities with Louvain and checking whether their structure differed from 300 random networks, and implemented everything in the dashboard as an interactive section (section 05).
