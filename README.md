# InternshipOS

A small internship tracker and skill-gap checker that I built while preparing
for internships and learning web development.

I kept losing track of where I had applied, what the deadlines were, and which
skills companies kept asking for. A spreadsheet worked, but I wanted something
I could also learn from building — so I made this with plain HTML, CSS and
JavaScript. No frameworks, no libraries, no build step.

> Screenshot: I will add one here once the GitHub Pages version is live.

## What it does

- **Dashboard** — total applications, how many are still active, average skill
  match, an application funnel (saved → applied → assessment → interview →
  offer), a stage chart, upcoming deadlines, and a "work on these first" list.
- **Applications** — add, edit and delete applications (company, role,
  location, link, deadline, stage, match %, how excited I am, skills, notes).
  Search, filter by stage, and sort by priority, deadline, match or company.
- **Board** — a Kanban-style board with one column per stage. Drag a card to
  move it (or use the stage dropdown in the edit form on a phone).
- **JD Analyzer** — paste a job description and my own skills. It finds the
  skills mentioned in the posting, works out a weighted match %, and lists the
  missing skills in order of how much they seem to matter in that posting.
- **Import / export** — back up or move my data as JSON or CSV. There is also
  sample data (made-up companies) so anyone can try it without typing first.

Everything is stored in the browser with `localStorage`. There is no account
and no server, which also means the data does not sync between devices — that
is the biggest limitation right now.

## How the two "smart" parts work

### Priority score (0–100)

This decides the order of the "work on these first" list:

| Part | Points | Idea |
| --- | --- | --- |
| Deadline urgency | up to 40 | Due today/tomorrow scores the most, far away scores less |
| Skill match | up to 30 | My match % for that role, scaled down |
| Stage | up to 15 | Interviews and assessments need prep before saved postings |
| Excitement | up to 15 | My own 1–5 rating, because motivation matters too |

Rejected applications score 0 so they sink to the bottom.

### Skill matching in the JD analyzer

1. I keep a dictionary of 110 skills with their aliases, because postings
   write the same thing in different ways (`JS` vs `JavaScript`,
   `React.js` vs `React`, `ML` vs `machine learning`).
2. The job description is split into sentences. For each skill found, I
   calculate a weight using a small TF-IDF style formula: skills mentioned
   more often and across more sentences count for more, but with diminishing
   returns so repeating a word does not break the score.
3. Skills mentioned near words like "required" or "must" get a small bonus.
4. Match % = (weight of skills I have) ÷ (weight of all skills found).

It is not perfect — it only knows the skills in my dictionary, and it cannot
tell "2 years of React" from "React is a plus" — but it is good enough to show
me what to learn next.

## Project structure

```
index.html          the page
styles.css          all the styling
src/core.js         the logic: skill matching, priority score, stats, CSV
src/app.js          DOM rendering, forms, localStorage, drag and drop
tests/core.test.js  tests for core.js (Node's built-in test runner)
docs/               my learning notes and LinkedIn draft
```

I split `core.js` and `app.js` on purpose: the logic in `core.js` does not
touch the page, so I can test it in Node without a browser. The same file is
loaded by the browser with a normal `<script>` tag.

## Run it locally

Just open `index.html` in a browser, or serve the folder:

```bash
npm start          # python3 -m http.server 8000
# then visit http://localhost:8000
```

Run the tests (nothing to install, Node 18+ is enough):

```bash
npm test
```

## Put it on GitHub Pages

1. Push this repo to GitHub.
2. In the repo, go to **Settings → Pages**.
3. Under "Build and deployment", choose **Deploy from a branch**, branch
   `main`, folder `/ (root)`.
4. The site will be live at `https://Mitansh99.github.io/internship-os/`
   (replace with your own username/repo name).

## What I learned

- How `localStorage` works, and why I need `JSON.stringify` / `JSON.parse`
  around it.
- Rendering lists from data instead of writing HTML by hand for every card,
  and re-rendering after every change so the page never shows stale data.
- Why splitting logic from DOM code makes testing possible.
- Basic text processing: aliases, word boundaries (so "Java" does not match
  inside "JavaScript"), and a simple TF-IDF weighting.
- CSV is trickier than it looks — commas, quotes and newlines inside fields
  all need proper escaping, on both export and import.
- Drag and drop with the HTML5 drag events, plus a keyboard-friendly fallback.

## Things I want to improve next

- [ ] Add a real screenshot and the live demo link above
- [ ] Charts for applications per week / response time
- [ ] Reminders before deadlines (browser notifications)
- [ ] A bigger skill dictionary, and detecting experience level in JDs
- [ ] Maybe a backend later so data syncs across devices (this would be a
      good excuse to learn Node + a database properly)
- [ ] Dark/light theme toggle

## License

MIT — see [LICENSE](LICENSE). Feel free to fork it for your own internship hunt.
