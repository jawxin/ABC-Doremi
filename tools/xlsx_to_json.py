# -*- coding: utf-8 -*-
"""
Convert a Student Case Dashboard backbone workbook (*_Backbone.xlsx) into the
JSON the dashboard website reads.

Usage:
    python tools/xlsx_to_json.py MyStudent_Dashboard_Backbone.xlsx > data/my_student.json
    python tools/xlsx_to_json.py MyStudent_Dashboard_Backbone.xlsx -o data/my_student.json

The output stays on your machine. Do NOT commit a real student's file to a
public repository.
"""
import argparse
import json
import sys

try:
    from openpyxl import load_workbook
except ImportError:
    sys.exit("openpyxl is required: pip install openpyxl")


def cell(ws, r, c):
    v = ws.cell(row=r, column=c).value
    return "" if v is None else str(v).strip()


def table(wb, name, ncols):
    if name not in wb.sheetnames:
        return []
    ws = wb[name]
    rows = []
    for r in range(2, ws.max_row + 1):
        vals = [cell(ws, r, c) for c in range(1, ncols + 1)]
        if not vals[0]:
            continue
        rows.append(vals)
    return rows


def num(v):
    try:
        return float(v)
    except Exception:
        return None


def read_profile(wb):
    ws = wb["Profile"]
    prof = {}
    for r in range(5, ws.max_row + 1):
        k = cell(ws, r, 1)
        v = cell(ws, r, 2)
        if k:
            prof[k] = v
    return prof


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("xlsx")
    ap.add_argument("-o", "--out")
    ap.add_argument("--summer", help="Optional planning workbook with a Summer School sheet")
    args = ap.parse_args()

    wb = load_workbook(args.xlsx, data_only=True)
    p = read_profile(wb)

    data = {
        "profile": {
            "name": p.get("Student name", ""),
            "name_zh": p.get("Name (Chinese)", ""),
            "school": p.get("School", ""),
            "major": p.get("Major", ""),
            "manager": p.get("Case manager", ""),
            "grade": p.get("Grade", ""),
            "season": p.get("Season", ""),
            "degree": p.get("Degree", ""),
            "report_date": p.get("Report date", ""),
            "next_deadline": p.get("Next deadline", ""),
            "days_out": p.get("Days out", ""),
            "hours_target": num(p.get("Weekly hours target", "")) or 12,
        },
        "kpis": [
            {"label": r[1], "value": r[2], "sub": r[3], "progress": num(r[4]) or 0, "color": r[5] or "blue"}
            for r in table(wb, "KPI", 6)
        ],
        "tracks": [
            {"name": r[1], "detail": r[2], "progress": num(r[3]) or 0, "color": r[4] or "blue",
             "next": r[5], "latest": r[6]}
            for r in table(wb, "Tracks", 7)
        ],
        "milestones": [{"date": r[1], "label": r[2], "color": r[3] or "amber"} for r in table(wb, "Milestones", 4)],
        "risks": [{"flag": r[1], "level": r[2]} for r in table(wb, "Risks", 3)],
        "actions": [{"action": r[1], "owner": r[2], "due": r[3], "status": r[4]} for r in table(wb, "Actions", 5)],
        "plan": [{"track": r[1], "start": r[2], "end": r[3], "hours": num(r[4]) or 0,
                  "focus": r[5], "color": r[6] or "blue"} for r in table(wb, "Plan", 7)],
        "blackouts": [{"label": r[1], "month": r[2]} for r in table(wb, "Blackouts", 3)],
        "weekly": [{"week": r[0], "week_of": r[1], "hours": num(r[2]), "target": num(r[3]),
                    "note": r[4], "verified": r[6]} for r in table(wb, "Weekly", 8)],
    }

    if args.summer:
        wb2 = load_workbook(args.summer, data_only=True)
        if "Summer School" in wb2.sheetnames:
            ws2 = wb2["Summer School"]
            summer = []
            for r in range(5, ws2.max_row + 1):
                name = cell(ws2, r, 1)
                if not name:
                    continue
                summer.append({
                    "name": name,
                    "focus": cell(ws2, r, 2),
                    "dates": cell(ws2, r, 3),
                    "deadline": cell(ws2, r, 4),
                    "requirements": cell(ws2, r, 5),
                    "status": cell(ws2, r, 6),
                    "next": cell(ws2, r, 7),
                    "link": cell(ws2, r, 8),
                })
            data["summer"] = summer
            if "Weekly Check-in" in wb2.sheetnames:
                ws3 = wb2["Weekly Check-in"]
                plan = []
                for r in range(2, ws3.max_row + 1):
                    wk = cell(ws3, r, 1)
                    if not wk:
                        continue
                    try:
                        wn = int(float(wk))
                    except ValueError:
                        continue
                    wdate = ws3.cell(row=r, column=2).value
                    if hasattr(wdate, "strftime"):
                        week_of = wdate.strftime("%b %d").replace(" 0", " ")
                    else:
                        week_of = cell(ws3, r, 2)
                    plan.append({
                        "week": wn,
                        "week_of": week_of,
                        "focus": cell(ws3, r, 3),
                        "target": num(cell(ws3, r, 4)) or 0,
                    })
                if plan:
                    data["weeklyPlan"] = plan
            data["summerNote"] = ("Not yet decided - early-bird deadlines: Jan 15, 2027 (Cornell) "
                                  "and Jan 27, 2027 (Wharton); decide before the priority deadline.")

    out = json.dumps(data, ensure_ascii=False, indent=2)
    if args.out:
        with open(args.out, "w", encoding="utf-8") as f:
            f.write(out)
    else:
        print(out)


if __name__ == "__main__":
    main()
