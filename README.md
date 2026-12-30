# Student Case Dashboard

A single-page dashboard for a student case: scores (TOEFL, SAT, GPA, AMC), service tracks, key dates, risk flags, this month's actions, prep schedule and weekly hours. A planning dashboard page (weekly rhythm, monthly plan, summer shortlist, weekly check-in) is included too.

Pure HTML/CSS/JavaScript — no build step, no server code. Real student dashboards can be served through **Supabase sign-in** (row-level security: each student sees only their own row, an advisor sees all). The repository itself carries demo data only.

## Files

| File | Purpose |
|---|---|
| `index.html` | Public case dashboard (demo data + **Load data**) |
| `abner.html` | Student sign-in page — after login shows that student's dashboard |
| `admin.html` | Advisor sign-in page — after login shows every student |
| `planning.html` | Planning dashboard page |
| `assets/auth.js` | Supabase sign-in, student/advisor loading |
| `assets/supabase.min.js` | Supabase JS client (bundled locally) |
| `assets/app.js` | Renders the dashboard; handles **Load data** |
| `assets/planning.js` | Renders the planning page; handles **Load data** |
| `assets/styles.css` | Layout, colors and sign-in form |
| `data/example.json` / `data/example.js` | Demo student (Mei Lin, fictional) |
| `data/planning-example.js` | Demo planning data (fictional student) |
| `data/students.json` | Manifest for the public demo page — demo only |
| `tools/xlsx_to_json.py` | Converts a `*_Backbone.xlsx` workbook into the JSON the page reads |
| `tools/supabase-schema.sql` | Tables + row-level security policies for Supabase |
| `tools/make_student_pages.py` | Builds per-student demo pages from `data/students.json` |
| `xlsx.full.min.js` | SheetJS (Apache-2.0), bundled so the browser can read a workbook directly |

## Sign-in (Supabase)

Project: `xgtknyheypbnplhpxxrh` (Free plan).

- Run `tools/supabase-schema.sql` once in the Supabase SQL Editor (creates `public.students`, the `is_advisor()` helper and the read policy).
- In **Authentication → Users**, create one account per student and one for the advisor (use *Create new user* + *Auto Confirm User*). Email/password sign-in is used.
- In **Authentication → Sign In / Providers**, turn **Allow new users to sign up** off.
- Add a row to `public.students` for each account: `email` must match the login email; `data` is the dashboard JSON (from `tools/xlsx_to_json.py`); `is_advisor = true` for the advisor row.
- Student link: `/abner.html` (any student can use it — they see their own dashboard). Advisor link: `/admin.html`.
- Real student data lives in Supabase, **not** in this repository.

## Preview locally

```bash
python -m http.server 8765
# open http://localhost:8765
```

## Show a real student locally (no sign-in, no publishing)

1. Open the student's backbone workbook and convert it:

```bash
python tools/xlsx_to_json.py Abner_Dashboard_Backbone.xlsx --summer "Abner Wu - Planning Dashboard.xlsx" -o abner.json
```

2. On the page, click **Load data** and choose the workbook (`.xlsx`) or the JSON. Everything is parsed in the browser.

## Privacy

- The repository ships with **demo data only** (Mei Lin / Jordan Li). `.gitignore` keeps JSON data files, workbooks and PDFs out unless they are the demo files.
- Real student dashboards are served from Supabase and protected by row-level security; the publishable Supabase key in `assets/auth.js` is safe to expose.
- Older commits may still contain a real student JSON; purge history or rotate if that matters.

## Publish on GitHub Pages

Repo → **Settings → Pages** → **Source: Deploy from a branch** → **main** / **(root)** → **Save**.

Live URL: https://jawxin.github.io/ABC-Doremi/

Each commit to `main` triggers a redeploy (about a minute).

## How the page maps to the workbook

| Workbook sheet | On the page |
|---|---|
| Profile | Header, sub-line, next deadline, days out, footer date |
| KPI | Score cards |
| Tracks | Service tracks with progress bars and next milestone |
| Milestones | Key dates list |
| Risks | Risk flags |
| Actions | This month's actions table |
| Plan, Blackouts | Prep schedule (Gantt) with exam windows |
| Weekly | Last 8 weeks chart and hours-logged summary |
| (planning workbook) Summer School | Optional **Summer shortlist** card (`--summer` flag) |

## Zhou Jingxiang page

- Live student page: https://jawxin.github.io/ABC-Doremi/zhoujingxiang.html
- It uses the same Supabase email + password login as `abner.html`.
- Each student page is owner-bound via `window.PAGE_OWNER_ID`: `abner.html` only opens Abner's row and `zhoujingxiang.html` only Zhou's. A different student is signed out with an access message.
- Advisors who open a student URL see only that page owner's dashboard (no student selector). `admin.html` remains the place where advisors see every student.
- Postgres row-level security also enforces the same rule at the database: a student login can select only their own `public.students` row; advisors can select all.
- Zhou Jingxiang's login: `2736292933@qq.com`; display name in Supabase: `Zhou Jingxiang`.
- His live data lives in Supabase (`public.students`), not in this repo. `data/zhoujingxiang.json` and `.js` are local-only backups and stay gitignored.
- The older unauthenticated local preview is kept outside the repo as `zhoujingxiang-preview.html`.
- The Gantt renderer in `assets/app.js` supports the 13th month label `Dec 2027`.

## Student dashboard flow
The shared `assets/app.js` layout runs for every student page (and mirrors the core flow on the admin page), so future pages using the standard dashboard modules inherit it automatically:

1. KPI targets
2. Key dates — full-width highlighted spotlight card
3. Weekly reminder (when a week still needs hours)
4. Weekly reflection & evidence
5. Weekly check-in · hours completed
6. Other activities, then Suggest an activity
7. Service tracks
8. Prep schedule, Summer plan, Transcript & GPA
9. **Things to pay attention to.** (the old “Risk flags”; kept at the bottom)
10. “This month · actions” stays available on admin only; it is hidden on student pages because key dates + the attention section already surface the same deadlines.

Dynamic modules (`student-extra.js`, `hours.js`, `transcript.js`, `advisor-extra.js`, etc.) append their cards after the first render; a MutationObserver in `app.js` re-applies the order automatically.

## Completed milestone history
Each milestone object in `students.data.milestones` now has:
- `status`: `"upcoming"` or `"completed"`
- `completed_on`: ISO date (`YYYY-MM-DD`) or `""`

- Advisors get a **Milestone history** card on `admin.html` (loaded from `assets/milestone-admin.js`). They can edit the milestone date, title, colour, status, completion date, and add or delete milestones; changes auto-save to Supabase.
- Completed milestones disappear from the student’s **Key dates** card and the “Next milestone” widget, and appear in the student/parent **Past milestones** section with the completion date.
- Marking a milestone completed sets today’s date by default. Switching it back to upcoming clears the completion date.
- Student/parent views read these fields from the same milestone objects; no separate history table is needed.

## Admin activity editing
- The Activities table uses a category dropdown: Academic, Art, Athletics, Community Service/Volunteer, Cultural, Dance, Debate/Speech, Environmental, Family responsibilities, Foreign Language, Hobby, Internship, Journalism/Publishing, Music, Religious, Research, Robotics, School Spirit, Science/Math, Social Justice, Student government/Politics, Theater/Drama, Other.
- Choosing a category sets the activity’s color automatically from the category-to-color map in `assets/advisor-hours.js`. The color dropdown remains available for manual overrides.
- Changing an activity’s **weekly target**, **start week**, or **end week** autofills its weekly target cells: weeks inside the start–end range get the weekly target, weeks outside get 0. It upserts all 53 `activity_targets` rows for that activity and refreshes the weekly grid/track bars.
- Existing activities were migrated from the old categories (Service, Test Prep, Competition, Enrichment) to the new list.

## English ↔ Chinese
- Every page with the translation scripts shows a small fixed button: **中文** in English mode and **English** in Chinese mode. The choice is saved in `localStorage` under `site-lang` and reloads the page.
- `assets/i18n.js` translates text nodes, `placeholder` / `title` / `aria-label` attributes, page titles, month/date labels, generated risk formulas and planning check-in summaries. `assets/i18n-zh.js` holds the dictionary.
- The translation layer covers admin, Abner, Zhou, parent, index/example, abner-v2 and planning pages, including admin risk rules, wording editor, auto risk messages, KPI/transcript controls and the `planning.html` page.
- Page-specific alerts/confirms use the `i18nT()` helper so they follow the selected language.

## Planning dashboard

`planning.html` renders the **Planning Dashboard** workbook (Start Here, Monthly Plan, Weekly Check-in, Summer School sheets): weekly rhythm, key dates, monthly focus with status, Summer shortlist and weekly target hours.

- Demo data is fictional; the page never uploads anything.
- **Load data** accepts the planning workbook (`.xlsx`) directly or a planning JSON.
