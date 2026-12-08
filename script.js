js/script.js
/* ==========================================================================
   script.js - the ONE JavaScript file for the "HTTP Explained" website
   Part 1: mobile menu and phone-friendly tables (every page)
   Part 2: the self-assessment quiz (quiz.html only)
   ========================================================================== */
(function () {
  'use strict';
  // Lets the CSS know JavaScript works. Without it the menu simply stays open.
  document.documentElement.classList.add('js');

  /* ----- Mobile menu: the button opens and closes the list of links ----- */
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('main-nav');
  function setMenu(open) {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));   // tells screen readers the state
  }
  toggle.addEventListener('click', function () {
    setMenu(!nav.classList.contains('open'));
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      toggle.focus();
    }
  });

  /* ----- Tables: copy each column heading onto its cells (data-label), so that
     on phones every row can be shown as a labelled card. ARIA roles keep the
     table meaning for screen readers after CSS changes the display. ----- */
  document.querySelectorAll('table.stack').forEach(function (table) {
    var heads = table.querySelectorAll('thead th');
    table.setAttribute('role', 'table');
    table.querySelectorAll('thead, tbody').forEach(function (g) { g.setAttribute('role', 'rowgroup'); });
    table.querySelectorAll('tr').forEach(function (row) { row.setAttribute('role', 'row'); });
    heads.forEach(function (h) { h.setAttribute('role', 'columnheader'); });
    table.querySelectorAll('tbody tr').forEach(function (row) {
      Array.prototype.forEach.call(row.children, function (cell, i) {
        cell.setAttribute('data-label', heads[i].textContent);
        cell.setAttribute('role', cell.tagName === 'TH' ? 'rowheader' : 'cell');
      });
    });
  });
})();

/* ==========================================================================
   PART 2 of script.js - logic for the HTTP self-assessment quiz (quiz.html)
   IT 3203 class project (Milestone 2)

   What this file does
     1. Stores the answer key for the 10 questions.
     2. Runs a 10-minute countdown timer and records the time the user took.
     3. When the quiz is submitted (or time runs out), it grades every question,
        works out the total score and pass/fail, and shows the results.
     4. Lets the user reset / retake the quiz (clears inputs, results and timer).
   ========================================================================== */

(function () {
  'use strict';
  if (!document.getElementById('quiz-form')) { return; }   // only run on quiz.html   // catches silly mistakes such as using a variable that was never declared

  /* ---------------------------------------------------------------------
     SETTINGS
     --------------------------------------------------------------------- */
  var TIME_LIMIT_SECONDS = 10 * 60;   // 10 minutes
  var PASS_PERCENT = 70;              // 7 of 10 correct to pass
  var POINTS_PER_QUESTION = 1;

  /* ---------------------------------------------------------------------
     ANSWER KEY
     type    : 'blank' (text input), 'multi' (checkboxes), or 'single' (radio buttons)
     answer  : for 'blank' a list of accepted spellings (already lower case, no spaces);
               for 'multi' the list of ALL correct letters; for 'single' one letter
     show    : the correct answer as it is displayed to the user
     explain : one-sentence reason shown in the results
     page/pageName : link to the page of this site where the topic is explained
     --------------------------------------------------------------------- */
  var QUESTIONS = [
    { id: 'q1', type: 'blank', text: 'HTTP stands for ______ Transfer Protocol.',
      answer: ['hypertext'], show: 'HyperText',
      explain: 'HTTP is short for HyperText Transfer Protocol, the rules browsers and servers use to exchange web pages.',
      page: 'how-http-works.html#client-server', pageName: 'How HTTP Works' },

    { id: 'q2', type: 'blank', text: 'HTTP is called ______ because each transaction is independent and the server doesn\'t remember the user across requests by default.',
      answer: ['stateless'], show: 'stateless',
      explain: 'Every request stands alone, so the server keeps no memory of you between requests unless cookies are used.',
      page: 'security-cookies.html#stateless', pageName: 'Security & Cookies' },

    { id: 'q3', type: 'multi', text: 'Which of the following are features of HTTP/3?',
      answer: ['A', 'C', 'D'], show: 'A, C and D',
      explain: 'HTTP/3 runs on QUIC over UDP, migrates connections with Connection IDs, and requires TLS 1.3. Choice B describes HTTP/2, and E is false because unencrypted HTTP/3 does not exist.',
      page: 'evolution.html#http3', pageName: 'Evolution' },

    { id: 'q4', type: 'single', text: 'In the restaurant analogy, what does the waiter represent?',
      answer: 'B', show: 'B',
      explain: 'The waiter carries your order to the kitchen and brings the food back, just as the HTTP protocol / API carries requests and responses.',
      page: 'how-http-works.html#analogy', pageName: 'How HTTP Works' },

    { id: 'q5', type: 'single', text: 'Which part of an HTTP request is optional and carries data such as form submissions or JSON?',
      answer: 'C', show: 'C',
      explain: 'The request body is the optional payload; the request line and headers are always present.',
      page: 'how-http-works.html#request', pageName: 'How HTTP Works' },

    { id: 'q6', type: 'single', text: 'Which HTTP method is described as safe and idempotent, and doesn\'t alter server state?',
      answer: 'D', show: 'D',
      explain: 'GET only reads data, so it is safe, and repeating it gives the same result.',
      page: 'methods-status-codes.html#methods', pageName: 'Methods & Status Codes' },

    { id: 'q7', type: 'single', text: 'The new QUERY method combines GET semantics with which POST capability?',
      answer: 'B', show: 'B',
      explain: 'QUERY keeps GET\'s meaning (safe and idempotent) but can carry a body, such as JSON, like POST.',
      page: 'methods-status-codes.html#query', pageName: 'Methods & Status Codes' },

    { id: 'q8', type: 'single', text: 'Which status code family indicates a client error, such as a missing item?',
      answer: 'C', show: 'C',
      explain: '4xx codes mean the client made a bad request, for example 404 Not Found.',
      page: 'methods-status-codes.html#status-families', pageName: 'Methods & Status Codes' },

    { id: 'q9', type: 'single', text: 'What is the default port for HTTPS?',
      answer: 'C', show: 'C',
      explain: 'HTTPS normally runs on port 443 (plain HTTP uses port 80).',
      page: 'security-cookies.html#https', pageName: 'Security & Cookies' },

    { id: 'q10', type: 'single', text: 'Which problem in HTTP/2 occurs when one lost TCP packet halts all streams?',
      answer: 'B', show: 'B',
      explain: 'Head-of-line blocking comes from TCP\'s strict packet ordering: one lost packet holds up every stream behind it.',
      page: 'evolution.html#hol', pageName: 'Evolution' }
  ];

  /* ---------------------------------------------------------------------
     PAGE ELEMENTS (looked up once)
     --------------------------------------------------------------------- */
  var form        = document.getElementById('quiz-form');
  var resultsBox  = document.getElementById('results');
  var timeLeftEl  = document.getElementById('time-left');
  var timerLabel  = document.getElementById('timer-label');
  var timerBar    = document.getElementById('timer-bar');
  var timerFill   = document.getElementById('timer-fill');
  var submitBtn   = document.getElementById('submit-btn');
  var resetBtn    = document.getElementById('reset-btn');

  var startTime = 0;        // when the current attempt began (milliseconds)
  var timerId = null;       // id of the 1-second interval so we can stop it
  var submitted = false;    // true once the quiz has been graded

  /* ---------------------------------------------------------------------
     SMALL HELPERS
     --------------------------------------------------------------------- */

  // Turns 75 into "1:15" for the countdown display.
  function formatClock(totalSeconds) {
    var m = Math.floor(totalSeconds / 60);
    var s = totalSeconds % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  // Turns 75 into "1 min 15 sec" for the results.
  function formatSpent(totalSeconds) {
    var m = Math.floor(totalSeconds / 60);
    var s = totalSeconds % 60;
    return (m > 0 ? m + ' min ' : '') + s + ' sec';
  }

  // Lower-cases and removes spaces/hyphens so "Hyper Text", " hypertext " and "HyperText" all match.
  function normalize(text) {
    return text.trim().toLowerCase().replace(/[\s\-]+/g, '');
  }

  // Escapes characters like < and & before putting text into innerHTML (what the user typed is untrusted).
  function escapeHtml(text) {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
               .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Finds the visible text of the answer choice with this letter in this question, e.g. ("q4","B").
  function optionText(questionId, letter) {
    var input = form.querySelector('input[name="' + questionId + '"][value="' + letter + '"]');
    return input ? input.parentNode.textContent.replace(/\s+/g, ' ').trim() : letter;
  }

  /* ---------------------------------------------------------------------
     TIMER
     We compare against Date.now() instead of counting ticks, so the time stays
     accurate even if the browser slows the timer in a background tab.
     --------------------------------------------------------------------- */
  function elapsedSeconds() {
    return Math.min(TIME_LIMIT_SECONDS, Math.round((Date.now() - startTime) / 1000));
  }

  function updateTimer() {
    var left = TIME_LIMIT_SECONDS - elapsedSeconds();
    timeLeftEl.textContent = formatClock(left);
    timerFill.style.width = (left / TIME_LIMIT_SECONDS * 100) + '%';
    // Turn the timer red for the last minute
    timerBar.classList.toggle('timer-low', left <= 60);
    if (left <= 0) {
      gradeQuiz(true);              // time is up: grade whatever has been answered
    }
  }

  function startTimer() {
    startTime = Date.now();
    clearInterval(timerId);
    timerLabel.textContent = 'Time left';
    updateTimer();
    timerId = setInterval(updateTimer, 1000);
  }

  /* ---------------------------------------------------------------------
     GRADING ONE QUESTION
     Reads what the user entered and returns an object describing the outcome.
     --------------------------------------------------------------------- */
  function gradeQuestion(q) {
    var userText = '';       // the answer as it will be displayed
    var correct = false;
    var answered = false;

    if (q.type === 'blank') {
      // Look the input up by its name. (form.elements[q.id] would be wrong here because the
      // <fieldset> around each question has the same id as the input's name.)
      var typed = form.querySelector('input[name="' + q.id + '"]').value;
      answered = typed.trim() !== '';
      userText = answered ? typed.trim() : '';
      correct = q.answer.indexOf(normalize(typed)) !== -1;

    } else if (q.type === 'multi') {
      // Collect every checked box for this question
      var boxes = form.querySelectorAll('input[name="' + q.id + '"]:checked');
      var picked = [];
      for (var i = 0; i < boxes.length; i++) { picked.push(boxes[i].value); }
      answered = picked.length > 0;
      userText = picked.map(function (letter) { return optionText(q.id, letter); }).join('; ');
      // Correct only if the picked set equals the answer set exactly
      correct = picked.length === q.answer.length &&
                q.answer.every(function (letter) { return picked.indexOf(letter) !== -1; });

    } else {   // 'single': radio buttons
      var chosen = form.querySelector('input[name="' + q.id + '"]:checked');
      answered = chosen !== null;
      userText = answered ? optionText(q.id, chosen.value) : '';
      correct = answered && chosen.value === q.answer;
    }

    // What to display as the correct answer
    var correctText;
    if (q.type === 'blank') {
      correctText = q.show;
    } else if (q.type === 'multi') {
      correctText = q.answer.map(function (letter) { return optionText(q.id, letter); }).join('; ');
    } else {
      correctText = optionText(q.id, q.answer);
    }

    return { q: q, answered: answered, correct: correct,
             points: correct ? POINTS_PER_QUESTION : 0,
             userText: userText, correctText: correctText };
  }

  /* ---------------------------------------------------------------------
     MARKING THE FORM
     After grading, color each question green or red and highlight the choices.
     --------------------------------------------------------------------- */
  function markQuestion(result) {
    var q = result.q;
    var box = document.getElementById(q.id);
    var note = box.querySelector('.feedback');

    box.classList.add(result.correct ? 'is-correct' : 'is-incorrect');
    note.hidden = false;
    note.className = 'feedback ' + (result.correct ? 'feedback-correct' : 'feedback-incorrect');
    note.textContent = (result.correct ? 'Correct' : (result.answered ? 'Incorrect' : 'Not answered')) +
                       ' (' + result.points + '/' + POINTS_PER_QUESTION + ')';

    if (q.type !== 'blank') {
      var inputs = box.querySelectorAll('input');
      for (var i = 0; i < inputs.length; i++) {
        var label = inputs[i].parentNode;
        var isRightChoice = (q.type === 'multi') ? q.answer.indexOf(inputs[i].value) !== -1
                                                 : q.answer === inputs[i].value;
        if (isRightChoice) {
          label.classList.add('opt-correct');          // always show the right choices in green
        } else if (inputs[i].checked) {
          label.classList.add('opt-wrong');            // a wrong choice the user picked, in red
        }
      }
    }
    box.disabled = true;     // a disabled fieldset locks every control inside it
  }

  /* ---------------------------------------------------------------------
     BUILDING THE RESULTS PANEL
     --------------------------------------------------------------------- */
  function showResults(results, score, total, percent, passed, secondsSpent, timedOut) {
    var html = '';
    html += '<h2 class="results-title">Your results</h2>';
    if (timedOut) {
      html += '<p class="results-note">Time ran out, so the quiz was submitted automatically.</p>';
    }

    // Summary cards: pass/fail, score, time
    html += '<div class="summary-grid">';
    html += '  <div class="summary-card ' + (passed ? 'sum-pass' : 'sum-fail') + '">' +
            '<span class="sum-label">Result</span>' +
            '<span class="sum-value">' + (passed ? 'PASS' : 'FAIL') + '</span>' +
            '<span class="sum-sub">Passing score is ' + PASS_PERCENT + '%</span></div>';
    html += '  <div class="summary-card ' + (passed ? 'sum-pass' : 'sum-fail') + '">' +
            '<span class="sum-label">Total score</span>' +
            '<span class="sum-value">' + score + ' / ' + total + '</span>' +
            '<span class="sum-sub">' + percent + '%</span></div>';
    html += '  <div class="summary-card sum-time">' +
            '<span class="sum-label">Time spent</span>' +
            '<span class="sum-value">' + formatSpent(secondsSpent) + '</span>' +
            '<span class="sum-sub">of ' + formatSpent(TIME_LIMIT_SECONDS) + ' allowed</span></div>';
    html += '</div>';

    // One block per question: score, result, your answer, correct answer, explanation
    html += '<h3>Question-by-question</h3><ol class="result-list">';
    results.forEach(function (r, index) {
      var cls = r.correct ? 'res-correct' : 'res-incorrect';
      var label = r.correct ? 'Correct' : (r.answered ? 'Incorrect' : 'Not answered');
      html += '<li class="result-item ' + cls + '">';
      html +=   '<div class="result-head"><span class="result-badge">' + label + '</span>' +
                '<span class="result-points">' + r.points + ' / ' + POINTS_PER_QUESTION + ' point</span></div>';
      html +=   '<p class="result-q"><strong>Question ' + (index + 1) + ':</strong> ' + escapeHtml(r.q.text) + '</p>';
      html +=   '<p><span class="result-key">Your answer:</span> ' +
                (r.answered ? escapeHtml(r.userText) : '<em>(no answer)</em>') + '</p>';
      html +=   '<p><span class="result-key">Correct answer:</span> ' + escapeHtml(r.correctText) + '</p>';
      html +=   '<p class="result-why">' + escapeHtml(r.q.explain) + ' ' +
                '<a href="' + r.q.page + '">Review: ' + escapeHtml(r.q.pageName) + '</a></p>';
      html += '</li>';
    });
    html += '</ol>';

    html += '<button type="button" class="btn btn-primary" id="retake-btn">Retake Quiz</button>';

    resultsBox.innerHTML = html;
    resultsBox.className = 'results ' + (passed ? 'results-pass' : 'results-fail');
    resultsBox.hidden = false;
    document.getElementById('retake-btn').addEventListener('click', resetQuiz);
  }

  /* ---------------------------------------------------------------------
     GRADE THE WHOLE QUIZ
     Called when the user clicks Submit, or by the timer when time runs out.
     --------------------------------------------------------------------- */
  function gradeQuiz(timedOut) {
    if (submitted) { return; }          // never grade twice
    submitted = true;
    clearInterval(timerId);             // stop the clock

    var seconds = elapsedSeconds();     // time the user actually spent
    timerLabel.textContent = 'Time spent';          // the clock now shows how long it took
    timeLeftEl.textContent = formatClock(seconds);

    var results = QUESTIONS.map(gradeQuestion);
    var score = 0;
    results.forEach(function (r) { score += r.points; });
    var total = QUESTIONS.length * POINTS_PER_QUESTION;
    var percent = Math.round(score / total * 100);
    var passed = percent >= PASS_PERCENT;

    results.forEach(markQuestion);
    submitBtn.disabled = true;
    showResults(results, score, total, percent, passed, seconds, timedOut);

    // Bring the results into view and move keyboard focus to them
    resultsBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
    resultsBox.focus({ preventScroll: true });
  }

  /* ---------------------------------------------------------------------
     RESET / RETAKE
     Clears every input, every result and every color, then restarts the timer.
     --------------------------------------------------------------------- */
  function resetQuiz() {
    form.reset();                       // clears text boxes, checkboxes and radio buttons

    // Remove the green/red marking and unlock each question
    var questions = form.querySelectorAll('.question');
    for (var i = 0; i < questions.length; i++) {
      questions[i].disabled = false;
      questions[i].classList.remove('is-correct', 'is-incorrect');
      var note = questions[i].querySelector('.feedback');
      note.hidden = true;
      note.textContent = '';
    }
    var labels = form.querySelectorAll('.option');
    for (var j = 0; j < labels.length; j++) {
      labels[j].classList.remove('opt-correct', 'opt-wrong');
    }

    // Empty and hide the results panel
    resultsBox.innerHTML = '';
    resultsBox.hidden = true;
    resultsBox.className = 'results';

    submitted = false;
    submitBtn.disabled = false;
    startTimer();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------------------------------------------------------------------
     WIRING IT ALL UP
     --------------------------------------------------------------------- */
  form.addEventListener('submit', function (event) {
    event.preventDefault();             // stop the browser from reloading the page
    gradeQuiz(false);
  });
  resetBtn.addEventListener('click', resetQuiz);

  startTimer();                         // the clock starts when the page loads
})();
