(function () {
  /* شريط «نسخة جديدة» اللي التطبيق بيحقنه: (١) نعلّمه إنه اتشاف عشان الحقن مايحصلش تاني،
     (٢) ونشيله فورًا لو ظهر قبل كده — الصفحات القديمة المدفونة مش فيها CSS الإخفاء. */
  function killUpdateBar() {
    try {
      var bad = document.querySelectorAll('#nabdUpd,[id*="nabdUpd"],[data-update-bar],[id*="updBar"],[id*="upd-bar"],[class*="updBar"],[class*="upd-bar"],[id*="updateBar"],[class*="updateBar"],[id*="update-bar"],[class*="update-bar"]');
      for (var i = 0; i < bad.length; i++) { if (bad[i] && bad[i].parentNode) bad[i].parentNode.removeChild(bad[i]); }
    } catch (e) {}
  }
  try { if (window.NabdApp && window.NabdApp.dismissUpdate) window.NabdApp.dismissUpdate(); } catch (e) {}
  killUpdateBar();
  try {
    new MutationObserver(killUpdateBar).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}

  var D = window.NABD;
  var app = document.getElementById('app');

  /* الدرس «فيه محتوى» سواء المحتوى محمّل (content) أو لسه في ملف صفه (c) */
  function hasContent(l) { return !!(l && (l.content || l.c)); }
  function gradeFull(g) {
    if (!g || !g.units) return true;
    for (var i = 0; i < g.units.length; i++) {
      var ls = g.units[i].lessons || [];
      for (var j = 0; j < ls.length; j++) if (ls[j].c) return false;
    }
    return true;
  }
  var GLOAD = {};
  function loadGrade(gid, cb) {
    var g = byId(D.grades, gid);
    if (!g || gradeFull(g) || g.__noload) { cb(); return; }
    if (GLOAD[gid]) { GLOAD[gid].push(cb); return; }
    GLOAD[gid] = [cb];
    var el = document.createElement('script');
    el.src = '/assets/d/' + gid + '.min.js' + (window.NABD_DV ? '?v=' + window.NABD_DV : '');
    el.defer = true;
    el.onload = el.onerror = function () {
      var full = (window.NABD_G || {})[gid];
      if (full) {
        for (var k = 0; k < D.grades.length; k++) if (D.grades[k].id === gid) D.grades[k] = full;
      } else {
        g.__noload = 1;
      }
      var q = GLOAD[gid] || [];
      GLOAD[gid] = null;
      for (var i = 0; i < q.length; i++) { try { q[i](); } catch (e) {} }
    };
    document.head.appendChild(el);
  }
  /* شريحة الدرس: صفحة الدرس بتحمّل درسها بس (٥٦ كيلو في المتوسط) بدل ملف الصف كله (٥١١–٧٧٨) */
  var LLOAD = {};
  function lessonAt(gid, idx) {
    var g = byId(D.grades, gid);
    if (!g) return null;
    var x = flatLessons(g)[+idx];
    return x ? x.l : null;
  }
  function lessonReady(gid, idx) {
    var l = lessonAt(gid, idx);
    if (!l) return true;
    if (!l.c) return true;          /* الدرس أصلاً ملهوش محتوى */
    return !!l.content;
  }
  function loadLesson(gid, idx, cb) {
    var key = gid + ':' + idx;
    if (lessonReady(gid, idx)) { cb(); return; }
    if (LLOAD[key]) { LLOAD[key].push(cb); return; }
    LLOAD[key] = [cb];
    var el = document.createElement('script');
    el.src = '/assets/d/' + gid + '-' + idx + '.min.js' + (window.NABD_DV ? '?v=' + window.NABD_DV : '');
    el.defer = true;
    el.onload = el.onerror = function () {
      var pack = (window.NABD_L || {})[key];
      if (pack && pack.l) {
        var g = byId(D.grades, gid);
        if (g) {
          var n = 0, done = false;
          for (var i = 0; i < g.units.length && !done; i++) {
            var us = g.units[i].lessons || [];
            for (var j = 0; j < us.length; j++) {
              if (n === +idx) { us[j] = pack.l; done = true; break; }
              n++;
            }
          }
        }
      }
      var q = LLOAD[key] || [];
      LLOAD[key] = null;
      for (var k = 0; k < q.length; k++) { try { q[k](); } catch (e) {} }
    };
    document.head.appendChild(el);
  }

  var AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

  function ar(n) {
    return String(n).replace(/\d/g, function (d) { return AR_DIGITS[+d]; });
  }
  var COUNT_FORMS = {
    game: ['لعبة واحدة', 'لعبتان', 'ألعاب', 'لعبة'],
    lesson: ['درس واحد', 'درسان', 'دروس', 'درس'],
    question: ['سؤال واحد', 'سؤالان', 'أسئلة', 'سؤال'],
    unit: ['وحدة واحدة', 'وحدتان', 'وحدات', 'وحدة'],
    cert: ['شهادة واحدة', 'شهادتان', 'شهادات', 'شهادة'],
    point: ['نقطة واحدة', 'نقطتان', 'نقاط', 'نقطة'],
    page: ['صفحة واحدة', 'صفحتان', 'صفحات', 'صفحة'],
    second: ['ثانية واحدة', 'ثانيتان', 'ثوانٍ', 'ثانية'],
    pound: ['جنيه واحد', 'جنيهان', 'جنيهات', 'جنيه']
  };
  function arCount(n, kind) {
    n = Number(n) || 0;
    if (!n) return '';
    var f = COUNT_FORMS[kind] || COUNT_FORMS.game;
    if (n === 1) return f[0];
    if (n === 2) return f[1];
    if (n <= 10) return ar(n) + ' ' + f[2];
    return ar(n) + ' ' + f[3];
  }
  function stripOpenTag(t) {
    return String(t == null ? '' : t)
      .replace(/^\s*\*\*\s*إجابة\s+مفتوحة\s*\.?\s*\*\*\s*/,'')
      .replace(/^\s*إجابة\s+مفتوحة\s*[\.:،]?\s*/,'');
  }

  /* نصّ عنوان العمود من غير تلوين ولا وسوم — بيتحطّ على كل خانة عشان الموبايل يعرض «عنوان: قيمة» */
  function lblOf(x) { return String(x == null ? '' : x).replace(/##/g, '').replace(/<[^>]*>/g, '').trim(); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  var ICONS = {
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="m8.3 10.8 7.4-4.3M8.3 13.2l7.4 4.3"/></svg>',
    medal: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9.5" r="5.2"/><path d="m8.6 14.2-1.1 6 4.5-2.3 4.5 2.3-1.1-6"/></svg>',
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5C7 3.5 3.5 7 3.5 11.6c0 2.3 1.2 4.4 3.1 5.7L6 21l3.3-1.5c.85.2 1.75.3 2.7.3 5 0 8.5-3.5 8.5-8.1S17 3.5 12 3.5Z"/><path transform="translate(6.25,5.5) scale(0.5)" d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>',
  tg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 4 3.5 10.8l4.6 1.6L10 19l3-3.4 4.4 2z"/><path d="m8.1 12.4 8.2-5.6-6 7.4"/></svg>',
    yt: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="4"/><path d="M10.4 9.4 14.6 12l-4.2 2.6z" style="fill:currentColor;stroke:none"/></svg>',
    fb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 8.5H17V5h-2.5A3.5 3.5 0 0 0 11 8.5V11H8.5v3.5H11V21h3.5v-6.5H17L17.5 11h-3V9a.5.5 0 0 1 .5-.5z"/></svg>',
    waCh: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9a2 2 0 0 1 2-2h1l1-2h8l1 2h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3"/></svg>',
    group: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="9" r="3"/><path d="M3 20c0-3 2.7-5 6-5s6 2 6 5"/><circle cx="17" cy="10" r="2.4"/><path d="M15.6 15.3c2.6.2 4.4 1.9 4.4 4.7"/></svg>',
    book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2z"/><path d="M18 8h1v12h-1"/></svg>',
    pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L20 8l-4-4L4 16z"/><path d="m14 6 4 4"/></svg>',
    read: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h7v14H4zM13 6h7v14h-7z"/><path d="M7 10h1M16 10h1"/></svg>',
    bell: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 20a2 2 0 0 0 4 0"/></svg>',
    install: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v10m0 0 4-4m-4 4-4-4M5 18v1a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-1"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
    game: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="7" width="19" height="10" rx="5"/><path d="M7 12h4M9 10v4"/><circle cx="16" cy="11" r=".8"/><circle cx="18" cy="13.6" r=".8"/></svg>',
    pdf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 13h4M10 17h4"/></svg>',
    openbook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.4C10.2 5.1 7.8 4.5 5 4.5v13.4c2.8 0 5.2.6 7 1.9 1.8-1.3 4.2-1.9 7-1.9V4.5c-2.8 0-5.2.6-7 1.9Z"/><path d="M12 6.4v13.4"/></svg>',
    rate: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 4 2.5 5.1 5.5.8-4 3.9 1 5.5-5-2.7-5 2.7 1-5.5-4-3.9 5.5-.8z"/></svg>',
    cast: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.9 3.4a5.9 5.9 0 0 1 5 5.4"/><path d="M9.9 4.3a7.2 7.2 0 0 0-5.1 12.2L3.6 20.6l4.3-1.1a7.2 7.2 0 1 0 2-15.2z" style="fill:#203864"/><path d="M7.4 9.3c0 2.9 2.4 5.3 5.3 5.3"/></svg>'
  };

  function unitCount(u) { return u.lessons.length; }
  function gradeLessons(g) {
    var n = 0;
    g.units.forEach(function (u) { n += unitCount(u); });
    return n;
  }

  function tag(text, kind) {
    return '<span class="tag' + (kind ? ' tag-' + kind : '') + '">' + esc(text) + '</span>';
  }

  /* ---------------- home ---------------- */

  function home() {
    var gradeCards = D.grades.map(function (g, i) {
      return '<a class="grade-card tap" href="#/grade/' + g.id + '">' +
        '<span class="num">' + ar(i + 1) + '</span>' +
        '<span class="gtext"><strong>' + esc(g.label) + '</strong>' +
        '<span>' + esc(g.stage) + ' · ' + arCount(g.units.length,'unit') + ' · ' + arCount(gradeLessons(g),'lesson') +
          gradeAvail(g) + '</span></span>' +
        '<span class="arrow" aria-hidden="true">‹</span></a>';
    }).join('');

    return '<div class="view">' +
      '<section class="hero">' +
        '<span class="eyebrow">نبض اللغة العربية</span>' +
        '<h1>الأستاذ تميم عبدالتواب</h1>' +
        '<p class="lead">شرح النحو والصرف وقراءة النصوص، على منهج وزارة التربية والتعليم — من رابعة ابتدائي لتالتة إعدادي.</p>' +
        '<div class="cta">' +
          (BOOKING_OPEN
            ? '<a class="btn" href="#/book">' + ICONS.wa + ' احجز على واتساب</a>'
            : '<a class="btn" href="' + D.links.whatsapp.url + '" rel="noopener">' + ICONS.wa + ' تواصل على واتساب</a>') +
          '<a class="btn btn-ghost" href="' + D.links.telegram.url + '" rel="noopener">' + ICONS.tg + ' قناة التليجرام</a>' +
        '</div>' +
      '</section>' +

      '<section class="section">' + lessonInfoCard(true) + '</section>' +

      (isStandalone() ? '' : '<section class="section" id="installCard">' +
        '<div class="card install">' +
          '<span class="iicon iicon-brand"><img src="/icons/icon-192.png" alt="" width="40" height="40" decoding="async"></span>' +
          '<div class="itext"><h3>ثبّت التطبيق على موبايلك</h3><p>الموقع بيشتغل كتطبيق: أيقونة على الشاشة الرئيسية، ويفتح من غير إنترنت بعد أول مرة.</p></div>' +
          '<button class="btn btn-navy btn-sm" id="installBtn2" type="button">تثبيت</button>' +
        '</div>' +
        '<div class="card installhelp" id="installHelp" hidden></div>' +
        '<details class="howto"><summary>إزاي أثبّته لو زرار التثبيت مش ظاهر؟</summary>' +
          '<ul><li><b>أندرويد (كروم):</b> من قائمة المتصفح ⋮ اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</li>' +
          '<li><b>آيفون (سفاري):</b> زرار المشاركة ⤴️ ثم «إضافة إلى الشاشة الرئيسية».</li></ul>' +
        '</details>' +
      '</section>') +

      '<section class="section">' +
        '<details class="acc home-acc" open>' +
        '<summary class="section-head"><h2>إيه اللي هتلاقيه هنا</h2><span class="acc-ic" aria-hidden="true"></span></summary>' +
        '<div class="grid grid-2">' +
          '<div class="card feature"><span class="ficon">' + ICONS.read + '</span><div><h3>شرح على ترتيب كتاب الوزارة</h3><p>الشرح والقواعد النحوية والإملائية للدروس المنشورة، بترتيب وحدات كتاب الوزارة ٢٠٢٦/٢٠٢٧. والشرح بينزل صفًا صفًا.</p></div></div>' +
          '<div class="card feature"><span class="ficon">' + ICONS.pen + '</span><div><h3>تدريبات تفاعلية على الدروس المنشورة</h3><p>أسئلة بتصحيح فوري، وسبب للإجابة، ومصدر كل سؤال وصفحته في الكتاب، ودرجة تعيدها زي ما تحب.</p></div></div>' +
          '<div class="card feature"><span class="ficon">' + ICONS.game + '</span><div><h3>ألعاب من محتوى الدرس</h3><p>من ٤ لـ٥ ألعاب على كل درس منشور: توصيل، وذاكرة، وترتيب، وتصنيف، وتحدي سرعة، وتكوين كلمة.</p></div></div>' +
          '<div class="card feature"><span class="ficon">' + ICONS.book + '</span><div><h3>مذكرة وشهادة</h3><p>مذكرة القواعد النحوية والإملائية لخامسة ابتدائي بـ٧٠ جنيه، وشهادة تقدير بعد كل تدريب.</p></div></div>' +
        '</div>' +
        '</details>' +
      '</section>' +

      '<section class="section" id="homeSearchSec">' +
        '<form class="card hsearch" id="homeSearch" role="search" onsubmit="return false">' +
          '<label class="hsearch-l" for="homeSearchInput">ابحث عن درس أو كلمة</label>' +
          '<div class="hsearch-row">' +
            '<input id="homeSearchInput" class="hsearch-in" type="text" inputmode="search" autocomplete="off" enterkeyhint="search" placeholder="ابحث عن درس أو كلمة" aria-label="ابحث عن درس أو كلمة">' +
            '<button type="button" class="hsearch-x" data-hclear aria-label="مسح البحث" hidden>&times;</button>' +
          '</div>' +
          '<div id="homeSearchResults" class="hres" hidden></div>' +
        '</form>' +
      '</section>' +
      '<section class="section">' +
        '<div class="section-head"><h2>اختار صفك</h2><span class="hint">٦ صفوف</span></div>' +
        '<div class="grid grid-2">' + gradeCards + '</div>' +
      '</section>' +
      teacherWordCard() +


      '<section class="section" data-home-banner>' + homeBooklets() + '</section>' +
    '</div>';
  }

  /* ---------------- grades ---------------- */

  function gradesView() {
    var cards = D.grades.map(function (g, i) {
      return '<a class="grade-card tap" href="#/grade/' + g.id + '">' +
        '<span class="num">' + ar(i + 1) + '</span>' +
        '<span class="gtext"><strong>' + esc(g.label) + '</strong>' +
        '<span>' + esc(g.stage) + ' · ' + arCount(g.units.length,'unit') + ' · ' + arCount(gradeLessons(g),'lesson') +
          gradeAvail(g) + '</span></span>' +
        '<span class="arrow" aria-hidden="true">‹</span></a>';
    }).join('');
    return '<div class="view">' +
      '<p class="crumbs"><a href="#/">الرئيسية</a> / الصفوف</p>' +
      '<h1 class="page-title">الصفوف</h1>' +
      '<p class="page-sub">من رابعة ابتدائي لتالتة إعدادي — كل صف بوحدات كتاب الوزارة.</p>' +
      '<div class="grid grid-2">' + cards + '</div>' +
    '</div>';
  }

  function pageHTML(p) {
    var t = String(p || '').trim();
    if (!t) return '';
    var m = t.match(/^ص\s*(.*)$/);
    if (!m) return esc(t);
    return 'ص<bdi dir="ltr">' + esc(m[1].trim()) + '</bdi>';
  }

  function quizCount(gid, i) {
    /* الأعداد بقت جاهزة في النواة (NABD_QC) — البنك نفسه بيتحمّل شريحة شريحة */
    var cnt = window.NABD_QC || {};
    if (gid === 'p6') {
      var m = (window.location.hash || '').match(/^#\/grade\/p6\/tests\/(\d+)(?:\/|$)/) ||
              (window.location.pathname || '').match(/\/p6\/tests\/(\d+)\/?(?:$|\?)/);
      if (m && Number(m[1]) === Number(i)) {
        var t = cnt['p6:test:' + i];
        if (t) return t;
      }
    }
    return cnt[gid + ':' + i] || 0;
  }

  function readyLessons(g) {
    var n = 0;
    flatLessons(g).forEach(function (x) { if (hasContent(x.l)) n++; });
    return n;
  }

  function gradeAvail(g) {
    var total = gradeLessons(g), ready = readyLessons(g);
    if (!ready) return ' · الشرح قريب';
    if (ready === total) return ' · كل الدروس بشرح وتدريب';
    return ' · شرح ' + ar(ready) + ' من ' + ar(total) + ' دروس';
  }

  function lessonRow(l, idx, gid) {
    var meta = [];
    if (l.author) meta.push(esc(l.author));
    var tags = '';
    if (l.grammar) tags += tag('نحو: ' + l.grammar, 'nahw');
    if (l.spelling) tags += tag('إملاء: ' + l.spelling, 'imla');
    if (l.speaking) tags += tag('تحدث: ' + l.speaking, 'talk');
    if (l.writing) tags += tag('كتابة: ' + l.writing, 'write');
    var has = hasContent(l);

    var qn = has ? quizCount(gid, idx) : 0;
    var stat = has
      ? '<span class="lstat ready">' + (qn ? 'شرح + تدريب' : 'شرح') + '</span>'
      : '<span class="lstat soon">قريب</span>';
    var inner = '<span class="lnum">' + ar(idx + 1) + '</span>' +
      '<div class="ltitle"><strong>' + esc(l.title) + '</strong>' +
        (meta.length ? '<span class="lauthor">' + meta.join(' · ') + '</span>' : '') +
        (has ? '<span class="lgo">شرح الدرس ›</span>' : '') + '</div>' +
      '<span class="lbadges">' + stat + '<span class="ltype">' + esc(l.type) + '</span></span>';

    return '<li class="lesson' + (has ? ' has-body' : ' soon') + '">' +
      (has ? '<a class="lesson-head tap" href="#/lesson/' + gid + '/' + idx + '">' + inner + '</a>'
           : '<div class="lesson-head">' + inner + '</div>') +
      (tags ? '<div class="ltags">' + tags + '</div>' : '') +
      '</li>';
  }

  function flatLessons(g) {
    var out = [];
    g.units.forEach(function (u) {
      u.lessons.forEach(function (l) { if (l.hidden) return; out.push({ l: l, unit: u }); });
    });
    return out;
  }


  function studentName() {
    try { return localStorage.getItem('nabd:student') || ''; } catch (e) { return ''; }
  }

  /* اسم الشهادة: زي ما الطالب كتبه بالظبط، ولو أكتر من تلات كلمات يتقصّ لأول تلاتة.
     الأسماء المركّبة بتتحسب كلمة واحدة: عبدالله · عبد الرحمن · أبو بكر · أم كلثوم.
     «بن» و«ابن» كلمة مستقلة. */
  function certName() {
    var n = studentName().replace(/\s+/g, ' ').trim();
    if (!n) return 'الطالب';
    var w = n.split(' ');
    var comp = { 'عبد': 1, 'أبو': 1, 'ابو': 1, 'أَم': 1, 'أم': 1, 'ام': 1 };
    var units = [], i = 0;
    while (i < w.length) {
      if (comp[w[i]] && i + 1 < w.length) { units.push(w[i] + ' ' + w[i + 1]); i += 2; }
      else { units.push(w[i]); i += 1; }
    }
    return units.length > 3 ? units.slice(0, 3).join(' ') : units.join(' ');
  }

  function nameBlock() {
    /* مفيش خانة اسم جوه الدرس: الاسم بييجي من البروفايل (شاشة أول تشغيل / حسابي) */
    var n = studentName();
    if (!n) return '';
    return '<div class="nbar"><span class="ntext">الطالب: <strong>' + esc(n) + '</strong></span>' +
      '<button type="button" class="nchange" data-namechange>تغيير</button></div>';
  }

  /* ---------- شاشة أول تشغيل (مرة واحدة) ---------- */
  var GRADES_ONB = [['p4', 'رابعة ابتدائي'], ['p5', 'خامسة ابتدائي'], ['p6', 'سادسة ابتدائي'],
    ['p1', 'أولى إعدادي'], ['p2', 'تانية إعدادي'], ['p3', 'تالتة إعدادي'], ['parent', 'ولي أمر']];
  function onboardDone() { try { return localStorage.getItem('nabd:onboard') === '1'; } catch (e) { return true; } }
  function showOnboard(nameOnly) {
    if (document.getElementById('onbBox')) return;
    var cur = '';
    try { cur = localStorage.getItem('nabd:student') || ''; } catch (e) {}
    var gsel = '';
    try { gsel = localStorage.getItem('nabd:grade') || ''; } catch (e) {}
    var gbtns = GRADES_ONB.map(function (x) {
      return '<button type="button" class="onb-g' + (gsel === x[0] ? ' on' : '') + '" data-g="' + x[0] + '">' + x[1] + '</button>';
    }).join('');
    var box = document.createElement('div');
    box.id = 'onbBox';
    box.className = 'onb' + (nameOnly ? ' onb-mini' : '');
    box.innerHTML =
      '<div class="onb-card" role="dialog" aria-modal="true" aria-labelledby="onbT">' +
        '<button type="button" class="onb-x" id="onbX" aria-label="إغلاق">×</button>' +
        '<p class="onb-eyebrow">نبض اللغة العربية</p>' +
        '<h2 id="onbT">' + (nameOnly ? 'اسمك للشهادة' : 'أهلًا بيك 👋') + '</h2>' +
        '<p class="onb-sub">' + (nameOnly ? 'الشهادة لازم تطلع باسمك — اكتب الاسم الثنائي أو الثلاثي.' : 'اكتب اسمك واختار صفك، وهنحفظهم على جهازك. تقدر تعدّلهم من «حسابي» في أي وقت.') + '</p>' +
        '<label class="onb-lab" for="onbName">اسم الطالب</label>' +
        '<input id="onbName" class="onb-in" type="text" maxlength="40" autocomplete="name" placeholder="الاسم الثلاثي أو الثنائي" value="' + esc(cur) + '">' +
        (nameOnly ? '' : '<p class="onb-lab">الصف</p><div class="onb-grid">' + gbtns + '</div>') +
        '<p class="onb-err" id="onbErr" hidden>اكتب الاسم ثنائي على الأقل.</p>' +
        '<div class="onb-row"><button type="button" class="btn onb-go" id="onbGo">يلا نبدأ</button>' +
        (nameOnly ? '' : '<button type="button" class="onb-skip" id="onbSkip">تخطي</button>') + '</div>' +
      '</div>';
    document.body.appendChild(box);
    document.body.classList.add('onb-open');
    var inp = box.querySelector('#onbName'), err = box.querySelector('#onbErr');
    var chosen = gsel;
    var gs = box.querySelectorAll('.onb-g');
    for (var i = 0; i < gs.length; i++) gs[i].addEventListener('click', function () {
      chosen = this.getAttribute('data-g');
      for (var k = 0; k < gs.length; k++) gs[k].className = 'onb-g' + (gs[k] === this ? ' on' : '');
    });
    function close() {
      try { document.body.classList.remove('onb-open'); document.body.classList.remove('search-open'); } catch (e) {}
      try { localStorage.setItem('nabd:onboard', '1'); } catch (e) {}
      if (box.parentNode) box.parentNode.removeChild(box);
    }
    function save() {
      var v = (inp.value || '').trim().replace(/\s+/g, ' ');
      if (v.length < 2) { err.hidden = false; inp.focus(); return; }
      try { localStorage.setItem('nabd:student', v); localStorage.setItem('nabd:onboard', '1'); } catch (e) {}
      if (chosen) { try { localStorage.setItem('nabd:grade', chosen); } catch (e2) {} }
      close();
      try { window.dispatchEvent(new Event('nabd:name')); } catch (e3) {}
      render();
    }
    box.querySelector('#onbGo').addEventListener('click', save);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); save(); } });
    var onbX = box.querySelector('#onbX');
    if (onbX) onbX.addEventListener('click', function () { close(); try { render(); } catch (e) {} });
    box.addEventListener('click', function (ev) {
      if (ev.target === box) { close(); try { render(); } catch (e) {} }
    });
    var sk = box.querySelector('#onbSkip');
    if (sk) sk.addEventListener('click', function () {
      try { localStorage.setItem('nabd:onboard', '1'); } catch (e) {}
      if (chosen) { try { localStorage.setItem('nabd:grade', chosen); } catch (e2) {} }
      close();
      render();
    });
    setTimeout(function () { try { inp.focus(); } catch (e) {} }, 120);
  }
  window.NABD_showOnboard = showOnboard;

  function wireMeProfile() {
    var box = document.querySelector('[data-meprof]');
    if (!box) return;
    var inp = box.querySelector('#meName'), sel = box.querySelector('#meGrade'), btn = box.querySelector('[data-mepsave]'), msg = box.querySelector('[data-mepmsg]');
    if (!inp || !btn) return;
    btn.addEventListener('click', function () {
      var v = (inp.value || '').trim().replace(/\s+/g, ' ');
      if (v.length < 2) { inp.focus(); return; }
      try { localStorage.setItem('nabd:student', v); } catch (e) {}
      if (sel && sel.value) { try { localStorage.setItem('nabd:grade', sel.value); } catch (e2) {} }
      if (msg) { msg.hidden = false; setTimeout(function () { msg.hidden = true; }, 2500); }
      try { window.dispatchEvent(new Event('nabd:name')); } catch (e3) {}
    });
  }

  function wireName() {
    var save = document.querySelector('[data-namesave]');
    var inp = document.getElementById('topName');
    if (save && inp) {
      var doSave = function () {
        var v = (inp.value || '').trim();
        if (v.length < 2) {
          var e = document.querySelector('[data-nameerr]');
          if (e) e.hidden = false;
          inp.focus();
          return;
        }
        try { localStorage.setItem('nabd:student', v); } catch (err) {}
        render();
      };
      save.addEventListener('click', doSave);
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); doSave(); } });
    }
    var ch = document.querySelector('[data-namechange]');
    if (ch) ch.addEventListener('click', function () {
      try { localStorage.removeItem('nabd:student'); } catch (e) {}
      render();
    });
  }


  function rich(t, noBreak) {
    var h = esc(t);
    h = h.replace(/\[([^\]]{1,80})\]\((https?:\/\/[^)\s]{1,300})\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    function mk(cls) { return function (m, x) { return '<span class="' + cls + (x.length <= 24 ? ' hl-nw' : '') + '">' + x + '</span>'; }; }
    h = h.replace(/\*\*([^*]+)\*\*/g, mk('hl-k'));
    h = h.replace(/__([^_]+)__/g, mk('hl-e'));
    h = h.replace(/##([^#]+)##/g, mk('hl-m'));
    h = h.replace(/@@([^@]+)@@/g, '<span class="plbl">$1</span>');
    h = h.replace(/~~([^~]+)~~/g, '<span class="jm-tag">$1</span>');
    return noBreak ? h : numLines(h);
  }

  /* كل عنصر معنون «**العنوان:** الشرح» في سطر مستقل، وكذلك العناصر المرقّمة */
  function labelLines(h) {
    var re = /<span class="hl-k[^"]*">[^<]*<\/span>\s*[:：]/g;
    var m = h.match(re);
    if (!m || m.length < 2) return h;
    var parts = h.split(/(?=<span class="hl-k[^"]*">[^<]*<\/span>\s*[:：])/);
    var out = parts[0];
    for (var i = 1; i < parts.length; i++) {
      var prev = out.replace(/\s+$/, '');
      if (prev !== '' && !/<br>$/.test(prev)) {
        var waw = /\sو$/.test(prev);
        if (waw) out = out.replace(/\sو\s*$/, ' ');
        out += '<br>' + (waw ? 'وَ' : '');
      }
      out += parts[i];
    }
    return out;
  }

  function numLines(h) {
    var bits = h.split(/(?=\([٠-٩]{1,2}\))/);
    if (bits.length < 3) return labelLines(h);
    var out = bits[0];
    for (var i = 1; i < bits.length; i++) {
      var prev = out.replace(/\s+$/, '');
      var ch = prev.slice(-1);
      var head = bits[i].slice(0, 14);
      if (prev === '' || '.»؛؟!:>'.indexOf(ch) >= 0 || /^\([٠-٩]{1,2}\)\s*\*\*/.test(head)) out += '<br>';
      out += bits[i];
    }
    return labelLines(out);
  }

  /* عنصر قائمة فيه أكتر من بند مفصولين بـ« * » (زي «أَسْتَنْتِجُ: * … * …»)
     يتقسم لعناصر <li> منفصلة، واللي قبله نقطتين (زي «أَسْتَنْتِجُ:») يفضل مع أول بند.
     النصّ نفسه ما بيتغيّرش — بس العلامة الفاصلة بتتشال. */
  function liParts(t) {
    var str = String(t == null ? '' : t);
    if (!/\s\*\s/.test(str)) return [str];
    var parts = str.split(/\s+\*\s+/).filter(function (x) { return String(x).trim() !== ''; });
    if (parts.length < 2) return [str];
    if (/[:：]\s*$/.test(parts[0])) {
      parts[1] = parts[0].replace(/\s+$/, '') + ' ' + parts[1];
      parts.shift();
    }
    return parts;
  }

  /* عناوين الأقسام مشكولة، فالمطابقة الحرفية بتفشل — بنطبّع قبل المطابقة (normAr تحت) */
  function isVocab(sec) {
    /* الشدّة والتشكيل بيمنعوا المطابقة، فبنشيلهم قبل الفحص */
    var _h = String((sec && sec.h) || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '');
    return !!(sec && sec.table && sec.table.length && /مفردات|كلمات/.test(_h));
  }

  /* كارت خانات كتابة بعناوين مجموعات (زي «أكمل الشكل») — نفس حفظ القاموس */
  function boxesCard(sec, gid, li) {
    var heads = sec.dictHeads || [];
    var rr = sec.dictRows;
    var out = '<div class="lvocab dict dictbox" data-dict="' + esc(gid + ':' + li) + '">';
    heads.forEach(function (h, hi) {
      var n = (rr && rr.length) ? (rr[hi] || 1) : (rr || 3);
      out += '<div class="dgrp"><div class="dgh">' + esc(h) + '</div>';
      for (var r = 0; r < n; r++) {
        out += '<input class="din" type="text" data-k="h' + hi + 'r' + r + '" placeholder="فكرة ' + (r + 1) + '" aria-label="' + esc(h) + ' — فكرة ' + (r + 1) + '" autocomplete="off">';
      }
      out += '</div>';
    });
    out += '<div class="dictbar">' +
      '<button type="button" class="btn btn-sm" data-dict-save>حفظ</button>' +
      '<button type="button" class="btn btn-line btn-sm" data-dict-clear>مسح</button>' +
      '<span class="dictmsg" data-dict-msg hidden>اتحفظ ✓</span></div></div>';
    return out;
  }

  /* «أصنع قاموسي»: خانات كتابة + حفظ في المتصفح (مفتاح لكل صف/درس) */
  function dictTable(sec, gid, li) {
    var rows = sec.table || [];
    var key = gid + ':' + li;
    var out = '<div class="ltbl lvocab dict hashead" data-dict="' + esc(key) + '" style="--cols:2">' +
      '<div class="vhead"><span class="tcell">الكلمة</span><span class="tcell">المعنى</span></div>';
    for (var r = 0; r < rows.length; r++) {
      out += '<div class="trow">' +
        '<input class="tcell vw din" type="text" data-k="w' + r + '" placeholder="الكلمة" aria-label="الكلمة ' + (r + 1) + '" autocomplete="off">' +
        '<input class="tcell vm din" type="text" data-k="m' + r + '" placeholder="المعنى" aria-label="المعنى ' + (r + 1) + '" autocomplete="off">' +
        '</div>';
    }
    out += '<div class="dictbar">' +
      '<button type="button" class="btn btn-sm" data-dict-save>حفظ</button>' +
      '<button type="button" class="btn btn-line btn-sm" data-dict-clear>مسح</button>' +
      '<span class="dictmsg" data-dict-msg hidden>اتحفظ ✓</span></div></div>';
    return out;
  }

  function wireDict() {
    var boxes = document.querySelectorAll('[data-dict]');
    for (var i = 0; i < boxes.length; i++) {
      (function (box) {
        if (box.getAttribute('data-wired') === '1') return;
        box.setAttribute('data-wired', '1');
        var key = 'nabd:dict:' + box.getAttribute('data-dict');
        var inputs = box.querySelectorAll('.din');
        var msg = box.querySelector('[data-dict-msg]');
        function load() {
          try {
            var saved = JSON.parse(localStorage.getItem(key) || '{}');
            for (var j = 0; j < inputs.length; j++) {
              var k = inputs[j].getAttribute('data-k');
              if (saved[k]) inputs[j].value = saved[k];
            }
          } catch (e) {}
        }
        load();
        var save = box.querySelector('[data-dict-save]');
        var clr = box.querySelector('[data-dict-clear]');
        if (save) save.addEventListener('click', function () {
          var data = {};
          for (var j = 0; j < inputs.length; j++) {
            var k = inputs[j].getAttribute('data-k');
            if (inputs[j].value.trim()) data[k] = inputs[j].value.trim();
          }
          try { localStorage.setItem(key, JSON.stringify(data)); } catch (e) {}
          if (msg) { msg.hidden = false; setTimeout(function () { msg.hidden = true; }, 2000); }
        });
        if (clr) clr.addEventListener('click', function () {
          for (var j = 0; j < inputs.length; j++) inputs[j].value = '';
          try { localStorage.removeItem(key); } catch (e) {}
          if (msg) msg.hidden = true;
        });
      })(boxes[i]);
    }
  }

  /* جدول واحد لكل أقسام الموقع: صف عناوين (.vhead) فوق صفوف (.trow)،
     وكل خلية معاها اسم عمودها في data-l عشان تتحوّل كارت باسم العمود على الموبايل.
     المفردات: الكلمة والمعنى جنب بعض زي تصميم الأستاذ، والمثال تحته بعنوانه. */
  /* ===== «أملأ الشكل»: خريطة ذهنية قابلة للملء (دائرة مركزية + فروع) ===== */
  function isShape(sec) {
    var rows = sec.table || [];
    if (rows.length < 3) return false;
    var ok = rows.every(function (r) { return Array.isArray(r) && r[1] && /^[.\u2026\s\u0640]{3,}$/.test(String(r[1])); });
    if (!ok) return false;
    var t = rows.map(function (r) { return normAr(String(r[0] || '')); }).join(' ');
    return /المركزيه|اعلي اليمين|اعلي اليسار|اسفل الشكل/.test(t);
  }

  /* عنوان العقدة: نشيل المواضع (بين قوسين أو بعد الشرطة) ونسيب العنوان بس */
  function shapeLabel(lab) {
    var t = String(lab || '');
    t = t.replace(/\s*[—–-]\s*[^—–-]*$/, '');                                  /* اللي بعد الشرطة */
    t = t.replace(/\s*\(([^)]*)\)/g, function (m, inner) {
      return /المركزيه|اعلي|اسفل|اليمين|اليسار|دايره/.test(normAr(inner)) ? '' : m;
    });
    return t.replace(/\s{2,}/g, ' ').trim();
  }

  function shapeMap(sec) {
    var rows = sec.table || [];
    function kind(lab) {
      var t = normAr(String(lab || ''));
      if (/المركزيه/.test(t)) return 'c';
      if (/اعلي اليمين/.test(t)) return 'tr';
      if (/اعلي اليسار/.test(t)) return 'tl';
      if (/اسفل/.test(t)) return 'b';
      return 'x';
    }
    var html = '<div class="mmap" data-mmap>';
    rows.forEach(function (r, i) {
      var k = kind(r[0]);
      var third = r[2] && !/^[.\u2026\s]+$/.test(String(r[2])) ? String(r[2]) : '';
      html += '<div class="mm-node mm-' + k + '">' +
        '<span class="mm-lab">' + rich(shapeLabel(r[0])) + '</span>' +
        '<input class="mm-in" type="text" data-mm="' + i + '" placeholder="اكتب إجابتك…" aria-label="' + esc(shapeLabel(r[0])) + '">' +
        (third ? '<span class="mm-ans" data-mmans="' + i + '" hidden>' + rich(third) + '</span>' : '') +
        '</div>';
    });
    html += '<div class="mm-acts">' +
      '<button type="button" class="btn btn-sm" data-mmcmp="1">قارن إجابتي</button>' +
      '<button type="button" class="btn btn-line btn-sm" data-mmclr="1">امسح</button>' +
      '<span class="mm-msg" data-mmmsg></span></div></div>';
    return html;
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var box = t.closest('[data-mmap]');
    if (!box) return;
    var msg = box.querySelector('[data-mmmsg]');
    if (t.hasAttribute('data-mmclr')) {
      box.querySelectorAll('.mm-in').forEach(function (i) { i.value = ''; });
      box.querySelectorAll('.mm-ans').forEach(function (a) { a.hidden = true; });
      if (msg) msg.textContent = '';
      return;
    }
    if (t.hasAttribute('data-mmcmp')) {
      var filled = 0;
      box.querySelectorAll('.mm-in').forEach(function (i) { if ((i.value || '').trim()) filled++; });
      if (!filled) { if (msg) msg.textContent = 'اكتب إجابتك الأول في الخانات.'; return; }
      var ans = box.querySelectorAll('.mm-ans');
      if (!ans.length) { if (msg) msg.textContent = 'الإجابة النموذجية للشكل ده مش متاحة — قارن إجابتك بالشرح.'; return; }
      ans.forEach(function (a) { a.hidden = false; });
      if (msg) msg.textContent = 'دي الإجابة النموذجية — قارن بها.';
    }
  });

  function sectionTable(sec) {
    var rows = (sec.table || []).slice();
    var vocab = isVocab(sec);
    var ncols = 0;
    rows.forEach(function (r) { if (r && r.length > ncols) ncols = r.length; });
    if (typeof sec.cols === 'number' && sec.cols > ncols) ncols = sec.cols;
    /* صف العناوين: head=true يعني أول صف في الجدول، أو أسماء أعمدة في head/cols */
    var head = null;
    if (Array.isArray(sec.head) && sec.head.length) head = sec.head.map(lblOf);
    else if (sec.head === true && rows.length) head = rows.shift().map(lblOf);
    else if (Array.isArray(sec.cols) && sec.cols.length) head = sec.cols.map(lblOf);
    var thw = (sec.thirdHeaderByWord && typeof sec.thirdHeaderByWord === 'object') ? sec.thirdHeaderByWord : null;
    function thirdOf(r) {
      if (!thw || !r || !r[2]) return '';
      var v = thw[r[0]];
      if (v == null) {
        var key = Object.keys(thw).filter(function (k) { return String(k).trim() === String(r[0]).trim(); })[0];
        if (key != null) v = thw[key];
      }
      return v ? String(v) : '';
    }
    var mixed = false, colHead = '';
    if (vocab) {
      var withX = rows.filter(function (r) { return r && r[2]; }).length;
      var hs = rows.map(thirdOf).filter(Boolean);
      var uniq = hs.filter(function (v, i) { return hs.indexOf(v) === i; });
      /* عنوان واحد للعمود التالت بس لما كل صفوفه بنفس العنوان؛ غير كده يفضل «مثال»
         والعنوان المختلف يتكتب على صفه */
      var uniform = uniq.length === 1 && hs.length === withX;
      colHead = uniform ? uniq[0] : 'مثال';
      mixed = !uniform && uniq.length > 0;
      if (!head) head = ['الكلمة', 'المعنى'];
      if (withX && head.length < 3) head = head.slice(0, 2).concat([colHead]);
    }
    if (!ncols) ncols = head ? head.length : 1;
    var dots2 = vocab && rows.length > 1 && rows.every(function (r) { return /^[.\u2026\s\u0640]{3,}$/.test(String((r && r[1]) || '')); });
    var khatt = /أحسّن خطّي|أحسن خطي/.test(sec.h || '');
    var cls = 'ltbl' + (head ? ' hashead' : '') + (vocab ? ' lvocab' : '') + (vocab && head && head.length > 2 ? ' lv3' : '') + (dots2 ? ' lvdots' : '') + (khatt ? ' khatt' : '');
    var out = '<div class="' + cls + '" style="--cols:' + ncols + '">';
    if (head) out += '<div class="vhead">' + head.map(function (x) { return '<span class="tcell">' + esc(x) + '</span>'; }).join('') + '</div>';
    out += rows.map(function (r) {
      var cells = '';
      for (var c = 0; c < ncols; c++) {
        var v = (r && r[c]) ? r[c] : '';
        var cc = 'tcell' + (vocab ? ([' vw', ' vm', ' vx'][c] || '') : '');
        /* المفردات: أول عمودين جنب بعض فمش محتاجين اسم عمود جوّه الكارت */
        var lab = (head && head[c] && (!vocab || c > 1)) ? ' data-l="' + esc(head[c]) + '"' : '';
        var body = '';
        if (vocab && c > 1) {
          var t = thirdOf(r);
          if (mixed && t && t !== colHead) body += '<span class="vxh">' + esc(t) + '</span>';
          if (t) lab = ' data-l="' + esc(t) + '"';
          body += v ? rich(v) : '';
        } else {
          body = v ? (vocab ? esc(v) : rich(v)) : '';
        }
        cells += '<span class="' + cc + '"' + lab + '>' + body + '</span>';
      }
      return '<div class="trow">' + cells + '</div>';
    }).join('');
    return out + '</div>';
  }

  /* ---------------- الألعاب ---------------- */

  var GAME_ICONS = {
    match: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="7" cy="12" r="3.2"/><circle cx="17" cy="12" r="3.2"/><path d="M10.2 12h3.6"/></svg>',
    sort: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="3.5" y="4.5" width="7" height="6" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="6" rx="1.6"/><path d="M10.5 7.5h4.5v6"/></svg>',
    order: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 6.5h9M4 12h9M4 17.5h6"/><path d="M17 5.5l2-1v5"/><path d="M16.6 17.5h3.2a1.6 1.6 0 0 0-3.2-.8"/></svg>',
    fix: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 20l4.5-1 9-9a2 2 0 0 0-2.8-2.8l-9 9L4 20z"/><path d="M13.5 8.5l2.8 2.8"/></svg>',
    memory: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="4" y="5" width="6.5" height="9" rx="1.6"/><rect x="13.5" y="10" width="6.5" height="9" rx="1.6"/></svg>',
    speed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M13 3L6 13h5l-1 8 7-10h-5l1-8z"/></svg>',
    spell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="3.5" y="7" width="5" height="5" rx="1.2"/><rect x="9.5" y="12" width="5" height="5" rx="1.2"/><rect x="15.5" y="7" width="5" height="5" rx="1.2"/></svg>'
  };

  function gameIcon(t) { return '<span class="gic">' + (GAME_ICONS[t] || '') + '</span>'; }

  var GAME_LABEL = { match: 'لعبة التوصيل', sort: 'لعبة التصنيف', order: 'لعبة الترتيب', fix: 'لعبة التصويب', memory: 'لعبة الذاكرة', speed: 'تحدي السرعة', blank: 'إكمال الفراغ', odd: 'الكلمة الدخيلة', spell: 'كوّن الكلمة', cause: 'الحدث ونتيجته', rel: 'علاقات الجمل', blgpick: 'البلاغة: نوع الصورة', blgsort: 'البلاغة: تشبيه ولا مجاز؟', blgmatch: 'البلاغة: صورة ومعناها' };
  function gameLabel(t) {
    if (GAME_LABEL[t]) return GAME_LABEL[t];
    var T = window.__nabdGameTypes || [];
    for (var i = 0; i < T.length; i++) if (T[i].id === t && T[i].name) return T[i].name;
    return 'لعبة';
  }

  function vocabPairs(l) {
    var rows = [];
    var c = l && l.content;
    if (c && c.gamePairs) c.gamePairs.forEach(function (r) { if (r[0] && r[1]) rows.push([r[0], r[1]]); });
    ((c && c.sections) || []).forEach(function (s) {
      if (s.table) s.table.forEach(function (r) { if (r[0] && r[1]) rows.push([r[0], r[1]]); });
    });
    var seen = {};
    return rows.filter(function (r) { if (seen[r[0]]) return false; seen[r[0]] = 1; return true; });
  }

  function gamesFor(l) {
    var c = l && l.content;
    var list = [];
    if (c && c.games && c.games.length) list = c.games.slice();
    else if (c && c.game) list = [c.game];
    if (c && c.games && c.games.length && c.game && c.game.type) {
      var hasOne = list.some(function (x) { return x && x.type === c.game.type; });
      if (!hasOne) list.push(c.game);
    }
    var rows = vocabPairs(l);
    if (rows.length >= 3) {
      var have = {};
      list.forEach(function (g) { if (g && g.type) have[g.type] = 1; });
      var auto = [
        { type: 'match', title: 'لعبة التوصيل', pairs: rows.slice(0, 6) },
        { type: 'memory', title: 'لعبة الذاكرة', pairs: rows.slice(0, 4) },
        { type: 'speed', title: 'تحدي السرعة', pairs: rows.slice(0, 6) },
        { type: 'spell', title: 'كوّن الكلمة', pairs: rows.slice(0, 4) }
      ];
      auto.forEach(function (g) { if (!have[g.type]) list.push(g); });
    }
    return list.filter(function (g) { return g && g.type; });
  }

  function gameData(l) {
    var gs = gamesFor(l);
    return gs.length ? gs[0] : null;
  }

  function gameCount(g, l) {
    var keys = ['pairs', 'items', 'questions', 'rows'];
    for (var i = 0; i < keys.length; i++) if (g[keys[i]] && g[keys[i]].length) return g[keys[i]].length;
    try {
      if (typeof window.__nabdGameSize === 'function') return window.__nabdGameSize(l, g.type) || 0;
    } catch (e) {}
    return 0;
  }

  function numWord(n) {
    var w = ['', 'واحدة', 'اثنتان', 'ثلاث', 'أربع', 'خمس', 'ستّ', 'سبع', 'ثماني', 'تسع', 'عشر'];
    n = Number(n) || 0;
    return w[n] || ar(n);
  }
  function qWords(n) {
    var w = ['', 'سؤال واحد', 'سؤالان', 'ثلاثة أسئلة', 'أربعة أسئلة', 'خمسة أسئلة', 'ستة أسئلة',
      'سبعة أسئلة', 'ثمانية أسئلة', 'تسعة أسئلة', 'عشرة أسئلة', 'أحد عشر سؤالًا', 'اثنا عشر سؤالًا',
      'ثلاثة عشر سؤالًا', 'أربعة عشر سؤالًا', 'خمسة عشر سؤالًا', 'ستة عشر سؤالًا', 'سبعة عشر سؤالًا',
      'ثمانية عشر سؤالًا', 'تسعة عشر سؤالًا', 'عشرون سؤالًا'];
    n = Number(n) || 0;
    if (!n) return '';
    return w[n] || (ar(n) + ' سؤالًا');
  }
  function gamesCountWords(n) {
    var w = ['مفيش ألعاب', 'لعبة واحدة', 'لعبتان', 'ثلاث ألعاب', 'أربع ألعاب', 'خمس ألعاب',
      'ستّ ألعاب', 'سبع ألعاب', 'ثماني ألعاب', 'تسع ألعاب', 'عشر ألعاب'];
    n = Number(n) || 0;
    return w[n] || (ar(n) + ' لعبة');
  }
  /* ---------- محرّك الألعاب: مين بيلعب اللعبة، وكم عنصر فيها ---------- */
  var ENGINE_TYPES = { sort: 1, order: 1, fix: 1, memory: 1, spell: 1 };
  function gsizeOf(g) {
    var keys = ['pairs', 'items', 'questions', 'rows'];
    for (var i = 0; i < keys.length; i++) if (g[keys[i]] && g[keys[i]].length) return g[keys[i]].length;
    return 0;
  }
  function engineCanPlay(g) {
    if (!g || !g.type) return false;
    if (g.type === 'match' || g.type === 'speed') return (g.pairs || []).length > 0;
    if (ENGINE_TYPES[g.type]) return gsizeOf(g) > 0;
    return false;
  }
  /* الصف والدرس اللي اللعبة شغالة عليهم — من المسار نفسه، مش من متغيّر قديم */
  function gameCtxFor() {
    var p = (typeof currentParts === 'function') ? currentParts() : [];
    if (p[0] === 'lesson' && p[1] && p[2] != null) return { grade: p[1], index: parseInt(p[2], 10) };
    if (p[0] === 'games' && p[2] && p[3] != null) return { grade: p[2], index: parseInt(p[3], 10) };
    var cg = window.__nabdGameCtx || {};
    return { grade: cg.grade || '', index: (cg.index == null ? null : cg.index) };
  }
  /* عدد عناصر اللعبة الحقيقي: من نفس الدالة اللي بتبني أسئلتها */
  function gameRealCount(g, ctx) {
    if (!g) return 0;
    if (!engineCanPlay(g)) {
      try {
        if (typeof window.NABD_gamesQuestions === 'function' && ctx && ctx.grade) {
          var Q = window.NABD_gamesQuestions(g.type, ctx.grade, ctx.index);
          if (Q && Q.length) return Q.length;
        }
      } catch (e) {}
      return 0;
    }
    return gsizeOf(g);
  }

  function gameSection(l) {
    var gs = gamesFor(l);
    if (!gs.length) return '';
    window.__nabdGames = gs;
    var chips = gs.map(function (g, k) {
      var n = gameRealCount(g, gameCtxFor());
      return '<button type="button" class="gchip-btn' + (k === 0 ? ' on' : '') + '" data-gpick="' + k + '">' +
        gameIcon(g.type) + esc(gameLabel(g.type)) + (n ? ' <span class="gcnt">' + numWord(n) + '</span>' : '') + '</button>';
    }).join('');
    return '<section class="section" id="game"><div class="section-head"><h2>العب على الدرس</h2>' +
      '<span class="hint">' + gamesCountWords(gs.length) + ' على الدرس</span></div>' +
      '<div class="gpicks">' + chips + '</div>' +
      '<div class="card game" data-game>' +
      '<div class="gstart" data-gstart>' +
        '<p class="gtitle" data-gtitle></p>' +
        '<p class="gdesc" data-gdesc></p>' +
        '<button type="button" class="btn btn-sm" data-gbegin>ابدأ اللعب</button>' +
      '</div>' +
      '<div class="gwrap" data-gwrap hidden>' +
        '<div class="gbar"><span class="gtime"><span data-gtime>٦٠</span> ثانية</span><span class="gscore"><span data-gscore>٠</span> نقطة</span></div>' +
        '<div data-gstage></div>' +
        '<div class="gwhy" data-gwhy hidden></div>' +
        '<div class="gend" data-gend hidden></div>' +
      '</div></div></section>';
  }

  function wireGame() {
    var box = document.querySelector('[data-game]');
    if (!box) return;
    if (box.__nabdWired) return;      /* نفس الكارت ميتظبطش مرتين */
    box.__nabdWired = 1;
    var all = window.__nabdGames || [];
    if (!all.length) return;
    var gd = all[0];
    /* سياق اللعبة من المسار: من غيره اللعبة بتتبني لصف/درس غلط وتطلع فاضية */
    var gctx = gameCtxFor();
    var _gl = null;
    try { _gl = lessonAt(gctx.grade, gctx.index); } catch (e) {}
    window.__nabdGameCtx = { grade: gctx.grade, index: gctx.index, lesson: _gl ? _gl.title : '' };
    /* كل جولة لعبة ليها رقم: أي مؤقّت قديم بيتلغي لما نغيّر اللعبة أو نبدأ من جديد */
    var gen = 0;
    function later(fn, ms) {
      var g0 = gen;
      return setTimeout(function () { if (g0 !== gen) return; try { fn(); } catch (e) {} }, ms);
    }
    var start = box.querySelector('[data-gstart]');
    var wrap = box.querySelector('[data-gwrap]');
    var stage = box.querySelector('[data-gstage]');
    var timeEl = box.querySelector('[data-gtime]');
    var scoreEl = box.querySelector('[data-gscore]');
    var whyEl = box.querySelector('[data-gwhy]');
    var endEl = box.querySelector('[data-gend]');
    var S = window.NABD_SOUND;
    var left = 60, score = 0, good = 0, total = 0, timer = null, pvTimer = null, busy = false;
    var selW = null, selM = null, queue = [], qIndex = 0, placed = 0;

    function shuffle(a) {
      a = a.slice();
      for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    }

    function say(text, kind) {
      whyEl.hidden = false;
      whyEl.className = 'gwhy ' + (kind || '');
      whyEl.textContent = text;
    }

    function clearSay() {
      whyEl.hidden = true;
      whyEl.className = 'gwhy';
      whyEl.textContent = '';
    }

    /* وقت اللعبة محسوب على قد الشغل: لكل نوع حسابه، وبين ٣٠ و١٨٠ ثانية */
    function secsFor(g) {
      var n = 0;
      function clamp(x) { return Math.max(30, Math.min(180, Math.round(x))); }
      if (g.type === 'memory') return clamp(Math.min((g.pairs || []).length, 4) * 15);
      if (g.type === 'match') return clamp((g.pairs || []).length * 10);
      if (g.type === 'speed') {
        (g.pairs || []).forEach(function (p) { n += String(p[1] || '').length > 18 ? 12 : 9; });
        return clamp(n || 45);
      }
      if (g.type === 'spell') {
        (g.pairs || []).forEach(function (p) { n += 8 + String(p[0] || '').replace(/\s+/g, '').length; });
        return clamp(n || 45);
      }
      if (g.type === 'order') return clamp((g.items || []).length * 8);
      if (g.type === 'sort') return clamp((g.items || []).length * ((g.buckets || []).length > 2 ? 12 : 10));
      if (g.type === 'fix') return clamp((g.items || []).length * 11);
      if (g.type === 'pick' || g.type === 'tf' || g.type === 'blank') return clamp(((g.items || []).length || 8) * 10);
      return 60;
    }

    function award(ok, reason) {
      if (ok) {
        score += 10; good++;
        scoreEl.textContent = ar(score);
        if (S && S.correct) S.correct();
        say(reason, 'good');
      } else {
        if (S && S.wrong) S.wrong();
        say(reason, 'bad');
      }
    }

    function tick() {
      left--;
      timeEl.textContent = ar(left > 0 ? left : 0);
      var tb = box.querySelector('.gtime');
      if (tb) tb.classList.toggle('gurgent', left > 0 && left <= 10);
      if (left > 0 && left <= 10) { if (S && S.tick) S.tick(); }
      if (left <= 0) { if (S && S.timeUp) S.timeUp(); finish('انتهى الوقت'); }
    }

    /* ---- توصيل ---- */
    function startMatch() {
      var pairs = gd.pairs || [];
      total = pairs.length; placed = 0; selW = null; selM = null;
      stage.innerHTML = '<p class="ghintline">اضغط كلمة، وبعدين اضغط معناها.</p>' +
        '<div class="gcols"><div class="gcol" data-gwords></div><div class="gcol" data-gmeans></div></div>';
      var wEl = stage.querySelector('[data-gwords]'), mEl = stage.querySelector('[data-gmeans]');
      wEl.innerHTML = pairs.map(function (p, k) {
        return '<button type="button" class="gitem gw" data-w="' + k + '">' + esc(p[0]) + '</button>';
      }).join('');
      mEl.innerHTML = shuffle(pairs.map(function (p, k) { return k; })).map(function (k) {
        return '<button type="button" class="gitem gm" data-m="' + k + '">' + esc(pairs[k][1]) + '</button>';
      }).join('');
      var all = stage.querySelectorAll('.gitem');
      for (var i = 0; i < all.length; i++) all[i].addEventListener('click', onMatchTap);
    }

    function onMatchTap() {
      if (busy) return;
      var isW = this.classList.contains('gw');
      if (isW) {
        if (selW === this) { this.classList.remove('gsel'); selW = null; return; }
        if (selW) selW.classList.remove('gsel');
        selW = this; this.classList.add('gsel');
      } else {
        if (selM === this) { this.classList.remove('gsel'); selM = null; return; }
        if (selM) selM.classList.remove('gsel');
        selM = this; this.classList.add('gsel');
      }
      if (!selW || !selM) return;
      var pairs = gd.pairs;
      var wi = parseInt(selW.getAttribute('data-w'), 10), mi = parseInt(selM.getAttribute('data-m'), 10);
      var w = selW, m = selM;
      selW = null; selM = null;
      w.classList.remove('gsel'); m.classList.remove('gsel');
      if (wi === mi) {
        w.classList.add('gok'); m.classList.add('gok');
        w.disabled = true; m.disabled = true;
        placed++;
        award(true, 'صحيح: ' + pairs[wi][0] + ' = ' + pairs[wi][1]);
        if (placed === pairs.length) finish('خلصت كل الكلمات');
      } else {
        busy = true;
        w.classList.add('gbad'); m.classList.add('gbad');
        award(false, 'مش دي: ' + w.textContent + ' معناها «' + pairs[wi][1] + '»');
        later(function () {
          w.classList.remove('gbad'); m.classList.remove('gbad'); busy = false;
        }, 800);
      }
    }

    /* ---- تصنيف ---- */
    function startSort() {
      queue = shuffle((gd.items || []).map(function (it, k) { return k; }));
      qIndex = 0; total = queue.length; placed = 0;
      drawSort();
    }

    function drawSort() {
      if (qIndex >= queue.length) return finish('صنّفت كل البطاقات');
      clearSay();
      var it = gd.items[queue[qIndex]];
      stage.innerHTML = '<p class="ghintline">البطاقة ' + ar(qIndex + 1) + ' من ' + ar(queue.length) + '</p>' +
        '<div class="gcard">' + esc(it[0]) + '</div>' +
        '<div class="gbuckets">' + (gd.buckets || []).map(function (b, k) {
          return '<button type="button" class="gbucket" data-b="' + k + '">' + esc(b) + '</button>';
        }).join('') + '</div>';
      var bs = stage.querySelectorAll('.gbucket');
      for (var i = 0; i < bs.length; i++) bs[i].addEventListener('click', onSortTap);
    }

    function onSortTap() {
      if (busy) return;
      var it = gd.items[queue[qIndex]];
      var k = parseInt(this.getAttribute('data-b'), 10);
      var ok = (k === it[1]);
      this.classList.add(ok ? 'gok' : 'gbad');
      award(ok, it[2] || ('الصح: ' + (gd.buckets || [])[it[1]]));
      busy = true;
      later(function () {
        busy = false;
        qIndex++;
        if (ok) placed++;
        drawSort();
      }, ok ? 700 : 1300);
    }

    /* ---- ترتيب ---- */
    function startOrder() {
      queue = shuffle((gd.items || []).map(function (it, k) { return k; }));
      qIndex = 0; total = (gd.items || []).length; placed = 0;
      drawOrder();
    }

    function drawOrder() {
      stage.innerHTML = '<p class="ghintline">اضغط البطاقات بالترتيب الصحيح.</p>' +
        '<div class="gchips">' + queue.map(function (k, pos) {
          return '<button type="button" class="gitem gchip" data-k="' + k + '" data-pos="' + pos + '">' + esc(gd.items[k][0]) + '</button>';
        }).join('') + '</div>';
      var chips = stage.querySelectorAll('.gchip');
      for (var i = 0; i < chips.length; i++) chips[i].addEventListener('click', onOrderTap);
    }

    function onOrderTap() {
      if (busy) return;
      var k = parseInt(this.getAttribute('data-k'), 10);
      var it = gd.items[k];
      if (k === qIndex) {
        this.classList.add('gok'); this.disabled = true;
        placed++;
        award(true, it[1] || ('الترتيب الصح: ' + (qIndex + 1)));
        qIndex++;
        if (qIndex >= total) finish('رتّبت كل البطاقات');
      } else {
        var self = this;
        busy = true;
        self.classList.add('gbad');
        award(false, it[1] || ('مش دوره: اللي بعده هو «' + gd.items[qIndex][0] + '»'));
        later(function () { self.classList.remove('gbad'); busy = false; }, 900);
      }
    }

    /* ---- تصويب ---- */
    function startFix() {
      queue = (gd.items || []).map(function (it, k) { return k; });
      qIndex = 0; total = queue.length; placed = 0;
      drawFix();
    }

    function drawFix() {
      if (qIndex >= queue.length) return finish('خلصت كل الكلمات');
      clearSay();
      var it = gd.items[queue[qIndex]];
      stage.innerHTML = '<p class="ghintline">الكلمة ' + ar(qIndex + 1) + ' من ' + ar(queue.length) + '</p>' +
        '<div class="gcard">' + esc(it[0]) + '</div>' +
        '<div class="gopts">' + it[1].map(function (o, k) {
          return '<button type="button" class="gitem gopt" data-o="' + k + '">' + esc(o) + '</button>';
        }).join('') + '</div>';
      var bs = stage.querySelectorAll('.gopt');
      for (var i = 0; i < bs.length; i++) bs[i].addEventListener('click', onFixTap);
    }

    function onFixTap() {
      if (busy) return;
      var it = gd.items[queue[qIndex]];
      var k = parseInt(this.getAttribute('data-o'), 10);
      var ok = (k === it[2]);
      var self = this;
      self.classList.add(ok ? 'gok' : 'gbad');
      award(ok, it[3] || ('الصح: ' + it[1][it[2]]));
      busy = true;
      later(function () {
        busy = false;
        qIndex++;
        if (ok) placed++;
        drawFix();
      }, ok ? 800 : 1500);
    }

    /* ---- ذاكرة ---- */
    function startMemory() {
      var pairs = (gd.pairs || []).slice(0, 4);
      total = pairs.length; placed = 0;
      var cards = [];
      pairs.forEach(function (p, k) {
        cards.push({ k: k, text: p[0], kind: 'w' });
        cards.push({ k: k, text: p[1], kind: 'm' });
      });
      cards = shuffle(cards);
      stage.innerHTML = '<p class="ghintline" data-pv>بصّ على البطاقات كلها: <strong>' + ar(3) + '</strong></p>' +
        '<div class="gmem">' + cards.map(function (c, n) {
          return '<button type="button" class="gcard-m gopen gpreview" data-n="' + n + '" data-k="' + c.k + '"><span>' + esc(c.text) + '</span></button>';
        }).join('') + '</div>';
      var flip = stage.querySelectorAll('.gcard-m');
      var pvLine = stage.querySelector('[data-pv]');
      var previewing = true, pc = 3;
      if (pvTimer) { clearInterval(pvTimer); pvTimer = null; }
      pvTimer = setInterval(function () {
        pc--;
        if (pc > 0) { if (pvLine) pvLine.innerHTML = 'بصّ على البطاقات كلها: <strong>' + ar(pc) + '</strong>'; return; }
        clearInterval(pvTimer); pvTimer = null;
        for (var q = 0; q < flip.length; q++) flip[q].classList.remove('gopen', 'gpreview');
        previewing = false;
        if (pvLine) pvLine.textContent = 'يلا! اقلب بطاقتين ووصل كل كلمة بمعناها.';
        left = secsFor(gd);
        timeEl.textContent = ar(left);
        if (timer) clearInterval(timer);
        timer = setInterval(tick, 1000);
      }, 1000);
      var open = [], busyM = false;
      function onFlip() {
        if (previewing || busyM || this.classList.contains('gopen')) return;
        this.classList.add('gopen');
        open.push(this);
        if (open.length < 2) return;
        var a = open[0], b = open[1];
        if (a.getAttribute('data-k') === b.getAttribute('data-k')) {
          a.classList.add('gok'); b.classList.add('gok');
          open = [];
          placed++;
          var pk = parseInt(a.getAttribute('data-k'), 10);
          award(true, 'صح: ' + pairs[pk][0] + ' = ' + pairs[pk][1]);
          if (placed === total) finish('لقيت كل الأزواج');
        } else {
          busyM = true;
          award(false, 'مش زوج: ' + a.textContent + ' مش معناها ' + b.textContent);
          later(function () {
            a.classList.remove('gopen'); b.classList.remove('gopen');
            open = []; busyM = false;
          }, 800);
        }
      }
      for (var i = 0; i < flip.length; i++) flip[i].addEventListener('click', onFlip);
    }

    /* ---- تحدي سرعة ---- */
    function startSpeed() {
      queue = shuffle((gd.pairs || []).map(function (p, k) { return k; }));
      qIndex = 0; total = queue.length; placed = 0;
      drawSpeed();
    }

    function drawSpeed() {
      if (qIndex >= queue.length) return finish('خلصت كل الكلمات');
      clearSay();
      var pairs = gd.pairs;
      var k = queue[qIndex];
      var others = shuffle(pairs.map(function (p, n) { return n; }).filter(function (n) { return n !== k; })).slice(0, 3);
      var opts = shuffle([k].concat(others));
      stage.innerHTML = '<p class="ghintline">سرعة! اختر المعنى الصح — ' + ar(qIndex + 1) + ' من ' + ar(queue.length) + '</p>' +
        '<div class="gcard">' + esc(pairs[k][0]) + '</div>' +
        '<div class="gopts">' + opts.map(function (n) {
          return '<button type="button" class="gitem gsopt" data-n="' + n + '">' + esc(pairs[n][1]) + '</button>';
        }).join('') + '</div>';
      var bs = stage.querySelectorAll('.gsopt');
      for (var i = 0; i < bs.length; i++) bs[i].addEventListener('click', function () {
        if (busy) return;
        var n = parseInt(this.getAttribute('data-n'), 10);
        var ok = (n === k);
        this.classList.add(ok ? 'gok' : 'gbad');
        award(ok, 'الصح: ' + pairs[k][0] + ' = ' + pairs[k][1]);
        busy = true;
        later(function () { busy = false; qIndex++; if (ok) placed++; drawSpeed(); }, ok ? 550 : 1100);
      });
    }

    /* ---- كوّن الكلمة ---- */
    function startSpell() {
      queue = shuffle((gd.pairs || []).map(function (p, k) { return k; }));
      qIndex = 0; total = queue.length; placed = 0;
      drawSpell();
    }

    function drawSpell() {
      if (qIndex >= queue.length) return finish('كوّنت كل الكلمات');
      clearSay();
      var pairs = gd.pairs;
      var k = queue[qIndex];
      var word = String(pairs[k][0]).replace(/\s+/g, '');
      var letters = word.split('');
      var order = shuffle(letters.map(function (c, n) { return n; }));
      var built = [];
      stage.innerHTML = '<p class="ghintline">كوّن الكلمة — معناها: ' + esc(pairs[k][1]) + '</p>' +
        '<div class="gcard gbuilt" data-built></div>' +
        '<div class="gacts"><button type="button" class="gclear" data-clear hidden>امسح</button></div>' +
        '<div class="gletters">' + order.map(function (n) {
          return '<button type="button" class="gletter" data-n="' + n + '">' + esc(letters[n]) + '</button>';
        }).join('') + '</div>';
      var builtEl = stage.querySelector('[data-built]');
      var clearEl = stage.querySelector('[data-clear]');
      function refresh() {
        /* كل حرف في الإجابة زرار: الدوس عليه يرجّعه لخانته في البنك */
        builtEl.innerHTML = built.map(function (n, bi2) {
          return '<button type="button" class="gchip" data-p="' + bi2 + '">' + esc(letters[n]) + '</button>';
        }).join('');
        builtEl.classList.toggle('gfull', built.length === letters.length);
        if (clearEl) clearEl.hidden = !built.length;
        var chips = builtEl.querySelectorAll('.gchip');
        for (var ci = 0; ci < chips.length; ci++) chips[ci].addEventListener('click', function () {
          if (busy) return;
          var idx = parseInt(this.getAttribute('data-p'), 10);
          if (isNaN(idx) || idx < 0 || idx >= built.length) return;
          var n = built.splice(idx, 1)[0];
          var bb = stage.querySelector('.gletter[data-n="' + n + '"]');
          if (bb) { bb.disabled = false; bb.classList.remove('gused'); }
          refresh();
        });
      }
      refresh();
      if (clearEl) clearEl.addEventListener('click', function () {
        if (busy) return;
        built = [];
        var gs0 = stage.querySelectorAll('.gletter');
        for (var gi = 0; gi < gs0.length; gi++) { gs0[gi].disabled = false; gs0[gi].classList.remove('gused'); }
        refresh();
      });
      var bs = stage.querySelectorAll('.gletter');
      for (var i = 0; i < bs.length; i++) bs[i].addEventListener('click', function () {
        if (busy || this.disabled) return;
        var n = parseInt(this.getAttribute('data-n'), 10);
        this.disabled = true;
        this.classList.add('gused');
        built.push(n);
        refresh();
        if (built.length < letters.length) return;
        var made = built.map(function (x) { return letters[x]; }).join('');
        var ok = (made === word);
        busy = true;
        if (ok) {
          placed++;
          award(true, 'صح: الكلمة هي «' + pairs[k][0] + '» ومعناها ' + pairs[k][1]);
        } else {
          award(false, 'مش صح: الكلمة هي «' + pairs[k][0] + '» — جرّب ترتيبها صح.');
        }
        later(function () {
          busy = false;
          if (ok) { qIndex++; drawSpell(); }
          else {
            built = [];
            var gs2 = stage.querySelectorAll('.gletter');
            for (var j = 0; j < gs2.length; j++) { gs2[j].disabled = false; gs2[j].classList.remove('gused'); }
            refresh();
          }
        }, ok ? 900 : 1600);
      });
    }

    function delegateToGames() {
      start.hidden = true; wrap.hidden = false; endEl.hidden = true; whyEl.hidden = true;
      if (timer) { clearInterval(timer); timer = null; }
      /* اللعبة دي بتلعب في محرّك تاني وملهاش وقت: العداد الخارجي بيتشال
         وبنتابع نفس النقاط من المحرّك ده بدل ما يفضل واقف على صفر */
      if (gTimeBar) gTimeBar.hidden = true;
      scoreEl.textContent = ar(0);
      window.__nabdGameHost = {
        total: function (n) { total = n; },
        score: function (n) { scoreEl.textContent = ar(n); },
        time: function (n) { if (gTimeBar) gTimeBar.hidden = !n; if (n) timeEl.textContent = ar(n); }
      };
      stage.innerHTML = '<div data-gplay data-tid="' + esc(gd.type) + '" data-gid="' + esc(gctx.grade || '') + '" data-idx="' + (gctx.index == null ? 0 : gctx.index) + '"></div>';
      var el = stage.querySelector('[data-gplay]');
      if (el && window.NABD_gamesRun) { try { window.NABD_gamesRun(el); } catch (e) {} }
    }

    function begin() {
      gen++;
      if (timer) clearInterval(timer);
      if (!readyState().ok) { whenReady(begin); return; }   /* مفيش بدء قبل ما الداتا تجهز — وبعدها بيبدأ لوحده */
      left = secsFor(gd); score = 0; good = 0; placed = 0; busy = false;
      window.__nabdGameHost = null;
      if (gTimeBar) gTimeBar.hidden = false;
      if (!engineCanPlay(gd)) { delegateToGames(); return; }
      start.hidden = true; wrap.hidden = false; endEl.hidden = true; whyEl.hidden = true;
      timeEl.textContent = ar(left); scoreEl.textContent = ar(0);
      stage.innerHTML = '';
      if (gd.type === 'sort') startSort();
      else if (gd.type === 'order') startOrder();
      else if (gd.type === 'fix') startFix();
      else if (gd.type === 'memory') startMemory();
      else if (gd.type === 'speed') startSpeed();
      else if (gd.type === 'spell') startSpell();
      else startMatch();
      if (timer) { clearInterval(timer); timer = null; }
      if (gd.type !== 'memory') timer = setInterval(tick, 1000);
    }

    function finish(reason) {
      if (timer) clearInterval(timer);
      timer = null;
      if (pvTimer) { clearInterval(pvTimer); pvTimer = null; }
      if (window.NABD_PROGRESS) {
        var cg = window.__nabdGameCtx || {};
        try {
          window.NABD_PROGRESS.game({
            key: (cg.grade || '') + ':' + (cg.index == null ? '' : cg.index) + ':' + gd.type,
            grade: cg.grade || '', lesson: cg.lesson || '', index: cg.index,
            title: gameLabel(gd.type), score: score, good: good, total: total,
            pct: total ? Math.round(good * 100 / total) : 0, date: Date.now()
          });
        } catch (e) {}
      }
      endEl.hidden = false;
      var msg = (total === 0) ? 'مفيش أسئلة كفاية في اللعبة دي.' :
        (placed === total ? 'ممتاز! خلصت اللعبة كلها صح.' :
        (placed >= Math.ceil(total / 2) ? 'كويس، جرّب تاني وكمّل الباقي.' : 'راجع الدرس تاني وأعد اللعبة.'));
      endEl.innerHTML = '<p class="gres">' + esc(reason) + ' — نتيجتك: <strong>' + ar(score) + ' نقطة</strong> ' +
        '<span class="gpct">(' + ar(good) + ' صح من ' + ar(total) + ')</span></p>' +
        '<p class="gmsg">' + esc(msg) + '</p>' +
        '<div class="btnrow"><button type="button" class="btn btn-sm" data-gagain>العب تاني</button></div>';
      var again = endEl.querySelector('[data-gagain]');
      if (again) again.addEventListener('click', begin);
    }

    var gTitle = box.querySelector('[data-gtitle]');
    var gDesc = box.querySelector('[data-gdesc]');
    var gBtn = box.querySelector('[data-gbegin]');
    var gTimeBar = box.querySelector('.gtime');

    var DESC = {
      match: 'وصّل كل كلمة بمعناها الصحيح.',
      memory: 'اقلب البطاقات ووصل كل كلمة بمعناها.',
      sort: 'ضع كل بطاقة في بابها الصحيح.',
      order: 'رتّب البطاقات في الترتيب الصحيح.',
      speed: 'اختر المعنى الصحيح بسرعة قبل أن ينتهي الوقت.',
      spell: 'رتّب الحروف وكوّن كلمة الدرس.',
      fix: 'اختر الكتابة الصحيحة للكلمة.',
      blank: 'اختر الكلمة التي تُكمل الجملة.',
      pick: 'اختر الإجابة الصحيحة من البدائل.',
      tf: 'احكم على العبارة: صح أم خطأ.',
      cause: 'صل كل حدث بنتيجته في الدرس.',
      rel: 'بيّن علاقة الجملة بما قبلها.',
      blgpick: 'اختر نوع الصورة البلاغية في كل عبارة من النصّ.',
      blgsort: 'اسحب كل عبارة من النصّ إلى بابها: تشبيه أم مجاز.',
      blgmatch: 'صل كل عبارة من النصّ بما توحي به.',
      whoami: 'استنتج الاسم من صفاته وأثره.',
      wordsearch: 'ابحث عن كلمات الدرس في الشبكة.'
    };
    function gsize(g) { return gsizeOf(g); }
    function descOf(g) { return (DESC[g.type] || 'العب على محتوى الدرس.'); }

    /* الجهوزية: الزرار مقفول لحد ما اللعبة وداتاها يبقوا جاهزين — مفيش سباق */
    var readyTries = 0;
    function readyState() {
      if (engineCanPlay(gd)) return { ok: true };
      if (typeof window.NABD_gamesRun !== 'function') return { ok: false, why: 'script' };
      if (typeof window.NABD_gamesReady === 'function') {
        try {
          var r = window.NABD_gamesReady(gd.type, gctx.grade, gctx.index);
          if (r && typeof r.ok === 'boolean') return r;
        } catch (e) {}
      }
      return { ok: true };
    }
    /* بنستنى لحد ما الداتا تجهز، وبعدها بنكمّل اللي كان مستني (رسم أو بدء) */
    function whenReady(cb) {
      if (readyState().ok) { cb(); return; }
      if (readyTries++ > 25) { if (gBtn) gBtn.textContent = 'اللعبة مش جاهزة'; return; }
      var again = function () { later(cb, 80); };
      if (typeof window.NABD_gamesPreload === 'function') {
        try { window.NABD_gamesPreload(gd.type, gctx.grade, gctx.index, again); return; } catch (e) {}
      }
      later(again, 250);
    }
    function waitReady() { whenReady(paintStart); }
    function paintStart() {
      var r = readyState();
      var nn = gameRealCount(gd, gctx);
      var secs = engineCanPlay(gd) ? secsFor(gd) : 0;
      var noContent = !nn && !engineCanPlay(gd);
      if (gTitle) gTitle.textContent = gd.title || gameLabel(gd.type);
      if (gDesc) {
        if (noContent) {
          gDesc.textContent = descOf(gd) + ' اللعبة دي مش لاقية محتوى كفاية في الدرس ده.';
        } else {
          var bits = [descOf(gd)];
          if (nn) bits.push('عدد العناصر: ' + ar(nn) + '،');
          if (secs) bits.push('وعندك ' + ar(secs) + ' ثانية،');
          gDesc.textContent = bits.join(' ') + ' وكل إجابة صحيحة ١٠ نقاط.';
        }
      }
      if (gBtn) {
        gBtn.disabled = !r.ok || noContent;
        gBtn.textContent = !r.ok ? 'بنجهّز اللعبة…' : (noContent ? 'مفيش محتوى للعبة دي' : 'ابدأ اللعب');
      }
    }
    function showStart() {
      gen++;
      if (timer) { clearInterval(timer); timer = null; }
      if (pvTimer) { clearInterval(pvTimer); pvTimer = null; }
      window.__nabdGameHost = null;
      if (gTimeBar) gTimeBar.hidden = false;
      if (timeEl) timeEl.textContent = ar(60);
      if (scoreEl) scoreEl.textContent = ar(0);
      wrap.hidden = true; endEl.hidden = true; whyEl.hidden = true;
      start.hidden = false;
      readyTries = 0;
      paintStart();
      if (!readyState().ok) waitReady();
    }

    var picks = box.parentNode.querySelectorAll('[data-gpick]');
    for (var pi = 0; pi < picks.length; pi++) {
      picks[pi].addEventListener('click', function () {
        var k = parseInt(this.getAttribute('data-gpick'), 10);
        gd = all[k];
        for (var q = 0; q < picks.length; q++) picks[q].classList.remove('on');
        this.classList.add('on');
        stage.innerHTML = '';
        showStart();
      });
    }

    showStart();

    var b1 = box.querySelector('[data-gbegin]');
    if (b1) b1.addEventListener('click', begin);
    if (window.__nabdAutoStart) { window.__nabdAutoStart = false; begin(); }
  }

  if (!window.__nabdSharhWired) {
    window.__nabdSharhWired = 1;
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-sharh-btn]') : null;
      if (!b) return;
      var wrap = b.parentNode, a = wrap ? wrap.querySelector('audio') : null;
      if (!a) return;
      if (a.hidden) a.hidden = false;
      if (a.paused) {
        var others = document.querySelectorAll('audio');
        for (var oi = 0; oi < others.length; oi++) { if (others[oi] !== a && !others[oi].paused) others[oi].pause(); }
        a.play();
      } else { a.pause(); }
    }, false);
    document.addEventListener('click', function (e) {
      var sh = e.target && e.target.closest ? e.target.closest('[data-free-show]') : null;
      if (sh) {
        var li = sh.closest('.bfree-item');
        var ans = li ? li.querySelector('.bfree-ans') : null;
        if (!ans) return;
        var ta0 = li ? li.querySelector('.bfree-in') : null;
        if (ans.hidden) {
          var attempt = ta0 ? String(ta0.value || '').replace(/\s+/g, '') : '';
          if (attempt.length === 0) {
            if (ta0 && ta0.focus) ta0.focus();
            sh.textContent = 'اكتب محاولتك الأول';
            sh.classList.add('bfree-need');
            setTimeout(function () { sh.textContent = 'قارن إجابتك'; sh.classList.remove('bfree-need'); }, 2200);
            return;
          }
        }
        var opening = ans.hidden;
        ans.hidden = !opening;
        sh.textContent = opening ? 'إخفاء الإجابة' : 'قارن إجابتك';
        return;
      }
      var cl = e.target && e.target.closest ? e.target.closest('[data-free-clear]') : null;
      if (cl) {
        var li2 = cl.closest('.bfree-item');
        var ta = li2 ? li2.querySelector('.bfree-in') : null;
        if (ta) ta.value = '';
      }
    }, false);
    document.addEventListener('click', function (e) {
      var gb = e.target && e.target.closest ? e.target.closest('[data-free-grade]') : null;
      if (!gb) return;
      var li = gb.closest('.bfree-item');
      if (!li) return;
      var st = gb.getAttribute('data-free-grade') || '';
      var key = li.getAttribute('data-fk') || '';
      li.setAttribute('data-fstate', st);
      var rs = li.querySelector('[data-free-grade="right"]');
      var rv = li.querySelector('[data-free-grade="review"]');
      if (rs) rs.classList.toggle('on-right', st === 'right');
      if (rv) rv.classList.toggle('on-review', st === 'review');
      if (window.NABD_PROGRESS && window.NABD_PROGRESS.assess) window.NABD_PROGRESS.assess({ key: key, state: st });
    }, false);
    document.addEventListener('play', function (e) {
      var a = e.target;
      if (!a || !a.classList || !a.classList.contains('sharh-audio')) return;
      var b = a.parentNode.querySelector('[data-sharh-btn]');
      if (b) b.textContent = (b.getAttribute('data-lbl') === 'قاعدة' ? '⏸ إيقاف القاعدة' : (b.getAttribute('data-lbl') === 'ملخص' ? '⏸ إيقاف الملخص' : '⏸ إيقاف الشرح'));
    }, true);
    document.addEventListener('pause', function (e) {
      var a = e.target;
      if (!a || !a.classList || !a.classList.contains('sharh-audio')) return;
      var b = a.parentNode.querySelector('[data-sharh-btn]');
      if (b) b.textContent = (b.getAttribute('data-lbl') === 'قاعدة' ? '▶ اسمع القاعدة' : (b.getAttribute('data-lbl') === 'ملخص' ? '▶ اسمع الملخص' : '▶ اسمع الشرح'));
    }, true);
  }


  /* ---------------- سرعة تشغيل مشغّلات الصوت ---------------- */
  var SPD_KEY = 'nabd.audioRate';
  function spdVal() {
    var v = 1;
    try { v = parseFloat(localStorage.getItem(SPD_KEY) || '1'); } catch (e) {}
    if (!(v >= 0.75 && v <= 2)) v = 1;
    return v;
  }
  function secLbl(h) { h = h || ''; return (/نحو|قواعد|علامات الاسم/.test(h) ? 'قاعدة' : (/ملخص/.test(h) ? 'ملخص' : 'شرح')); }
  function secBtnText(l) { return l === 'قاعدة' ? '▶ اسمع القاعدة' : (l === 'ملخص' ? '▶ اسمع الملخص' : '▶ اسمع الشرح'); }
  function lessonView(gid, n) {
    var g = byId(D.grades, gid);
    if (!g) return notFound();
    var all = flatLessons(g);
    var i = parseInt(n, 10);
    if (isNaN(i) || i < 0 || i >= all.length) return notFound();
    var cur = all[i], l = cur.l, c = l.content;
    window.__nabdGameCtx = { grade: g.id, lesson: l.title, index: i };
    var prev = i > 0 ? all[i - 1] : null;
    var next = i < all.length - 1 ? all[i + 1] : null;
    var introLines = null;
    if (c && c.sections && c.sections.length) {
      var s0 = c.sections[0];
      if (/^ملخص النص/.test((s0.h || '').trim()) && (s0.paras || []).length &&
          /^(دَرْسُ|درس)/.test((s0.paras[0] || '').replace(/^\*\*/, ''))) introLines = s0.paras;
    }

    var out = '<div class="view">' +
      '<p class="crumbs"><a href="#/">الرئيسية</a> / <a href="#/grades">الصفوف</a> / ' +
      '<a href="#/grade/' + g.id + '">' + esc(g.label || g.short) + '</a> / ' + esc(l.title) + '</p>' +
      '<h1 class="page-title">' + esc(l.title) + '</h1>' +
      '<p class="page-sub">' + esc(l.type) + ' · ' + esc(cur.unit.title) + ((l.pages || (c && c.pages)) ? ' · ' + pageHTML(l.pages || c.pages) : '') + '</p>' +
      (introLines ? '<p class="page-intro">' + introLines.map(function (x) { return rich(x); }).join(' ') + '</p>' : '') +
      (l.author ? '<p class="page-author">' + esc(l.author) + '</p>' : '') +
      nameBlock() +
      '<div class="quick">' +
        (g.group ? '<a class="btn btn-line btn-sm" href="' + g.group + '" rel="noopener">' + ICONS.group + ' جروب الصف</a>' : '') +
        '<a class="btn btn-line btn-sm" href="https://t.me/proftameem2025" rel="noopener" target="_blank">' + ICONS.tg + ' قناة التليجرام</a>' +
        (g.book ? '<a class="btn btn-sm" href="' + g.book.url + '" rel="noopener">' + ICONS.pdf + ' كتاب الوزارة PDF</a>' : '') +
        ((window.NABD_GAME_INDEX || {})[gid + ':' + i]
          ? '<a class="btn btn-sm btn-play" href="#/grade/' + gid + '/games/' + i + '">العب على الدرس دا</a>'
          : (c && gameData(l) ? '<button type="button" class="btn btn-sm btn-play" data-play="1">العب على الدرس دا</button>' : '')) +
      '</div>';

    if (!c) {
      out += '<div class="note">' + ICONS.info +
        '<span>شرح هذا الدرس قيد الإعداد. تابع قناة التليجرام حتى ينزل، أو اسأل الأستاذ عنه على واتساب.</span></div>';
    } else {
      var secs = [];
      var _am = ((window.NABD && window.NABD.audioMap) || {})[g.id + ':' + i] || {};
      var _secA = (c.sections || []).filter(function (x) { return x.audio && !/-summary\.mp3$/.test(String(x.audio)) && !/بلاغة|التعبير الحقيقي/.test(normAr(x.h)); })[0];
      var _ex = _am.sharh || c.audio || (_secA && _secA.audio);
      var _sm = _am.molakhas || c.audioSummary || ((c.sections || []).filter(function (x) { return /-summary\.mp3$/.test(String(x.audio || '')); })[0] || {}).audio;
      var _nh = _am.nahw || c.audioNahw || ((c.sections || []).filter(function (x) { return /-nahw/.test(String(x.audio || '')); })[0] || {}).audio;
      var _shSec = (c.sections || []).filter(function (x) { return /شرح/.test(normAr(x.h)) && !/تقييم/.test(normAr(x.h)); })[0];
      var _mlSec = (c.sections || []).filter(function (x) { return /ملخص/.test(normAr(x.h)) && !/تقييم/.test(normAr(x.h)); })[0];
      var _nhSec = (c.sections || []).filter(function (x) { return /نحو/.test(normAr(x.h)) && !/تقييم/.test(normAr(x.h)); })[0];
      var _shLbl = _shSec ? String(_shSec.h) : 'شرح النصّ';
      var _mlLbl = _mlSec ? String(_mlSec.h) : 'ملخص النصّ';
      var _nhLbl = _nhSec ? String(_nhSec.h) : 'القواعد النحوية';
      var _hasNahw = !!_nhSec;
      var _blSec = (c.sections || []).filter(function (x) { return /بلاغة|التعبير الحقيقي/.test(normAr(x.h)) && !/تقييم/.test(normAr(x.h)); })[0];
      var _bl = _blSec && _blSec.audio;
      var _topEx = _ex && !_shSec, _topSm = _sm && !_mlSec, _topNh = _nh && !_nhSec;
      if (_topEx || _topSm || _topNh || _bl) {
        secs.push({ id: 'audio', h: 'الاستماع إلى النصّ', open: true,
          body: '<div class="card lsec">' +
            (_topEx
              ? '<div class="auhead"><span class="aubadge full">شرح</span><span class="aulbl">' + esc(_shLbl) + '</span></div>' +
                audioPlayer('l:' + g.id + ':' + i, _ex)
              : '') +
            (_topSm
              ? '<div class="auhead sum"><span class="aubadge sum">ملخص</span><span class="aulbl">' + esc(_mlLbl) + '</span></div>' +
                audioPlayer('l:' + g.id + ':' + i + ':s', _sm, 'la-navy')
              : '') +
            (_topNh
              ? '<div class="auhead nahw"><span class="aubadge nahw">نحو</span><span class="aulbl">' + esc(_nhLbl) + '</span></div>' +
                audioPlayer('l:' + g.id + ':' + i + ':n', _nh, 'la-navy')
              : '') +
            (_bl
              ? '<div class="auhead"><span class="aubadge full">بلاغة</span><span class="aulbl">شرح البلاغة</span></div>' +
                audioPlayer('l:' + g.id + ':' + i + ':b', _bl, 'la-navy')
              : '') +
            (c.audioNote ? '<p class="audio-note">' + esc(c.audioNote) + '</p>' : '') + '</div>' });
      }
      var lt = (window.NABD_LISTEN || {})[g.id + ':' + i];
      if (lt && lt.length) {
        secs.push({ id: 'listen', h: 'نصّ الاستماع', open: false,
          body: '<div class="card lsec">' + lt.map(function (x) { return '<p>' + rich(x) + '</p>'; }).join('') + '</div>' });
      }
      /* فيديو الدرس (lazy): مش بنحمّل iframe غير لما الطالب يدوس — والدرس ممكن يكون فيه أكتر من فيديو */
      var vidCardHTML = function (v) {
        var _u = 'https://www.youtube.com/watch?v=' + encodeURIComponent(v.id);
        return '<div class="viditem"><div class="card vidcard" data-yt="' + esc(v.id) + '">' +
          '<a class="vidplay" data-ytlink="1" href="' + _u + '" target="_blank" rel="noopener" aria-label="شوف الشرح كامل على يوتيوب">' +
          '<img src="https://i.ytimg.com/vi/' + esc(v.id) + '/hqdefault.jpg" alt="" loading="lazy" width="480" height="360">' +
          '<span class="vidbtn" aria-hidden="true">\u25B6</span></a></div>' +
          '<a class="vidbar" data-ytlink="1" href="' + _u + '" target="_blank" rel="noopener"><span>شوف الشرح كامل على يوتيوب</span>' +
          '<span class="vibico" aria-hidden="true">\u2197</span></a>' +
          (v.t ? '<p class="vidcap">' + esc(v.t) + '</p>' : '') + '</div>';
      };
      var _vids = (c.videos && c.videos.length) ? c.videos : ((c.video && c.video.id) ? [c.video] : []);
      _vids = _vids.filter(function (v) { return v && v.id; });
      /* كل فيديو في القسم اللي بيخصه: بنطابق عنوان الفيديو مع عنوان القسم،
         واللي ملقاش قسم بيخصه يفضل في بلوك «فيديو الدرس» */
      var _vidFor = {}, _vidsRest = [];
      (function () {
        var vn = function (x) {
          return String(x || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
            .replace(/[\u0649\u064A]/g, '\u064A').replace(/\u0629/g, '\u0647')
            .replace(/[\u00AB\u00BB"'\u061F?:.\u060C\u061B!,]/g, ' ').replace(/\s+/g, ' ').trim();
        };
        _vids.forEach(function (v) {
          var vt = vn(v.t), kk = -1;
          if (v.sec) { (c.sections || []).forEach(function (sec, si) { if (kk < 0 && vn(sec.h) === vn(v.sec)) kk = si; }); }
          if (vt.length >= 4) {
            (c.sections || []).forEach(function (sec, si) {
              if (kk > -1) return;
              var h = vn(sec.h);
              if (h && (h === vt || h.indexOf(vt) > -1 || vt.indexOf(h) > -1)) kk = si;
            });
            if (kk < 0 && /شرح/.test(vt)) (c.sections || []).forEach(function (sec, si) {
              if (kk > -1) return;
              var h = vn(sec.h);
              if (/شرح/.test(h) && !/ملخص|تقييم|تدريب/.test(h)) kk = si;
            });
          }
          if (kk > -1) { (_vidFor[kk] = _vidFor[kk] || []).push(v); } else { _vidsRest.push(v); }
        });
      })();
      if (_vidsRest.length) {
        secs.push({ id: 'video', h: 'فيديو الدرس', open: true, body: _vidsRest.map(vidCardHTML).join('') });
      }
      if (c.goals && c.goals.length) {
        secs.push({ id: 'goals', h: 'أهداف الدرس', open: true,
          body: '<div class="card lsec"><ul class="lgoal">' + c.goals.map(function (x) { return '<li>' + rich(x) + '</li>'; }).join('') + '</ul></div>' });
      }
      var bqStore = [];
      var droppedSec = {};   /* أقسام «تدريبات» بقت كارت فاضي: أسئلتها البنكية تروح للتدريب التفاعلي */
      var allQ = quizItems(g.id, i) || [];
      var _exMounted = false;
      var inlineQ = allQ.filter(function (x) { return x.si !== undefined; });
      c.sections.forEach(function (sec, k) {
        if (introLines && sec === c.sections[0]) return;
        if (/^نصّ الاستماع$/.test((sec.h || '').trim())) return;
        var empty = !((sec.paras && sec.paras.length) || (sec.list && sec.list.length) || (sec.table && sec.table.length) || (sec.dictHeads && sec.dictHeads.length) ||
          (sec.verses && sec.verses.length) || (sec.exercises && sec.exercises.length) || (sec.free && sec.free.length) ||
          (sec.blocks && sec.blocks.length) ||
          (sec.rubric && sec.rubric.rows && sec.rubric.rows.length) || (sec.flow && sec.flow.length) ||
          (_vidFor[k] && _vidFor[k].length));
        if (empty) return;
        /* «تدريبات»: بتتعرض من بيانات الدرس زي باقي الأقسام.
           استثناء واحد: لو الدرس ليه بيانات في محرّك التمارين التفاعلية، المحرّك هو اللي بيعرضها. */
        if ((sec.h || '').trim() === 'تدريبات') {
          if (window.NABD_EX && window.NABD_EX[g.id + ':' + i]) {
            /* الدرس ليه محرّك تمارين تفاعلية: بنسيب كارت فاضي والمحرّك بيركّب فيه، والقسم بيتفتح لوحده */
            _exMounted = true;
            secs.push({ id: 's' + k, h: 'تدريبات', open: false, body: '<div class="card lsec"></div>' });
            return;
          }
        }
        var isNahw = g.id === 'p4' && /نحو/.test(sec.h || '');
        var inner = '<div class="card lsec">';
        if (_ex && sec === _shSec) inner += '<div class="auhead"><span class="aubadge full">شرح</span><span class="aulbl">' + esc(_shLbl) + '</span></div>' + audioPlayer('l:' + g.id + ':' + i, _ex);
        if (_sm && sec === _mlSec) inner += '<div class="auhead sum"><span class="aubadge sum">ملخص</span><span class="aulbl">' + esc(_mlLbl) + '</span></div>' + audioPlayer('l:' + g.id + ':' + i + ':s', _sm, 'la-navy');
        if (_nh && sec === _nhSec) inner += '<div class="auhead nahw"><span class="aubadge nahw">نحو</span><span class="aulbl">' + esc(_nhLbl) + '</span></div>' + audioPlayer('l:' + g.id + ':' + i + ':n', _nh, 'la-navy');
        if (sec.audio) {
          var _sl = secLbl(sec.h);
          inner += '<div class="sharhaudio">' +
            '<button type="button" class="btn btn-sm btn-play" data-sharh-btn="1" data-lbl="' + _sl + '">' +
              secBtnText(_sl) + '</button>' +
            '<audio class="sharh-audio" preload="metadata" src="' + esc(absSrc(sec.audio)) + '" hidden></audio>' +
            '</div>';
        }
        if (sec.blocks && sec.blocks.length) {
          /* كتل مرتّبة: فقرة/جدول/صورة بترتيبها زي الكتاب */
          sec.blocks.forEach(function (B) {
            if (B.type === 'paragraph') {
              inner += '<p' + (isNahw ? ' class="np"' : '') + '>' + rich(B.text, isNahw).replace(/\n/g, '<br>') + '</p>';
            } else if (B.type === 'table' && B.cols) {
              inner += sectionTable({ h: '', cols: B.cols, head: B.head === true, table: B.rows || [] });
            } else if (B.type === 'image' && B.src) {
              inner += '<img src="' + esc(B.src) + '" alt="' + esc(B.alt || '') + '" loading="lazy" style="display:block;width:100%;max-width:100%;height:auto;margin:12px auto 0">';
            }
          });
        } else if (sec.paras) sec.paras.forEach(function (t) { inner += '<p' + (isNahw ? ' class="np"' : '') + '>' + rich(t, isNahw) + '</p>'; });
        /* الأبيات بعد السطر الإرشادي وأسماء الشعراء، وبترسم الشطرين من الداتا زي ما هما */
        if (sec.verses) inner += '<div class="lpoem">' + sec.verses.map(function (v) {
          return '<div class="vpair"><span class="vhalf">' + rich(v[0], isNahw) + '</span>' +
            (v[1] ? '<span class="vhalf">' + rich(v[1], isNahw) + '</span>' : '') + '</div>';
        }).join('') + '</div>';
        var _rubHead = /^(أقيّم|أقيم|أطوّر أدائي|أطور أدائي)/.test((sec.h || '').trim());
        var _rub = (sec.rubric && sec.rubric.rows && sec.rubric.rows.length) ? sec.rubric : ((_rubHead && sec.list) ? { rows: sec.list } : null);
        if (sec.list && sec.list.length && !_rub) inner += '<ul>' + sec.list.map(liParts).reduce(function (a, b) { return a.concat(b); }, []).map(function (t) { return '<li' + (isNahw ? ' class="np"' : '') + '>' + rich(t, isNahw) + '</li>'; }).join('') + '</ul>';
        if (_rub) {
          var _rc = _rub.cols || ['سأحاول مرّة أخرى', 'حقّقت الهدف', 'أظهرت تقدّمًا'];
          inner += '<div class="lrubric" data-rubric="1"><div class="lr-row lr-head"><span class="lr-t">البند</span>' +
            _rc.map(function (c) { return '<span class="lr-c">' + esc(c) + '</span>'; }).join('') + '</div>' +
            _rub.rows.map(function (t, ri) {
              return '<div class="lr-row"><span class="lr-t">' + rich(t) + '</span>' +
                _rc.map(function (c, j) { return '<button type="button" class="lr-cell" data-lr="' + j + '" data-lrr="' + ri + '" aria-label="' + esc(c) + '"></button>'; }).join('') +
                '</div>';
            }).join('') + '</div>';
        }
        var _freeLi = function (t, fi) {
              var fk = g.id + ':' + i + ':' + k + ':' + fi;
              var fstate = (window.NABD_PROGRESS && window.NABD_PROGRESS.assessed) ? window.NABD_PROGRESS.assessed(fk) : '';
              var hasA = !!(t.a && String(t.a).trim());
              return '<li class="bfree-item" data-fk="' + esc(fk) + '"' + (fstate ? ' data-fstate="' + esc(fstate) + '"' : '') + '><div class="bfree-q">' + rich(t.q) + '</div>' +
                '<textarea class="bfree-in" rows="3" placeholder="اكتب إجابتك هنا…" style="display:block;width:100%;max-width:100%;box-sizing:border-box;font-family:inherit;font-size:13.5px;line-height:1.8;padding:9px 11px;border:1px solid rgba(32,56,100,.28);border-radius:10px;background:#fff;color:#2b2a26;resize:vertical"></textarea>' +
                '<div class="bfree-acts">' +
                (hasA ? '<button type="button" class="btn btn-sm" data-free-show="1">قارن إجابتك</button>' : '') +
                '<button type="button" class="btn btn-sm btn-line" data-free-clear="1">امسح إجابتي</button></div>' +
                (hasA ? '<div class="bfree-ans"' + (fstate ? '' : ' hidden') + '><span class="bfree-ans-t">الإجابة النموذجية:</span>' + rich(stripOpenTag(t.a)) +
                '<div class="bfree-grade"><span class="bfree-grade-t">قيّم إجابتك:</span>' +
                '<button type="button" class="btn btn-sm btn-line bfg' + (fstate === 'right' ? ' on-right' : '') + '" data-free-grade="right">أجبت صح</button>' +
                '<button type="button" class="btn btn-sm btn-line bfg' + (fstate === 'review' ? ' on-review' : '') + '" data-free-grade="review">محتاج مراجعة</button></div></div>' : '') + '</li>';
        };
        var _freeBox = function (lis) {
          var _anyAns = lis.some(function (t) { return t && typeof t === 'object' && t.q && t.a; });
          return '<div class="bfree"><span class="bfree-t">' + (_anyAns ? 'أسئلة مفتوحة — اكتب إجابتك ثم اضغط «قارن إجابتك»، وبعدها قيّم نفسك' : 'خانات مفتوحة — اكتب إجابتك هنا') + '</span><ul>' + lis.map(_freeLi).join('') + '</ul></div>';
        };
        var _flow = (sec.flow && sec.flow.length) ? sec.flow : null;
        /* لو الـflow مش مغطّي كل تدريبات القسم: نعرضها كلها في بلوك واحد بدل ما الباقي يختفي */
        var _exCovered = {};
        if (_flow) _flow.forEach(function (t) { var m = /^e(\d+)$/.exec(String(t)); if (m) _exCovered[+m[1]] = 1; });
        var _exMissing = (sec.exercises || []).some(function (x, ix) { return !_exCovered[ix]; });
        if (_exMissing) _flow = null;
        if (_flow) {
          var _runE = [], _runF = [];
          var _flushE = function () {
            if (!_runE.length) return;
            var bi = bqStore.length; bqStore.push(_runE);
            inner += '<div class="bq" data-bq="' + bi + '" data-total="' + _runE.length + '">' + quizShell() + '</div>';
            _runE = [];
          };
          var _flushF = function () {
            if (!_runF.length) return;
            inner += _freeBox(_runF); _runF = [];
          };
          _flow.forEach(function (tok) {
            var mm = /^([ef])(\d+)$/.exec(String(tok));
            if (!mm) return;
            if (mm[1] === 'e') {
              _flushF();
              var it = (sec.exercises || [])[+mm[2]];
              if (it) _runE.push(it);
            } else {
              _flushE();
              var ft = (sec.free || [])[+mm[2]];
              if (ft) _runF.push(ft);
            }
          });
          _flushE(); _flushF();
        }
          var _bare = function (q) {
            /* البادئة والترقيم بيتشالوا من النص الخام الأول — لأن normAr بيحوّل الشرطة لمسافة */
            var raw = String(q || '')
              .replace(/^[\u0660-\u0669\d]+\s*[.)\-]\s*/, '')
              .replace(/^[^—]{1,24}—\s*/, '')
              .replace(/^ما\s+(?=(معنى|مضاد|جمع|مفرد|مفردة|وزن|مصدر|فعل|اسم))/, '');
            return normAr(raw).trim();
          };
        var _freeHtml = '';
        if (!_flow && sec.free && sec.free.length) {
          var freeHtml = '';
          /* نفس السؤال لو بقى موجود كاختيار من متعدد في نفس القسم → يتعرض مرة واحدة بس (الاختيارات) */
          var _exN = (sec.exercises || []).map(function (x) { return _bare(x && x.q); }).filter(Boolean);
          var _isDup = function (q) { var n = _bare(q); return !!n && _exN.indexOf(n) >= 0; };
          sec.free.forEach(function (t, fi) {
            if (t && typeof t === 'object' && t.q && _isDup(t.q)) return;
            if (t && typeof t === 'object' && t.q) {
              var fk = g.id + ':' + i + ':' + k + ':' + fi;
              var fstate = (window.NABD_PROGRESS && window.NABD_PROGRESS.assessed) ? window.NABD_PROGRESS.assessed(fk) : '';
              var hasA = !!(t.a && String(t.a).trim());
              freeHtml += '<li class="bfree-item" data-fk="' + esc(fk) + '"' + (fstate ? ' data-fstate="' + esc(fstate) + '"' : '') + '><div class="bfree-q">' + rich(t.q) + '</div>' +
                '<textarea class="bfree-in" rows="3" placeholder="اكتب إجابتك هنا…" style="display:block;width:100%;max-width:100%;box-sizing:border-box;font-family:inherit;font-size:13.5px;line-height:1.8;padding:9px 11px;border:1px solid rgba(32,56,100,.28);border-radius:10px;background:#fff;color:#2b2a26;resize:vertical"></textarea>' +
                '<div class="bfree-acts">' +
                (hasA ? '<button type="button" class="btn btn-sm" data-free-show="1">قارن إجابتك</button>' : '') +
                '<button type="button" class="btn btn-sm btn-line" data-free-clear="1">امسح إجابتي</button></div>' +
                (hasA ? '<div class="bfree-ans"' + (fstate ? '' : ' hidden') + '><span class="bfree-ans-t">الإجابة النموذجية:</span>' + rich(stripOpenTag(t.a)) +
                '<div class="bfree-grade"><span class="bfree-grade-t">قيّم إجابتك:</span>' +
                '<button type="button" class="btn btn-sm btn-line bfg' + (fstate === 'right' ? ' on-right' : '') + '" data-free-grade="right">أجبت صح</button>' +
                '<button type="button" class="btn btn-sm btn-line bfg' + (fstate === 'review' ? ' on-review' : '') + '" data-free-grade="review">محتاج مراجعة</button></div></div>' : '') + '</li>';
            } else {
              freeHtml += '<li>' + rich(t) + '</li>';
            }
          });
          var _anyAns = sec.free.some(function (t) { return t && typeof t === 'object' && t.q && t.a; });
          _freeHtml = '<div class="bfree"><span class="bfree-t">' + (_anyAns ? 'أسئلة مفتوحة — اكتب إجابتك ثم اضغط «قارن إجابتك»، وبعدها قيّم نفسك' : 'خانات مفتوحة — اكتب إجابتك هنا') + '</span><ul>' + freeHtml + '</ul></div>';
          if (!isShape(sec)) inner += _freeHtml;
        }
        if (sec.dictHeads && sec.dictHeads.length) {
          inner += boxesCard(sec, g.id, i);
        } else if (sec.table && /اصنع قاموسي/.test(normAr(sec.h))) {
          inner += dictTable(sec, g.id, i);
        } else if (sec.table && isShape(sec)) {
          inner += shapeMap(sec);
          if (_freeHtml) inner += _freeHtml;
        } else if (sec.table && sec.table.length) {
          inner += sectionTable(sec);
        }
        /* كل تدريبات القسم تتعرض — حتى لو القسم فيه flow من غير توكنات أسئلة (e) */
        var _flowHasE = !!(sec.flow && sec.flow.length && sec.flow.some(function (t) { return /^e\d+$/.test(String(t)); }));
        if (!_flowHasE && sec.exercises && sec.exercises.length) {
          var bq = bqStore.length;
          bqStore.push(sec.exercises);
          inner += '<div class="bq" data-bq="' + bq + '" data-total="' + sec.exercises.length + '">' + quizShell() + '</div>';
        }
        var _exQ = (sec.exercises || []).filter(function (x) { return x && x.q; }).map(function (x) { return _bare(x.q); });
        var mine = inlineQ.filter(function (x) { return x.si === k && (!x.q || _exQ.indexOf(_bare(x.q)) < 0); });
        if (mine.length) {
          var bi = bqStore.length;
          bqStore.push(mine);
          inner += '<div class="bq bq-inline" data-bq="' + bi + '" data-total="' + mine.length + '">' + quizShell() + '</div>';
        }
        inner += '</div>';
        var secH = /^ملخص النص$/.test((sec.h || '').trim()) ? 'ملخص النصّ' : sec.h;
        var secPageMatch = String(sec.source || '').match(/ص\s*([٠-٩0-9]+(?:\s*[–-]\s*[٠-٩0-9]+)?)/);
        var secPage = secPageMatch && !/ص\s*[٠-٩0-9]/.test(secH || '') ? secPageMatch[1].replace(/\s+/g, '').replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }) : '';
        if (/نصّ الاستماع|نص الاستماع|تفريغ التسجيل/.test(secH)) {
        var lparas = (sec.paras || []).slice();
        if (!lparas.length && sec.list) lparas = sec.list.slice();
        /* لا نصّ استماع في الكتاب: السكشن بيتشال بالكامل */
        if (!lparas.length || lparas.every(function (t) { return /لا نضيف إلى الكتاب ما ليس فيه/.test(String(t)); })) return;
        var _lp = (c.listenAudio || []).map(function (x, xi) {
          return '<div class="la2"><span class="la2l">' + esc(x.label) + '</span>' +
            audioPlayer('la:' + g.id + ':' + i + ':' + xi, x.src) + '</div>';
        }).join('');
        secs.push({ id: 's' + k, h: 'نصّ الاستماع', open: true,
          body: listenCard('l:' + g.id + ':' + i, lparas) + (_lp ? '<div class="laudio2">' + _lp + '</div>' : '') });
        return;
      }
      if (_vidFor[k] && _vidFor[k].length) inner += _vidFor[k].map(vidCardHTML).join('');
      secs.push({ id: 's' + k, h: secH, page: secPage, open: sec.open === false ? false : true, body: inner });
      });
      /* درس ليه بيانات في محرّك التمارين ومفيهوش قسم «تدريبات»: نضيفه آخر الصفحة عشان المحرّك يركّب فيه */
      if (!_exMounted && window.NABD_EX && window.NABD_EX[g.id + ':' + i]) {
        secs.push({ id: 'exs', h: 'تدريبات', open: false, body: '<div class="card lsec"></div>' });
      }

      var unassigned = allQ.filter(function (x) { return x.si === undefined || droppedSec[x.si]; });
      var qn = unassigned.length ? quizCount(g.id, i) : 0;
      out += '<nav class="ltoc" aria-label="فهرس الدرس"><span class="ltoc-t">فهرس الدرس</span><div class="ltoc-list">' +
        secs.map(function (x) { return '<button type="button" class="toc-chip" data-sec="' + x.id + '">' + esc(x.h) + '</button>'; }).join('') +
        (qn ? '<button type="button" class="toc-chip quiz-chip" data-sec="quiz">التدريب التفاعلي · ' + ar(qn) + '</button>' : '') +
        '</div></nav>';

      secs.forEach(function (x) {
        out += '<section class="section" id="' + x.id + '">' +
          '<details class="acc"' + (x.open ? ' open' : '') + '>' +
          '<summary class="section-head"><h2>' + esc(x.h) + '</h2>' +
          (x.page ? '<span class="section-page" dir="rtl">ص' + esc(x.page) + '</span>' : '') +
          '<span class="acc-ic" aria-hidden="true"></span></summary>' +
          x.body + '</details></section>';
      });
      window.__nabdBQ = bqStore;
      if (unassigned.length) out += quizSection(g.id, i);
      out += gameSection(l);
    }

    var _nscard = function (icon, t, sub, attrs) {
      return '<' + (attrs.href ? 'a' : 'button type="button"') + ' class="nscard"' +
        (attrs.href ? ' href="' + attrs.href + '"' : '') +
        (attrs.cc ? ' data-ccg="' + esc(g.id) + '" data-cci="' + i + '"' : '') +
        (attrs.share ? ' data-sharelesson="1"' : '') + '>' +
        '<span class="nsi">' + icon + '</span>' +
        '<span class="nst"><b>' + esc(t) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></' + (attrs.href ? 'a' : 'button') + '>';
    };
    out += '<div class="nsgrid">' +
      _nscard(ICONS.medal, 'شهادة الدرس', 'بعد ما تخلص الدرس', { href: '/' + g.id + '/tests/' + i + '/', cc: 1 }) +
      _nscard(ICONS.share, 'شارك الدرس', 'ابعت الدرس لحد', { share: 1 }) +
      '</div>';
    out += '<div class="lessonnav">' +
      (prev ? '<a class="btn btn-line btn-sm" href="#/lesson/' + g.id + '/' + (i - 1) + '">‹ ' + esc(prev.l.title) + '</a>' : '<span></span>') +
      (next ? '<a class="btn btn-line btn-sm" href="#/lesson/' + g.id + '/' + (i + 1) + '">' + esc(next.l.title) + ' ›</a>' : '<span></span>') +
      '</div>';

    out += '<section class="section"><div class="card">' +
      '<h3 class="cardh">هل تريد التدرب أكثر على هذا الدرس؟</h3>' +
      '<p class="cardsub">تواصل مع الأستاذ على واتساب، أو أرسل سؤالك في جروب ' + esc(g.short) + '.</p>' +
      '<div class="btnrow">' +
        '<a class="btn btn-sm" href="' + D.links.whatsapp.url + '" rel="noopener">' + ICONS.wa + ' واتساب</a>' +
        '<a class="btn btn-line btn-sm" href="' + D.links.telegram.url + '" rel="noopener">' + ICONS.tg + ' التليجرام</a>' +
      '</div></div></section>';

    out += '</div>';
    return out;
  }

  /* ---------------- تدريب تفاعلي ---------------- */

  function QZ() { return window.NABD_QUIZ || {}; }

  /* رقم الشهادة: ثابت لكل (نوع، صف، وحدة، اسم) — نفس الشهادة بتطلع بنفس الرقم */
  function certNo(kind, gid, idx, name) {
    var s2 = kind + '|' + gid + '|' + idx + '|' + (name || ''), h = 0;
    for (var i2 = 0; i2 < s2.length; i2++) { h = (h * 31 + s2.charCodeAt(i2)) % 1000000; }
    return 'NB-' + new Date().getFullYear() + '-' + ('000000' + h).slice(-6);
  }

  /* تصميم شهادة الدرس: ثابت لكل درس على طول — (رقم الصف × ١٢ + رقم الدرس) mod ٩ */
  function lessonDesignKey(gid, idx) {
    var gi = 0, gs = (D.grades || []);
    for (var i = 0; i < gs.length; i++) if (gs[i].id === gid) { gi = i; break; }
    return 'L' + ((((gi * 12) + (idx || 0)) % 9) + 1);
  }

  function quizItems(gid, i) {
    /* سادسة: صفحة الاختبار /p6/tests/<i> بتقرا البنك الكامل p6:test:<i> */
    if (gid === 'p6') {
      var m = (window.location.hash || '').match(/^#\/grade\/p6\/tests\/(\d+)(?:\/|$)/) ||
              (window.location.pathname || '').match(/\/p6\/tests\/(\d+)\/?(?:$|\?)/);
      if (m && Number(m[1]) === Number(i)) {
        var t = QZ()['p6:test:' + i];
        if (t && t.length) return t;
      }
    }
    var it = QZ()[gid + ':' + i];
    return (it && it.length) ? it : null;
  }

  /* اختبار الوحدة: بنك أسئلة مستقل مفتاحه «الصف:unit:رقم الوحدة» */
  function unitQuizItems(gid, ui) {
    var it = QZ()[gid + ':unit:' + ui];
    return (it && it.length) ? it : null;
  }

  /* الاختبار الشامل على المنهج: بنك مستقل مفتاحه «الصف:final» */
  function finalQuizItems(gid) {
    var it = QZ()[gid + ':final'];
    return (it && it.length) ? it : null;
  }

  /* نصّ الاستماع لاختبار الوحدة: مفتاح اختياري «الصف:unit:رقم الوحدة:passage»
     قيمته نصّ واحد أو مصفوفة فقرات — opt-in، وأي وحدة مش مستخدماه زي ما هي */
  /* نصّ قراءة خاص بدرس معيّن: «الصف:lesson:رقم الدرس:passage» — بياخد الأولوية على نصّ الوحدة */
  function lessonPassage(gid, i) {
    var p = QZ()[gid + ':lesson:' + i + ':passage'];
    if (!p) return null;
    if (typeof p === 'string') return p.trim() ? [p] : null;
    if (Object.prototype.toString.call(p) === '[object Array]') {
      var paras = p.filter(function (t) { return t && String(t).trim(); });
      return paras.length ? paras : null;
    }
    return null;
  }

  function unitPassage(gid, ui) {
    var p = QZ()[gid + ':unit:' + ui + ':passage'];
    if (!p) return null;
    if (typeof p === 'string') return p.trim() ? [p] : null;
    if (Object.prototype.toString.call(p) === '[object Array]') {
      var paras = p.filter(function (t) { return t && String(t).trim(); });
      return paras.length ? paras : null;
    }
    return null;
  }

  function passageHTML(paras, key) {
    var head = '', rest = paras;
    /* لو أول سطر عنوان قصير (زي «نص الاستماع: الحفاظ على البيئة») يظهر عنوانًا */
    if (paras.length > 1) {
      var first = String(paras[0]).trim();
      first = first.replace(/^القراءة المتحررة\s*[:：]\s*/, '');
      if (first.length <= 90 && (/^نص/.test(first) || /[:：]/.test(first))) {
        head = '<p class="lpassage-t"><strong>' + rich(first) + '</strong></p>';
        rest = paras.slice(1);
      }
    }
    /* قراءة متحرّرة: الكارت مفتوح من الأول — الطالب لازم يقرأ قبل ما يجاوب */
    return '<section class="section"><div class="section-head"><h2>القراءة المتحررة</h2></div>' +
      '<div class="card lsec">' + head +
      rest.map(function (t) { return '<p>' + rich(String(t)) + '</p>'; }).join('') + '</div></section>';
  }

  function quizShell() {
    /* مفيش خانة اسم ولا شريط طالب جوه كارت التدريب: الاسم مرة واحدة فوق الدرس ومن البروفايل */
    return '<div class="qwrap" data-qwrap hidden>' +
        '<p class="qintro">اختر الإجابة، ويظهر لك التصحيح فورًا. وفي الآخر نتيجتك، وتقدر تعيد التدريب من الأول.</p>' +
        '<div class="qbar"><span class="qcount" data-qcount></span><span class="qscore" data-qscore></span></div>' +
        '<div data-qbody></div>' +
        '<div class="qend" data-qend hidden></div>' +
      '</div>';
  }

  function quizSection(gid, i) {
    var items = quizItems(gid, i);
    if (!items) return '';
    return '<section class="section" id="quiz"><div class="section-head"><h2>تدريب تفاعلي</h2>' +
      '<span class="hint">' + ar(items.length) + ' أسئلة</span></div>' +
      '<div class="card quiz" data-total="' + items.length + '">' + quizShell() +
      '</div></section>';
  }

  function wireQuiz(gid, i) {
    var box = document.querySelector('#quiz .quiz');
    var items = quizItems(gid, i);
    if (box && items) {
      if (!box.innerHTML.replace(/\s/g, '')) box.innerHTML = quizShell();   /* الصفحة الثابتة فيها الحاوية فاضية */
      mountQuiz(box, items, { cert: true, grade: byId(D.grades, gid), index: i, listenKey: 'l:' + gid + ':' + i });
    }
    var boxes = document.querySelectorAll('[data-bq]');
    var store = window.__nabdBQ || [];
    /* أسئلة الكتاب التفاعلية: بتتصحح فورًا، ولما كل مجموعات الدرس تخلص بيتسجل الدرس
       (ونفس عتبة الشهادة ٨٠٪). لو الدرس له «تدريب تفاعلي» أساسي، مفيش تسجيل مزدوج. */
    /* كل درس عنده بنك أسئلة أساسي، فمش بنستثني حد: أسئلة الكتاب بتتسجل برضه
       والتسجيل بياخد الأفضل بين الاتنين. */
    var acc = { gid: gid, idx: i, res: {}, count: 0 };
    for (var k = 0; k < boxes.length; k++) {
      var its = store[parseInt(boxes[k].getAttribute('data-bq'), 10)];
      if (its && its.length) {
        acc.count++;
        mountQuiz(boxes[k], its, { cert: false, inline: true, acc: acc, bi: k });
      }
    }
  }

  function wireFinalQuiz(gid) {
    var box = document.querySelector('[data-ftest]');
    var items = finalQuizItems(gid);
    if (box && items) mountQuiz(box, items, { cert: 'final', grade: byId(D.grades, gid), listenKey: 'f:' + gid });
  }

  function wireUnitQuiz(gid, ui) {
    var box = document.querySelector('[data-utest]');
    var items = unitQuizItems(gid, ui);
    if (box && items) mountQuiz(box, items, { cert: 'unit', grade: byId(D.grades, gid), unitIndex: ui, listenKey: 'u:' + gid + ':' + ui });
  }

  /* ---------- نصّ الاستماع مقفول ---------- */
  /* النصّ ما يظهرش غير بعد ما الطالب يسمع التسجيل كامل أو يجاوب سؤال واحد على الأقل */
  function listenKeyUnlocked(k) { try { return localStorage.getItem('nabd:lunlock:' + k) === '1'; } catch (e) { return false; } }
  function enableListenBox(box) {
    var b = box.querySelector('[data-llisten-show]'), h = box.querySelector('[data-llisten-hint]');
    if (b) { b.disabled = false; if (b.textContent.indexOf('أظهر') < 0) b.textContent = 'أظهر نصّ الاستماع'; }
    if (h) h.hidden = true;
  }
  function unlockListen(k) {
    if (!k) return;
    try { localStorage.setItem('nabd:lunlock:' + k, '1'); } catch (e) {}
    var boxes = document.querySelectorAll('[data-llisten]');
    for (var i2 = 0; i2 < boxes.length; i2++) {
      if (boxes[i2].getAttribute('data-llisten') === k) enableListenBox(boxes[i2]);
    }
  }
  window.NABD_LISTEN_UNLOCK = unlockListen;

  /* يجيب نصّ الاستماع من ملف JSON مرة واحدة، وبعدها بيفضل في الصفحة */
  function loadListenText(body, done) {
    if (!body) return;
    if (body.getAttribute('data-loaded') === '1') { if (done) done(); return; }
    var src = body.getAttribute('data-src');
    if (!src) { if (done) done(); return; }
    body.innerHTML = '<p class="small">جارٍ تحميل النصّ…</p>';
    fetch(src, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    }).then(function (paras) {
      body.innerHTML = (paras || []).map(function (t) { return '<p>' + rich(String(t)) + '</p>'; }).join('');
      body.setAttribute('data-loaded', '1');
      if (done) done();
    }).catch(function () {
      body.innerHTML = '<p class="small">تعذّر تحميل النصّ. حدّث الصفحة وحاول تاني.</p>';
    });
  }

  /* ---------- مشغّل الصوت ---------- */
  var AUDIO_ORIGIN = 'https://nabd-allugha.github.io';
  /* أي مسار صوت نسبي (audio/... أو /audio/...) يتحوّل لمسار مطلق على الموقع،
     لأن التطبيق بيفتح الصفحة من appassets.androidplatform.net والمسار النسبي
     بيتحوّل لعنوان مش موجود. */
  function absSrc(u) {
    if (!u) return u;
    u = String(u);
    if (/^(?:https?:)?\/\//i.test(u) || /^(?:data|blob):/i.test(u)) return u;
    return AUDIO_ORIGIN + '/' + u.replace(/^\/+/, '');
  }
  function audioPlayer(key, src, cls) {
    return '<div class="laudio" data-laudio data-lkey="' + esc(key) + '">' +
      '<button type="button" class="btn btn-sm la-play' + (cls ? ' ' + cls : '') + '" data-la-play>شغّل التسجيل</button>' +
      '<input type="range" class="la-bar" data-la-bar min="0" max="1000" value="0" step="1" aria-label="موضع التسجيل">' +
      '<span class="la-time" data-la-time dir="ltr">٠:٠٠ / ٠:٠٠</span>' +
      '<span class="la-buf" data-la-buf hidden>بيحمّل…</span>' +
      '<span class="la-spd"><button type="button" class="la-spdbtn" data-la-spdbtn aria-label="سرعة التشغيل" aria-haspopup="true">١×</button>' +
        '<span class="la-spdmenu" data-la-spdmenu hidden>' +
          '<button type="button" data-la-spd="0.75">٠٫٧٥×</button>' +
          '<button type="button" data-la-spd="1">١×</button>' +
          '<button type="button" data-la-spd="1.25">١٫٢٥×</button>' +
          '<button type="button" data-la-spd="1.5">١٫٥×</button>' +
          '<button type="button" data-la-spd="2">٢×</button>' +
        '</span></span>' +
      '<audio preload="metadata" playsinline data-la-audio data-lkey="' + esc(key) + '" src="' + esc(absSrc(src)) + '"></audio>' +
      '<p class="small la-err" data-la-err hidden>التسجيل مش بيتحمّل على الشبكة دي. <a data-la-dl href="' + esc(absSrc(src)) + '" download>نزّل التسجيل</a> وشغّله من مشغّل التليفون، أو استعمل المشغّل تحت.</p>' +
      '</div>';
  }
  function fmtTime(s) {
    if (!isFinite(s) || s < 0) s = 0;
    var m = Math.floor(s / 60), r = Math.floor(s % 60);
    return m + ':' + (r < 10 ? '0' : '') + r;
  }
  function wireAudio() {
    var boxes = document.querySelectorAll('[data-laudio]');
    for (var i = 0; i < boxes.length; i++) {
      (function (box) {
        if (box.getAttribute('data-wired') === '1') return;   /* ما نربطش نفس العنصر مرتين */
        box.setAttribute('data-wired', '1');
        var a = box.querySelector('[data-la-audio]');
        var b = box.querySelector('[data-la-play]');
        var bar = box.querySelector('[data-la-bar]');
        var tm = box.querySelector('[data-la-time]');
        var err = box.querySelector('[data-la-err]');
        var buf = box.querySelector('[data-la-buf]');
        var retried = false, userPaused = false;
        var spdBtn = box.querySelector('[data-la-spdbtn]');
        var spdMenu = box.querySelector('[data-la-spdmenu]');
        var curRate = 1;
        function rateLabel(v) {
          var m = { '0.75': '٠٫٧٥×', '1': '١×', '1.25': '١٫٢٥×', '1.5': '١٫٥×', '2': '٢×' };
          return m[String(v)] || (v + '×');
        }
        function applyRate(v, save) {
          curRate = v;
          try { a.playbackRate = v; } catch (e) {}
          if (spdBtn) spdBtn.textContent = rateLabel(v);
          if (spdMenu) {
            var bs = spdMenu.querySelectorAll('[data-la-spd]');
            for (var q = 0; q < bs.length; q++) bs[q].setAttribute('aria-current', String(bs[q].getAttribute('data-la-spd')) === String(v) ? 'true' : 'false');
          }
          if (save) { try { localStorage.setItem('nabd:rate', String(v)); } catch (e) {} }
        }
        var savedRate = 1;
        try { savedRate = parseFloat(localStorage.getItem('nabd:rate') || '1') || 1; } catch (e) {}
        applyRate(savedRate, false);
        if (spdBtn && spdMenu) {
          spdBtn.addEventListener('click', function (ev) { ev.stopPropagation(); spdMenu.hidden = !spdMenu.hidden; });
          spdMenu.addEventListener('click', function (ev) {
            var t = ev.target.closest ? ev.target.closest('[data-la-spd]') : null;
            if (!t) return;
            applyRate(parseFloat(t.getAttribute('data-la-spd')) || 1, true);
            spdMenu.hidden = true;
          });
          document.addEventListener('click', function () { spdMenu.hidden = true; });
        }
        if (!a || !b) return;
        function paint() {
          if (tm) tm.textContent = fmtTime(a.currentTime) + ' / ' + fmtTime(a.duration);
          if (bar && a.duration) bar.value = String(Math.round((a.currentTime / a.duration) * 1000));
        }
        function buffering(on) { if (buf) buf.hidden = !on; }
        var timeout = null;
        function fail() { buffering(false); if (err) err.hidden = false; b.textContent = 'التسجيل مش بيتحمّل'; }
        b.addEventListener('click', function () {
          if (a.paused) {
            userPaused = false;
            buffering(true);
            if (!a.getAttribute('data-started')) { a.setAttribute('data-started', '1'); try { a.load(); } catch (e) {} }
            clearTimeout(timeout);
            timeout = setTimeout(function () {
              if (a.readyState < 1 && a.currentTime === 0) fail();   /* ٢٠ ثانية من غير بيانات = الشبكة مش قادرة */
            }, 20000);
            var pr = a.play();
            if (pr && pr.catch) pr.catch(function () { buffering(false); if (err) err.hidden = false; });
          } else {
            userPaused = true;
            buffering(false);
            a.pause();
          }
        });
        a.addEventListener('play', function () { try { a.playbackRate = curRate; } catch (e) {} b.textContent = 'إيقاف'; if (err) err.hidden = true; b.disabled = false; });
        a.addEventListener('playing', function () { buffering(false); clearTimeout(timeout); b.textContent = 'إيقاف'; });
        a.addEventListener('progress', function () {
          if (!buf || buf.hidden) return;
          try {
            if (a.buffered && a.buffered.length && a.duration) {
              var pct = Math.min(99, Math.round((a.buffered.end(a.buffered.length - 1) / a.duration) * 100));
              buf.textContent = 'بيحمّل… ' + pct + '٪';
            }
          } catch (e) {}
        });
        a.addEventListener('waiting', function () { if (!userPaused) buffering(true); });
        a.addEventListener('stalled', function () { if (!userPaused) buffering(true); });
        a.addEventListener('canplay', function () { buffering(false); });
        /* الإيقاف الحقيقي بس هو اللي بيرجّع النصّ — مش الـbuffering */
        a.addEventListener('pause', function () { if (!userPaused) buffering(true); else { buffering(false); b.textContent = 'شغّل التسجيل'; } });
        a.addEventListener('ended', function () { userPaused = false; buffering(false); b.textContent = 'شغّل التسجيل'; });
        a.addEventListener('timeupdate', paint);
        a.addEventListener('loadedmetadata', paint);
        a.addEventListener('durationchange', paint);
        setTimeout(paint, 400);
        setTimeout(paint, 1500);
        a.addEventListener('error', function () {
          if (!retried && a.getAttribute('src')) {
            retried = true;
            var s = a.getAttribute('src');
            a.setAttribute('src', s + (s.indexOf('?') >= 0 ? '&' : '?') + 'r=1');
            try { a.load(); } catch (e) {}
            return;
          }
          buffering(false);
          if (err) err.hidden = false;
        });
        if (bar) bar.addEventListener('input', function () {
          if (a.duration) a.currentTime = (Number(bar.value) / 1000) * a.duration;
        });
        paint();
      })(boxes[i]);
    }
  }

  function wireListen() {
    wireAudio();
    var boxes = document.querySelectorAll('[data-llisten]');
    for (var i2 = 0; i2 < boxes.length; i2++) {
      (function (box) {
        var key = box.getAttribute('data-llisten');
        var b = box.querySelector('[data-llisten-show]');
        var body = box.querySelector('[data-llisten-body]');
        if (listenKeyUnlocked(key)) { enableListenBox(box); loadListenText(body); }
        if (b && body) b.addEventListener('click', function () {
          if (b.disabled) return;
          if (body.hasAttribute('hidden')) {
            loadListenText(body, function () {
              body.removeAttribute('hidden');
              b.textContent = 'إخفاء نصّ الاستماع';
            });
          } else { body.setAttribute('hidden', ''); b.textContent = 'أظهر نصّ الاستماع'; }
        });
      })(boxes[i2]);
    }
    var auds = document.querySelectorAll('audio[data-lkey]');
    for (var j = 0; j < auds.length; j++) {
      (function (a) {
        a.addEventListener('ended', function () { unlockListen(a.getAttribute('data-lkey')); });
        a.addEventListener('timeupdate', function () {
          if (a.duration && a.currentTime >= a.duration - 0.6) unlockListen(a.getAttribute('data-lkey'));
        });
      })(auds[j]);
    }
  }

  /* بطاقة النصّ المقفول */
  /* النصّ نفسه مش بيتحط في الـHTML: بيتحمّل من /listen/<key>.json بعد ما القفل يتفتح */
  function listenSrc(key) { return '/listen/' + String(key).replace(/:/g, '-') + '.json'; }
  function listenCard(key, paras, opt) {
    var o = opt || {};
    return '<div class="card lsec llisten" data-llisten="' + esc(key) + '">' +
      '<p class="llisten-hint" data-llisten-hint>' + esc(o.hint || 'اسمع التسجيل الأول، وبعدها يفتح النصّ.') + '</p>' +
      '<button type="button" class="btn btn-sm" data-llisten-show disabled>' + esc(o.label || 'اسمع الأول وأجب') + '</button>' +
      '<div class="llisten-body" data-llisten-body data-src="' + esc(listenSrc(key)) + '" hidden></div></div>';
  }

  function mountQuiz(box, items, cfg) {
    cfg = cfg || {};
    var body = box.querySelector('[data-qbody]');
    var countEl = box.querySelector('[data-qcount]');
    var scoreEl = box.querySelector('[data-qscore]');
    var endEl = box.querySelector('[data-qend]');
    var idx = 0, right = 0, answered = false;
    var g = cfg.grade || { id: '', label: '' };

    var gate = box.querySelector('[data-qgate]');
    var wrap = box.querySelector('[data-qwrap]');
    var nameInput = box.querySelector('#qname');
    var nameErr = box.querySelector('[data-qgerr]');
    var whoEl = box.querySelector('[data-qwho]');

    function getName() { try { return localStorage.getItem('nabd:student') || ''; } catch (e) { return ''; } }
    function setName(v) { try { localStorage.setItem('nabd:student', v); } catch (e) {} }

    function openQuiz() {
      if (scoreEl && !answered) scoreEl.textContent = '';
      if (whoEl) whoEl.textContent = getName() || 'ضيف';
      if (gate) gate.hidden = true;
      if (wrap) wrap.hidden = false;
      if (!body.innerHTML) draw();
    }

    function showGate() {
      if (gate) gate.hidden = false;
      if (wrap) wrap.hidden = true;
      if (nameInput) { nameInput.value = getName(); nameInput.focus(); }
    }

    var startBtn = box.querySelector('[data-qstart]');
    if (startBtn) startBtn.addEventListener('click', function () {
      var v = (nameInput.value || '').trim().replace(/\s+/g, ' ');
      if (v.length < 2) { if (nameErr) nameErr.hidden = false; nameInput.focus(); return; }
      if (nameErr) nameErr.hidden = true;
      setName(v); openQuiz();
      try { window.dispatchEvent(new Event('nabd:name')); } catch (e) {}
    });
    window.addEventListener('nabd:name', function () {
      if (getName() && gate && !gate.hidden) openQuiz();
    });
    if (nameInput) nameInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); if (startBtn) startBtn.click(); }
    });
    var chg = box.querySelector('[data-qchange]');
    if (chg) chg.addEventListener('click', showGate);

    /* مفيش خانة اسم جوه الدروس: الاسم من البروفايل، واللي ملهوش اسم بيدخل كضيف */
    openQuiz();

    function draw() {
      answered = false;
      var q = items[idx];
      countEl.textContent = 'سؤال ' + ar(idx + 1) + ' من ' + ar(items.length);
      /* شيب النتيجة يفضل فاضي لحد أول إجابة */
      scoreEl.textContent = idx === 0 ? '' : ar(right) + ' صح';
      var ord = q.o.map(function (t, k) { return k; });
      for (var oi = ord.length - 1; oi > 0; oi--) { var oj = Math.floor(Math.random() * (oi + 1)); var ot = ord[oi]; ord[oi] = ord[oj]; ord[oj] = ot; }
      /* سؤال ترتيب: خياراته أرقام ترتيب بس — يتكتب «التَّرْتِيب: ٣» ويتشال البَدج الرقمي */
      var _bare = String(q.q || '').replace(/[\u064B-\u0652\u0670]/g, '');
      var ordMode = /رقم ورود/.test(_bare) && q.o.length > 1 && q.o.every(function (t) {
        return /^[\u0660-\u0669\d]+$/.test(String(t).trim());
      });
      var opts = ord.map(function (k, n) {
        return '<button type="button" class="qopt' + (ordMode ? ' qord' : '') + '" data-nosound data-k="' + k + '">' +
          (ordMode ? '' : '<span class="qkey">' + ar(n + 1) + '</span>') +
          '<span class="qtext">' + (ordMode ? 'التَّرْتِيب: ' + rich(q.o[k]) : rich(q.o[k])) + '</span></button>';
      }).join('');
      var _qq = String(q.q || '').replace(/^\s*[٠-٩\d]+\s*[.\-)\u066B]\s*/, '');
      body.innerHTML = '<h3 class="qq">' + rich(_qq) + '</h3>' +
        '<div class="qopts">' + opts + '</div>' +
        '<div class="qwhy" hidden></div>' +
        '<div class="qnav"><button type="button" class="btn btn-sm" data-qnext hidden>' +
        (idx === items.length - 1 ? 'شوف النتيجة' : 'السؤال التالي') + '</button></div>';

      var btns = body.querySelectorAll('.qopt');
      for (var b = 0; b < btns.length; b++) {
        btns[b].addEventListener('click', function () { pick(this, q); });
      }
      var nx = body.querySelector('[data-qnext]');
      if (nx) nx.addEventListener('click', function () {
        idx++;
        if (idx >= items.length) finish(); else draw();
      });
    }

    function pick(btn, q) {
      if (answered) return;
      answered = true;
      if (window.NABD_LISTEN_UNLOCK && cfg.listenKey) window.NABD_LISTEN_UNLOCK(cfg.listenKey);
      var k = parseInt(btn.getAttribute('data-k'), 10);
      var opts = body.querySelectorAll('.qopt');
      for (var b = 0; b < opts.length; b++) {
        var kk = parseInt(opts[b].getAttribute('data-k'), 10);
        opts[b].disabled = true;
        if (kk === q.a) opts[b].classList.add('ok');
      }
      var ok = k === q.a;
      var S = window.NABD_SOUND;
      if (S) { if (ok) { if (S.correct) S.correct(); } else { if (S.wrong) S.wrong(); } }
      if (ok) right++;
      else btn.classList.add('bad');
      scoreEl.textContent = ar(right) + ' صح';
      var why = body.querySelector('.qwhy');
      why.hidden = false;
      why.className = 'qwhy ' + (ok ? 'good' : 'wrong');
      why.innerHTML = '<strong>' + (ok ? 'إجابة صحيحة.' : 'إجابة غير صحيحة.') + '</strong> ' + rich(q.w);
      var nx = body.querySelector('[data-qnext]');
      if (nx) nx.hidden = false;
    }

    function pctOf() { return Math.round(right * 100 / items.length); }

    function finish() {
      body.innerHTML = '';
      countEl.textContent = 'خلصت التدريب';
      scoreEl.textContent = ar(pctOf()) + '٪';
      endEl.hidden = false;
      var pct = Math.round(right * 100 / items.length);
      if (window.NABD_PROGRESS && cfg.cert) {
        try {
          var pgid = g.id || '';
          var need = 80;
          if (cfg.cert === 'unit') {
            var uu0 = (g.units && g.units[cfg.unitIndex]) || {};
            window.NABD_PROGRESS.quiz({ key: 'U:' + pgid + ':' + cfg.unitIndex, kind: 'unit', grade: pgid,
              gradeLabel: g.label || '', unit: uu0.title || '', pct: pct, right: right, total: items.length, date: Date.now() });
            if (pct >= need) window.NABD_PROGRESS.cert({ kind: 'unit', title: 'شهادة إتمام الوحدة',
              grade: pgid, gradeLabel: g.label || '', unit: uu0.title || '',
              testName: 'اختبار ' + (uu0.title || 'الوحدة'), design: 'unit' + (cfg.unitIndex + 1),
              certNo: certNo('U', pgid, cfg.unitIndex, getName()),
              score: ar(right) + ' من ' + ar(items.length), pct: pct, date: Date.now() });
          } else if (cfg.cert === 'final') {
            window.NABD_PROGRESS.quiz({ key: 'F:' + pgid, kind: 'final', grade: pgid, gradeLabel: g.label || '',
              pct: pct, right: right, total: items.length, date: Date.now() });
            if (pct >= need) window.NABD_PROGRESS.cert({ kind: 'final', title: 'شهادة إتمام المنهج',
              grade: pgid, gradeLabel: g.label || '',
              testName: 'الاختبار الشامل على المنهج كله', design: 'final',
              certNo: certNo('F', pgid, 0, getName()),
              score: ar(right) + ' من ' + ar(items.length), pct: pct, date: Date.now() });
          } else {
            var c0 = flatLessons(g)[cfg.index] || { l: {}, unit: {} };
            window.NABD_PROGRESS.quiz({ key: 'L:' + pgid + ':' + cfg.index, kind: 'lesson', grade: pgid,
              gradeLabel: g.label || '', lesson: c0.l.title || '', unit: c0.unit.title || '', index: cfg.index,
              pct: pct, right: right, total: items.length, date: Date.now() });
            if (pct >= need) window.NABD_PROGRESS.cert({ kind: 'lesson', title: 'شهادة تقدير',
              grade: pgid, gradeLabel: g.label || '', lesson: c0.l.title || '', unit: c0.unit.title || '',
              level: pct >= 80 ? 'بدرجة تفوق' : 'إتمام التدريب',
              score: ar(right) + ' من ' + ar(items.length), pct: pct, date: Date.now() });
          }
        } catch (e) {}
      }
      if (cfg.inline && cfg.acc && window.NABD_PROGRESS) {
        try {
          var A = cfg.acc;
          A.res[cfg.bi] = { r: right, t: items.length };
          var doneN = 0, totR = 0, totT = 0;
          for (var kk in A.res) { if (A.res.hasOwnProperty(kk)) { doneN++; totR += A.res[kk].r; totT += A.res[kk].t; } }
          if (doneN >= A.count && totT > 0) {
            A.right = totR; A.total = totT;
            var Ag = byId(D.grades, A.gid) || {};
            var Ac = flatLessons(Ag)[A.idx] || { l: {}, unit: {} };
            var Apct = Math.round(A.right * 100 / A.total);
            window.NABD_PROGRESS.quiz({ key: 'L:' + A.gid + ':' + A.idx, kind: 'lesson', grade: A.gid,
              gradeLabel: Ag.label || '', lesson: Ac.l.title || '', unit: Ac.unit.title || '', index: A.idx,
              pct: Apct, right: A.right, total: A.total, date: Date.now() });
            if (Apct >= 80) window.NABD_PROGRESS.cert({ kind: 'lesson', title: 'شهادة تقدير',
              grade: A.gid, gradeLabel: Ag.label || '', lesson: Ac.l.title || '', unit: Ac.unit.title || '',
              level: 'بدرجة تفوق', score: ar(A.right) + ' من ' + ar(A.total), pct: Apct, date: Date.now() });
          }
        } catch (e2) {}
      }
      var msg = pct >= 80 ? 'ممتاز! إجاباتك قوية.' :
        (pct >= 50 ? 'كويس، ومحتاج تراجع الأسئلة اللي غلطت فيها.' : 'راجع الدرس تاني، وبعدين أعد التدريب.');
      var head = '<p class="qres">نتيجتك: <strong>' + ar(right) + ' من ' + ar(items.length) + '</strong> ' +
        '<span class="qpct">(' + ar(pct) + '٪)</span></p>' +
        '<p class="qmsg">' + esc(msg) + '</p>';

      function wireCert(cv, fname) {
        var saveBtn = endEl.querySelector('[data-csave]');
        if (saveBtn) saveBtn.addEventListener('click', function () {
          cv.toBlob(function (blob) {
            if (!blob) return;
            var a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = fname + '-' + (getName() || 'الطالب') + '.png';
            document.body.appendChild(a); a.click();
            setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 4000);
          }, 'image/png');
        });
        var printBtn = endEl.querySelector('[data-cprint]');
        if (printBtn) printBtn.addEventListener('click', function () {
          var w = window.open('', '_blank');
          if (!w) return;
          var img = cv.toDataURL('image/png');
          w.document.write('<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>شهادة</title>' +
            '<style>@page{size:A4 landscape;margin:8mm}body{margin:0;display:grid;place-items:center;background:#fff}img{width:100%;max-width:100%;height:auto}</style>' +
            '</head><body><img src="' + img + '" onload="window.focus();window.print()"></body></html>');
          w.document.close();
        });
      }

      function showCert(data, fname) {
        endEl.innerHTML = head +
          '<div class="qcertbox">' +
            '<canvas class="qcert" data-qcert aria-label="شهادة"></canvas>' +
            '<div class="btnrow qcertbtns">' +
              '<button type="button" class="btn btn-sm" data-csave>حفظ الشهادة كصورة</button>' +
              '<button type="button" class="btn btn-line btn-sm" data-cprint>طباعة / PDF</button>' +
            '</div>' +
            '<p class="qchint">الصورة بتتحفظ في صور جهازك، والطباعة بتطلع PDF من الموبايل.</p>' +
          '</div>' +
          '<div class="btnrow"><button type="button" class="btn btn-line btn-sm" data-qagain>إعادة المحاولة</button></div>';
        var cv = endEl.querySelector('[data-qcert]');
        if (window.NABD_CERT && cv) {
          window.NABD_CERT.render(cv, data);
          if (data.variant === 'unit') cv.classList.add('qcert-unit');
          wireCert(cv, fname);
        }
      }

      if (!cfg.cert) {
        endEl.innerHTML = head +
          '<div class="btnrow"><button type="button" class="btn btn-sm" data-qagain>إعادة المحاولة</button></div>';
      } else if (pct < 80) {
        var need = 80;
        var cname = cfg.cert === 'final' ? 'شهادة إتمام المنهج' : (cfg.cert === 'unit' ? 'شهادة إتمام الوحدة' : 'الشهادة');
        var cwhat = cfg.cert === 'final' ? 'المنهج كله وأعد الاختبار' : (cfg.cert === 'unit' ? 'دروس الوحدة وأعد الاختبار' : 'الدرس وأعد التدريب');
        endEl.innerHTML = head +
          '<div class="qtry"><strong>فاضل شوية على الشهادة، حاول تاني</strong>' +
          '<span>' + cname + ' بتطلع من ' + ar(need) + '٪ وطالع، ونتيجتك ' + ar(pct) + '٪. راجع ' + cwhat + '، وأنت قريب.' +
          '</span></div>' +
          '<div class="btnrow"><button type="button" class="btn btn-sm" data-qagain>إعادة المحاولة</button></div>';
      } else if (cfg.cert === 'unit' || cfg.cert === 'final') {
        var isU = cfg.cert === 'unit';
        var uu = isU ? (g.units[cfg.unitIndex] || { title: '' }) : null;
        showCert({
          variant: isU ? 'unit' : 'final',
          title: isU ? 'شهادة إتمام الوحدة' : 'شهادة إتمام المنهج',
          name: certName(),
          testName: isU ? ('اختبار ' + (uu.title || 'الوحدة')) : 'الاختبار الشامل على المنهج كله',
          design: isU ? ('unit' + (cfg.unitIndex + 1)) : 'final',
          certNo: certNo(isU ? 'U' : 'F', g.id, isU ? cfg.unitIndex : 0, getName()),
          pct: pct,
          date: window.NABD_CERT.today()
        }, isU ? 'شهادة-إتمام-وحدة' : 'شهادة-إتمام-المنهج');
      } else {
        var all = flatLessons(g), cur = all[cfg.index];
        var lk = lessonDesignKey(g.id, cfg.index);
        showCert({
          title: 'شهادة تقدير',
          subtitle: pct >= 80 ? 'بدرجة تفوق' : 'إتمام التدريب',
          name: certName(),
          lesson: cur ? cur.l.title : '',
          unit: cur ? cur.unit.title : '',
          grant: 'تمنح هذه الشهادة إلى',
          sentence: 'لإتمامه اختبار درس «' + (cur ? cur.l.title : '') + '» بنجاح',
          gradeLine: (g.label || '') + ' — اللغة العربية: ' + (D.meta.term || ''),
          line1: 'لأدائه تدريب درس «' + (cur ? cur.l.title : '') + '»',
          line2: (g.label || '') + ' — ' + (cur ? cur.unit.title : '') + ' — اللغة العربية، ' + (D.meta.term || ''),
          score: ar(right) + ' من ' + ar(items.length) + ' (' + ar(pct) + '٪)',
          pct: pct,
          date: window.NABD_CERT.today(),
          dateMs: Date.now(),
          design: (window.NABD_CERT && window.NABD_CERT.designs[lk]) ? lk : (pct >= 80 ? 'teacher' : 'classic'),
          theme: window.NABD_CERT.theme(g.id)
        }, 'شهادة');
      }
      endEl.querySelector('[data-qagain]').addEventListener('click', function () {
        idx = 0; right = 0; endEl.hidden = true; endEl.innerHTML = ''; draw();
      });
    }
  }


  var GTABS = [['lessons', 'الدروس'], ['tests', 'الاختبارات'], ['games', 'الألعاب'], ['review', 'المراجعة']];

  function gradeTabs(g, tab) {
    var cur = tab || 'lessons';
    return '<nav class="gtabs" aria-label="أقسام الصف">' + GTABS.map(function (t) {
      var href = '#/grade/' + g.id + (t[0] === 'lessons' ? '' : '/' + t[0]);
      return '<a class="gtab' + (cur === t[0] ? ' on' : '') + '" href="' + href + '">' + t[1] + '</a>';
    }).join('') + '</nav>';
  }

  function gradeFlat(g) {
    var arr = [];
    g.units.forEach(function (u) { u.lessons.forEach(function (l) { var _i = arr.length; arr.push({ u: u, l: l, i: _i }); }); });
    return arr;
  }

  /* فهرس الألعاب: window.NABD_GAME_INDEX = {"p3:0": {n:13, t:["match",...]}} — بيتولّد وقت البناء
     من نفس اللعبات اللي ليها صفحات تحت /games/<type>/<gid>/<idx>/ */
  function gameIndexRec(gid, i) {
    var ix = window.NABD_GAME_INDEX;
    return (ix && ix[gid + ':' + i]) || null;
  }

  function gamesTab(g) {
    var out = '';
    var flat = gradeFlat(g);
    var any = 0;
    g.units.forEach(function (u) {
      var rows = '';
      flat.forEach(function (x) {
        if (x.u !== u) return;
        var rec = gameIndexRec(g.id, x.i);
        var gs = gamesFor(x.l);
        var n = rec && rec.n ? rec.n : gs.length;
        if (!n) return;
        any++;
        var labels = (rec && rec.t && rec.t.length)
          ? rec.t.map(function (t) { return gameIcon(t) + esc(gameLabel(t)); }).join('')
          : gs.map(function (gm) { return gameIcon(gm.type) + esc(gameLabel(gm.type)); }).join('');
        rows += '<li><a class="rowlink" href="#/grade/' + g.id + '/games/' + x.i + '">' +
          '<span class="rl-t">' + esc(x.l.title) + '</span>' +
          '<span class="rl-m">' + arCount(n,'game') + ' — ' + labels + '</span></a></li>';
      });
      if (rows) out += '<div class="unit open"><div class="unit-head static"><span class="utitle">' + esc(u.title) + '</span>' +
        '<span class="ucount">' + ar((rows.match(/rowlink/g) || []).length) + ' ألعاب</span></div>' +
        '<div class="unit-body"><ul class="rowlist">' + rows + '</ul></div></div>';
    });
    if (!any) {
      if (window.__NABD_GIX_FAILED) {
        return '<section class="section"><div class="note">' + ICONS.info +
          '<span>مش قادرين نحمّل ألعاب الصف دلوقتي. جرّب تحدّث الصفحة أو ارجع للدرس وتعالَ تاني.</span></div></section>';
      }
      return '<section class="section"><div class="note">' + ICONS.info + '<span>ألعاب هذا الصف قيد الإعداد.</span></div></section>';
    }
    return '<section class="section"><div class="section-head"><h2>ألعاب الصف</h2><span class="hint">أربع ألعاب أو أكثر على كل درس، وكل لعبة على محتوى الدرس نفسه</span></div>' + out + '</section>';
  }

  function testsTab(g) {
    var out = '';
    var flat = gradeFlat(g);
    var any = 0;
    g.units.forEach(function (u) {
      var rows = '';
      flat.forEach(function (x) {
        if (x.u !== u) return;
        var qn = quizCount(g.id, x.i);
        var bq = 0;
        ((x.l.content && x.l.content.sections) || []).forEach(function (s) { if (s.exercises) bq += s.exercises.length; });
        if (!qn && !bq) return;
        any++;
        var bits = [];
        if (qn) bits.push('تدريب تفاعلي · ' + arCount(qn,'question'));
        if (bq) bits.push('تدريبات · ' + arCount(bq,'question'));
        rows += '<li><a class="rowlink" href="#/grade/' + g.id + '/tests/' + x.i + '">' +
          '<span class="rl-t">' + esc(x.l.title) + '</span>' +
          '<span class="rl-m">' + esc(bits.join(' — ')) + '</span></a></li>';
      });
      if (rows) out += '<div class="unit open"><div class="unit-head static"><span class="utitle">' + esc(u.title) + '</span>' +
        '<span class="ucount">' + ar((rows.match(/rowlink/g) || []).length) + ' تدريبات</span></div>' +
        '<div class="unit-body"><ul class="rowlist">' + rows + '</ul></div></div>';
    });
    var ub = '';
    var QC = window.NABD_QC || {};
    g.units.forEach(function (u, ui) {
      var uqN = QC[g.id + ':unit:' + ui] || 0;
      ub += '<a class="card rcard rlink" href="#/grade/' + g.id + '/tests/unit/' + ui + '">' +
        '<h3 class="cardh">اختبار ' + esc(u.title) + '</h3>' +
        '<p class="cardsub">' + (uqN
          ? 'أسئلة شاملة على الوحدة كلها، وبعد ما تخلصها بنسبة ٨٠٪ أو أكتر تطلع لك شهادة إتمام الوحدة.'
          : 'اختبار شامل على الوحدة، وبعده شهادة إتمام الوحدة.') + '</p>' +
        (uqN ? '<span class="soon ready">' + ar(uqN) + ' سؤال</span>' : '<span class="soon">قريب</span>') +
        '</a>';
    });
    var fqN = QC[g.id + ':final'] || 0;
    if (fqN >= 4) {
      ub += '<a class="card rcard rlink" href="#/grade/' + g.id + '/tests/final">' +
        '<h3 class="cardh">الاختبار الشامل على المنهج كله</h3>' +
        '<p class="cardsub">أسئلة على وحدات الترم الثلاثة، وبعده شهادة إتمام المنهج.</p>' +
        '<span class="soon ready">' + ar(fqN) + ' سؤال</span></a>';
    }
    var unitSec = '<section class="section"><div class="section-head"><h2>اختبارات الوحدات</h2>' +
      '<span class="hint">اختبار شامل لكل وحدة، وبعده شهادة إتمام</span></div>' +
      '<div class="grid grid-2">' + ub + '</div></section>';

    if (!any) return unitSec + '<section class="section"><div class="note">' + ICONS.info + '<span>اختبارات الدروس لهذا الصف قيد الإعداد.</span></div></section>';
    return unitSec + '<section class="section"><div class="section-head"><h2>اختبارات الدروس</h2><span class="hint">أسئلة تفاعلية بمصدر وصفحة</span></div>' + out + '</section>';
  }

  function reviewTab(g) {
    var cards = '';
    g.units.forEach(function (u) {
      cards += '<a class="card rcard rlink" href="#/grade/' + g.id + '/review/' + g.units.indexOf(u) + '">' +
        '<h3 class="cardh">مراجعة ' + esc(u.title) + '</h3>' +
        '<p class="cardsub">مراجعة شاملة على الوحدة: ملخص، ومفردات، وقواعد، ثم تدريبات اختيار وأكمل ووصل وأسئلة امتحانية بنموذج إجابة.</p>' +
        (reviewEntry(g.id, String(g.units.indexOf(u))) ? '<span class="soon ready">مفتوحة</span>' : '<span class="soon">قريب</span>') + '</a>';
    });
    cards += '<a class="card rcard rlink" href="#/grade/' + g.id + '/review/all"><h3 class="cardh">مراجعة المنهج كله</h3>' +
      '<p class="cardsub">مراجعة نهائية على وحدات الترم الأول كلها: خلاصة القواعد والإملاء والتعبير والنصوص، ثم تدريبات وأسئلة امتحانية.</p>' +
      (reviewEntry(g.id, 'all') ? '<span class="soon ready">مفتوحة</span>' : '<span class="soon">قريب</span>') + '</a>';
    (function () {
      var R = window.NABD_REVIEWS || {}, ex = R[g.id] || {};
      Object.keys(ex).forEach(function (k) {
        if (/^u\d+$/.test(k) || k === 'final' || !ex[k]) return;
        cards += '<a class="card rcard rlink" href="#/grade/' + g.id + '/review/' + k + '"><h3 class="cardh">' + esc(ex[k].title || 'مراجعة') + '</h3>' +
          '<p class="cardsub">' + esc(ex[k].desc || 'صفحة مراجعة إضافية على المنهج.') + '</p><span class="soon ready">مفتوحة</span></a>';
      });
    })();
    return '<section class="section"><div class="section-head"><h2>المراجعة</h2><span class="hint">مراجعة عامة لكل وحدة، ومراجعة على المنهج كله</span></div>' +
            cards + '</section>';
  }

  function backToTab(g, tab) {
    var names = { games: 'الألعاب', tests: 'الاختبارات', review: 'المراجعة' };
    return '<a class="backtab" href="#/grade/' + g.id + '/' + tab + '">→ رجوع لـ' + (names[tab] || 'الصف') + '</a>';
  }

  function gameOne(g, sub) {
    var flat = gradeFlat(g);
    var i0 = parseInt(sub, 10);
    var x = flat[i0];
    if (!x) return notFound();
    var gs = gamesFor(x.l);
    var rec = gameIndexRec(g.id, i0);
    window.__nabdGameCtx = { grade: g.id, lesson: x.l.title, index: i0 };
    window.__nabdAutoStart = true;
    var head = '<div class="view">' + backToTab(g, 'games') +
      '<p class="crumbs"><a href="#/grade/' + g.id + '/games">الألعاب</a> / ' + esc(x.l.title) + '</p>' +
      '<h1 class="page-title">' + esc(x.l.title) + '</h1>' +
      '<p class="page-sub">' + arCount((rec && rec.n) || gs.length, 'game') + ' · ' + esc(x.u.title) + '</p>';
    /* عندنا فهرس الصفحات: بنعرض كل لعبة بلينك لصفحتها الحقيقية */
    if (rec && rec.t && rec.t.length) {
      var cards = rec.t.map(function (t) {
        return '<li><a class="rowlink" href="#/games/' + t + '/' + g.id + '/' + i0 + '">' +
          '<span class="rl-t">' + gameIcon(t) + ' ' + esc(gameLabel(t)) + '</span>' +
          '<span class="rl-m">صفحة اللعبة</span></a></li>';
      }).join('');
      return head + '<section class="section"><div class="card"><ul class="rowlist">' + cards + '</ul></div></section>' +
        '<p class="quick"><a class="btn btn-sm" href="#/grade/' + g.id + '/games/' + i0 + '">صفحة ألعاب الدرس كاملة</a></p></div>';
    }
    return head +
      (gs.length ? gameSection(x.l) : '<div class="note">' + ICONS.info + '<span>ألعاب هذا الدرس قيد الإعداد.</span></div>') +
      '</div>';
  }

  function unitTestOne(g, ui) {
    var u = g.units[ui];
    if (!u) return notFound();
    var items = unitQuizItems(g.id, ui);
    return '<div class="view">' + backToTab(g, 'tests') +
      '<p class="crumbs"><a href="#/grade/' + g.id + '/tests">الاختبارات</a> / ' + esc(u.title) + '</p>' +
      '<h1 class="page-title">اختبار ' + esc(u.title) + '</h1>' +
      '<p class="page-sub">' + esc(g.label) + (items
        ? ' · ' + ar(items.length) + ' سؤال · شهادة إتمام الوحدة من ٨٠٪'
        : ' · اختبار شامل على الوحدة') + '</p>' +
      (unitPassage(g.id, ui) ? passageHTML(unitPassage(g.id, ui), 'u:' + g.id + ':' + ui) : '') +
      (items
        ? '<div class="card quiz" data-total="' + items.length + '" data-utest="' + ui + '">' + quizShell() + '</div>'
        : '<div class="note">' + ICONS.info + '<span>أسئلة اختبار الوحدة قيد الإعداد. وشهادة إتمام الوحدة بتطلع بعد ما تخلص الاختبار بنسبة ٨٠٪ أو أكتر.</span></div>') +
      '</div>';
  }

  function finalTestOne(g) {
    var items = finalQuizItems(g.id);
    if (!items || items.length < 4) return notFound();
    return '<div class="view">' + backToTab(g, 'tests') +
      '<p class="crumbs"><a href="#/grade/' + g.id + '/tests">الاختبارات</a> / الاختبار الشامل</p>' +
      '<h1 class="page-title">الاختبار الشامل على المنهج كله</h1>' +
      '<p class="page-sub">' + esc(g.label) + ' · ' + ar(items.length) + ' سؤال · شهادة إتمام المنهج من ٨٠٪</p>' +
      '<div class="card quiz" data-total="' + items.length + '" data-ftest>' + quizShell() + '</div>' +
      '</div>';
  }

  function testOne(g, sub) {
    if (sub === 'final') return finalTestOne(g);
    var mu = /^unit\/(\d+)$/.exec(sub || '');
    if (mu) return unitTestOne(g, parseInt(mu[1], 10));
    var flat = gradeFlat(g);
    var i = parseInt(sub, 10);
    var x = flat[i];
    if (!x) return notFound();
    var qn = quizCount(g.id, i);
    return '<div class="view">' + backToTab(g, 'tests') +
      '<p class="crumbs"><a href="#/grade/' + g.id + '/tests">الاختبارات</a> / ' + esc(x.l.title) + '</p>' +
      '<h1 class="page-title">' + esc(x.l.title) + '</h1>' +
      '<p class="page-sub">' + esc(x.u.title) + (qn ? ' · ' + arCount(qn,'question') : '') + '</p>' +
      (function () {
        var ui = g.units.indexOf(x.u), pv = lessonPassage(g.id, i) || unitPassage(g.id, ui);
        return pv ? passageHTML(pv, 'u:' + g.id + ':' + ui) : '';
      })() +
      (qn ? quizSection(g.id, i) : '<div class="note">' + ICONS.info + '<span>أسئلة هذا الدرس قيد الإعداد.</span></div>') +
      '</div>';
  }

  function mdBlocks(text) {
    var lines = String(text).split('\n'), out = '', tbl = [];
    function flush() {
      if (!tbl.length) return;
      var rows = tbl.filter(function (r) { return !/^[|\-\s:]+$/.test(r); });
      tbl = [];
      if (!rows.length) return;
      var cells = rows.map(function (r) { return r.replace(/^\||\|$/g, '').split('|').map(function (c) { return c.trim(); }); });
      var head = cells.shift() || [];
      out += '<div class="ltbl hashead" style="--cols:' + head.length + '">' +
        '<div class="vhead">' + head.map(function (x) { return '<span class="tcell">' + esc(lblOf(x)) + '</span>'; }).join('') + '</div>' +
        cells.map(function (r) {
          return '<div class="trow">' +
            Array.from({ length: head.length }, function (_, c) { return '<span class="tcell"' + (head[c] ? ' data-l="' + esc(String(head[c]).replace(/[*#]/g, '')) + '"' : '') + '>' + rich(r[c] || '') + '</span>'; }).join('') +
            '</div>';
        }).join('') + '</div>';
    }
    lines.forEach(function (l) {
      var t = l.trim();
      if (t.indexOf('|') === 0) { tbl.push(t); return; }
      flush();
      if (!t) return;
      if (/^#{2,4}\s/.test(t)) { out += '<h3 class="mh3">' + rich(t.replace(/^#{2,4}\s*/, '')) + '</h3>'; return; }
      out += '<p>' + rich(t) + '</p>';
    });
    flush();
    return out;
  }

  function reviewEntry(gid, sub) {
    var R = window.NABD_REVIEWS || {};
    var g = R[gid] || {};
    if (sub === 'all') return g.final || null;
    if (/^\d+$/.test(String(sub))) return g['u' + (parseInt(sub, 10) + 1)] || null;
    return g[sub] || null;
  }

  function reviewOne(g, sub) {
    var e = reviewEntry(g.id, sub);
    var title = sub === 'all' ? 'المراجعة النهائية — ' + g.short : 'مراجعة ' + (g.units[parseInt(sub, 10)] ? g.units[parseInt(sub, 10)].title : 'الوحدة');
    if (!e) {
      return '<div class="view">' + backToTab(g, 'review') +
        '<h1 class="page-title">' + esc(title) + '</h1>' +
        '<div class="note">' + ICONS.info + '<span>المراجعة دي قيد الإعداد.</span></div></div>';
    }
    var out = '<div class="view">' + backToTab(g, 'review') +
      '<h1 class="page-title">' + esc(sub === 'all' ? e.title : e.title.replace(/^المراجعة /, 'مراجعة ')) + '</h1>';
    if (e.summary) out += '<section class="section"><div class="section-head"><h2>ملخص المراجعة</h2></div><div class="card lsec">' + mdBlocks(e.summary) + '</div></section>';
    if (e.vocab && e.vocab.length) {
      out += '<section class="section"><div class="section-head"><h2>المفردات</h2><span class="hint">' + ar(e.vocab.length) + ' كلمة</span></div><div class="card lsec">' +
        sectionTable({ h: 'المفردات', table: e.vocab }) +
        '</div></section>';
    }
    if (e.texts && e.texts.length) {
      out += '<section class="section"><div class="section-head"><h2>نصوص الدرس</h2><span class="hint">' + ar(e.texts.length) + ' نصّ</span></div><div class="card lsec">' +
        e.texts.map(function (t) {
          return '<div class="rvitem"><p class="rvq"><strong class="rvn">' + esc(t.title) + '</strong>' +
            ((t.type || t.pages) ? ' <span class="hint">' + esc([t.type, t.pages].filter(Boolean).join(' · ')) + '</span>' : '') + '</p>' +
            (t.main ? mdBlocks(t.main) : '') +
            ((t.beauties && t.beauties.length) ? '<p class="hint">مواضع الجمال</p><ul>' + t.beauties.map(function (x) { return '<li>' + rich(x) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
        }).join('') + '</div></section>';
    }
    (e.rules || []).forEach(function (sec) {
      out += '<section class="section"><div class="section-head"><h2>' + esc(sec.h || 'قواعد المراجعة') + '</h2></div><div class="card lsec">' +
        mdBlocks((sec.paras || []).join('\n')) +
        (sec.list && sec.list.length ? '<ul>' + sec.list.map(liParts).reduce(function (a, b) { return a.concat(b); }, []).map(function (x) { return '<li>' + rich(x) + '</li>'; }).join('') + '</ul>' : '') +
        '</div></section>';
    });
    if (e.spelling && e.spelling.length) {
      var spHtml = '';
      e.spelling.forEach(function (it) {
        spHtml += '<p><strong>' + esc(it.h) + '</strong>' + (it.page ? ' <span class="hint">' + esc(it.page) + '</span>' : '') + '</p>';
        if (it.paras && it.paras.length) spHtml += mdBlocks(it.paras.join('\n'));
        if (it.list && it.list.length) spHtml += '<ul>' + it.list.map(function (x) { return '<li>' + rich(x) + '</li>'; }).join('') + '</ul>';
      });
      out += '<section class="section"><div class="section-head"><h2>الإملاء</h2></div><div class="card lsec">' + spHtml + '</div></section>';
    }
    (e.exam || []).forEach(function (sec) {
      var exHtml = '';
      (sec.paras || []).forEach(function (t) { exHtml += '<p>' + rich(t) + '</p>'; });
      if (sec.note) exHtml += '<p class="hint">' + esc(sec.note) + '</p>';
      (sec.items || []).forEach(function (it, k) {
        var _n = ar(k + 1);
        if (it.o && it.o.length >= 2 && typeof it.a === 'number') {
          exHtml += '<div class="rvitem rvmcq" data-rvmcq="1" data-rvright="' + it.a + '">' +
            '<p class="rvq"><strong class="rvn">' + _n + '.</strong> ' + rich(it.q) + '</p>' +
            '<div class="rvopts" style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0">' + it.o.map(function (o, oi) {
              return '<button type="button" class="mitem rvopt" data-rvo="' + oi + '">' + rich(o) + '</button>';
            }).join('') + '</div>' +
            '<p class="rvfb" data-rvfb hidden></p>' +
            (it.w ? '<div data-rvwhy hidden>' + rich(it.w) + '</div>' : '') +
            (it.model ? '<details class="acc mini" data-rvmodel hidden><summary>الإجابة النموذجية</summary><p>' + rich(it.model) + '</p></details>' : '') +
            '</div>';
        } else {
          exHtml += '<div class="rvitem"><p class="rvq"><strong class="rvn">' + _n + '.</strong> ' + rich(it.q) + '</p>' +
            ((it.o && it.o.length) ? '<ul>' + it.o.map(function (o) { return '<li>' + rich(o) + '</li>'; }).join('') + '</ul>' : '') +
            ((it.model || it.a) ? '<details class="acc mini"><summary>الإجابة النموذجية</summary><p>' + rich(it.model || it.a) + '</p></details>' : '') + '</div>';
        }
      });
      out += '<section class="section"><div class="section-head"><h2>' + esc(sec.h) + '</h2>' + (sec.book_page ? '<span class="hint">' + esc(sec.book_page) + '</span>' : '') + '</div><div class="card lsec">' + exHtml + '</div></section>';
    });
    if (e.mcq && e.mcq.length) {
      out += '<section class="section"><div class="section-head"><h2>تدريبات: اختيار من متعدد</h2><span class="hint">' + qWords(e.mcq.length) + '</span></div>' +
        '<div class="card quiz" data-rvquiz>' + quizShell() + '</div></section>';
    }
    if (e.fill && e.fill.length) {
      out += '<section class="section"><div class="section-head"><h2>تدريبات: أكمل</h2><span class="hint">' + qWords(e.fill.length) + '</span></div><div class="card lsec" data-rvfill>' +
        e.fill.map(function (it, k) { return '<div class="rvitem" data-f="' + k + '"><p class="rvq"><strong class="rvn">' + ar(k + 1) + '.</strong> ' + rich(it.q) + '</p>' +
          '<div class="rvrow"><input type="text" class="rvin" aria-label="إجابتك"><button type="button" class="btn btn-line btn-sm" data-rvchk>صحّح</button></div>' +
          '<p class="rvfb" hidden></p></div>'; }).join('') + '</div></section>';
    }
    if (e.match && e.match.length) {
      out += '<section class="section"><div class="section-head"><h2>تدريبات: وصّل</h2><span class="hint">' + qWords(e.match.length) + '</span></div><div class="card lsec" data-rvmatch>' +
        e.match.map(function (it, k) { return '<div class="rvitem"><p class="rvq"><strong class="rvn">' + ar(k + 1) + '.</strong> ' + rich(it.q) + '</p>' +
          '<div class="rvmatch" data-m="' + k + '"></div>' +
          '<details class="acc mini"><summary>الإجابة</summary><p>' + rich(it.a) + '</p></details></div>'; }).join('') + '</div></section>';
    }
    if (e.essay && e.essay.length) {
      out += '<section class="section"><div class="section-head"><h2>أسئلة امتحانية بنموذج الإجابة</h2><span class="hint">' + qWords(e.essay.length) + '</span></div><div class="card lsec">' +
        e.essay.map(function (it, k) {
          var ek = 'rv:' + g.id + ':' + sub + ':e' + k;
          var es = (window.NABD_PROGRESS && window.NABD_PROGRESS.assessed) ? window.NABD_PROGRESS.assessed(ek) : '';
          return '<div class="rvitem bfree-item" data-fk="' + esc(ek) + '"' + (es ? ' data-fstate="' + esc(es) + '"' : '') + '><p class="rvq"><strong class="rvn">' + ar(k + 1) + '.</strong> ' + rich(it.q) + '</p>' +
            '<textarea class="bfree-in" rows="3" placeholder="اكتب إجابتك هنا…" style="display:block;width:100%;max-width:100%;box-sizing:border-box;font-family:inherit;font-size:13.5px;line-height:1.8;padding:9px 11px;border:1px solid rgba(32,56,100,.28);border-radius:10px;background:#fff;color:#2b2a26;resize:vertical"></textarea>' +
            '<div class="bfree-acts"><button type="button" class="btn btn-sm" data-free-show="1">قارن إجابتك</button>' +
            '<button type="button" class="btn btn-sm btn-line" data-free-clear="1">امسح إجابتي</button></div>' +
            '<div class="bfree-ans"' + (es ? '' : ' hidden') + '><span class="bfree-ans-t">الإجابة النموذجية:</span>' + rich(stripOpenTag(it.model)) +
            '<div class="bfree-grade"><span class="bfree-grade-t">قيّم إجابتك:</span>' +
            '<button type="button" class="btn btn-sm btn-line bfg' + (es === 'right' ? ' on-right' : '') + '" data-free-grade="right">أجبت صح</button>' +
            '<button type="button" class="btn btn-sm btn-line bfg' + (es === 'review' ? ' on-review' : '') + '" data-free-grade="review">محتاج مراجعة</button></div></div></div>';
        }).join('') + '</div></section>';
    }
    return out + '</div>';
  }

  function wireReviews(g, sub) {
    var e = reviewEntry(g.id, sub); if (!e) return;
    var box = document.querySelector('[data-rvquiz]');
    if (box && e.mcq && e.mcq.length) {
      mountQuiz(box, e.mcq.map(function (q) { return { s: '', q: q.q, o: q.o, a: q.a, w: q.w }; }), { cert: false });
    }
    var norm = function (t) { return String(t || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[إأآا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim(); };
    document.querySelectorAll('.rvmatch').forEach(function (host) {
      var k = +host.getAttribute('data-m'); var it = e.match[k]; if (!it) return;
      var pairs = (it.pairs || []).map(function (p) {
        if (Object.prototype.toString.call(p) === '[object Array]') {
          return { l: String(p[0] || '').trim(), r: String(p[1] || '').trim() };
        }
        var parts = String(p).split('←');
        var l = (parts[0] || '').trim().replace(/^[أبجد]\)\s*/, '');
        var r = (parts[1] || '').trim().replace(/^[٠-٩\d]+\)\s*/, '');
        return { l: l, r: r };
      }).filter(function (p) { return p.l && p.r; });
      if (!pairs.length) return;
      var rights = pairs.map(function (p, i) { return i; });
      for (var i = rights.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = rights[i]; rights[i] = rights[j]; rights[j] = t; }
      host.innerHTML = '<div class="mcols"><div class="mcol">' +
        pairs.map(function (p, i) { return '<button type="button" class="mitem" data-l="' + i + '">' + esc(p.l) + '</button>'; }).join('') +
        '</div><div class="mcol">' + rights.map(function (ri) { return '<button type="button" class="mitem" data-r="' + ri + '">' + esc(pairs[ri].r) + '</button>'; }).join('') +
        '</div></div><p class="mfb" data-mfb hidden></p>';
      var sel = null, done = 0;
      var fb = host.querySelector('[data-mfb]');
      host.querySelectorAll('[data-l]').forEach(function (b) {
        b.onclick = function () {
          if (b.disabled) return;
          host.querySelectorAll('[data-l]').forEach(function (x) { x.classList.remove('on'); });
          b.classList.add('on'); sel = +b.getAttribute('data-l');
        };
      });
      host.querySelectorAll('[data-r]').forEach(function (b) {
        b.onclick = function () {
          if (b.disabled || sel === null) return;
          var ri = +b.getAttribute('data-r');
          var leftBtn = host.querySelector('[data-l="' + sel + '"]');
          if (ri === sel) {
            b.disabled = true; leftBtn.disabled = true;
            b.classList.add('ok'); leftBtn.classList.add('ok'); leftBtn.classList.remove('on');
            done++; sel = null;
            if (done === pairs.length) { fb.hidden = false; fb.className = 'mfb ok'; fb.textContent = '✔ كل الأزواج صح.'; }
          } else {
            b.classList.add('no'); leftBtn.classList.add('no');
            setTimeout(function () { b.classList.remove('no'); leftBtn.classList.remove('no'); }, 700);
          }
        };
      });
    });
    document.querySelectorAll('[data-rvfill] .rvitem').forEach(function (row) {
      var k = +row.getAttribute('data-f'); var it = e.fill[k];
      var btn = row.querySelector('[data-rvchk]'); var inp = row.querySelector('.rvin'); var fb = row.querySelector('.rvfb');
      if (!btn) return;
      btn.onclick = function () {
        var ok = norm(inp.value) === norm(it.a) || norm(it.a).indexOf(norm(inp.value)) === 0 && norm(inp.value).length > 2;
        fb.hidden = false;
        fb.className = 'rvfb ' + (ok ? 'ok' : 'no');
        fb.innerHTML = (ok ? '✔ صح. ' : '✘ الإجابة: ' + esc(it.a) + '. ') + (it.w ? esc(it.w) : '');
      };
    });
    document.querySelectorAll('[data-rvmcq]').forEach(function (host) {
      var right = +host.getAttribute('data-rvright');
      var btns = host.querySelectorAll('[data-rvo]');
      var fb = host.querySelector('[data-rvfb]');
      var why = host.querySelector('[data-rvwhy]');
      var model = host.querySelector('[data-rvmodel]');
      var done = false;
      Array.prototype.forEach.call(btns, function (b) {
        b.onclick = function () {
          if (done) return;
          done = true;
          var picked = +b.getAttribute('data-rvo');
          var ok = picked === right;
          Array.prototype.forEach.call(btns, function (x, xi) {
            x.disabled = true;
            x.classList.remove('on');
            if (xi === right) x.classList.add('ok');
          });
          if (!ok) b.classList.add('no');
          if (fb) {
            fb.hidden = false;
            fb.className = 'rvfb ' + (ok ? 'ok' : 'no');
            fb.innerHTML = (ok ? '✔ إجابة صحيحة.' : '✘ إجابة غير صحيحة.') + (why ? ' ' + why.innerHTML : '');
          }
          if (model) model.hidden = false;
        };
      });
    });
  }

  function gradeView(id, tab, sub) {
    var g = byId(D.grades, id);
    if (!g) return notFound();
    if (tab === 'games' && sub) return gameOne(g, sub);
    if (tab === 'tests' && sub) return testOne(g, sub);
    if (tab === 'review' && sub) return reviewOne(g, sub);

    var out = '<div class="view">' +
      '<p class="crumbs"><a href="#/">الرئيسية</a> / <a href="#/grades">الصفوف</a> / ' + esc(g.short) + '</p>' +
      '<h1 class="page-title">' + esc(g.label) + '</h1>' +
      '<p class="page-sub">' + esc(g.stage) + ' · اللغة العربية · ' + esc(D.meta.term) + '</p>' +
      /* الأربع خانات: ٢×٢ — الصف الأول جروب الصف / التليجرام، والتاني كتاب الوزارة / النماذج.
         خانتَي الملفات بتنزّل الـPDF على طول (download) مش بتودّي لصفحة وسيطة. */
      '<div class="quick">' +
        (g.group ? '<a class="btn btn-sm" href="' + g.group + '" rel="noopener"><span class="qico">' + QI_GRP + '</span>جروب الصف</a>' : '') +
        '<a class="btn btn-line btn-sm" href="' + D.links.telegram.url + '" rel="noopener"><span class="qico">' + QI_TG + '</span>التليجرام</a>' +
        (g.book ? '<a class="btn btn-line btn-sm" href="' + g.book.url + '" rel="noopener" download><span class="btn2i">' + QI_BOOK + '</span><span class="btn2l"><span class="btn2n">كتاب الوزارة</span><span class="btn2p">PDF</span></span></a>' : '') +
        (g.id === 'p3' ? '<a class="btn btn-line btn-sm" href="' + MODELS_PDF + '" rel="noopener" download><span class="btn2i">' + QI_PDF + '</span><span class="btn2l"><span class="btn2n">النماذج الاسترشادية</span><span class="btn2p">PDF</span></span></a>' : '') +
      '</div>';

    out += gradeTabs(g, tab);
    if (tab === 'games') return out + gamesTab(g) + '</div>';
    if (tab === 'tests') return out + testsTab(g) + '</div>';
    if (tab === 'review') return out + reviewTab(g) + '</div>';

    out += '<section class="section"><div class="section-head"><h2>المنهج</h2>' +
      '<span class="hint">' + ar(g.units.length) + ' وحدات · ' + ar(gradeLessons(g)) + ' درس · ' +
        (readyLessons(g) ? 'المتاح الآن: ' + ar(readyLessons(g)) + ' بشرح وتدريب' : 'الشرح قيد الإعداد') + '</span></div>';

    g.units.forEach(function (u, ui) {
      var unitTags = '';
      if (u.grammar) u.grammar.forEach(function (x) { unitTags += tag('نحو: ' + x, 'nahw'); });
      if (u.spelling) u.spelling.forEach(function (x) { unitTags += tag('إملاء: ' + x, 'imla'); });
      if (u.writing) u.writing.forEach(function (x) { unitTags += tag('كتابة: ' + x, 'write'); });

      out += '<div class="unit" data-unit="' + ui + '">' +
        '<button class="unit-head" type="button" aria-expanded="' + (ui === 0 ? 'true' : 'false') + '">' +
          '<span class="utitle">' + esc(u.title) + '</span>' +
          '<span class="ucount">' + ar(unitCount(u)) + ' دروس</span>' +
          '<span class="uchev" aria-hidden="true">▾</span>' +
        '</button>' +
        '<div class="unit-body"' + (ui === 0 ? '' : ' hidden') + '>' +
          (unitTags ? '<div class="ltags" style="margin:0 0 10px">' + unitTags + '</div>' : '') +
          '<ol class="lessons">' + u.lessons.filter(function (l) { return !l.hidden; }).map(function (l) { var _gi = 0; for (var _u = 0; _u < g.units.length; _u++) { if (g.units[_u] === u) break; _gi += g.units[_u].lessons.length; } _gi += u.lessons.indexOf(l); return lessonRow(l, _gi, g.id); }).join('') + '</ol>' +
        '</div>' +
      '</div>';
    });
    out += '</section>';

    var b = g.booklet ? byId(D.booklets, g.booklet) : null;
    if (b) {
      out += '<section class="section"><div class="section-head"><h2>المذكرة</h2></div>' +
        '<div class="card"><div class="booklet">' +
          '<div class="cover"><strong>' + esc(b.title) + '</strong><small>' + esc(b.grade) + '</small></div>' +
          '<div class="binfo"><h3>' + esc(b.title) + ' — ' + esc(b.grade) + '</h3>' +
          '<p>' + esc(b.desc) + ' (' + ar(b.pages) + ' صفحة)</p>' +
          '<a class="btn btn-sm" href="' + D.links.whatsapp.url + '" rel="noopener">' + ICONS.wa + ' اطلب المذكرة</a></div>' +
        '</div></div></section>';
    }

    out += '<div class="note">' + ICONS.info +
      '<span>الشرح الكامل لكل درس بيتشرح في الحصة، وبينزل على قناة التليجرام واليوتيوب أول بأول.</span></div>';

    out += '<section class="section"><div class="card">' +
      '<h3 class="cardh">عندك استفسار عن ' + esc(g.short) + '؟</h3>' +
      '<p class="cardsub">كلّم الأستاذ على واتساب، أو ابعت في جروب الصف.</p>' +
      '<div class="btnrow">' +
        '<a class="btn" href="' + D.links.whatsapp.url + '" rel="noopener">' + ICONS.wa + ' واتساب</a>' +
        (g.group ? '<a class="btn btn-line" href="' + g.group + '" rel="noopener">' + ICONS.group + ' جروب الصف</a>' : '') +
      '</div></div></section></div>';
    return out;
  }

  /* ---------------- notes ---------------- */

  function orderUrl(b) {
    var msg = b.orderText ? b.orderText
      : 'السلام عليكم أستاذ تميم، عايز أطلب مذكرة ' + b.title + ' — ' + b.grade + ' (' + ar(b.price) + ' جنيه).';
    return D.links.whatsapp.url + '?text=' + encodeURIComponent(msg);
  }

  function pageName() {
    var h = document.querySelector('.page-title') || document.querySelector('h1');
    return h ? (h.textContent || '').trim() : 'نبض اللغة العربية';
  }


  /* إعلان المذكرات في الرئيسية: سطر واحد قصير + زرار للمذكرات (التفاصيل في /notes/) */
  function homeBooklets() {
    return '<div class="memo-banner">' +
      '<div class="mb-txt"><h3 data-cb-title>مذكرات المراجعة جاهزة</h3>' +
      '<p data-cb-line>خامسة ابتدائي وتالتة إعدادي — الشرح والأسئلة والإجابات</p></div>' +
      '<a class="btn btn-sm mb-btn" href="#/notes">اذهب للمذكرات</a>' +
      '</div>';
  }

  /* محتوى قابل للتعديل من لوحة الإدارة — لو الملف مش موجود بنرجع للقيم المبنية في الكود */
  function applyContent(doc) {
    if (!doc) return;
    var bn = doc.banner || {};
    var wrap = document.querySelector('[data-home-banner]');
    if (wrap) {
      if (bn.show === false) { wrap.style.display = 'none'; }
      else {
        wrap.style.display = '';
        var t = wrap.querySelector('[data-cb-title]'); if (t && bn.title) t.textContent = bn.title;
        var l = wrap.querySelector('[data-cb-line]'); if (l && bn.line) l.textContent = bn.line;
      }
    }
    var list = document.querySelector('[data-bk-list]');
    var bks = doc.booklets || [];
    for (var i = 0; i < bks.length; i++) {
      var b = bks[i];
      var el = document.querySelector('[data-bk="' + b.id + '"]');
      if (!el) {
        if (b.show === false || !list || !b.title) continue;
        var sec = document.createElement('div');
        sec.setAttribute('data-bk', b.id);
        sec.innerHTML = '<div class="card"><div class="booklet">' +
          '<div class="cover" data-bk-cover><strong>' + esc(b.title) + '</strong><small>' + esc(b.subtitle || '') + '</small></div>' +
          '<div class="binfo"><h3 data-bk-title>' + esc(b.title) + '</h3>' +
          (b.points && b.points.length ? '<ul class="memo-list" data-bk-points>' + b.points.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
          '<p class="price memo-price" data-bk-price></p>' +
          '<a class="btn btn-sm" href="' + esc(b.pdf && /^https:\/\//.test(b.pdf) ? b.pdf : 'https://wa.me/201121212035') + '" rel="noopener">اطلب المذكرة</a>' +
          '<p class="small paynote">الطلب والدفع مع الأستاذ على واتساب — مفيش دفع على الموقع.</p>' +
          '</div></div></div>';
        list.appendChild(sec);
        el = sec;
      }
      if (b.show === false) { el.style.display = 'none'; continue; }
      el.style.display = '';
      var h = el.querySelector('[data-bk-title]'); if (h && b.title) h.textContent = b.title;
      var pts = el.querySelector('[data-bk-points]');
      if (pts && b.points && b.points.length) { pts.innerHTML = b.points.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join(''); }
      var pr = el.querySelector('[data-bk-price]');
      if (pr) {
        var lines = [];
        if (b.priceWithout) lines.push(b.priceWithout);
        if (b.priceWith) lines.push(b.priceWith);
        if (lines.length) pr.innerHTML = lines.map(function (x) { return '<strong>' + esc(x) + '</strong>'; }).join('');
      }
      var cv = el.querySelector('[data-bk-cover]');
      if (cv && b.cover && /^https?:\/\//.test(b.cover)) { cv.style.backgroundImage = 'url("' + b.cover + '")'; }
    }
  }
  window.NABD_applyContent = applyContent;
  var _applyBase = applyContent;
  applyContent = function (doc) {
    _applyBase(doc);
    try {
      var tw = document.querySelector('[data-twcard]');
      var txt = String((doc && doc.teacherWord && doc.teacherWord.text) || '').trim();
      if (tw) {
        if (txt) { var b = tw.querySelector('[data-twbody]'); if (b) b.innerHTML = rich(txt); tw.hidden = false; }
        else { tw.hidden = true; }
      }
    } catch (e) {}
  };
  window.NABD_applyContent = applyContent;
  (function loadContent() {
    try {
      /* الخدمة الأساسية: Worker (workers.dev) — والاحتياطي pages.dev */
      var _wc = 'https://nabd-reviews.nabd-allugha.workers.dev/content?t=' + Date.now();
      var _pc = 'https://nabd-allugha.pages.dev/api/content?t=' + Date.now();
      fetch(_wc, { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && j.doc) { window.__NABD_DOC = j.doc; applyContent(j.doc); return; }
          return fetch(_pc, { cache: 'no-store' }).then(function (r) { return r.json(); })
            .then(function (k) { if (k && k.doc) { window.__NABD_DOC = k.doc; applyContent(k.doc); } });
        })
        .catch(function () {
          fetch(_pc, { cache: 'no-store' }).then(function (r) { return r.json(); })
            .then(function (k) { if (k && k.doc) { window.__NABD_DOC = k.doc; applyContent(k.doc); } }).catch(function () {});
        });
    } catch (e) {}
  })();

  function notesView() {
    var cards = D.booklets.map(function (b) {
      var pts = (b.points && b.points.length)
        ? '<ul class="memo-list" data-bk-points>' + b.points.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '';
      var price = b.priceText
        ? '<p class="price memo-price" data-bk-price>' + b.priceText.lines.map(function (x) { return '<strong>' + esc(x) + '</strong>'; }).join('') + '</p>'
        : (typeof b.price === 'number')
        ? '<p class="price" data-bk-price><strong>' + ar(b.price) + ' جنيه</strong><span class="small"> · ' + ar(b.pages) + ' صفحة</span></p>' +
          '<p class="small">' + esc((b.topics || []).join(' · ')) + '</p>' : '';
      var desc = b.desc ? '<p>' + esc(b.desc) + '</p>' : '';
      var ttl = b.points ? esc(b.title) : esc(b.title) + ' — ' + esc(b.grade);
      return '<div class="card" data-bk="' + esc(b.id) + '"><div class="booklet">' +
        '<div class="cover" data-bk-cover><strong>' + esc(b.title) + '</strong><small>' + esc(b.grade) + '</small></div>' +
        '<div class="binfo"><h3 data-bk-title>' + ttl + '</h3>' + desc + pts + price +
        '<a class="btn btn-sm" href="' + orderUrl(b) + '" rel="noopener">' + ICONS.wa + ' اطلب المذكرة</a>' +
        '<p class="small paynote">الطلب والدفع مع الأستاذ على واتساب — مفيش دفع على الموقع.</p>' +
        '</div></div></div>';
    }).join('');

    return '<div class="view">' +
      '<p class="crumbs"><a href="#/">الرئيسية</a> / المذكرات</p>' +
      '<h1 class="page-title">المذكرات والامتحانات</h1>' +
      '<p class="page-sub">مذكرات من إعداد الأستاذ، وامتحانات على اللي اتشرح.</p>' +
      '<div data-bk-list>' + cards + '</div>' +
      '<div class="card" data-models-card="1" style="margin-top:14px"><div class="booklet">' +
        '<div class="cover"><strong>النماذج الاسترشادية</strong><small>تالتة إعدادي · PDF</small></div>' +
        '<div class="binfo"><h3>النماذج الاسترشادية — تالتة إعدادي</h3>' +
        '<p>١٥ نموذجًا استرشاديًا على شكل امتحان الترم الأول، أسئلة بدون إجابات.</p>' +
        '<p class="small">٥٠ صفحة · PDF</p>' +
        '<a class="btn btn-sm" href="' + MODELS_PDF + '" rel="noopener" download>نزّل النماذج (مجانًا)</a>' +
        '</div></div></div>' +
      '<div class="note" style="margin-top:14px">' + ICONS.info +
        '<span>للطلب أو للسؤال عن مذكرة صف تاني، كلّم الأستاذ على واتساب: ' +
        '<a href="' + D.links.whatsapp.url + '" rel="noopener">' + esc(D.meta.phone) + '</a></span></div>' +
    '</div>';
  }

  /* ---------------- contact ---------------- */


  /* ---------------- الحجز ---------------- */
  /* المواعيد متوقفة مؤقتًا بقرار الأستاذ (رسالته 8:01 م) — البيانات والجدول والاستمارة موجودين زي ما هم، والفتح بيرجع بتغيير القيمة دي لـ true */
  /* النماذج الاسترشادية — تحميل مباشر من الـRelease (مش صفحة وسيطة) */
  var MODELS_PDF = 'https://github.com/nabd-allugha/nabd-allugha.github.io/releases/download/models-p3-term1/nabd-models-p3-term1.pdf';
  var QI_BOOK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11.2 6.1C9.4 4.9 7 4.4 4.4 4.4v13c2.6 0 5 .5 6.8 1.7z"/><path d="M12.8 6.1C14.6 4.9 17 4.4 19.6 4.4v13c-2.6 0-5 .5-6.8 1.7z"/></svg>';
  var QI_PDF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2.6h8.4v6.2H20v12.6H6z"/><path d="M14.6 2.6 20 8.8h-5.4z" style="fill:#4d6ba8"/><text x="13" y="17.4" text-anchor="middle" style="fill:#fff;font:700 5.6px Arial,Helvetica,sans-serif">PDF</text></svg>';
  var QI_TG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22.2 3.1 2.4 10.6c-.7.3-.7 1.3 0 1.6l4.7 1.6 1.7 5.1c.2.7 1.1.9 1.6.3l2.5-2.9 4.3 3.2c.6.4 1.4.1 1.6-.6l3.2-14.2c.2-.9-.6-1.7-1.8-1.6z"/></svg>';
  var QI_GRP = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8.4" r="3.2"/><path d="M9 13c-3.6 0-6.2 2.2-6.2 5.4 0 .9.7 1.6 1.6 1.6h9.2c.9 0 1.6-.7 1.6-1.6C15.2 15.2 12.6 13 9 13z"/><circle cx="17.3" cy="9.5" r="2.5"/><path d="M17.3 13.5c2.9 0 4.9 1.8 4.9 4.3 0 .8-.6 1.4-1.4 1.4h-3.6c.3-2.3-.4-4.2-1.8-5.4.6-.2 1.2-.3 1.9-.3z"/></svg>';
  var BOOKING_OPEN = true;

  function lessonInfoCard(collapsible) {
    var li = D.lessonInfo || { items: [], note: '' };
    var items = (li.items || []).map(function (x) {
      return '<li><span class="bi">' + ICONS.pen + '</span><span>' + esc(x) + '</span></li>';
    }).join('');
    var title = esc(li.title || 'تفاصيل الحصة');
    var body = '<ul class="binfo-list">' + items + '</ul>' +
      (li.note ? '<div class="note">' + ICONS.info + '<span>' + esc(li.note) + '</span></div>' : '') +
      (BOOKING_OPEN ? '<p class="bookcta"><a class="btn" href="#/book">' + ICONS.wa + ' احجز على واتساب</a></p>' : '') +
      '<p class="small paynote">للتواصل: <a href="' + D.links.whatsapp.url + '" rel="noopener" dir="ltr">' + esc(D.meta.phone) + '</a></p>';
    if (collapsible) {
      return '<details class="acc home-acc" open>' +
        '<summary class="section-head"><h2>' + title + '</h2><span class="acc-ic" aria-hidden="true"></span></summary>' +
        body + '</details>';
    }
    return '<div class="card lessoninfo">' +
      '<div class="section-head"><h2>' + title + '</h2></div>' +
      body +
    '</div>';
  }

  function scheduleTable() {
    var groups = D.scheduleGroups || [];
    if (!groups.length) return '<div class="sched"></div>';
    return '<div class="sched">' + groups.map(function (grp) {
      var rows = (grp.slots || []).map(function (s) {
        return '<li><b>' + esc(s.time) + '</b><span>' + esc(s.day) + '</span></li>';
      }).join('');
      return '<div class="sched-day"><h3>' + esc(grp.name) + '</h3><ul>' + rows + '</ul></div>';
    }).join('') + '<p class="small sched-note">الجمعة مفيش حصص.</p></div>';
  }

  function bookSoonView() {
    return '<div class="view">' +
      '<p class="crumbs"><a href="#/">الرئيسية</a> / المواعيد</p>' +
      '<h1 class="page-title">المواعيد هتتعلن قريب</h1>' +
      '<p class="page-sub">جدول المواعيد بيتظبط دلوقتي، وهنعلنه هنا أول ما يخلص.</p>' +
      '<section class="section"><div class="card">' +
        '<p class="bqintro">أول ما جدول المجموعات يخلص، هنعلنه هنا وفي جروبات الواتساب. ولو عندك استفسار، تواصل مع الأستاذ على واتساب مباشرة.</p>' +
        '<p class="bookcta"><a class="btn" href="' + D.links.whatsapp.url + '" rel="noopener">' + ICONS.wa + ' تواصل على واتساب</a></p>' +
      '</div></section>' +
    '</div>';
  }

  function gradeOptionsHtml() {
    return '<option value="">اختار الصف</option>' + D.grades.map(function (g) {
      return '<option value="' + esc(g.label) + '">' + esc(g.label) + '</option>';
    }).join('');
  }

  function bookView() {
    if (!BOOKING_OPEN) return bookSoonView();
    var gradeOpts = gradeOptionsHtml();
    var slotOpts = '<option value="">اختار الميعاد</option>' + (D.scheduleGroups || []).map(function (grp) {
      return '<optgroup label="' + esc(grp.name) + '">' + (grp.slots || []).map(function (s) {
        return '<option value="' + esc(s.day + ' — ' + s.time + ' — ' + grp.name) + '">' +
          esc(s.day + ' — ' + s.time) + '</option>';
      }).join('') + '</optgroup>';
    }).join('');

    return '<div class="view">' +
      '<p class="crumbs"><a href="#/">الرئيسية</a> / حجز حصة</p>' +
      '<h1 class="page-title">احجز حصتك</h1>' +
      '<p class="page-sub">اختار الصف، واكتب اسمك ورقمك، والحجز هيتبعت للأستاذ على واتساب برسالة جاهزة.</p>' +
      '<p class="small sched-note">المواعيد هتتعلن قريب.</p>' +

      '<section class="section">' +
        bookingFormHtml(gradeOpts) +
      '</section>' +

      '<section class="section">' + lessonInfoCard() + '</section>' +
    '</div>';
  }

  /* فورم الحجز — نسخة واحدة تُستخدم في /book/ وكارت «تواصل» بنفس الحقول والصيغة */
  function bookingFormHtml(gradeOpts) {
    return '<form class="card book-form" novalidate>' +
      '<label class="fld"><span>اسم الطالب</span>' +
        '<input data-bk="name" type="text" autocomplete="name" placeholder="اكتب اسم الطالب" required></label>' +
      '<label class="fld"><span>الصف</span>' +
        '<select data-bk="grade">' + gradeOpts + '</select></label>' +
      '<label class="fld"><span>رقم الموبايل</span>' +
        '<input data-bk="phone" type="tel" inputmode="tel" dir="ltr" autocomplete="tel" placeholder="01xxxxxxxxx" required></label>' +
      '<label class="fld"><span>رقم ولي الأمر</span>' +
        '<input data-bk="guardian" type="tel" inputmode="tel" dir="ltr" autocomplete="tel" placeholder="01xxxxxxxxx"></label>' +
      '<label class="fld"><span>ملاحظات (اختياري)</span>' +
        '<input data-bk="note" type="text" placeholder="مثلًا: الطالب جديد"></label>' +
      '<p class="bk-err" hidden></p>' +
      '<button class="btn book-send" type="submit">' + ICONS.wa + ' ابعت الحجز على واتساب</button>' +
      '<p class="small paynote">الرسالة بتفتح واتساب الأستاذ (' + esc(D.meta.phone) + ') بالتفاصيل — مفيش دفع على الموقع.</p>' +
    '</form>';
  }

  function wireBook() {
    var forms = document.querySelectorAll('form.book-form');
    if (!forms.length) return;
    [].forEach.call(forms, function (f) { if (!f.__wired) { f.__wired = 1; wireBookForm(f); } });
  }

  function wireBookForm(f) {
    var q = function (k) { return f.querySelector('[data-bk="' + k + '"]'); };
    var nameEl = q('name');
    var gradeEl = q('grade');
    var phoneEl = q('phone');
    var guardianEl = q('guardian');
    var noteEl = q('note');
    var errEl = f.querySelector('.bk-err');

    function toAscii(v) {
      return String(v || '').replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
        .replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 0x06F0); })
        .replace(/[\s\-()]/g, '');
    }
    function fail(msg, el) {
      errEl.textContent = msg;
      errEl.hidden = false;
      if (el && el.focus) el.focus();
    }
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      errEl.hidden = true;
      var name = (nameEl.value || '').trim();
      var grade = gradeEl.value;
      var phone = toAscii(phoneEl.value);
      var guardian = toAscii(guardianEl ? guardianEl.value : '');
      var note = (noteEl.value || '').trim();

      if (name.length < 3) return fail('اكتب اسم الطالب.', nameEl);
      if (!grade) return fail('اختار الصف.', gradeEl);
      if (!/^01\d{9}$/.test(phone)) return fail('رقم الموبايل لازم يكون ١١ رقم ويبدأ بـ 01.', phoneEl);
      if (guardian && !/^01\d{9}$/.test(guardian)) return fail('رقم ولي الأمر لازم يكون ١١ رقم ويبدأ بـ 01.', guardianEl);

      var msg = 'السلام عليكم أستاذ تميم،\n' +
        'عايز أحجز حصة.\n' +
        'الاسم: ' + name + '\n' +
        'الصف: ' + grade + '\n' +
        'الموبايل: ' + phone +
        (guardian ? '\nرقم ولي الأمر: ' + guardian : '') +
        (note ? '\nملاحظات: ' + note : '') +
        '\n(الحجز من موقع نبض اللغة العربية)';

      window.open(D.links.whatsapp.url + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
    });
  }

  function contactView() {
    function row(icon, title, sub, url) {
      return '<li><a class="tap" href="' + url + '" rel="noopener">' +
        '<span class="cicon">' + icon + '</span>' +
        '<span class="ctext"><strong>' + esc(title) + '</strong><span>' + esc(sub) + '</span></span>' +
        '<span class="ext" aria-hidden="true">↗</span></a></li>';
    }
    var groups = D.grades.map(function (g) {
      return row(ICONS.group, 'جروب ' + g.short, 'chat.whatsapp.com', g.group);
    }).join('');

    return '<div class="view">' +
      '<p class="crumbs"><a href="#/">الرئيسية</a> / تواصل</p>' +
      '<h1 class="page-title">تواصل وحجز</h1>' +
      '<p class="page-sub">للحجز والاستفسار: واتساب مباشرة. وكل الجديد على القنوات.</p>' +

      '<section class="section booksec">' +
        '<div class="card bookcard">' +
          '<span class="bookbadge">حجز ومتابعة</span>' +
          '<h2 class="booktitle">احجز درسك أونلاين</h2>' +
          '<p class="booklead">تواصل مع أستاذ تميم عبدالتواب<br>للمرحلة الابتدائية والإعدادية</p>' +
          '<p class="bookcta"><button type="button" class="btn book-open" data-book-open="1">' + ICONS.wa + ' حجز</button></p>' +
          '<div class="bookform-wrap" data-book-wrap hidden>' + bookingFormHtml(gradeOptionsHtml()) + '</div>' +
          '<details class="acc bookacc">' +
            '<summary class="booksum"><span>تفاصيل الحصة</span><span class="acc-ic" aria-hidden="true"></span></summary>' +
            '<ul class="binfo-list">' +
              '<li><span class="bi">' + ICONS.pen + '</span><span>شرح الدرس وحل التدريبات والتطبيقات أثناء الحصة.</span></li>' +
              '<li><span class="bi">' + ICONS.pen + '</span><span>حصص تفاعلية مع المدرس تضمن مشاركة الطلاب وتركيزهم.</span></li>' +
              '<li><span class="bi">' + ICONS.pen + '</span><span>اختبارات وامتحانات دورية لقياس المستوى ومتابعة التحصيل.</span></li>' +
              '<li><span class="bi">' + ICONS.pen + '</span><span>متابعة مستمرة لمستوى الطلاب بالتواصل مع أولياء الأمور.</span></li>' +
            '</ul>' +
            '<div class="note">' + ICONS.info + '<span>ملاحظة: الحصص تُعقد مباشرةً عبر تطبيق Zoom، وليست مسجلة أو على منصة تعليمية.</span></div>' +
            '<p class="small paynote">للتواصل: <a href="' + D.links.whatsapp.url + '" rel="noopener" dir="ltr">' + esc(D.meta.phone) + '</a></p>' +
          '</details>' +
        '</div></section>' +

      '<section class="section"><div class="section-head"><h2>تابع أستاذ تميم عبدالتواب</h2></div>' +
      '<ul class="contact-list"><li><a class="tap" href="/araa/">' +
        '<span class="cicon">' + ICONS.rate + '</span>' +
        '<span class="ctext"><strong>تقييمات الطلبة</strong><span>آراء اللي بيستخدموا التطبيق</span></span>' +
        '<span class="ext" aria-hidden="true">‹</span></a></li></ul></section>' +

      '<section class="section"><div class="section-head"><h2>القنوات</h2></div>' +
      '<ul class="contact-list">' +
        row(ICONS.yt, D.links.youtube.label, D.links.youtube.handle, D.links.youtube.url) +
        row(ICONS.fb, D.links.facebook.label, D.links.facebook.handle, D.links.facebook.url) +
        row(ICONS.tg, D.links.telegram.label, D.links.telegram.handle, D.links.telegram.url) +
        row(ICONS.cast, D.links.whatsappChannel.label, D.links.whatsappChannel.handle, D.links.whatsappChannel.url) +
      '</ul></section>' +

      '<section class="section"><div class="section-head"><h2>جروبات الواتساب</h2><span class="hint">جروب لكل صف</span></div>' +
      '<ul class="contact-list">' + groups + '</ul></section>' +

      '<section class="section"><div class="section-head"><h2>تواصل مباشر</h2></div>' +
      '<ul class="contact-list">' +
        row(ICONS.wa, 'واتساب — استفسار', D.meta.phone, D.links.whatsapp.url) +
      '</ul></section>' +

      '<div class="note" style="margin-top:14px">' + ICONS.info +
        '<span>التواصل مباشر مع الأستاذ، ومفيش إعلانات ولا رسايل مزعجة على القنوات.</span></div>' +
    '</div>';
  }

  /* ---------------- حسابي: التقدم المحفوظ على الجهاز ---------------- */
  function pgGet() {
    return (window.NABD_PROGRESS ? window.NABD_PROGRESS.get() : { lessons: {}, quizzes: {}, games: {}, certs: [] });
  }

  function meBar(pct) {
    pct = Math.max(0, Math.min(100, Math.round(pct || 0)));
    return '<div class="mebar" role="img" aria-label="' + ar(pct) + '٪"><span style="width:' + pct + '%"></span></div>';
  }

  function meDate(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    var months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    return ar(d.getDate()) + ' ' + months[d.getMonth()];
  }

  /* بطاقة الطالب في «حسابي»: الاسم + الصف، محفوظين على الجهاز بس.
     نفس مفتاح الدرس (nabd:student) عشان الاسم يبقى واحد في كل حتة. */
  function meProfile() {
    var n = studentName(), g = '';
    try { g = localStorage.getItem('nabd:grade') || ''; } catch (e) {}
    var opts = '<option value="">اختار الصف</option>';
    (D.grades || []).forEach(function (x) {
      opts += '<option value="' + esc(x.id) + '"' + (x.id === g ? ' selected' : '') + '>' + esc(x.short || x.label) + '</option>';
    });
    return '<div class="meprof" data-meprof>' +
      '<label class="nlabel" for="meName">اسمك</label>' +
      '<input id="meName" class="ninput" type="text" maxlength="40" autocomplete="name" placeholder="اكتب اسمك الثلاثي أو الثنائي" value="' + esc(n) + '">' +
      '<label class="nlabel" for="meGrade">صفك</label>' +
      '<select id="meGrade" class="ninput mesel">' + opts + '</select>' +
      '<div class="meprow"><button type="button" class="btn btn-sm" data-mepsave>حفظ</button>' +
      '<span class="mepmsg" data-mepmsg hidden>اتحفظ ✓</span></div>' +
      '<p class="mepnote">كل حاجة بتتسجل على جهازك بس (في المتصفح). مفيش أي بيانات بتتبعت لأي سيرفر، ومحدش بيشوف نتايجك غيرك.</p>' +
      '</div>';
  }

  /* كارت كلمة الأستاذ: مخفي لحد ما الأستاذ يكتب كلمته من لوحة الإدارة.
     مفيش أي نص افتراضي — الكارت مش بيظهر فاضي ولا بنص منقول. */
  function teacherWordCard() {
    var t = '';
    try { t = (window.__NABD_DOC && window.__NABD_DOC.teacherWord && window.__NABD_DOC.teacherWord.text) || ''; } catch (e) {}
    t = String(t || '').trim();
    return '<section class="section" data-twcard' + (t ? '' : ' hidden') + '>' +
      '<div class="card twcard">' +
      '<p class="twhead">كلمة من الأستاذ تميم عبدالتواب</p>' +
      '<p class="twbody" data-twbody>' + (t ? rich(t) : '') + '</p></div></section>';
  }

  function meView() {
    var st = pgGet();
    var quizzes = st.quizzes || {}, games = st.games || {}, certs = st.certs || [];
    var qKeys = Object.keys(quizzes), gKeys = Object.keys(games);

    var out = '<div class="view">' +
      '<p class="crumbs"><a href="#/">الرئيسية</a> / حسابي</p>' +
      '<h1 class="page-title">حسابي</h1>' +
      '<p class="page-sub">كل اللي عملته على الموقع، بالأرقام</p>' +
      meProfile();

    var grades = D.grades.filter(function (g) { return readyLessons(g) > 0; });
    var totalDone = 0, totalReady = 0, gradeBlocks = '';

    grades.forEach(function (g) {
      var all = flatLessons(g);
      var gDone = 0, gReady = 0, unitsHtml = '';
      g.units.forEach(function (u) {
        var inUnit = [];
        all.forEach(function (x, i) { if (x.unit === u && hasContent(x.l)) inUnit.push(i); });
        if (!inUnit.length) return;
        var d = 0;
        inUnit.forEach(function (i) { if (st.lessons[g.id + ':' + i]) d++; });
        gDone += d; gReady += inUnit.length;
        unitsHtml += '<div class="meunit"><div class="meutop"><span>' + esc(u.title) + '</span>' +
          '<span class="menum">' + ar(d) + ' من ' + ar(inUnit.length) + ' درس</span></div>' +
          meBar(inUnit.length ? d * 100 / inUnit.length : 0) + '</div>';
      });
      if (!gReady) return;
      totalDone += gDone; totalReady += gReady;
      var gp = gReady ? Math.round(gDone * 100 / gReady) : 0;
      gradeBlocks += '<div class="megrade"><div class="megtop"><a class="megname" href="#/grade/' + g.id + '">' +
        esc(g.label) + '</a><span class="menum">' + ar(gDone) + ' من ' + ar(gReady) + ' درس · ' + ar(gp) + '٪</span></div>' +
        meBar(gp) + unitsHtml + '</div>';
    });

    var empty = !Object.keys(st.lessons).length && !qKeys.length && !gKeys.length && !certs.length;

    if (empty) {
      out += '<div class="note">' + ICONS.info +
        '<span>لسه مفيش تقدم مسجل على الجهاز ده. ابدأ من <a href="#/grades">الصفوف</a>، خلّص درس وتدريبه، والنتايج والشهادات هتظهر هنا.</span></div>';
    } else {
      out += '<div class="mestats">' +
        '<div class="mestat"><strong>' + ar(totalDone) + '</strong><span>درس خلصته من ' + ar(totalReady) + '</span></div>' +
        '<div class="mestat"><strong>' + ar(qKeys.length) + '</strong><span>اختبار وتدريب</span></div>' +
        '<div class="mestat"><strong>' + ar(gKeys.length) + '</strong><span>لعبة لعبتها</span></div>' +
        '<div class="mestat"><strong>' + ar(certs.length) + '</strong><span>شهادة</span></div>' +
        '</div>';
      out += '<section class="section"><div class="section-head"><h2>الإنجاز في الوحدات</h2>' +
        '<span class="hint">' + ar(totalDone) + ' من ' + ar(totalReady) + ' درس</span></div>' +
        '<div class="card">' + gradeBlocks + '</div></section>';
    }

    if (qKeys.length) {
      var qrows = qKeys.map(function (k) { return quizzes[k]; })
        .sort(function (a, b) { return (b.date || 0) - (a.date || 0); })
        .map(function (q) {
          var nm = q.kind === 'unit' ? ('اختبار وحدة: ' + (q.unit || '')) : ('تدريب درس: ' + (q.lesson || ''));
          return '<li class="merow"><div class="merl"><strong>' + esc(nm) + '</strong>' +
            '<span class="merl-m">' + esc(q.gradeLabel || '') + (q.date ? ' · ' + meDate(q.date) : '') +
            (q.tries > 1 ? ' · ' + ar(q.tries) + ' محاولات' : '') + '</span></div>' +
            '<span class="mebadge">' + ar(q.right) + ' من ' + ar(q.total) + ' · ' + ar(q.pct) + '٪</span></li>';
        }).join('');
      out += '<section class="section"><div class="section-head"><h2>نتايج الاختبارات</h2>' +
        '<span class="hint">' + ar(qKeys.length) + '</span></div><div class="card"><ul class="melist">' + qrows + '</ul></div></section>';
    }

    if (gKeys.length) {
      var grows = gKeys.map(function (k) { return games[k]; })
        .sort(function (a, b) { return (b.date || 0) - (a.date || 0); })
        .map(function (g2) {
          return '<li class="merow"><div class="merl"><strong>' + esc(g2.title || 'لعبة') + '</strong>' +
            '<span class="merl-m">' + esc(g2.lesson || '') + (g2.date ? ' · ' + meDate(g2.date) : '') + '</span></div>' +
            '<span class="mebadge">أحسن نتيجة ' + ar(g2.best || 0) + ' · ' + ar(g2.plays || 1) + ' مرة</span></li>';
        }).join('');
      out += '<section class="section"><div class="section-head"><h2>الألعاب</h2>' +
        '<span class="hint">' + ar(gKeys.length) + ' لعبة</span></div><div class="card"><ul class="melist">' + grows + '</ul></div></section>';
    }

    if (!certs.length) {
      out += '<section class="section"><div class="section-head"><h2>شهاداتي</h2>' +
        '</div><div class="card me-empty">' +
        '<p>لسه مفيش شهادات عندك. الشهادة ورق رسمي باسمك من الأستاذ تميم عبدالتواب، بتتفتح من هنا وتتحفظ على جهازك وتتطبع.</p>' +
        '<ul class="me-empty-list">' +
        '<li><strong>شهادة تقدير للدرس</strong>: تاخدها لما تخلص تدريب الدرس بنتيجة <strong>٨٠٪</strong> أو أكتر.</li>' +
        '<li><strong>شهادة إتمام الوحدة</strong>: تاخدها لما تخلص اختبار الوحدة بنتيجة <strong>٨٠٪</strong> أو أكتر.</li>' +
        '<li><strong>شهادة إتمام المنهج</strong>: تاخدها لما تخلص الاختبار الشامل على المنهج كله بنتيجة <strong>٨٠٪</strong> أو أكتر.</li>' +
        '</ul>' +
        '<p>ابدأ من صفحة <a href="#/grades">الصفوف</a>، اختار صفك، وادخل على أول درس، وخلّص تدريبه — الشهادة هتظهر هنا على طول.</p>' +
        '</div></section>';
    }
    if (certs.length) {
      var crows = certs.map(function (c, ci) {
        var nm = c.kind === 'final' ? 'شهادة إتمام المنهج'
          : (c.kind === 'unit' ? ('شهادة إتمام الوحدة: ' + (c.unit || '')) : ('شهادة تقدير: ' + (c.lesson || '')));
        return '<li class="merow"><div class="merl"><strong>' + esc(nm) + '</strong>' +
          '<span class="merl-m">' + (c.level ? esc(c.level) + ' · ' : '') + esc(c.gradeLabel || '') + (c.date ? ' · ' + meDate(c.date) : '') + '</span></div>' +
          '<span class="mebadge mebadge-gold">' + esc(c.score || '') + '</span>' +
          '<button type="button" class="btn btn-line btn-sm" data-cert="' + ci + '">افتح</button></li>';
      }).join('');
      out += '<section class="section"><div class="section-head"><h2>شهاداتي</h2>' +
        '<span class="hint">' + arCount(certs.length, 'cert') + '</span></div><div class="card"><ul class="melist">' + crows + '</ul></div></section>';
    }

    out += '<div class="cmodal" data-cmodal hidden><div class="cmodal-in">' +
      '<canvas class="qcert" data-ccv aria-label="شهادة"></canvas>' +
      '<div class="btnrow">' +
        '<button type="button" class="btn btn-sm" data-csave>حفظ الشهادة كصورة</button>' +
        '<button type="button" class="btn btn-line btn-sm" data-cprint>طباعة / PDF</button>' +
        '<button type="button" class="btn btn-line btn-sm" data-cclose>إغلاق</button>' +
      '</div></div></div>';
    out += '<div class="note me-save">' + ICONS.info +
      '<span>التقدم بيتحفظ على الجهاز ده بس. لو مسحت بيانات المتصفح أو غيّرت الموبايل، التقدم بيبدأ من الأول.</span></div>' +
      '<div class="btnrow"><button type="button" class="btn btn-line btn-sm" data-mereset>مسح التقدم من الجهاز</button></div>' +
      '</div>';
    out += '<p class="admin-link"><a href="/admin/">الإدارة</a></p>';
    return out;
  }

  function wireMe() {
    wireCerts();
    var b = document.querySelector('[data-mereset]');
    if (!b) return;
    b.addEventListener('click', function () {
      if (!window.confirm('هتمسح كل التقدم المحفوظ على الجهاز ده: الدروس والنتايج والشهادات. متأكد؟')) return;
      if (window.NABD_PROGRESS) window.NABD_PROGRESS.reset();
      render();
    });
  }

  /* تاريخ الشهادة المخزّن بصيغة «٢٧ ديسمبر ٢٠٢٦» */
  function certDateStr(ts) {
    var M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    var d = ts ? new Date(ts) : new Date();
    if (isNaN(d.getTime())) d = new Date();
    return ar(d.getDate()) + ' ' + M[d.getMonth()] + ' ' + ar(d.getFullYear());
  }

  function lessonCertOf(gid, idx, title) {
    var st = pgGet(), certs = st.certs || [];
    for (var i = certs.length - 1; i >= 0; i--) {
      var c = certs[i];
      if (c && c.kind === 'lesson' && String(c.grade) === String(gid) && (!title || c.lesson === title)) return c;
    }
    return null;
  }

  function needName() {
    if (studentName()) return false;
    showOnboard(true);
    return true;
  }

  function openLessonCert(c) {
    if (needName()) return;
    var m = document.querySelector('[data-lcert]');
    if (!m) {
      m = document.createElement('div');
      m.className = 'cmodal';
      m.setAttribute('data-lcert', '');
      m.innerHTML = '<div class="cmodal-in"><canvas class="qcert" data-lcanvas aria-label="شهادة"></canvas>' +
        '<div class="btnrow"><button type="button" class="btn btn-sm" data-lsave>حفظ الشهادة كصورة</button>' +
        '<button type="button" class="btn btn-line btn-sm" data-lprint>طباعة / PDF</button>' +
        '<button type="button" class="btn btn-line btn-sm" data-lclose>إغلاق</button></div></div>';
      document.body.appendChild(m);
    }
    var cv = m.querySelector('[data-lcanvas]');
    m.removeAttribute('hidden');
    try { if (window.NABD_CERT && cv) window.NABD_CERT.render(cv, certData(c)); } catch (e) {}
    m.querySelector('[data-lsave]').onclick = function () {
      if (!cv) return;
      cv.toBlob(function (b) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(b);
        a.download = 'شهادة-' + (certName() || '') + '.png';
        document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 4000);
      }, 'image/png');
    };
    m.querySelector('[data-lprint]').onclick = function () {
      if (!cv) return;
      var w = window.open('', '_blank');
      if (w) {
        var img = cv.toDataURL('image/png');
        w.document.write('<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>شهادة</title><style>@page{size:A4 landscape;margin:8mm}body{margin:0;display:grid;place-items:center;background:#fff}img{width:100%;max-width:100%;height:auto}</style></head><body><img src="' + img + '" onload="window.focus();window.print()"></body></html>');
        w.document.close();
      }
    };
    m.querySelector('[data-lclose]').onclick = function () { m.setAttribute('hidden', ''); };
  }

  function wireLessonCert() {
    var card = document.querySelector('[data-ccg]');
    if (!card) return;
    var gid = card.getAttribute('data-ccg');
    var idx = parseInt(card.getAttribute('data-cci'), 10);
    var tEl = card.querySelector('[data-cctitle]');
    var sEl = card.querySelector('[data-ccsub]');
    var c = lessonCertOf(gid, idx);
    if (!c) return;
    card.className = 'certcard ready';
    if (sEl) sEl.textContent = 'شهادتك جاهزة';
    card.addEventListener('click', function (e) {
      e.preventDefault();
      openLessonCert(c);
    });
  }

  function certData(c) {
    var isUnit = c.kind === 'unit', isFinal = c.kind === 'final';
    var what = isUnit ? (c.unit || '') : (c.lesson || '');
    return {
      variant: isFinal ? 'final' : (isUnit ? 'unit' : 'lesson'),
      title: c.title || (isFinal ? 'شهادة إتمام المنهج' : (isUnit ? 'شهادة إتمام الوحدة' : 'شهادة تقدير')),
      subtitle: c.level || (isFinal ? 'إتمام المنهج' : (isUnit ? 'إتمام اختبار الوحدة' : 'إتمام التدريب')),
      name: certName(),
      testName: c.testName || '',
      certNo: c.certNo || '',
      pct: c.pct || 0,
      lesson: c.lesson || '',
      unit: c.unit || '',
      grant: 'تمنح هذه الشهادة إلى',
      sentence: c.lesson ? ('لإتمامه اختبار درس «' + c.lesson + '» بنجاح') : '',
      gradeLine: c.gradeLabel ? (c.gradeLabel + ' — اللغة العربية: ' + (D.meta.term || '')) : '',
      line1: what,
      line2: (c.gradeLabel || '') + (what ? ' — ' + what : '') + ' — اللغة العربية',
      score: c.score || '',
      date: certDateStr(c.date),
      dateMs: c.date || Date.now(),
      design: c.design || ((c.pct || 0) >= 80 ? 'teacher' : 'classic')
    };
  }

  function wireCerts() {
    var modal = document.querySelector('[data-cmodal]');
    var st = pgGet();
    var certs = st.certs || [];
    var btns = document.querySelectorAll('[data-cert]');
    for (var i = 0; i < btns.length; i++) btns[i].addEventListener('click', function () {
      var c = certs[parseInt(this.getAttribute('data-cert'), 10)];
      if (!c || !modal) return;
      var cv = modal.querySelector('[data-ccv]');
      var data = certData(c);
      modal.removeAttribute('hidden');
      if (window.NABD_CERT && cv) {
        try {
          window.NABD_CERT.render(cv, data);
          if (data.variant === 'unit') cv.classList.add('qcert-unit');
          else cv.classList.remove('qcert-unit');
        } catch (e) {}
      }
      var save = modal.querySelector('[data-csave]');
      var print = modal.querySelector('[data-cprint]');
      var close = modal.querySelector('[data-cclose]');
      save.onclick = function () {
        if (!cv) return;
        cv.toBlob(function (blob) {
          var a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = (data.title || 'شهادة') + '-' + (data.name || '') + '.png';
          document.body.appendChild(a); a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 4000);
        }, 'image/png');
      };
      print.onclick = function () {
        if (!cv) return;
        var w = window.open('', '_blank');
        if (!w) return;
        var img = cv.toDataURL('image/png');
        w.document.write('<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>شهادة</title>' +
          '<style>@page{size:A4 landscape;margin:8mm}body{margin:0;display:grid;place-items:center;background:#fff}img{width:100%;max-width:100%;height:auto}</style>' +
          '</head><body><img src="' + img + '" onload="window.focus();window.print()"></body></html>');
        w.document.close();
      };
      close.onclick = function () { modal.setAttribute('hidden', ''); };
    });
  }

  function aboutView() {
    var ps = [
      "معلم لغة عربية، خريج كلية اللغة العربية بجامعة الأزهر الشريف بتقدير امتياز.",
      "بدأ شغفي بالتدريس منذ الصغر، حيث كنت أجد متعتي في شرح الدروس لزملائي وتبسيط المعلومات لهم ومساعدتهم على فهم ما يصعب عليهم، حتى أصبح التعليم بالنسبة لي شغفًا ورغبة حقيقية قبل أن يكون مجالًا للعمل.",
      "أمتلك خبرة في تدريس اللغة العربية لمدة 4 أعوام، من خلال التدريس المدرسي والدروس الخاصة والتعليم أونلاين، للطلاب المصريين وغير المصريين، حتى المرحلة الجامعية.",
      "أعتمد في تدريسي على تبسيط المعلومة، والتدرج في الشرح من الأساسيات إلى المستويات المتقدمة، مع الاهتمام بالفهم والتطبيق والتدريب العملي، وربط القواعد النحوية بالشواهد القرآنية والأدبية والأمثلة الحياتية.",
      "ولا أرى أن رسالة المعلم تقتصر على نقل المعرفة وتعليم المناهج، بل تمتد إلى بناء الإنسان وتشكيل وعيه وغرس القيم والأخلاق الحميدة في نفسه؛ لذلك أحرص على توجيه طلابي ونصحهم، وتنمية روح المسؤولية والاحترام وحب التعلم لديهم، إيمانًا مني بأن أثر المعلم الحقيقي لا يُقاس بما يتركه من معلومات فحسب، بل بما يتركه من أثر طيب في نفوس طلابه وشخصياتهم.",
      "رسالتي: أن أجعل تعلم اللغة العربية تجربة ممتعة ومثمرة، وأن أساهم في بناء جيل يجمع بين العلم والأخلاق، ويمتلك المعرفة والوعي والثقة بالنفس، ويستطيع أن يحقق أفضل ما لديه."
    ];
    return '<div class="view">' +
      '<p class="crumbs"><a href="#/">الرئيسية</a> / عن الأستاذ</p>' +
      '<h1 class="page-title">الأستاذ تميم عبدالتواب | معلم اللغة العربية</h1>' +
      '<div class="card lsec">' + ps.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>' +
      '</div>';
  }

  function notFound() {
    return '<div class="view"><h1 class="page-title">الصفحة مش موجودة</h1>' +
      '<p class="page-sub">يمكن اللينك قديم. <a href="#/">ارجع للرئيسية</a>.</p></div>';
  }

  /* ---------------- router ---------------- */

  function setActive(nav) {
    var els = document.querySelectorAll('[data-nav]');
    for (var i = 0; i < els.length; i++) {
      var on = els[i].getAttribute('data-nav') === nav;
      els[i].classList.toggle('active', on);
      if (on) els[i].setAttribute('aria-current', 'page');
      else els[i].removeAttribute('aria-current');
    }
  }

  function wireUnits() {
    var heads = document.querySelectorAll('.unit-head');
    for (var i = 0; i < heads.length; i++) {
      heads[i].addEventListener('click', function () {
        var body = this.parentNode.querySelector('.unit-body');
        var open = this.getAttribute('aria-expanded') === 'true';
        this.setAttribute('aria-expanded', open ? 'false' : 'true');
        if (open) body.setAttribute('hidden', '');
        else body.removeAttribute('hidden');
      });
    }
  }

  /* ---------------- مسارات حقيقية + بيانات الصفحة لمحركات البحث ---------------- */
  var SITE = 'https://nabd-allugha.github.io';
/* الفيديو بيفتح بره: جوه التطبيق بننقّل الصفحة نفسها عشان أندرويد يفتح يوتيوب/المتصفح */
document.addEventListener('click', function (e) {
  var t = e.target;
  while (t && t !== document.body) {
    if (t.hasAttribute && t.hasAttribute('data-ytlink')) {
      if (location.hostname === 'appassets.androidplatform.net') { e.preventDefault(); location.href = t.getAttribute('href'); }
      return;
    }
    t = t.parentNode;
  }
});
  var BRAND = 'نبض اللغة العربية — الأستاذ تميم عبدالتواب';
  var HOME_TITLE = 'نبض اللغة العربية — الأستاذ تميم عبدالتواب | شرح وتدريبات اللغة العربية';
  var HOME_DESC = 'شرح وتدريبات اللغة العربية على منهج وزارة التربية والتعليم ٢٠٢٦/٢٠٢٧ من رابعة ابتدائي لتالتة إعدادي، مع الأستاذ تميم عبدالتواب: شرح كل درس، قواعد نحوية وإملائية، وتدريبات تفاعلية بشهادة تقدير.';

  function pathToParts(p) {
    /* /index.html (زي ما التطبيق بيفتحه) = الرئيسية، مش صفحة مش موجودة */
    var seg = (p || '/').replace(/\/index\.html$/i, '/').replace(/\/+$/, '').split('/').filter(Boolean);
    if (!seg.length) return [];
    if (seg[0] === 'grades' || seg[0] === 'notes' || seg[0] === 'contact' || seg[0] === 'me' || seg[0] === 'book' || seg[0] === 'about' || seg[0] === 'athkar' || seg[0] === 'reviews' || seg[0] === 'araa' || seg[0] === 'admin') return [seg[0]];
    if (seg[0] === 'games') return ['games'].concat(seg.slice(1, 4));
    if (seg[0] === 'grade' && seg[1]) return ['grade', seg[1]];
    if (/^p[1-6]$/.test(seg[0]) && (seg[1] === 'games' || seg[1] === 'tests' || seg[1] === 'review')) {
      if (seg[3]) return ['grade', seg[0], seg[1], seg[2] + '/' + seg[3]];
      return seg[2] ? ['grade', seg[0], seg[1], seg[2]] : ['grade', seg[0], seg[1]];
    }
    if (/^p[1-6]$/.test(seg[0]) && seg[1] === 'models') return ['models', seg[0]];
    if (/^p[1-6]$/.test(seg[0])) {
      if (seg[1] === 'lesson' && seg[2]) return ['lesson', seg[0], seg[2]];
      return ['grade', seg[0]];
    }
    return null;
  }

  function partsToPath(parts) {
    if (!parts.length) return '/';
    if (parts[0] === 'grade') return '/' + parts[1] + '/' + (parts[2] ? parts[2] + '/' + (parts[3] ? parts[3] + '/' : '') : '');
    if (parts[0] === 'lesson') return '/' + parts[1] + '/lesson/' + parts[2] + '/';
    if (parts[0] === 'games') return '/games/' + parts.slice(1).map(function (x) { return x + '/'; }).join('');
    return '/' + parts[0] + '/';
  }

  function currentParts() {
    var h = (location.hash || '').replace(/^#/, '').split('?')[0];
    if (h) {
      var hs = h.split('/').filter(Boolean);
      if (hs[0] === 'grade' && hs.length >= 4) hs = [hs[0], hs[1], hs[2], hs.slice(3).join('/')];
      return hs;
    }
    var p = pathToParts(location.pathname);
    return p || ['__404'];
  }

  function setPageMeta(title, desc, path) {
    document.title = title;
    var canon = SITE + path;
    function ensure(sel, tag, attrs) {
      var el = document.head.querySelector(sel);
      if (!el) {
        el = document.createElement(tag);
        for (var k in attrs) el.setAttribute(k, attrs[k]);
        document.head.appendChild(el);
      }
      return el;
    }
    ensure('meta[name="description"]', 'meta', { name: 'description' }).setAttribute('content', desc);
    ensure('link[rel="canonical"]', 'link', { rel: 'canonical' }).setAttribute('href', canon);
    ensure('meta[property="og:title"]', 'meta', { property: 'og:title' }).setAttribute('content', title);
    ensure('meta[property="og:description"]', 'meta', { property: 'og:description' }).setAttribute('content', desc);
    ensure('meta[property="og:url"]', 'meta', { property: 'og:url' }).setAttribute('content', canon);
  }

  function wireToc() {
    var chips = document.querySelectorAll('.toc-chip,.nsbtn[data-sec]');
    for (var i = 0; i < chips.length; i++) {
      chips[i].addEventListener('click', function () {
        var id = this.getAttribute('data-sec');
        var sec = document.getElementById(id);
        if (!sec) return;
        var det = sec.querySelector('details.acc');
        if (det && !det.open) det.open = true;
        var y = sec.getBoundingClientRect().top + window.pageYOffset - 74;
        window.scrollTo({ top: y, behavior: 'smooth' });
        var sum = sec.querySelector('summary');
        if (sum) { sum.setAttribute('tabindex', '-1'); sum.focus({ preventScroll: true }); }
      });
    }
  }

  /* ---------------- بحث في الموقع ----------------
     الفهرس الجاهز بيتبني في البناء من كل الدروس والمراجعات والمذكرات
     (assets/search-index.min.js) وبيتحمّل أول ما المستخدم يفتح البحث.
     لو الملف مش موجود (أوفلاين أول مرة) بنرجع نبني من اللي محمّل في الصفحة. */
  var SEARCH_INDEX = null;   /* [{t: العنوان, k: النوع, u: اللينك, x: كلمات الصفحة}] */
  var SEARCH_STATE = 0;      /* 0 = لسه، 1 = بيحمّل، 2 = جاهز */
  var SEARCH_WAIT = [];

  function normAr(x) {
    return String(x || '')
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[^\u0621-\u064Aa-zA-Z0-9\u0660-\u0669]+/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function indexPages(pages) {
    var idx = [];
    for (var i = 0; i < pages.length; i++) {
      var p = pages[i];
      if (!p || !p[0] || !p[2]) continue;
      idx.push({ t: p[0], k: p[1] || '', u: p[2], x: p[3] || '' });
    }
    return idx;
  }
  function buildSearchIndex() {
    var idx = [];
    D.grades.forEach(function (g) {
      idx.push({ t: g.label, k: 'صفحة صف', u: '/' + g.id + '/', x: normAr(g.label + ' ' + g.short + ' ' + g.stage) });
      flatLessons(g).forEach(function (x, i) {
        if (!x.l.content) return;
        var txt = (x.l.content.sections || []).map(function (sc) {
          return (sc.h || '') + ' ' + (sc.paras || []).join(' ') + ' ' + (sc.list || []).join(' ');
        }).join(' ');
        idx.push({ t: x.l.title, k: g.short + ' · ' + x.l.type, u: '/' + g.id + '/lesson/' + i + '/',
          x: normAr(x.l.title + ' ' + x.l.type + ' ' + x.unit.title + ' ' + g.label + ' ' + g.short + ' ' + txt) });
      });
    });
    (D.booklets || []).forEach(function (b) {
      idx.push({ t: b.title + ' — ' + b.grade, k: 'مذكرة', u: '/notes/', x: normAr(b.title + ' ' + b.grade + ' مذكرة قواعد') });
    });
    return idx;
  }
  function searchReady(cb) {
    if (SEARCH_STATE === 2) { cb(); return; }
    SEARCH_WAIT.push(cb);
    if (SEARCH_STATE === 1) return;
    SEARCH_STATE = 1;
    function done() {
      SEARCH_STATE = 2;
      var q = SEARCH_WAIT; SEARCH_WAIT = [];
      for (var i = 0; i < q.length; i++) { try { q[i](); } catch (e) {} }
    }
    function use() { SEARCH_INDEX = indexPages(window.NABD_SEARCH.pages); done(); }
    function fallback() { SEARCH_INDEX = buildSearchIndex(); done(); }
    if (window.NABD_SEARCH && window.NABD_SEARCH.pages) { use(); return; }
    var el = document.createElement('script');
    el.src = '/assets/search-index.min.js';
    el.defer = true;
    el.onload = function () { if (window.NABD_SEARCH && window.NABD_SEARCH.pages) use(); else fallback(); };
    el.onerror = fallback;
    document.head.appendChild(el);
  }
  /* مطابقة كلمة كاملة (أو بادئة ٤ حروف للصرف: مفعول/المفعول) — مش indexOf جوه الكلمة */
  function wHit(token, w) {
    if (token === w) return true;
    if (w.length < 4) return false;
    return token.length >= 4 && token.slice(0, 4) === w.slice(0, 4);
  }
  function tokensOf(it) {
    if (!it.tk) {
      var seen = {}, out = [];
      var ws = String(it.x || '').split(' ');
      for (var i = 0; i < ws.length; i++) if (ws[i] && !seen[ws[i]]) { seen[ws[i]] = 1; out.push(ws[i]); }
      it.tk = out;
    }
    return it.tk;
  }
  function runSearch(q) {
    if (!SEARCH_INDEX || !SEARCH_INDEX.length) return [];
    var n = normAr(q);
    if (!n) return [];
    var qw = n.split(' ').filter(Boolean);
    if (!qw.length) return [];
    var N = SEARCH_INDEX.length, i, j, k;
    /* df: في كام صفحة الكلمة دي موجودة (كلمة كاملة أو بادئة) */
    var df = {};
    for (i = 0; i < qw.length; i++) {
      if (df[qw[i]] !== undefined) continue;
      var c = 0;
      for (k = 0; k < N; k++) {
        var tk = tokensOf(SEARCH_INDEX[k]);
        for (j = 0; j < tk.length; j++) if (wHit(tk[j], qw[i])) { c++; break; }
      }
      df[qw[i]] = c;
    }
    /* الكلمات الشائعة (أكتر من ٤٠٪ من الصفحات) مش شرط إلزامي — بتزود الدرجة بس */
    var need = qw.filter(function (w) { return df[w] > 0 && df[w] / N <= 0.4; });
    var hits = [];
    for (k = 0; k < N; k++) {
      var it = SEARCH_INDEX[k], tk = tokensOf(it), okAll = true, matched = 0, idf = 0;
      for (i = 0; i < need.length; i++) {
        var found = false;
        for (j = 0; j < tk.length; j++) if (wHit(tk[j], need[i])) { found = true; break; }
        if (!found) { okAll = false; break; }
      }
      if (!okAll) continue;
      for (i = 0; i < qw.length; i++) {
        for (j = 0; j < tk.length; j++) if (wHit(tk[j], qw[i])) { matched++; idf += (1 - df[qw[i]] / N); break; }
      }
      if (!matched) continue;
      /* عدد مرات ظهور الجملة كاملة (وزن عالي) */
      var phrase = 0, from = 0, pos;
      while (phrase < 3 && (pos = String(it.x).indexOf(n, from)) > -1) { phrase++; from = pos + n.length; }
      /* مطابقة العنوان (أعلى وزن) */
      var nt = normAr(it.t), titleScore = 0;
      if (nt.indexOf(n) === 0) titleScore = 120;
      else if (nt.indexOf(n) > -1) titleScore = 90;
      else {
        var allT = true;
        for (i = 0; i < need.length; i++) if (nt.indexOf(need[i]) === -1) { allT = false; break; }
        if (allT && need.length) titleScore = 60;
      }
      var score = phrase * 100 + titleScore + Math.round(idf * 25) + matched;
      hits.push({ it: it, score: score, len: String(it.x).length });
    }
    /* ترتيب: الدرجة، وعند التعادل الصفحة الأقصر الأول */
    hits.sort(function (a, b) { return (b.score - a.score) || (a.len - b.len); });
    return hits.slice(0, 12).map(function (h) {
      var it = h.it;
      it.why = snippet(it.x, n);
      return it;
    });
  }
  /* مقتطف: ٢٠ حرف قبل الكلمة و٢٠ بعدها عشان تعرف النتيجة طلعت ليه */
  function snippet(x, n) {
    var t = String(x || '');
    var i = t.indexOf(n);
    if (i < 0) {
      var w = n.split(' ')[0];
      i = t.indexOf(w);
      if (i < 0) return '';
    }
    var a = Math.max(0, i - 20), b = Math.min(t.length, i + n.length + 20);
    return (a > 0 ? '…' : '') + t.slice(a, b).trim() + (b < t.length ? '…' : '');
  }

  function wireSearch() {
    var btn = document.getElementById('searchBtn');
    var panel = document.getElementById('searchPanel');
    var input = document.getElementById('searchInput');
    var list = document.getElementById('searchResults');
    var close = document.getElementById('searchClose');
    if (!btn || !panel || !input || !list) return;
    function open() {
      panel.hidden = false;
      document.body.classList.add('search-open');
      input.value = '';
      list.innerHTML = '';
      searchReady(function () {});   /* نجهّز الفهرس قبل ما يكتب */
      setTimeout(function () { input.focus(); }, 40);
    }
    function shut() {
      panel.hidden = true;
      document.body.classList.remove('search-open');
    }
    function render(q) {
      var res = runSearch(q);
      if (!res.length) {
        list.innerHTML = '<li class="sp-empty">مفيش نتيجة. جرّب كلمة تانية، أو كلّم الأستاذ على واتساب.</li>';
        return;
      }
      list.innerHTML = res.map(function (r) {
        return '<li><a class="sp-hit" href="' + r.u + '"><strong>' + esc(r.t) + '</strong><span>' + esc(r.k) + '</span>' +
          (r.why ? '<em class="sp-why">' + esc(r.why) + '</em>' : '') + '</a></li>';
      }).join('');
    }
    /* خانة البحث في الرئيسية: بتفتح نفس اللوحة وبتستخدم نفس الفهرس (بيتحمّل أول لمسة) */
    /* خانة الرئيسية: نتايج inline تحت الخانة، من غير لوحة */
    var GRADES = { p1: 'أولى إعدادي', p2: 'تانية إعدادي', p3: 'تالتة إعدادي', p4: 'رابعة ابتدائي', p5: 'خامسة ابتدائي', p6: 'سادسة ابتدائي' };
    function gradeOf(u, title) {
      var m = String(u || '').match(/^\/(p[1-6])\//);
      if (m) return GRADES[m[1]] || '';
      /* المذكرات وصفحات مش مربوطة بصف: الصف من العنوان بعد آخر شرطة */
      var t = String(title || '');
      var i = t.lastIndexOf('—');
      if (i > -1) {
        var tail = t.slice(i + 1).trim();
        for (var k in GRADES) if (GRADES[k] && tail.indexOf(GRADES[k]) > -1) return GRADES[k];
      }
      return '';
    }
    function typeOf(u) {
      var t = String(u || '');
      if (t.indexOf('/notes/') === 0) return 'مذكرة';
      if (t.indexOf('/review/') > -1) return 'مراجعة';
      if (t.indexOf('/lesson/') > -1) return 'درس';
      if (t.indexOf('/tests/') > -1) return 'اختبار';
      if (t.indexOf('/games/') > -1) return 'لعبة';
      return 'صفحة صف';
    }
    function hrender(q) {
      var box = document.getElementById('homeSearchResults');
      if (!box) return;
      var v = String(q || '').trim();
      if (v.length < 2) { box.hidden = true; box.innerHTML = ''; return; }
      if (SEARCH_STATE !== 2) {
        box.hidden = false;
        box.innerHTML = '<p class="hres-empty">بندوّر…</p>';
        searchReady(function () { var hi = document.getElementById('homeSearchInput'); if (hi && hi.value.trim() === v) hrender(v); });
        return;
      }
      var res = runSearch(v);
      if (!res.length) { box.hidden = false; box.innerHTML = '<p class="hres-empty">مفيش نتيجة. جرّب كلمة تانية.</p>'; return; }
      var h = '<div class="hres-count">' + ar(res.length) + ' نتيجة</div>';
      for (var i = 0; i < res.length; i++) {
        var r = res[i], sub = [gradeOf(r.u, r.t), typeOf(r.u)].filter(Boolean).join(' · ');
        h += '<a class="hres-item" href="' + r.u + '">' +
          '<span class="hres-body"><span class="hres-t">' + esc(r.t) + '</span>' +
          (sub ? '<span class="hres-s">' + esc(sub) + '</span>' : '') +
          (r.why ? '<span class="hres-w">' + esc(r.why) + '</span>' : '') + '</span>' +
          '<span class="hres-a" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5 8 12l7 7"/></svg></span></a>';
      }
      box.innerHTML = h;
      box.hidden = false;
    }
    function hgo() {
      var hin = document.getElementById('homeSearchInput');
      if (!hin) return;
      var hx = document.querySelector('[data-hclear]');
      if (hx) hx.hidden = !hin.value.length;
      hrender(hin.value);
    }
    document.addEventListener('focusin', function (e) {
      if (e.target && e.target.id === 'homeSearchInput') hgo();
    });
    document.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'homeSearchInput') hgo();
    });
    document.addEventListener('click', function (e) {
      var tapIn = e.target && e.target.closest ? e.target.closest('#homeSearchInput') : null;
      if (tapIn) { hgo(); return; }
      var b = e.target && e.target.closest ? e.target.closest('[data-hclear]') : null;
      if (!b) return;
      e.preventDefault();
      var hin = document.getElementById('homeSearchInput');
      if (hin) { hin.value = ''; hin.focus(); }
      input.value = ''; list.innerHTML = '';
      var hbox = document.getElementById('homeSearchResults');
      if (hbox) { hbox.innerHTML = ''; hbox.hidden = true; }
      b.hidden = true;
    });
    btn.addEventListener('click', function () { if (panel.hidden) open(); else shut(); });
    if (close) close.addEventListener('click', shut);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) shut(); });
    input.addEventListener('input', function () {
      var q = input.value.trim();
      if (q.length < 2) { list.innerHTML = ''; return; }
      if (SEARCH_STATE !== 2) {
        list.innerHTML = '<li class="sp-empty">بندوّر…</li>';
        searchReady(function () { if (input.value.trim() === q) render(q); });
        return;
      }
      render(q);
    });
  }


  /* ---------------- إحصاءات: عدّاد بتاعنا على الـWorker ----------------
     مفيش أي موقع تالت ومفيش أي كوكي إعلانات.
     المتصفح اللي بيفتح /admin/ بمفتاح الردود بيتعلّم «مستثنى» (nabd:nostats)
     وفتحاته مش بتتعدّ خلاص. و?nostats في أي لينك بيعمل نفس الحاجة. */
  var STATS_URL = 'https://nabd-reviews.nabd-allugha.workers.dev/hit';
  function statsOff() {
    try {
      if (localStorage.getItem('nabd:nostats') === '1') return true;
      if (location.search.indexOf('nostats') >= 0) {
        try { localStorage.setItem('nabd:nostats', '1'); } catch (e) {}
        return true;
      }
    } catch (e) {}
    return false;
  }
  /* العدّاد: بنجمع في الذاكرة وبعت رسالة واحدة بس للجلسة/الصفحة (pageviews + visits).
     مفيش مفتاح لكل صفحة/درس ومفيش devices — ده كان بيكلّف كتابات كتير على KV. */
  var STATBUF = {}, STAT_HOOKED = 0;
  function statBump(k) { STATBUF[k] = (STATBUF[k] || 0) + 1; }
  function statSend() {
    if (window.NABD_STATS === false) return;
    try {
      var ks = [], k;
      for (k in STATBUF) { if (STATBUF[k] > 0) ks.push(k + ':' + STATBUF[k]); }
      if (!ks.length) return;
      var body = ks.join(',');
      STATBUF = {};
      var u = STATS_URL + '?b=' + encodeURIComponent(body) + '&r=' + Math.random().toString(36).slice(2, 7);
      if (navigator.sendBeacon) { try { if (navigator.sendBeacon(u)) return; } catch (e) {} }
      if (window.fetch) fetch(u, { mode: 'cors', keepalive: true, cache: 'no-store' }).catch(function () {});
      else { var im = new Image(); im.src = u; }
    } catch (e) {}
  }

  function deviceId() {
    try {
      var d = localStorage.getItem('nabd:dev');
      if (!d) {
        d = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        localStorage.setItem('nabd:dev', d);
      }
      return d;
    } catch (e) { return ''; }
  }

  function track(parts) {
    try {
      if (window.NABD_STATS === false || statsOff()) return;
      deviceId();
      statBump('pageviews');
      try {
        if (!sessionStorage.getItem('nabd:sess')) { sessionStorage.setItem('nabd:sess', '1'); statBump('visits'); }
      } catch (e2) {}
      if (!STAT_HOOKED) {
        STAT_HOOKED = 1;
        document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') statSend(); });
        window.addEventListener('pagehide', statSend);
        setTimeout(statSend, 6000); /* شبكة أمان لو الصفحة فضلت مفتوحة */
      }
    } catch (e) {}
  }

  /* تحميل السكربتات التقيلة (الأسئلة/المراجعات) وقت الحاجة بس */
  var PENDING = {};
  function ensureScript(globalName, src, cb) {
    if (window[globalName]) { cb(); return; }
    if (PENDING[globalName]) { PENDING[globalName].push(cb); return; }
    PENDING[globalName] = [cb];
    var el = document.createElement('script');
    el.src = src;
    el.defer = true;
    el.onload = function () {
      var q = PENDING[globalName] || [];
      PENDING[globalName] = null;
      for (var i = 0; i < q.length; i++) { try { q[i](); } catch (e) {} }
    };
    el.onerror = function () { PENDING[globalName] = null; };
    document.head.appendChild(el);
  }

  /* بنك الأسئلة مقسّم: لكل صفحة شريحتها. QLOAD بيتابع التحميل، وQLOADED اللي خلص. */
  var QLOAD = {}, QLOADED = {};
  function quizKeysFor(parts) {
    if (!parts || !parts.length) return [];
    var gid = parts[1], out = [];
    if (parts[0] === 'lesson') {
      if (!gid || !parts[2]) return [];
      out.push(gid + ':' + parts[2], gid + ':lesson:' + parts[2] + ':passage');
    } else if (parts[0] === 'grade' && parts[2] === 'tests' && parts[3]) {
      var t = String(parts[3]), mm;
      if (t === 'final') out.push(gid + ':final');
      else if ((mm = t.match(/^unit\/(\d+)$/))) out.push(gid + ':unit:' + mm[1], gid + ':unit:' + mm[1] + ':passage', gid + ':unit:' + mm[1] + ':open');
      else if (/^\d+$/.test(t)) out.push(gid + ':test:' + t, gid + ':' + t, gid + ':lesson:' + t + ':passage');
    }
    var map = window.NABD_QM || {}, files = [];
    for (var i = 0; i < out.length; i++) {
      var f = map[out[i]];
      if (f && files.indexOf(f) < 0) files.push(f);
    }
    return files;
  }
  function quizChunkNeeded(parts) {
    var files = quizKeysFor(parts), miss = [];
    for (var i = 0; i < files.length; i++) if (!QLOADED[files[i]]) miss.push(files[i]);
    return miss;
  }
  function loadQuizChunk(slug, cb) {
    if (QLOADED[slug]) { cb(); return; }
    if (QLOAD[slug]) { QLOAD[slug].push(cb); return; }
    QLOAD[slug] = [cb];
    var el = document.createElement('script');
    el.src = '/assets/q/' + slug + '.min.js' + (window.NABD_QV ? '?v=' + window.NABD_QV : '');
    el.defer = true;
    el.onload = el.onerror = function () {
      QLOADED[slug] = 1;
      var q = QLOAD[slug] || [];
      QLOAD[slug] = null;
      for (var i = 0; i < q.length; i++) { try { q[i](); } catch (e) {} }
    };
    document.head.appendChild(el);
  }

  /* لينكات حقيقية بدل الهاش + تنقّل بدون إعادة تحميل */
  function hashToParts(h) {
    var hs = String(h || '').replace(/^#\/?/, '').split('?')[0].split('/').filter(Boolean);
    if (hs.length === 5 && hs[0] === 'grade') hs = [hs[0], hs[1], hs[2], hs[3] + '/' + hs[4]];
    return hs;
  }
  function fixHashLinks(root) {
    if (!root || !root.querySelectorAll) return;
    var as = root.querySelectorAll('a[href^="#/"]');
    for (var i = 0; i < as.length; i++) {
      var p = partsToPath(hashToParts(as[i].getAttribute('href')));
      if (p) as[i].setAttribute('href', p);
    }
  }

  var STATIC_PATH = location.pathname;
  var FIRST_RENDER = true;
  function render() {
    var _first = FIRST_RENDER; FIRST_RENDER = false;
    var parts = currentParts();
    /* صفحة نوع لعبة مفتوحة مباشرة (من غير hash): الستاتيك فيه القائمة الجاهزة —
       مبنرسمهاش من جديد لأن محتوى الصفوف مش محمّل هنا فبتطلع فاضية */
    if (!location.hash && parts[0] === 'games' && parts[1] && !parts[2]) {
      /* الصفحة الستاتيكية موجودة عندنا؟ سيبها زي ما هي */
      if (document.querySelector('[data-games-static]')) return;
      /* إحنا جوّه شل التطبيق: حوّل لمسار الهاش عشان الراوتر يرسمها بدل ما تطلع فاضية */
      try { history.replaceState({}, '', '#/games/' + parts[1] + '/'); } catch (e) {}
    }
    /* صفحة النماذج: محتواها جاهز من السيرفر — مش بنرسمها بالجافاسكريبت */
    if (parts[0] === 'models') {
      if (document.querySelector('[data-models]')) return;
      /* جوّه الشل: بنجيب صفحة النماذج ونركّبها بدل تحميل صفحة كاملة (كان بيطلّع من التطبيق) */
      var _mp = '/' + parts[1] + '/models/';
      if (app) app.innerHTML = '<div class="view"><p class="page-sub">بنجهّز النماذج…</p></div>';
      try { setActive('grades'); } catch (eM0) {}
      fetch(_mp, { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (h) {
        var mm = h.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
        if (!mm) throw new Error('no main');
        if (app) app.innerHTML = mm[1];
        try { setActive('grades'); } catch (eM1) {}
        fixHashLinks(app);
      }).catch(function () { try { location.assign(_mp); } catch (eM2) {} });
      return;
    }
    /* صفحة لعبة ستاتيك (/games/<type>/<gid>/<idx>/): محتوى الدرس لازم يتحمّل الأول
       عشان اللعبة تلاقي بياناتها بدل «مفيش محتوى كفاية للعبة دي» */
    if (parts[0] === 'games' && parts[1] && parts[2] && parts[3] != null && !lessonReady(parts[2], parts[3])) {
      loadLesson(parts[2], parts[3], render);
      return;
    }
    /* طول ما إحنا على نفس المسار الثابت (من غير hash) الصفحة جاهزة من السيرفر —
       منمسحهاش: بيحافظ على عناصر الصوت، وبيمنع إعادة رسم بمحتوى قديم */
    /* الرسم في المتصفح مطلوب: الاختبارات التفاعلية والألعاب بتتركّب هنا.
       عنصر الصوت بيتحفظ: بنسجّل حالته قبل الاستبدال ونرجّعه بعده. */
    /* أول رسم على صفحة ستاتيك (درس/اختبار): الصفحة جاهزة من السيرفر —
       مش بنعيد بناء الـDOM كله، بنسيب المحتوى زي ما هو ونوصّل التفاعل بس.
       ده بيقلل الـlayout shift وبيخلي الصفحة قابلة للتفاعل أسرع. */
    var keepStatic = false;
    if (_first && !location.hash && app && app.querySelector('.view') &&
        (parts[0] === 'lesson' || (parts[0] === 'grade' && parts[2] === 'tests'))) keepStatic = true;
    var audioKeep = [];
    if (app) {
      var _as = app.querySelectorAll('[data-la-audio]');
      for (var _i = 0; _i < _as.length; _i++) {
        if (_as[_i].currentTime > 0 || !_as[_i].paused) audioKeep.push({ src: _as[_i].getAttribute('src'), t: _as[_i].currentTime, playing: !_as[_i].paused });
      }
    }
    /* صفحة درس أو لعبة: بنحمّل شريحة الدرس بس. صفحة الصف مش محتاجة محتوى الدروس */
    var needL = (parts[0] === 'lesson' && parts[1] && parts[2] != null) ? [parts[1], parts[2]] : null;
    if (needL && !lessonReady(needL[0], needL[1])) {
      if (app && !app.querySelector('.q-loading')) app.innerHTML = '<div class="view q-loading"><p class="page-sub">بنجهّز الدرس…</p></div>';
      loadLesson(needL[0], needL[1], render);
      return;
    }
    /* تبويب الألعاب وصفحة ألعاب الدرس وصفحة الدرس: فهرس الألعاب بيتحمّل الأول.
       اللينك مطلق على الدومين مش نسبي — جوه التطبيق الـWebView بيفتح من origin مختلف
       (appassets) فالمسار النسبي بيروح لملف مش موجود ويعلّق الصفحة. ولو التحميل فشل
       فيه حالة خطأ بعد ٤ ثواني بدل ما تفضل «بنجهّز الألعاب…» للأبد. */
    if ((parts[0] === 'grade' && parts[2] === 'games') || parts[0] === 'lesson' || parts[0] === 'games') {
      if (!window.NABD_GAME_INDEX && !window.__NABD_GIX_FAILED) {
        if (app && !app.querySelector('.q-loading')) app.innerHTML = '<div class="view q-loading"><p class="page-sub">بنجهّز الألعاب…</p></div>';
        var _gixDone = false;
        var _gixGo = function (ok) {
          if (_gixDone) return;
          _gixDone = true;
          if (!window.NABD_GAME_INDEX) window.__NABD_GIX_FAILED = true;
          render();
        };
        /* بنجرّب المسار المحلي الأول (شغال أوفلاين + جوه التطبيق بعد المزامنة)،
           ولو فشل نجرّب الدومين المطلق (الـWebView بيفتح من origin مختلف) */
        var _gixTry = function (src, isLast) {
          var el = document.createElement('script');
          el.src = src;
          el.onload = function () { _gixGo(true); };
          el.onerror = function () { if (isLast) { _gixGo(false); } else { _gixTry(SITE + '/assets/gindex.js' + (window.NABD_DV ? '?v=' + window.NABD_DV : ''), true); } };
          document.head.appendChild(el);
        };
        _gixTry('/assets/gindex.js' + (window.NABD_DV ? '?v=' + window.NABD_DV : ''), false);
        setTimeout(function () { _gixGo(false); }, 6000);
        return;
      }
    }
    /* بنك الأسئلة مقسّم: بنحمّل شريحة الصفحة قبل الرسم (زي بيانات الصف بالظبط) */
    var _miss = quizChunkNeeded(parts);
    if (_miss.length) {
      var _left = _miss.length;
      var _go = function () { _left--; if (_left <= 0) render(); };
      for (var _m = 0; _m < _miss.length; _m++) loadQuizChunk(_miss[_m], _go);
      if (app && !app.querySelector('.q-loading')) app.innerHTML = '<div class="view q-loading"><p class="page-sub">بنجهّز الدرس…</p></div>';
      return;
    }
    /* مسار المراجعة عبر الهاش: لازم ملف المراجعات يكون محمّل قبل الرسم، وإلا تظهر «قيد الإعداد» */
    if (parts[0] === 'grade' && parts[2] === 'review' && !window.NABD_REVIEWS && typeof ensureScript === 'function') {
      ensureScript('NABD_REVIEWS', '/assets/reviews.min.js', render);
      app.innerHTML = '<div class="view"><p class="page-sub">جارٍ تحميل المراجعة…</p></div>';
      return;
    }
    track(parts);
    var html, nav = 'home';
    var title = HOME_TITLE, desc = HOME_DESC;

    if (!parts.length) { html = home(); nav = 'home'; }
    else if (parts[0] === 'grades') {
      html = gradesView(); nav = 'grades';
      title = 'الصفوف الدراسية — من رابعة ابتدائي لتالتة إعدادي | ' + BRAND;
      desc = 'صفوف اللغة العربية عند الأستاذ تميم عبدالتواب: رابعة وخامسة وسادسة ابتدائي، وأولى وتانية وتالتة إعدادي، كل صف بوحدات كتاب الوزارة ودروسه.';
    }
    else if (parts[0] === 'grade') {
      html = gradeView(parts[1], parts[2], parts[3]); nav = 'grades';
      var gg = byId(D.grades, parts[1]);
      if (gg) {
        title = gg.label + ' — اللغة العربية الترم الأول | ' + BRAND;
        desc = gg.label + ' عند الأستاذ تميم عبدالتواب: ' + ar(gradeLessons(gg)) + ' درس على ' + ar(gg.units.length) + ' وحدات من كتاب الوزارة' + (readyLessons(gg) ? '، مع شرح وتدريبات تفاعلية.' : '، والشرح قيد الإعداد.');
      }
    }
    else if (parts[0] === 'lesson') {
      html = lessonView(parts[1], parts[2]); nav = 'grades';
      var lg = byId(D.grades, parts[1]);
      var all = lg ? flatLessons(lg) : [];
      var li = parseInt(parts[2], 10);
      if (lg && all[li]) {
        var cur = all[li];
        title = cur.l.title + ' — ' + lg.short + ' | ' + BRAND;
        desc = cur.l.title + ' (' + cur.l.type + ') من ' + cur.unit.title + ' — ' + lg.label + '، ' + (cur.l.pages || (cur.l.content && cur.l.content.pages) || '') +
          ' — شرح الدرس وتدريبه التفاعلي مع الأستاذ تميم عبدالتواب.';
      }
    }
    else if (parts[0] === 'notes') {
      html = notesView(); nav = 'notes';
      title = 'المذكرات والامتحانات | ' + BRAND;
      desc = 'مذكرات القواعد النحوية والإملائية وامتحانات اللغة العربية للأستاذ تميم عبدالتواب.';
    }
    else if (parts[0] === 'me') {
      html = meView(); nav = 'me';
      title = 'حسابي — تقدمك ونتايجك وشهاداتك | ' + BRAND;
      desc = 'تابع تقدمك في دروس اللغة العربية: نسبة الإنجاز في كل وحدة، ونتايج الاختبارات والألعاب والشهادات، محفوظة على جهازك.';
    }
    else if (parts[0] === 'book') {
      html = bookView(); nav = 'book';
      title = 'حجز حصة | ' + BRAND;
      desc = 'احجز حصتك مع الأستاذ تميم عبدالتواب: اختار الصف، وابعت اسمك ورقمك، والحجز يوصل على واتساب.';
    }
    else if (parts[0] === 'contact') {
      html = contactView(); nav = 'contact';
      title = 'تواصل وحجز | ' + BRAND;
      desc = 'للحجز والاستفسار مع الأستاذ تميم عبدالتواب على واتساب والتليجرام، وجروبات الواتساب لكل صف.';
    }
    else if (parts[0] === 'about') {
      html = aboutView(); nav = '';
      title = 'عن الأستاذ تميم عبدالتواب | ' + BRAND;
      desc = 'الأستاذ تميم عبدالتواب، معلم اللغة العربية: خبرة في تدريس اللغة العربية للطلاب المصريين وغير المصريين، ورسالته في بناء الإنسان قبل نقل المعرفة.';
    }
    else if (parts[0] === 'athkar') {
      /* تنقّل جوّه التطبيق: لو الصفحة الحالية مش صفحة الأذكار، بنجيب محتواها وبنركّبه
         بدل إعادة تحميل المستند كله */
      html = document.querySelector('[data-athkar-static]') ? null : '<div class="view" data-athkar-slot><p class="page-sub">بنجهّز الأذكار…</p></div>';
      nav = 'athkar';
      title = 'أذكار الصباح والمساء | ' + BRAND;
      desc = 'أذكار الصباح والمساء الثابتة عن النبي ﷺ، بالنصّ كامل ورقم الحديث وحكمه، مع عدّاد يحفظ تقدّمك.';
    }
    else if (parts[0] === 'games') {
      var staticHub = document.querySelector('[data-games-static]');
      if (staticHub && !parts[1]) { html = null; nav = 'games'; }
      /* دفاع إضافي: من غير أعداد الألعاب الجاهزة، الهب مايترسمش بالجافاسكريبت
         (كان بيطلع كل كارت «قريب») — بنروح للصفحة الستاتيكية تنقّل كامل */
      /* الهب بترسم جوّه التطبيق زي المذكرات: بنحمّل محرّك الألعاب والأعداد عند الطلب
         بدل ما نعيد تحميل الصفحة كلها (كان بيحسّ بضغطتين) */
      else { html = '<div id="gamesHost" class="view"></div>'; nav = 'games'; }
      title = 'الألعاب — تدريب على النحو والصرف والقراءة | ' + BRAND;
      desc = 'ألعاب تعليمية على محتوى دروس اللغة العربية: توصيل، ذاكرة، تصنيف، اختار الصح، صح ولا غلط، عجلة الحظ، والسلم والثعبان — لكل لعبة هدف تعليمي مكتوب.';
    }
    else if ((location.pathname || '').indexOf('/games') === 0) { location.replace('#/games'); html = '<div id="gamesHost" class="view"></div>'; nav = 'games'; }
    /* صفحات ثابتة بترسم نفسها بجافاسكريبت بتاعها — منمسحهاش */
    else if ((parts[0] === 'reviews' || parts[0] === 'araa') && document.querySelector('[data-reviews-static]')) {
      html = null; nav = 'reviews';
      title = 'اكتب رأيك | ' + BRAND;
      desc = 'اكتب رأيك في تطبيق نبض اللغة العربية واقرأ آراء الطلبة وردود الأستاذ تميم عبدالتواب.';
    }
    else if (parts[0] === 'admin' && document.querySelector('[data-admin-static]')) {
      html = null; nav = '';
      title = 'الإدارة | ' + BRAND;
      desc = 'لوحة إدارة آراء الطلبة.';
    }
    /* صفحات ثابتة بترسم نفسها: لو اتفتحت من داخل التطبيق (SPA) نعمل تنقّل حقيقي بدل «مش موجودة» */
    else if (parts[0] === 'reviews' || parts[0] === 'araa') {
      /* صفحة الآراء بتركّب محتواها جوّه التطبيق زي الألعاب/أذكار — من غير إعادة تحميل */
      html = document.querySelector('[data-reviews-static]') ? null : '<div class="view" data-reviews-slot><p class="page-sub">بنجهّز الآراء…</p></div>';
      nav = 'reviews';
    }
    else if (parts[0] === 'admin') {
      try { location.assign(location.pathname + location.search); } catch (e) {}
      html = '<div class="view"><p class="page-sub">جارٍ التحميل…</p></div>'; nav = '';
    }
    else { html = notFound(); }

    if (!keepStatic && html) app.innerHTML = html;
    /* الألعاب بتتربط أول حاجة بعد الرسم: أي عطل في قسم تاني ميقفلهاش */
    try { wireGame(); } catch (eGW) {}
    if (audioKeep.length) {
      var _bs = app.querySelectorAll('[data-la-audio]');
      for (var _j = 0; _j < _bs.length; _j++) {
        for (var _k = 0; _k < audioKeep.length; _k++) {
          if (_bs[_j].getAttribute('src') === audioKeep[_k].src) {
            try { _bs[_j].currentTime = audioKeep[_k].t; } catch (e) {}
            if (audioKeep[_k].playing) { var _p = _bs[_j].play(); if (_p && _p.catch) _p.catch(function () {}); }
            break;
          }
        }
      }
    }
    try { if (window.__NABD_DOC) window.NABD_applyContent(window.__NABD_DOC); } catch (e) {}
    fixHashLinks(app);
    try { wireListen(); } catch (e) {}   /* العناصر اتولدت من جديد بعد الرسم — لازم نربطها */
    try { wireDict(); } catch (e) {}
    /* قسم فيه تمارين تفاعلية جديدة: يتفتح عشان الطالب يشوفها */
    try { if (window.__nabdOpenEx) window.__nabdOpenEx(); } catch (e) {}

    if ((parts[0] === 'reviews' || parts[0] === 'araa') && document.querySelector('[data-reviews-slot]')) {
      var _rslot = document.querySelector('[data-reviews-slot]');
      fetch('/araa/', { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (h) {
        var mm = h.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
        if (!mm) throw new Error('no main');
        _rslot.outerHTML = mm[1];
        ensureScript('NABD_reviewsInit', '/assets/reviews-page.min.js', function () {
          try { if (window.NABD_reviewsInit) window.NABD_reviewsInit(); } catch (eR) {}
          try { if (window.__NABD_DOC) window.NABD_applyContent(window.__NABD_DOC); } catch (eR2) {}
          fixHashLinks(app);
        });
      }).catch(function () { try { location.assign('/araa/'); } catch (eR3) {} });
    }
    if (parts[0] === 'athkar' && document.querySelector('[data-athkar-slot]')) {
      var _aslot = document.querySelector('[data-athkar-slot]');
      fetch('/athkar/', { credentials: 'same-origin' }).then(function (r) { return r.text(); }).then(function (h) {
        var mm = h.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
        if (!mm) throw new Error('no main');
        _aslot.outerHTML = mm[1];
        ensureScript('NABD_athkarInit', '/assets/athkar.min.js', function () {
          try { if (window.NABD_athkarInit) window.NABD_athkarInit(); } catch (eA) {}
          fixHashLinks(app);
        });
      }).catch(function () { try { location.assign('/athkar/'); } catch (eB) {} });
    }
    if (parts[0] === 'games') {
      var _gh = document.querySelector('[data-games-static]') || document.getElementById('gamesHost');
      /* أعداد الألعاب لازم تكون موجودة قبل الرسم — من غيرها كل كارت بيطلع «قريب» */
      if (!window.NABD_GAME_COUNTS && _gh) {
        _gh.innerHTML = '<p class="page-sub">بنجهّز الألعاب…</p>';
        ensureScript('NABD_GAME_COUNTS', '/assets/gcounts.js', function () {
          ensureScript('NABD_gamesPage', '/assets/games.min.js', function () {
            if (parts[0] === 'games') render();
          });
        });
      } else if (_gh && window.NABD_gamesPage) {
        try { window.NABD_gamesPage(_gh, parts.slice(1)); } catch (eG) {}
      }
    }
    setActive(nav);
    wireUnits();
    wireToc();
    wireName();
    wireMeProfile();
    wireListen();
    wireDict();
    if (parts[0] === 'lesson') { try { wireQuiz(parts[1], parseInt(parts[2], 10)); } catch (eQ) {} }
    if (parts[0] === 'lesson') { try { wireLessonCert(); } catch (e) {} }
    if (parts[0] === 'grade' && parts[2] === 'tests' && parts[3] === 'final') wireFinalQuiz(parts[1]);
    if (parts[0] === 'grade' && parts[2] === 'tests' && parts[3] && !/^unit\//.test(parts[3]) && parts[3] !== 'final') wireQuiz(parts[1], parseInt(parts[3], 10));
    if (parts[0] === 'grade' && parts[2] === 'tests' && parts[3] && /^unit\//.test(parts[3])) wireUnitQuiz(parts[1], parseInt(parts[3].split('/')[1], 10));
    if (parts[0] === 'grade' && parts[2] === 'review' && parts[3]) ensureScript('NABD_REVIEWS', '/assets/reviews.min.js', function () { try { wireReviews(byId(D.grades, parts[1]), parts[3]); } catch (e) {} });
    wireGame();
    wireMe();
    wireBook();
    var pb = document.querySelector('[data-play]');
    if (pb) pb.addEventListener('click', function () {
      var gs = document.getElementById('game');
      if (gs) gs.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    if (parts[0] !== '__404') {
      var path = partsToPath(parts);
      if (!window.__nabdStaticMeta) setPageMeta(title, desc, path);
      if (location.hash || location.pathname !== path) {
        try { history.replaceState(null, '', path + location.search); } catch (e) {}
      }
    } else {
      setPageMeta('الصفحة مش موجودة | ' + BRAND, HOME_DESC, '/');
    }
    /* التمرير لأول الصفحة بس لما المسار يتغيّر فعلاً، مش مع أي إعادة رسم */
    var _path = location.pathname + location.search;
    if (window.__nabdRestoreY != null) {
      var _ry = window.__nabdRestoreY; window.__nabdRestoreY = null;
      window.__nabdPath = _path;
      try { window.scrollTo(0, _ry); } catch (e) {}
    } else if (window.__nabdPath !== _path) {
      window.__nabdPath = _path;
      try { window.scrollTo(0, 0); } catch (e) {}
    }
    fitVerses(document);
    wireInstall();
  }

  /* كل بيت في سطر واحد: لو أعرض من المساحة، صغّر خط البيت بدل ما يلف */
  function fitVerses(root) {
    /* مقاس خط واحد لكل قصيدة: نحسب أصغر مقاس يخلّي كل الأبيات في سطر واحد (أرضية ١٠px) */
    var poems = (root || document).querySelectorAll('.lpoem');
    [].forEach.call(poems, function (poem) {
      var pairs = [].slice.call(poem.querySelectorAll('.vpair'));
      if (!pairs.length) return;
      pairs.forEach(function (p) { p.style.fontSize = ''; });
      var avail = pairs[0].clientWidth || poem.clientWidth;
      if (!avail) return;
      var need = 1;
      pairs.forEach(function (p) {
        var w = p.scrollWidth;
        if (w > avail + 1) need = Math.min(need, avail / w);
      });
      var base = parseFloat(getComputedStyle(pairs[0]).fontSize) || 18;
      var size = Math.max(10, Math.min(base, base * need * 0.99));
      var guard = 0;
      while (guard < 40) {
        pairs.forEach(function (p) { p.style.fontSize = size.toFixed(2) + 'px'; });
        var over = pairs.some(function (p) { return p.scrollWidth > (p.clientWidth || avail) + 1; });
        if (!over || size <= 10) break;
        size = Math.max(10, size - 0.3);
        guard++;
      }
    });
  }
  window.__nabdFitVerses = fitVerses;
  var _fvT = null;
  window.addEventListener('resize', function () {
    clearTimeout(_fvT); _fvT = setTimeout(function () { fitVerses(document); }, 150);
  });

  /* ---------------- install (PWA) ---------------- */

  var deferredPrompt = null;

  function isStandalone() {
    try {
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
      if (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) return true;
      if (window.matchMedia && window.matchMedia('(display-mode: minimal-ui)').matches) return true;
      if (window.navigator.standalone === true) return true;
      if (/; wv/i.test(navigator.userAgent || '')) return true;
      if ((document.referrer || '').indexOf('android-app://') === 0) return true;
    } catch (e) {}
    return false;
  }

  function installHelpHtml() {
    var ua = navigator.userAgent || '';
    var ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var inApp = /WhatsApp|Telegram|FBAN|FBAV|Instagram|Line\//i.test(ua);
    var steps = ios
      ? '<li>اضغط زر المشاركة ⤴️ في أسفل سفاري.</li><li>اختار «إضافة إلى الشاشة الرئيسية».</li><li>اضغط «إضافة».</li>'
      : '<li>افتح قائمة المتصفح ⋮ (في كروم أعلى اليمين).</li><li>اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</li><li>اضغط «تثبيت».</li>';
    var note = inApp
      ? '<p class="ihelpnote">إنت فاتح الصفحة جوه تطبيق تاني (زي واتساب أو تليجرام)، والتثبيت مش بيشتغل من جواه. افتح الرابط في سفاري أو كروم الأول.</p>'
      : '';
    return '<h3>ثبّت التطبيق بإيدك في ٣ خطوات</h3>' + note + '<ol class="ihelpsteps">' + steps + '</ol>';
  }

  function wireInstall() {
    var card = document.getElementById('installCard');
    var b1 = document.getElementById('installBtn');
    var b2 = document.getElementById('installBtn2');
    var help = document.getElementById('installHelp');
    var installed = isStandalone();
    if (card) card.hidden = installed;
    if (b1) b1.hidden = installed;
    if (installed) return;
    var canPrompt = !!deferredPrompt;
    if (b1) b1.hidden = !canPrompt;
    if (b2) {
      b2.hidden = false;
      b2.textContent = canPrompt ? 'ثبّت التطبيق' : 'إزاي أثبّته؟';
      b2.onclick = function () {
        if (deferredPrompt) { doInstall(); return; }
        if (!help) return;
        help.innerHTML = installHelpHtml();
        help.hidden = false;
        try { help.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
      };
    }
  }

  function doInstall() {
    if (!deferredPrompt) { wireInstall(); return; }
    deferredPrompt.prompt();
    deferredPrompt.userChoice.then(function () { deferredPrompt = null; wireInstall(); });
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    wireInstall();
  });
  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    wireInstall();
  });

  var hb = document.getElementById('installBtn');
  if (hb) hb.addEventListener('click', doInstall);

  wireSearch();

  var sb = document.getElementById('soundBtn');
  if (sb) {
    sb.addEventListener('click', function () { window.NABD_SOUND.toggle(); });
    window.NABD_SOUND.sync();
  }

  /* اللينكات الحقيقية تفضل جوه التطبيق من غير ما الصفحة تعيد التحميل */
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    /* لينكات المفروض تفتح صفحة ستاتيكية كاملة (صفحات أنواع الألعاب) — من غير تدخّل الراوتر */
    if (a.hasAttribute('data-nospa')) return;
    var href = a.getAttribute('href') || '';
    if (href.indexOf('/athkar/') === 0 && href !== '/athkar/') return;
    if ((href.indexOf('/araa/') === 0 || href.indexOf('/reviews/') === 0) && href !== '/araa/' && href !== '/reviews/') return;
    if (href.charAt(0) !== '/' || href.charAt(1) === '/') return;
    var url;
    try { url = new URL(a.href, location.origin); } catch (err) { return; }
    if (url.origin !== location.origin) return;
    if (!pathToParts(url.pathname)) return;
    e.preventDefault();
    try { history.replaceState({ nabdY: window.scrollY || 0 }, ''); } catch (err) {}
    try { history.pushState({ nabdY: 0 }, '', url.pathname + url.search); } catch (err) { return; }
    render();
  });

  window.addEventListener('hashchange', render);
  window.addEventListener('popstate', function (e) {
    window.__nabdRestoreY = (e && e.state && typeof e.state.nabdY === 'number') ? e.state.nabdY : null;
    render();
  });
  /* استرجاع مكان التمرير لو الصفحة اتعملها تحميل كامل */
  try {
    var _k = 'nabd:y:' + location.pathname;
    var _sy = sessionStorage.getItem(_k);
    if (_sy != null) { window.__nabdRestoreY = +_sy || 0; sessionStorage.removeItem(_k); }
  } catch (e) {}
  window.addEventListener('pagehide', function () {
    try { sessionStorage.setItem('nabd:y:' + location.pathname, String(window.scrollY || 0)); } catch (e) {}
  });
  if (document.readyState === 'complete') render();
  else window.addEventListener('load', render);
  /* شاشة أول تشغيل: مرة واحدة بس على الجهاز */
  setTimeout(function () { if (!onboardDone()) showOnboard(false); }, 600);

  /* service worker حقيقي: التنقّل من الشبكة دايمًا، والأصول المتفيّمة من الكاش، والتحديث بيفتح لوحده. */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      /* مفيش reload تلقائي: النسخة الجديدة تتطبق على التنقّل الجاي،
         عشان المستخدم ما يترماش لأول الصفحة وهو في نصّها. */
      try {
        navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).then(function (reg) {
          try {
            var k = 'nabd:swupd:' + (window.__NABD_BUILD || '');
            if (!sessionStorage.getItem(k)) { sessionStorage.setItem(k, '1'); reg.update(); }
          } catch (e) {}
        }).catch(function () {});
      } catch (e) {}
    });
  }
})();

/* تقييم ذاتي: اختيار واحد لكل بند */
document.addEventListener('click', function (e) {
  var b = e.target && e.target.closest ? e.target.closest('.lr-cell') : null;
  if (!b) return;
  var row = b.closest('.lr-row');
  if (!row) return;
  var cells = row.querySelectorAll('.lr-cell');
  for (var i = 0; i < cells.length; i++) cells[i].classList.remove('on');
  b.classList.add('on');
});

/* قسم «تدريبات» التفاعلي: محرّك التمارين بيركّب محتواه بعد الرسم،
   فبنفتح الأكورديون اللي جواه أول ما العنصر يظهر (ومع كل تنقّل). */
window.__nabdOpenEx = (function () {
  var tries = 0, timer = null;
  function tryOpen() {
    var ex = document.querySelector('.ex-wrap');
    if (ex) {
      var d = ex.closest ? ex.closest('details') : null;
      if (d && !d.open) d.open = true;
      return !!d;
    }
    return false;
  }
  function run() {
    tries = 0;
    if (timer) clearTimeout(timer);
    (function tick() {
      if (tryOpen()) return;
      if (tries++ < 20) timer = setTimeout(tick, 250);
    })();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(run, 200); });
  else setTimeout(run, 200);
  window.addEventListener('load', run);
  window.addEventListener('hashchange', function () { setTimeout(run, 120); });
  window.addEventListener('popstate', function () { setTimeout(run, 120); });
  return run;
})();

/* كارت الحجز: الفورم مقفول لحد ما يدوس «حجز» */
document.addEventListener('click', function (e) {
  var b = e.target && e.target.closest ? e.target.closest('[data-book-open]') : null;
  if (!b) return;
  e.preventDefault();
  var wrap = b.parentNode && b.parentNode.parentNode ? b.parentNode.parentNode.querySelector('[data-book-wrap]') : null;
  if (!wrap) wrap = document.querySelector('[data-book-wrap]');
  if (!wrap) return;
  wrap.hidden = false;
  b.hidden = true;
  var f = wrap.querySelector('form.book-form');
  if (f) {
    var n = f.querySelector('[data-bk="name"]');
    if (n) { try { n.focus({ preventScroll: true }); } catch (err) { n.focus(); } }
    if (!f.__wired) { try { wireBookForm(f); f.__wired = 1; } catch (err) {} }
  }
});

/* مشاركة الدرس: شيت فيه نسخ · واتساب · تليجرام · المزيد */
function shareLessonUrl() {
  var url = location.origin + location.pathname;
  var m = (location.hash || '').match(/^#\/lesson\/(p\d)\/(\d+)/);
  if (m) url = location.origin + '/' + m[1] + '/lesson/' + m[2] + '/';
  return url.replace(/[?&](n|v)=[^&#]*/g, '').replace(/\?$/, '').replace(/\?&/, '?');
}
function closeShareSheet() {
  var ov = document.querySelector('.shsh-ov');
  if (!ov) return;
  ov.classList.remove('on');
  setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 180);
}
var SH_ICON = {
  link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13.5a4 4 0 0 0 5.7 0l2.6-2.6a4 4 0 1 0-5.7-5.7l-1.3 1.3"/><path d="M14 10.5a4 4 0 0 0-5.7 0l-2.6 2.6a4 4 0 1 0 5.7 5.7l1.3-1.3"/></svg>',
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11.6a8 8 0 0 1-11.8 7L4 20l1.4-4.1A8 8 0 1 1 20 11.6z"/><path d="M8.8 8.6c.3-.6.6-.6.9-.6h.5c.2 0 .4 0 .5.4l.6 1.4c.1.2 0 .4-.1.5l-.4.5c-.1.2-.2.3 0 .6.4.7 1.4 1.7 2.2 2 .3.1.4.1.6-.1l.5-.6c.2-.2.3-.2.5-.1l1.4.7c.2.1.3.2.3.4 0 .5-.2 1.2-.6 1.5-.4.3-1 .5-1.6.4-1.6-.3-3.2-1.2-4.4-2.5-1-1.1-1.7-2.4-1.9-3.4-.1-.5 0-1 .4-1.7z"/></svg>',
  tg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 4.5 3.6 11.1c-.8.3-.8 1.4 0 1.7l4.2 1.5 1.6 4.8c.2.7 1.1.8 1.5.2l2.3-2.8 4.3 3.1c.6.4 1.4.1 1.6-.6L22.4 5.6c.2-.8-.6-1.4-1.4-1.1z"/><path d="M7.8 14.3 18.6 6.4l-7.9 8.6-.3 3.2"/></svg>',
  fb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 8.5h2.2V5.6h-2.6c-2.2 0-3.6 1.5-3.6 3.7v1.6H8.3v2.9h2.2V21h3v-7.2h2.3l.4-2.9h-2.7V9.6c0-.7.3-1.1 1-1.1z"/></svg>',
  tw: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l6.5 8.6L4.4 20h2.3l4.9-5.7L15.8 20H20l-6.8-9L19.4 4h-2.3l-4.5 5.2L8.2 4z"/></svg>',
  sms: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v10H9.5L5 19v-3.5H4z"/><path d="M8 9h8M8 12h5"/></svg>',
  mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="6" width="17" height="12" rx="2.2"/><path d="M4.5 7.5 12 13l7.5-5.5"/></svg>',
  more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/></svg>'
};
function openShareSheet(url, title) {
  closeShareSheet();
  var enc = encodeURIComponent(url), encT = encodeURIComponent(title);
  var canShare = !!(navigator.share && navigator.canShare ? true : navigator.share);
  var ov = document.createElement('div');
  ov.className = 'shsh-ov';
  ov.innerHTML = '<div class="shsh" role="dialog" aria-modal="true" aria-label="مشاركة الدرس">' +
    '<div class="shsh-h"><b class="shsh-title">شارك الدرس</b><button type="button" class="shsh-x" aria-label="إغلاق">×</button></div>' +
    '<div class="shsh-g">' +
    '<button type="button" class="shsh-b" data-sh-copy="1"><span class="shsh-i">' + SH_ICON.link + '</span><span class="shsh-t">نسخ اللينك</span></button>' +
    '<a class="shsh-b" href="https://t.me/share/url?url=' + enc + '&text=' + encT + '" target="_blank" rel="noopener"><span class="shsh-i">' + SH_ICON.tg + '</span><span class="shsh-t">تليجرام</span></a>' +
    '<a class="shsh-b" href="https://wa.me/?text=' + enc + '" target="_blank" rel="noopener"><span class="shsh-i">' + SH_ICON.wa + '</span><span class="shsh-t">واتساب</span></a>' +
    '<button type="button" class="shsh-b shsh-bm" data-sh-more="1"><span class="shsh-i">' + SH_ICON.more + '</span><span class="shsh-t">المزيد</span></button>' +
    '<div class="shsh-sub" hidden>' +
      '<a class="shsh-sb" href="https://www.facebook.com/sharer/sharer.php?u=' + enc + '" target="_blank" rel="noopener"><span class="shsh-i">' + SH_ICON.fb + '</span><span class="shsh-t">فيسبوك</span></a>' +
      '<a class="shsh-sb" href="https://twitter.com/intent/tweet?url=' + enc + '&text=' + encT + '" target="_blank" rel="noopener"><span class="shsh-i">' + SH_ICON.tw + '</span><span class="shsh-t">إكس</span></a>' +
      '<a class="shsh-sb" href="sms:?&body=' + enc + '"><span class="shsh-i">' + SH_ICON.sms + '</span><span class="shsh-t">رسالة</span></a>' +
      '<a class="shsh-sb" href="mailto:?subject=' + encT + '&body=' + enc + '"><span class="shsh-i">' + SH_ICON.mail + '</span><span class="shsh-t">بريد</span></a>' +
    '</div>' +
    '</div></div>';
  document.body.appendChild(ov);
  requestAnimationFrame(function () { ov.classList.add('on'); });
  ov.addEventListener('click', function (ev) {
    if (ev.target === ov) { closeShareSheet(); return; }
    if (ev.target.closest('.shsh-x')) { closeShareSheet(); return; }
    var cp = ev.target.closest('[data-sh-copy]');
    if (cp) {
      var lab = cp.querySelector('.shsh-t'), t0 = lab.textContent;
      var ok = function () { lab.textContent = 'اتنسخ اللينك ✅'; setTimeout(function () { lab.textContent = t0; }, 2000); };
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(url).then(ok).catch(function () { window.prompt('انسخ اللينك:', url); }); }
      else { window.prompt('انسخ اللينك:', url); }
      return;
    }
    var a = ev.target.closest ? ev.target.closest('a.shsh-b') : null;
    if (a) {
      ev.preventDefault();
      closeShareSheet();
      var href = a.getAttribute('href');
      try { window.location.href = href; } catch (e2) { window.open(href, '_blank'); }
      return;
    }
    if (ev.target.closest('[data-sh-more]')) {
      if (canShare) {
        closeShareSheet();
        try { navigator.share({ title: title, url: url }).catch(function () {}); } catch (e) {}
        return;
      }
      var sub = ov.querySelector('.shsh-sub');
      if (sub) { sub.hidden = !sub.hidden; }
      return;
    }
    var sb = ev.target.closest ? ev.target.closest('.shsh-sb') : null;
    if (sb) {
      ev.preventDefault();
      var h2 = sb.getAttribute('href');
      closeShareSheet();
      try { window.location.href = h2; } catch (e3) { window.open(h2, '_blank'); }
      return;
    }
  });
  document.addEventListener('keydown', function esc(ev) { if (ev.key === 'Escape') { closeShareSheet(); document.removeEventListener('keydown', esc); } });
}
document.addEventListener('click', function (e) {
  var b = e.target && e.target.closest ? e.target.closest('[data-sharelesson]') : null;
  if (!b) return;
  e.preventDefault();
  openShareSheet(shareLessonUrl(), document.title || 'نبض اللغة العربية');
});

/* سحب لتحت لتحديث الصفحة */
(function () {
  var THRESH = 70, MAXPULL = 110, startY = 0, pulling = false, dy = 0, ptr = null;
  function el() {
    if (ptr) return ptr;
    ptr = document.createElement('div');
    ptr.className = 'ptr';
    ptr.innerHTML = '<span class="ptr-i"></span>';
    document.body.appendChild(ptr);
    return ptr;
  }
  function reset() {
    pulling = false; dy = 0;
    if (ptr) { ptr.classList.remove('on', 'ready'); ptr.style.transform = ''; }
  }
  function blocked(t) {
    if (document.querySelector('.shsh-ov')) return true;
    var n = t;
    while (n && n !== document.body) {
      var st = window.getComputedStyle ? getComputedStyle(n) : null;
      if (st && (st.overflowX === 'auto' || st.overflowX === 'scroll')) return true;
      n = n.parentNode;
    }
    return false;
  }
  document.addEventListener('touchstart', function (e) {
    if (e.touches.length !== 1) return;
    if (window.scrollY > 0 || blocked(e.target)) { pulling = false; return; }
    startY = e.touches[0].clientY; pulling = true; dy = 0;
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!pulling || e.touches.length !== 1) return;
    var d = e.touches[0].clientY - startY;
    if (d <= 0) { if (ptr) { ptr.classList.remove('on', 'ready'); ptr.style.transform = ''; } return; }
    if (window.scrollY > 0) { reset(); return; }
    dy = Math.min(d * 0.4, MAXPULL);
    var p = el();
    p.classList.add('on');
    p.style.transform = 'translateY(' + dy + 'px)';
    if (dy >= THRESH) p.classList.add('ready'); else p.classList.remove('ready');
    if (e.cancelable) e.preventDefault();
  }, { passive: false });
  document.addEventListener('touchend', function () {
    if (!pulling) return;
    var go = dy >= THRESH;
    pulling = false;
    if (go) { try { location.reload(); } catch (e) {} return; }
    reset();
  }, { passive: true });
  document.addEventListener('touchcancel', reset, { passive: true });
})();
