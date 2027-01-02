// Tests for the core logic. Run with: npm test
// I used Node's built-in test runner so there is nothing to install.

const test = require('node:test');
const assert = require('node:assert/strict');
const Core = require('../src/core.js');

const TODAY = '2026-12-30';

test('skill dictionary has at least 80 skills', () => {
  assert.ok(Core.SKILLS.length >= 80, `only ${Core.SKILLS.length} skills`);
});

test('aliases resolve to the same skill (JS = JavaScript, React.js = React)', () => {
  assert.equal(Core.normalizeSkillName('JS'), 'JavaScript');
  assert.equal(Core.normalizeSkillName('javascript'), 'JavaScript');
  assert.equal(Core.normalizeSkillName('React.js'), 'React');
  assert.equal(Core.normalizeSkillName('ML'), 'Machine Learning');
  assert.equal(Core.normalizeSkillName('machine learning'), 'Machine Learning');
});

test('analyzer finds skills in a JD and separates matched vs missing', () => {
  const jd = 'We need strong JS and React.js experience. Python is required. ' +
    'Machine learning knowledge is a plus.';
  const result = Core.analyzeJobDescription(jd, 'JavaScript, React');
  const matched = result.matched.map(s => s.name);
  const missing = result.missing.map(s => s.name);
  assert.ok(matched.includes('JavaScript'));
  assert.ok(matched.includes('React'));
  assert.ok(missing.includes('Python'));
  assert.ok(missing.includes('Machine Learning'));
});

test('analyzer does not confuse Java with JavaScript', () => {
  const result = Core.analyzeJobDescription('We write JavaScript all day.', 'Java');
  const names = result.allFound.map(s => s.name);
  assert.ok(names.includes('JavaScript'));
  assert.ok(!names.includes('Java'));
  assert.equal(result.matchPercent, 0);
});

test('analyzer finds standalone C without counting C++ as C', () => {
  // Job posts often list it as just "C", e.g. "C, C++, Python".
  // The "C" inside "C++" is a different skill and must not count.
  const result = Core.analyzeJobDescription(
    'We need C and Python. C++ is a plus.', 'C');
  assert.deepEqual(result.matched.map(s => s.name), ['C']);
  assert.equal(result.matched[0].count, 1);
  assert.ok(result.missing.map(s => s.name).includes('C++'));
});

test('match percent stays between 0 and 100', () => {
  const jd = 'Python, SQL, Git and Docker required.';
  assert.equal(Core.analyzeJobDescription(jd, 'Python, SQL, Git, Docker').matchPercent, 100);
  assert.equal(Core.analyzeJobDescription(jd, 'Cooking, Dancing').matchPercent, 0);
  const partial = Core.analyzeJobDescription(jd, 'Python').matchPercent;
  assert.ok(partial > 0 && partial < 100);
  assert.equal(Core.analyzeJobDescription('', 'Python').matchPercent, 0);
  assert.equal(Core.analyzeJobDescription('No skills mentioned here at all.', 'Python').matchPercent, 0);
});

test('missing skills are ranked, required ones first', () => {
  const jd = 'Python is required. Python is used daily. ' +
    'Figma would be nice to have.';
  const result = Core.analyzeJobDescription(jd, 'HTML');
  assert.equal(result.missing[0].name, 'Python');
});

test('priority: sooner deadline and interview stage score higher', () => {
  const soon = Core.priorityScore(
    { company: 'A', deadline: '2026-12-31', stage: 'Saved', matchScore: 60, excitement: 3 }, TODAY);
  const later = Core.priorityScore(
    { company: 'B', deadline: '2027-02-15', stage: 'Saved', matchScore: 60, excitement: 3 }, TODAY);
  assert.ok(soon > later, `${soon} should beat ${later}`);

  const interview = Core.priorityScore(
    { company: 'C', deadline: '2027-01-10', stage: 'Interview', matchScore: 60, excitement: 3 }, TODAY);
  const saved = Core.priorityScore(
    { company: 'D', deadline: '2027-01-10', stage: 'Saved', matchScore: 60, excitement: 3 }, TODAY);
  assert.ok(interview > saved);
});

test('priority score is bounded and rejected applications sink to 0', () => {
  const best = Core.priorityScore(
    { company: 'A', deadline: TODAY, stage: 'Interview', matchScore: 100, excitement: 5 }, TODAY);
  assert.ok(best <= 100 && best >= 90);
  assert.equal(Core.priorityScore(
    { company: 'B', deadline: TODAY, stage: 'Rejected', matchScore: 100, excitement: 5 }, TODAY), 0);
});

test('daysUntil handles today, future, past and empty dates', () => {
  assert.equal(Core.daysUntil(TODAY, TODAY), 0);
  assert.equal(Core.daysUntil('2027-01-06', TODAY), 7);
  assert.equal(Core.daysUntil('2026-12-25', TODAY), -5);
  assert.equal(Core.daysUntil('', TODAY), null);
  assert.equal(Core.daysUntil('not-a-date', TODAY), null);
});

test('stats: funnel and conversion rates', () => {
  const apps = [
    { company: 'A', stage: 'Saved', matchScore: 50 },
    { company: 'B', stage: 'Applied', matchScore: 60 },
    { company: 'C', stage: 'Interview', matchScore: 80 },
    { company: 'D', stage: 'Offer', matchScore: 90 },
    { company: 'E', stage: 'Rejected', matchScore: 40 }
  ];
  const stats = Core.computeStats(apps, TODAY);
  assert.equal(stats.total, 5);
  assert.equal(stats.funnel.applied, 4);    // everyone except the saved one
  assert.equal(stats.funnel.interview, 2);  // interview + offer
  assert.equal(stats.funnel.offer, 1);
  assert.equal(stats.interviewRate, 50);    // 2 of 4 applied
  assert.equal(stats.averageMatch, 64);
  assert.equal(stats.activeCount, 3);       // saved + applied + interview
});

test('stats: upcoming deadlines are sorted and skip rejected/offer', () => {
  const apps = [
    { company: 'Later', stage: 'Applied', deadline: '2027-01-20' },
    { company: 'Soon', stage: 'Saved', deadline: '2027-01-02' },
    { company: 'Gone', stage: 'Rejected', deadline: '2027-01-01' },
    { company: 'Past', stage: 'Applied', deadline: '2026-12-01' }
  ];
  const stats = Core.computeStats(apps, TODAY);
  assert.deepEqual(stats.upcoming.map(a => a.company), ['Soon', 'Later']);
});

test('search, stage filter and sorting work together', () => {
  const apps = [
    { company: 'Zeta Labs', role: 'Frontend Intern', stage: 'Applied', matchScore: 70, deadline: '2027-01-10' },
    { company: 'Alpha Co', role: 'Data Intern', stage: 'Saved', matchScore: 90, deadline: '2027-01-05' },
    { company: 'Beta', role: 'Frontend Intern', stage: 'Applied', matchScore: 60, deadline: '2027-01-01' }
  ];
  const frontend = Core.filterAndSort(apps, { query: 'frontend', sortBy: 'deadline', today: TODAY });
  assert.deepEqual(frontend.map(a => a.company), ['Beta', 'Zeta Labs']);

  const appliedOnly = Core.filterAndSort(apps, { stage: 'Applied', sortBy: 'match', today: TODAY });
  assert.deepEqual(appliedOnly.map(a => a.company), ['Zeta Labs', 'Beta']);
});

test('CSV export and import round-trips, including commas and quotes', () => {
  const apps = [
    {
      company: 'Acme, Inc.', role: 'Frontend "React" Intern', location: 'Remote',
      link: 'https://example.com/job', deadline: '2027-01-15', stage: 'Applied',
      matchScore: 75, excitement: 4, skills: ['React', 'JavaScript'],
      notes: 'Line one\nLine two, with a comma'
    },
    {
      company: 'Beta', role: 'Data Intern', location: 'Pune', link: '',
      deadline: '', stage: 'Saved', matchScore: 50, excitement: 2,
      skills: ['SQL'], notes: ''
    }
  ];
  const csv = Core.applicationsToCsv(apps);
  const back = Core.csvToApplications(csv);
  assert.equal(back.length, 2);
  assert.equal(back[0].company, 'Acme, Inc.');
  assert.equal(back[0].role, 'Frontend "React" Intern');
  assert.equal(back[0].notes, 'Line one\nLine two, with a comma');
  assert.deepEqual(back[0].skills, ['React', 'JavaScript']);
  assert.equal(back[0].matchScore, 75);
  assert.equal(back[1].company, 'Beta');
});

test('CSV import accepts spreadsheet headers (capitalised, with BOM)', () => {
  // A CSV saved from Excel/Google Sheets often looks like this: capitalised
  // headers and a hidden BOM character before the first one. It used to
  // import zero applications without any error.
  const csv = '\uFEFFCompany,Role,Stage,Skills\n' +
    'Acme,Frontend Intern,Applied,React; JavaScript';
  const apps = Core.csvToApplications(csv);
  assert.equal(apps.length, 1);
  assert.equal(apps[0].company, 'Acme');
  assert.equal(apps[0].stage, 'Applied');
  assert.deepEqual(apps[0].skills, ['React', 'JavaScript']);
});

test('duplicate skills are removed after alias normalization', () => {
  // "JS", "JavaScript" and "js" are all the same skill, so it should
  // only be saved once. Same for "React.js" and "react".
  const app = Core.normalizeApplication({
    company: 'X',
    skills: 'JS, JavaScript, js, React.js, react, Python'
  });
  assert.deepEqual(app.skills, ['JavaScript', 'React', 'Python']);

  // The analyzer should not list the same skill twice either.
  const result = Core.analyzeJobDescription('Python is required.', 'Python, python');
  assert.deepEqual(result.mySkills, ['Python']);
});

test('normalizeApplication fills safe defaults and clamps numbers', () => {
  const app = Core.normalizeApplication({ company: ' X ', matchScore: 250, excitement: 99, stage: 'Nope' });
  assert.equal(app.company, 'X');
  assert.equal(app.matchScore, 100);
  assert.equal(app.excitement, 5);
  assert.equal(app.stage, 'Saved');
  assert.ok(app.id.length > 0);
});

test('stage names ignore capital letters and extra spaces', () => {
  // A CSV might say "applied" or " Interview ". Those used to fall
  // back to "Saved" silently, which made the funnel numbers wrong.
  assert.equal(Core.normalizeApplication({ company: 'X', stage: 'applied' }).stage, 'Applied');
  assert.equal(Core.normalizeApplication({ company: 'X', stage: ' Interview ' }).stage, 'Interview');
  assert.equal(Core.normalizeApplication({ company: 'X', stage: 'REJECTED' }).stage, 'Rejected');
  // A stage that matches nothing still gets the safe default.
  assert.equal(Core.normalizeApplication({ company: 'X', stage: 'whatever' }).stage, 'Saved');

  const apps = Core.csvToApplications('company,role,stage\nAcme,Intern,assessment');
  assert.equal(apps[0].stage, 'Assessment');
});

test('impossible deadlines are rejected, real ones kept', () => {
  // JavaScript rolls 2027-02-30 forward to 2 March instead of
  // erroring, so a bad date from a CSV import used to move silently.
  assert.equal(Core.isValidDeadline('2027-02-28'), true);
  assert.equal(Core.isValidDeadline('2028-02-29'), true);  // leap year
  assert.equal(Core.isValidDeadline('2027-02-29'), false); // not a leap year
  assert.equal(Core.isValidDeadline('2027-02-30'), false);
  assert.equal(Core.isValidDeadline('2027-13-01'), false);
  assert.equal(Core.isValidDeadline('15-01-2027'), false);
  assert.equal(Core.isValidDeadline(''), false);

  const app = Core.normalizeApplication({ company: 'X', deadline: '2027-02-30' });
  assert.equal(app.deadline, '');
  assert.equal(Core.daysUntil('2027-02-30', TODAY), null);
});
