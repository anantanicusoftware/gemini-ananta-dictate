/* Ananta shared words add-on
   Put this file next to the dictation page on GitHub and add ONE line before </body> of the page:
       <script src="ananta-words-addon.js"></script>
   It works on the Gemini page and on the ChatGPT page. Both then use the same common words:
   upload a words file, or sync the words saved in the NICU app. */
(function () {
  // OPTIONAL: paste the NICU app web link (the one ending /exec) between the quotes to sync words automatically.
  var APP_URL = '';

  var KEY = 'ananta_shared_words_v1', GEM_KEY = 'ananta_nicu_settings_v1';
  var isGemini = !!document.getElementById('tab-settings'), isGpt = !!document.getElementById('vnotes');
var DICT_EN = [
  [/\bmarrow\s*pen[ae]m\b/gi, 'meropenem'], [/\bmerrow\s*pen[ae]m\b/gi, 'meropenem'], [/\bleave\s+only\b/gi, 'levofloxacin'],
  [/\bcholesterol\b/gi, 'colistin'], [/\bcoalistin\b/gi, 'colistin'], [/\bpip\s*taz\b/gi, 'piperacillin-tazobactam'],
  [/\bamika\s*sin\b/gi, 'amikacin'], [/\bvanco\b/gi, 'vancomycin'], [/\bcefo\b/gi, 'cefotaxime'], [/\blevi\b/gi, 'levetiracetam'],
  [/\bcapnia\b/gi, 'caffeine'], [/\bsee\s*pap\b/gi, 'CPAP'], [/\bhigh\s*flow\b/gi, 'HFNC'], [/\boscillator\b/gi, 'HFOV'],
  [/\brtf\b/gi, 'RT feed'], [/\btube\s+feed\b/gi, 'RT feed'], [/\brt\s+feeding\b/gi, 'RT feed'], [/\ball\s+stable\b/gi, 'stable'],
  [/\bno\s+change\b/gi, 'stable'], [/\bsat\s+in\s+room\s+air\b/gi, 'SpO2 in air'], [/\bsat\s+in\s+air\b/gi, 'SpO2 in air'],
  [/\bsat\b/gi, 'SpO2'], [/\bpercent\b/gi, '%'], [/\bupgrade\s+rt\s+feed\s+to\b/gi, 'increase RT feed to'],
  [/\bupgrade\s+rt\s+feed\b/gi, 'increase RT feed'], [/\binj\.?\s+/gi, 'injection '], [/\bapnea\b/gi, 'apnoea']
];
var DICT_GU = [
  [/(સી\.?\s*પી\.?\s*એ\.?\s*પી\.?|સી\s*પેપ|સિ\s*પેપ|સીપેપ|સિપેપ|શીપેપ|see\s*pap|c\s*pap|cpap)/gi, 'CPAP'],
  [/(એન\.?\s*આઈ\.?\s*સી\.?\s*યુ\.?|એન\s*આઇ\s*સી\s*યુ|નિકુ|નીકુ|નિક્યુ|નીક્યુ|એનાઈસીયુ|nicu)/gi, 'NICU'],
  [/(પી\.?\s*આઈ\.?\s*સી\.?\s*યુ\.?|પી\s*આઇ\s*સી\s*યુ|પિકુ|પીકુ|પિક્યુ|પીક્યુ|picu)/gi, 'PICU'],
  [/(ક્લીનીંગ|ક્લીન|કલીન|ક્લિન|કલિન)/gi, function (m) { return m === 'ક્લીનીંગ' ? 'cleaning' : 'Clean'; }],
  [/(સેપ્ટિકલ|સેપ્ટિક|સેપ્ટીક|સેપટિક|સેપટીક)/gi, 'Septic'],
  [/(સ્ટેબલ છે|સ્ટેબલ્સ|સ્ટેબલ)/gi, function (m) { return m === 'સ્ટેબલ છે' ? 'Stable છે' : 'Stable'; }],
  [/(સક્શનિંગ|સકશનિંગ|સક્શનીંગ|સકશનીંગ|સક્શન|સકશન|સક્ષન|શક્શન)/gi, 'suction'],
  [/(આર\.?\s*ટી\.?\s*ફીડિંગ|આર\.?\s*ટી\.?\s*ફીડ|rt\s*ફીડ)/gi, 'RT feed'],
  [/(ફીડિંગ|ફિડિંગ|ફીડીંગ|ફિડીંગ|ફીડીગ|ફિડીગ)/gi, 'feeding'],
  [/(આર\.?\s*બી\.?\s*એસ\.?|આરબીએસ)/gi, 'RBS'],
  [/(આઈ\.?\s*વી\.?|આઇ\s*વી)/gi, 'IV'],
  [/(એચ\.?\s*એફ\.?\s*એન\.?\s*સી\.?|હાઈ\s*ફ્લો|હાઇ\s*ફ્લો)/gi, 'HFNC'],
  [/(એફ\.?\s*આઈ\.?\s*ઓ\.?\s*ટુ|એફઆઈઓ૨|એફઆઇઓ2)/gi, 'FiO2'],
  [/(એસ\.?\s*પી\.?\s*ઓ\.?\s*ટુ|એસપીઓ૨)/gi, 'SpO2'],
  [/(ઓક્સિજન|ઓક્સીજન|ઓટુ)/gi, 'O2']
];

  function empty() { return { enChips: [], guChips: [], fixRules: [] }; }
  function read(key) {
    var c = empty();
    try { var s = JSON.parse(localStorage.getItem(key) || 'null'); if (s) { if (Array.isArray(s.enChips)) c.enChips = s.enChips; if (Array.isArray(s.guChips)) c.guChips = s.guChips; if (Array.isArray(s.fixRules)) c.fixRules = s.fixRules; } } catch (e) { }
    return c;
  }
  var STORE = isGemini ? GEM_KEY : KEY;
  function write(c) { try { localStorage.setItem(STORE, JSON.stringify(c)); } catch (e) { } }
  function cl(s, n) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n); }
  // merge incoming words into c; returns how many things were new
  function merge(c, inc) {
    var n = 0; inc = inc || {};
    [['enChips'], ['guChips']].forEach(function (k) {
      (Array.isArray(inc[k[0]]) ? inc[k[0]] : []).forEach(function (t) { t = cl(t, 100); if (t && c[k[0]].indexOf(t) < 0) { c[k[0]].push(t); n++; } });
    });
    (Array.isArray(inc.fixRules) ? inc.fixRules : []).forEach(function (r) {
      if (!r) return; var h = cl(r.heard, 60), f = cl(r.fixed, 80), s = ['both', 'en', 'gu'].indexOf(r.scope) < 0 ? 'both' : r.scope;
      if (!h || !f) return;
      var ex = c.fixRules.filter(function (x) { return String(x.heard).toLowerCase() === h.toLowerCase() && x.scope === s; })[0];
      if (ex) { if (ex.fixed !== f) { ex.fixed = f; n++; } } else { c.fixRules.push({ heard: h, fixed: f, scope: s }); n++; }
    });
    return n;
  }
  function parse(txt) {
    var t = String(txt || '').trim(); if (!t) return null;
    if (t.charAt(0) === '{') { try { return JSON.parse(t); } catch (e) { return null; } }
    var cfg = empty();
    t.split(/\r?\n/).forEach(function (l) {
      l = l.trim(); if (!l || l.charAt(0) === '#') return;
      var m = /^chip\s*(en|gu)?\s*:\s*(.+)$/i.exec(l);
      if (m) { (m[1] && m[1].toLowerCase() === 'gu' ? cfg.guChips : cfg.enChips).push(m[2].trim()); return; }
      m = /^fix\s*(en|gu|both)?\s*:\s*(.+?)\s*(?:=>|->|=|\u2192)\s*(.+)$/i.exec(l);
      if (m) cfg.fixRules.push({ heard: m[2].trim(), fixed: m[3].trim(), scope: (m[1] || 'both').toLowerCase() });
    });
    return cfg.enChips.length || cfg.guChips.length || cfg.fixRules.length ? cfg : null;
  }
  function esc(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function custom(text, scope) {
    var out = text, c = read(STORE);
    c.fixRules.forEach(function (r) { if (r && r.heard && r.fixed && (r.scope === 'both' || r.scope === scope)) { try { out = out.replace(new RegExp(esc(r.heard.trim()), 'gi'), r.fixed); } catch (e) { } } });
    return out;
  }
  function fixEn(t) { var o = t || ''; DICT_EN.forEach(function (r) { o = o.replace(r[0], r[1]); }); return custom(o, 'en'); }
  function fixGu(t) { var o = t || ''; DICT_GU.forEach(function (r) { o = o.replace(r[0], r[1]); }); return custom(o, 'gu'); }
  function fixLines(t, gu) { return String(t || '').split('\n').map(function (l) { return (gu ? fixGu(l) : fixEn(l)).replace(/[ \t]+/g, ' ').replace(/^ | $/g, ''); }).join('\n'); }

  // ---- words from the NICU app (JSONP, so no browser blocking) ----
  function sync(cb) {
    if (!APP_URL) { cb('Set APP_URL at the top of ananta-words-addon.js first.'); return; }
    var name = '__anantaWords' + Date.now(), s = document.createElement('script'), done = false;
    function end(err, d) { if (done) return; done = true; try { delete window[name]; } catch (e) { window[name] = undefined; } if (s.parentNode) s.parentNode.removeChild(s); cb(err, d); }
    window[name] = function (d) { end(null, d); };
    s.onerror = function () { end('Could not reach the app. It must be shared with Anyone.'); };
    setTimeout(function () { end('The app did not answer.'); }, 12000);
    s.src = APP_URL + (APP_URL.indexOf('?') < 0 ? '?' : '&') + 'words=1&callback=' + name;
    document.head.appendChild(s);
  }
  // add words; on the Gemini page the page is reloaded so its own chips and fixes show them
  function apply(inc, quiet) {
    var c = read(STORE), n = merge(c, inc);
    if (n) { write(c); if (isGemini) { if (!quiet) alert(n + ' new words added. The page will reload.'); location.reload(); return n; } }
    refresh(); return n;
  }

  // ---- bed layout: PM-JAY beds, or the full NICU beds (same as the NICU app) ----
  var LAY_KEY = 'ananta_bed_layout_v1';
  var LAYOUTS = { pmjay: [["NICU", ["NICU 1", "NICU 2", "NICU 3", "NICU 4", "NICU 5", "NICU 6", "NICU 7", "NICU 8", "NICU 9", "NICU 10", "NICU 11", "NICU 12"]], ["PICU", ["PICU 1", "PICU 2"]], ["WARD", ["WARD 1", "WARD 2", "WARD 3", "WARD 4", "WARD 5", "WARD 6"]]], full: [["Clean NICU", ["BED 1", "BED 2", "BED 3", "BED 4", "BED 5", "BED 6", "BED 7", "BED 8", "BED 9", "BED 10"]], ["Septic NICU", ["BED 11", "BED 12", "BED 13", "BED 14", "BED 15", "BED 16"]], ["Stable NICU", ["BED 21", "BED 22", "BED 23", "BED 24", "BED 25", "BED 26", "BED 27", "BED 28", "BED 29", "BED 30"]], ["PICU", ["BED 31", "BED 32", "BED 33", "BED 34"]], ["Ward", ["ROOM 301 A", "ROOM 301 B", "ROOM 302 A", "ROOM 302 B", "ROOM 303 A", "ROOM 303 B", "ROOM 303 C", "ROOM 304 A", "ROOM 304 B", "ROOM 305 A", "ROOM 305 B", "ROOM 306 A", "ROOM 306 B", "ROOM 307 A", "ROOM 307 B"]]] };
  function layout() { var v = ''; try { v = localStorage.getItem(LAY_KEY); } catch (e) { } return LAYOUTS[v] ? v : 'pmjay'; }
  function setLayout(m) { if (!LAYOUTS[m]) return; try { localStorage.setItem(LAY_KEY, m); } catch (e) { } applyLayout(); var s = document.getElementById('aw_layout'); if (s) s.value = m; }
  function applyLayout() {
    var groups = LAYOUTS[layout()], sel = document.getElementById('bedSelect');
    if (sel) {   // Gemini page
      sel.innerHTML = '<option value="">-- Select Bed ID (optional) --</option>' + groups.map(function (g) { return '<optgroup label="' + g[0] + '">' + g[1].map(function (b) { return '<option>' + b + '</option>'; }).join('') + '</optgroup>'; }).join('');
    }
    var ids = ['vbed', 'hbed', 'dbed'].filter(function (i) { return document.getElementById(i); });
    if (ids.length) {   // ChatGPT page: suggestions while typing
      var dl = document.getElementById('aw_beds');
      if (!dl) { dl = document.createElement('datalist'); dl.id = 'aw_beds'; document.body.appendChild(dl); }
      dl.innerHTML = groups.map(function (g) { return g[1].map(function (b) { return '<option value="' + b + '">' + g[0] + '</option>'; }).join(''); }).join('');
      ids.forEach(function (i) { document.getElementById(i).setAttribute('list', 'aw_beds'); });
    }
  }

  // ---- panel ----
  var panel, msg;
  function counts() { var c = read(STORE); return c.enChips.length + ' chips (English), ' + c.guChips.length + ' chips (ગુજરાતી), ' + c.fixRules.length + ' fixes'; }
  function say(t) { if (msg) msg.textContent = t; }
  function buildPanel() {
    var btn = document.createElement('button');
    btn.textContent = 'Words'; btn.type = 'button';
    btn.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:9999;padding:9px 14px;border:0;border-radius:999px;background:#0f766e;color:#fff;font-weight:700;box-shadow:0 2px 8px rgba(0,0,0,.3)';
    panel = document.createElement('div');
    panel.style.cssText = 'display:none;position:fixed;left:8px;right:8px;bottom:58px;max-width:520px;max-height:75vh;overflow:auto;z-index:9999;background:#fff;color:#111;border:1px solid #94a3b8;border-radius:12px;padding:12px;box-shadow:0 6px 24px rgba(0,0,0,.3);font:14px Arial,sans-serif';
    panel.innerHTML = '<b>Common words</b><div id="aw_c" style="color:#475569;margin:4px 0 8px"></div>' +
      '<div style="margin:0 0 8px">Bed list: <select id="aw_layout"><option value="pmjay">PM-JAY beds (NICU 1-12, PICU 1-2, WARD 1-6)</option><option value="full">Full NICU beds (BED 1-34 and rooms)</option></select></div>' +
      '<div>Upload a words file (.json or .txt)</div><input type="file" id="aw_f" accept=".json,.txt,.csv" style="margin:4px 0 8px;max-width:100%">' +
      '<textarea id="aw_t" placeholder="Or paste words here&#10;chip en: inj vancomycin 15 mg/kg&#10;chip gu: દર ૩ કલાકે feeding&#10;fix: merro = meropenem" style="width:100%;min-height:80px;box-sizing:border-box"></textarea>' +
      '<div style="margin-top:6px;display:flex;flex-wrap:wrap;gap:6px"><button type="button" id="aw_add">Add pasted words</button><button type="button" id="aw_sync">Get words from the NICU app</button><button type="button" id="aw_dl">Download words file</button><button type="button" id="aw_clr">Clear shared words</button><button type="button" id="aw_x">Close</button></div>' +
      '<div id="aw_m" style="margin-top:8px;color:#0f766e"></div>';
    document.body.appendChild(btn); document.body.appendChild(panel);
    msg = panel.querySelector('#aw_m');
    panel.querySelector('#aw_layout').value = layout();
    panel.querySelector('#aw_layout').onchange = function () { setLayout(this.value); say('Bed list changed.'); };
    btn.onclick = function () { panel.style.display = panel.style.display === 'none' ? 'block' : 'none'; panel.querySelector('#aw_c').textContent = counts(); };
    panel.querySelector('#aw_x').onclick = function () { panel.style.display = 'none'; };
    panel.querySelector('#aw_add').onclick = function () { var j = parse(panel.querySelector('#aw_t').value); if (!j) { say('That is not a valid words list.'); return; } var n = apply(j); say(n + ' new words added.'); panel.querySelector('#aw_t').value = ''; panel.querySelector('#aw_c').textContent = counts(); };
    panel.querySelector('#aw_f').onchange = function () {
      var f = this.files && this.files[0]; if (!f) return; var r = new FileReader();
      r.onload = function () { var j = parse(r.result); if (!j) { say('That is not a valid words file.'); return; } var n = apply(j); say(n + ' new words added.'); panel.querySelector('#aw_c').textContent = counts(); };
      r.readAsText(f);
    };
    panel.querySelector('#aw_sync').onclick = function () { say('Getting words...'); sync(function (err, d) { if (err) { say(err); return; } if (d && d.mode) setLayout(d.mode); var n = apply(d); say(n + ' new words from the app.'); panel.querySelector('#aw_c').textContent = counts(); }); };
    panel.querySelector('#aw_dl').onclick = function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(read(STORE), null, 2)], { type: 'application/json' })); a.download = 'ananta-words.json'; document.body.appendChild(a); a.click(); a.remove(); };
    panel.querySelector('#aw_clr').onclick = function () { if (!confirm('Delete all shared words on this device?')) return; write(empty()); say('Cleared.'); panel.querySelector('#aw_c').textContent = counts(); if (isGemini) location.reload(); else refresh(); };
  }

  // ---- ChatGPT page: chips, Fix terms, and fixes before text is prepared ----
  var bars = [];
  function appendTo(id, txt, gu) { var ta = document.getElementById(id), v = ta.value.replace(/\s+$/, ''); ta.value = v + (v ? (gu ? ' ' : (/[,;]$/.test(v) ? ' ' : ', ')) : '') + txt; ta.focus(); }
  function barFor(id, langs) {
    var ta = document.getElementById(id); if (!ta) return;
    var bar = document.createElement('div'); bar.style.cssText = 'margin:6px 0';
    ta.parentNode.insertBefore(bar, ta.nextSibling); bars.push({ id: id, bar: bar, langs: langs });
  }
  function chip(label, fn) { var b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.style.cssText = 'margin:2px;padding:4px 9px;border:1px solid #0284c7;background:#f0f9ff;color:#0369a1;border-radius:8px;font-size:13px'; b.onclick = fn; return b; }
  function refresh() {
    if (!isGpt) return;
    var c = read(STORE);
    bars.forEach(function (x) {
      x.bar.innerHTML = '';
      var fx = chip('Fix terms', function () { var ta = document.getElementById(x.id); ta.value = fixLines(fixLines(ta.value, false), x.langs.indexOf('en') < 0); });
      fx.style.cssText += ';background:#0f766e;color:#fff;border-color:#0f766e'; x.bar.appendChild(fx);
      x.langs.forEach(function (lg) { (lg === 'gu' ? c.guChips : c.enChips).forEach(function (t) { x.bar.appendChild(chip(t, function () { appendTo(x.id, t, lg === 'gu'); })); }); });
    });
  }
  function wrapFix() {
    function fixField(id, gu) { var ta = document.getElementById(id); if (ta && ta.value) ta.value = fixLines(ta.value, gu); }
    [['makeVitals', function () { fixField('vnotes', false); }], ['prepareHandover', function () { fixField('hraw', true); }], ['prepareDoctor', function () { fixField('draw', false); fixField('draw', true); }]].forEach(function (p) {
      var orig = window[p[0]]; if (typeof orig !== 'function') return;
      window[p[0]] = function () { p[1](); return orig.apply(this, arguments); };
    });
  }
  function start() {
    if (!isGemini && !isGpt) return;
    buildPanel();
    if (isGpt) { barFor('vnotes', ['en']); barFor('hraw', ['gu']); barFor('draw', ['en', 'gu']); wrapFix(); refresh(); }
    applyLayout();
    if (APP_URL) sync(function (err, d) { if (!err && d) { if (d.mode) setLayout(d.mode); apply(d, true); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
