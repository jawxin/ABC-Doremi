# Student Case Dashboard

A single-page, static dashboard for a student case: scores (TOEFL, SAT, GPA, AMC), service tracks, key dates, risk flags, this month's actions, prep schedule and weekly hours.

Pure HTML/CSS/JavaScript — no build step, no server. It ships with demo data and can display a real student's data loaded from a local file in the browser, so real data never reaches the public repository.

## Files

| File | Purpose |
|---|---|
| `index.html` | Case dashboard page |
| `planning.html` | Planning dashboard page |
| `assets/planning.js` | Renders the planning page; handles **Load data** |
| `data/planning-example.js` | Demo planning data (fictional student) |
| `assets/styles.css` | Layout and colours |
| `assets/app.js` | Renders the dashboard; handles **Load data** |
| `data/example.json` | Demo student (Mei Lin, fictional) |
| `data/example.js` | Same demo wrapped for opening the page from disk |
| `data/students.json` | Manifest of the JSON files the site loads by default — demo only |
| `tools/xlsx_to_json.py` | Converts a `*_Backbone.xlsx` workbook into the JSON the page reads |
| `xlsx.full.min.js` | SheetJS (Apache-2.0), bundled so the browser can read a workbook directly |

## Preview locally

Double-click `index.html`, or serve the folder:

```bash
python -m http.server 8765
# open http://localhost:8765
```

## Show a real student (without publishing the data)

1. Open the student's backbone workbook (`Abner_Dashboard_Backbone.xlsx` and the like).
2. Convert it to JSON:

```bash
python tools/xlsx_to_json.py Abner_Dashboard_Backbone.xlsx -o abner.json
```

   (`pip install openpyxl` if needed.)
3. On the site — local or https://jawxin.github.io/ABC-Doremi/ — click **Load data** and choose the workbook (`.xlsx`) itself, or drag the file onto the page. JSON from step 2 also works. Everything is parsed in the browser.

The JSON is read by the browser with `FileReader`; it is never uploaded, and it disappears when the page is reloaded.

## Privacy

- **Do not commit a real student's JSON or workbook to this public repository.** The header of the dashboard itself says *CONFIDENTIAL*, and the repo is visible to anyone.
- The repository ships with **example data only** (Mei Lin). `.gitignore` keeps JSON data files, workbooks and PDFs out unless they are the demo files.
- If real data ever needs to be on the web itself, that requires access control — a private server, not GitHub Pages. Pages is public by nature.

## Publish on GitHub Pages

Repo → **Settings → Pages** → **Source: Deploy from a branch** → **main** / **(root)** → **Save**.

Live URL: https://jawxin.github.io/ABC-Doremi/

Each commit to `main` triggers a redeploy (about a minute).

## How the page maps to the workbook

| Workbook sheet | On the page |
|---|---|
| Profile | Header, sub-line, next deadline, days out, footer date |
| KPI | Four score cards |
| Tracks | Service tracks with progress bars and next milestone |
| Milestones | Key dates list |
| Risks | Risk flags |
| Actions | This month's actions table |
| Plan, Blackouts | Prep schedule (Gantt) with exam windows |
| Weekly | Last 8 weeks chart and hours-logged summary |

## Planning dashboard

`planning.html` renders the **Planning Dashboard** workbook (for example `Abner Wu - Planning Dashboard.xlsx`: Start Here, Monthly Plan, Weekly Check-in, Summer School sheets): weekly rhythm, key dates, monthly focus with status, Summer shortlist and weekly target hours.

- Demo data is fictional; the page never uploads anything.
- **Load data** accepts the planning workbook (`.xlsx`) directly or a planning JSON.
- Abner's real workbook stays local, not in this repository.
