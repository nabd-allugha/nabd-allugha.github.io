/* حسابي: تقدم الطالب محفوظ على جهازه (localStorage) */
(function () {
  var KEY = 'nabd:progress';

  function blank() { return { v: 1, lessons: {}, quizzes: {}, games: {}, certs: [], assess: {} }; }

  function read() {
    try {
      var s = localStorage.getItem(KEY);
      var o = s ? JSON.parse(s) : null;
      if (!o || typeof o !== 'object') return blank();
      o.lessons = o.lessons || {};
      o.quizzes = o.quizzes || {};
      o.games = o.games || {};
      o.certs = o.certs || [];
      o.assess = o.assess || {};
      return o;
    } catch (e) { return blank(); }
  }

  function write(o) {
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {}
  }

  var API = {
    get: read,
    isEmpty: function (o) {
      o = o || read();
      return !Object.keys(o.lessons).length && !Object.keys(o.quizzes).length &&
        !Object.keys(o.games).length && !o.certs.length;
    },
    lessonDone: function (grade, index, date) {
      var o = read(), k = grade + ':' + index;
      if (!o.lessons[k]) { o.lessons[k] = date || Date.now(); write(o); }
    },
    quiz: function (r) {
      if (!r || !r.key) return;
      var o = read();
      var prev = o.quizzes[r.key];
      o.quizzes[r.key] = {
        key: r.key, kind: r.kind || 'lesson', grade: r.grade || '', gradeLabel: r.gradeLabel || '',
        lesson: r.lesson || '', unit: r.unit || '', index: r.index,
        pct: r.pct || 0, right: r.right || 0, total: r.total || 0,
        best: prev ? Math.max(prev.best || 0, r.pct || 0) : (r.pct || 0),
        tries: prev ? (prev.tries || 1) + 1 : 1, date: r.date || Date.now()
      };
      if (r.kind !== 'unit' && r.index != null) {
        var lk = (r.grade || '') + ':' + r.index;
        if (!o.lessons[lk]) o.lessons[lk] = r.date || Date.now();
      }
      write(o);
    },
    game: function (r) {
      if (!r || !r.key) return;
      var o = read();
      var g = o.games[r.key] || { plays: 0, best: 0 };
      g.plays = (g.plays || 0) + 1;
      g.best = Math.max(g.best || 0, r.score || 0);
      g.last = r.score || 0;
      g.good = r.good || 0;
      g.total = r.total || 0;
      g.title = r.title || 'لعبة';
      g.grade = r.grade || g.grade || '';
      g.lesson = r.lesson || g.lesson || '';
      g.date = r.date || Date.now();
      o.games[r.key] = g;
      write(o);
    },
    cert: function (r) {
      if (!r) return;
      var o = read();
      var k = (r.kind || 'lesson') + '|' + (r.grade || '') + '|' + (r.lesson || '') + '|' + (r.unit || '');
      var kept = [];
      var found = false;
      for (var i = 0; i < o.certs.length; i++) {
        var c = o.certs[i];
        if (c.k === k) {
          found = true;
          if ((r.pct || 0) >= (c.pct || 0)) { r.k = k; r.best = true; kept.push(r); }
          else kept.push(c);
        } else kept.push(c);
      }
      if (!found) { r.k = k; kept.unshift(r); }
      o.certs = kept.slice(0, 60);
      write(o);
    },
    assess: function (r) {
      if (!r || !r.key) return;
      var o = read();
      o.assess[r.key] = { state: r.state || '', date: r.date || Date.now() };
      write(o);
    },
    assessed: function (key) {
      var o = read();
      return (o.assess && o.assess[key]) ? o.assess[key].state : '';
    },
    reset: function () { try { localStorage.removeItem(KEY); } catch (e) {} }
  };

  window.NABD_PROGRESS = API;
})();
