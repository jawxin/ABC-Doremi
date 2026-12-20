# Student Case Dashboard

A single-page, static dashboard for a student case: scores (TOEFL, SAT, GPA, AMC), service tracks, key dates, risk flags, this month's actions, prep schedule and weekly hours.

It is pure HTML/CSS/JavaScript — no build step, no server. It reads one JSON file and renders the page. Publish it with GitHub Pages in a couple of minutes.


## Files

| File | Purpose |
|---|---|
| `index.html` | Page shell |
| `assets/styles.css` | Layout and colours |
| `assets/app.js` | Renders the dashboard from `window.DASHBOARD_DATA`; handles **Load data** |
| `data/example.json` | Demo student data (Mei Lin — the fictional example from the workbook) |
| `data/example.js` | Same data wrapped for loading from `index.html` |
| `tools/xlsx_to_json.py` | Converts a `*_Backbone.xlsx` workbook into the JSON the page reads |
| `docs/preview.png` | Screenshot |

## 1. Preview locally

Double-click `index.html`, or serve the folder:

```bash
python -m http.server 8765
# open http://localhost:8765
```

## 2. Update the live dashboard from GitHub

The page reads `data/students.json`, a list of JSON files in `data/`:

```json
["example.json", "abner.json"]
```

Any commit to the repository triggers a GitHub Pages redeploy (about a minute). So the workflow is:

1. Upload the new JSON (e.g. `data/abner.json`) — GitHub → Add file → Upload files.
2. Add its filename to `data/students.json` (first time only).
3. Wait for the Pages build; reload the site. A selector appears in the header when there is more than one student.

Updating a file that is already listed is enough — no manifest edit needed.

## 3. Use your own student data

The page never uploads anything. Your real data stays in your browser.

1. Open the student's backbone workbook (`Abner_Dashboard_Backbone.xlsx` and the like).
2. Convert it to JSON:

```bash
python tools/xlsx_to_json.py Abner_Dashboard_Backbone.xlsx -o data/abner.json
```

   (`pip install openpyxl` if needed.)
3. On the page, click **Load data** and choose `data/abner.json`.
   The JSON is read locally by the browser and is not sent anywhere.

## 4. Publish on GitHub Pages

**Without installing anything (web UI):**

1. On github.com: **New repository** → name it e.g. `student-case-dashboard` → **Public** → **Create repository**.
2. On the empty repo page: **uploading an existing file**. Drag in `index.html`, `assets/`, `data/`, `tools/`, `docs/`, `README.md`. Commit.
3. Repo → **Settings → Pages** → **Source: Deploy from a branch** → Branch **main**, folder **/(root)** → **Save**.
4. Your site is live at `https://<your-github-username>.github.io/student-case-dashboard/`.

**With Git (after installing Git for Windows):**

```bash
cd student-dashboard-site
git init -b main
git add .
git commit -m "Student case dashboard"
git remote add origin https://github.com/<your-github-username>/student-case-dashboard.git
git push -u origin main
```

Then enable Pages as above.

## Privacy — read this before you publish

- **Do not commit a real student's JSON or workbook to a public repository.** Names, scores, test dates and the case notes are personal data, and the dashboard header even says *CONFIDENTIAL*.
- The public repository is visible to anyone. If you commit a real student's JSON here, their name, scores and case notes become public. Prefer initials or a code name if you must put real data on Pages.
- The repository ships with **example data only** (Mei Lin, the fictional example). Keep it that way.
- Use the **Load data** button with a local file, and keep real files out of git:

```gitignore
data/
!data/example.json
!data/example.js
```

If you want real data on the web itself, that needs access control (a private server, not Pages). Pages is public by nature.

## Updating the data weekly

Edit the workbook (the `Update` tab, as before), then re-run the converter and re-load the JSON. The dashboard is a view of the workbook, so the workbook stays the source of truth.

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
