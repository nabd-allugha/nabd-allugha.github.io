/* صوت الأزرار — بيشتغل على العناصر التفاعلية بس، وأول صوت بعد أول تفاعل حقيقي.
   المتصفحات بتمنع الصوت قبل تفاعل المستخدم، فبنفتح الـ AudioContext عند أول لمسة وما بنشغلش صوت مع تحميل الصفحة. */
window.NABD_SOUND = (function () {
  var ctx = null;
  var muted = false;
  try { muted = localStorage.getItem('nabd:muted') === '1'; } catch (e) {}

  function ensureCtx() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
    }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} }
    return ctx;
  }

  function tone(freq, dur, vol, type, delay) {
    var c = ensureCtx();
    if (!c) return;
    var t0 = c.currentTime + (delay || 0);
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // نقرة تنقل عادية: نبضة واحدة قصيرة وغليظة نسبيًا — مختلفة تمامًا عن نغمتي الإجابة
  function tap() {
    if (muted) return;
    tone(470, 0.045, 0.038, 'sine', 0);
  }

  function back() {
    if (muted) return;
    tone(520, 0.07, 0.05, 'sine', 0);
    tone(390, 0.08, 0.035, 'sine', 0.055);
  }

  // نغمة الإجابة الصحيحة: صاعدة، واضحة، آلة مختلفة (موجة مثلثة)
  function correct() {
    if (muted) return;
    tone(784, 0.10, 0.055, 'triangle', 0);
    tone(1046, 0.10, 0.05, 'triangle', 0.09);
    tone(1318, 0.16, 0.045, 'triangle', 0.18);
  }

  // نغمة الإجابة الغلط: هابطة، غليظة، موجة مربعة — مختلفة في الطابع مش بس النبرة
  function wrong() {
    if (muted) return;
    var c = ensureCtx();
    if (!c) return;
    var t0 = c.currentTime;
    var osc = c.createOscillator();
    var g = c.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(196, t0);
    osc.frequency.exponentialRampToValueAtTime(116, t0 + 0.20);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.05, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.26);
    osc.connect(g); g.connect(c.destination);
    osc.start(t0); osc.stop(t0 + 0.28);
    tone(98, 0.18, 0.035, 'sine', 0.12);
  }

  // تكة عداد الوقت: أقصر وأحدّ من نقرة التنقل، وواطية عشان متغطيش على نغمتي الإجابة
  function tick() {
    if (muted) return;
    tone(320, 0.03, 0.030, 'triangle', 0);
  }

  // نهاية الوقت: نغمة هابطة قصيرة
  function timeUp() {
    if (muted) return;
    tone(330, 0.12, 0.045, 'sine', 0);
    tone(220, 0.18, 0.040, 'sine', 0.11);
  }

  function isMuted() { return muted; }

  function setMuted(v) {
    muted = !!v;
    try { localStorage.setItem('nabd:muted', muted ? '1' : '0'); } catch (e) {}
    var btn = document.getElementById('soundBtn');
    if (btn) {
      btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
      btn.setAttribute('aria-label', muted ? 'تشغيل صوت الأزرار' : 'كتم صوت الأزرار');
    }
    if (!muted) tap();
  }

  function toggle() { setMuted(!muted); }

  // فتح الصوت عند أول تفاعل حقيقي (لمسة/كليك/كيبورد) — من غير أي صوت
  function unlock() {
    ensureCtx();
    document.removeEventListener('pointerdown', unlock, true);
    document.removeEventListener('keydown', unlock, true);
  }
  document.addEventListener('pointerdown', unlock, true);
  document.addEventListener('keydown', unlock, true);

  // الصوت على العناصر التفاعلية بس: زرار، لينك، تاب، اختيار
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('button, a, [role="button"], .tap') : null;
    if (!el) return;
    if (el.hasAttribute('data-nosound')) return;
    tap();
  }, true);

  return { tap: tap, back: back, correct: correct, wrong: wrong, tick: tick, timeUp: timeUp, toggle: toggle, isMuted: isMuted, setMuted: setMuted, sync: function () { setMuted(muted); } };
})();
