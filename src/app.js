/*
  InternshipOS - page code

  Everything that touches the DOM or localStorage lives here.
  The calculations (priority score, skill matching, stats, CSV) are in
  core.js so they can be tested separately.
*/
(function () {
  'use strict';

  var Core = window.InternshipCore;
  var STORAGE_KEY = 'internshipos.applications.v1';
  var SKILLS_KEY = 'internshipos.mySkills.v1';
  var STAGE_COLORS = {
    Saved: '#9aa3b8', Applied: '#4f8cff', Assessment: '#ffb454',
    Interview: '#c792ea', Offer: '#3ecf8e', Rejected: '#ff6b6b'
  };

  var applications = loadApplications();
  var editingId = null;

  // ---------- storage ----------

  function loadApplications() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.map(Core.normalizeApplication) : [];
    } catch (err) {
      return [];
    }
  }

  function saveApplications() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(applications));
  }

  // ---------- tiny helpers ----------

  function $(id) { return document.getElementById(id); }

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  var toastTimer = null;
  function toast(message) {
    var box = $('toast');
    box.textContent = message;
    box.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { box.classList.remove('show'); }, 3200);
  }

  function deadlineText(app) {
    var days = Core.daysUntil(app.deadline);
    if (days === null) return 'No deadline';
    if (days < 0) return Math.abs(days) + 'd overdue';
    if (days === 0) return 'Due today';
    if (days === 1) return 'Due tomorrow';
    return 'In ' + days + ' days';
  }

  function deadlineClass(app) {
    var days = Core.daysUntil(app.deadline);
    if (days === null) return '';
    if (days < 0) return 'overdue';
    if (days <= 3) return 'soon';
    return '';
  }

  function datePlus(days) {
    var d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  // ---------- sample data (clearly made-up companies) ----------

  function sampleApplications() {
    var rows = [
      ['Sample Fintech Co', 'Frontend Intern', 'Remote', 4, 'Interview', 78, 5, 'React, JavaScript, CSS, Git', 'HR round done, tech interview prep: revise JS basics.'],
      ['Demo EdTech Startup', 'Web Development Intern', 'Bengaluru (hybrid)', 9, 'Assessment', 72, 4, 'HTML, CSS, JavaScript, REST API', 'Take-home assignment: build a small dashboard.'],
      ['Example Health App', 'Software Intern', 'Remote', 2, 'Saved', 64, 4, 'Python, SQL, Git, Testing', 'Referral from a senior, apply before deadline.'],
      ['Sample E-commerce Brand', 'React Intern', 'Mumbai', 16, 'Applied', 81, 5, 'React, TypeScript, Tailwind CSS', 'Applied through their careers page.'],
      ['Demo Logistics Company', 'Data Intern', 'Pune', -3, 'Applied', 58, 3, 'Excel, SQL, Python, Data Analysis', 'Deadline passed, waiting to hear back.'],
      ['Example Gaming Studio', 'Frontend Intern', 'Remote', 21, 'Saved', 69, 3, 'JavaScript, HTML, CSS, Figma', 'Portfolio link needed in the form.'],
      ['Sample Bank Tech Team', 'Software Engineering Intern', 'Hyderabad', 12, 'Rejected', 55, 3, 'Java, SQL, Data Structures', 'Rejected after online test. Practice DSA more.'],
      ['Demo Travel Platform', 'Full-Stack Intern', 'Remote', 6, 'Applied', 74, 4, 'Node.js, React, MongoDB, REST API', 'Small team, good learning scope.']
    ];
    return rows.map(function (row) {
      return Core.normalizeApplication({
        company: row[0], role: row[1], location: row[2],
        deadline: datePlus(row[3]), stage: row[4],
        matchScore: row[5], excitement: row[6], skills: row[7], notes: row[8]
      });
    });
  }

  var SAMPLE_JD = [
    'Frontend Intern - Sample Fintech Co (Remote)',
    'We are looking for a frontend intern who knows HTML, CSS and JavaScript well.',
    'Strong experience with React.js is required. You will build dashboards using REST APIs.',
    'Familiarity with Git and GitHub is a must. TypeScript is a plus.',
    'Good communication skills and problem solving matter to us.',
    'Bonus: Tailwind CSS, unit testing with Jest, and an eye for UI/UX design.'
  ].join('\n');

  // ---------- rendering: dashboard ----------

  function renderDashboard() {
    var stats = Core.computeStats(applications);
    $('statTotal').textContent = stats.total;
    $('statActive').textContent = stats.activeCount;
    $('statAverageMatch').textContent = stats.averageMatch + '%';
    $('statInterviewRate').textContent = stats.interviewRate + '%';

    var steps = [
      ['Saved', stats.funnel.saved],
      ['Applied', stats.funnel.applied],
      ['Assessment', stats.funnel.assessment],
      ['Interview', stats.funnel.interview],
      ['Offer', stats.funnel.offer]
    ];
    var max = Math.max(1, stats.funnel.saved);
    $('funnelChart').innerHTML = steps.map(function (step) {
      var width = Math.round((step[1] / max) * 100);
      return '<div class="funnel-row"><span>' + step[0] + '</span>' +
        '<div class="funnel-bar-track"><div class="funnel-bar" style="width:' + width + '%"></div></div>' +
        '<span class="funnel-count">' + step[1] + ' (' + width + '%)</span></div>';
    }).join('');

    drawDonut(stats.byStage, stats.total);
    $('stageLegend').innerHTML = Core.STAGES.map(function (stage) {
      return '<li><span class="dot" style="background:' + STAGE_COLORS[stage] + '"></span>' +
        stage + ' - ' + stats.byStage[stage] + '</li>';
    }).join('');

    $('upcomingList').innerHTML = stats.upcoming.length
      ? stats.upcoming.map(function (app) {
          return '<li><span><strong>' + escapeHtml(app.company) + '</strong><br>' +
            '<span class="muted small">' + escapeHtml(app.role) + ' - ' + escapeHtml(app.deadline) + '</span></span>' +
            '<span class="badge ' + deadlineClass(app) + '">' + deadlineText(app) + '</span></li>';
        }).join('')
      : '<li class="muted">No upcoming deadlines. Add an application with a deadline.</li>';

    var top = Core.filterAndSort(applications, { sortBy: 'priority' })
      .filter(function (app) { return app.stage !== 'Rejected' && app.stage !== 'Offer'; })
      .slice(0, 5);
    $('topPriorityList').innerHTML = top.length
      ? top.map(function (app) {
          return '<li><span><strong>' + escapeHtml(app.company) + '</strong><br>' +
            '<span class="muted small">' + escapeHtml(app.role) + ' - ' + app.stage + ', ' + deadlineText(app).toLowerCase() + '</span></span>' +
            '<span class="badge">Priority ' + Core.priorityScore(app) + '</span></li>';
        }).join('')
      : '<li class="muted">Nothing active right now.</li>';
  }

  function drawDonut(byStage, total) {
    var canvas = $('stageDonut');
    var ctx = canvas.getContext('2d');
    var center = canvas.width / 2;
    var radius = center - 12;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (total === 0) {
      ctx.beginPath();
      ctx.arc(center, center, radius, 0, Math.PI * 2);
      ctx.strokeStyle = '#2e3547';
      ctx.lineWidth = 26;
      ctx.stroke();
    } else {
      var startAngle = -Math.PI / 2;
      Core.STAGES.forEach(function (stage) {
        var count = byStage[stage];
        if (!count) return;
        var sweep = (count / total) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(center, center, radius, startAngle, startAngle + sweep);
        ctx.strokeStyle = STAGE_COLORS[stage];
        ctx.lineWidth = 26;
        ctx.stroke();
        startAngle += sweep;
      });
    }

    ctx.fillStyle = '#e8ebf2';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(total), center, center + 2);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#9aa3b8';
    ctx.fillText('total', center, center + 20);
  }

  // ---------- rendering: applications list ----------

  function renderApplications() {
    var visible = Core.filterAndSort(applications, {
      query: $('searchInput').value,
      stage: $('stageFilter').value,
      sortBy: $('sortSelect').value
    });

    $('emptyState').hidden = visible.length > 0;
    $('applicationsList').innerHTML = visible.map(function (app) {
      var chips = app.skills.map(function (skill) {
        return '<span class="chip">' + escapeHtml(skill) + '</span>';
      }).join('');
      var link = app.link
        ? '<a href="' + escapeHtml(app.link) + '" target="_blank" rel="noopener noreferrer">Open posting</a>'
        : '';
      return '<article class="card app-card">' +
        '<span class="stage-pill stage-' + app.stage + '">' + app.stage + '</span>' +
        '<h3>' + escapeHtml(app.company) + '</h3>' +
        '<p class="app-meta">' + escapeHtml(app.role) +
          (app.location ? ' - ' + escapeHtml(app.location) : '') + '<br>' +
          escapeHtml(deadlineText(app)) + (app.deadline ? ' (' + escapeHtml(app.deadline) + ')' : '') +
          ' - Excitement ' + app.excitement + '/5</p>' +
        '<div class="small muted">Skill match ' + app.matchScore + '% - Priority score ' + Core.priorityScore(app) + '</div>' +
        '<div class="meter"><div class="meter-fill" style="width:' + app.matchScore + '%"></div></div>' +
        (chips ? '<div class="skill-chips">' + chips + '</div>' : '') +
        (app.notes ? '<p class="small">' + escapeHtml(app.notes) + '</p>' : '') +
        '<div class="app-actions"><button type="button" data-edit="' + app.id + '">Edit</button>' + link + '</div>' +
        '</article>';
    }).join('');

    Array.prototype.forEach.call(document.querySelectorAll('[data-edit]'), function (button) {
      button.addEventListener('click', function () { openForm(button.getAttribute('data-edit')); });
    });
  }

  // ---------- rendering: kanban board ----------

  function renderBoard() {
    $('board').innerHTML = Core.STAGES.map(function (stage) {
      var cards = applications
        .filter(function (app) { return app.stage === stage; })
        .sort(function (a, b) { return Core.priorityScore(b) - Core.priorityScore(a); })
        .map(function (app) {
          return '<div class="board-card" draggable="true" data-id="' + app.id + '" tabindex="0">' +
            '<strong>' + escapeHtml(app.company) + '</strong>' +
            '<span>' + escapeHtml(app.role) + '<br>' + escapeHtml(deadlineText(app)) +
            ' - Match ' + app.matchScore + '%</span></div>';
        }).join('');
      return '<div class="board-column" data-stage="' + stage + '">' +
        '<h3>' + stage + ' (' + applications.filter(function (a) { return a.stage === stage; }).length + ')</h3>' +
        (cards || '<p class="muted small">Nothing here</p>') + '</div>';
    }).join('');

    Array.prototype.forEach.call(document.querySelectorAll('.board-card'), function (card) {
      card.addEventListener('dragstart', function (event) {
        event.dataTransfer.setData('text/plain', card.getAttribute('data-id'));
      });
      card.addEventListener('click', function () { openForm(card.getAttribute('data-id')); });
      card.addEventListener('keydown', function (event) {
        if (event.key === 'Enter') openForm(card.getAttribute('data-id'));
      });
    });

    Array.prototype.forEach.call(document.querySelectorAll('.board-column'), function (column) {
      column.addEventListener('dragover', function (event) {
        event.preventDefault();
        column.classList.add('drag-over');
      });
      column.addEventListener('dragleave', function () { column.classList.remove('drag-over'); });
      column.addEventListener('drop', function (event) {
        event.preventDefault();
        column.classList.remove('drag-over');
        var id = event.dataTransfer.getData('text/plain');
        var stage = column.getAttribute('data-stage');
        applications = applications.map(function (app) {
          if (app.id === id) { app.stage = stage; app.updatedAt = new Date().toISOString(); }
          return app;
        });
        saveApplications();
        renderAll();
        toast('Moved to ' + stage + '.');
      });
    });
  }

  function renderAll() {
    renderDashboard();
    renderApplications();
    renderBoard();
  }

  // ---------- add / edit form ----------

  function openForm(id) {
    editingId = id || null;
    var app = applications.filter(function (a) { return a.id === editingId; })[0];
    $('formTitle').textContent = app ? 'Edit application' : 'Add application';
    $('fCompany').value = app ? app.company : '';
    $('fRole').value = app ? app.role : '';
    $('fLocation').value = app ? app.location : '';
    $('fLink').value = app ? app.link : '';
    $('fDeadline').value = app ? app.deadline : '';
    $('fStage').value = app ? app.stage : 'Saved';
    $('fMatch').value = app ? app.matchScore : 50;
    $('fExcitement').value = app ? app.excitement : 3;
    $('fSkills').value = app ? app.skills.join(', ') : '';
    $('fNotes').value = app ? app.notes : '';
    $('deleteButton').hidden = !app;
    $('appDialog').showModal();
    $('fCompany').focus();
  }

  $('appForm').addEventListener('submit', function (event) {
    event.preventDefault();
    var data = Core.normalizeApplication({
      id: editingId || undefined,
      company: $('fCompany').value,
      role: $('fRole').value,
      location: $('fLocation').value,
      link: $('fLink').value,
      deadline: $('fDeadline').value,
      stage: $('fStage').value,
      matchScore: $('fMatch').value,
      excitement: $('fExcitement').value,
      skills: $('fSkills').value,
      notes: $('fNotes').value,
      updatedAt: new Date().toISOString()
    });

    if (editingId) {
      applications = applications.map(function (app) {
        if (app.id === editingId) { data.createdAt = app.createdAt; return data; }
        return app;
      });
      toast('Application updated.');
    } else {
      applications.unshift(data);
      toast('Application added.');
    }
    saveApplications();
    $('appDialog').close();
    renderAll();
  });

  $('cancelButton').addEventListener('click', function () { $('appDialog').close(); });

  $('deleteButton').addEventListener('click', function () {
    if (!editingId) return;
    if (!window.confirm('Delete this application? This cannot be undone.')) return;
    applications = applications.filter(function (app) { return app.id !== editingId; });
    saveApplications();
    $('appDialog').close();
    renderAll();
    toast('Application deleted.');
  });

  // ---------- toolbar actions ----------

  $('addButton').addEventListener('click', function () { openForm(null); });
  $('searchInput').addEventListener('input', renderApplications);
  $('stageFilter').addEventListener('change', renderApplications);
  $('sortSelect').addEventListener('change', renderApplications);

  $('sampleButton').addEventListener('click', function () {
    if (applications.length && !window.confirm('Replace your current list with sample data?')) return;
    applications = sampleApplications();
    saveApplications();
    renderAll();
    toast('Sample data loaded. These companies are made up.');
  });

  $('clearButton').addEventListener('click', function () {
    if (!applications.length) { toast('There is nothing to clear.'); return; }
    if (!window.confirm('Delete ALL applications from this browser? Export first if you want a backup.')) return;
    applications = [];
    saveApplications();
    renderAll();
    toast('All data cleared.');
  });

  function download(filename, text, type) {
    var blob = new Blob([text], { type: type });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  $('exportJsonButton').addEventListener('click', function () {
    download('internshipos-applications.json', JSON.stringify(applications, null, 2), 'application/json');
    toast('JSON exported.');
  });

  $('exportCsvButton').addEventListener('click', function () {
    download('internshipos-applications.csv', Core.applicationsToCsv(applications), 'text/csv');
    toast('CSV exported.');
  });

  $('importButton').addEventListener('click', function () { $('importFile').click(); });

  $('importFile').addEventListener('change', function () {
    var file = $('importFile').files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var text = String(reader.result);
        var imported;
        if (file.name.toLowerCase().endsWith('.csv')) {
          imported = Core.csvToApplications(text);
        } else {
          var parsed = JSON.parse(text);
          if (!Array.isArray(parsed)) throw new Error('JSON must be a list of applications.');
          imported = parsed.map(Core.normalizeApplication);
        }
        if (!imported.length) { toast('No applications found in that file.'); return; }
        if (applications.length && !window.confirm(
          'Import ' + imported.length + ' applications? They will be added to your current list.')) return;
        applications = imported.concat(applications);
        saveApplications();
        renderAll();
        toast('Imported ' + imported.length + ' applications.');
      } catch (err) {
        toast('Could not import that file: ' + err.message);
      }
      $('importFile').value = '';
    };
    reader.readAsText(file);
  });

  // ---------- JD analyzer ----------

  $('mySkillsInput').value = localStorage.getItem(SKILLS_KEY) || '';

  $('sampleJdButton').addEventListener('click', function () {
    $('jdInput').value = SAMPLE_JD;
    if (!$('mySkillsInput').value.trim()) {
      $('mySkillsInput').value = 'HTML, CSS, JavaScript, Python, Git';
    }
  });

  $('analyzeButton').addEventListener('click', function () {
    var jd = $('jdInput').value.trim();
    var mySkills = $('mySkillsInput').value.trim();
    if (!jd) { toast('Paste a job description first.'); return; }
    if (!mySkills) { toast('Add your skills first, separated by commas.'); return; }
    localStorage.setItem(SKILLS_KEY, mySkills);

    var result = Core.analyzeJobDescription(jd, mySkills);
    var box = $('analyzerResult');
    box.hidden = false;

    if (!result.allFound.length) {
      box.innerHTML = '<h2>Result</h2><p class="muted">I could not spot any skills from my ' +
        'dictionary in that text. Try pasting the full posting, including the requirements section.</p>';
      return;
    }

    function skillList(skills, cssClass) {
      if (!skills.length) return '<p class="muted small">None</p>';
      return '<div class="skill-chips">' + skills.map(function (skill) {
        return '<span class="chip ' + cssClass + '">' + escapeHtml(skill.name) +
          ' <span class="skill-weight">x' + skill.count + '</span></span>';
      }).join('') + '</div>';
    }

    var topMissing = result.missing.slice(0, 3).map(function (s) { return s.name; }).join(', ');
    box.innerHTML =
      '<h2>Your match</h2>' +
      '<div class="match-big">' + result.matchPercent + '%</div>' +
      '<div class="meter"><div class="meter-fill" style="width:' + result.matchPercent + '%"></div></div>' +
      '<p class="muted small">Weighted by how central each skill is in the posting ' +
      '(mentions, TF-IDF style weighting, and "required" language), not just a raw count.</p>' +
      '<div class="analyzer-cols">' +
        '<div><h3>Skills you already have (' + result.matched.length + ')</h3>' + skillList(result.matched, 'have') + '</div>' +
        '<div><h3>Skills to learn (' + result.missing.length + ')</h3>' + skillList(result.missing, 'missing') + '</div>' +
      '</div>' +
      (topMissing
        ? '<p><strong>Learn these first:</strong> ' + escapeHtml(topMissing) +
          ' - they matter most in this posting.</p>'
        : '<p><strong>Nice:</strong> you already have every skill I found in this posting.</p>');
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  // ---------- tabs ----------

  Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (tab) {
    tab.addEventListener('click', function () {
      Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (t) {
        t.classList.toggle('active', t === tab);
      });
      ['dashboard', 'applications', 'board', 'analyzer'].forEach(function (view) {
        $('view-' + view).classList.toggle('active', view === tab.getAttribute('data-view'));
      });
      renderAll();
    });
  });

  // First visit: start with sample data so the dashboard is not empty,
  // but say clearly that it is sample data.
  if (!localStorage.getItem(STORAGE_KEY)) {
    applications = sampleApplications();
    saveApplications();
    setTimeout(function () {
      toast('Welcome! I loaded sample data so you can explore. Clear it from Applications.');
    }, 400);
  }

  renderAll();
})();
