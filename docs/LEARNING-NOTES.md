# Learning notes — explaining InternshipOS in simple words

These are my own notes so I can explain this project properly if someone asks
about it in an interview or a viva. If I cannot explain a part in simple
words, I probably do not understand it yet.

## The big idea

The app has two halves:

1. **`src/core.js` — the brain.** Pure functions that take data in and return
   answers: "what is the priority score of this application?", "which skills
   does this job description mention?", "what are my funnel numbers?". It
   never touches the page.
2. **`src/app.js` — the hands.** It reads/writes `localStorage`, builds the
   HTML for cards and charts, and listens for clicks, typing and drags.

Why split them? Because I can test the brain with Node (`npm test`) without
opening a browser. If the priority score is wrong, a test fails and tells me.
Testing DOM code is much harder, so I kept the important logic out of it.

## Concepts, one by one

### localStorage

The browser gives every website a small key-value store that survives page
refreshes. It only stores strings, so I save my applications like this:

```js
localStorage.setItem('internshipos.applications.v1', JSON.stringify(applications));
```

and read them back with `JSON.parse`. The `v1` in the key is so that if I
change the data format later, old saved data will not crash the new version.
Downside: data lives in one browser on one device. That is why I added
JSON/CSV export — it is the backup system.

### Rendering from data

I never write HTML for a specific application by hand. There is one
`applications` array, and functions like `renderApplications()` turn that
array into HTML cards. Every change (add, edit, delete, drag to a new stage)
follows the same pattern:

1. change the array,
2. save it to localStorage,
3. re-render everything.

That way the page can never disagree with the data. One thing to remember:
when I put user text into HTML I escape it first (`escapeHtml`), otherwise a
company name with `<` in it could break the page — or worse, inject script.
That is the basic idea behind XSS protection.

### The priority score

A weighted sum, out of 100: deadline urgency (40) + skill match (30) +
stage (15) + my excitement (15). I chose the weights by asking "what should
I work on first today?" — a deadline tomorrow beats everything, but between
two similar deadlines I would rather prepare for the role I match better and
actually want. The exact numbers are a judgement call; the important part is
that the score is explainable, not magic.

### Skill matching and TF-IDF

Job postings are messy text. Three problems I had to solve:

1. **Aliases.** "JS", "JavaScript" and "ECMAScript" are the same skill.
   My dictionary maps every alias to one display name. Same for
   "React.js" → React and "ML" → Machine Learning.
2. **False matches.** Searching for "java" as a substring also matches
   "javascript". So I match with word boundaries using a regular expression,
   while still allowing names like "C++" and "Node.js". Overlapping aliases
   ("react" inside "react.js") are counted once, longest alias first.
3. **Importance.** A skill mentioned five times in the requirements is more
   important than one mentioned once as a bonus. I borrowed the TF-IDF idea
   from search engines: TF (term frequency) rewards repeated mentions but
   with diminishing returns using `1 + log(count)`; IDF (inverse document
   frequency) looks at how many sentences mention the skill. Skills near
   words like "required" or "must" get a small bonus. Match % is then the
   share of total skill weight that I already have.

Honest limitation: it is keyword matching, not real understanding. It cannot
read "no Python needed" correctly, and it only knows the 110 skills in my
dictionary.

### The funnel

I only store each application's *current* stage, so the funnel is worked
backwards: if an application is at Interview, it must have passed Applied
and Assessment. That gives conversion rates like "applied → interview"
without storing a full history. If I wanted response-time stats, I would
need to record the date of every stage change — that is on my roadmap.

### CSV import/export

CSV looks simple until a field contains a comma, a quote, or a newline —
like my notes do. The rule: wrap such fields in double quotes, and double
any quote inside (`"` becomes `""`). My parser is a small state machine that
walks the text character by character and tracks whether it is inside quotes.
The round-trip test (export → import → compare) is what gives me confidence
it works.

### Drag and drop

HTML5 drag events: on `dragstart` I store the card's id in
`event.dataTransfer`, columns listen for `dragover` (must call
`preventDefault()` or drop will not fire — that took me a while) and `drop`
changes the stage and re-renders. Dragging is bad on touch screens and
keyboards, so the edit form also has a stage dropdown, and cards are
focusable and open with Enter.

### Tests and CI

19 tests using Node's built-in runner (`node --test`), so there is nothing
to install. They cover the parts most likely to break silently: alias
matching, Java vs JavaScript, standalone C vs C++ (a job post listing just
"C" should count as the C language, but the C in "C++" should not),
match % bounds, priority ordering, funnel
maths, deadline handling, the CSV round-trip, spreadsheet-style CSV headers
(Excel capitalises them and adds a hidden BOM character, which used to make
import silently find nothing), and duplicate skills
(typing "JS, JavaScript" should save JavaScript once, because both
aliases normalize to the same name before duplicates are removed), and
stage names typed in a CSV with different capitals ("applied" instead of
"Applied" used to silently become "Saved", so the funnel was wrong; now
stage matching ignores capitals and extra spaces). The GitHub Actions
workflow in `.github/workflows/ci.yml` runs them on every push and pull
request, so a broken change shows a red cross on GitHub instead of surprising
me later.

### Impossible dates

JavaScript's `Date` does not reject 30 February — it quietly rolls it
forward to 2 March. So a wrong deadline typed in a spreadsheet
(`2027-02-30`) would import and silently move by two days, and the
priority score would be calculated from the wrong date. My fix
(`isValidDeadline` in core.js) checks the `yyyy-mm-dd` shape, rebuilds
the date from year/month/day, and compares the parts back — if they
changed, the date never existed and the deadline is dropped to empty.
Leap years work automatically this way: 29 Feb 2028 is valid,
29 Feb 2027 is not.

## Questions I might get asked

- **"Why no React/framework?"** — I wanted to understand the DOM, events and
  state properly first. The render-from-data pattern here is basically what
  frameworks automate. Next project, I will try React and compare.
- **"Where is the backend?"** — There is none; data is in localStorage.
  Trade-off: zero setup and privacy, but no sync. Export/import is the
  workaround. A small Node + SQLite backend is my planned v2.
- **"How accurate is the match %?"** — It is a guide, not a verdict. It
  weights skills by how central they are in the posting, but it cannot judge
  depth of experience. I use it to decide what to learn next, not whether to
  apply.
- **"What was the hardest bug?"** — Overlapping skill aliases double-counting
  ("React.js" counting as React twice, and the "js" inside it counting as
  JavaScript). Fixing it meant tracking match positions and keeping only
  non-overlapping spans, longest first. There is a test for it now.
