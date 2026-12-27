/* معاينة فقط: نضيف لعبتي البلاغة لدرس ثالثة إعدادي ٤ على النسخة اللي في المتصفح، من غير أي تغيير في الموقع */
(function () {
  try {
    var ADD = window.__BLG_PREVIEW__ || [];
    var D = window.NABD;
    if (!D || !D.grades) return;
    var g = D.grades.filter(function (x) { return x.id === 'p3'; })[0];
    if (!g) return;
    var l = null;
    (g.units || []).forEach(function (u) { (u.lessons || []).forEach(function (x, i) { if (i === 3) l = x; }); });
    if (!l || !l.content) return;
    l.content.games = (l.content.games || []).concat(ADD);
    window.__BLG_APPLIED__ = (l.content.games || []).length;
  } catch (e) {}
})();
