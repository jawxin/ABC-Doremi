/* Demo data (Mei Lin). Replace locally via Load data; do not commit real student data. */
window.DASHBOARD_DATA = {
  "profile": {
    "name": "Mei Lin",
    "manager": "Jaw",
    "grade": "Grade 11",
    "season": "Fall 2027",
    "degree": "US undergraduate",
    "report_date": "Dec 17, 2026",
    "next_deadline": "Jan 15",
    "days_out": "29",
    "hours_target": 12.0
  },
  "kpis": [
    {
      "label": "TOEFL",
      "value": "98",
      "sub": "/ 110",
      "progress": 0.7,
      "colour": "blue"
    },
    {
      "label": "SAT",
      "value": "1420",
      "sub": "/ 1520",
      "progress": 0.78,
      "colour": "purple"
    },
    {
      "label": "GPA (unweighted)",
      "value": "3.86",
      "sub": "/ 4.00",
      "progress": 0.965,
      "colour": "green"
    },
    {
      "label": "AMC 12 score",
      "value": "105",
      "sub": "/ 150",
      "progress": 0.62,
      "colour": "amber"
    }
  ],
  "tracks": [
    {
      "name": "TOEFL",
      "detail": "98 → 110",
      "progress": 0.7,
      "colour": "blue",
      "next": "Mar 2027 test",
      "latest": "Section drills 9/12 · mock 4/6"
    },
    {
      "name": "SAT",
      "detail": "1420 → 1520",
      "progress": 0.78,
      "colour": "purple",
      "next": "May 2027 test",
      "latest": "Math module 10/10 · reading 7/10"
    },
    {
      "name": "COMPETITIONS",
      "detail": "AMC 12 · Physics Bowl · USACO",
      "progress": 0.65,
      "colour": "amber",
      "next": "Physics Bowl Feb 2027",
      "latest": "AMC 12 105 — completed"
    },
    {
      "name": "RESEARCH",
      "detail": "Independent paper · mentor-led",
      "progress": 0.6,
      "colour": "green",
      "next": "Draft Mar 2027",
      "latest": "Lit review 70% · draft 10%"
    },
    {
      "name": "COMMUNITY SERVICE",
      "detail": "140 hrs logged · 200 hr target",
      "progress": 0.7,
      "colour": "teal",
      "next": "Log Feb 2027",
      "latest": "Hospital 60 · tutoring 55 · food bank 25"
    },
    {
      "name": "BACKGROUND",
      "detail": "Summer program",
      "progress": 0.55,
      "colour": "red",
      "next": "Apps Feb 15",
      "latest": "Shortlist 5/6 · essays 2/3"
    }
  ],
  "milestones": [
    {
      "date": "Jan 15",
      "label": "Summer program apps close",
      "colour": "amber"
    },
    {
      "date": "Feb 15",
      "label": "Outline to research mentor",
      "colour": "green"
    },
    {
      "date": "Mar 08",
      "label": "TOEFL test date",
      "colour": "blue"
    },
    {
      "date": "Apr 20",
      "label": "Research draft due",
      "colour": "green"
    },
    {
      "date": "May 02",
      "label": "SAT test date",
      "colour": "purple"
    },
    {
      "date": "Jun 01",
      "label": "Service hours target 200",
      "colour": "teal"
    }
  ],
  "risks": [
    {
      "flag": "AMC 105 — no retake, score stands",
      "level": "Low"
    },
    {
      "flag": "TOEFL 12 pts below target",
      "level": "Medium"
    },
    {
      "flag": "Background track behind schedule",
      "level": "Medium"
    }
  ],
  "actions": [
    {
      "action": "Confirm Mar 08 TOEFL seat",
      "owner": "Advisor",
      "due": "Dec 20",
      "status": "In progress"
    },
    {
      "action": "Close summer program shortlist (5 of 6)",
      "owner": "Advisor",
      "due": "Dec 22",
      "status": "Done"
    },
    {
      "action": "Agree research draft plan with mentor",
      "owner": "Advisor",
      "due": "Dec 28",
      "status": "In progress"
    },
    {
      "action": "Request recommendation letter",
      "owner": "Advisor",
      "due": "Jan 05",
      "status": "Not started"
    }
  ],
  "plan": [
    {
      "track": "TOEFL",
      "start": "Dec",
      "end": "Mar",
      "hours": 3.0,
      "focus": "Section drills, then full mocks",
      "colour": "blue"
    },
    {
      "track": "SAT",
      "start": "Dec",
      "end": "May",
      "hours": 2.0,
      "focus": "Math module then reading",
      "colour": "purple"
    },
    {
      "track": "COMPETITIONS",
      "start": "Dec",
      "end": "Feb",
      "hours": 1.5,
      "focus": "Physics Bowl, no retake",
      "colour": "amber"
    },
    {
      "track": "RESEARCH",
      "start": "Dec",
      "end": "Apr",
      "hours": 2.0,
      "focus": "Lit review, then draft",
      "colour": "green"
    },
    {
      "track": "COMMUNITY SERVICE",
      "start": "Dec",
      "end": "Jun",
      "hours": 1.5,
      "focus": "Steady hours, no cramming",
      "colour": "teal"
    },
    {
      "track": "BACKGROUND",
      "start": "Dec",
      "end": "Feb",
      "hours": 2.0,
      "focus": "Summer program applications",
      "colour": "red"
    }
  ],
  "blackouts": [
    {
      "label": "Midterms",
      "month": "Jan"
    },
    {
      "label": "AP exams",
      "month": "May"
    }
  ],
  "weekly": [
    {
      "week": "1",
      "week_of": "Oct 27",
      "hours": 10.0,
      "target": 12.0,
      "note": "",
      "verified": "Y"
    },
    {
      "week": "2",
      "week_of": "Nov 03",
      "hours": 13.0,
      "target": 12.0,
      "note": "",
      "verified": "Y"
    },
    {
      "week": "3",
      "week_of": "Nov 10",
      "hours": 12.0,
      "target": 12.0,
      "note": "",
      "verified": "Y"
    },
    {
      "week": "4",
      "week_of": "Nov 17",
      "hours": 8.0,
      "target": 6.0,
      "note": "Midterms",
      "verified": "N"
    },
    {
      "week": "5",
      "week_of": "Nov 24",
      "hours": 14.0,
      "target": 12.0,
      "note": "",
      "verified": "Y"
    },
    {
      "week": "6",
      "week_of": "Dec 01",
      "hours": 11.0,
      "target": 12.0,
      "note": "",
      "verified": "Y"
    },
    {
      "week": "7",
      "week_of": "Dec 08",
      "hours": 13.0,
      "target": 12.0,
      "note": "",
      "verified": "Y"
    },
    {
      "week": "8",
      "week_of": "Dec 14",
      "hours": 12.0,
      "target": 12.0,
      "note": "",
      "verified": "Y"
    }
  ]
};
