/* صفحة الألعاب المصنّفة — نبض اللغة العربية */
(function () {
  var _sfxT = 0;
  function sfx(kind) {
    var S = window.NABD_SOUND;
    if (!S || S.isMuted()) return;
    var n = Date.now();
    if (n - _sfxT < 120) return;
    _sfxT = n;
    if (kind === 'ok') S.correct(); else if (kind === 'bad') S.wrong();
  }
  try {
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) {
        var t = ms[i].target;
        if (!t || !t.classList || !t.classList.contains('gfb')) continue;
        if (t.classList.contains('ok')) sfx('ok');
        else if (t.classList.contains('bad')) sfx('bad');
      }
    }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['class'] });
  } catch (e) {}

  'use strict';
  var A = '٠١٢٣٤٥٦٧٨٩';
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return A[+d]; }); }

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
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function ic(inner) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>'; }

  var ICONS = {
    link: ic('<path d="M9 15l6-6"/><path d="M11 6.5l1.2-1.2a3.5 3.5 0 015 5L16 11.5"/><path d="M13 17.5l-1.2 1.2a3.5 3.5 0 01-5-5L8 12.5"/>'),
    cards: ic('<rect x="3.5" y="5" width="10" height="14" rx="2"/><rect x="10.5" y="5" width="10" height="14" rx="2"/>'),
    bolt: ic('<path d="M13 3L5.5 13H11l-1 8 7.5-10H12z"/>'),
    grid: ic('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>'),
    dice: ic('<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="9" cy="9" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="15" r="1.2" fill="currentColor" stroke="none"/><circle cx="15" cy="9" r="1.2" fill="currentColor" stroke="none"/><circle cx="9" cy="15" r="1.2" fill="currentColor" stroke="none"/>'),
    ladder: ic('<path d="M7 3v18M17 3v18"/><path d="M7 8h10M7 13h10M7 18h10"/>'),
    wheel: ic('<circle cx="12" cy="12" r="8.5"/><path d="M12 12L12 3.5M12 12l7.4 4.3M12 12l-7.4 4.3"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/>'),
    check: ic('<path d="M4 12.5l5 5L20 6.5"/>'),
    list: ic('<path d="M8 7h12M8 12h12M8 17h12"/><circle cx="4.5" cy="7" r="1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="17" r="1" fill="currentColor" stroke="none"/>'),
    letters: ic('<path d="M5 17V8l4 6 4-6v9"/><path d="M17 8v9M17 8h2.5a2.5 2.5 0 010 5H17"/>'),
    search: ic('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
    mask: ic('<path d="M4 6h16v4a8 8 0 01-16 0z"/><circle cx="9" cy="10" r="1.3"/><circle cx="15" cy="10" r="1.3"/>'),
    pen: ic('<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>'),
    sortnums: ic('<path d="M5 7h6M5 12h9M5 17h12"/><path d="M18 6v12"/>'),
    scale: ic('<path d="M12 4v16M7 20h10"/><path d="M12 7L6 10l3 3 3-3zM12 7l6 3-3 3-3-3z"/>'),
    target: ic('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>'),
    book: ic('<path d="M4 5.5A2 2 0 016 3.5h5V20H6a2 2 0 00-2 2z"/><path d="M20 5.5a2 2 0 00-2-2h-5V20h5a2 2 0 012 2z"/>')
  };

  var FAMILIES = [
    { id: 'nahw', name: 'النحو والإعراب', hint: 'المصطلحات وعلامات الإعراب' },
    { id: 'balagha', name: 'البلاغة', hint: 'التشبيه والاستعارة والمجاز والكناية' },
    { id: 'sarf', name: 'الصرف والإملاء', hint: 'الميزان والمشتقات والهمزات' },
    { id: 'read', name: 'القراءة والمعاني', hint: 'المعاني والأفكار والاستنتاج' },
    { id: 'poem', name: 'المحفوظات والشعر', hint: 'الأبيات والجماليات' },
    { id: 'write', name: 'التعبير واللغة', hint: 'التراكيب والأساليب' }
  ];

  var TYPES = [
    { id: 'match', name: 'لعبة التوصيل', fam: 'read', icon: 'link', goal: 'تثبيت معنى الكلمة أو المصطلح في الذاكرة', stages: 'كل الصفوف' },
    { id: 'memory', name: 'لعبة الذاكرة', fam: 'read', icon: 'cards', goal: 'ربط الكلمة بمعناها بالملاحظة والتركيز', stages: 'كل الصفوف' },
    { id: 'speed', name: 'تحدي السرعة', fam: 'nahw', icon: 'bolt', goal: 'استدعاء المصطلح أو المضادّ بسرعة', stages: 'ابتدائي' },
    { id: 'sort', name: 'صنّف في مكانه', fam: 'nahw', icon: 'grid', goal: 'تمييز النوع أو العلامة بتصنيفها في بابها', stages: 'كل الصفوف' },
    { id: 'pick', name: 'اختار الصح', fam: 'read', icon: 'list', goal: 'اختيار الإجابة الصحيحة من بدائل متقاربة', stages: 'كل الصفوف' },
    { id: 'tf', name: 'صح ولا غلط', fam: 'sarf', icon: 'check', goal: 'الحكم على العبارة بالصحة أو الخطأ', stages: 'كل الصفوف' },
    { id: 'wheel', name: 'عجلة الحظ', fam: 'read', icon: 'wheel', goal: 'مراجعة سريعة ممتعة على أسئلة الدرس', stages: 'ابتدائي' },
    { id: 'ladder', name: 'السلم والثعبان', fam: 'read', icon: 'ladder', goal: 'مراجعة تدريجية على أسئلة الوحدة', stages: 'ابتدائي' },
    { id: 'spell', name: 'كوّن الكلمة', fam: 'sarf', icon: 'letters', goal: 'ترتيب الحروف لتكوين الكلمة الصحيحة', stages: 'كل الصفوف' },
    { id: 'wordsearch', name: 'البحث عن الكلمات', fam: 'poem', icon: 'search', goal: 'إيجاد كلمات الدرس في شبكة حروف', stages: 'كل الصفوف' },
    { id: 'whoami', name: 'مين أنا؟', fam: 'poem', icon: 'mask', goal: 'استنتاج الاسم من صفاته وأثره', stages: 'إعدادي' },
    { id: 'blank', name: 'أكمل الفراغ', fam: 'write', icon: 'pen', goal: 'إكمال الجملة بالكلمة المناسبة', stages: 'كل الصفوف' },
    { id: 'order', name: 'ترتيب أحداث', fam: 'write', icon: 'sortnums', goal: 'ترتيب الأبيات أو الأفكار ترتيبًا سليمًا', stages: 'كل الصفوف' },
    { id: 'cause', name: 'الحدث ونتيجته', fam: 'write', icon: 'scale', goal: 'ربط الفكرة بنتيجتها في النصّ', stages: 'إعدادي' },
    { id: 'blgpick', name: 'البلاغة: اختر نوع الصورة', fam: 'balagha', icon: 'target', goal: 'سؤال واحد لكل عبارة: تشبيه أم مجاز؟ مع تعليل الإجابة', stages: 'إعدادي' },
    { id: 'blgsort', name: 'البلاغة: صنّف العبارة', fam: 'balagha', icon: 'grid', goal: 'تسحب كل عبارة إلى بابها: تشبيه أو مجاز', stages: 'إعدادي' },
    { id: 'blgmatch', name: 'البلاغة: اربط الصورة بمعناها', fam: 'balagha', icon: 'link', goal: 'تصل كل عبارة من النصّ بما توحي به', stages: 'إعدادي' },
    { id: 'wordrel', name: 'العلاقات بين الكلمات', fam: 'balagha', icon: 'link', goal: 'ترادف · تضاد · تجانس', stages: 'كل الصفوف' },
    { id: 'rel', name: 'علاقات الجمل', fam: 'balagha', icon: 'link', goal: 'يميّز علاقة الجملة بما قبلها: تعليل، نتيجة، تفصيل، إجمال', stages: 'إعدادي' }
  ];

  window.__nabdGameTypes = TYPES;

  /* ---------- مفردات الدرس (لألعاب الحروف والفراغ) ---------- */
  function vocab(l) {
    var secs = (l.content && l.content.sections) || [];
    for (var i = 0; i < secs.length; i++) {
      var s = secs[i], tb = s.table || [];
      if (tb.length < 4) continue;
      /* العنوان بيتقارن بعد التطبيع: التشكيل والتطويل والألف والياء مش جزء من الكلمة */
      if (!/كلمات|قاموس|مفردات/.test(String(s.h || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627').replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647'))) continue;
      var rows = tb.filter(function (r) { return r && r[0] && r[1] && String(r[0]).length <= 26; });
      if (rows.length >= 4) return rows.map(function (r) { return [String(r[0]), String(r[1])]; });
    }
    return [];
  }
  function cleanMeaning(m) {
    var t = String(m || '').trim();
    var mm = t.match(/^([^:：]{1,12})[:：]\s*(.+)$/);
    if (mm && /المُرَاد|المراد|المَعْنَى|المعنى|المُضَاد|المضاد|مُضَاد|مفرد|جمع/.test(mm[1])) return mm[2].trim();
    return t;
  }
  function bare(s) { return String(s).replace(/[\u064B-\u0652\u0670\u0640]/g, ''); }
  function parasOf(l) {
    var out = [];
    ((l.content && l.content.sections) || []).forEach(function (s) { (s.paras || []).forEach(function (p) { if (String(p).length > 40) out.push(String(p)); }); });
    return out;
  }
  /* خريطة الفهارس: النص المجرّد من التشكيل مع فهرس كل حرف في النص الأصلي،
     عشان الفراغ يتقصّ من النص المشكول نفسه مش من نسخة مجرّدة. */
  function bareMap(s) {
    var out = '', map = [];
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (/[\u064B-\u0652\u0670\u0640]/.test(ch)) continue;
      out += ch; map.push(i);
    }
    return { bare: out, map: map };
  }
  /* نص السؤال للعرض: من غير علامات التنسيق (** و~~) اللي بتتفسّر في الصفحات */
  /* نصّ بيتعرض مع التلوين: نفس علامات الصفحات (** __ ## @@ ~~) بدل ما تطلع خام */
  function gmd(s) {
    return esc(String(s == null ? '' : s))
      .replace(/\*\*([^*]+)\*\*/g, '<span class="hl-k">$1</span>')
      .replace(/__([^_]+)__/g, '<span class="hl-e">$1</span>')
      .replace(/##([^#]+)##/g, '<span class="hl-m">$1</span>')
      .replace(/@@([^@]+)@@/g, '<span class="plbl">$1</span>')
      .replace(/~~([^~]+)~~/g, '<span class="jm-tag">$1</span>');
  }
  function plainQ(s) { return String(s).replace(/\*\*/g, '').replace(/~~/g, '').replace(/\s+/g, ' ').trim(); }
  function blankItems(l, n) {
    var v = vocab(l), ps = parasOf(l), out = [];
    /* الخيارات كلمات مفردة من نفس الدرس — الجُمل والأوصاف الطويلة مش خيارات صالحة لفراغ */
    var single = v.filter(function (r) { return !/[\s\u00A0]/.test(String(r[0]).trim()); });
    var pool = single.length >= 4 ? single : v;
    ps.forEach(function (p) {
      v.forEach(function (row) {
        var b = bare(row[0]);
        if (b.length < 3 || out.length >= (n || 8)) return;
        var bm = bareMap(p), idx = bm.bare.indexOf(b);
        if (idx < 0) return;
        var st = bm.map[idx];
        var en = (idx + b.length < bm.map.length) ? bm.map[idx + b.length] : p.length;
        out.push({ q: plainQ(p.slice(0, st) + '………' + p.slice(en)), a: row[0], pool: pool });
      });
    });
    return shuffle(out).slice(0, n || 8);
  }


  /* ---------- كلمات البحث وترتيب الأبيات ---------- */
  function wordsFor(l, n) {
    return vocab(l).filter(function (r) { return !/[\s\u00A0—–-]/.test(String(r[0]).trim()); })
      .map(function (r) { return bare(r[0]).replace(/[^\u0621-\u064A]/g, ''); })
      .filter(function (w) { return w.length >= 3 && w.length <= 9; }).slice(0, n || 4);
  }
  function verseSection(l) {
    var secs = (l.content && l.content.sections) || [], best = null;
    secs.forEach(function (s) {
      var ps = (s.paras || []).filter(function (p) {
        var t = String(p), tb = t.replace(/[\u064B-\u0652\u0670\u0640]/g, '');
        if (t.length < 15) return false;
        if (/قصيدة|الشاعر|المصدر|الديوان|ص *[٠-٩]/.test(tb)) return false;
        return true;
      });
      if (ps.length >= 3 && (!best || ps.length > best.paras.length)) best = s;
    });
    return best;
  }
  /* قسم النصّ الأصلي في الدرس: «النَّصّ» أو «نَصُّ القِراءة/الاستماع» — مش قسم الشَّرح ولا المُلخَّص.
     لعبة الترتيب بتاخد كروتها من هنا، عشان الطالب يرتّب نصّ الأستاذ نفسه مش سطور الشرح. */
  var NOT_TEXT_SEC = /شرح|ملخص|تقييم|تقويم|أسئلة|اسئلة|سؤال|تدريب|مفردات|نموذج|متحرر|حاشية|أفكار|افكار|أصوات|اصوات|قاموس|كلماتي|بطاقة|أفهم|أقرأ|أشرح|أوزان|أطبّق|اطبق|قِيِّم|قيم نفسك/;
  function paraOK(p) {
    var t = String(p), tb = bare(t);
    if (t.length < 15) return false;
    if (/قصيدة|الشاعر|المصدر|الديوان|ص *[٠-٩]/.test(tb)) return false;
    return true;
  }
  function textSection(l) {
    var secs = (l.content && l.content.sections) || [];
    for (var i = 0; i < secs.length; i++) {
      var s = secs[i], h = bare(s.h || '').trim();
      if (!/^(?:ال)?(?:نص|قراء|درس|موضوع)/.test(h)) continue;
      if (NOT_TEXT_SEC.test(h)) continue;
      if ((s.verses || []).length >= 3 || (s.paras || []).filter(paraOK).length >= 2) return s;
    }
    return null;
  }
  /* بديل آمن: أكبر سكشن فقراته نضيفة (مش شرح ولا تحليل) — لو الدرس عنوانه مش «نص…» */
  var DIRTY = /\*\*|@@|المعنى|لماذا|مثال|جمالي|إعراب|اعراب|قاعدة|وزن|ملحوظة|تنبيه/;
  function cleanSection(l) {
    var secs = (l.content && l.content.sections) || [], best = null, bestN = 0;
    secs.forEach(function (s) {
      var h = bare(s.h || '').trim();
      if (NOT_TEXT_SEC.test(h)) return;
      var ps = (s.paras || []).filter(function (p) {
        var t = String(p);
        if (!paraOK(t)) return false;
        if (DIRTY.test(bare(t))) return false;
        if (/\*\*|@@/.test(t)) return false;
        return true;
      });
      if (ps.length >= 2 && ps.length > bestN) { best = { paras: ps }; bestN = ps.length; }
    });
    return best;
  }

  /* كروت لعبة الترتيب: أبيات القصيدة أو جُمل النصّ بترتيبها في الدرس — من غير أي صياغة جديدة */
  function orderLines(l) {
    var t = textSection(l);
    if (!t) return null;
    var vs = t.verses || [];
    if (vs.length) {
      return vs.map(function (v) {
        return v && v[1] ? String(v[0]) + ' ۞ ' + String(v[1]) : String((v && v[0]) || '');
      }).filter(function (x) { return x.length > 1; });
    }
    var ps = (t.paras || []).filter(paraOK);
    /* الأبيات المكتوبة سطورًا (فيها ۞ بين الصدر والعجز) بتفضل زي ما هي — كل بيت كرت لوحده */
    if (ps.some(function (p) { return /۞/.test(String(p)); })) return ps;
    /* النثر: جُمل النصّ نفسه بترتيبها، مقطوعة عند علامات الوقف ومتلزّقة زي ما هي في البيانات */
    var out = [], buf = '';
    reflow(ps).forEach(function (p) {
      sentences(p).forEach(function (s) {
        buf = buf ? buf + ' ' + s : s;
        if (buf.length >= 40) { out.push(buf); buf = ''; }
      });
    });
    if (buf) { if (out.length) out[out.length - 1] += ' ' + buf; else out.push(buf); }
    return out;
  }
  /* تقسيم فقرة لجُمل: بنقطع بعد . ؟ ! … بره الأقواس والعلامات «» */
  function sentences(t) {
    var s = String(t), out = [], cur = '', depth = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      cur += ch;
      if (/[«(\[]/.test(ch)) depth++;
      else if (/[»)\]]/.test(ch)) depth = Math.max(0, depth - 1);
      if (depth === 0 && /[.؟!…]/.test(ch) && (/^\s/.test(s.slice(i + 1)) || !s.slice(i + 1).trim())) {
        out.push(cur.trim()); cur = '';
      }
    }
    if (cur.trim()) out.push(cur.trim());
    return out.filter(function (x) { return x; });
  }
  /* بعض النصوص في البيانات مقطوعة سطورًا (كل سطر جزء من فقرة) — نلزق السطور اللي مابتخلصش بعلامة وقف
     في الفقرة اللي قبلها، عشان كرت اللعبة يبقى فقرة كاملة من غير أي زيادة أو نقصان في الكلام */
  function reflow(ps) {
    var out = [], cur = '';
    ps.forEach(function (p) {
      var t = String(p).trim();
      if (!t) return;
      if (!cur) cur = t;
      else if (/^@@/.test(t)) { out.push(cur); cur = t; }
      else cur += ' ' + t;
      if (/[.؟!:؛»]\s*$/.test(t)) { out.push(cur); cur = ''; }
    });
    if (cur) out.push(cur);
    return out;
  }

  /* ---------- فهرس الألعاب المتاحة ---------- */
  function grades() { return (window.NABD && window.NABD.grades) || []; }
  function flatLessons(g) { var o = []; (g.units || []).forEach(function (u) { (u.lessons || []).forEach(function (l) { o.push(l); }); }); return o; }
  function bank(gid, idx) { var Q = window.NABD_QUIZ || {}; var v = Q[gid + ':' + idx]; return Object.prototype.toString.call(v) === '[object Array]' ? v : []; }
  function allPairs(l) {
    var out = [];
    ((l.content && l.content.games) || []).forEach(function (g) {
      if (g.pairs) out = out.concat(g.pairs);
    });
    return out;
  }

  var GEN = { match: 1, memory: 1, speed: 1, spell: 1, tf: 1 };
  function explicitGame(l, tid) {
    return ((l.content && l.content.games) || []).filter(function (x) { return x.type === tid; })[0] || null;
  }
  window.__nabdGameSize = function (l, tid) {
    try {
      var gd = gameData(l, tid); if (!gd) return 0;
      var Q = [];
      if (tid === 'match' || tid === 'memory' || tid === 'speed' || tid === 'wordrel') Q = gd.pairs || [];
      else if (tid === 'sort' || tid === 'blgsort') Q = gd.items || [];
      else if (tid === 'cause' || tid === 'blgmatch') Q = gd.pairs || [];
      else if (tid === 'blgpick' || tid === 'rel') Q = gd.items || [];
      else if (tid === 'spell') Q = gd.pairs || [];
      else if (tid === 'pick' || tid === 'wheel' || tid === 'ladder') Q = bank(l.__gid || '', 0) || [];
      return Q.length || 0;
    } catch (e) { return 0; }
  };
  function gameData(l, tid) {
    var ex = explicitGame(l, tid);
    if (ex && ((ex.pairs && ex.pairs.length) || (ex.items && ex.items.length) || (ex.rounds && ex.rounds.length))) return ex;
    if (!GEN[tid]) return null;
    var rows = vocab(l).filter(function (r) { return r[0] && r[1]; });
    if (rows.length < 4) return null;
    var pairs = rows.map(function (r) { return [r[0], cleanMeaning(r[1])]; });
    if (tid === 'tf') return null;
    return { type: tid, title: GAME_TITLES[tid] || tid, pairs: pairs, generated: true };
  }
  var GAME_TITLES = { match: 'لعبة التوصيل: كلمة ومعناها', memory: 'لعبة الذاكرة: كلمة ومعناها', speed: 'تحدي السرعة: كلمة ومعناها', spell: 'كوّن الكلمة' };

  var PENDING = {};
  function instances(tid) {
    var res = [];
    if (PENDING[tid]) return res;
    grades().forEach(function (g) {
      flatLessons(g).forEach(function (l, i) {
        var c = l.content || {}, gs = c.games || [], ok = false;
        if (tid === 'pick' || tid === 'wheel' || tid === 'ladder') ok = bank(g.id, i).length >= 5;
        else if (tid === 'tf') ok = allPairs(l).length >= 4;
        else if (tid === 'spell' || tid === 'whoami') ok = vocab(l).length >= 4;
        else if (tid === 'blank') ok = blankItems(l, 3).length >= 3;
        else if (tid === 'wordsearch') ok = wordsFor(l, 4).length >= 4;
        else if (tid === 'order') ok = !!(orderLines(l) || cleanSection(l));
        else ok = !!gameData(l, tid);
        if (ok) res.push({ gid: g.id, gshort: g.short || g.label, idx: i, title: l.title, type: l.type, lesson: l });
      });
    });
    return res;
  }
  /* ترتيب ثابت: مولّد أرقام بمفتاح نصّي — نفس (نوع اللعبة + الصف + الدرس)
     يطلّع نفس الترتيب بالحرف كل مرة، والتنوّع بيفضل بين الألعاب.
     من غير مفتاح بيرجع لـMath.random زي الأول. */
  var __seed = 0;
  function seedFrom(k) {
    var h = 2166136261, s = String(k || '');
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    __seed = (h >>> 0) || 1;
  }
  function rnd() {
    if (!__seed) return Math.random();
    var x = __seed;
    x ^= x << 13; x >>>= 0;
    x ^= x >> 17;
    x ^= x << 5; x >>>= 0;
    __seed = x || 1;
    return x / 4294967296;
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function typeById(id) { for (var i = 0; i < TYPES.length; i++) if (TYPES[i].id === id) return TYPES[i]; return null; }

  /* ---------- بناء أسئلة الألعاب من محتوى الدرس ---------- */
  function mcqFromBank(gid, idx, n) {
    var b = bank(gid, idx), out = [];
    b.forEach(function (q) {
      if (!q || !q.o || q.o.length < 3) return;
      out.push({ q: q.q, opts: q.o, a: q.a, why: q.w || '', src: q.s || '' });
    });
    return shuffle(out).slice(0, n || 10);
  }
  function tfFromPairs(l, n) {
    var ps = shuffle(allPairs(l)), out = [];
    ps.forEach(function (p, k) {
      var other = ps[(k + 1) % ps.length];
      var truth = k % 2 === 0;
      var meaning = truth ? p[1] : other[1];
      out.push({
        q: '«' + p[0] + '» ' + meaning,
        a: truth ? 1 : 0,
        why: 'المعنى الصحيح: ' + p[1]
      });
    });
    return out.slice(0, n || 10);
  }

  /* ---------- صفحة الألعاب ---------- */
  function stageLabel(t) {
    var ins = instances(t.id), prim = 0, prep = 0;
    ins.forEach(function (x) { if (/^p[456]$/.test(x.gid)) prim++; else prep++; });
    if (prim && prep) return 'كل الصفوف';
    if (prep) return 'إعدادي';
    if (prim) return 'ابتدائي';
    return t.stages;
  }
  /* نفس منطق صفحة الدرس: games لو موجودة، وإلا game المفردة، ثم المجموعة التلقائية من المفردات */
  function lessonPairs(l) {
    var rows = [], c = l && l.content;
    if (c && c.gamePairs) c.gamePairs.forEach(function (r) { if (r[0] && r[1]) rows.push([r[0], r[1]]); });
    ((c && c.sections) || []).forEach(function (s) {
      if (s.table) s.table.forEach(function (r) { if (r[0] && r[1]) rows.push([r[0], r[1]]); });
    });
    var seen = {};
    return rows.filter(function (r) { if (seen[r[0]]) return false; seen[r[0]] = 1; return true; });
  }
  function lessonGames(l) {
    var c = l && l.content;
    if (!c) return [];
    var list = (c.games && c.games.length) ? c.games.slice() : (c.game ? [c.game] : []);
    if (c.games && c.games.length && c.game && c.game.type && !list.some(function (x) { return x && x.type === c.game.type; })) list.push(c.game);
    var rows = lessonPairs(l);
    if (rows.length >= 3) {
      var have = {};
      list.forEach(function (g) { if (g && g.type) have[g.type] = 1; });
      ['match', 'memory', 'speed', 'spell'].forEach(function (t) { if (!have[t]) list.push({ type: t }); });
    }
    return list;
  }
  function countGames(tid) {
    /* الأعداد المتجمّعة وقت البناء هي المصدر الأساسي: ملف ثابت بيتحمّل مع الصفحة،
       فالكارت مستحيل يطلع «قريب» مهما كانت حالة الصفحة (رجوع من لعبة، كاش، bfcache) */
    var pre = window.NABD_GAME_COUNTS;
    if (pre && typeof pre[tid] === 'number' && pre[tid] > 0) return pre[tid];
    var stored = 0;
    grades().forEach(function (g) {
      flatLessons(g).forEach(function (l) {
        lessonGames(l).forEach(function (gm) { if (gm && gm.type === tid) stored++; });
      });
    });
    var playable = instances(tid).length;
    return playable > stored ? playable : stored;
  }
  function cardHtml(t, withFam) {
    var nGames = countGames(t.id);
    var cnt = nGames;
    var soon = cnt === 0;
    return '<' + (soon ? 'div' : 'a') + ' class="gtcard' + (soon ? ' soon' : ' tap') + '"' +
      (soon ? '' : ' href="/games/' + t.id + '/" data-nospa="1"') +
      ' data-type="' + t.id + '"' + (withFam ? ' data-fam="' + t.fam + '"' : '') + '>' +
      '<span class="gtic">' + (ICONS[t.icon] || ICONS.target) + '</span>' +
      '<b class="gtname">' + esc(t.name) + '</b>' +
      '<span class="gtgoal">' + esc(t.goal) + '</span>' +
      '<span class="gtmeta">' + esc(stageLabel(t)) + ' · ' + (soon ? 'قريب' : arCount(nGames,'game')) + '</span>' +
      '</' + (soon ? 'div' : 'a') + '>';
  }

  function pageHtml() {
    var h = '<div class="wrap gpage">' +
      '<p class="crumbs"><a href="#/">الرئيسية</a> / الألعاب</p>' +
      '<h1 class="page-title">الألعاب</h1>' +
      '<p class="page-sub">ألعاب على محتوى الدروس نفسها — كل لعبة ليها هدف تعليمي مكتوب تحتها. اختار الباب اللي عايز تتدرّب عليه.</p>';
    var famChips = '<button type="button" class="gpchip on" data-fam="all">الكل</button>' +
      FAMILIES.map(function (f) { return '<button type="button" class="gpchip" data-fam="' + f.id + '">' + esc(f.name) + '</button>'; }).join('');
    h += '<div class="gpfam"><span class="gpfam-l">بالباب:</span>' + famChips + '</div>';
    FAMILIES.forEach(function (f) {
      var ts = TYPES.filter(function (t) { return t.fam === f.id; });
      if (!ts.length) return;
      h += '<section class="gfam" data-fam-block="' + f.id + '"><div class="gfam-head"><h2>' + esc(f.name) + '</h2><span>' + esc(f.hint) + '</span></div>';
      h += '<div class="gtgrid">' + ts.map(cardHtml).join('') + '</div>';
      h += '</section>';
    });
    h += '</div>';
    return h;
  }

  function typeHtml(tid) {
    var t = typeById(tid), ins = instances(tid);
    if (!t) return '<div class="wrap"><p class="page-sub">اللعبة مش موجودة. <a href="#/games">ارجع للألعاب</a>.</p></div>';
    var byGrade = {};
    ins.forEach(function (x) { (byGrade[x.gid] = byGrade[x.gid] || []).push(x); });
    var anyRows = ins.length > 0;
    var h = '<div class="wrap gpage"><p class="crumbs"><a href="#/">الرئيسية</a> / <a href="#/games">الألعاب</a> / ' + esc(t.name) + '</p>' +
      '<div class="gthero"><span class="gtic big">' + (ICONS[t.icon] || ICONS.target) + '</span><div><h1 class="page-title">' + esc(t.name) + '</h1>' +
      '<p class="page-sub">' + esc(t.goal) + ' — ' + esc(t.stages) + '</p></div></div>';
    grades().forEach(function (g) {
      var rows = byGrade[g.id] || [];
      if (!rows.length) return;
      h += '<section class="gfam"><div class="gfam-head"><h2>' + esc(g.label || g.short) + '</h2><span>' + ar(rows.length) + ' درس</span></div><div class="glist">' +
        rows.map(function (x) {
          return '<a class="grow tap" href="#/games/' + tid + '/' + x.gid + '/' + x.idx + '"><b>' + esc(x.title) + '</b><span>' + esc(x.type || '') + '</span><i>›</i></a>';
        }).join('') + '</div></section>';
    });
    if (!anyRows) {
      h += '<section class="gfam"><div class="gfam-head"><h2>' + esc(t.name) + '</h2></div>' +
        '<div class="card"><p class="page-sub">اللعبة دي بتتولّد من محتوى الدروس، وقائمة دروسها الكاملة على صفحة النوع.</p>' +
        '<p><a class="btn" href="/games/' + tid + '/">افتح صفحة «' + esc(t.name) + '»</a></p></div></section>';
    }
    h += '</div>';
    return h;
  }

  /* ---------- تشغيل اللعبة ---------- */
  function runHtml(tid, gid, idx) {
    var t = typeById(tid);
    return '<div class="wrap gpage"><p class="crumbs"><a href="#/games">الألعاب</a> / <a href="/games/' + tid + '/">' + esc(t ? t.name : '') + '</a></p>' +
      '<div class="card game gplay" data-gplay data-tid="' + tid + '" data-gid="' + gid + '" data-idx="' + idx + '"></div></div>';
  }
  /* بناء أسئلة اللعبة — نفس المنطق اللي بيشغّل اللعبة، ومتاح للبناء الستاتيك كمان */
  /* نموذج تجريبي: تقصير كروت لعبة الترتيب — مقيّد بصفحة واحدة لحد موافقة الأستاذ */
  function splitOrdLines(lines) {
    var PUNCT = '\u061B\u060C.!?\u061F:';
    var texts = lines.map(function (x) { return String(x); });
    var totalChars = texts.reduce(function (a, x) { return a + x.length; }, 0);
    if (totalChars < 1000) return lines;            /* نص قصير: يتساب زي ما هو */
    var WANT = Math.max(10, Math.min(14, Math.round(totalChars / 214)));
    var target = totalChars / WANT;
    var counts = texts.map(function (t) { return Math.max(1, Math.round(t.length / target)); });
    var sum = counts.reduce(function (a, x) { return a + x; }, 0);
    while (sum > WANT) {
      var bi = 0, bd = -1;
      counts.forEach(function (c, i) { if (c > 1) { var d = texts[i].length / c - target; if (d > bd) { bd = d; bi = i; } } });
      counts[bi]--; sum--;
    }
    while (sum < WANT) {
      var bj = 0, be = 1e9;
      counts.forEach(function (c, i) { var e = texts[i].length / c - target; if (e < be) { be = e; bj = i; } });
      counts[bj]++; sum++;
    }
    var out = [];
    texts.forEach(function (t, i) {
      var n = counts[i];
      if (n <= 1) { out.push(t); return; }
      var cuts = [];
      for (var k = 1; k < n; k++) {
        var ideal = Math.round(t.length * k / n), best = -1, bestD = 1e9;
        for (var j = Math.max(20, ideal - 45); j < Math.min(t.length - 20, ideal + 45); j++) {
          if (PUNCT.indexOf(t.charAt(j)) >= 0) { var d = Math.abs(j - ideal); if (d < bestD) { bestD = d; best = j + 1; } }
        }
        if (best < 0) {
          for (var m = Math.max(20, ideal - 30); m < Math.min(t.length - 20, ideal + 30); m++) {
            if (t.charAt(m) === ' ') { var d2 = Math.abs(m - ideal); if (d2 < bestD) { bestD = d2; best = m + 1; } }
          }
        }
        if (best > 0) cuts.push(best);
      }
      var prev = 0;
      cuts.forEach(function (c) { out.push(t.slice(prev, c)); prev = c; });
      out.push(t.slice(prev));
    });
    /* كارت طويل أوي على الموبايل: يتقصّ عند ؛ أو ، من غير أي تغيير في النص */
    var capped = [];
    out.forEach(function (card) {
      var stack = [card];
      while (stack.length) {
        var c = stack.shift();
        if (c.length <= 260) { capped.push(c); continue; }
        var mid = Math.round(c.length / 2), best = -1, bestD = 1e9;
        for (var q = 0; q < c.length; q++) {
          var ch = c.charAt(q);
          if (ch === '\u061B' || ch === '\u060C') {
            var dd = Math.abs(q - mid);
            if (dd < bestD) { bestD = dd; best = q + 1; }
          }
        }
        if (best <= 0) { capped.push(c); continue; }
        stack.unshift(c.slice(best), c.slice(0, best));
      }
    });
    return capped;
  }

  function buildQ(tid, gid, idx) {
    seedFrom(tid + '|' + gid + '|' + idx);
    var g = null;
    grades().forEach(function (gr) { if (gr.id === gid) g = gr; });
    if (!g) { __seed = 0; return []; }
    var l = flatLessons(g)[idx];
    if (!l) { __seed = 0; return []; }
    var Q = [];
    if (tid === 'pick' || tid === 'wheel' || tid === 'ladder') Q = mcqFromBank(gid, idx, 12);
    else if (tid === 'tf') Q = tfFromPairs(l, 10);
    else if (tid === 'spell') Q = vocab(l).filter(function (r) { return !/[\s]/.test(String(r[0]).trim()); }).map(function (r) { return { q: cleanMeaning(r[1]), a: r[0] }; });
    else if (tid === 'whoami') Q = vocab(l).filter(function (r) { return !/[\s]/.test(String(r[0]).trim()); }).map(function (r) { return { q: 'أنا اللي ' + cleanMeaning(r[1]), a: r[0], pool: vocab(l).map(function (x) { return x[0]; }) }; });
    else if (tid === 'blank') Q = blankItems(l, 8);
    else if (tid === 'wordsearch') Q = wordsFor(l, 4);
    else if (tid === 'order') Q = splitOrdLines((orderLines(l) || (cleanSection(l) || { paras: [] }).paras).slice(0, 6));
    else {
      var gd = gameData(l, tid);
      if (!gd) { __seed = 0; return []; }
      if (tid === 'match' || tid === 'memory' || tid === 'speed' || tid === 'wordrel') Q = (gd.pairs || []).map(function (p) { return { q: p[0], a: p[1] }; });
      if (tid === 'speed' && !Q.length && (gd.items || []).length) Q = gd.items.filter(function (it) { return it && it.q && it.o && it.o.length >= 2; }).map(function (it) { return { q: it.q, a: it.o[it.a], opts: it.o, why: it.w || '' }; });
      if (tid === 'sort') Q = (gd.items || []).map(function (it) { return { q: it[0], a: gd.buckets[it[1]], why: it[2] }; });
      if (tid === 'cause' || tid === 'blgmatch') Q = (gd.pairs || []).map(function (p) { return { q: p[0], a: p[1], why: p[2] || '' }; });
      if (tid === 'blgsort') Q = (gd.items || []).map(function (it) { return { q: it[0], a: gd.buckets[it[1]], why: it[2] || '' }; });
      if (tid === 'blgpick' || tid === 'rel') Q = (gd.items || []).map(function (it) { return { q: it.q, src: it.src || '', opts: it.o, a: it.a, why: it.w || '' }; });
      if (tid === 'spell') Q = (gd.pairs || []).map(function (p) { return { q: p[1], a: p[0] }; });
      gd._meta = gd.title;
    }
    __seed = 0;
    return Q;
  }
  window.NABD_gamesQuestions = buildQ;

  /* ألعاب محتاجة بنك الأسئلة (quiz.min.js) — بيتحمّل أول ما تُفتح اللعبة، مش مع الصفحة */
  var QUIZ_NEEDED = { pick: 1, wheel: 1, ladder: 1 };
  /* البنك مقسّم شرائح: بنحمّل شريحة الدرس اللي اللعبة شغالة عليه بس */
  function quizSlug(gid, idx) {
    var map = window.NABD_QM || {};
    return map[gid + ':' + idx] || null;
  }
  function ensureQuiz(gid, idx, cb) {
    var key = gid + ':' + idx;
    if (window.NABD_QUIZ && window.NABD_QUIZ[key]) { cb(); return; }
    var slug = quizSlug(gid, idx);
    if (!slug) { cb(); return; }
    if (window.__nabdQuizLoading) { window.__nabdQuizLoading.push(cb); return; }
    window.__nabdQuizLoading = [cb];
    var s = document.createElement('script');
    s.src = '/assets/q/' + slug + '.min.js' + (window.NABD_QV ? '?v=' + window.NABD_QV : '');
    s.onload = s.onerror = function () {
      var q = window.__nabdQuizLoading || []; window.__nabdQuizLoading = null;
      q.forEach(function (f) { try { f(); } catch (e) {} });
    };
    document.head.appendChild(s);
  }
  /* جاهزية اللعبة: المحرّك موجود؟ وبنك الأسئلة (لو اللعبة محتاجاه) اتحمّل؟ */
  window.NABD_gamesReady = function (tid, gid, idx) {
    if (typeof window.NABD_gamesRun !== 'function') return { ok: false, why: 'script' };
    if (QUIZ_NEEDED[tid] && !(window.NABD_QUIZ && window.NABD_QUIZ[gid + ':' + idx]) && quizSlug(gid, idx)) return { ok: false, why: 'quiz' };
    return { ok: true };
  };
  window.NABD_gamesPreload = function (tid, gid, idx, cb) {
    if (QUIZ_NEEDED[tid] && !(window.NABD_QUIZ && window.NABD_QUIZ[gid + ':' + idx]) && quizSlug(gid, idx)) {
      ensureQuiz(gid, idx, function () { try { cb(); } catch (e) {} });
      return;
    }
    try { cb(); } catch (e) {}
  };
  window.NABD_gamesRun = function (box) {
    var tid = box.getAttribute('data-tid'), gid = box.getAttribute('data-gid'), idx = +box.getAttribute('data-idx');
    if (QUIZ_NEEDED[tid] && !(window.NABD_QUIZ && window.NABD_QUIZ[gid + ':' + idx]) && !box.getAttribute('data-waiting')) {
      if (quizSlug(gid, idx)) {
        box.setAttribute('data-waiting', '1');
        box.innerHTML = '<p class="page-sub">بنجهّز اللعبة…</p>';
        ensureQuiz(gid, idx, function () { box.removeAttribute('data-waiting'); window.NABD_gamesRun(box); });
        return;
      }
    }
    var t = typeById(tid);
    var g = null;
    grades().forEach(function (gr) { if (gr.id === gid) g = gr; });
    if (!g) return;
    var l = flatLessons(g)[idx];
    var Q = buildQ(tid, gid, idx);
    if (!Q.length) { box.innerHTML = '<p class="page-sub">مفيش محتوى كفاية للعبة دي.</p>'; return; }
    var head = '<div class="ghead"><div><b>' + esc(t ? t.name : '') + '</b><span>' + esc(l.title) + '</span></div>' +
      '<div class="gscorebox"><span>النقاط</span><b data-sc>0</b><span data-idx>1/' + Q.length + '</span></div></div>' +
      '<div class="gstage2" data-stage></div>';
    box.innerHTML = head;
    var stage = box.querySelector('[data-stage]'), scEl = box.querySelector('[data-sc]'), ixEl = box.querySelector('[data-idx]');
    var score = 0, i = 0;
    /* الكارت الخارجي بياخد نفس الأرقام من هنا — عداد واحد مش اتنين */
    function sync() {
      var h = window.__nabdGameHost; if (!h) return;
      try {
        if (h.total) h.total(Q.length);
        if (h.score) h.score(score);
        if (h.time) h.time(tid === 'speed' ? tLeft : 0);
      } catch (e) {}
    }
    function setScore(n) { score = n; scEl.textContent = String(n); tQuiet = Date.now() + 900; sync(); }
    sync();

    /* عداد وقت — في «تحدي السرعة» بس */
    var tId = null, tLeft = 0, tQuiet = 0, tEl = null;
    function stopTimer() { if (tId) { clearInterval(tId); tId = null; } }
    function startTimer() {
      if (tid !== 'speed') return;
      tLeft = 60;
      tEl = document.createElement('div');
      tEl.className = 'gtimer';
      tEl.textContent = 'الوقت: ' + ar(tLeft) + ' ث';
      var sb = box.querySelector('.gscorebox');
      if (sb) sb.parentNode.insertBefore(tEl, sb.nextSibling);
      tId = setInterval(function () {
        tLeft--;
        if (tLeft < 0) tLeft = 0;
        if (tEl) tEl.textContent = 'الوقت: ' + ar(tLeft) + ' ث';
        sync();
        var S = window.NABD_SOUND;
        if (tLeft > 0 && tLeft <= 10) {
          if (tEl) tEl.classList.add('low');
          if (Date.now() > tQuiet && S) S.tick();
        } else if (tEl) {
          tEl.classList.remove('low');
        }
        if (tLeft === 0) {
          stopTimer();
          if (S) S.timeUp();
          if (tEl) tEl.textContent = 'خلص الوقت';
          stage.innerHTML = '<div class="gdone"><b>خلص الوقت! مجموعك ' + ar(score) + ' من ' + ar(Q.length * 10) + '</b>' +
            '<a class="btn btn-sm" href="/games/' + tid + '/">العاب تانية من نفس النوع</a></div>';
        }
      }, 1000);
    }
    function next() { i++; if (i < Q.length) ixEl.textContent = (i + 1) + '/' + Q.length; return i < Q.length; }

    function finishLine() {
      stopTimer();
      stage.innerHTML = '<div class="gdone"><b>خلصت! مجموعك ' + ar(score) + ' من ' + ar(Q.length * 10) + '</b>' +
        '<a class="btn btn-sm" href="/games/' + tid + '/">العاب تانية من نفس النوع</a></div>';
    }

    /* اختيار من متعدد */
    function drawMcq() {
      var q = Q[i];
      var order = shuffle(q.opts.map(function (o, k) { return k; }));
      var right = typeof q.a === 'number' ? q.a : q.opts.indexOf(q.a);
      stage.innerHTML = '<p class="gq2">' + esc(q.q) + '</p>' + (q.src ? '<p class="gsrc-top">' + esc(q.src) + '</p>' : '') + '<div class="gopts">' +
        order.map(function (k) { return '<button type="button" class="gopt" data-k="' + k + '">' + esc(q.opts[k]) + '</button>'; }).join('') +
        '</div><div class="gfb" data-fb></div>';
      var fb = stage.querySelector('[data-fb]');
      stage.querySelectorAll('.gopt').forEach(function (b) {
        b.onclick = function () {
          var k = +b.getAttribute('data-k'), ok = k === right;
          stage.querySelectorAll('.gopt').forEach(function (x) { x.disabled = true; });
          b.classList.add(ok ? 'ok' : 'bad');
          if (!ok) stage.querySelector('.gopt[data-k="' + right + '"]').classList.add('ok');
          fb.className = 'gfb ' + (ok ? 'ok' : 'bad');
          fb.innerHTML = (ok ? 'صح ✔ ' : 'مش دي ✘ ') + esc(q.why || ('الصح: ' + q.opts[right])) + (q.src ? ' <span class="gsrc">' + esc(q.src) + '</span>' : '');
          if (ok) setScore(score + 10);
          setTimeout(function () { if (next()) drawMcq(); else finishLine(); }, ok ? 900 : 1800);
        };
      });
    }

    /* صح ولا غلط */
    function drawTf() {
      var q = Q[i];
      stage.innerHTML = '<p class="gq2">' + esc(q.q) + '</p><div class="gtf"><button type="button" class="btn btn-sm" data-v="1">صح ✔</button>' +
        '<button type="button" class="btn btn-line btn-sm" data-v="0">غلط ✘</button></div><div class="gfb" data-fb></div>';
      var fb = stage.querySelector('[data-fb]');
      stage.querySelectorAll('[data-v]').forEach(function (b) {
        b.onclick = function () {
          var ok = +b.getAttribute('data-v') === q.a;
          stage.querySelectorAll('[data-v]').forEach(function (x) { x.disabled = true; });
          fb.className = 'gfb ' + (ok ? 'ok' : 'bad');
          fb.textContent = (ok ? 'صح ✔ ' : 'غلط ✘ ') + (q.why || '');
          if (ok) setScore(score + 10);
          setTimeout(function () { if (next()) drawTf(); else finishLine(); }, ok ? 900 : 1800);
        };
      });
    }

    /* توصيل / سرعة / كوّن الكلمة / ترتيب (نمط: كلمة ← اختار المعنى) */
    function drawChoose() {
      var q = Q[i];
      /* الخيارات لازم تكون كلمات؛ pool ممكن يجي صفوف مفردات [كلمة، معنى، مثال] */
      var _pool = q.pool ? q.pool.map(function (x) { return Array.isArray(x) ? x[0] : x; }) : null;
      var pool = _pool ? shuffle(_pool.filter(function (x, _i) { return x && x !== q.a && _pool.indexOf(x) === _i; })).slice(0, 3)
        : shuffle(Q.filter(function (x) { return x.a !== q.a; })).slice(0, 3).map(function (x) { return x.a; });
      var opts = shuffle([q.a].concat(pool));
      var ask = 'اختار اللي يوصّل لـ: ';
      if (tid === 'blank') ask = 'أكمل الفراغ بالكلمة المناسبة: ';
      else if (tid === 'whoami') ask = 'مين أنا؟ ';
      else if (tid === 'spell') ask = 'اختار الكلمة اللي معناها: ';
      else if (tid === 'cause') ask = 'الحدث ده نتيجته إيه؟ ';
      else if (tid === 'blgmatch') ask = 'الصورة دي توحي بإيه؟ ';
      else if (tid === 'blgsort') ask = 'صنّف الصورة: ';
      stage.innerHTML = '<p class="gq2">' + ask + esc(q.q) + '</p><div class="gopts">' +
        opts.map(function (o) { return '<button type="button" class="gopt" data-o="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div><div class="gfb" data-fb></div>';
      var fb = stage.querySelector('[data-fb]');
      stage.querySelectorAll('.gopt').forEach(function (b) {
        b.onclick = function () {
          var ok = b.getAttribute('data-o') === q.a;
          stage.querySelectorAll('.gopt').forEach(function (x) { x.disabled = true; });
          b.classList.add(ok ? 'ok' : 'bad');
          fb.className = 'gfb ' + (ok ? 'ok' : 'bad');
          fb.textContent = (ok ? 'صح ✔ ' : 'مش دي ✘ ') + q.a;
          if (ok) setScore(score + 10);
          setTimeout(function () { if (next()) drawChoose(); else finishLine(); }, ok ? 900 : 1600);
        };
      });
    }


    /* كوّن الكلمة: رتّب الحروف — والدوس على حرف في الإجابة يرجّعه لخانته */
    /* تقسيم الكلمة لجرافيمات: الحرف مع حركته/شدته في نفس الكارت */
    function graphemes(str) {
      var s2 = String(str);
      try {
        if (window.Intl && Intl.Segmenter) {
          var seg = new Intl.Segmenter('ar', { granularity: 'grapheme' }), out = [], it = seg.segment(s2);
          for (var r = it.next(); !r.done; r = it.next()) out.push(r.value.segment);
          if (out.length) return out;
        }
      } catch (e) {}
      var m = s2.match(/\P{M}\p{M}*/gu);
      return m && m.length ? m : s2.split('');
    }

    function drawSpell() {
      var q = Q[i], word = String(q.a).replace(/\s+/g, '');
      var letters = shuffle(graphemes(word));
      var used = letters.map(function () { return false; });
      var picked = [];   /* فهارس الحروف المختارة من البنك، بالترتيب */
      var lock = false, fbMsg = null;
      function paint() {
        stage.innerHTML = '<p class="gq2">كوّن الكلمة اللي معناها: ' + esc(q.q) + '</p>' +
          '<div class="gspell" data-built>' + (picked.length ? picked.map(function (k, n) { return '<button type="button" class="gsp-l" data-p="' + n + '">' + esc(letters[k]) + '</button>'; }).join('') : '<span class="gsp-hint">دوس على الحروف بالترتيب</span>') + '</div>' +
          '<div class="gsp-letters">' + letters.map(function (c, k) { return '<button type="button" class="gsp-b" data-l="' + k + '"' + (used[k] ? ' disabled' : '') + '>' + esc(c) + '</button>'; }).join('') + '</div>' +
          '<div class="gsp-acts">' + (picked.length ? '<button type="button" class="gsp-clear">امسح</button>' : '') +
            '<button type="button" class="gsp-skip">تخطي</button></div>' +
          '<div class="gfb" data-fb></div>';
        stage.querySelectorAll('.gsp-b').forEach(function (b) {
          b.onclick = function () {
            if (lock) return;
            var k = +b.getAttribute('data-l');
            if (used[k]) return;
            used[k] = true; picked.push(k); paint();
            if (picked.length === letters.length) check();
          };
        });
        stage.querySelectorAll('.gsp-l').forEach(function (b) {
          b.onclick = function () {
            if (lock) return;
            var n = +b.getAttribute('data-p');
            if (!(n >= 0 && n < picked.length)) return;
            var k = picked.splice(n, 1)[0];
            used[k] = false; paint();
          };
        });
        var clr = stage.querySelector('.gsp-clear');
        if (clr) clr.onclick = function () {
          if (lock) return;
          picked = []; used = letters.map(function () { return false; }); paint();
        };
        var skp = stage.querySelector('.gsp-skip');
        if (skp) skp.onclick = function () {
          if (lock) return;
          lock = true;
          var fb2 = stage.querySelector('[data-fb]');
          if (fb2) { fb2.className = 'gfb ok'; fb2.textContent = 'الإجابة: ' + q.a; }
          setTimeout(function () { if (next()) { picked = []; letters = shuffle(graphemes(word)); drawSpell(); } else finishLine(); }, 2200);
        };
        var fb = stage.querySelector('[data-fb]');
        if (fb && fbMsg) { fb.className = 'gfb ' + (fbMsg.ok ? 'ok' : 'bad'); fb.textContent = fbMsg.t; }
      }
      function check() {
        lock = true;
        var ok = picked.map(function (k) { return letters[k]; }).join('') === word;
        fbMsg = { ok: ok, t: (ok ? 'صح ✔ ' : 'مش دي ✘ ') + q.a };
        var fb = stage.querySelector('[data-fb]');
        fb.className = 'gfb ' + (ok ? 'ok' : 'bad');
        fb.textContent = fbMsg.t;
        if (ok) setScore(score + 10);
        setTimeout(function () { if (next()) { picked = []; letters = shuffle(graphemes(word)); drawSpell(); } else finishLine(); }, ok ? 1000 : 1700);
      }
      paint();
    }


    /* البحث عن الكلمات */
    function drawWordsearch() {
      var words = Q.slice(0, 4), size = 9, grid = [], r, c;
      for (r = 0; r < size; r++) { grid.push([]); for (c = 0; c < size; c++) grid[r].push(''); }
      var alphabet = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
      words.forEach(function (w) {
        var placed = false, tries = 0;
        while (!placed && tries < 60) {
          tries++;
          var horiz = Math.random() < 0.6, len = w.length;
          var rr = Math.floor(Math.random() * size), cc = Math.floor(Math.random() * (size - len));
          if (rr + (horiz ? 0 : len) > size) continue;
          var ok = true;
          for (var k = 0; k < len; k++) {
            var cell = horiz ? grid[rr][cc + k] : grid[rr + k][cc];
            if (cell && cell !== w[k]) { ok = false; break; }
          }
          if (!ok) continue;
          for (var j = 0; j < len; j++) { if (horiz) grid[rr][cc + j] = w[j]; else grid[rr + j][cc] = w[j]; }
          placed = true;
        }
      });
      for (r = 0; r < size; r++) for (c = 0; c < size; c++) if (!grid[r][c]) grid[r][c] = alphabet[Math.floor(Math.random() * alphabet.length)];
      var found = {}, built = '';
      function paint() {
        stage.innerHTML = '<p class="gq2">لاقي الكلمات دي في الشبكة: ' + words.map(function (w) {
          return '<span class="gws-w' + (found[w] ? ' ok' : '') + '">' + esc(w) + '</span>';
        }).join(' ') + '</p><div class="gws">' + grid.map(function (row, ri) {
          return row.map(function (ch, ci) { return '<button type="button" class="gws-c" data-r="' + ri + '" data-c="' + ci + '">' + esc(ch) + '</button>'; }).join('');
        }).join('') + '</div><p class="gws-line">حروفك: <b>' + esc(built) + '</b></p><div class="gfb" data-fb></div>';
        stage.querySelectorAll('.gws-c').forEach(function (b) {
          b.onclick = function () {
            built += b.textContent;
            var hit = null;
            words.forEach(function (w) { if (!found[w] && (built === w || built.slice(-w.length) === w)) hit = w; });
            if (hit) { found[hit] = 1; built = ''; setScore(score + 10); paint(); if (Object.keys(found).length === words.length) finishLine(); return; }
            if (built.length > 9) built = built.slice(-9);
            paint();
          };
        });
      }
      paint();
    }

    /* ترتيب الأبيات/الفقرة */
    function drawOrder() {
      var lines = Q, order = lines.map(function (x, k) { return k; });
      var pool = shuffle(order), picked = [];
      function paint() {
        stage.innerHTML = '<p class="gq2">رتّب الأبيات/الجُمل بالترتيب الصح:</p>' +
          '<div class="gord-picked">' + (picked.length ? picked.map(function (k) { return '<p class="gord-l">' + gmd(lines[k]) + '</p>'; }).join('') : '<span class="gsp-hint">دوس على الأول فالأول</span>') + '</div>' +
          '<div class="gord-pool">' + pool.map(function (k) {
            return picked.indexOf(k) >= 0 ? '' : '<button type="button" class="gord-b" data-k="' + k + '">' + gmd(lines[k]) + '</button>';
          }).join('') + '</div>';
        stage.querySelectorAll('.gord-b').forEach(function (b) {
          b.onclick = function () {
            var k = +b.getAttribute('data-k');
            if (k === picked.length) { picked.push(k); setScore(picked.length); paint(); if (picked.length === lines.length) { stage.querySelector('.gord-picked').insertAdjacentHTML('afterend', '<div class="gfb ok">صح ✔ الترتيب سليم</div>'); } }
            else { b.classList.add('bad'); setTimeout(function () { b.classList.remove('bad'); }, 700); }
          };
        });
      }
      paint();
    }

    /* عجلة الحظ / السلم والثعبان: نفس بنك الأسئلة بس بشكل لعبة */
    function drawWheel() {
      stage.innerHTML = '<div class="gwheel"><div class="gwheel-d" data-disc>؟</div><button type="button" class="btn" data-spin>لُفّ العجلة</button></div>';
      stage.querySelector('[data-spin]').onclick = function () {
        var d = stage.querySelector('[data-disc]'), n = 0;
        var t = setInterval(function () { d.textContent = ar(1 + Math.floor(Math.random() * 9)); n++; if (n > 12) { clearInterval(t); i = Math.floor(Math.random() * Q.length); drawMcq(); } }, 90);
      };
    }
    function drawLadder() {
      var n = Math.min(Q.length, 10);
      stage.innerHTML = '<div class="glad">' + Q.slice(0, n).map(function (q, k) {
        return '<button type="button" class="glad-sq" data-sq="' + k + '">' + ar(k + 1) + '</button>';
      }).join('') + '</div><p class="page-sub">دوس على أي مربّع جاوب سؤاله.</p>';
      stage.querySelectorAll('[data-sq]').forEach(function (b) {
        b.onclick = function () { i = +b.getAttribute('data-sq'); drawMcq(); };
      });
    }

    if (tid === 'tf') drawTf();
    else if (tid === 'wheel') drawWheel();
    else if (tid === 'ladder') drawLadder();
    else if (tid === 'spell') drawSpell();
    else if (tid === 'wordsearch') drawWordsearch();
    else if (tid === 'order') drawOrder();
    else if (tid === 'whoami' || tid === 'blank') drawChoose();
    else if (tid === 'match' || tid === 'memory' || tid === 'speed' || tid === 'wordrel' || tid === 'sort') {
      if (tid === 'speed' && Q[0] && Q[0].opts) { drawMcq(); startTimer(); } else { drawChoose(); if (tid === 'speed') startTimer(); }
    }
    else if (tid === 'cause' || tid === 'blgmatch' || tid === 'blgsort') drawChoose();
    else if (tid === 'blgpick' || tid === 'rel') drawMcq();
    else drawMcq();
  };

  window.NABD_gamesPage = function (host, sub) {
    if (!host) return;
    if (!sub || sub.length === 0) {
      /* صفحة الألعاب الستاتيكية فيها الكروت مكتوبة في الـHTML وقت البناء —
         منمسحهاش ومنحسبش حاجة، بنربط فلتر «بالباب» بس */
      if (!host.hasAttribute('data-games-static')) host.innerHTML = pageHtml();
      var famSel = 'all', typeSel = 'all';
      function applyFilter() {
        host.querySelectorAll('[data-fam-block]').forEach(function (sec) {
          var fam = sec.getAttribute('data-fam-block');
          var cards = [].slice.call(sec.querySelectorAll('.gtcard'));
          var shown = 0;
          cards.forEach(function (c) {
            var ok = (typeSel === 'all' || c.getAttribute('data-type') === typeSel) && (famSel === 'all' || fam === famSel);
            c.hidden = !ok;
            if (ok) shown++;
          });
          if (cards.length) sec.hidden = shown === 0;
          else sec.hidden = !(famSel === 'all' && typeSel === 'all');
        });
      }
      host.querySelectorAll('.gpchip[data-fam]').forEach(function (b) {
        b.onclick = function () {
          famSel = b.getAttribute('data-fam');
          host.querySelectorAll('.gpchip[data-fam]').forEach(function (x) { x.classList.toggle('on', x === b); });
          applyFilter();
        };
      });
    } else if (sub.length === 1) {
      host.innerHTML = typeHtml(sub[0]);
    } else {
      host.innerHTML = runHtml(sub[0], sub[1], sub[2]);
      var box = host.querySelector('[data-gplay]');
      if (box) window.NABD_gamesRun(box);
    }
  };

  window.NABD_GAMES = { families: FAMILIES, types: TYPES, icons: ICONS, ar: ar, esc: esc, instances: instances };
  window.NABD_GAMES_READY = true;
})();
