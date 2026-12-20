/* Demo planning data (fictional student). Replace locally with "Load data". */
window.PLANNING_DATA = {
  name: "Jordan Li",
  zh: "",
  grade: "Grade 10",
  school: "Sample High School",
  major: "Economics / Quantitative Economics",
  nextDeadline: "Jan 15, 2027",
  toeflTest: "Jan 9, 2027",
  igExams: "May 2027",
  current: "TOEFL highest 4.0 (next test 9 January 2027) · AMC 10: 110 points, top 10%, AIME qualified · IG exams May 2027 · blind-community service started · Beijing Volunteer: 12 hours recorded",
  priorities: [
    "English and TOEFL",
    "Statistics, IG exams and an economics summer programme",
    "One sustained blind-community service thread"
  ],
  rhythm: [
    { label: "English", text: "4 hours a week, all year. After 9 January, an article every other week and a 150–250 word response." },
    { label: "Statistics", text: "4 hours a week, January 4 – February 28. Khan Academy AP/College Statistics." },
    { label: "IG preparation", text: "2 hours a week in early February, 6 hours a week from mid-February to end April, 8 hours a week during May exam weeks. Exams in May 2027." },
    { label: "Blind-community service", text: "2 hours every other weekend, starting January 2. A 30-minute reflection after each session. Review at three months (early April)." },
    { label: "AIME and SAT/ACT", text: "AIME: two timed past papers before 10 January. SAT/ACT: June diagnostic, then 4 hours a week June–November 2027." },
    { label: "Modelling / economics", text: "2 hours a week from June. Apply statistics in a team competition (HiMCM November 2027 or IMMC)." }
  ],
  keyDates: [
    { date: "Jan 2", text: "First blind-community service session; every other weekend thereafter." },
    { date: "Jan 4", text: "Khan Academy AP/College Statistics starts, 4 h/week." },
    { date: "Jan 4", text: "Request teacher recommendation; prepare transcript and TOEFL report for summer applications." },
    { date: "Jan 9", text: "TOEFL: target 5.0. Book the next date if below." },
    { date: "Jan 10", text: "AIME diagnostic (two timed papers) and decision." },
    { date: "Jan 31", text: "IG timetable confirmed; Duke of Edinburgh checked." },
    { date: "Feb 28", text: "Khan Academy core 8 weeks complete; IG revision begins; TOEFL at 5.0 or retake booked." },
    { date: "May 2027", text: "IG examinations." },
    { date: "Jun 2027", text: "SAT/ACT diagnostic; choose SAT or ACT; register." },
    { date: "Jul 2027", text: "Summer school 2027 shortlist (Summer School tab)." }
  ],
  monthly: [
    { month: "Dec 2026", focus: "Finish final exams (Dec 30); rest; no new commitments until January", status: "In progress" },
    { month: "Jan 2027", focus: "Start TOEFL, statistics, service and AIME; summer shortlist and applications", status: "Not started" },
    { month: "Feb 2027", focus: "Finish the 8-week statistics core; start IG preparation; TOEFL retake if needed", status: "Not started" },
    { month: "Mar 2027", focus: "IG intensive; accept summer offer, book visa and travel", status: "Not started" },
    { month: "Apr 2027", focus: "IG revision; summer logistics; 3-month service review", status: "Not started" },
    { month: "May 2027", focus: "IG examinations — main priority", status: "Not started" },
    { month: "Jun 2027", focus: "SAT/ACT diagnostic; choose test and register; HiMCM/IMMC team", status: "Not started" },
    { month: "Jul 2027", focus: "Summer programme (4 weeks); SAT/ACT preparation; campus visits", status: "Not started" },
    { month: "Aug 2027", focus: "Grade 11 preparation; SAT/ACT 4–5 h/week; modelling 2 h/week", status: "Not started" },
    { month: "Sep 2027", focus: "First official SAT/ACT; HiMCM prep; 10-school college long list", status: "Not started" },
    { month: "Oct 2027", focus: "SAT/ACT retake if needed; HiMCM", status: "Not started" },
    { month: "Nov 2027", focus: "Submit HiMCM; update college list; Duke of Edinburgh log", status: "Not started" },
    { month: "Dec 2027", focus: "Grade 11 term exams; end-of-year review", status: "Not started" },
    { month: "Jan 2028", focus: "College list to 15; choose one independent project; service leadership", status: "Not started" },
    { month: "Feb–Apr 2028", focus: "Maintain grades; develop the project; summer research applications", status: "Not started" },
    { month: "May–Jun 2028", focus: "Complete project or research output; start the main essay plan", status: "Not started" },
    { month: "Jul–Aug 2028", focus: "Common App opens Aug 1; main essay draft; final 8–10 school list", status: "Not started" },
    { month: "Sep–Dec 2028", focus: "Submit applications: early Nov 1; UC Nov 30", status: "Not started" },
    { month: "Jan 2029", focus: "Regular decision deadlines; interviews and supplements", status: "Not started" }
  ],
  summer: [
    { name: "Cornell SC Johnson · CICER", focus: "Economics + data analytics", dates: "Jul 12–24", deadline: "Jan 15 early-bird · Mar 31 final", status: "Best fit", link: "https://business.cornell.edu/summer-programs/high-school-program/" },
    { name: "Wharton Moneyball Academy", focus: "Sports analytics · statistics & coding", dates: "2027 TBD", deadline: "Jan 27 priority · Mar 19 final", status: "Optional", link: "https://globalyouth.wharton.upenn.edu/programs-courses/moneyball-academy/" },
    { name: "Wharton Essentials of Finance", focus: "Finance (quantitative)", dates: "Jun–Jul", deadline: "Jan 27 priority · Mar 19 final", status: "Shortlist", link: "https://globalyouth.wharton.upenn.edu/programs-courses/essentials-of-finance/" },
    { name: "Columbia Pre-College", focus: "Economics / business · credit", dates: "Jun 28–Jul 16 · Jul 20–Aug 6", deadline: "Mar 1 residential", status: "Backup" },
    { name: "UC Berkeley Summer Sessions", focus: "Economics / statistics · credit", dates: "Jul 26–Aug 13", deadline: "Verify 2027 date", status: "Credit", link: "https://summer.berkeley.edu/" },
    { name: "Georgetown Economics Policy Academy", focus: "Economics & policy", dates: "Jun 27–Jul 16", deadline: "May 1, 2027", status: "Backup", link: "https://summer.georgetown.edu/programs/SHS08/economics-policy-immersion/" }
  ],
  weekly: [2, 8, 10, 8, 10, 10, 12, 14, 16, 12, 14, 12, 14, 10, 12, 10, 12, 10, 14, 12, 14, 12, 14, 10, 12, 10, 12, 40, 40, 40, 40],
  weeklyLabels: ["Dec 2026", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul 2027"]
};
