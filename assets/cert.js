/* شهادة التدريب — رسم على canvas بحيث تتحفظ صورة أو تتطبع PDF من الموبايل.
   هوية واحدة، وتصميم مختلف: المرحلة الابتدائية بحيوية وألوان، والإعدادية أهدى وأكثر رسمية. */
/* الأرقام في الشهادة باللاتيني: الخط بيخلي ٥ تشبه ٠ */
  function latNum(v){return String(v==null?'':v).replace(/[\u0660-\u0669]/g,function(d){return String(d.charCodeAt(0)-0x0660);});}

window.NABD_CERT = (function () {
  var AR_D = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
  var MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];

  function num(n) { return String(n).replace(/[0-9]/g, function (d) { return AR_D[+d]; }); }

  function today() {
    var d = new Date();
    return num(d.getDate()) + ' ' + MONTHS[d.getMonth()] + ' ' + num(d.getFullYear());
  }

  function theme(gid) {
    return (gid === 'p4' || gid === 'p5' || gid === 'p6') ? 'primary' : 'prep';
  }

  function fonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([
      document.fonts.load('700 40px NabdKufi'),
      document.fonts.load('400 30px NabdNaskh'),
      document.fonts.load('700 30px NabdNaskh'),
      document.fonts.load('400 30px Cairo'),
      document.fonts.load('700 30px Cairo')
    ]).catch(function () {});
  }

  function line(ctx, x1, y1, x2, y2, color, w) {
    ctx.beginPath(); ctx.strokeStyle = color; ctx.lineWidth = w;
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  function diamond(ctx, x, y, r, color) {
    ctx.beginPath(); ctx.fillStyle = color;
    ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y);
    ctx.closePath(); ctx.fill();
  }

  /* data: {name, gradeLabel, gradeShort, lesson, unit, right, total, pct, level} */
  function renderClassic(canvas, data) {
    return fonts().then(function () {
      var W = 1400, H = 990;
      canvas.width = W; canvas.height = H;
      var ctx = canvas.getContext('2d');
      var th = data.theme || 'primary';
      var NAVY = '#203864', GOLD = '#C9A227', CREAM = th === 'primary' ? '#FDF2DC' : '#FFFDF6';
      var INK = '#1b2a46';

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';

      // خلفية
      ctx.fillStyle = CREAM; ctx.fillRect(0, 0, W, H);

      if (th === 'primary') {
        // نقاط ملوّنة خفيفة في الأركان
        var dots = [[70, 70], [W - 70, 70], [70, H - 70], [W - 70, H - 70]];
        dots.forEach(function (p, i) {
          ctx.beginPath(); ctx.fillStyle = i % 2 ? 'rgba(201,162,39,.22)' : 'rgba(32,56,100,.10)';
          ctx.arc(p[0], p[1], 42, 0, Math.PI * 2); ctx.fill();
        });
        ctx.strokeStyle = NAVY; ctx.lineWidth = 16; ctx.strokeRect(26, 26, W - 52, H - 52);
        ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.strokeRect(56, 56, W - 112, H - 112);
      } else {
        ctx.strokeStyle = NAVY; ctx.lineWidth = 5; ctx.strokeRect(40, 40, W - 80, H - 80);
        ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.strokeRect(58, 58, W - 116, H - 116);
        line(ctx, 120, 120, W - 120, 120, 'rgba(32,56,100,.16)', 1);
      }

      // هوية أعلى
      ctx.fillStyle = NAVY;
      ctx.font = '700 30px NabdKufi, Tahoma, Arial';
      ctx.fillText('نبض اللغة العربية', W / 2, th === 'primary' ? 128 : 118);
      ctx.fillStyle = GOLD;
      ctx.font = '400 22px NabdKufi, Tahoma, Arial';
      ctx.fillText('الأستاذ تميم عبدالتواب', W / 2, th === 'primary' ? 166 : 154);

      // عنوان الشهادة
      ctx.fillStyle = NAVY;
      ctx.font = th === 'primary' ? '700 74px NabdKufi, Tahoma, Arial' : '700 64px NabdNaskh, Tahoma, Arial';
      ctx.fillText(data.title, W / 2, th === 'primary' ? 300 : 290);
      // خط ذهبي تحت العنوان
      var tw = Math.min(560, ctx.measureText(data.title).width + 120);
      line(ctx, W / 2 - tw / 2, (th === 'primary' ? 300 : 290) + 26, W / 2 + tw / 2, (th === 'primary' ? 300 : 290) + 26, GOLD, 5);
      diamond(ctx, W / 2, (th === 'primary' ? 300 : 290) + 26, 9, GOLD);

      // سطر التفريق تحت العنوان
      if (data.subtitle) {
        ctx.fillStyle = GOLD;
        ctx.font = '700 26px NabdKufi, Tahoma, Arial';
        ctx.fillText(data.subtitle, W / 2, (th === 'primary' ? 300 : 290) + 66);
      }

      // «تُمنح هذه الشهادة إلى»
      ctx.fillStyle = 'rgba(32,56,100,.72)';
      ctx.font = '400 28px NabdNaskh, Tahoma, Arial';
      ctx.fillText('تُمنح هذه الشهادة إلى', W / 2, 432);

      // الاسم
      ctx.fillStyle = INK;
      ctx.font = '700 66px NabdKufi, Tahoma, Arial';
      ctx.fillText(data.name, W / 2, 518);
      var nw = data.blank ? 760 : Math.min(900, ctx.measureText(data.name).width + 160);
      line(ctx, W / 2 - nw / 2, 540, W / 2 + nw / 2, 540, 'rgba(201,162,39,.85)', 3);

      // السطر التوضيحي
      ctx.fillStyle = INK;
      ctx.font = '400 30px NabdNaskh, Tahoma, Arial';
      ctx.fillText(data.line1, W / 2, 596);
      ctx.fillStyle = 'rgba(32,56,100,.8)';
      ctx.font = '400 26px NabdNaskh, Tahoma, Arial';
      ctx.fillText(data.line2, W / 2, 640);

      // النتيجة في إطار
      var bw = 470, bh = 96, bx = W / 2 - bw / 2, by = 672;
      ctx.fillStyle = th === 'primary' ? 'rgba(201,162,39,.14)' : 'rgba(32,56,100,.06)';
      ctx.strokeStyle = th === 'primary' ? 'rgba(201,162,39,.75)' : 'rgba(32,56,100,.35)';
      ctx.lineWidth = 3;
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 22); ctx.fill(); ctx.stroke(); }
      else { ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh); }
      ctx.fillStyle = NAVY;
      ctx.font = '700 38px NabdKufi, Tahoma, Arial';
      ctx.fillText('النتيجة: ' + latNum(data.score), W / 2, by + 62);

      // التاريخ + التوقيع
      var fy = H - 108;
      ctx.fillStyle = 'rgba(32,56,100,.78)';
      ctx.font = '400 24px NabdNaskh, Tahoma, Arial';
      ctx.fillText('التاريخ: ' + data.date, W - 150, fy);
      line(ctx, W - 430, fy + 14, W - 150, fy + 14, 'rgba(32,56,100,.35)', 2);

      ctx.fillStyle = 'rgba(32,56,100,.78)';
      ctx.fillText('التوقيع', 300, fy - 44);
      ctx.fillStyle = NAVY;
      ctx.font = '700 30px NabdKufi, Tahoma, Arial';
      ctx.fillText('الأستاذ تميم عبدالتواب', 300, fy);
      line(ctx, 120, fy + 14, 480, fy + 14, 'rgba(32,56,100,.35)', 2);

      // ختم
      var cx = W / 2, cy = fy - 6;
      ctx.beginPath(); ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.arc(cx, cy, 52, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.strokeStyle = 'rgba(201,162,39,.5)'; ctx.lineWidth = 2; ctx.arc(cx, cy, 41, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = NAVY; ctx.font = '700 30px NabdKufi, Tahoma, Arial';
      ctx.fillText('نبض', cx, cy + 4);
      ctx.fillStyle = GOLD; ctx.font = '400 12px NabdKufi, Tahoma, Arial';
      ctx.fillText('اللغة العربية', cx, cy + 28);


      return canvas;
    });
  }

  /* شهادة إتمام الوحدة — تصميم مستقل تمامًا: كحلي غامق، إطار مزدوج، زخارف أركان،
     نجمة ثمانية، شريط سفلي. مش نسخة مكبّرة من شهادة الدرس. */
  function renderUnit(canvas, data) {
    return fonts().then(function () {
      var W = 1680, H = 1188;
      canvas.width = W; canvas.height = H;
      var ctx = canvas.getContext('2d');
      var NAVY = '#14203c', DEEP = '#0d1730', GOLD = '#C9A227', LGOLD = '#E7C866', CREAM = '#FDF2DC';
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';

      var bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, NAVY); bg.addColorStop(.55, '#1b2c52'); bg.addColorStop(1, DEEP);
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = GOLD; ctx.lineWidth = 10; ctx.strokeRect(34, 34, W - 68, H - 68);
      ctx.strokeStyle = 'rgba(231,200,102,.55)'; ctx.lineWidth = 2; ctx.strokeRect(58, 58, W - 116, H - 116);

      function corner(x, y, sx, sy) {
        ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
        ctx.strokeStyle = GOLD; ctx.lineWidth = 6; ctx.beginPath();
        ctx.moveTo(0, 120); ctx.lineTo(0, 0); ctx.lineTo(120, 0); ctx.stroke();
        ctx.strokeStyle = 'rgba(231,200,102,.8)'; ctx.lineWidth = 3; ctx.beginPath();
        ctx.moveTo(0, 84); ctx.lineTo(0, 0); ctx.lineTo(84, 0); ctx.stroke();
        diamond(ctx, 0, 0, 9, GOLD);
        ctx.restore();
      }
      corner(74, 74, 1, 1); corner(W - 74, 74, -1, 1);
      corner(74, H - 74, 1, -1); corner(W - 74, H - 74, -1, -1);

      var cx = W / 2;
      // وردة ذهبية أعلى الشهادة
      ctx.save(); ctx.translate(cx, 128);
      for (var i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6);
        ctx.beginPath(); ctx.fillStyle = 'rgba(201,162,39,.85)';
        ctx.ellipse(0, -42, 9, 20, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.beginPath(); ctx.fillStyle = GOLD; ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.fillStyle = NAVY; ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      ctx.fillStyle = CREAM; ctx.font = '700 30px NabdKufi, Tahoma, Arial';
      ctx.fillText('نبض اللغة العربية', cx, 238);
      ctx.fillStyle = LGOLD; ctx.font = '400 21px NabdKufi, Tahoma, Arial';
      ctx.fillText('الأستاذ تميم عبدالتواب', cx, 270);

      ctx.fillStyle = CREAM; ctx.font = '700 78px NabdKufi, Tahoma, Arial';
      ctx.fillText(data.title, cx, 382);
      line(ctx, cx - 330, 412, cx + 330, 412, GOLD, 5);
      diamond(ctx, cx, 412, 11, GOLD);
      line(ctx, cx - 230, 436, cx + 230, 436, 'rgba(231,200,102,.5)', 2);

      if (data.level) {
        ctx.fillStyle = LGOLD; ctx.font = '700 30px NabdKufi, Tahoma, Arial';
        ctx.fillText(data.level, cx, 482);
      }
      if (data.subtitle) {
        ctx.fillStyle = CREAM; ctx.font = '700 36px NabdKufi, Tahoma, Arial';
        ctx.fillText(data.subtitle, cx, 518);
      }

      ctx.fillStyle = 'rgba(253,242,220,.92)'; ctx.font = '400 34px NabdNaskh, Tahoma, Arial';
      ctx.fillText('تُمنح هذه الشهادة إلى', cx, 580);

      ctx.fillStyle = CREAM; ctx.font = '700 74px NabdKufi, Tahoma, Arial';
      ctx.fillText(data.name, cx, 668);
      var nw = data.blank ? 820 : Math.min(980, ctx.measureText(data.name).width + 200);
      line(ctx, cx - nw / 2, 694, cx + nw / 2, 694, GOLD, 3);

      ctx.fillStyle = CREAM; ctx.font = '400 40px NabdNaskh, Tahoma, Arial';
      ctx.fillText(data.line1, cx, 754);
      ctx.fillStyle = 'rgba(253,242,220,.92)'; ctx.font = '400 33px NabdNaskh, Tahoma, Arial';
      ctx.fillText(data.line2, cx, 800);

      var bw = 540, bh = 104, bx = cx - bw / 2, by = 826;
      ctx.fillStyle = 'rgba(201,162,39,.12)'; ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 16); ctx.fill(); ctx.stroke(); }
      else { ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh); }
      ctx.fillStyle = CREAM; ctx.font = '700 40px NabdKufi, Tahoma, Arial';
      ctx.fillText('النتيجة: ' + latNum(data.score), cx, by + 66);

      var fy = H - 140;
      ctx.save();
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(253,242,220,.92)'; ctx.font = '400 28px NabdNaskh, Tahoma, Arial';
      ctx.fillText('التاريخ: ' + data.date, W - 140, fy);
      ctx.restore();
      line(ctx, W - 540, fy + 16, W - 150, fy + 16, 'rgba(231,200,102,.45)', 2);

      ctx.fillStyle = 'rgba(253,242,220,.92)'; ctx.font = '400 28px NabdNaskh, Tahoma, Arial';
      ctx.fillText('توقيع الأستاذ', 330, fy - 44);
      ctx.fillStyle = CREAM; ctx.font = '700 34px NabdKufi, Tahoma, Arial';
      ctx.fillText('تميم عبدالتواب', 330, fy);
      line(ctx, 150, fy + 16, 510, fy + 16, 'rgba(231,200,102,.45)', 2);

      // ميدالية الختم: نجمة ثمانية داخل حلقتين
      ctx.save(); ctx.translate(cx, fy - 34);
      ctx.beginPath(); ctx.strokeStyle = GOLD; ctx.lineWidth = 6; ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.strokeStyle = 'rgba(231,200,102,.6)'; ctx.lineWidth = 2; ctx.arc(0, 0, 50, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.fillStyle = 'rgba(201,162,39,.16)';
      for (var j = 0; j < 8; j++) {
        var a1 = j * Math.PI / 4, a2 = a1 + Math.PI / 8;
        var r1 = 44, r2 = 20;
        if (j === 0) ctx.moveTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
        else ctx.lineTo(Math.cos(a1) * r1, Math.sin(a1) * r1);
        ctx.lineTo(Math.cos(a2) * r2, Math.sin(a2) * r2);
      }
      ctx.closePath(); ctx.fill(); ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = CREAM; ctx.font = '700 34px NabdKufi, Tahoma, Arial';
      ctx.fillText('نبض', 0, 12);
      ctx.fillStyle = LGOLD; ctx.font = '400 14px NabdKufi, Tahoma, Arial';
      ctx.fillText('إتمام وحدة', 0, 36);
      ctx.restore();

      ctx.fillStyle = 'rgba(201,162,39,.16)'; ctx.fillRect(72, H - 118, W - 144, 44);
      ctx.fillStyle = LGOLD; ctx.font = '400 22px NabdKufi, Tahoma, Arial';
      ctx.fillText('نبض اللغة العربية — الأستاذ تميم عبدالتواب — منهج وزارة التربية والتعليم', cx, H - 88);

      return canvas;
    });
  }


  /* ---------- تصميم شهادة الأستاذ (خلفية صورة) ---------- */
  var BG_SRC = '/assets/cert-bg.jpg';
  var bgPromise = null;
  /* إحداثيات النص كنسبة من أبعاد الصورة — مقاسة من التصميم نفسه */
  var BG = {
    nameX: 0.408, nameY: 0.489, nameMax: 0.272, nameSize: 0.056, nameColor: '#1B2E5A',
    dotX0: 0.256, dotX1: 0.612, dotSrcY: 0.4770, dotSrcH: 0.0090, dotDstY: 0.4890, dotDstH: 0.0110, paper: '#FBEFD6',
    scoreX: 0.422, scoreY: 0.548, scoreSize: 0.030, scoreColor: '#8A6A28',
    dateX: 0.633, dateY: 0.852, dateSize: 0.040, dateColor: '#1F2E5A'
  };

  function loadBg() {
    if (bgPromise) return bgPromise;
    bgPromise = new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('cert-bg')); };
      img.src = BG_SRC;
    });
    return bgPromise;
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function numericDate(ts) {
    var d = ts ? new Date(ts) : new Date();
    return d.getFullYear() + '/' + pad2(d.getMonth() + 1) + '/' + pad2(d.getDate());
  }

  function renderDesign(canvas, data) {
    return fonts().then(function () { return loadBg(); }).then(function (img) {
      var W = 1400, H = Math.round(W * img.height / img.width);
      canvas.width = W; canvas.height = H;
      var ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, W, H);
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';

      // نمحو النقط كلها: ننسخ شريطًا نظيفًا من الورق فوق سطر النقط بالكامل
      var dotW = img.width * (BG.dotX1 - BG.dotX0);
      ctx.drawImage(img,
        img.width * BG.dotX0, img.height * BG.dotSrcY, dotW, img.height * BG.dotSrcH,
        W * BG.dotX0, H * BG.dotDstY, W * (BG.dotX1 - BG.dotX0), H * BG.dotDstH);

      var name = data.name || '';
      var size = Math.round(H * BG.nameSize);
      ctx.fillStyle = BG.nameColor;
      do {
        ctx.font = '700 ' + size + 'px NabdKufi, Tahoma, Arial';
        if (ctx.measureText(name).width <= W * BG.nameMax || size <= 14) break;
        size -= 2;
      } while (true);
      ctx.fillText(name, W * BG.nameX, H * BG.nameY);
      // خط ذهبي رفيع تحت الاسم
      ctx.strokeStyle = 'rgba(201,162,39,.55)';
      ctx.lineWidth = Math.max(2, Math.round(H * 0.0022));
      ctx.beginPath();
      ctx.moveTo(W * 0.268, H * 0.5015);
      ctx.lineTo(W * 0.570, H * 0.5015);
      ctx.stroke();

      // الدرجة
      if (data.score) {
        ctx.fillStyle = BG.scoreColor;
        ctx.font = '700 ' + Math.round(H * BG.scoreSize) + 'px NabdKufi, Tahoma, Arial';
        ctx.fillText('النتيجة: ' + latNum(data.score), W * BG.scoreX, H * BG.scoreY);
      }

      // التاريخ
      ctx.fillStyle = BG.dateColor;
      ctx.font = '700 ' + Math.round(H * BG.dateSize) + 'px Georgia, Times New Roman, serif';
      ctx.fillText(data.dateISO || numericDate(data.dateMs), W * BG.dateX, H * BG.dateY);

      return canvas;
    });
  }

  /* ---------- شهادات الوحدات والاختبار الشامل (خلفيات التصاميم) ---------- */
  /* كل تصميم له إحداثياته المقاسة من الصورة نفسها (نسب من العرض/الارتفاع) */
  var DS = {
    unit1: {
      src: '/assets/cert/unit1.png', ink: '#14203c', gold: '#8a6a28',
      /* الأقواس والخط المطبوعين بيتغطّوا بنفس نسيج الخلفية قبل كتابة البلوك */
      cover: [{ x: .650, y: .762, w: .216, h: .090, sy: .660 }],
      name:  { x: .500, y: .418, size: .044, max: .52 },
      test:  { x: .500, y: .470, size: .018, max: .46, color: '#1f2e5a' },
      score: { x: .800, y: .722, size: .022, color: '#8a6a28' },
      date:  { x: .852, y: .797, size: .020, max: .20, align: 'right', prefix: 'التاريخ: ', color: '#14203c' },
      num:   { x: .852, y: .840, size: .015, max: .20, align: 'right', color: '#6b7a99' }
    },
    unit2: {
      src: '/assets/cert/unit2.png', ink: '#1b2e5a', gold: '#8a6a28',
      name:  { x: .505, y: .437, size: .042, max: .48 },
      test:  { x: .500, y: .471, size: .015, max: .40, color: '#1b2e5a' },
      score: { x: .500, y: .518, size: .019, color: '#8a6a28' },
      date:  { x: .707, y: .822, size: .019, color: '#1b2e5a' },
      num:   { x: .707, y: .846, size: .013, color: '#5a4a22' }
    },
    unit3: {
      src: '/assets/cert/unit3.png', ink: '#1b2e5a', gold: '#8a6a28',
      /* الأقواس المطبوعة في التصميم بتتغطى بنفس نسيج الخلفية قبل كتابة التاريخ والرقم */
      cover: [
        { x: .452, y: .743, w: .182, h: .040, src: .340 },
        { x: .460, y: .801, w: .176, h: .040, src: .340 }
      ],
      name:  { x: .352, y: .447, size: .055, max: .40 },
      test:  { x: .352, y: .312, size: .016, max: .34, color: '#1b2e5a' },
      score: { x: .352, y: .497, size: .020, color: '#8a6a28' },
      date:  { x: .616, y: .771, size: .021, max: .170, align: 'right', prefix: 'التاريخ: ', color: '#1b2e5a' },
      num:   { x: .618, y: .829, size: .018, max: .164, align: 'right', prefix: 'رقم الشهادة: ', color: '#1b2e5a' }
    },
    final: {
      src: '/assets/cert/final.png', ink: '#e6c877', gold: '#e6c877',
      name:  { x: .500, y: .440, size: .046, max: .56 },
      test:  { x: .500, y: .478, size: .020, max: .50, color: '#d9b45a' },
      score: { x: .500, y: .676, size: .026, color: '#e6c877' },
      date:  { x: .455, y: .755, size: .023, color: '#d9b45a' },
      num:   { x: .455, y: .790, size: .019, color: '#c8a24e' }
    }
  };
  var dsPromises = {};

  function loadDs(k) {
    if (dsPromises[k]) return dsPromises[k];
    dsPromises[k] = new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('cert-' + k)); };
      img.src = DS[k].src;
    });
    return dsPromises[k];
  }

  var OVERFLOW = [];
  function fitFont(ctx, text, maxW, size, weight, family, minSize) {
    var s = size, floor = minSize || 10;
    do {
      ctx.font = weight + ' ' + s + 'px ' + family;
      if (ctx.measureText(text).width <= maxW || s <= floor) break;
      s -= 2;
    } while (true);
    return s;
  }

  /* ---------- محرّك الخانات العام: أي تصميم = صورة أساسية + قائمة خانات ---------- */
  /* الخانة: {key,x,y,size,max,align,color,weight,family,prefix,bare} — كل النسب من العرض/الارتفاع */
  var FIELD_ORDER = ['title', 'lesson', 'unit', 'grant', 'name', 'sentence', 'grade', 'score', 'date', 'num'];

  function fieldText(f, data) {
    if (f.text != null) return String(f.text);
    switch (f.key) {
      case 'title': return String(data.title || '');
      case 'name': return String(data.name || '');
      case 'lesson': return String(data.lesson || data.testName || '');
      case 'unit': return String(data.unit || '');
      case 'grant': return String(data.grant || '');
      case 'sentence': return String(data.sentence || '');
      case 'grade': return String(data.gradeLine || '');
      case 'score': return data.pct != null ? ((f.bare ? '' : (f.label || 'الدرجة: ')) + num(data.pct) + '٪') : '';
      case 'date': return (f.prefix || '') + (data.date || today());
      case 'num': return (f.bare ? '' : (f.prefix || 'رقم الشهادة: ')) + (data.certNo || '');
    }
    return '';
  }

  /* تحويل التصميمات القديمة (unit1..final) لنفس شكل الخانات — نفس الترتيب والنفس بالحرف */
  function legacyFields(D0) {
    var out = [];
    if (D0.name) out.push({ key: 'name', x: D0.name.x, y: D0.name.y, size: D0.name.size, max: D0.name.max,
      color: D0.name.color || D0.ink, weight: 700, family: 'NabdKufi, Tahoma, Arial', align: 'center' });
    if (D0.test) out.push({ key: 'lesson', x: D0.test.x, y: D0.test.y, size: D0.test.size, max: D0.test.max,
      color: D0.test.color || D0.ink, weight: 700, family: 'NabdKufi, Tahoma, Arial', align: 'center' });
    if (D0.score) out.push({ key: 'score', label: 'النتيجة: ', x: D0.score.x, y: D0.score.y, size: D0.score.size,
      color: D0.score.color || D0.gold, weight: 700, family: 'NabdKufi, Tahoma, Arial', align: 'center' });
    if (D0.date) out.push({ key: 'date', x: D0.date.x, y: D0.date.y, size: D0.date.size, max: D0.date.max,
      prefix: D0.date.prefix, color: D0.date.color || D0.ink, weight: 700, family: 'Tahoma, Arial, sans-serif',
      align: D0.date.align || 'center' });
    if (D0.num) out.push({ key: 'num', x: D0.num.x, y: D0.num.y, size: D0.num.size, max: D0.num.max,
      prefix: D0.num.prefix, bare: D0.num.bare, color: D0.num.color || D0.ink, weight: 400,
      family: 'Tahoma, Arial, sans-serif', align: D0.num.align || 'center' });
    return out;
  }

  /* مواصفات الريندرر: {id:{src,ink,cover,fields:{name:{x,y,size,max,align,color,weight,prefix}}}} */
  function registerDesigns(map) {
    if (!map) return;
    Object.keys(map).forEach(function (k) {
      var s = map[k];
      if (!s || !s.src) return;
      var fields = [];
      var src = s.fields || {};
      FIELD_ORDER.forEach(function (key) {
        var f = src[key];
        if (!f) return;
        fields.push({ key: key, label: f.label, bare: f.bare, x: f.x, y: f.y, size: f.size, max: f.max, align: f.align || 'center',
          color: f.color || s.ink, weight: f.weight || 700,
          family: f.family || 'Cairo, Tahoma, Arial', prefix: f.prefix, bare: f.bare,
          floor: key === 'lesson' ? 0.85 : 0, wrap: f.wrap || null });
      });
      DS[k] = { src: s.src, ink: s.ink || '#14203c', gold: s.gold || '#8a6a28', cover: s.cover || null, fields: fields };
    });
  }

  /* تقسيم نص لسطرين بحيث كل سطر يدخل في العرض المتاح — يختار أقرب نقطة للمنتصف */
  function splitTwo(ctx, text, maxW, weight, family, size) {
    ctx.font = weight + ' ' + size + 'px ' + family;
    var words = String(text).split(/\s+/), best = null;
    for (var i = 1; i < words.length; i++) {
      var a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
      ctx.font = weight + ' ' + size + 'px ' + family;
      var wa = ctx.measureText(a).width, wb = ctx.measureText(b).width;
      if (wa <= maxW && wb <= maxW) {
        var score = Math.max(wa, wb);
        if (!best || score < best.score) best = { a: a, b: b, score: score };
      }
    }
    return best;
  }

  function renderDesignBg(canvas, data) {
    var k = data.design;
    var D0 = DS[k];
    if (!D0) return Promise.reject(new Error('no-design'));
    return fonts().then(function () { return loadDs(k); }).then(function (img) {
      var W = D0.native ? img.width : 2000, H = Math.round(W * img.height / img.width);
      canvas.width = W; canvas.height = H;
      var ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, W, H);
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';

      // تغطية الأقواس المطبوعة في الخلفية بنفس نسيجها
      if (D0.cover) {
        D0.cover.forEach(function (c) {
          if (c.sy != null) {
            /* نسخة ١:١ من نفس العمود فوق المكان — بتدّي نفس النسيج بالظبط من غير رقعة */
            ctx.drawImage(img,
              Math.round(img.width * c.x), Math.round(img.height * c.sy),
              Math.round(img.width * c.w), Math.round(img.height * c.h),
              W * c.x, H * c.y, W * c.w, H * c.h);
            return;
          }
          var sx = Math.round(img.width * (c.src != null ? c.src : 0.34));
          var sw = Math.max(4, Math.round(img.width * 0.05));
          var sy = Math.round(img.height * c.y);
          var sh = Math.max(4, Math.round(img.height * c.h));
          ctx.drawImage(img, sx, sy, sw, sh, W * c.x, H * c.y, W * c.w, H * c.h);
        });
      }

      // الخانات بالترتيب
      var flds = D0.fields || legacyFields(D0);
      flds.forEach(function (f) {
        if (f.key === 'num' && !data.certNo) return;
        var txt = fieldText(f, data);
        if (!txt) return;
        var fam = f.family || 'NabdKufi, Tahoma, Arial';
        var wt = f.weight || 700;
        var base = Math.round(H * f.size);
        var minS = f.floor ? Math.round(base * f.floor) : 0;
        var size = base;
        if (f.max) size = fitFont(ctx, txt, W * f.max, base, wt, fam, minS || 10);
        /* سطرين لو العنوان طويل وعنده بلوك wrap */
        if (f.wrap && f.wrap.size && f.wrap.y && f.max) {
          var wSize = Math.round(H * f.wrap.size), wMax = W * (f.wrap.max || f.max);
          ctx.font = wt + ' ' + base + 'px ' + fam;
          var oneW = ctx.measureText(txt).width;
          var singleFits = (oneW <= W * f.max);
          if (!singleFits || size < wSize) {
            var two = splitTwo(ctx, txt, wMax, wt, fam, wSize);
            if (two) {
              ctx.fillStyle = f.color || D0.ink;
              ctx.textAlign = f.align || 'center';
              ctx.font = wt + ' ' + wSize + 'px ' + fam;
              ctx.fillText(two.a, W * f.x, H * f.wrap.y[0]);
              ctx.fillText(two.b, W * f.x, H * f.wrap.y[1]);
              ctx.textAlign = 'center';
              return;
            }
          }
        }
        if (f.max) {
          ctx.font = wt + ' ' + size + 'px ' + fam;
          if (minS && size <= minS && ctx.measureText(txt).width > W * f.max) OVERFLOW.push({ design: k, field: f.key, text: txt });
        }
        ctx.font = wt + ' ' + size + 'px ' + fam;
        ctx.fillStyle = f.color || D0.ink;
        ctx.textAlign = f.align || 'center';
        ctx.fillText(txt, W * f.x, H * f.y);
        ctx.textAlign = 'center';
      });

      return canvas;
    });
  }

  /* الواجهة: تصميم الأستاذ أولًا، ولو الصورة مش متاحة نرجع للتصميم القديم */
  function render(canvas, data) {
    if (data && DS[data.design]) return renderDesignBg(canvas, data).catch(function () { return renderDesign(canvas, data); });
    if (data && data.design === 'classic') return renderClassic(canvas, data);
    return renderDesign(canvas, data).catch(function () { return renderClassic(canvas, data); });
  }

  /* تصميمات الدروس التسعة — مولّدة من مواصفات الريندرر (L1..L9) */
  var LESSON_DESIGNS = {
 "L1": {
  "src": "/assets/cert/L1.webp",
  "ink": "#161514",
  "gold": "#96743a",
  "native": true,
  "fields": {
   "lesson": {
    "x": 0.5,
    "y": 0.4062,
    "size": 0.0301,
    "max": 0.1913,
    "align": "center",
    "color": "#422c12",
    "weight": 800,
    "wrap": {
     "lines": 2,
     "size": 0.0142,
     "y": [
      0.3907,
      0.4128
     ],
     "max": 0.1913,
     "use_when": "single-line size < wrap.size"
    }
   },
   "unit": {
    "x": 0.5,
    "y": 0.3391,
    "size": 0.0266,
    "max": 0.2496,
    "align": "center",
    "color": "#96743a",
    "weight": 600
   },
   "name": {
    "x": 0.5,
    "y": 0.6123,
    "size": 0.0486,
    "max": 0.5117,
    "align": "center",
    "color": "#161514",
    "weight": 800
   },
   "sentence": {
    "x": 0.5,
    "y": 0.7037,
    "size": 0.0347,
    "max": 0.5167,
    "align": "center",
    "color": "#161514",
    "weight": 600
   },
   "grade": {
    "x": 0.5,
    "y": 0.7477,
    "size": 0.0255,
    "max": 0.8853,
    "align": "center",
    "color": "#3a3630",
    "weight": 600
   },
   "score": {
    "x": 0.5,
    "y": 0.8507,
    "size": 0.0324,
    "max": 0.0467,
    "align": "center",
    "color": "#161514",
    "weight": 800,
    "bare": true
   },
   "date": {
    "x": 0.2214,
    "y": 0.8588,
    "size": 0.0255,
    "max": 0.323,
    "align": "center",
    "color": "#161514",
    "weight": 600,
    "prefix": "التاريخ: "
   }
  }
 },
 "L2": {
  "src": "/assets/cert/L2.webp",
  "ink": "#161514",
  "gold": "#96743a",
  "native": true,
  "fields": {
   "lesson": {
    "x": 0.5,
    "y": 0.3935,
    "size": 0.0197,
    "max": 0.1348,
    "align": "center",
    "color": "#161514",
    "weight": 800,
    "wrap": {
     "lines": 2,
     "size": 0.0101,
     "y": [
      0.3782,
      0.394
     ],
     "max": 0.1348,
     "use_when": "single-line size < wrap.size"
    }
   },
   "unit": {
    "x": 0.5,
    "y": 0.3356,
    "size": 0.0185,
    "max": 0.2,
    "align": "center",
    "color": "#96743a",
    "weight": 600
   },
   "name": {
    "x": 0.5,
    "y": 0.5903,
    "size": 0.0532,
    "max": 0.4795,
    "align": "center",
    "color": "#161514",
    "weight": 800
   },
   "sentence": {
    "x": 0.5,
    "y": 0.6597,
    "size": 0.0324,
    "max": 0.486,
    "align": "center",
    "color": "#161514",
    "weight": 600
   },
   "grade": {
    "x": 0.5,
    "y": 0.7002,
    "size": 0.022,
    "max": 0.9101,
    "align": "center",
    "color": "#3a3630",
    "weight": 600
   },
   "score": {
    "x": 0.5,
    "y": 0.7731,
    "size": 0.0301,
    "max": 0.2182,
    "align": "center",
    "color": "#422c12",
    "weight": 800,
    "prefix": "الدرجة: "
   },
   "date": {
    "x": 0.1962,
    "y": 0.8762,
    "size": 0.0255,
    "max": 0.2937,
    "align": "center",
    "color": "#161514",
    "weight": 600,
    "prefix": "التاريخ: "
   }
  }
 },
 "L3": {
  "src": "/assets/cert/L3.webp",
  "ink": "#161514",
  "gold": "#96743a",
  "native": true,
  "fields": {
   "unit": {
    "x": 0.5,
    "y": 0.4363,
    "size": 0.0255,
    "max": 0.2057,
    "align": "center",
    "color": "#161514",
    "weight": 800
   },
   "name": {
    "x": 0.5,
    "y": 0.6343,
    "size": 0.0463,
    "max": 0.3093,
    "align": "center",
    "color": "#161514",
    "weight": 800
   },
   "sentence": {
    "x": 0.5,
    "y": 0.7176,
    "size": 0.0301,
    "max": 0.5007,
    "align": "center",
    "color": "#161514",
    "weight": 600
   },
   "grade": {
    "x": 0.5,
    "y": 0.7465,
    "size": 0.022,
    "max": 0.8458,
    "align": "center",
    "color": "#3a3630",
    "weight": 600
   },
   "score": {
    "x": 0.5,
    "y": 0.8113,
    "size": 0.0255,
    "max": 0.1779,
    "align": "center",
    "color": "#422c12",
    "weight": 800,
    "prefix": "الدرجة: "
   },
   "lesson": {
    "x": 0.5,
    "y": 0.381,
    "size": 0.02,
    "max": 0.58,
    "align": "center",
    "color": "#161514",
    "weight": 800
   },
   "date": {
    "x": 0.7717,
    "y": 0.8819,
    "size": 0.0255,
    "max": 0.2312,
    "align": "center",
    "color": "#161514",
    "weight": 600,
    "prefix": "التاريخ: "
   }
  }
 },
 "L4": {
  "src": "/assets/cert/L4.webp",
  "ink": "#161514",
  "gold": "#96743a",
  "native": true,
  "fields": {
   "unit": {
    "x": 0.638,
    "y": 0.3333,
    "size": 0.0255,
    "max": 0.2057,
    "align": "center",
    "color": "#40280a",
    "weight": 800
   },
   "name": {
    "x": 0.5,
    "y": 0.6042,
    "size": 0.0394,
    "max": 0.4323,
    "align": "center",
    "color": "#18222e",
    "weight": 800
   },
   "sentence": {
    "x": 0.5,
    "y": 0.6921,
    "size": 0.0301,
    "max": 0.4089,
    "align": "center",
    "color": "#18222e",
    "weight": 600
   },
   "grade": {
    "x": 0.5,
    "y": 0.7303,
    "size": 0.022,
    "max": 0.7118,
    "align": "center",
    "color": "#3e3a34",
    "weight": 600
   },
   "score": {
    "x": 0.5026,
    "y": 0.8414,
    "size": 0.0301,
    "max": 0.0499,
    "align": "center",
    "color": "#462c0c",
    "weight": 800,
    "bare": true
   },
   "lesson": {
    "x": 0.5,
    "y": 0.44,
    "size": 0.021,
    "max": 0.62,
    "align": "center",
    "color": "#161514",
    "weight": 800
   },
   "date": {
    "x": 0.2782,
    "y": 0.8738,
    "size": 0.0255,
    "max": 0.2776,
    "align": "center",
    "color": "#161514",
    "weight": 600,
    "prefix": "التاريخ: "
   }
  }
 },
 "L5": {
  "src": "/assets/cert/L5.webp",
  "ink": "#161514",
  "gold": "#96743a",
  "native": true,
  "fields": {
   "lesson": {
    "x": 0.5,
    "y": 0.4282,
    "size": 0.0255,
    "max": 0.1424,
    "align": "center",
    "color": "#36260e",
    "weight": 800,
    "wrap": {
     "lines": 2,
     "size": 0.0127,
     "y": [
      0.4069,
      0.4267
     ],
     "max": 0.13,
     "use_when": "single-line size < wrap.size",
     "note": "smaller than the single-line max (0.1424): the ribbon tapers at two lines"
    }
   },
   "unit": {
    "x": 0.5,
    "y": 0.3449,
    "size": 0.022,
    "max": 0.1615,
    "align": "center",
    "color": "#84683a",
    "weight": 600
   },
   "name": {
    "x": 0.5,
    "y": 0.6204,
    "size": 0.0382,
    "max": 0.3529,
    "align": "center",
    "color": "#1c3032",
    "weight": 800
   },
   "sentence": {
    "x": 0.5,
    "y": 0.6794,
    "size": 0.0231,
    "max": 0.3262,
    "align": "center",
    "color": "#2c2922",
    "weight": 600
   },
   "grade": {
    "x": 0.5,
    "y": 0.713,
    "size": 0.0208,
    "max": 0.3776,
    "align": "center",
    "color": "#3e3a34",
    "weight": 600
   },
   "score": {
    "x": 0.5009,
    "y": 0.8252,
    "size": 0.0301,
    "max": 0.0421,
    "align": "center",
    "color": "#4a320e",
    "weight": 800,
    "bare": true
   },
   "date": {
    "x": 0.3073,
    "y": 0.8495,
    "size": 0.0255,
    "max": 0.2601,
    "align": "center",
    "color": "#161514",
    "weight": 600,
    "prefix": "التاريخ: "
   }
  }
 },
 "L6": {
  "src": "/assets/cert/L6.webp",
  "ink": "#161514",
  "gold": "#96743a",
  "native": true,
  "fields": {
   "lesson": {
    "x": 0.5,
    "y": 0.4132,
    "size": 0.0208,
    "max": 0.1076,
    "align": "center",
    "color": "#463010",
    "weight": 600,
    "wrap": {
     "lines": 2,
     "size": 0.0131,
     "y": [
      0.4068,
      0.4267
     ],
     "max": 0.1076,
     "use_when": "single-line size < wrap.size"
    }
   },
   "unit": {
    "x": 0.5,
    "y": 0.4907,
    "size": 0.0208,
    "max": 0.262,
    "align": "center",
    "color": "#96743a",
    "weight": 600
   },
   "name": {
    "x": 0.5,
    "y": 0.6308,
    "size": 0.0394,
    "max": 0.3432,
    "align": "center",
    "color": "#182c26",
    "weight": 600
   },
   "sentence": {
    "x": 0.5,
    "y": 0.7176,
    "size": 0.0266,
    "max": 0.4671,
    "align": "center",
    "color": "#282824",
    "weight": 600
   },
   "grade": {
    "x": 0.5,
    "y": 0.7454,
    "size": 0.0197,
    "max": 0.7352,
    "align": "center",
    "color": "#464642",
    "weight": 600
   },
   "score": {
    "x": 0.5078,
    "y": 0.8519,
    "size": 0.0301,
    "max": 0.0391,
    "align": "center",
    "color": "#462c0c",
    "weight": 600,
    "bare": true
   },
   "date": {
    "x": 0.2491,
    "y": 0.853,
    "size": 0.0255,
    "max": 0.1684,
    "align": "center",
    "color": "#161514",
    "weight": 600,
    "prefix": "التاريخ: "
   }
  }
 },
 "L7": {
  "src": "/assets/cert/L7.webp",
  "ink": "#161514",
  "gold": "#96743a",
  "native": true,
  "fields": {
   "lesson": {
    "x": 0.5,
    "y": 0.3819,
    "size": 0.022,
    "max": 0.1876,
    "align": "center",
    "color": "#5c401a",
    "weight": 600
   },
   "unit": {
    "x": 0.5,
    "y": 0.4514,
    "size": 0.0208,
    "max": 0.2455,
    "align": "center",
    "color": "#96743a",
    "weight": 600
   },
   "name": {
    "x": 0.5,
    "y": 0.6134,
    "size": 0.0394,
    "max": 0.3634,
    "align": "center",
    "color": "#3e2812",
    "weight": 600
   },
   "sentence": {
    "x": 0.5,
    "y": 0.6817,
    "size": 0.0231,
    "max": 0.3799,
    "align": "center",
    "color": "#3c3228",
    "weight": 600
   },
   "grade": {
    "x": 0.5,
    "y": 0.7234,
    "size": 0.0185,
    "max": 0.4029,
    "align": "center",
    "color": "#50463a",
    "weight": 600
   },
   "score": {
    "x": 0.5061,
    "y": 0.8565,
    "size": 0.0301,
    "max": 0.0513,
    "align": "center",
    "color": "#50320e",
    "weight": 600,
    "bare": true
   },
   "date": {
    "x": 0.2426,
    "y": 0.853,
    "size": 0.0255,
    "max": 0.2551,
    "align": "center",
    "color": "#161514",
    "weight": 600,
    "prefix": "التاريخ: "
   }
  }
 },
 "L8": {
  "src": "/assets/cert/L8.webp",
  "ink": "#161514",
  "gold": "#96743a",
  "native": true,
  "fields": {
   "lesson": {
    "x": 0.4991,
    "y": 0.3623,
    "size": 0.0243,
    "max": 0.1259,
    "align": "center",
    "color": "#785a28",
    "weight": 600,
    "wrap": {
     "lines": 2,
     "size": 0.0163,
     "y": [
      0.3348,
      0.3595
     ],
     "max": 0.1259,
     "use_when": "single-line size < wrap.size"
    }
   },
   "unit": {
    "x": 0.5,
    "y": 0.4259,
    "size": 0.0208,
    "max": 0.3074,
    "align": "center",
    "color": "#1e5a50",
    "weight": 600
   },
   "name": {
    "x": 0.5,
    "y": 0.6076,
    "size": 0.0394,
    "max": 0.44,
    "align": "center",
    "color": "#10423c",
    "weight": 600
   },
   "sentence": {
    "x": 0.5,
    "y": 0.6829,
    "size": 0.0255,
    "max": 0.4662,
    "align": "center",
    "color": "#283230",
    "weight": 600
   },
   "grade": {
    "x": 0.5,
    "y": 0.7199,
    "size": 0.022,
    "max": 0.8068,
    "align": "center",
    "color": "#46504c",
    "weight": 600
   },
   "score": {
    "x": 0.4991,
    "y": 0.8275,
    "size": 0.0301,
    "max": 0.0391,
    "align": "center",
    "color": "#5a3c14",
    "weight": 600,
    "bare": true
   },
   "date": {
    "x": 0.224,
    "y": 0.8819,
    "size": 0.0255,
    "max": 0.2601,
    "align": "center",
    "color": "#161514",
    "weight": 600,
    "prefix": "التاريخ: "
   }
  }
 },
 "L9": {
  "src": "/assets/cert/L9.webp",
  "ink": "#161514",
  "gold": "#96743a",
  "native": true,
  "fields": {
   "lesson": {
    "x": 0.4948,
    "y": 0.3877,
    "size": 0.0301,
    "max": 0.1752,
    "align": "center",
    "color": "#5c401a",
    "weight": 600,
    "wrap": {
     "lines": 2,
     "size": 0.018,
     "y": [
      0.3747,
      0.4021
     ],
     "max": 0.16,
     "use_when": "single-line size < wrap.size",
     "note": "smaller than the single-line max (0.1752): the plaque narrows at two lines"
    }
   },
   "unit": {
    "x": 0.5,
    "y": 0.4664,
    "size": 0.0208,
    "max": 0.3033,
    "align": "center",
    "color": "#96743a",
    "weight": 600
   },
   "name": {
    "x": 0.5,
    "y": 0.6076,
    "size": 0.0394,
    "max": 0.2836,
    "align": "center",
    "color": "#501a24",
    "weight": 600
   },
   "sentence": {
    "x": 0.5,
    "y": 0.6771,
    "size": 0.0255,
    "max": 0.4011,
    "align": "center",
    "color": "#3c322c",
    "weight": 600
   },
   "grade": {
    "x": 0.5,
    "y": 0.7118,
    "size": 0.0185,
    "max": 0.7843,
    "align": "center",
    "color": "#5a4e44",
    "weight": 600
   },
   "score": {
    "x": 0.4991,
    "y": 0.7905,
    "size": 0.0278,
    "max": 0.1939,
    "align": "center",
    "color": "#f8eed6",
    "weight": 600,
    "prefix": "الدرجة: "
   },
   "date": {
    "x": 0.2222,
    "y": 0.8738,
    "size": 0.0255,
    "max": 0.2165,
    "align": "center",
    "color": "#161514",
    "weight": 600,
    "prefix": "التاريخ: "
   }
  }
 }
};

  registerDesigns(LESSON_DESIGNS);

  return { render: render, renderClassic: renderClassic, renderUnit: renderUnit, renderDesignBg: renderDesignBg,
    registerDesigns: registerDesigns, overflow: OVERFLOW, designs: DS, theme: theme, num: num, today: today };

})();
