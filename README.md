# Student Case Dashboard

A single-page, static dashboard for a student case: scores (TOEFL, SAT, GPA, AMC), service tracks, key dates, risk flags, this month's actions, prep schedule and weekly hours.

Pure HTML/CSS/JavaScript — no build step, no server. It reads one JSON and renders the page. Publish with GitHub Pages.

## Files

- index.html — page shell
- assets/styles.css — layout and colours
- assets/app.js — renders the dashboard; handles **Load data**
- data/example.js / data/example.json — demo data (Mei Lin, fictional example)
- tools/xlsx_to_json.py — converts a *_Backbone.xlsx workbook into the JSON the page reads

## Preview locally

Double-click index.html, or serve: python -m http.server 8765 then open http://localhost:8765.

## Use your own student data

Real data stays in your browser — the page never uploads anything.

1. Open the student's backbone workbook.
2. python tools/xlsx_to_json.py Abner_Dashboard_Backbone.xlsx -o data/abner.json
3. On the page click **Load data** and choose the JSON.

## Privacy

Do not commit a real student's JSON or workbook to a public repository. This repo ships with example data only. Real files stay local.

## Publish

Repo -> Settings -> Pages -> Source: Deploy from a branch -> main / (root) -> Save.
