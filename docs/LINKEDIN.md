# LinkedIn drafts for InternshipOS

Two drafts: the Projects section entry, and a short post. Both are written
honestly as a student learning project. Fill in the GitHub / live-demo links
once the repo is pushed and GitHub Pages is on, and attach a screenshot of
the dashboard to the post if possible.

---

## 1. Projects section entry

**Project name:** InternshipOS — Internship Tracker & Skill-Gap Analyzer

**Description:**

While preparing for internships, I kept losing track of applications,
deadlines and the skills companies kept asking for, so I built a small web
app to manage it — and to practise my JavaScript at the same time.

What it does:
• Dashboard with application stats, a conversion funnel and upcoming deadlines
• Add/edit/delete applications, with search, stage filters and sorting
• Kanban board (Saved → Applied → Assessment → Interview → Offer) with drag and drop
• Job-description analyzer: paste a posting and it compares the skills it
  mentions against my skills, gives a weighted match %, and ranks the skills
  I should learn next
• Priority score that ranks what to work on first, based on deadline, skill
  match, stage and my own interest
• Import/export as JSON and CSV; data is stored locally in the browser

Built with plain HTML, CSS and vanilla JavaScript — no frameworks — so I
could learn the fundamentals properly: DOM rendering, localStorage, event
handling, basic text processing (skill aliases + a small TF-IDF style
weighting), and writing tests with Node's built-in test runner. CI runs the
tests on every push via GitHub Actions.

GitHub: https://github.com/Mitansh99/internship-os

**Skills to tag:** JavaScript, HTML, CSS, Git, GitHub, Problem Solving

---

## 2. Launch post draft

I kept losing track of my internship applications — deadlines in one place,
job links in another, and no idea which skills companies actually wanted.

So while learning web development, I built InternshipOS: a small tracker
where I can manage applications on a Kanban board, see my funnel from
"applied" to "interview", and paste a job description to check how my skills
match and what I should learn next.

It is built with plain HTML, CSS and JavaScript (no frameworks yet — I
wanted to understand the basics first). The part I learned the most from was
the skill matcher: handling aliases like JS/JavaScript and React.js/React,
and weighting skills by how important they are in the posting instead of
just counting keywords. I also wrote tests for the core logic and set up
GitHub Actions to run them on every push.

It is a learning project, not a finished product — data is stored in the
browser for now, and I have a list of improvements I want to make. But it is
already helping me stay organised in my internship hunt.

GitHub: https://github.com/Mitansh99/internship-os

Feedback is welcome, especially from anyone who has built something similar.
What would you add next?

#WebDevelopment #JavaScript #BuildInPublic #Internships #StudentDeveloper

---

## Notes for posting

- Post it after the repo is public and the demo link works; test the demo in
  a private/incognito window first.
- A dashboard screenshot (with the sample data, not real applications) makes
  the post much more likely to be read.
- If someone asks how it works, `docs/LEARNING-NOTES.md` has plain-language
  explanations of every part.
- Do not claim users, downloads or results the project does not have. "Built
  while learning, using it for my own applications" is the honest framing —
  and it is enough.
