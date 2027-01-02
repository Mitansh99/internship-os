/*
  InternshipOS - core logic

  I kept the "thinking" parts of the app in this file and the page/DOM code
  in app.js. That made it much easier to test things like the skill matcher
  and the priority score with Node, without needing a browser.

  The small UMD wrapper at the bottom is just so the same file can be loaded
  with a <script> tag in the browser and with require() in the tests.
*/
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.InternshipCore = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var STAGES = ['Saved', 'Applied', 'Assessment', 'Interview', 'Offer', 'Rejected'];

  /*
    Skill dictionary. Each entry is: [display name, category, ...aliases]
    Aliases matter a lot in real job posts - one company writes "JS",
    another writes "JavaScript", and a third writes "React.js".
    I add new skills here whenever I see one in a posting that is missing.
  */
  var SKILL_ROWS = [
    // Languages
    ['JavaScript', 'Language', 'js', 'javascript', 'ecmascript'],
    ['TypeScript', 'Language', 'typescript', 'ts'],
    ['Python', 'Language', 'python'],
    ['Java', 'Language', 'java'],
    ['C', 'Language', 'c', 'c language'],
    ['C++', 'Language', 'c++', 'cpp'],
    ['C#', 'Language', 'c#', 'csharp', 'c sharp'],
    ['Go', 'Language', 'golang', 'go language'],
    ['Rust', 'Language', 'rust'],
    ['PHP', 'Language', 'php'],
    ['Ruby', 'Language', 'ruby'],
    ['Swift', 'Language', 'swift'],
    ['Kotlin', 'Language', 'kotlin'],
    ['SQL', 'Language', 'sql'],
    ['HTML', 'Language', 'html', 'html5'],
    ['CSS', 'Language', 'css', 'css3'],
    ['R', 'Language', 'r programming'],
    ['MATLAB', 'Language', 'matlab'],
    ['Dart', 'Language', 'dart'],
    ['Scala', 'Language', 'scala'],
    // Frontend
    ['React', 'Frontend', 'react', 'react.js', 'reactjs'],
    ['Angular', 'Frontend', 'angular', 'angularjs'],
    ['Vue', 'Frontend', 'vue', 'vue.js', 'vuejs'],
    ['Next.js', 'Frontend', 'next.js', 'nextjs'],
    ['Tailwind CSS', 'Frontend', 'tailwind', 'tailwind css'],
    ['Bootstrap', 'Frontend', 'bootstrap'],
    ['Redux', 'Frontend', 'redux'],
    ['Responsive Design', 'Frontend', 'responsive design', 'responsive web design'],
    ['Accessibility', 'Frontend', 'accessibility', 'a11y', 'wcag'],
    ['Sass', 'Frontend', 'sass', 'scss'],
    ['jQuery', 'Frontend', 'jquery'],
    ['Webpack', 'Frontend', 'webpack'],
    ['Vite', 'Frontend', 'vite'],
    // Backend
    ['Node.js', 'Backend', 'node.js', 'nodejs', 'node'],
    ['Express', 'Backend', 'express', 'express.js', 'expressjs'],
    ['Django', 'Backend', 'django'],
    ['Flask', 'Backend', 'flask'],
    ['FastAPI', 'Backend', 'fastapi'],
    ['Spring Boot', 'Backend', 'spring boot', 'spring'],
    ['REST API', 'Backend', 'rest api', 'restful', 'rest apis', 'api development'],
    ['GraphQL', 'Backend', 'graphql'],
    ['Authentication', 'Backend', 'authentication', 'auth', 'oauth', 'jwt'],
    ['Microservices', 'Backend', 'microservices', 'micro services'],
    ['System Design', 'Backend', 'system design'],
    ['WebSockets', 'Backend', 'websockets', 'websocket', 'socket.io'],
    ['Laravel', 'Backend', 'laravel'],
    ['Ruby on Rails', 'Backend', 'ruby on rails', 'rails'],
    // Databases
    ['MySQL', 'Database', 'mysql'],
    ['PostgreSQL', 'Database', 'postgresql', 'postgres'],
    ['MongoDB', 'Database', 'mongodb', 'mongo'],
    ['Redis', 'Database', 'redis'],
    ['Firebase', 'Database', 'firebase', 'firestore'],
    ['SQLite', 'Database', 'sqlite'],
    ['Supabase', 'Database', 'supabase'],
    ['Database Design', 'Database', 'database design', 'data modeling', 'data modelling'],
    // Mobile
    ['React Native', 'Mobile', 'react native'],
    ['Flutter', 'Mobile', 'flutter'],
    ['Android Development', 'Mobile', 'android development', 'android'],
    ['iOS Development', 'Mobile', 'ios development', 'ios'],
    // Data / ML
    ['Machine Learning', 'Data & ML', 'machine learning', 'ml'],
    ['Deep Learning', 'Data & ML', 'deep learning'],
    ['Data Analysis', 'Data & ML', 'data analysis', 'data analytics'],
    ['Pandas', 'Data & ML', 'pandas'],
    ['NumPy', 'Data & ML', 'numpy'],
    ['Scikit-learn', 'Data & ML', 'scikit-learn', 'sklearn', 'scikit learn'],
    ['TensorFlow', 'Data & ML', 'tensorflow'],
    ['PyTorch', 'Data & ML', 'pytorch'],
    ['Data Visualization', 'Data & ML', 'data visualization', 'data visualisation'],
    ['Excel', 'Data & ML', 'excel', 'microsoft excel', 'spreadsheets'],
    ['Power BI', 'Data & ML', 'power bi', 'powerbi'],
    ['Tableau', 'Data & ML', 'tableau'],
    ['Statistics', 'Data & ML', 'statistics', 'statistical analysis'],
    ['Natural Language Processing', 'Data & ML', 'natural language processing', 'nlp'],
    ['Computer Vision', 'Data & ML', 'computer vision', 'opencv'],
    ['Prompt Engineering', 'Data & ML', 'prompt engineering'],
    ['Generative AI', 'Data & ML', 'generative ai', 'genai', 'gen ai', 'llm', 'large language models'],
    // Tools / DevOps
    ['Git', 'Tools', 'git'],
    ['GitHub', 'Tools', 'github'],
    ['Docker', 'Tools', 'docker'],
    ['Kubernetes', 'Tools', 'kubernetes', 'k8s'],
    ['AWS', 'Tools', 'aws', 'amazon web services'],
    ['Azure', 'Tools', 'azure', 'microsoft azure'],
    ['Google Cloud', 'Tools', 'google cloud', 'gcp'],
    ['Linux', 'Tools', 'linux', 'unix'],
    ['CI/CD', 'Tools', 'ci/cd', 'continuous integration', 'continuous deployment', 'github actions'],
    ['Testing', 'Tools', 'unit testing', 'testing', 'jest', 'pytest', 'test cases'],
    ['Postman', 'Tools', 'postman'],
    ['Figma', 'Tools', 'figma'],
    ['Agile', 'Tools', 'agile', 'scrum', 'kanban'],
    ['Jira', 'Tools', 'jira'],
    ['VS Code', 'Tools', 'vs code', 'visual studio code'],
    ['Data Structures', 'CS Fundamentals', 'data structures', 'dsa'],
    ['Algorithms', 'CS Fundamentals', 'algorithms', 'algorithm'],
    ['Object-Oriented Programming', 'CS Fundamentals', 'object-oriented programming', 'object oriented programming', 'oop', 'oops'],
    ['Operating Systems', 'CS Fundamentals', 'operating systems', 'operating system'],
    ['Computer Networks', 'CS Fundamentals', 'computer networks', 'networking'],
    ['DBMS', 'CS Fundamentals', 'dbms', 'database management'],
    // Professional
    ['Communication', 'Professional', 'communication', 'communication skills'],
    ['Teamwork', 'Professional', 'teamwork', 'team player', 'collaboration'],
    ['Problem Solving', 'Professional', 'problem solving', 'problem-solving'],
    ['Leadership', 'Professional', 'leadership'],
    ['Time Management', 'Professional', 'time management'],
    ['Documentation', 'Professional', 'documentation', 'technical writing'],
    ['UI/UX Design', 'Professional', 'ui/ux', 'ux design', 'ui design', 'user experience'],
    ['SEO', 'Professional', 'seo', 'search engine optimization'],
    ['Content Writing', 'Professional', 'content writing'],
    ['Digital Marketing', 'Professional', 'digital marketing'],
    ['Social Media', 'Professional', 'social media'],
    ['Video Editing', 'Professional', 'video editing'],
    ['Canva', 'Professional', 'canva']
  ];

  var SKILLS = SKILL_ROWS.map(function (row) {
    return { name: row[0], category: row[1], aliases: row.slice(2) };
  });

  // ---------- small helpers ----------

  function clamp(value, min, max) {
    value = Number(value);
    if (!isFinite(value)) value = min;
    return Math.min(max, Math.max(min, value));
  }

  function cleanText(value) {
    return String(value == null ? '' : value).trim();
  }

  function makeId() {
    return 'app-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // Turn "React.js, python; SQL" into ["React.js", "python", "SQL"]
  function splitSkillsInput(text) {
    if (Array.isArray(text)) return text.map(cleanText).filter(Boolean);
    return cleanText(text).split(/[,;\n]/).map(cleanText).filter(Boolean);
  }

  // Find the dictionary entry for something the user typed, e.g. "js" -> JavaScript
  function findSkill(rawName) {
    var needle = cleanText(rawName).toLowerCase();
    for (var i = 0; i < SKILLS.length; i++) {
      if (SKILLS[i].name.toLowerCase() === needle) return SKILLS[i];
      if (SKILLS[i].aliases.indexOf(needle) !== -1) return SKILLS[i];
    }
    return null;
  }

  function normalizeSkillName(rawName) {
    var skill = findSkill(rawName);
    return skill ? skill.name : cleanText(rawName);
  }

  // Normalize a list of skills and remove duplicates, keeping the order
  // the user typed them in. Without this, "JS, JavaScript, js" would be
  // saved as JavaScript three times, because each alias normalizes to
  // the same display name.
  function normalizeSkills(input) {
    var seen = {};
    var result = [];
    splitSkillsInput(input).forEach(function (rawName) {
      var name = normalizeSkillName(rawName);
      var key = name.toLowerCase();
      if (!seen[key]) {
        seen[key] = true;
        result.push(name);
      }
    });
    return result;
  }

  // ---------- applications ----------

  // A deadline must be a real calendar date in yyyy-mm-dd form.
  // JavaScript's Date quietly rolls impossible dates forward
  // (2027-02-30 becomes 2 March), so checking isNaN is not enough:
  // I rebuild the date from its parts and compare them back.
  function isValidDeadline(value) {
    var text = cleanText(value);
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (!match) return false;
    var year = Number(match[1]);
    var month = Number(match[2]);
    var day = Number(match[3]);
    var date = new Date(year, month - 1, day);
    return date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day;
  }

  // Stage names are forgiving about capital letters and spaces, because
  // a CSV import might say "applied" or " Interview " instead of the
  // exact "Applied" / "Interview". Without this, those applications
  // silently fell back to "Saved" and the funnel numbers were wrong.
  // A stage that matches nothing still becomes "Saved".
  function normalizeStage(value) {
    var wanted = cleanText(value).toLowerCase();
    for (var i = 0; i < STAGES.length; i++) {
      if (STAGES[i].toLowerCase() === wanted) return STAGES[i];
    }
    return 'Saved';
  }

  function normalizeApplication(input) {
    input = input || {};
    var stage = normalizeStage(input.stage);
    return {
      id: cleanText(input.id) || makeId(),
      company: cleanText(input.company),
      role: cleanText(input.role),
      location: cleanText(input.location),
      link: cleanText(input.link),
      // yyyy-mm-dd, or empty. An impossible date (e.g. from a CSV
      // import, 2027-02-30) is dropped instead of silently moving.
      deadline: isValidDeadline(input.deadline) ? cleanText(input.deadline) : '',
      stage: stage,
      matchScore: Math.round(clamp(input.matchScore, 0, 100)),
      excitement: Math.round(clamp(input.excitement == null ? 3 : input.excitement, 1, 5)),
      notes: cleanText(input.notes),
      skills: normalizeSkills(input.skills),
      createdAt: cleanText(input.createdAt) || new Date().toISOString(),
      updatedAt: cleanText(input.updatedAt) || new Date().toISOString()
    };
  }

  function daysUntil(dateString, today) {
    if (!isValidDeadline(dateString)) return null;
    var target = new Date(dateString + 'T00:00:00');
    if (isNaN(target.getTime())) return null;
    var start = today ? new Date(today) : new Date();
    start.setHours(0, 0, 0, 0);
    return Math.round((target - start) / 86400000);
  }

  /*
    Priority score (0-100). This is the order I want to work on things:
      - deadline urgency ... up to 40 points (due today/tomorrow = most)
      - skill match ........ up to 30 points (matchScore scaled down)
      - stage progress ..... up to 15 points (interviews need prep first)
      - my excitement ...... up to 15 points (1-5 stars scaled up)
    Rejected applications get 0 and offers get a small fixed score, because
    neither needs action the same way an upcoming deadline does.
  */
  function priorityScore(app, today) {
    app = normalizeApplication(app);
    if (app.stage === 'Rejected') return 0;
    if (app.stage === 'Offer') return 20;

    var days = daysUntil(app.deadline, today);
    var urgency;
    if (days === null) urgency = 8;            // no deadline given
    else if (days < 0) urgency = 4;            // already passed
    else if (days === 0) urgency = 40;         // due today
    else if (days === 1) urgency = 38;
    else if (days <= 3) urgency = 34;
    else if (days <= 7) urgency = 28;
    else if (days <= 14) urgency = 20;
    else if (days <= 30) urgency = 12;
    else urgency = 6;

    var stagePoints = { Saved: 2, Applied: 6, Assessment: 11, Interview: 15 }[app.stage] || 0;
    var matchPoints = (app.matchScore / 100) * 30;
    var excitementPoints = ((app.excitement - 1) / 4) * 15;

    return Math.round(clamp(urgency + matchPoints + stagePoints + excitementPoints, 0, 100));
  }

  function filterAndSort(apps, options) {
    options = options || {};
    var query = cleanText(options.query).toLowerCase();
    var stage = options.stage || 'All';
    var sortBy = options.sortBy || 'priority';
    var today = options.today;

    var result = apps.map(normalizeApplication).filter(function (app) {
      if (stage !== 'All' && app.stage !== stage) return false;
      if (!query) return true;
      var haystack = [app.company, app.role, app.location, app.notes, app.skills.join(' ')]
        .join(' ').toLowerCase();
      return haystack.indexOf(query) !== -1;
    });

    result.sort(function (a, b) {
      if (sortBy === 'deadline') {
        var da = a.deadline || '9999-12-31';
        var db = b.deadline || '9999-12-31';
        return da < db ? -1 : da > db ? 1 : 0;
      }
      if (sortBy === 'match') return b.matchScore - a.matchScore;
      if (sortBy === 'company') return a.company.localeCompare(b.company);
      return priorityScore(b, today) - priorityScore(a, today); // priority
    });
    return result;
  }

  // ---------- dashboard numbers ----------

  function computeStats(apps, today) {
    var list = apps.map(normalizeApplication);
    var byStage = {};
    STAGES.forEach(function (stage) { byStage[stage] = 0; });
    list.forEach(function (app) { byStage[app.stage]++; });

    // Funnel: how many applications reached at least each step.
    // I only store the current stage, so this is worked out from that:
    // e.g. someone at Interview must have passed Applied and Assessment.
    var funnel = {
      saved: list.length,
      applied: byStage.Applied + byStage.Assessment + byStage.Interview + byStage.Offer + byStage.Rejected,
      assessment: byStage.Assessment + byStage.Interview + byStage.Offer,
      interview: byStage.Interview + byStage.Offer,
      offer: byStage.Offer
    };

    function percent(part, whole) {
      return whole === 0 ? 0 : Math.round((part / whole) * 100);
    }

    var upcoming = list
      .filter(function (app) {
        var days = daysUntil(app.deadline, today);
        return days !== null && days >= 0 && app.stage !== 'Rejected' && app.stage !== 'Offer';
      })
      .sort(function (a, b) { return a.deadline < b.deadline ? -1 : 1; })
      .slice(0, 5);

    var active = list.filter(function (app) {
      return app.stage !== 'Rejected' && app.stage !== 'Offer';
    });
    var averageMatch = list.length
      ? Math.round(list.reduce(function (sum, app) { return sum + app.matchScore; }, 0) / list.length)
      : 0;

    return {
      total: list.length,
      byStage: byStage,
      funnel: funnel,
      appliedRate: percent(funnel.applied, funnel.saved),
      interviewRate: percent(funnel.interview, funnel.applied),
      offerRate: percent(funnel.offer, funnel.applied),
      activeCount: active.length,
      averageMatch: averageMatch,
      upcoming: upcoming
    };
  }

  // ---------- job description analyzer ----------

  function findOccurrences(text, alias) {
    // Word-ish boundaries so "java" does not match inside "javascript",
    // but aliases like "c++" or "node.js" still work.
    var pattern = new RegExp('(^|[^a-z0-9+#])(' + escapeRegExp(alias) + ')(?=$|[^a-z0-9+#])', 'g');
    var found = [];
    var match;
    while ((match = pattern.exec(text)) !== null) {
      var start = match.index + match[1].length;
      found.push({ start: start, end: start + match[2].length });
      if (pattern.lastIndex === match.index) pattern.lastIndex++;
    }
    return found;
  }

  function countOccurrences(text, alias) {
    return findOccurrences(text, alias).length;
  }

  // Count mentions across all aliases without double-counting overlaps,
  // e.g. "React.js" should count once for React, not once for "react"
  // and again for "react.js". Longest alias wins when spans overlap.
  function countSkillMentions(text, skill) {
    var spans = [];
    skill.aliases.forEach(function (alias) {
      findOccurrences(text, alias).forEach(function (span) { spans.push(span); });
    });
    spans.sort(function (a, b) {
      return (b.end - b.start) - (a.end - a.start) || a.start - b.start;
    });
    var accepted = [];
    spans.forEach(function (span) {
      var overlaps = accepted.some(function (other) {
        return span.start < other.end && other.start < span.end;
      });
      if (!overlaps) accepted.push(span);
    });
    return accepted.length;
  }

  /*
    How the analyzer scores a skill in a job description:

    1. Split the JD into sentences. Each sentence is one "document".
    2. TF: how often the skill is mentioned, with diminishing returns
       (1 + log(count)) so repeating a word 10 times is not 10x important.
    3. IDF: skills that appear in many sentences are more central to the
       posting than a skill mentioned once in passing, but very common
       words should not dominate. idf = log((1 + sentences) / (1 + sentencesWithSkill)) + 1
       This is the standard TF-IDF idea from information retrieval, kept small.
    4. Small bonus if the skill is near words like "required" / "must have",
       because that usually means it is not optional.

    Match % is then: (weight of skills I have) / (weight of all skills found).
  */
  function analyzeJobDescription(jobText, mySkillsInput) {
    var text = ' ' + cleanText(jobText).toLowerCase().replace(/\s+/g, ' ') + ' ';
    var sentences = text.split(/[.!?\n;]+/).map(cleanText).filter(Boolean);
    if (sentences.length === 0) sentences = [text];

    var mySkillNames = normalizeSkills(mySkillsInput);
    var mySkillSet = {};
    mySkillNames.forEach(function (name) { mySkillSet[name.toLowerCase()] = true; });

    var found = [];

    SKILLS.forEach(function (skill) {
      var count = countSkillMentions(text, skill);
      if (count === 0) return;

      var sentencesWithSkill = 0;
      var requiredBonus = 0;
      sentences.forEach(function (sentence) {
        var inSentence = countSkillMentions(' ' + sentence + ' ', skill) > 0;
        if (inSentence) {
          sentencesWithSkill++;
          if (/\b(required|must|essential|mandatory|strong|proficient|experience with)\b/.test(sentence)) {
            requiredBonus = 0.35;
          }
        }
      });

      var tf = 1 + Math.log(count);
      var idf = Math.log((1 + sentences.length) / (1 + sentencesWithSkill)) + 1;
      var weight = tf * idf * (1 + requiredBonus);

      found.push({
        name: skill.name,
        category: skill.category,
        count: count,
        weight: Math.round(weight * 100) / 100,
        haveIt: !!mySkillSet[skill.name.toLowerCase()]
      });
    });

    found.sort(function (a, b) { return b.weight - a.weight; });

    var totalWeight = found.reduce(function (sum, s) { return sum + s.weight; }, 0);
    var matchedWeight = found
      .filter(function (s) { return s.haveIt; })
      .reduce(function (sum, s) { return sum + s.weight; }, 0);

    return {
      matchPercent: totalWeight === 0 ? 0 : Math.round(clamp((matchedWeight / totalWeight) * 100, 0, 100)),
      matched: found.filter(function (s) { return s.haveIt; }),
      missing: found.filter(function (s) { return !s.haveIt; }),
      allFound: found,
      mySkills: mySkillNames
    };
  }

  // ---------- CSV import / export ----------

  var CSV_FIELDS = ['company', 'role', 'location', 'link', 'deadline', 'stage',
    'matchScore', 'excitement', 'skills', 'notes'];

  function csvEscape(value) {
    var text = String(value == null ? '' : value);
    if (/[",\n\r]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
    return text;
  }

  function applicationsToCsv(apps) {
    var lines = [CSV_FIELDS.join(',')];
    apps.map(normalizeApplication).forEach(function (app) {
      var row = CSV_FIELDS.map(function (field) {
        if (field === 'skills') return csvEscape(app.skills.join('; '));
        return csvEscape(app[field]);
      });
      lines.push(row.join(','));
    });
    return lines.join('\n');
  }

  // Small CSV parser: handles quoted fields, "" escapes and newlines inside quotes.
  function parseCsv(text) {
    var rows = [];
    var row = [];
    var field = '';
    var inQuotes = false;
    var input = String(text || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');

    for (var i = 0; i < input.length; i++) {
      var ch = input[i];
      if (inQuotes) {
        if (ch === '"') {
          if (input[i + 1] === '"') { field += '"'; i++; }
          else inQuotes = false;
        } else field += ch;
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field); field = '';
      } else if (ch === '\n') {
        row.push(field); field = '';
        rows.push(row); row = [];
      } else field += ch;
    }
    if (field !== '' || row.length > 0) { row.push(field); rows.push(row); }
    return rows.filter(function (r) {
      return r.some(function (cell) { return cleanText(cell) !== ''; });
    });
  }

  function csvToApplications(text) {
    var rows = parseCsv(text);
    if (rows.length < 2) return [];
    // Headers from a spreadsheet are often capitalised ("Company,Role")
    // and Excel adds a hidden BOM character before the first header.
    // Lowercase everything and strip the BOM so those files still import
    // instead of silently importing nothing.
    var headers = rows[0].map(function (h) {
      return cleanText(h).replace(/^\uFEFF/, '').toLowerCase();
    });
    return rows.slice(1).map(function (cells) {
      var app = {};
      headers.forEach(function (header, index) {
        CSV_FIELDS.forEach(function (field) {
          if (field.toLowerCase() === header) app[field] = cells[index] || '';
        });
      });
      app.skills = splitSkillsInput(String(app.skills || '').replace(/;/g, ','));
      return normalizeApplication(app);
    }).filter(function (app) { return app.company || app.role; });
  }

  return {
    STAGES: STAGES,
    SKILLS: SKILLS,
    clamp: clamp,
    makeId: makeId,
    splitSkillsInput: splitSkillsInput,
    findSkill: findSkill,
    normalizeSkillName: normalizeSkillName,
    normalizeSkills: normalizeSkills,
    normalizeApplication: normalizeApplication,
    isValidDeadline: isValidDeadline,
    daysUntil: daysUntil,
    priorityScore: priorityScore,
    filterAndSort: filterAndSort,
    computeStats: computeStats,
    analyzeJobDescription: analyzeJobDescription,
    applicationsToCsv: applicationsToCsv,
    csvToApplications: csvToApplications,
    parseCsv: parseCsv
  };
});
