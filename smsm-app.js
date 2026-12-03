(function () {
  'use strict';
  var CFG = { url: 'https://ipjdzvnoomdbfkyxtett.supabase.co', key: 'sb_publishable_HqOFfUdy4wr365F_5CKNuQ_ZSU-akn-', admin_hint: 'dreslamwesam@gmail.com' };
  var SCRIPT = document.currentScript;
  var BASE = SCRIPT ? SCRIPT.src.replace(/smsm-app\.js.*$/, '') : '/smsm/';
  var SUBJECTS = { accounting: 'أصول المحاسبة المالية', management: 'مبادئ الإدارة', microeconomics: 'مبادئ الاقتصاد الجزئي', 'business-math': 'رياضيات الأعمال', 'computer-applications': 'تطبيقات الحاسب', 'org-behavior': 'السلوك التنظيمي', legal: 'المبادئ القانونية' };
  var path = location.pathname;
  var seg = path.replace(/^.*?\/smsm\//, '').replace(/^\//, '').split('/');
  var folder = SUBJECTS[seg[0]] ? seg[0] : '';
  var isExam = folder && seg[1] === 'exams';
  var pageEl = document.getElementById('smsm-page');
  var PAGE = pageEl ? pageEl.getAttribute('data-page') : (folder ? (isExam ? 'exams' : 'study') : 'home');

  function $(s, r) { return (r || document).querySelector(s); }
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) { if (k === 'class') e.className = attrs[k]; else if (k === 'text') e.textContent = attrs[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]); else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }

  function askPassword(title, opts) {
    return new Promise(function (resolve) {
      var inp = el('input', { type: (opts && opts.text) ? 'text' : 'password', autocomplete: 'current-password', placeholder: 'كلمة السر', style: 'direction:ltr;text-align:left;width:100%;box-sizing:border-box' });
      var ok = el('button', { class: 'sm-btn small', text: 'تأكيد' }), no = el('button', { class: 'sm-btn light small', text: 'إلغاء' });
      var box = el('div', { class: 'smx', style: 'background:var(--card,#fff);color:inherit;border-radius:14px;padding:18px;max-width:340px;width:90%;box-shadow:0 10px 40px rgba(0,0,0,.3)' }, [el('b', { text: title || 'ادخل كلمة سر الحساب' }), el('div', { style: 'margin:10px 0' }, [inp]), el('div', { style: 'display:flex;gap:8px' }, [ok, no])]);
      var ov = el('div', { class: 'smx', style: 'position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:99999' }, [box]);
      function done(v) { ov.remove(); resolve(v); }
      ok.onclick = function () { done(inp.value || null); }; no.onclick = function () { done(null); };
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') done(inp.value || null); });
      document.body.appendChild(ov); inp.focus();
    });
  }
  function phoneEl(u) {
    if (!u.phone) return null;
    var can = ME && ME.perms && ME.perms.can_view_phone;
    var t = el('small', { text: '📱 ' + u.phone, style: 'direction:ltr' });
    if (!can) { t.textContent = '📱 ••••••••••• (مخفي)'; return t; }
    var b = el('button', { class: 'sm-mini-btn', text: 'إظهار', style: 'margin-inline-start:8px' });
    b.addEventListener('click', function (ev) {
      ev.stopPropagation();
      askPassword('ادخل كلمة سر الأدمن لإظهار الرقم').then(function (pw) {
        if (!pw) return;
        sb.rpc('admin_reveal_phone', { p_uid: u.id, p_password: pw }).then(function (x) {
          if (x.error) { toast('مش مسموح'); return; }
          if (!x.data || !x.data.ok) { toast(x.data && x.data.reason === 'locked' ? 'محاولات كتير، استنى ١٠ دقايق' : 'كلمة السر غلط'); return; }
          t.firstChild.nodeValue = '📱 ' + (x.data.phone || '—'); b.style.display = 'none';
          setTimeout(function () { t.firstChild.nodeValue = '📱 ••••••••••• (مخفي)'; b.style.display = ''; }, 30000);
        });
      });
    });
    t.appendChild(b); return t;
  }

  function askConfirm(msg, danger) {
    return new Promise(function (resolve) {
      var box = el('div', { class: 'smx', style: 'background:var(--card,#fff);color:inherit;border-radius:14px;padding:18px;max-width:360px;width:92%;box-shadow:0 10px 40px rgba(0,0,0,.3)' });
      box.appendChild(el('div', { text: msg, style: 'white-space:pre-line;font-weight:700;line-height:1.9' }));
      var ok = el('button', { class: 'sm-btn small' + (danger ? ' red' : ''), text: 'موافق' });
      var no = el('button', { class: 'sm-btn light small', text: 'إلغاء' });
      box.appendChild(el('div', { style: 'display:flex;gap:8px;margin-top:14px' }, [ok, no]));
      var ov = el('div', { class: 'smx', style: 'position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:99999' }, [box]);
      function done(v) { ov.remove(); resolve(v); }
      ok.addEventListener('click', function () { done(true); });
      no.addEventListener('click', function () { done(false); });
      ov.addEventListener('click', function (e) { if (e.target === ov) done(false); });
      document.body.appendChild(ov);
    });
  }
  function toast(t) { var d = el('div', { class: 'smx sm-toast', text: t }); document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2600); }

  if (!window.supabase) {   /* app lib blocked/failed: keep the page hidden, offer a reload instead of exposing content */
    console.warn('smsm: lib missing');
    var nf = el('div', { id: 'smsm-gate', class: 'smx' });
    var nfc = el('div', { class: 'sm-card' });
    nfc.appendChild(el('div', { class: 'sm-stamp', text: 'كلية التجارة' }));
    nfc.appendChild(el('h1', { text: 'الصفحة ما اتحمّلتش كاملة' }));
    nfc.appendChild(el('p', { class: 'sm-muted', text: 'جزء من الموقع ماوصلش، غالبًا بسبب النت أو حاجب إعلانات. حدّث الصفحة وانت على نت كويس.' }));
    nfc.appendChild(el('button', { class: 'sm-btn block', text: 'حدّث الصفحة', onclick: function () { location.reload(); } }));
    nf.appendChild(nfc); document.body.appendChild(nf);
    return;
  }
  var sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'smsm-auth' } });
  var ME = null; // {id,name,avatar_url,admin}
  window.__smsmApi = { sb: sb, cfg: CFG, base: BASE, subjects: SUBJECTS, me: function () { return ME; } };

  function errAr(e) {
    var m = ((e && (e.message || e.error_description)) || '').toLowerCase();
    if (m.indexOf('invalid login') >= 0) return 'الإيميل أو الباسورد غلط.';
    if (m.indexOf('already') >= 0 || m.indexOf('registered') >= 0) return 'الإيميل ده مسجّل قبل كده. ادخل بيه من تبويب «دخول».';
    if (m.indexOf('password') >= 0 && (m.indexOf('least') >= 0 || m.indexOf('weak') >= 0 || m.indexOf('short') >= 0)) return 'الباسورد لازم يكون ٦ حروف أو أرقام على الأقل.';
    if (m.indexOf('valid email') >= 0 || m.indexOf('invalid email') >= 0 || m.indexOf('unable to validate') >= 0) return 'اكتب إيميل صحيح.';
    if (m.indexOf('rate') >= 0 || m.indexOf('too many') >= 0 || m.indexOf('seconds') >= 0) return 'محاولات كتير. استنى دقيقة وجرب تاني.';
    if (m.indexOf('fetch') >= 0 || m.indexOf('network') >= 0) return 'مفيش نت. اتأكد من الاتصال وجرب تاني.';
    return 'حصلت مشكلة. جرب تاني.';
  }

  /* ---------- photo helpers ---------- */
  function resizePhoto(file) {
    return new Promise(function (res, rej) {
      var img = new Image(); var u = URL.createObjectURL(file);
      img.onload = function () {
        var S = 256, c = document.createElement('canvas'); c.width = S; c.height = S;
        var w = img.naturalWidth, h = img.naturalHeight, m = Math.min(w, h);
        c.getContext('2d').drawImage(img, (w - m) / 2, (h - m) / 2, m, m, 0, 0, S, S);
        URL.revokeObjectURL(u);
        c.toBlob(function (b) { b ? res(b) : rej(new Error('photo')); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(u); rej(new Error('photo')); };
      img.src = u;
    });
  }
  function resizeImage(file, maxW) {
    return new Promise(function (res, rej) {
      var img = new Image(); var u = URL.createObjectURL(file);
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight, sc = Math.min(1, maxW / w);
        var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u);
        c.toBlob(function (b) { b ? res(b) : rej(new Error('img')); }, 'image/jpeg', 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(u); rej(new Error('img')); };
      img.src = u;
    });
  }
  function uploadAvatar(uid, blob) {
    return sb.storage.from('avatars').upload(uid + '/avatar.jpg', blob, { upsert: true, contentType: 'image/jpeg', cacheControl: '3600' }).then(function (r) {
      if (r.error) throw r.error;
      return sb.storage.from('avatars').getPublicUrl(uid + '/avatar.jpg').data.publicUrl + '?v=' + Date.now();
    });
  }
  function avaEl(me, cls, role) {
    var rr = role || (me && me.admin ? 'admin' : me && me.mod ? 'mod' : 'user');
    var a = el('span', { class: 'sm-ava ' + (cls || '') + ' fr-' + rr });
    if (me && me.avatar_url) a.style.backgroundImage = 'url("' + me.avatar_url + '")'; else a.textContent = ((me && me.name) || '؟').trim().charAt(0) || '؟';
    return a;
  }

  /* ---------- gate (signup / login) ---------- */
  function showGate() {
    document.documentElement.classList.add('smsm-lock');
    var gate = el('div', { id: 'smsm-gate', class: 'smx' });
    var mode = (location.hash === '#join' || location.hash === '#signup') ? 'signup' : (location.hash === '#reset' ? 'reset' : 'login'), photoBlob = null, watchTimer = null;
    function cleanEmail(v) { return (v || '').trim().toLowerCase().replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g, '').replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); }); }
    var card = el('div', { class: 'sm-card' });
    gate.appendChild(card); document.body.appendChild(gate);
    function render() {
      card.innerHTML = '';
      card.appendChild(el('div', { class: 'sm-stamp', text: 'كلية التجارة' }));
      var h = el('h1'); h.appendChild(document.createTextNode('أهلاً بيك في ')); h.appendChild(el('span', { text: 'أستاذ SMSM' })); card.appendChild(h);
      card.appendChild(el('p', { class: 'sm-muted', text: mode === 'login' ? 'ادخل بحسابك وكمّل من حيث وقفت.' : (mode === 'signup' ? 'اعمل حساب مرة واحدة بس، وبعدها الموبايل بيفتكرك ويدخّلك لوحده.' : 'استرجاع الباسورد: اكتب إيميلك وابعت الطلب للأدمن.') }));
      var tabs = el('div', { class: 'sm-tabs' }, [
        el('button', { type: 'button', class: 'sm-tab' + (mode === 'login' ? ' on' : ''), text: 'دخول', onclick: function () { mode = 'login'; render(); } }),
        el('button', { type: 'button', class: 'sm-tab' + (mode === 'signup' ? ' on' : ''), text: 'حساب جديد', onclick: function () { mode = 'signup'; render(); } })]);
      card.appendChild(tabs);
      if (mode === 'reset') {
        if (watchTimer) { clearInterval(watchTimer); watchTimer = null; }
        card.appendChild(el('p', { class: 'sm-muted', text: 'اكتب الجيميل اللي سجّلت بيه وابعت الطلب. متقفلش الصفحة: أول ما الأدمن يوافق هنكمّلك من هنا على طول.' }));
        var rform = el('form', { novalidate: 'novalidate' });
        rform.appendChild(el('label', { text: 'الإيميل' }));
        var remail = el('input', { type: 'email', autocomplete: 'email', inputmode: 'email', placeholder: 'name@example.com' }); rform.appendChild(remail);
        var rerr = el('div', { class: 'sm-err', style: 'display:none' }); rform.appendChild(rerr);
        var rok = el('div', { style: 'display:none;background:#e8f1ec;border:2px solid #1f6b4f;border-radius:8px;padding:10px 12px;font-weight:800;margin-top:10px' }); rform.appendChild(rok);
        var rbtn = el('button', { type: 'submit', class: 'sm-btn block', text: 'ابعت الطلب للأدمن' }); rform.appendChild(rbtn);
        var tpInput = null, tpErr = null, tpBtn = null;
        var showApproved = function (em) {
          rform.innerHTML = ''; tpErr = null;
          rform.appendChild(el('div', { style: 'background:#e8f1ec;border:2px solid #1f6b4f;border-radius:8px;padding:10px 12px;font-weight:800', text: 'الأدمن وافق على طلبك ✅' }));
          rform.appendChild(el('p', { class: 'sm-muted', text: 'اكتب الباسورد المؤقتة اللي الأدمن هيديهالك، وهتدخل تعيّن باسورد جديدة على طول.' }));
          tpInput = el('input', { type: 'password', autocomplete: 'current-password', placeholder: 'الباسورد المؤقتة', style: 'direction:ltr;text-align:left' }); rform.appendChild(tpInput);
          tpErr = el('div', { class: 'sm-err', style: 'display:none' }); rform.appendChild(tpErr);
          tpBtn = el('button', { type: 'submit', class: 'sm-btn block', text: 'دخول واستكمال' }); rform.appendChild(tpBtn);
          tpInput.focus();
        };
        rform.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var em = cleanEmail(remail.value);
          if (tpInput) {
            tpErr.style.display = 'none'; tpBtn.disabled = true;
            sb.auth.signInWithPassword({ email: em, password: tpInput.value || '' }).then(function (r2) {
              tpBtn.disabled = false;
              if (r2.error) { tpErr.textContent = 'الباسورد المؤقتة غلط. اتأكد منها مع الأدمن.'; tpErr.style.display = 'block'; return; }
              toast('تمام ✅ كمّل تعيين الباسورد'); setTimeout(function () { location.reload(); }, 400);
            });
            return;
          }
          rerr.style.display = 'none'; rok.style.display = 'none';
          if (!em || em.indexOf('@') < 1) { rerr.textContent = 'اكتب إيميل صحيح.'; rerr.style.display = 'block'; return; }
          rbtn.disabled = true; rbtn.textContent = 'ثواني...';
          sb.rpc('request_password_reset', { p_email: em }).then(function (x) {
            rbtn.disabled = false; rbtn.textContent = 'ابعت الطلب للأدمن';
            if (x.error || !x.data) { rerr.textContent = 'حصلت مشكلة. جرب تاني.'; rerr.style.display = 'block'; return; }
            if (x.data.registered !== true) { rerr.textContent = 'الإيميل ده مش مسجل عندنا. لو ماعملتش حساب لسه، اختار "حساب جديد" من فوق.'; rerr.style.display = 'block'; return; }
            if (x.data.status === 'banned') { rerr.textContent = 'مش ممكن استعادة الباسورد للحساب ده.'; rerr.style.display = 'block'; return; }
            if (x.data.status === 'approved') { showApproved(em); return; }
            rok.textContent = x.data.status === 'pending'
              ? 'طلبك واصل للأدمن بالفعل ⏳ متقفلش الصفحة، أول ما يوافق هنكمّلك هنا على طول.'
              : 'الإيميل مسجل ✅ وطلبك وصل للأدمن. متقفلش الصفحة، أول ما يوافق هنكمّلك هنا على طول.';
            rok.style.display = 'block';
            if (watchTimer) clearInterval(watchTimer);
            watchTimer = setInterval(function () {
              sb.rpc('pw_reset_status', { p_email: em }).then(function (st) {
                var s2 = st && st.data && st.data.status;
                if (s2 === 'approved') { clearInterval(watchTimer); watchTimer = null; showApproved(em); }
                else if (s2 === 'rejected') { clearInterval(watchTimer); watchTimer = null; rok.style.display = 'none'; rerr.textContent = 'الأدمن رفض الطلب ده. لو محتاج الاستعادة كلم الأدمن وابعت طلب تاني.'; rerr.style.display = 'block'; }
              });
            }, 5000);
          });
        });
        card.appendChild(rform);
        return;
      }
      var form = el('form', { novalidate: 'novalidate' });
      var name, file, prev;
      if (mode === 'signup') {
        form.appendChild(el('label', { text: 'اسمك' }));
        name = el('input', { type: 'text', maxlength: '60', autocomplete: 'name', placeholder: 'الاسم بالكامل' }); form.appendChild(name);
        form.appendChild(el('label', { text: 'صورتك الشخصية (اختياري)' }));
        prev = el('span', { class: 'sm-ava', text: '📷' });
        file = el('input', { type: 'file', accept: 'image/*', style: 'display:none' });
        file.addEventListener('change', function () {
          var f = file.files && file.files[0]; if (!f) return;
          resizePhoto(f).then(function (b) { photoBlob = b; prev.textContent = ''; prev.style.backgroundImage = 'url("' + URL.createObjectURL(b) + '")'; }).catch(function () { showErr('الصورة دي مش شغالة. جرب صورة تانية.'); });
        });
        form.appendChild(el('div', { class: 'sm-photo' }, [prev, el('button', { type: 'button', class: 'sm-btn light small', text: 'اختار صورة', onclick: function () { file.click(); } }), file]));
        if (photoBlob) { prev.textContent = ''; prev.style.backgroundImage = 'url("' + URL.createObjectURL(photoBlob) + '")'; }
      }
      form.appendChild(el('label', { text: 'الإيميل' }));
      var email = el('input', { type: 'email', autocomplete: 'email', inputmode: 'email', placeholder: 'name@example.com' }); form.appendChild(email);
      var phone = null;
      if (mode === 'signup') {
        form.appendChild(el('label', { text: 'رقم الموبايل' }));
        phone = el('input', { type: 'tel', autocomplete: 'tel', inputmode: 'numeric', placeholder: '01012345678', style: 'direction:ltr;text-align:left' }); form.appendChild(phone);
      }
      form.appendChild(el('label', { text: 'الباسورد' }));
      var pass = el('input', { type: 'password', autocomplete: mode === 'login' ? 'current-password' : 'new-password', placeholder: '٦ حروف أو أرقام على الأقل' }); form.appendChild(pass);
      var err = el('div', { class: 'sm-err', style: 'display:none' }); form.appendChild(err);
      var btn = el('button', { type: 'submit', class: 'sm-btn block', text: mode === 'login' ? 'دخول' : 'إنشاء الحساب' }); form.appendChild(btn);
      function showErr(t) { err.textContent = t; err.style.display = 'block'; }
      form.addEventListener('submit', function (ev) {
        ev.preventDefault(); err.style.display = 'none';
        var em = cleanEmail(email.value), pw = pass.value;
        if (!em || em.indexOf('@') < 1) return showErr('اكتب إيميل صحيح.');
        if (mode === 'signup' && !/@gmail\.com$/.test(em)) return showErr('التسجيل بإيميل جيميل بس: لازم ينتهي بـ @gmail.com بالحروف الإنجليزية. لو كاتبه صح، امسحه واكتبه تاني بإيدك من غير مسافات.');
        if (pw.length < 6) return showErr('الباسورد لازم يكون ٦ حروف أو أرقام على الأقل.');
        var ph = phone ? phone.value.replace(/[\s-]/g, '') : '';
        if (mode === 'signup') { var nm = name.value.trim(); if (nm.length < 5 || nm.split(/\s+/).filter(Boolean).length < 2) return showErr('اكتب اسمك بالكامل: الاسم الأول واسم العائلة.'); if (!/^01[0125][0-9]{8}$/.test(ph)) return showErr('اكتب رقم موبايل مصري صحيح: 11 رقم يبدأ بـ 010 أو 011 أو 012 أو 015.'); }
        btn.disabled = true; btn.textContent = 'ثواني...';
        var p;
        if (mode === 'login') p = sb.auth.signInWithPassword({ email: em, password: pw });
        else p = sb.auth.signUp({ email: em, password: pw, options: { data: { name: name.value.trim().slice(0, 60) } } });
        p.then(function (r) {
          if (r.error) throw r.error;
          if (!r.data.session) throw new Error('نفتح الحساب من اللينك');
          if (mode === 'signup') {
            var uid = r.data.user.id;
            return sb.from('profiles').update({ name: name.value.trim().slice(0, 60), phone: ph }).eq('id', uid).then(function () {
              if (!photoBlob) return;
              return uploadAvatar(uid, photoBlob).then(function (url) {
                return sb.from('profiles').update({ avatar_url: url }).eq('id', uid);
              }).catch(function () { /* photo can be redone later */ });
            });
          }
        }).then(function () { try { sessionStorage.removeItem('smsm-me'); } catch (e) {} location.reload(); })
          .catch(function (e) { btn.disabled = false; btn.textContent = mode === 'login' ? 'دخول' : 'إنشاء الحساب'; showErr(errAr(e)); });
      });
      card.appendChild(form);
      if (mode === 'login') card.appendChild(el('button', { type: 'button', class: 'sm-btn light small', style: 'display:block;margin:12px auto 0;background:none;border:none;box-shadow:none;color:var(--green);text-decoration:underline;font-weight:800', text: 'نسيت الباسورد؟', onclick: function () { mode = 'reset'; render(); } }));
    }
    render();
  }

  function clearMeCache() {
    try { localStorage.removeItem('smsm-me'); } catch (e) {}
    try { sessionStorage.removeItem('smsm-me'); } catch (e) {}
  }

  function showPending() {
    document.documentElement.classList.add('smsm-lock');
    var gate = el('div', { id: 'smsm-gate', class: 'smx' });
    var card = el('div', { class: 'sm-card' });
    card.appendChild(el('div', { class: 'sm-stamp', text: 'كلية التجارة' }));
    card.appendChild(el('h1', { text: 'حسابك تحت المراجعة ⏳' }));
    card.appendChild(el('p', { class: 'sm-muted', text: 'بيانات التسجيل (الاسم والإيميل ورقم الموبايل) بتتراجع. أول ما يتقبل حسابك، الموقع هيترستر ويفتح معاك على طول من غير ما تعمل حاجة.' }));
    card.appendChild(el('button', { class: 'sm-btn block', text: 'تحقق تاني', onclick: function () { clearMeCache(); location.reload(); } }));
    card.appendChild(el('button', { class: 'sm-btn light block', text: 'تسجيل خروج', onclick: logout }));
    gate.appendChild(card); document.body.appendChild(gate);
    /* poll so an approval resets the student's site automatically, without them reloading */
    var tries = 0;
    var pt = setInterval(function () {
      if (!document.getElementById('smsm-gate') || ++tries > 240) { clearInterval(pt); return; }
      sb.auth.getSession().then(function (r) {
        var s = r.data && r.data.session;
        if (!s) { clearInterval(pt); return; }
        sb.from('profiles').select('approved,banned').eq('id', s.user.id).maybeSingle().then(function (x) {
          var p = x.data;
          if (p && p.approved === true) {
            clearInterval(pt);
            clearMeCache();
            location.reload();
          }
        });
      });
    }, 15000);
  }

  function showBanned() {
    document.documentElement.classList.add('smsm-lock');
    var gate = el('div', { id: 'smsm-gate', class: 'smx' });
    var card = el('div', { class: 'sm-card' });
    card.appendChild(el('div', { class: 'sm-stamp', text: 'كلية التجارة' }));
    card.appendChild(el('h1', { text: 'حسابك موقوف ⛔' }));
    card.appendChild(el('p', { class: 'sm-muted', text: 'الحساب ده متوقف عن استخدام الموقع حاليًا.' }));
    card.appendChild(el('button', { class: 'sm-btn light block', text: 'تسجيل خروج', onclick: logout }));
    gate.appendChild(card); document.body.appendChild(gate);
  }


  /* ---------- forced password reset ---------- */
  function showResetGate() {
    var old = document.getElementById('smsm-gate'); if (old) old.remove();
    var gate = el('div', { id: 'smsm-gate', class: 'smx' });
    var card = el('div', { class: 'sm-card' });
    card.appendChild(el('div', { class: 'sm-stamp', text: 'كلية التجارة' }));
    card.appendChild(el('h1', { text: 'لازم تعيّن باسورد جديدة 🔒' }));
    card.appendChild(el('p', { class: 'sm-muted', text: 'الأدمن طلب إعادة تعيين كلمة السر لحسابك. اكتب باسورد جديدة (٦ حروف أو أرقام على الأقل) عشان تكمّل استخدام الموقع.' }));
    var p1 = el('input', { type: 'password', placeholder: 'الباسورد الجديدة', autocomplete: 'new-password', style: 'direction:ltr;text-align:left' });
    var p2 = el('input', { type: 'password', placeholder: 'تأكيد الباسورد الجديدة', autocomplete: 'new-password', style: 'direction:ltr;text-align:left' });
    var err = el('div', { class: 'sm-err', style: 'display:none' });
    var btn = el('button', { class: 'sm-btn block', text: 'حفظ الباسورد الجديدة' });
    btn.addEventListener('click', function () {
      var a = p1.value || '', b = p2.value || '';
      if (a.length < 6) { err.textContent = 'الباسورد لازم تكون ٦ حروف أو أرقام على الأقل.'; err.style.display = 'block'; return; }
      if (a !== b) { err.textContent = 'الباسوردين مش متطابقين.'; err.style.display = 'block'; return; }
      btn.disabled = true; err.style.display = 'none';
      sb.auth.updateUser({ password: a }).then(function (r) {
        if (r.error) { btn.disabled = false; err.textContent = errAr(r.error); err.style.display = 'block'; return; }
        sb.rpc('clear_my_pw_reset').then(function () { try { localStorage.removeItem('smsm-me'); sessionStorage.removeItem('smsm-me'); } catch (e) {} toast('اتغيّرت الباسورد ✅'); setTimeout(function () { location.reload(); }, 400); });
      });
    });
    card.appendChild(p1); card.appendChild(p2); card.appendChild(err);
    card.appendChild(btn);
    card.appendChild(el('div', { style: 'margin-top:10px' }, [el('button', { class: 'sm-btn light block', text: 'تسجيل خروج', onclick: logout })]));
    gate.appendChild(card); document.body.appendChild(gate);
  }

  /* ---------- profile / menu ---------- */
  function loadMe(session) {
    var cached = null; try { cached = JSON.parse(localStorage.getItem('smsm-me') || 'null'); } catch (e) {}
    if (cached && cached.id === session.user.id) ME = cached;
    var fresh = false; try { fresh = sessionStorage.getItem('smsm-me') === '1'; } catch (e) {}
    if (ME && ME.must_reset) fresh = false;   /* a cached reset flag must always be re-checked live */
    if (ME && fresh) return Promise.resolve(ME);
    return Promise.all([
      sb.from('profiles').select('id,name,avatar_url,phone,approved,banned,must_reset_password').eq('id', session.user.id).maybeSingle(),
      sb.rpc('my_role'),
      sb.rpc('my_perms')
    ]).then(function (r) {
      var p = r[0].data || { id: session.user.id, name: '', avatar_url: null };
      if (r[0].error && !ME) throw r[0].error;
      if (r[0].error && ME) { if (isAuthErr(r[0].error)) throw r[0].error; return ME; }   /* offline: keep the saved profile, never downgrade it */
      ME = { id: session.user.id, name: p.name, avatar_url: p.avatar_url, phone: p.phone || null, approved: p.approved === true, banned: p.banned === true, must_reset: p.must_reset_password === true, admin: r[1].data === 'admin', mod: r[1].data === 'mod', staff: r[1].data === 'admin' || r[1].data === 'mod', perms: (r[2] && r[2].data) || { can_view_phone: false, can_ban: false } };
      try { localStorage.setItem('smsm-me', JSON.stringify(ME)); sessionStorage.setItem('smsm-me', '1'); } catch (e) {}
      sb.rpc('touch_me').then(function () {}, function () {});
      return ME;
    });
  }
  function logout() { flush(); sb.auth.signOut().then(function () { try { localStorage.removeItem('smsm-me'); sessionStorage.removeItem('smsm-me'); } catch (e) {} location.href = BASE; }); }

  function editProfile() {
    var blob = null;
    var ov = el('div', { class: 'smx sm-overlay' }); var card = el('div', { class: 'sm-card' }); ov.appendChild(card);
    card.appendChild(el('h2', { text: 'بياناتي' }));
    var name = el('input', { type: 'text', maxlength: '60', value: ME.name || '' });
    var prev = avaEl(ME); var file = el('input', { type: 'file', accept: 'image/*', style: 'display:none' });
    file.addEventListener('change', function () { var f = file.files[0]; if (!f) return; resizePhoto(f).then(function (b) { blob = b; prev.textContent = ''; prev.style.backgroundImage = 'url("' + URL.createObjectURL(b) + '")'; }); });
    card.appendChild(el('label', { text: 'الاسم' })); card.appendChild(name);
    card.appendChild(el('label', { text: 'رقم الموبايل' }));
    var phoneIn = el('input', { type: 'tel', inputmode: 'numeric', value: ME.phone || '', placeholder: '01012345678', style: 'direction:ltr;text-align:left' }); card.appendChild(phoneIn);
    card.appendChild(el('label', { text: 'الصورة' }));
    card.appendChild(el('div', { class: 'sm-photo' }, [prev, el('button', { type: 'button', class: 'sm-btn light small', text: 'غيّر الصورة', onclick: function () { file.click(); } }), file]));
    var err = el('div', { class: 'sm-err', style: 'display:none', text: 'حصلت مشكلة. جرب تاني.' }); card.appendChild(err);
    var save = el('button', { class: 'sm-btn', text: 'حفظ', onclick: function () {
      if (!name.value.trim()) return;
      var ph2 = phoneIn.value.replace(/[\s-]/g, '');
      if (ph2 && !/^01[0125][0-9]{8}$/.test(ph2)) { err.textContent = 'اكتب رقم موبايل مصري صحيح: 11 رقم يبدأ بـ 010 أو 011 أو 012 أو 015.'; err.style.display = 'block'; return; }
      save.disabled = true;
      var step = blob ? uploadAvatar(ME.id, blob) : Promise.resolve(ME.avatar_url);
      step.then(function (url) { return sb.from('profiles').update({ name: name.value.trim().slice(0, 60), avatar_url: url, phone: ph2 || null }).eq('id', ME.id).then(function (r) { if (r.error) throw r.error; ME.name = name.value.trim(); ME.avatar_url = url; ME.phone = ph2 || null; localStorage.setItem('smsm-me', JSON.stringify(ME)); ov.remove(); drawFab(); toast('تم الحفظ'); }); })
        .catch(function () { save.disabled = false; err.style.display = 'block'; });
    } });
    card.appendChild(el('div', { style: 'display:flex;gap:10px;margin-top:16px' }, [save, el('button', { class: 'sm-btn light', text: 'إلغاء', onclick: function () { ov.remove(); } })]));
    document.body.appendChild(ov);
  }
  var fab, menu;
  function drawFab() {
    if (fab) fab.remove(); if (menu) { menu.remove(); menu = null; }
    fab = el('button', { class: 'smx sm-fab', type: 'button', 'aria-label': 'حسابي' }, [avaEl(ME, 'xs'), el('span', { class: 'n', text: ME.name || 'حسابي' })]);
    fab.addEventListener('click', function (e) {
      e.stopPropagation();
      if (menu) { menu.remove(); menu = null; return; }
      menu = el('div', { class: 'smx sm-menu' }, [
        el('a', { href: BASE, text: '🏠 الرئيسية' }),
        el('a', { href: BASE + 'forum/', text: '📢 منتدى محاسبين' }),
        el('a', { href: BASE + 'mistakes/', text: '⚠️ خد بالك يا محاسب هتقع فيها' }),
        ME.staff ? el('a', { href: BASE + 'admin/', text: ME.admin ? '🛠 لوحة الأدمن' : '🛠 لوحة المشرف' }) : null,
        pushSupported() ? el('button', { type: 'button', class: 'sm-pushbtn', text: '🔔 فعّل الإشعارات', onclick: function () { menu.remove(); menu = null; enablePush(); } }) : null,
        el('hr'),
        el('button', { type: 'button', text: '✏️ بياناتي وصورتي', onclick: function () { menu.remove(); menu = null; editProfile(); } }),
        el('button', { type: 'button', text: '🚪 تسجيل خروج', onclick: logout })]);
      document.body.appendChild(menu);
    });
    document.addEventListener('click', function () { if (menu) { menu.remove(); menu = null; } });
    document.body.appendChild(fab);
  }
  var APK_URL = BASE + 'app/SMSM.apk';
  function apkBtn() {
    var a = el('a', { class: 'sm-btn', href: APK_URL, download: 'SMSM.apk', 'aria-label': 'تحميل تطبيق SMSM للأندرويد' });
    a.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" style="flex:0 0 18px"><rect x="6.2" y="2.2" width="11.6" height="19.6" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 7.6v5.6m0 0-2.5-2.5M12 13.2l2.5-2.5M9.4 18.2h5.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg><span>حمّل التطبيق</span>';
    return a;
  }
  function homeRow() {
    var hero = $('.wl-hero'); if (!hero) return;
    var row = el('div', { class: 'smx sm-home-row' }, [
      apkBtn(),
      el('a', { class: 'sm-btn', href: BASE + 'forum/', text: '📢 منتدى محاسبين' }),
      el('a', { class: 'sm-btn red', href: BASE + 'mistakes/', text: '⚠️ خد بالك يا محاسب هتقع فيها' }),
      ME.staff ? el('a', { class: 'sm-btn light', href: BASE + 'admin/', text: ME.admin ? '🛠 لوحة الأدمن' : '🛠 لوحة المشرف' }) : null]);
    hero.parentNode.insertBefore(row, hero.nextSibling);
  }

  /* ---------- answer tracker (exams pages) ---------- */
  var Q = []; try { Q = JSON.parse(localStorage.getItem('smsm-q') || '[]'); } catch (e) {}
  var flushing = false;
  function saveQ() { try { localStorage.setItem('smsm-q', JSON.stringify(Q.slice(-300))); } catch (e) {} }
  function flush() {
    if (flushing || !Q.length) return; flushing = true;
    var batch = Q.slice(0, 50);
    sb.rpc('log_answers', { items: batch }).then(function (r) {
      flushing = false;
      if (!r.error) { Q.splice(0, batch.length); saveQ(); if (Q.length) setTimeout(flush, 300); }
      else { setTimeout(flush, 15000); }
    }, function () { flushing = false; });
  }
  function hash(s) { var h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); }
  function norm(s) { return s.replace(/[\u064B-\u065F\u0640]/g, '').replace(/\s+/g, ' ').trim(); }
  var RX_OPT = /(^|[-_])(opt|option|choice|ans|answer|tf)([-_]|$)/i;
  var RX_BAD = /(^|-)(bad|wrong|incorrect|no|miss)$/i;
  var RX_OK = /(^|-)(ok|right|correct|good|yes)$/i;
  var RX_PICK = /(^|-)(chosen|picked|selected|mine|mine|yours|your|sel)$/i;
  function tokens(e) { return (typeof e.className === 'string' ? e.className : '').split(/\s+/).filter(Boolean); }
  var SKIP = /^(السابق|التالي|تلميح|إنهاء|خريطة|← |الرئيسية|النتيجة|سؤال \d|س \d|ص \d|صح$|غلط$|خطأ$|✓|✕|درجتك|الدرجة)/;
  var BLOCK = { DIV:1, P:1, UL:1, OL:1, LI:1, SECTION:1, ARTICLE:1, H1:1, H2:1, H3:1, H4:1, TABLE:1, HEADER:1, FOOTER:1, MAIN:1 };
  function isLeaf(e) { for (var c = e.firstElementChild; c; c = c.nextElementSibling) if (BLOCK[c.tagName] || c.tagName === 'BUTTON') return false; return true; }
  function leafTexts(a, opts, after) {
    var g = after ? opts[opts.length - 1] : opts[0];
    var out = [], all = a.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) {
      var e = all[i], tg = e.tagName;
      if (tg === 'STYLE' || tg === 'SCRIPT' || tg === 'BUTTON' || e.closest('svg,button,.acct,style,script,nav,.smx')) continue;
      if (e.contains(g) || opts.some(function (o) { return o === e || o.contains(e) || e.contains(o); })) continue;
      if (!isLeaf(e)) continue;
      var pos = g.compareDocumentPosition(e);
      if (after ? !(pos & 4) : !(pos & 2)) continue;
      var t = norm(e.textContent);
      if (t.length >= 2 && !/^(السابق|التالي|تلميح|إنهاء)/.test(t)) out.push(t);
    }
    return out;
  }
  var RX_VW = /^(✕|✗|✖|❌)|^إجابة\s*(غلط|خاطئة|خطأ|غير صحيحة)/;
  var RX_VR = /^(✓|✔)|^إجابة\s*صح/;
  function describe(opts, groupsArr) {
    var g = opts[0].parentElement;
    var a = g, stem = '', top = null;
    for (var i = 0; a && i < 7; i++, a = a.parentElement) {
      var ls = leafTexts(a, opts, false).filter(function (x) { return x.length >= 12 && !SKIP.test(x); });
      if (ls.length) { stem = ls.sort(function (x, y) { return y.length - x.length; })[0]; top = a; break; }
    }
    if (!stem) return null;
    // card: widest ancestor that holds only this group
    var card = g;
    while (card.parentElement && card.parentElement !== document.body && !groupsArr.some(function (o) { return o !== g && card.parentElement.contains(o); })) card = card.parentElement;
    var after = leafTexts(card, opts, true);
    var verdict = null;
    for (var j = 0; j < after.length && j < 12; j++) { if (RX_VW.test(after[j])) { verdict = 'w'; break; } if (RX_VR.test(after[j])) { verdict = 'r'; break; } }
    var ex = after.filter(function (x) { return x.length >= 12 && !SKIP.test(x) && !/^(درجتك|الدرجة)/.test(x); }).filter(function (x, i2, ar) { return ar.indexOf(x) === i2; }).slice(0, 3).join(' · ').slice(0, 700);
    var label = null; var lab = document.querySelector('[class*="bar-mid"] b, .bme-chip.is-green, h1');
    if (lab) label = norm(lab.textContent).slice(0, 120);
    return { q: stem.slice(0, 1400), x: ex || null, e: label, verdict: verdict };
  }
  var seen = {}, lastClick = 0, lastOpt = null;
  function scan() {
    if (Date.now() - lastClick > 20000) return;
    var subject = SUBJECTS[folder];
    var cands = [].slice.call(document.querySelectorAll('button, [role=button], label, li, div, span'));
    cands = cands.filter(function (c) { return !c.closest('.smx, .acct') && !/^إجابة\s*(صح|غلط|خاطئة|خطأ)/.test(norm(c.textContent)) && tokens(c).some(function (t) { return RX_OPT.test(t); }); });
    var set = new Set(cands);
    var hasKid = new Set(); cands.forEach(function (c) { for (var p = c.parentElement; p; p = p.parentElement) if (set.has(p)) hasKid.add(p); });
    cands = cands.filter(function (c) { if (hasKid.has(c)) return false; for (var p = c.parentElement; p; p = p.parentElement) if (set.has(p) && !hasKid.has(p)) return false; return true; });
    var groups = new Map();
    cands.forEach(function (c) { if (!c.parentElement) return; var arr = groups.get(c.parentElement) || []; arr.push(c); groups.set(c.parentElement, arr); });
    var garr = []; groups.forEach(function (o, g) { if (o.length >= 2) garr.push(g); });
    var out = [];
    garr.forEach(function (g) {
      var opts = groups.get(g), bad = false, ok = false, pick = false;
      opts.forEach(function (o) { var tk = tokens(o); if (tk.some(function (t) { return RX_BAD.test(t); })) bad = true; if (tk.some(function (t) { return RX_OK.test(t); })) ok = true; if (tk.some(function (t) { return RX_PICK.test(t); })) pick = true; });
      var okMine = opts.some(function (o) { return o === lastOpt && tokens(o).some(function (t) { return RX_OK.test(t); }); });
      var d = describe(opts, garr); if (!d) return;
      var st = null;
      if (bad) st = 'w'; else if ((ok && pick) || okMine) st = 'r'; else if (d.verdict) st = d.verdict;
      if (!st) return;
      var h = hash(folder + '|' + norm(d.q));
      if (seen[h] === st) return; seen[h] = st;
      out.push({ h: h, s: subject, e: d.e, q: d.q, x: d.x, c: st === 'r' });
    });
    [].slice.call(document.querySelectorAll('.ex-q.is-right, .ex-q.is-wrong')).forEach(function (el) {
      var qe = el.querySelector('.ex-q-text'); if (!qe || !el.querySelector('.is-pick, .is-on, [aria-pressed=true]')) return;
      var q = norm(qe.textContent), st = el.classList.contains('is-right') ? 'r' : 'w';
      var h = hash(folder + '|' + q); if (seen[h] === st) return; seen[h] = st;
      var xe = el.querySelector('.ex-answer'), lab = document.querySelector('h1, .ex-title');
      out.push({ h: h, s: subject, e: lab ? norm(lab.textContent).slice(0, 120) : null, q: q.slice(0, 1400), x: xe ? norm(xe.textContent).slice(0, 700) : null, c: st === 'r' });
    });
    [].slice.call(document.querySelectorAll('.exm-q')).forEach(function (el) {
      var mk = el.querySelector('.exm-mark'), qe = el.querySelector('.exm-text');
      if (!mk || !qe || !el.querySelector('[aria-pressed=true]')) return;
      var st = mk.classList.contains('ok') ? 'r' : 'w';
      var q = norm(qe.textContent), h = hash(folder + '|' + q); if (seen[h] === st) return; seen[h] = st;
      var xe = el.querySelector('.exm-exp');
      out.push({ h: h, s: subject, e: null, q: q.slice(0, 1400), x: xe ? norm(xe.textContent).slice(0, 700) : null, c: st === 'r' });
    });
    if (out.length) { Q = Q.concat(out); saveQ(); clearTimeout(scan.t); scan.t = setTimeout(flush, 1200); }
  }
  function startTracker() {
    document.addEventListener('click', function (ev) { lastClick = Date.now(); var t = ev.target; while (t && t !== document.body) { if (tokens(t).some(function (x) { return RX_OPT.test(x); })) { lastOpt = t; break; } t = t.parentElement; } setTimeout(scan, 450); }, true);
    var root = document.getElementById('root') || document.body, t;
    new MutationObserver(function () { clearTimeout(t); t = setTimeout(scan, 300); }).observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
    window.addEventListener('pagehide', flush);
    flush();
  }
  window.__smsm = { scan: scan, describe: describe, leafTexts: leafTexts, getQ: function () { return Q; } };

  /* ---------- standalone pages ---------- */
  function pageShell(title, stampText, kids) {
    document.body.classList.add('sm-page');
    var root = el('div', { class: 'smx sm-wrap' });
    root.appendChild(el('div', { class: 'sm-top' }, [el('div', null, [el('div', { class: 'sm-stamp', text: stampText }), el('h1', { text: title })]), el('a', { class: 'sm-btn light small', href: BASE, text: '🏠 الرئيسية' })]));
    (kids || []).forEach(function (k) { root.appendChild(k); });
    pageEl.innerHTML = ''; pageEl.appendChild(root); return root;
  }
  function fmtDate(s) { try { return new Date(s).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } }
  function ago(s) { var m = Math.max(0, (Date.now() - new Date(s).getTime()) / 60000); if (m < 2) return 'دلوقتي'; if (m < 60) return 'من ' + Math.round(m) + ' دقيقة'; if (m < 1440) return 'من ' + Math.round(m / 60) + ' ساعة'; return 'من ' + Math.round(m / 1440) + ' يوم'; }

  function forumPage() {
    var root = pageShell('منتدى محاسبين', 'أخبار الكلية والمنهج', []);
    root.appendChild(el('p', { class: 'sm-muted', text: 'هنا بتلاقي أخبار الكلية وكل جديد في المنهج. الأدمن والمشرفين بينزّلوا، وإنت بتقرا وتتفاعل وتعلّق.' }));
    var composer = el('div'), list = el('div'), more = el('div', { style: 'text-align:center;margin-top:16px' });
    root.appendChild(composer); root.appendChild(list); root.appendChild(more);
    var PAGE_N = 15, offset = 0, GLOBAL_OPEN = true;
    var RXS = {}, AUTHS = {};
    var RXDEF = [{ k: 'like', e: '👍', t: 'لايك' }, { k: 'laugh', e: '😂', t: 'ضحك' }, { k: 'heart', e: '❤️', t: 'قلب' }, { k: 'sad', e: '😢', t: 'حزن' }];
    function loadProfiles(ids) {
      ids = ids.filter(function (x, i, a) { return x && !AUTHS[x] && a.indexOf(x) === i; });
      if (!ids.length) return Promise.resolve();
      return sb.rpc('public_profiles', { ids: ids }).then(function (r) { (r.data || []).forEach(function (p) { AUTHS[p.id] = p; }); });
    }
    function loadReactions(ids) {
      if (!ids.length) return Promise.resolve();
      return sb.from('reactions').select('post_id,user_id,reaction').in('post_id', ids).then(function (r) {
        if (r.error) return;
        ids.forEach(function (id) { RXS[id] = { like: 0, laugh: 0, heart: 0, sad: 0, mine: null }; });
        (r.data || []).forEach(function (x) {
          var o = RXS[x.post_id]; if (!o || !(x.reaction in o)) return;
          o[x.reaction]++; if (x.user_id === ME.id) o.mine = x.reaction;
        });
      });
    }
    function reactionsBar(p) {
      var bar = el('div', { class: 'sm-rx' });
      function draw() {
        var rx = RXS[p.id] || { like: 0, laugh: 0, heart: 0, sad: 0, mine: null };
        bar.innerHTML = '';
        RXDEF.forEach(function (d) {
          bar.appendChild(el('button', { type: 'button', class: rx.mine === d.k ? 'on' : '', title: d.t, onclick: function () { react(d.k); } }, [d.e, el('span', { class: 'n', text: String(rx[d.k]) })]));
        });
      }
      function react(k) {
        var rx = RXS[p.id] = RXS[p.id] || { like: 0, laugh: 0, heart: 0, sad: 0, mine: null };
        var old = rx.mine, q;
        if (old === k) { rx[k] = Math.max(0, rx[k] - 1); rx.mine = null; q = sb.from('reactions').delete().eq('post_id', p.id).eq('user_id', ME.id); }
        else { if (old) rx[old] = Math.max(0, rx[old] - 1); rx[k]++; rx.mine = k; q = sb.from('reactions').upsert({ post_id: p.id, user_id: ME.id, reaction: k }); }
        draw();
        q.then(function (r) { if (r.error) { toast('ماقدرتش أسجل تفاعلك'); loadReactions([p.id]).then(draw); } });
      }
      draw();
      return bar;
    }
    function zoom(src) {
      var z = el('div', { class: 'smx sm-zoom', onclick: function () { z.remove(); } }, [el('img', { src: src, alt: '' })]);
      document.body.appendChild(z);
    }
    function commentsBox(p) {
      var box = el('div', { class: 'sm-cm' }), lst = el('div');
      box.appendChild(lst);
      function commentInput(ph, max, label) {
        var inp = el('input', { type: 'text', maxlength: String(max), placeholder: ph });
        var btn = el('button', { class: 'sm-btn small', text: label, onclick: function () {
          var v = inp.value.trim(); if (!v) return;
          btn.disabled = true;
          sb.from('comments').insert({ post_id: p.id, user_id: ME.id, body: v }).then(function (r) {
            btn.disabled = false;
            if (r.error) { toast('التعليق اترفض. ممنوع الروابط والأكواد، وفيه حد لعدد التعليقات في الدقيقة، وممكن تكون مقفولة أو عليك منع.'); return; }
            inp.value = ''; draw();
          });
        } });
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') btn.click(); });
        return el('div', { style: 'display:flex;gap:8px;margin-top:8px' }, [inp, btn]);
      }
      function draw() {
        sb.from('comments').select('id,user_id,body,created_at').eq('post_id', p.id).order('created_at', { ascending: true }).limit(200).then(function (r) {
          if (r.error) return;
          var rows = r.data || [];
          loadProfiles(rows.map(function (c) { return c.user_id; })).then(function () {
            lst.innerHTML = '';
            if (!rows.length) lst.appendChild(el('p', { class: 'sm-muted', style: 'margin:6px 0', text: 'مفيش تعليقات لسه.' }));
            rows.forEach(function (c) {
              var pr = AUTHS[c.user_id] || { name: '', role: 'user' };
              var staffC = pr.role === 'admin' || pr.role === 'mod';
              var kids = [avaEl({ name: pr.name, avatar_url: pr.avatar_url }, 'xs', pr.role),
                el('div', { style: 'flex:1;min-width:0' }, [
                  el('div', { class: 'sm-cmt-meta' }, [el('b', { text: pr.name || 'طالب' }), staffC ? el('span', { class: 'sm-chip g', text: pr.role === 'admin' ? 'الأدمن' : 'مشرف' }) : null, el('small', { class: 'sm-muted', text: '· ' + ago(c.created_at) })]),
                  el('div', { style: 'word-break:break-word', text: c.body })])];
              if (ME.staff || c.user_id === ME.id) kids.push(el('button', { class: 'sm-mini-btn', text: 'حذف', onclick: function () { askConfirm('تحذف التعليق ده؟', true).then(function (ok) { if (ok) sb.from('comments').delete().eq('id', c.id).then(draw); }); } }));
              if (c.user_id !== ME.id) kids.push(el('button', { class: 'sm-mini-btn', text: 'إبلاغ', onclick: function () {
                sb.from('comment_reports').insert({ comment_id: c.id, user_id: ME.id }).then(function (x) {
                  if (x.error) { toast(x.error.code === '23505' ? 'بلغت عن التعليق ده قبل كده' : 'ماقدرتش أبعت البلاغ'); return; }
                  toast('وصل البلاغ للإدارة');
                });
              } }));
              lst.appendChild(el('div', { class: 'sm-cmt' }, kids));
            });
          });
        });
      }
      draw();
      if (ME.staff) box.appendChild(commentInput('اكتب رد...', 2000, 'رد'));
      else if (!GLOBAL_OPEN || !p.comments_open) box.appendChild(el('p', { class: 'sm-muted', style: 'margin:8px 0 0', text: 'التعليقات مقفولة على المنشور ده.' }));
      else box.appendChild(commentInput('اكتب تعليقك...', 500, 'علّق'));
      return box;
    }
    function card(p) {
      var kids = [el('div', { class: 'meta' }, [p.pinned ? el('span', { class: 'sm-chip r', text: '📌 مثبّت' }) : null, el('span', { class: 'sm-chip' + (p.kind === 'syllabus' ? ' g' : ''), text: ({ college: 'أخبار الكلية', syllabus: 'المنهج', chat: '💬 دردشة' })[p.kind] || 'أخبار الكلية' }), el('span', { text: fmtDate(p.created_at) })])];
      var au = AUTHS[p.author];
      if (au) kids.push(el('div', { class: 'sm-author' }, [avaEl({ name: au.name, avatar_url: au.avatar_url }, 'xs', au.role), el('b', { text: au.name || 'الإدارة' }), au.role === 'admin' ? el('span', { class: 'sm-chip g', text: 'الأدمن' }) : au.role === 'mod' ? el('span', { class: 'sm-chip g', text: 'مشرف' }) : null]));
      kids.push(el('h3', { text: p.title }), el('div', { class: 'body', text: p.body }));
      if (p.image_url) kids.push(el('div', { class: 'sm-post-img', onclick: function () { zoom(p.image_url); } }, [el('img', { src: p.image_url, alt: '', loading: 'lazy' })]));
      kids.push(reactionsBar(p));
      if (ME.staff) kids.push(el('div', { style: 'margin-top:10px;display:flex;gap:8px;flex-wrap:wrap' }, [
        el('button', { class: 'sm-btn light small', text: p.pinned ? 'إلغاء التثبيت' : 'تثبيت', onclick: function () { sb.from('posts').update({ pinned: !p.pinned }).eq('id', p.id).then(function () { reload(); }); } }),
        el('button', { class: 'sm-btn light small', text: p.comments_open ? 'قفل التعليقات' : 'فتح التعليقات', onclick: function () { sb.from('posts').update({ comments_open: !p.comments_open }).eq('id', p.id).then(function () { reload(); }); } }),
        el('button', { class: 'sm-btn red small', text: 'حذف', onclick: function () { askConfirm('تحذف المنشور ده؟', true).then(function (ok) { if (ok) sb.from('posts').delete().eq('id', p.id).then(function () { reload(); }); }); } })]));
      kids.push(commentsBox(p));
      return el('article', { class: 'sm-post' + (p.pinned ? ' pinned' : '') }, kids);
    }
    function load(reset) {
      if (reset) { offset = 0; list.innerHTML = ''; }
      return sb.from('posts').select('id,kind,title,body,pinned,created_at,image_url,comments_open,author').order('pinned', { ascending: false }).order('created_at', { ascending: false }).range(offset, offset + PAGE_N - 1).then(function (r) {
        if (r.error) { list.appendChild(el('p', { class: 'sm-empty', text: 'مش قادر أحمّل المنشورات. جرب تاني.' })); return; }
        var ids = r.data.map(function (p) { return p.id; }), auIds = r.data.map(function (p) { return p.author; });
        Promise.all([loadReactions(ids), loadProfiles(auIds)]).then(function () {
          r.data.forEach(function (p) { list.appendChild(card(p)); });
          offset += r.data.length; more.innerHTML = '';
          if (!list.children.length) list.appendChild(el('p', { class: 'sm-empty', text: 'مفيش منشورات لسه. أول ما الأدمن ينزّل خبر هتلاقيه هنا.' }));
          if (r.data.length === PAGE_N) more.appendChild(el('button', { class: 'sm-btn light', text: 'المزيد', onclick: function () { load(false); } }));
        });
      });
    }
    function reload() { load(true); }
    if (ME.staff) {
      var title = el('input', { type: 'text', maxlength: '200', placeholder: 'العنوان' }), body = el('textarea', { maxlength: '8000', placeholder: 'اكتب الخبر هنا...' });
      var kind = el('select', null, [el('option', { value: 'college', text: 'أخبار الكلية' }), el('option', { value: 'syllabus', text: 'المنهج' }), el('option', { value: 'chat', text: 'دردشة' })]);
      var pin = el('input', { type: 'checkbox' }); var err = el('div', { class: 'sm-err', style: 'display:none' });
      var imgBlob = null;
      var imgPrev = el('div', { class: 'sm-img-prev', style: 'display:none' });
      var imgBtn = el('button', { type: 'button', class: 'sm-btn light small', text: '📷 أضِف صورة' });
      var imgRm = el('button', { type: 'button', class: 'sm-btn red small', text: 'شيل الصورة', style: 'display:none' });
      var file = el('input', { type: 'file', accept: 'image/*', style: 'display:none' });
      file.addEventListener('change', function () {
        var f = file.files && file.files[0]; if (!f) return;
        resizeImage(f, 1280).then(function (b) {
          imgBlob = b; imgPrev.innerHTML = ''; imgPrev.appendChild(el('img', { src: URL.createObjectURL(b), alt: '' })); imgPrev.style.display = 'block'; imgRm.style.display = ''; imgBtn.textContent = '📷 غيّر الصورة';
        }).catch(function () { toast('الصورة دي مش شغالة. جرب صورة تانية.'); });
      });
      imgBtn.addEventListener('click', function () { file.click(); });
      imgRm.addEventListener('click', function () { imgBlob = null; imgPrev.style.display = 'none'; imgPrev.innerHTML = ''; imgRm.style.display = 'none'; imgBtn.textContent = '📷 أضِف صورة'; file.value = ''; });
      var go = el('button', { class: 'sm-btn', text: 'نشر', onclick: function () {
        if (!title.value.trim() || !body.value.trim()) { err.textContent = 'اكتب العنوان والخبر.'; err.style.display = 'block'; return; }
        go.disabled = true; err.style.display = 'none';
        var up = imgBlob ? sb.storage.from('forum-images').upload(ME.id + '/' + Date.now() + '.jpg', imgBlob, { contentType: 'image/jpeg', cacheControl: '3600' }).then(function (u) {
          if (u.error) throw u.error;
          return sb.storage.from('forum-images').getPublicUrl(u.data.path).data.publicUrl;
        }) : Promise.resolve(null);
        up.then(function (url) {
          return sb.from('posts').insert({ title: title.value.trim(), body: body.value.trim(), kind: kind.value, pinned: pin.checked, author: ME.id, image_url: url });
        }).then(function (r) {
          go.disabled = false;
          if (r.error) { err.textContent = 'ماقدرتش أنشر. جرب تاني.'; err.style.display = 'block'; return; }
          title.value = ''; body.value = ''; pin.checked = false; imgRm.click(); toast('اتنشر'); reload();
        }, function () { go.disabled = false; err.textContent = 'الصورة ما اترفعتش. جرب تاني.'; err.style.display = 'block'; });
      } });
      composer.appendChild(el('div', { class: 'sm-post' }, [el('h2', { text: 'منشور جديد (للأدمن والمشرفين)' }), el('label', { text: 'العنوان' }), title, el('label', { text: 'النوع' }), kind, el('label', { text: 'الخبر' }), body, el('label', { text: 'صورة (اختياري)' }), el('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap' }, [imgBtn, imgRm]), imgPrev, file, el('label', { style: 'display:flex;gap:8px;align-items:center' }, [pin, 'تثبيت فوق']), err, el('div', { style: 'margin-top:12px' }, [go])]));
    }
    sb.from('settings').select('value').eq('key', 'comments_open').maybeSingle().then(function (r) { if (r.data) GLOBAL_OPEN = r.data.value === 'true'; reload(); });
  }

  function mistakesPage() {
    var root = pageShell('خد بالك يا محاسب هتقع فيها', 'أخطاؤك', []);
    root.appendChild(el('p', { class: 'sm-muted', text: 'كل سؤال غلطت فيه في الامتحانات بيتسجل هنا. ذاكره وارجع جاوبه صح، وبيتشال لوحده.' }));
    var chips = el('div', { class: 'sm-chips' }), list = el('div'); root.appendChild(chips); root.appendChild(list);
    var rows = [], cur = '';
    function draw() {
      chips.innerHTML = ''; list.innerHTML = '';
      var subs = {}; rows.forEach(function (r) { subs[r.subject] = (subs[r.subject] || 0) + 1; });
      chips.appendChild(el('button', { class: cur === '' ? 'on' : '', text: 'الكل (' + rows.length + ')', onclick: function () { cur = ''; draw(); } }));
      Object.keys(subs).forEach(function (s) { chips.appendChild(el('button', { class: cur === s ? 'on' : '', text: s + ' (' + subs[s] + ')', onclick: function () { cur = s; draw(); } })); });
      var shown = rows.filter(function (r) { return !cur || r.subject === cur; });
      if (!shown.length) list.appendChild(el('p', { class: 'sm-empty', text: rows.length ? 'مفيش أخطاء في المادة دي.' : 'مفيش أخطاء متسجلة. كمّل حل امتحانات وأي سؤال تغلط فيه هيظهر هنا.' }));
      shown.forEach(function (r) {
        list.appendChild(el('article', { class: 'sm-post' }, [
          el('div', { class: 'meta' }, [el('span', { class: 'sm-chip g', text: r.subject }), r.chapter_label ? el('span', { class: 'sm-chip b', text: r.chapter_label }) : null, r.exam_label ? el('span', { text: r.exam_label }) : null, el('span', { class: 'sm-chip r', text: 'غلطت فيها ' + r.wrong_times + ' مرة' }), el('span', { text: ago(r.last_at) })]),
          el('div', { class: 'sm-q', text: r.q_text }), r.explanation ? el('div', { class: 'sm-ex', text: r.explanation }) : null,
          el('div', { style: 'margin-top:8px' }, [el('button', { class: 'sm-btn light small', text: 'فهمتها، شيلها', onclick: function () { sb.from('qlog').delete().eq('user_id', ME.id).eq('qhash', r.qhash).then(function () { rows = rows.filter(function (x) { return x !== r; }); draw(); }); } })])]));
      });
    }
    /* per-chapter level report, built from every answer stored in qlog (right_times / wrong_times) */
    var repBox = el('section', { class: 'sm-post' });
    root.insertBefore(repBox, chips);
    var REP = null, CH = {};
    function drawReport() {
      repBox.innerHTML = '';
      repBox.appendChild(el('h2', { text: 'مستواك في كل فصل' }));
      if (!REP) { repBox.appendChild(el('p', { class: 'sm-muted', text: 'ثواني وأحسبلك...' })); return; }
      var subs = {};
      REP.forEach(function (r) { if (cxExcluded(r.subject, r.chapter, r.chapter_label)) return; var k = r.subject + '\u0001' + r.chapter; var o = subs[k] || (subs[k] = { subject: r.subject, chapter: r.chapter, label: r.chapter_label, right: 0, wrong: 0, qs: 0 }); o.right += r.right_times || 0; o.wrong += r.wrong_times || 0; o.qs += 1; });
      var rows = Object.keys(subs).map(function (k) { return subs[k]; });
      if (!rows.length) { repBox.appendChild(el('p', { class: 'sm-empty', text: 'لسه ما حليتش أسئلة. حل أي امتحان وهيظهرلك هنا مستواك في كل فصل بالنسبة المئوية.' })); return; }
      repBox.appendChild(el('p', { class: 'sm-muted', text: 'النسبة = إجاباتك الصح ÷ كل إجاباتك في الفصل. الحكم بيظهر بعد 10 إجابات على الأقل، وقبل كده هتلاقي "عدد الإجابات لسه قليل". الفصول اللي ما حليتش فيها أسئلة مش بتتحسب كصفر.' }));
      var bySub = {}; rows.forEach(function (r) { (bySub[r.subject] = bySub[r.subject] || []).push(r); });
      var strong = [], weak = [];
      Object.keys(bySub).forEach(function (sub) {
        repBox.appendChild(el('h3', { text: sub, style: 'margin:12px 0 6px' }));
        bySub[sub].sort(function (a, b) { return (parseInt(a.chapter, 10) || 0) - (parseInt(b.chapter, 10) || 0); }).forEach(function (r) {
          var n = r.right + r.wrong, pct = n ? Math.round(r.right * 100 / n) : 0, ok = n >= 10;
          var verdict = !ok ? 'عدد الإجابات لسه قليل (' + n + ')' : pct >= 80 ? '✓ ممتاز' : pct >= 60 ? 'كويس، محتاج مراجعة بسيطة' : '✗ محتاج تذاكر الفصل ده';
          if (ok && pct >= 80) strong.push(r.label || r.chapter); if (ok && pct < 60) weak.push(r.label || r.chapter);
          repBox.appendChild(el('div', { style: 'margin:6px 0' }, [
            el('div', { style: 'display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-weight:700' }, [el('span', { text: (r.label || ('فصل ' + r.chapter)) }), el('span', { text: r.right + ' صح من ' + n + ' إجابة (' + pct + '%)' })]),
            el('div', { style: 'height:10px;border:2px solid var(--ink);border-radius:999px;overflow:hidden;background:#fff;margin:4px 0' }, [el('div', { style: 'height:100%;width:' + pct + '%;background:' + (ok ? (pct >= 60 ? 'var(--green)' : 'var(--red)') : '#9a9a9a') })]),
            el('small', { text: verdict })]));
        });
      });
      var sum = [];
      if (strong.length) sum.push('إنت ممتاز في: ' + strong.join('، ') + '.');
      if (weak.length) sum.push('محتاج تذاكر وتهتم بـ: ' + weak.join('، ') + '.');
      if (!sum.length) sum.push('لسه مفيش فصل وصل لـ 10 إجابات عشان نحكم عليه بدقة. كمّل حل.');
      repBox.insertBefore(el('p', { style: 'font-weight:800;margin:6px 0', text: sum.join(' ') }), repBox.children[2] || null);
    }
    (function loadReport() {
      var acc = [], from = 0;
      (function page() {
        sb.from('qlog').select('subject,chapter,chapter_label,right_times,wrong_times').eq('user_id', ME.id).range(from, from + 999).then(function (r) {
          if (r.error) { REP = null; repBox.innerHTML = ''; repBox.appendChild(el('p', { class: 'sm-empty', text: 'مش قادر أحمّل مستواك. جرب تاني.' })); return; }
          acc = acc.concat(r.data || []);
          if ((r.data || []).length === 1000 && from < 9000) { from += 1000; page(); } else { REP = acc; drawReport(); }
        });
      })();
    })();
    var RAW = [];
    function keep(x) { return !cxExcluded(x.subject, x.chapter, x.chapter_label); }
    window.refreshMistakes = refreshMistakes;
    function refreshMistakes() { rows = RAW.filter(keep); draw(); if (REP) drawReport(); }
    sb.from('qlog').select('qhash,subject,exam_label,q_text,explanation,wrong_times,last_at,chapter,chapter_label').eq('user_id', ME.id).eq('correct', false).order('last_at', { ascending: false }).limit(200).then(function (r) {
      if (r.error) { list.appendChild(el('p', { class: 'sm-empty', text: 'مش قادر أحمّل الأخطاء. جرب تاني.' })); return; }
      RAW = (r.data || []); rows = RAW.filter(keep); draw();
    });
  }

  function adminPage() {
    var root = pageShell(ME.admin ? 'لوحة الأدمن' : 'لوحة المشرف', ME.admin ? 'للأدمن فقط' : 'للمشرفين', []);
    if (!ME.staff) { root.appendChild(el('p', { class: 'sm-empty', text: 'الصفحة دي للأدمن والمشرفين بس.' })); return; }
    var stats = el('div', { class: 'sm-stats' }), search = el('input', { type: 'search', placeholder: ME.admin ? 'ابحث بالاسم أو الإيميل أو الموبايل' : 'ابحث بالاسم أو الإيميل' }), list = el('div'), more = el('div', { style: 'text-align:center;margin-top:12px' }), top = el('div');
    var autoRefresh = [];
    if (ME.staff) {
      var pendBox = el('div');
      var pendH = el('h2', { text: 'طلبات التسجيل' });
      var pendCard = el('div', { class: 'sm-post' }, [pendH, pendBox]);
      if (!ME.admin) pendCard.insertBefore(el('p', { class: 'sm-muted', text: 'بتقدر تقبل أو ترفض الحسابات الجديدة اللي مستنية. الحسابات القديمة والأدمن مش من صلاحيتك.' }), pendBox);
      var pendSig = '';
      var loadPending = function () {
        if (!pendSig) { pendBox.innerHTML = ''; pendBox.textContent = 'ثواني...'; }
        sb.rpc('admin_pending_users').then(function (x) {
          if (x.error) { if (!pendSig) { pendBox.innerHTML = ''; pendBox.appendChild(el('p', { class: 'sm-empty', text: 'مش قادر أحمّل الطلبات.' })); } return; }
          var sig = JSON.stringify((x.data || []).map(function (u) { return [u.id, u.name, u.avatar_url, u.created_at, u.phone || '']; }));
          if (sig === pendSig) return;
          pendSig = sig;
          pendBox.innerHTML = '';
          pendH.textContent = 'طلبات التسجيل (' + x.data.length + ')';
          if (!x.data.length) { pendBox.appendChild(el('p', { class: 'sm-empty', text: 'مفيش طلبات جديدة.' })); return; }
          if (x.data.length > 1) {
            var all = el('button', { class: 'sm-btn light small', text: 'قبول الكل (' + x.data.length + ')', onclick: function () {
              askConfirm('تقبل كل الطلبات (' + x.data.length + ')؟').then(function (okA) {
              if (!okA) return;
              all.disabled = true; var i = 0;
              var next = function () { if (i >= x.data.length) { toast('تم قبول الكل'); loadPending(); return; } sb.rpc('admin_set_approved', { uid: x.data[i].id, on_: true }).then(function () { i++; next(); }); };
              next();
              });
            } });
            pendBox.appendChild(el('div', { style: 'margin-bottom:8px' }, [all]));
          }
          x.data.forEach(function (u) {
            pendBox.appendChild(el('div', { class: 'sm-urow', style: 'cursor:default' }, [
              avaEl({ name: u.name, avatar_url: u.avatar_url }, 'md', 'user'),
              el('div', { class: 'info' }, [el('b', { text: u.name || '(بدون اسم)' }), el('small', { text: u.email }), phoneEl(u) || el('small', { text: '📱 —' }), el('small', { text: 'سجّل ' + ago(u.created_at) })]),
              el('div', { style: 'display:flex;flex-direction:column;gap:6px' }, [
                el('button', { class: 'sm-btn small', text: 'قبول', onclick: function () { decide(u, true); } }),
                el('button', { class: 'sm-btn red small', text: 'رفض', onclick: function () { decide(u, false); } })])]));
          });
        });
      };
      var decide = function (u, ok) {
        if (!ok) {
          askConfirm('ترفض حساب ' + (u.name || '') + '؟ الحساب مش هيتمسح خالص — هيتحول لقائمة المرفوضين وتقدر تستعيده في أي وقت.', true).then(function (okR) {
            if (!okR) return;
            sb.rpc('admin_set_approved', { uid: u.id, on_: false }).then(function (r2) {
              if (r2.error) { toast('ماقدرتش أنفّذ'); return; }
              toast('اترفض — لسه محفوظ في المرفوضين'); loadPending(); if (typeof loadRejected === 'function') loadRejected();
            });
          });
          return;
        }
        sb.rpc('admin_set_approved', { uid: u.id, on_: true }).then(function (r2) {
          if (r2.error) { toast('ماقدرتش أنفّذ'); return; }
          toast('اتقبل الحساب'); loadPending();
        });
      };
      loadPending();
      autoRefresh.push(loadPending);
      root.appendChild(pendCard);
    }
    if (ME.admin) {
      var prH = el('h2', { text: 'طلبات استعادة الباسورد' });
      var prBox = el('div');
      var prCard = el('div', { class: 'sm-post' }, [prH, el('p', { class: 'sm-muted', text: 'دي طلبات طلاب نسيوا الباسورد. لو وافقت، هتحط باسورد مؤقتة تديها للطالب: يدخل بيها على صفحة الاستعادة نفسها والموقع هيطلب منه يعيّن باسورد جديدة.' }), prBox]);
      var prSig = '';
      var loadPwResets = function () {
        if (!prSig) { prBox.innerHTML = ''; prBox.textContent = 'ثواني...'; }
        sb.rpc('admin_pw_reset_requests').then(function (x) {
          if (x.error) { if (!prSig) { prBox.innerHTML = ''; prBox.appendChild(el('p', { class: 'sm-empty', text: 'مش قادر أحمّل الطلبات.' })); } return; }
          var rows0 = x.data || [];
          var sig2 = JSON.stringify(rows0.map(function (u) { return [u.id, u.name, u.email, u.at]; }));
          if (sig2 === prSig) return;
          prSig = sig2;
          prBox.innerHTML = '';
          var rows = rows0;
          prH.textContent = 'طلبات استعادة الباسورد (' + rows.length + ')';
          if (!rows.length) { prBox.appendChild(el('p', { class: 'sm-empty', text: 'مفيش طلبات مستنية.' })); return; }
          rows.forEach(function (u) {
            var row = el('div', { class: 'sm-urow', style: 'cursor:default' }, [
              avaEl({ name: u.name, avatar_url: null }, 'md', 'user'),
              el('div', { class: 'info' }, [el('b', { text: u.name || '(بدون اسم)' }), el('small', { text: u.email }), el('small', { text: 'بعت الطلب ' + ago(u.at) })])
            ]);
            var okB = el('button', { class: 'sm-btn small', text: 'موافقة' });
            okB.addEventListener('click', function () {
              askPassword('باسورد مؤقتة للطالب (٦ حروف أو أكتر) — هتقولهاله يدخل بيها', { text: true }).then(function (tp) {
                if (!tp) return;
                if (tp.length < 6) { toast('الباسورد المؤقتة لازم تكون ٦ حروف على الأقل'); return; }
                askPassword('كلمة سر الأدمن: تأكيد الموافقة').then(function (pw) {
                  if (!pw) return;
                  okB.disabled = true;
                  sb.rpc('admin_approve_pw_reset', { p_id: u.id, p_password: pw, p_new_password: tp }).then(function (fx) {
                    if (fx.error || !fx.data || !fx.data.ok) { okB.disabled = false; var rs = fx.data && fx.data.reason; toast(rs === 'locked' ? 'محاولات كتير، استنى ١٠ دقايق' : rs === 'wrong' ? 'كلمة السر غلط' : rs === 'weak' ? 'الباسورد المؤقتة قصيرة' : 'ماقدرتش أنفّذ'); return; }
                    toast('اتعملت ✅ ادي الباسورد المؤقتة للطالب يدخل بيها'); loadPwResets();
                  });
                });
              });
            });
            var noB = el('button', { class: 'sm-btn light small', text: 'رفض' });
            noB.addEventListener('click', function () {
              askConfirm('ترفض طلب استعادة الباسورد بتاع ' + (u.name || 'الحساب ده') + '؟').then(function (okR) {
                if (!okR) return;
                sb.rpc('admin_resolve_pw_reset', { p_id: u.id, p_status: 'rejected' }).then(function () { toast('اترفض الطلب'); loadPwResets(); });
              });
            });
            row.appendChild(el('div', { style: 'display:flex;gap:6px;flex-wrap:wrap' }, [okB, noB]));
            prBox.appendChild(row);
          });
        });
      };
      loadPwResets();
      autoRefresh.push(loadPwResets);
      root.appendChild(prCard);
      var rejBox = el('div'), rejH = el('h2', { text: 'المرفوضين' });
      var rejCard = el('div', { class: 'sm-post' }, [rejH, el('p', { class: 'sm-muted', text: 'الحسابات المرفوضة محفوظة ومش متمسوحة. تقدر تستعيدها في أي وقت وترجع لطلبات التسجيل.' }), rejBox]);
      var rejSig = '';
      var loadRejected = function () {
        if (!rejSig) { rejBox.innerHTML = ''; rejBox.textContent = 'ثواني...'; }
        sb.rpc('admin_rejected_users').then(function (x) {
          if (x.error) { if (!rejSig) { rejBox.innerHTML = ''; rejBox.appendChild(el('p', { class: 'sm-empty', text: 'مش قادر أحمّل المرفوضين.' })); } return; }
          var rows0 = x.data || [];
          var sig3 = JSON.stringify(rows0.map(function (u) { return [u.id, u.name, u.email, u.rejected_at]; }));
          if (sig3 === rejSig) return;
          rejSig = sig3;
          rejBox.innerHTML = '';
          var rows = rows0;
          rejH.textContent = 'المرفوضين (' + rows.length + ')';
          if (!rows.length) { rejBox.appendChild(el('p', { class: 'sm-empty', text: 'مفيش حسابات مرفوضة.' })); return; }
          rows.forEach(function (u) {
            rejBox.appendChild(el('div', { class: 'sm-urow', style: 'cursor:default' }, [
              avaEl({ name: u.name, avatar_url: u.avatar_url }, 'md', 'user'),
              el('div', { class: 'info' }, [el('b', { text: u.name || '(بدون اسم)' }), el('small', { text: u.email }), el('small', { text: 'اترفض ' + ago(u.rejected_at) })]),
              el('button', { class: 'sm-btn light small', text: 'استعادة', onclick: function () {
                askConfirm('ترجّع الحساب ده لطلبات التسجيل؟').then(function (okR) {
                  if (!okR) return;
                  sb.rpc('admin_restore_user', { uid: u.id }).then(function (r3) {
                    if (r3.error) { toast('ماقدرتش أستعيد'); return; }
                    toast('اترجّع لطلبات التسجيل'); loadRejected(); loadPending();
                  });
                });
              } })]));
          });
        });
      };
      loadRejected();
      autoRefresh.push(loadRejected);
      root.appendChild(rejCard);
      /* keep the admin queues live: refresh every 5s while the tab is visible, skip while a dialog is open */
      var autoTimer = setInterval(function () {
        if (document.hidden) return;
        if (document.querySelector('div[style*="z-index:99999"]')) return;
        var ae = document.activeElement;
        if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)) return;
        autoRefresh.forEach(function (fn) { try { fn(); } catch (e) {} });
      }, 5000);
      window.addEventListener('beforeunload', function () { clearInterval(autoTimer); });
    }
    root.appendChild(stats);
    if (ME.staff) {
      var ctrlKids = [el('h2', { text: 'التعليقات' })];
      if (ME.admin) {
        var stateLine = el('p', { class: 'sm-muted', text: '...' });
        var tgl = el('button', { class: 'sm-btn light small' });
        var drawTgl = function (open) {
          stateLine.textContent = open ? 'التعليقات مفتوحة دلوقتي لكل الطلاب على كل المنشورات.' : 'التعليقات مقفولة على كل المنتدى. الطلاب يقدروا يقراوا بس.';
          tgl.textContent = open ? 'قفل التعليقات على الكل' : 'فتح التعليقات للكل';
          tgl.onclick = function () {
            tgl.disabled = true;
            sb.rpc('admin_set_comments_open', { open: !open }).then(function (x) {
              tgl.disabled = false;
              if (x.error) { toast('ماقدرتش أغيّر الإعداد'); return; }
              toast(open ? 'اتقفلت التعليقات على كل المنتدى' : 'اتفتحت التعليقات للكل');
              drawTgl(!open);
            });
          };
        };
        sb.from('settings').select('value').eq('key', 'comments_open').maybeSingle().then(function (r) { drawTgl(!r.data || r.data.value === 'true'); });
        ctrlKids.push(stateLine); ctrlKids.push(tgl);
      }
      ctrlKids.push(el('h2', { text: 'البلاغات', style: 'margin-top:16px' }));
      var repBox = el('div', { style: 'margin-top:6px' });
      ctrlKids.push(repBox);
      var loadReports = function () {
        repBox.innerHTML = ''; repBox.textContent = 'ثواني...';
        sb.rpc('staff_reports').then(function (x) {
          repBox.innerHTML = '';
          if (x.error) { repBox.appendChild(el('p', { class: 'sm-empty', text: 'مش قادر أحمّل البلاغات.' })); return; }
          if (!x.data.length) { repBox.appendChild(el('p', { class: 'sm-empty', text: 'مفيش بلاغات. تمام.' })); return; }
          var ids = x.data.map(function (r2) { return r2.commenter; });
          sb.rpc('public_profiles', { ids: ids }).then(function (pr) {
            var P = {}; (pr.data || []).forEach(function (p2) { P[p2.id] = p2; });
            x.data.forEach(function (rep) {
              var who = P[rep.commenter] || { name: 'طالب' };
              repBox.appendChild(el('div', { class: 'sm-detail', style: 'display:block;margin-bottom:8px' }, [
                el('div', { class: 'meta', style: 'margin-bottom:4px' }, [el('span', { class: 'sm-chip r', text: 'بلاغ' }), el('b', { text: who.name || 'طالب' }), el('small', { text: ago(rep.created_at) })]),
                el('div', { text: rep.body }),
                el('div', { style: 'margin-top:8px;display:flex;gap:8px;flex-wrap:wrap' }, [
                  el('button', { class: 'sm-btn red small', text: 'حذف التعليق', onclick: function () { sb.from('comments').delete().eq('id', rep.comment_id).then(function () { sb.rpc('staff_resolve_report', { rid: rep.report_id }).then(loadReports); }); } }),
                  el('button', { class: 'sm-btn light small', text: 'اسكات الطالب', onclick: function () { sb.rpc('staff_set_comment_ban', { uid: rep.commenter, on_: true }).then(function (e2) { if (e2.error) { toast('ماقدرتش'); return; } sb.rpc('staff_resolve_report', { rid: rep.report_id }).then(loadReports); }); } }),
                  el('button', { class: 'sm-btn light small', text: 'تجاهل', onclick: function () { sb.rpc('staff_resolve_report', { rid: rep.report_id }).then(loadReports); } })])]));
            });
          });
        });
      };
      loadReports();
      // ---- staff: per-student mistakes (admins + moderators) ----
      var mxFold = el('div', { style: 'display:none' });
      var mxArrow = el('span', { class: 'sm-caret', text: '▾' });
      var mxHead = el('button', { class: 'sm-fold-head', type: 'button', 'aria-expanded': 'false', onclick: function () {
        var open = mxFold.style.display !== 'none';
        mxFold.style.display = open ? 'none' : 'block';
        mxArrow.style.transform = open ? '' : 'rotate(180deg)';
        mxHead.setAttribute('aria-expanded', open ? 'false' : 'true');
      } }, [el('h2', { text: 'أخطاء الطلاب', style: 'margin:0' }), mxArrow]);
      var mxCard = el('div', { class: 'sm-post' }, [mxHead, mxFold]);
      mxFold.appendChild(el('p', { class: 'sm-muted', text: 'كل طالب وأخطاؤه: المادة، الفصل، والسؤال، بعدد مرات الغلط. الشاشة دي للمشرفين بس.' }));
      var mxBox = el('div', { text: 'ثواني...' }); mxFold.appendChild(mxBox);
      /* Book list for the filter comes from the curriculum, so all 7 books are always there,
         and the filter itself is applied here on the full list (the RPC's p_book is not trusted). */
      var MXBOOKS = null, MXTITLE = {}, MXSLUG = {}, MXSEL = '', MXALL = null, MXDET = {};
      var mxNorm = function (b) { b = String(b || '').trim(); return MXSLUG[b] || b; };
      var mxTitle = function (b) { return MXTITLE[mxNorm(b)] || b; };
      mxBox.textContent = '';
      var mxSel = el('select', { style: 'max-width:240px;margin-bottom:10px' });
      var mxBody = el('div');
      mxBox.appendChild(mxSel); mxBox.appendChild(mxBody);
      var mxDrawSel = function () {
        mxSel.innerHTML = '';
        mxSel.appendChild(el('option', { value: '', text: 'كل المواد' }));
        (MXBOOKS || []).forEach(function (b) { mxSel.appendChild(el('option', { value: b.book, text: b.title })); });
        mxSel.value = MXSEL;
      };
      mxSel.addEventListener('change', function () { MXSEL = mxSel.value; mxRender(); });
      fetch(BASE + 'banks/curriculum.json').then(function (r) { return r.json(); }).then(function (d) {
        MXBOOKS = [];
        ((d && d.books) || []).forEach(function (b) {
          if (!b || !b.book) return;
          MXBOOKS.push({ book: b.book, title: b.title || b.book });
          MXTITLE[b.book] = b.title || b.book;
          MXSLUG[b.title || b.book] = b.book;
        });
        mxDrawSel();
      }, function () { MXBOOKS = MXBOOKS || []; mxDrawSel(); });
      var mxRender = function () {
        mxBody.innerHTML = '';
        if (!MXALL) { mxBody.textContent = 'ثواني...'; return; }
        var rows = MXALL.filter(function (r2) { return !MXSEL || mxNorm(r2.book) === MXSEL; });
        if (!rows.length) { mxBody.appendChild(el('p', { class: 'sm-empty', text: MXSEL ? 'مفيش أخطاء في المادة دي.' : 'مفيش أخطاء مسجّلة لحد دلوقتي.' })); return; }
        var byUser = {};
        rows.forEach(function (r2) {
          var u = byUser[r2.user_id] = byUser[r2.user_id] || { id: r2.user_id, name: r2.name, total: 0, q: 0, last: r2.last_at, ch: {} };
          u.total += Number(r2.wrong_total || 0); u.q += Number(r2.wrong_q || 0);
          if (r2.last_at && (!u.last || r2.last_at > u.last)) u.last = r2.last_at;
          var ck = mxNorm(r2.book) + '|' + r2.chapter;
          u.ch[ck] = (u.ch[ck] || 0) + Number(r2.wrong_q || 0);
        });
        Object.keys(byUser).sort(function (a, b2) { return byUser[b2].total - byUser[a].total; }).forEach(function (id) {
          var u = byUser[id];
          var detail = el('div', { style: 'display:none;margin-top:8px' });
          var head = el('div', { class: 'sm-detail', style: 'display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:6px;cursor:pointer' }, [
            el('b', { style: 'flex:1;min-width:140px', text: u.name }),
            el('span', { class: 'sm-chip r', text: u.q + ' سؤال غلط' }),
            el('span', { class: 'sm-chip', text: '×' + u.total + ' مرة' }),
            el('small', { class: 'sm-muted', text: ago(u.last) })
          ]);
          if (ME.admin) head.appendChild(el('button', { class: 'sm-btn red small', text: 'مسح كل الأخطاء', onclick: function (ev) {
            ev.stopPropagation();
            askConfirm('تمسح كل أخطاء ' + u.name + '؟ مش هتقدر ترجعها.', true).then(function (okD) {
            if (!okD) return;
            sb.rpc('admin_delete_mistakes', { p_uid: u.id }).then(function (d) {
              if (d.error) { toast('ماقدرتش أمسح'); return; }
              toast('اتمسحت'); loadMistakes();
            });
          });
          } }));
          var opened = false;
          head.addEventListener('click', function () {
            detail.style.display = opened ? 'none' : 'block';
            if (opened) { opened = false; return; }
            opened = true;
            var paint = function (list) {
              detail.innerHTML = '';
              var groups = {};
              list.filter(function (q2) { return !MXSEL || mxNorm(q2.book) === MXSEL; })
                .forEach(function (q2) { var k2 = mxNorm(q2.book) + '|' + (q2.chapter || '') + '|' + (q2.chapter_label || ''); (groups[k2] = groups[k2] || []).push(q2); });
              var keys = Object.keys(groups);
              if (!keys.length) { detail.textContent = MXSEL ? 'مفيش أخطاء في المادة دي.' : 'مفيش أخطاء مفتوحة.'; return; }
              keys.forEach(function (k2) {
                var parts = k2.split('|');
                detail.appendChild(el('div', { style: 'margin-top:8px;font-weight:800;font-size:13px', text: (parts[0] ? mxTitle(parts[0]) + ' — ' : '') + (parts[2] || parts[1]) }));
                groups[k2].slice(0, 40).forEach(function (q2) {
                  var qkids = [
                    el('div', { text: (q2.q_text || '').slice(0, 160) }),
                    el('small', { class: 'sm-muted', text: '×' + (q2.wrong_times || 0) + ' غلط · ' + (q2.correct ? 'اتصححت' : 'لسه غلط') + ' · ' + ago(q2.last_at) })
                  ];
                  var row = el('div', { style: 'font-size:13px;padding:4px 0;border-bottom:1px dashed rgba(42,33,24,.2)' }, qkids);
                  if (ME.admin) row.appendChild(el('button', { class: 'sm-btn red small', style: 'margin-top:4px', text: 'مسح السؤال ده', onclick: function () {
                    askConfirm('تمسح السؤال ده من أخطاء ' + u.name + '؟', true).then(function (okQ) {
                    if (!okQ) return;
                    sb.rpc('admin_delete_mistakes', { p_uid: u.id, p_qhash: q2.qhash }).then(function (d) {
                      if (d.error) { toast('ماقدرتش أمسح'); return; }
                      row.remove(); toast('اتمسح');
                    });
                  });
                  } }));
                  detail.appendChild(row);
                });
              });
            };
            if (MXDET[u.id]) { paint(MXDET[u.id]); return; }
            detail.textContent = 'ثواني...';
            sb.rpc('staff_student_mistakes', { p_uid: u.id, p_book: null }).then(function (y) {
              if (y.error) { detail.textContent = 'مش قادر أحمّل تفاصيل الطالب.'; return; }
              MXDET[u.id] = y.data || [];
              paint(MXDET[u.id]);
            });
          });
          mxBody.appendChild(head); mxBody.appendChild(detail);
        });
      };
      var loadMistakes = function () {
        mxBody.innerHTML = ''; mxBody.textContent = 'ثواني...';
        MXDET = {};
        sb.rpc('staff_mistake_summary', { p_book: null }).then(function (x) {
          if (x.error) { mxBody.innerHTML = ''; mxBody.appendChild(el('p', { class: 'sm-empty', text: 'مش قادر أحمّل أخطاء الطلاب.' })); return; }
          MXALL = x.data || [];
          mxRender();
        });
      };
      loadMistakes();
      root.appendChild(mxCard);

      // ---- staff: data analysis v2: rings chart + per-chapter columns + collapsible lists ----
      var anLoaded = false, anSubs = null, anSel = null, anChFolds = {};
      var anFold = el('div', { style: 'display:none' });
      var anArrow = el('span', { class: 'sm-caret', text: '\u25be' });
      var anHead = el('button', { class: 'sm-fold-head', type: 'button', 'aria-expanded': 'false', onclick: function () {
        var open = anFold.style.display !== 'none';
        anFold.style.display = open ? 'none' : 'block';
        anArrow.style.transform = open ? '' : 'rotate(180deg)';
        anHead.setAttribute('aria-expanded', open ? 'false' : 'true');
        if (!open && !anLoaded) { anLoaded = true; anLoad(); }
      } }, [el('h2', { text: '\u062a\u062d\u0644\u064a\u0644 \u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a', style: 'margin:0' }), anArrow]);
      var anCard = el('div', { class: 'sm-post' }, [anHead, anFold]);
      anFold.appendChild(el('p', { class: 'sm-muted', text: '\u062a\u0642\u062f\u0645 \u0627\u0644\u0637\u0644\u0627\u0628 \u0645\u0646 \u0633\u062c\u0644 \u0627\u0644\u0625\u062c\u0627\u0628\u0627\u062a: \u0627\u0636\u063a\u0637 \u0639\u0644\u0649 \u062d\u0644\u0642\u0629 \u0627\u0644\u0645\u0627\u062f\u0629 \u0644\u0639\u0631\u0636 \u0641\u0635\u0648\u0644\u0647\u0627\u060c \u0648\u0639\u0644\u0649 \u0627\u0644\u0639\u0645\u0648\u062f \u0644\u0639\u0631\u0636 \u0627\u0644\u0637\u0644\u0627\u0628. \u0627\u0644\u0646\u0633\u0628 \u0645\u0646 \u0645\u062c\u0645\u0648\u0639 \u0627\u0644\u0625\u062c\u0627\u0628\u0627\u062a \u0627\u0644\u0645\u0633\u062c\u0644\u0629 \u0639\u0644\u0649 \u0627\u0644\u0645\u0648\u0642\u0639 \u0641\u0642\u0637.' }));
      var anChart = el('div'), anCols = el('div'), anLists = el('div', { text: '\u062b\u0648\u0627\u0646\u064a...' });
      anFold.appendChild(anChart); anFold.appendChild(anCols); anFold.appendChild(anLists);
      function anPct(r, w) { var t = r + w; return t ? Math.round(100 * r / t) : 0; }
      function anCol(p) { return p >= 75 ? 'var(--green)' : p >= 50 ? '#d9a441' : 'var(--red)'; }
      function anLevel(p) { return p >= 75 ? ['\u0642\u0648\u064a', 'g'] : p >= 50 ? ['\u0645\u062a\u0648\u0633\u0637', ''] : ['\u0636\u0639\u064a\u0641', 'r']; }
      function anBar(pct, label) {
        var fill = el('span', { class: 'sm-anbar-fill' + (pct >= 75 ? ' g' : pct >= 50 ? '' : ' r'), style: 'width:' + pct + '%' });
        return el('div', { class: 'sm-anbar', role: 'img', 'aria-label': label + ' ' + pct + '%' }, [fill, el('b', { class: 'sm-anbar-num', text: pct + '%' })]);
      }
      function anFold2(headKids) {
        var fold = el('div', { style: 'display:none' });
        var arrow = el('span', { class: 'sm-caret', text: '\u25be' });
        var head = el('button', { class: 'sm-fold-head sm-an-fold', type: 'button', 'aria-expanded': 'false', onclick: function () {
          var open = fold.style.display !== 'none';
          fold.style.display = open ? 'none' : 'block';
          arrow.style.transform = open ? '' : 'rotate(180deg)';
          head.setAttribute('aria-expanded', open ? 'false' : 'true');
        } }, headKids.concat([arrow]));
        return { head: head, fold: fold, arrow: arrow };
      }
      function anRings() {
        anChart.innerHTML = '';
        var grid = el('div', { class: 'sm-an-rings' });
        Object.keys(anSubs).forEach(function (sbj) {
          var s = anSubs[sbj], pct = anPct(s.rs, s.ws), n = Object.keys(s.students).length;
          var ring = el('button', { class: 'sm-an-ring' + (anSel === sbj ? ' on' : ''), type: 'button',
            'aria-label': (MXTITLE[sbj] || sbj) + ' ' + pct + '%',
            onclick: function () { anSel = sbj; anRings(); anColsRender(); } }, [
            el('span', { class: 'sm-an-ring-c', style: 'background:conic-gradient(' + anCol(pct) + ' 0 ' + pct + '%, rgba(128,128,128,.18) ' + pct + '% 100%)' }, [el('b', { text: pct + '%' })]),
            el('span', { class: 'sm-an-ring-t', text: MXTITLE[sbj] || sbj }),
            el('span', { class: 'sm-muted', text: n + ' \u0637\u0627\u0644\u0628', style: 'font-size:11px' })
          ]);
          grid.appendChild(ring);
        });
        anChart.appendChild(grid);
        function leg(c, t) { return el('span', null, [el('i', { style: 'background:' + c }), ' ' + t]); }
        anChart.appendChild(el('p', { class: 'sm-an-legend' }, [
          leg('var(--green)', '\u0642\u0648\u064a 75%+'),
          leg('#d9a441', '\u0645\u062a\u0648\u0633\u0637 50-74%'),
          leg('var(--red)', '\u0636\u0639\u064a\u0641 \u0623\u0642\u0644 \u0645\u0646 50%')
        ]));
      }
      function anColsRender() {
        anCols.innerHTML = '';
        if (!anSel || !anSubs[anSel]) return;
        var s = anSubs[anSel];
        anCols.appendChild(el('h3', { text: '\u0641\u0635\u0648\u0644: ' + (MXTITLE[anSel] || anSel), style: 'margin:10px 0 2px' }));
        var row = el('div', { class: 'sm-an-cols' });
        s.order.forEach(function (ck) {
          var c = s.chapters[ck], p = anPct(c.rs, c.ws);
          var col = el('button', { class: 'sm-an-col', type: 'button', title: c.label + ' ' + p + '%', onclick: function () {
            var f = anChFolds[anSel + '|' + ck];
            if (!f) return;
            if (f.sub.fold.style.display === 'none') f.sub.head.click();
            if (f.fold.style.display === 'none') f.head.click();
            f.head.scrollIntoView({ block: 'center', behavior: 'smooth' });
          } }, [
            el('b', { text: p + '%' }),
            el('span', { class: 'sm-an-col-track' }, [el('span', { class: 'sm-an-col-fill', style: 'height:' + p + '%;background:' + anCol(p) })]),
            el('small', { text: c.label })
          ]);
          row.appendChild(col);
        });
        anCols.appendChild(row);
      }
      function anLoad() {
        sb.rpc('admin_progress_stats').then(function (x) {
          if (x.error) { anLists.innerHTML = ''; anLists.appendChild(el('p', { class: 'sm-empty', text: '\u0645\u0634 \u0642\u0627\u062f\u0631 \u0623\u062d\u0645\u0651\u0644 \u0627\u0644\u062a\u062d\u0644\u064a\u0644.' })); return; }
          var rows = x.data || [];
          anLists.innerHTML = ''; anChart.innerHTML = ''; anCols.innerHTML = '';
          if (!rows.length) { anLists.appendChild(el('p', { class: 'sm-empty', text: '\u0644\u0633\u0647 \u0645\u0641\u064a\u0634 \u0625\u062c\u0627\u0628\u0627\u062a \u0645\u0633\u062c\u0644\u0629 \u0645\u0646 \u0627\u0644\u0637\u0644\u0627\u0628.' })); return; }
          var subs = {};
          rows.forEach(function (r) {
            var s = subs[r.subject] || (subs[r.subject] = { chapters: {}, order: [], rs: 0, ws: 0, students: {} });
            var c = s.chapters[r.chapter] || (s.chapters[r.chapter] = { label: r.chapter_label || r.chapter, students: [], rs: 0, ws: 0 });
            c.students.push(r); c.rs += r.right_n; c.ws += r.wrong_n;
            if (s.order.indexOf(r.chapter) < 0) s.order.push(r.chapter);
            s.rs += r.right_n; s.ws += r.wrong_n; s.students[r.user_id] = 1;
          });
          anSubs = subs; anSel = Object.keys(subs)[0];
          anRings(); anColsRender();
          /* collapsible lists: subject > chapter > student names */
          Object.keys(subs).forEach(function (sbj) {
            var s = subs[sbj], pct = anPct(s.rs, s.ws), n = Object.keys(s.students).length;
            var lv = anLevel(pct);
            var sf = anFold2([
              el('span', { class: 'sm-anbar-name', text: (MXTITLE[sbj] || sbj) + ' \u2014 ' + n + ' \u0637\u0627\u0644\u0628 \u00b7 ' + pct + '%' }),
              el('span', { class: 'sm-chip ' + lv[1], text: lv[0] })
            ]);
            s.order.forEach(function (ck) {
              var c = s.chapters[ck], cpct = anPct(c.rs, c.ws), clv = anLevel(cpct);
              var cf = anFold2([
                el('span', { class: 'sm-anbar-name', text: c.label + ' (' + c.students.length + ' \u0637\u0627\u0644\u0628)' }),
                anBar(cpct, c.label),
                el('span', { class: 'sm-chip ' + clv[1], text: clv[0] })
              ]);
              cf.sub = sf; anChFolds[sbj + '|' + ck] = cf;
              c.students.sort(function (a, b) { return anPct(a.right_n, a.wrong_n) - anPct(b.right_n, b.wrong_n); });
              c.students.forEach(function (st) {
                var sp = anPct(st.right_n, st.wrong_n), slv = anLevel(sp);
                cf.fold.appendChild(el('div', { class: 'sm-an-stu' }, [
                  el('b', { text: st.name }),
                  el('span', { class: 'sm-muted', text: sp + '% \u0635\u062d (' + st.right_n + ' \u0635\u062d / ' + st.wrong_n + ' \u063a\u0644\u0637)' }),
                  el('span', { class: 'sm-chip ' + slv[1], text: slv[0] })
                ]));
              });
              sf.fold.appendChild(el('div', { class: 'sm-an-ch' }, [cf.head, cf.fold]));
            });
            anLists.appendChild(el('div', { class: 'sm-an-sub' }, [sf.head, sf.fold]));
          });
        });
      }
      root.appendChild(anCard);
      root.appendChild(el('div', { class: 'sm-post' }, ctrlKids));
    if (ME.staff) {
      var cxCard = el('div', { class: 'sm-post' }, [el('h2', { text: 'المنهج — إلغاء فصول' })]);
      cxCard.appendChild(el('p', { class: 'sm-muted', text: 'افتح الترم، بعدين المادة، وكل مادة تحت عنوانها فصولها. أي فصل تلغيه بيختفي من الطلاب من قائمة الفصول ومن صفحة أخطائهم، وبيتشال من الامتحانات لما المادة تبقى على المحرك الجديد. تقدر ترجّعه في أي وقت. الطلاب مش بيشوفوا الأزرار دي.' }));
      var cxBox = el('div', { text: 'ثواني...' }); cxCard.appendChild(cxBox);
      Promise.all([fetch(BASE + 'banks/curriculum.json').then(function (r) { return r.json(); }), sb.from('curriculum_state').select('book,item_id,excluded')]).then(function (res) {
        var data = res[0] || { books: [] };
        var ex = {}; ((res[1] && res[1].data) || []).forEach(function (row) { if (row.excluded) ex[row.book + '|' + row.item_id] = true; });
        (data.books || []).forEach(function (b) { (b.chapters || []).forEach(function (c) { c.excluded = !!ex[b.book + '|' + c.id]; }); });
        cxBox.innerHTML = '';
        var books = (data.books || []).filter(function (b) { return b.chapters && b.chapters.length; });
        var totalCh = 0, totalOff = 0;
        books.forEach(function (b) { totalCh += b.chapters.length; totalOff += b.chapters.filter(function (c) { return c.excluded; }).length; });

        // term accordion -> book accordions -> chapter rows
        var term = document.createElement('details'); term.open = true;
        term.style.cssText = 'margin-top:6px;border:1px solid rgba(42,33,24,.18);border-radius:12px;padding:10px 12px;background:rgba(255,255,255,.5)';
        var termSum = document.createElement('summary');
        termSum.style.cssText = 'cursor:pointer;font-weight:900;font-size:16px;display:flex;gap:8px;align-items:center;flex-wrap:wrap';
        termSum.appendChild(el('span', { text: 'الترم الأول' }));
        termSum.appendChild(el('span', { class: 'sm-chip', text: books.length + ' مادة' }));
        var termOffChip = el('span', { class: 'sm-chip' + (totalOff ? ' r' : ''), text: totalOff ? totalOff + ' فصل ملغي' : 'مفيش ملغي' });
        termSum.appendChild(termOffChip);
        term.appendChild(termSum);

        books.forEach(function (b) {
          var off = b.chapters.filter(function (c) { return c.excluded; }).length;
          var det = document.createElement('details');
          det.style.cssText = 'margin-top:8px;border-top:1px dashed rgba(42,33,24,.18);padding-top:6px';
          var sum = document.createElement('summary');
          sum.style.cssText = 'cursor:pointer;display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-weight:800;padding:4px 0';
          sum.appendChild(el('span', { style: 'flex:1;min-width:140px', text: b.title || b.book }));
          sum.appendChild(el('span', { class: 'sm-chip', text: b.chapters.length + ' فصل' }));
          var offChip = el('span', { class: 'sm-chip' + (off ? ' r' : ''), text: off ? off + ' ملغي' : 'مفيش ملغي' });
          sum.appendChild(offChip);
          det.appendChild(sum);
          var lastPart = null;
          b.chapters.forEach(function (c) {
            if (c.part && c.part !== lastPart) { lastPart = c.part; det.appendChild(el('div', { class: 'sm-muted', style: 'margin-top:8px;font-weight:800;font-size:12px', text: c.part })); }
            var st = el('span', { class: 'sm-chip' + (c.excluded ? ' r' : ''), text: c.excluded ? 'ملغي' : 'مفعّل' });
            var btn = el('button', { class: 'sm-btn light small', text: c.excluded ? 'رجّعه' : 'ألغيه' });
            btn.addEventListener('click', function () {
              btn.disabled = true;
              sb.rpc('staff_set_curriculum', { p_book: b.book, p_item: c.id, p_kind: 'chapter', p_label: c.label, p_excluded: !c.excluded }).then(function (x) {
                btn.disabled = false;
                if (x.error) { toast('ماقدرتش أعدّل'); return; }
                c.excluded = !c.excluded;
                st.textContent = c.excluded ? 'ملغي' : 'مفعّل';
                st.className = 'sm-chip' + (c.excluded ? ' r' : '');
                btn.textContent = c.excluded ? 'رجّعه' : 'ألغيه';
                var n2 = b.chapters.filter(function (y) { return y.excluded; }).length;
                offChip.textContent = n2 ? n2 + ' ملغي' : 'مفيش ملغي';
                offChip.className = 'sm-chip' + (n2 ? ' r' : '');
                var t2 = 0; books.forEach(function (bb) { t2 += bb.chapters.filter(function (y) { return y.excluded; }).length; });
                termOffChip.textContent = t2 ? t2 + ' فصل ملغي' : 'مفيش ملغي';
                termOffChip.className = 'sm-chip' + (t2 ? ' r' : '');
                toast(c.excluded ? 'الفصل اتلغى' : 'الفصل رجع');
              });
            });
            det.appendChild(el('div', { class: 'sm-detail', style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px' }, [el('span', { style: 'flex:1;min-width:160px', text: c.n + '. ' + c.label }), st, btn]));
          });
          term.appendChild(det);
        });
        cxBox.appendChild(term);
        cxBox.insertBefore(el('p', { class: 'sm-muted', style: 'margin:0 0 4px', text: 'المواد: ' + books.length + ' · الفصول: ' + totalCh + ' · الملغي: ' + totalOff }), cxBox.firstChild);
      }, function () { cxBox.textContent = 'مش قادر أحمّل قائمة الفصول.'; });
      root.appendChild(cxCard);
    }
    }
    var stuBody = el('div', { style: 'display:none' }, [search, list, more]);
    var stuArrow = el('span', { class: 'sm-caret', text: '▾' });
    var stuHead = el('button', { class: 'sm-fold-head', type: 'button', 'aria-expanded': 'false', onclick: function () {
      var open = stuBody.style.display !== 'none';
      stuBody.style.display = open ? 'none' : 'block';
      stuArrow.style.transform = open ? '' : 'rotate(180deg)';
      stuHead.setAttribute('aria-expanded', open ? 'false' : 'true');
    } }, [el('h2', { text: 'الطلاب', style: 'margin:0' }), stuArrow]);
    root.appendChild(el('div', { class: 'sm-post' }, [stuHead, stuBody]));
    root.appendChild(el('div', { class: 'sm-post' }, [el('h2', { text: 'أكتر الأسئلة اللي الطلاب بيغلطوا فيها' }), top]));
    sb.rpc('admin_stats').then(function (r) {
      if (r.error) return; var d = r.data;
      [['users', 'إجمالي المسجلين'], ['active_today', 'دخلوا آخر ٢٤ ساعة'], ['new_today', 'جداد آخر ٢٤ ساعة'], ['answers', 'إجابات اتسجلت']].forEach(function (p) { stats.appendChild(el('div', { class: 'sm-stat' }, [el('b', { text: String(d[p[0]]) }), el('small', { text: p[1] })])); });
    });
    var off = 0, N = 30, term = '', timer, MODS = new Set(), BANS = new Set(), ROLES = {}, MPERMS = {};
    function row(u) {
      var d = el('div', { class: 'sm-detail', style: 'display:none' });
      var r = el('div', { class: 'sm-urow' }, [avaEl(u, 'md', ROLES[u.id] || 'user'), el('div', { class: 'info' }, [el('b', { text: u.name || '(بدون اسم)' }), el('small', { text: u.email }), phoneEl(u)]),
        el('div', { class: 'sm-num' }, [el('b', { text: String(u.answered) }), 'إجابة']), el('div', { class: 'sm-num' }, [el('b', { text: u.correct_pct == null ? '-' : u.correct_pct + '%' }), 'صح']), el('div', { class: 'sm-num' }, [el('b', { text: ago(u.last_seen) }), 'آخر دخول'])]);
      var loaded = false;
      r.addEventListener('click', function () {
        d.style.display = d.style.display === 'none' ? 'block' : 'none';
        if (loaded) return; loaded = true; d.textContent = 'ثواني...';
        sb.rpc('admin_user_detail', { uid: u.id }).then(function (x) {
          d.innerHTML = ''; if (x.error) { d.textContent = 'مش قادر أحمّل التفاصيل.'; return; }
          d.appendChild(el('div', { text: 'سجّل في: ' + fmtDate(u.created_at) + ' · أخطاء مفتوحة: ' + u.open_mistakes }));
          (x.data.subjects || []).forEach(function (s) { d.appendChild(el('div', { text: '• ' + s.subject + ': ' + s.answered + ' إجابة، صح ' + s.right_n + '، أخطاء مفتوحة ' + s.open_wrong })); });
          if (!(x.data.subjects || []).length) d.appendChild(el('div', { text: 'لسه ما حلّش أسئلة.' }));
          if ((x.data.mistakes || []).length) { d.appendChild(el('b', { text: 'أكتر الأسئلة اللي بيغلط فيها:' })); x.data.mistakes.slice(0, 8).forEach(function (m) { d.appendChild(el('div', { text: '– ' + m.q_text.slice(0, 120) + ' (×' + m.wrong_times + ')' })); }); }
        });
      });
      if (u.banned) r.querySelector('.info').appendChild(el('span', { class: 'sm-chip r sm-ban-chip', text: 'محظور' }));
      if ((ME.admin || (ME.staff && ME.perms && ME.perms.can_ban && ROLES[u.id] === 'user' && u.id !== ME.id)) && ROLES[u.id] !== 'admin') {
        var isBan = u.banned === true;
        var banB = el('button', { class: 'sm-btn red small', text: isBan ? 'فك الحظر' : 'حظر من الموقع' });
        banB.addEventListener('click', function (ev) {
          ev.stopPropagation();
          var doBan = function () {
          banB.disabled = true;
          sb.rpc('admin_set_banned', { uid: u.id, on_: !isBan }).then(function (x) {
            banB.disabled = false;
            if (x.error) { toast('ماقدرتش أغيّر حالة الحظر'); return; }
            isBan = !isBan; u.banned = isBan;
            banB.textContent = isBan ? 'فك الحظر' : 'حظر من الموقع';
            var chip = r.querySelector('.info .sm-ban-chip');
            if (isBan && !chip) { chip = el('span', { class: 'sm-chip r sm-ban-chip', text: 'محظور' }); r.querySelector('.info').appendChild(chip); }
            if (chip) chip.style.display = isBan ? 'inline-block' : 'none';
            toast(isBan ? 'اتحظر من الموقع' : 'اتفك الحظر');
          });
          };
          if (!isBan) askConfirm('تحظر ' + (u.name || 'الحساب ده') + ' من الموقع كله؟ مش هيقدر يدخل ولا يشوف أي حاجة.', true).then(function (ok) { if (ok) doBan(); });
          else doBan();
        });
        r.appendChild(banB);
        if (ME.admin) {
        var isM = MODS.has(u.id);
        var mb = el('button', { class: 'sm-btn light small', text: isM ? 'شيل الإشراف' : 'خليه مشرف' });
        mb.addEventListener('click', function (ev) {
          ev.stopPropagation(); mb.disabled = true;
          sb.rpc('admin_set_moderator', { uid: u.id, on_: !isM }).then(function (x) {
            mb.disabled = false; if (x.error) { toast('ماقدرتش أغيّر الصلاحية'); return; }
            isM = !isM; if (isM) MODS.add(u.id); else MODS['delete'](u.id); mb.textContent = isM ? 'شيل الإشراف' : 'خليه مشرف'; badge.style.display = isM ? 'inline-block' : 'none'; toast(isM ? 'بقى مشرف' : 'اتشال من الإشراف');
          });
        });
        var badge = el('span', { class: 'sm-chip g', text: 'مشرف', style: 'display:' + (isM ? 'inline-block' : 'none') });
        r.querySelector('.info').appendChild(badge); r.appendChild(mb);
        var pb = el('button', { class: 'sm-btn light small', text: 'صلاحيات المشرف', style: 'display:' + (isM ? 'inline-block' : 'none') });
        pb.addEventListener('click', function (ev) {
          ev.stopPropagation();
          var cur = MPERMS[u.id] || { can_view_phone: false, can_ban: false };
          var pick = function (key, label) {
            var nv = !cur[key];
            askPassword('كلمة سر الأدمن: ' + (nv ? 'تفعيل ' : 'إلغاء ') + label).then(function (pw) {
              if (!pw) return;
              sb.rpc('admin_set_mod_perm', { p_uid: u.id, p_perm: key, p_on: nv, p_password: pw }).then(function (x) {
                if (x.error) { toast('ماقدرتش أغيّر الصلاحية'); return; }
                if (!x.data || !x.data.ok) { toast(x.data && x.data.reason === 'locked' ? 'محاولات كتير، استنى ١٠ دقايق' : 'كلمة السر غلط'); return; }
                cur[key] = nv; MPERMS[u.id] = cur; toast((nv ? 'اتفعّلت: ' : 'اتلغت: ') + label); draw();
              });
            });
          };
          var draw = function () { pp.innerHTML = ''; [['can_view_phone', 'رؤية أرقام الطلاب'], ['can_ban', 'طرد/حظر الطلاب']].forEach(function (k) { pp.appendChild(el('button', { class: 'sm-btn small' + (cur[k[0]] ? '' : ' light'), text: (cur[k[0]] ? '✓ ' : '✗ ') + k[1], style: 'margin:4px', onclick: function () { pick(k[0], k[1]); } })); }); };
          if (pp.style.display === 'none') { pp.style.display = 'block'; draw(); } else pp.style.display = 'none';
        });
        var pp = el('div', { style: 'display:none;width:100%' });
        r.appendChild(pb); r.querySelector('.info').appendChild(pp);
        mb.addEventListener('click', function () { setTimeout(function () { pb.style.display = isM ? 'inline-block' : 'none'; }, 700); });
        }
      if (ME.admin && u.id !== ME.id) {
        var rstB = el('button', { class: 'sm-btn light small', text: '🔑 باسورد جديدة إجباري' });
        rstB.addEventListener('click', function (ev) {
          ev.stopPropagation();
          askConfirm('لما تدوس موافق، ' + (u.name || 'الحساب ده') + ' هيطلع من كل أجهزته، وأول ما يدخل تاني الموقع هيطلب منه يعيّن باسورد جديدة قبل ما يشوف أي حاجة.').then(function (okR) {
          if (!okR) return;
          askPassword('كلمة سر الأدمن: إجبار على باسورد جديدة').then(function (pw) {
            if (!pw) return;
            sb.rpc('admin_force_password_reset', { p_uid: u.id, p_password: pw }).then(function (x) {
              if (x.error) { toast('ماقدرتش أنفّذ'); return; }
              if (!x.data || !x.data.ok) { toast(x.data && x.data.reason === 'locked' ? 'محاولات كتير، استنى ١٠ دقايق' : (x.data && x.data.reason === 'admin' ? 'مش ممكن على حساب أدمن' : 'كلمة السر غلط')); return; }
              toast('اتفعّل: هيتطلب منه باسورد جديدة عند الدخول 🔑');
            });
          });
          });
        });
        r.appendChild(rstB);
        var delB = el('button', { class: 'sm-btn red small', text: '🗑 حذف نهائي' });
        delB.addEventListener('click', function (ev) {
          ev.stopPropagation();
          askConfirm('حذف نهائي لـ ' + (u.name || 'الحساب ده') + '؟\n\nده بيمسح الحساب كله: بياناته وإجاباته وتعليقاته ومنشوراته. مش هيعرف يدخل تاني إلا لو سجّل من الأول وحصل على قبول جديد.\n(الحظر بيمنع الدخول بس — الحذف بيمسح الحساب نهائيًا ومش بيتراجع عنه)', true).then(function (ok1) {
          if (!ok1) return;
          askConfirm('متأكد ١٠٠٪؟ دوس موافق للحذف النهائي.', true).then(function (ok2) {
          if (!ok2) return;
          askPassword('كلمة سر الأدمن: تأكيد الحذف النهائي').then(function (pw) {
            if (!pw) return;
            delB.disabled = true;
            sb.rpc('admin_delete_user', { p_uid: u.id, p_password: pw }).then(function (x) {
              delB.disabled = false;
              if (x.error) { toast('ماقدرتش أنفّذ'); return; }
              if (!x.data || !x.data.ok) { toast(x.data && x.data.reason === 'locked' ? 'محاولات كتير، استنى ١٠ دقايق' : (x.data && x.data.reason === 'admin' ? 'مش ممكن حذف حساب أدمن' : (x.data && x.data.reason === 'self' ? 'مش ممكن تحذف حسابك' : 'كلمة السر غلط'))); return; }
              toast('اتحذف الحساب نهائيًا');
              load(true);
            });
          });
          });
          });
        });
        r.appendChild(delB);
      }
      } else if (MODS.has(u.id)) r.querySelector('.info').appendChild(el('span', { class: 'sm-chip g', text: 'مشرف' }));
      var uRole = ROLES[u.id] || 'user';
      if (ME.staff && uRole === 'user' && u.id !== ME.id) {
        var isB = BANS.has(u.id);
        var badgeB = el('span', { class: 'sm-chip r', text: 'مكتوم', style: 'display:' + (isB ? 'inline-block' : 'none') });
        var bb = el('button', { class: 'sm-btn light small', text: isB ? 'فك الاسكات' : 'اسكات من التعليقات' });
        bb.addEventListener('click', function (ev) {
          ev.stopPropagation(); bb.disabled = true;
          sb.rpc('staff_set_comment_ban', { uid: u.id, on_: !isB }).then(function (x) {
            bb.disabled = false; if (x.error) { toast('ماقدرتش أغيّر الحالة'); return; }
            isB = !isB; if (isB) BANS.add(u.id); else BANS['delete'](u.id); bb.textContent = isB ? 'فك الاسكات' : 'اسكات من التعليقات'; badgeB.style.display = isB ? 'inline-block' : 'none'; toast(isB ? 'اتكتّم من التعليقات' : 'اتفكّ الاسكات');
          });
        });
        r.querySelector('.info').appendChild(badgeB); r.appendChild(bb);
      }
      return el('div', null, [r, d]);
    }
    function load(reset) {
      if (reset) { off = 0; list.innerHTML = ''; }
      sb.rpc('admin_users', { p_search: term, p_limit: N, p_offset: off }).then(function (r) {
        if (r.error) { list.appendChild(el('p', { class: 'sm-empty', text: 'مش قادر أحمّل القائمة.' })); return; }
        var ids = r.data.map(function (u) { return u.id; });
        sb.rpc('public_profiles', { ids: ids }).then(function (pr) { (pr.data || []).forEach(function (x) { ROLES[x.id] = x.role; }); }).then(function () {
          r.data.forEach(function (u) { list.appendChild(row(u)); }); off += r.data.length; more.innerHTML = '';
          if (!list.children.length) list.appendChild(el('p', { class: 'sm-empty', text: 'مفيش نتائج.' }));
          if (r.data.length === N) more.appendChild(el('button', { class: 'sm-btn light', text: 'المزيد', onclick: function () { load(false); } }));
        });
      });
    }
    search.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { term = search.value.trim().replace(/[%_]/g, ''); load(true); }, 400); });
    (ME.admin ? sb.rpc('admin_mod_perms').then(function (mp) { (mp.data || []).forEach(function (x) { MPERMS[x.user_id] = x; }); }) : Promise.resolve()).then(function () { return sb.rpc('admin_moderators'); }).then(function (m) { (m.data || []).forEach(function (id) { MODS.add(id); }); return sb.rpc('staff_comment_bans'); }).then(function (b) { (b.data || []).forEach(function (id) { BANS.add(id); }); load(true); });
    sb.rpc('admin_top_mistakes').then(function (r) {
      if (r.error || !r.data.length) { top.appendChild(el('p', { class: 'sm-empty', text: 'لسه مفيش بيانات.' })); return; }
      r.data.forEach(function (m) { top.appendChild(el('div', { class: 'sm-post', style: 'margin-top:10px;box-shadow:none' }, [el('div', { class: 'meta' }, [el('span', { class: 'sm-chip g', text: m.subject }), el('span', { class: 'sm-chip r', text: m.students + ' طالب غلطوا' })]), el('div', { class: 'sm-q', text: m.q_text })])); });
    });
  }

  /* ---------- curriculum (excluded chapters) ---------- */
  var CXL = { book: '', ids: [], labels: [] };
  var CXLALL = {};   // book -> { ids: [], labels: [] } for every book with excluded items
  function syncCurriculum() {
    return sb.from('curriculum_state').select('book,item_id,label,excluded').then(function (r) {
      CXLALL = {};
      (r.data || []).forEach(function (x) {
        if (!x.excluded) return;
        var b = CXLALL[x.book] || (CXLALL[x.book] = { ids: [], labels: [] });
        if (x.item_id) b.ids.push(x.item_id);
        if (x.label) b.labels.push(String(x.label).trim());
      });
      var cur = (folder && CXLALL[folder]) || { ids: [], labels: [] };
      CXL = { book: folder, ids: cur.ids.slice(), labels: cur.labels.slice() };
      try { localStorage.setItem('smsm-cx-' + folder, JSON.stringify(CXL)); } catch (e) {}
      try { localStorage.setItem('smsm-cxall', JSON.stringify(CXLALL)); } catch (e) {}
      if (PAGE === 'study') applyCurriculum();
      if (PAGE === 'mistakes' && typeof refreshMistakes === 'function') refreshMistakes();
    }, function () {
      try { var c = JSON.parse(localStorage.getItem('smsm-cx-' + folder) || 'null'); if (c) CXL = c; } catch (e) {}
      try { var a = JSON.parse(localStorage.getItem('smsm-cxall') || 'null'); if (a) CXLALL = a; } catch (e) {}
      if (PAGE === 'study') applyCurriculum();
    });
  }
  function cxExcluded(subject, chapter, label) {
    var b = CXLALL[subject];
    if (!b) return false;
    if (chapter && b.ids.indexOf(chapter) >= 0) return true;
    if (label) { var t = String(label).trim(); if (t && b.labels.indexOf(t) >= 0) return true; }
    return false;
  }
  function cxHit(text) {
    var t = (text || '').replace(/\s+/g, ' ').trim();
    if (!t) return null;
    for (var i = 0; i < CXL.labels.length; i++) { var lb = CXL.labels[i]; if (lb && t.indexOf(lb) >= 0) return lb; }
    return null;
  }
  var cxTimer = null;
  function applyCurriculum() {
    if (PAGE !== 'study' || !CXL.labels.length) return;
    clearTimeout(cxTimer);
    cxTimer = setTimeout(function () {
      var nav = document.querySelectorAll('.bm-chap, nav button, nav a, .acct-chap, .mc-chap, [class*="chap"] button, [class*="chap"] a, [class*="chapters"] button, [class*="chapters"] a');
      var hitNow = null;
      [].slice.call(nav).forEach(function (b) {
        var lb = cxHit(b.textContent);
        if (lb) { b.setAttribute('data-smsm-cx', lb); b.style.display = 'none'; }
        else if (b.getAttribute('data-smsm-cx')) { b.removeAttribute('data-smsm-cx'); b.style.display = ''; }
        if (b.getAttribute('aria-current') === 'page' || b.classList.contains('on')) { var h = cxHit(b.textContent); if (h) hitNow = h; }
      });
      var banner = document.getElementById('smsm-cx-note');
      if (hitNow) {
        if (!banner) {
          banner = el('div', { id: 'smsm-cx-note', class: 'smx', style: 'margin:14px auto;max-width:860px;padding:14px 16px;border:2px dashed #c4321f;border-radius:10px;background:#fdecea;color:#c4321f;font-weight:800;text-align:center' });
          document.body.appendChild(banner);
        }
        banner.textContent = 'الفصل ده ملغي من المنهج: ' + hitNow;
        banner.style.display = '';
      } else if (banner) { banner.style.display = 'none'; }
    }, 350);
  }

  /* ---------- boot ---------- */
  function skReady() { try { document.documentElement.classList.remove('smsm-pre'); window.dispatchEvent(new Event('smsm:ready')); } catch (e) {} }
  function isAuthErr(e) {
    var st = e && (e.status || e.code), m = ((e && (e.message || e.error_description)) || '').toLowerCase();
    return st === 401 || st === 403 || st === 'PGRST301' || /jwt|refresh token|not authenticated|invalid claim|user not found/.test(m);
  }
  function showOffline() {
    document.documentElement.classList.add('smsm-lock');
    var gate = el('div', { id: 'smsm-gate', class: 'smx' });
    var card = el('div', { class: 'sm-card' });
    card.appendChild(el('div', { class: 'sm-stamp', text: 'كلية التجارة' }));
    card.appendChild(el('h1', { text: 'مفيش اتصال بالنت' }));
    card.appendChild(el('p', { class: 'sm-muted', text: 'حسابك لسه مسجّل على الجهاز ده. أول ما النت يرجع دوس «حاول تاني» وهتدخل على طول.' }));
    card.appendChild(el('button', { class: 'sm-btn block', text: 'حاول تاني', onclick: function () { location.reload(); } }));
    gate.appendChild(card); document.body.appendChild(gate); skReady();
  }

  /* ---------- staff alert: new sign-up requests (admin + supervisors) ---------- */

  var VAPID = 'BBy9eWOs82sRIMrOxh18exZ3lgSu3aR6axAC6km8I-IHJ7p22yiL5xaim0XvQKpxE5zplZHRKewXpOr77ofwzA0';
  function u8(b) { var p = '='.repeat((4 - b.length % 4) % 4), r = atob((b + p).replace(/-/g, '+').replace(/_/g, '/')), o = new Uint8Array(r.length); for (var i = 0; i < r.length; i++) o[i] = r.charCodeAt(i); return o; }
  function pushSupported() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  function enablePush() {
    if (!pushSupported()) { toast('المتصفح ده مش بيدعم الإشعارات'); return; }
    Notification.requestPermission().then(function (perm) {
      if (perm !== 'granted') { toast('لازم تسمح بالإشعارات'); return; }
      return navigator.serviceWorker.register(BASE + 'sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
        return reg.pushManager.getSubscription().then(function (sub) { return sub || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(VAPID) }); });
      }).then(function (sub) {
        var j = sub.toJSON();
        return sb.from('push_subscriptions').upsert({ endpoint: j.endpoint, user_id: ME.id, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: 'endpoint' });
      }).then(function (r) { if (r && r.error) throw r.error; try { localStorage.setItem('smsm-push', '1'); } catch (e) {} toast('✅ الإشعارات اتفعلت على الجهاز ده'); var m = document.querySelector('.sm-pushbtn'); if (m) m.remove(); });
    }).catch(function () { toast('معرفتش أفعّل الإشعارات'); });
  }
  function pushPromptAll() {
    var done = ''; try { done = localStorage.getItem('smsm-push') || localStorage.getItem('smsm-push-no') || ''; } catch (e) {}
    if (done || !pushSupported() || Notification.permission === 'denied' || document.querySelector('.sm-pushask')) return;
    try { localStorage.setItem('smsm-push-no', '1'); } catch (e) {}   /* shown once per device */
    var box = el('div', { class: 'smx sm-overlay sm-pushask' }); var card = el('div', { class: 'sm-card' }); box.appendChild(card);
    card.appendChild(el('h2', { text: '🔔 فعّل إشعارات المنتدى' }));
    card.appendChild(el('p', { text: 'عشان يوصلك إشعار على الجهاز ده أول ما ينزل خبر أو دردشة جديدة على المنتدى، فعّل الإشعارات. هتدوس "سماح" مرة واحدة بس.' }));
    card.appendChild(el('div', { style: 'display:flex;gap:10px;margin-top:14px;flex-wrap:wrap' }, [
      el('button', { class: 'sm-btn', type: 'button', text: 'فعّل الإشعارات', onclick: function () { box.remove(); enablePush(); } }),
      el('button', { class: 'sm-btn light', type: 'button', text: 'مش دلوقتي', onclick: function () { try { localStorage.setItem('smsm-push-no', '1'); } catch (e) {} box.remove(); } })]));
    document.body.appendChild(box);
  }
  function MSG() { return ME && ME.admin ? 'هنالك عميل' : 'افتح شوف شغلك منك ليها'; }
  var pendSeen = -1, pendBanner = null;
  function staffWatch() {
    if (!ME.staff || window.__smWatch) return; window.__smWatch = 1;
    var base = document.title;
    var lastKey = ''; try { lastKey = localStorage.getItem('smsm-pend-seen') || ''; } catch (e) {}
    function paint(n, ids) {
      if (fab) { var b = fab.querySelector('.sm-badge'); if (b) b.remove(); if (n > 0) fab.appendChild(el('span', { class: 'sm-badge', text: String(n) })); }
      document.title = (n > 0 ? '(' + n + ') ' : '') + base;
      if (pendBanner) { pendBanner.remove(); pendBanner = null; }
      if (n > 0 && PAGE !== 'admin') {
        pendBanner = el('a', { class: 'smx sm-pendbar', href: BASE + 'admin/', text: '🔔 ' + MSG() + ' (' + n + ')' });
        document.body.appendChild(pendBanner);
      }
      var key = ids.join(',');
      if (n > 0 && key !== lastKey) {
        var fresh = ids.filter(function (i) { return lastKey.indexOf(i) < 0; }).length;
        if (fresh > 0 || pendSeen === -1) {
          toast('🔔 ' + MSG());
          try { if (window.Notification && Notification.permission === 'granted' && document.hidden) new Notification('طلب إضافة جديد', { body: MSG(), tag: 'smsm-pend' }); } catch (e) {}
        }
      }
      lastKey = key; try { localStorage.setItem('smsm-pend-seen', key); } catch (e) {}
      pendSeen = n;
    }
    function check() {
      if (document.hidden && pendSeen !== -1) return;
      sb.rpc('admin_pending_users').then(function (x) {
        if (x.error || !x.data) return;
        paint(x.data.length, x.data.map(function (u) { return String(u.id); }));
      }, function () {});
    }
    function pushPrompt() {
      var done = ''; try { done = localStorage.getItem('smsm-push') || localStorage.getItem('smsm-push-no') || ''; } catch (e) {}
      if (done || !pushSupported() || Notification.permission === 'denied' || document.querySelector('.sm-pushask')) return;
      try { localStorage.setItem('smsm-push-no', '1'); } catch (e) {}   /* shown once per device */
      var box = el('div', { class: 'smx sm-overlay sm-pushask' }); var card = el('div', { class: 'sm-card' }); box.appendChild(card);
      card.appendChild(el('h2', { text: '🔔 فعّل إشعارات طلبات التسجيل' }));
      card.appendChild(el('p', { text: 'عشان يوصلك إشعار على الجهاز ده أول ما طالب جديد يسجّل، فعّل الإشعارات. هتدوس "سماح" مرة واحدة بس.' }));
      card.appendChild(el('div', { style: 'display:flex;gap:10px;margin-top:14px;flex-wrap:wrap' }, [
        el('button', { class: 'sm-btn', type: 'button', text: 'فعّل الإشعارات', onclick: function () { box.remove(); enablePush(); } }),
        el('button', { class: 'sm-btn light', type: 'button', text: 'مش دلوقتي', onclick: function () { try { localStorage.setItem('smsm-push-no', '1'); } catch (e) {} box.remove(); } })]));
      document.body.appendChild(box);
    }
    window.__smPushPrompt = pushPrompt;
    try { if (pushSupported() && Notification.permission === 'granted' && localStorage.getItem('smsm-push')) enablePush(); else setTimeout(pushPrompt, 1200); } catch (e) {}
    check(); setInterval(check, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  }
  function enter() {
    if (ME.must_reset) { showResetGate(); skReady(); return; }
    if (ME.banned) { showBanned(); skReady(); return; }
    if (!ME.staff && !ME.approved) { showPending(); skReady(); return; }
    try {
      drawFab();
      staffWatch();
      if (!ME.staff) setTimeout(pushPromptAll, 1500);
      syncCurriculum();
      if (PAGE === 'study') { new MutationObserver(function () { applyCurriculum(); }).observe(document.body, { subtree: true, childList: true }); }
      if (PAGE === 'home') homeRow();
      if (PAGE === 'exams') startTracker();
      if (PAGE === 'forum') forumPage();
      if (PAGE === 'mistakes') mistakesPage();
      if (PAGE === 'admin') adminPage();
    } catch (e) { console.warn('smsm: page setup', e); }   /* a page bug must never sign the student out */
    skReady();
  }
  /* quick sign-in: the session lives on this device (localStorage 'smsm-auth', auto-refreshing), so a returning student goes straight in.
     Only a real auth failure (revoked/deleted account, bad refresh token) signs out; a network blip never does. */
  function recheck() {
    sb.from('profiles').select('approved,banned,must_reset_password').eq('id', ME.id).maybeSingle().then(function (x) {
      if (x.error) { if (isAuthErr(x.error)) { clearMeCache(); sb.auth.signOut().then(function () { location.reload(); }); } return; }
      var p = x.data;
      if (!p || p.banned === true || (!ME.staff && p.approved !== true)) { clearMeCache(); location.reload(); return; }
      if (p.must_reset_password === true && !ME.must_reset) { ME.must_reset = true; showResetGate(); }
    }, function () {});
  }
  function boot() {
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
    sb.auth.getSession().then(function (r) {
      var s = r.data && r.data.session;
      if (!s) { if (r.error && !isAuthErr(r.error) && localStorage.getItem('smsm-auth')) showOffline(); else { showGate(); skReady(); } return; }
      var touch = function () { sb.rpc('touch_me').then(function () {}, function () {}); };
      touch(); setInterval(function () { touch(); if (ME) recheck(); }, 5 * 60 * 1000);
      loadMe(s).then(enter).catch(function (e) {
        if (isAuthErr(e)) { clearMeCache(); sb.auth.signOut().then(function () { showGate(); skReady(); }); return; }
        if (ME) { enter(); return; }          /* offline but this device is known: use the saved profile */
        showOffline();
      });
    }, function () { showOffline(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
