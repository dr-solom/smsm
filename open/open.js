/* SMSM open version: static home page, no accounts, no backend, no admin. */
(function () {
  var SUBJECTS = [
    ['accounting', '١', 'أصول المحاسبة المالية', 'القيد المزدوج، دفتر اليومية، ميزان المراجعة والقوائم المالية.'],
    ['management', '٢', 'مبادئ الإدارة', 'التخطيط والتنظيم والتوجيه والرقابة وقرارات المديرين.'],
    ['microeconomics', '٣', 'مبادئ الاقتصاد الجزئي', 'الطلب والعرض، المرونة، سلوك المستهلك وتكاليف الإنتاج.'],
    ['business-math', '٤', 'رياضيات الأعمال', 'المعادلات والنسب والفوايد والدوال والتمثيل البياني.'],
    ['computer-applications', '٥', 'تطبيقات الحاسب', 'أساسيات الحاسب والبرامج المكتبية والجداول.'],
    ['org-behavior', '٦', 'السلوك التنظيمي', 'الدافعية والجماعات والقيادة والثقافة التنظيمية.'],
    ['legal', '٧', 'المبادئ القانونية', 'قواعد القانون وأركان الحق والعقود والمسؤولية.']
  ];

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) { if (k === 'text') n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { n.appendChild(c); });
    return n;
  }

  function build() {
    var old = document.getElementById('smsm-open-home');
    if (old) old.remove();
    var sk = document.getElementById('smsm-skel');
    if (sk) sk.remove();
    document.documentElement.classList.remove('smsm-pre');
    var wrap = el('div', { id: 'smsm-open-home', class: 'smx', style: 'max-width:900px;margin:0 auto;padding:24px 16px 60px;font-family:inherit;color:#2a2118;background:#fbf6e6;min-height:100vh;box-sizing:border-box' });

    wrap.appendChild(el('div', { style: 'text-align:center;margin:8px 0 6px' }, [
      el('span', { text: 'كلية التجارة', style: 'display:inline-block;border:2px solid #c4321f;color:#c4321f;border-radius:6px;padding:4px 10px;font-weight:800;font-size:13px;transform:rotate(-3deg)' })
    ]));
    wrap.appendChild(el('h1', { text: 'أهلاً بيك في أستاذ SMSM', style: 'text-align:center;font-size:30px;margin:14px 0 6px;color:#1f6b4f;font-weight:900' }));
    wrap.appendChild(el('p', { text: 'جامعة دمياط · كلية التجارة · الفرقة الأولى', style: 'text-align:center;color:#6b6357;margin:0 0 6px;font-size:14px' }));
    wrap.appendChild(el('p', { text: 'نسخة مفتوحة: الشرح والامتحانات بس، من غير تسجيل ولا حساب.', style: 'text-align:center;color:#6b6357;margin:0 0 26px;font-size:13px' }));

    SUBJECTS.forEach(function (s) {
      var card = el('div', { style: 'background:#fffdf4;border:2px solid #e6dcc2;border-radius:14px;padding:16px 18px;margin:0 0 14px;box-shadow:0 2px 0 #e6dcc2' });
      var head = el('div', { style: 'display:flex;align-items:center;gap:10px;margin-bottom:6px' }, [
        el('span', { text: s[1], style: 'display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;background:#1f6b4f;color:#fff;font-weight:800;font-size:14px' }),
        el('b', { text: s[2], style: 'font-size:19px;color:#1f6b4f' })
      ]);
      card.appendChild(head);
      card.appendChild(el('p', { text: s[3], style: 'margin:0 0 12px;color:#5a5348;font-size:14px;line-height:1.7' }));
      card.appendChild(el('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' }, [
        el('a', { href: './' + s[0] + '/study/', text: 'افتح موقع الشرح التفاعلي ←', style: 'display:inline-block;background:#1f6b4f;color:#fff;text-decoration:none;font-weight:800;font-size:14px;padding:10px 16px;border-radius:10px' }),
        el('a', { href: './' + s[0] + '/exams/', text: 'امتحانات المادة ←', style: 'display:inline-block;background:#f4edd9;color:#1f6b4f;text-decoration:none;font-weight:800;font-size:14px;padding:10px 16px;border-radius:10px;border:2px solid #1f6b4f' })
      ]));
      wrap.appendChild(card);
    });

    wrap.appendChild(el('p', { text: 'التقدّم في الامتحانات بيتحفظ على جهازك بس.', style: 'text-align:center;color:#8a8172;font-size:12px;margin-top:22px' }));
    document.body.innerHTML = '';
    document.body.appendChild(wrap);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
