(function () {
  Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
  Chart.defaults.color = '#3b4a42';
  Chart.defaults.locale = 'fr-FR';
  var S = FMERBOZ.spi, DATES = F.dates(S), N = S.n;
  var COM = FMERBOZ.communes.features.map(function (f) { return f.properties; }).sort(function (a, b) { return a.Nom.localeCompare(b.Nom); });
  var BERCEAU = COM.filter(function (p) { return p.berceau; });
  var params = new URLSearchParams(location.search), comURL = params.get('commune');
  var graphs = {};
  function graph(id, cfg) { if (graphs[id]) graphs[id].destroy(); graphs[id] = new Chart(document.getElementById(id), cfg); return graphs[id]; }
  function telecharger(nom, txt) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + txt], { type: 'text/csv;charset=utf-8' })); a.download = nom; a.click(); }

  /* ---------- onglets */
  var ong = document.getElementById('onglets'), vus = {};
  function onglet(id) {
    if (!document.getElementById('s-' + id)) id = 'spi';
    [].forEach.call(ong.children, function (b) { b.classList.toggle('actif', b.dataset.id === id); });
    ['spi', 'fourrage', 'elevage'].forEach(function (k) { document.getElementById('s-' + k).hidden = k !== id; });
    if (!vus[id]) { vus[id] = true; ({ spi: spi, fourrage: fourrage, elevage: elevage })[id](); }
  }
  ong.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) location.hash = b.dataset.id; });
  window.addEventListener('hashchange', function () { onglet(location.hash.slice(1)); });

  /* ---------- pluie : normale 1991-2020 et rapport des 12 derniers mois */
  function normale(P) { var s = Array(12).fill(0), n = Array(12).fill(0); DATES.forEach(function (d, i) { if (d[0] >= 1991 && d[0] <= 2020 && P[i] !== null) { s[d[1]] += P[i]; n[d[1]]++; } }); return s.map(function (v, m) { return v / n[m]; }); }
  function rapportPluie(nom) {
    var P = S.series[nom].P, nm = normale(P), p12 = 0, n12 = 0;
    for (var i = N - 12; i < N; i++) { p12 += P[i]; n12 += nm[DATES[i][1]]; }
    return { p12: p12, n12: n12, r: p12 / n12 };
  }
  function facteurPluie(nom) { return Math.max(0.4, Math.min(1.3, rapportPluie(nom).r)); }

  /* ===================== SPI ===================== */
  function spi() {
    var sel = document.getElementById('spi-com');
    sel.innerHTML = ['Zone d\'étude'].concat(COM.map(function (p) { return p.Nom; })).map(function (n) { return '<option value="' + F.esc(n) + '">' + (n === 'Zone d\'étude' ? 'Zone d\'étude (berceau)' : F.nomCommune(n)) + '</option>'; }).join('');
    if (comURL && S.series[comURL]) sel.value = comURL;
    document.getElementById('spi-src').textContent = 'Source : ' + S.source;
    ['spi-com', 'spi-k', 'spi-per'].forEach(function (id) { document.getElementById(id).addEventListener('change', majSPI); });
    document.getElementById('spi-csv').addEventListener('click', function () {
      var nom = sel.value, s = S.series[nom], l = ['mois;pluie_mm;SPI3;SPI6;SPI12'];
      DATES.forEach(function (d, i) { l.push(d[0] + '-' + String(d[1] + 1).padStart(2, '0') + ';' + [s.P[i], s.SPI3[i], s.SPI6[i], s.SPI12[i]].map(function (v) { return v === null ? '' : String(v).replace('.', ','); }).join(';')); });
      telecharger('SPI_' + nom.replace(/\W+/g, '_') + '.csv', l.join('\n'));
    });
    majSPI();
  }
  function majSPI() {
    var nom = document.getElementById('spi-com').value, k = document.getElementById('spi-k').value, per = +document.getElementById('spi-per').value;
    var s = S.series[nom], i0 = per ? N - per : 0, lab = [], val = [], col = [];
    for (var i = i0; i < N; i++) { lab.push(F.mois[DATES[i][1]] + ' ' + DATES[i][0]); val.push(s[k][i]); col.push(F.classeSPI(s[k][i]).c); }
    var nomAff = nom === 'Zone d\'étude' ? 'la zone d\'étude' : F.nomCommune(nom);
    document.getElementById('spi-titre').textContent = k.replace('SPI', 'SPI-') + ' mensuel pour ' + nomAff;
    graph('g-spi', { type: 'bar', data: { labels: lab, datasets: [{ data: val, backgroundColor: col, borderWidth: 0, barPercentage: 1, categoryPercentage: 1 }] },
      options: { maintainAspectRatio: false, animation: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: function (c) { return F.fmt(c.raw, 2) + ' · ' + F.classeSPI(c.raw).l; } } } },
        scales: { y: { suggestedMin: -2.5, suggestedMax: 2.5, title: { display: true, text: 'SPI' } }, x: { ticks: { maxTicksLimit: 12, autoSkip: true, maxRotation: 0 } } } } });
    var d = DATES[N - 1], rp = rapportPluie(nom);
    document.getElementById('spi-kpi').innerHTML = ['SPI3', 'SPI6', 'SPI12'].map(function (x) { var v = s[x][N - 1], c = F.classeSPI(v); return '<div class="kpi" style="border-left:6px solid ' + c.c + '"><b>' + F.fmt(v, 2) + '</b><span>' + x.replace('SPI', 'SPI-') + ' fin ' + F.mois[d[1]] + ' ' + d[0] + ' : ' + c.l + '</span></div>'; }).join('') +
      '';
    document.getElementById('spi-kpi').insertAdjacentHTML('beforeend', '');
    var nm = normale(s.P), lb = [], pp = [], nn = [];
    for (var j = N - 24; j < N; j++) { lb.push(F.mois[DATES[j][1]] + ' ' + String(DATES[j][0]).slice(2)); pp.push(s.P[j]); nn.push(+nm[DATES[j][1]].toFixed(1)); }
    graph('g-pluie', { type: 'bar', data: { labels: lb, datasets: [{ type: 'line', label: 'Normale 1991-2020', data: nn, borderColor: '#8C5A2B', backgroundColor: '#8C5A2B', pointRadius: 2, tension: .3 }, { label: 'Pluie mensuelle (mm)', data: pp, backgroundColor: '#5b9bd5' }] },
      options: { maintainAspectRatio: false, animation: false, plugins: { legend: { position: 'bottom' }, subtitle: { display: true, text: '12 derniers mois : ' + F.fmt(rp.p12) + ' mm pour une normale de ' + F.fmt(rp.n12) + ' mm (' + F.fmt(rp.r * 100) + ' %)' } }, scales: { y: { title: { display: true, text: 'mm' } } } } });
    var an = [];
    DATES.forEach(function (dd, i) { if (dd[1] === 7 && isFinite(s.SPI12[i]) && s.SPI12[i] !== null) an.push([(dd[0] - 1) + '-' + dd[0], s.SPI12[i]]); });
    an.sort(function (a, b) { return a[1] - b[1]; });
    document.getElementById('spi-annees').innerHTML = '<tr><th>Campagne (sept.-août)</th><th>SPI-12</th><th>Classe</th></tr>' + an.slice(0, 10).map(function (a) { var c = F.classeSPI(a[1]); return '<tr><td>' + a[0] + '</td><td class="n">' + F.fmt(a[1], 2) + '</td><td><i style="display:inline-block;width:12px;height:12px;background:' + c.c + ';margin-right:6px"></i>' + c.l + '</td></tr>'; }).join('');
  }

  /* ===================== FOURRAGE ===================== */
  function fourrage() {
    document.getElementById('f-per').addEventListener('change', majF);
    document.getElementById('f-pluie').addEventListener('change', majF);
    majF();
  }
  function majF() {
    var L = document.getElementById('f-per').value === 'berceau' ? BERCEAU : COM, adj = document.getElementById('f-pluie').checked;
    var lab = L.map(function (p) { return F.nomCommune(p.Nom); });
    var lig = L.map(function (p) { return p.ms_ligneux_kg * 0.45; }), gl = L.map(function (p) { return p.glands_kg * 0.85; });
    var her = L.map(function (p) { return p.ms_herbe_kg * 0.65 * (adj ? facteurPluie(p.Nom) : 1); });
    var r1 = function (a) { return a.map(function (v) { return Math.round(v); }); };
    graph('g-offre', { type: 'bar', data: { labels: lab, datasets: [{ label: 'Herbe', data: r1(her), backgroundColor: '#a7c957' }, { label: 'Ligneux (broutage)', data: r1(lig), backgroundColor: '#386641' }, { label: 'Glands', data: r1(gl), backgroundColor: '#8C5A2B' }] },
      options: { maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, scales: { x: { stacked: true }, y: { stacked: true, title: { display: true, text: 'UF / ha / an' } } } } });
    graph('g-cap', { type: 'bar', data: { labels: lab, datasets: [{ label: 'Forêt', data: r1(L.map(function (p) { return p.VOZ_foret; })), backgroundColor: '#386641' }, { label: 'Parcours', data: r1(L.map(function (p) { return p.VOZ_parcours; })), backgroundColor: '#e9c46a' }, { label: 'Chaumes', data: r1(L.map(function (p) { return p.VOZ_chaumes; })), backgroundColor: '#bc8a5f' }] },
      options: { maintainAspectRatio: false, indexAxis: 'y', plugins: { legend: { position: 'bottom' } }, scales: { x: { stacked: true, title: { display: true, text: 'vaches Oulmès-Zaër (capacité théorique)' } }, y: { stacked: true, ticks: { autoSkip: false } } } } });
    var UC = { U1: '#1B5E20', U2: '#8DB35A', U3: '#D7301F', U4: '#E9C46A', U5: '#3C6E8F' }, UL = { U1: 'U1 Forêt dense', U2: 'U2 Forêt claire', U3: 'U3 Régénération sensible', U4: 'U4 Matorral', U5: 'U5 Reboisement' };
    graph('g-unites', { type: 'bar', data: { labels: lab, datasets: Object.keys(UC).map(function (u) { return { label: UL[u], data: r1(L.map(function (p) { return p[u] || 0; })), backgroundColor: UC[u] }; }) },
      options: { maintainAspectRatio: false, indexAxis: 'y', plugins: { legend: { position: 'bottom' } }, scales: { x: { stacked: true, title: { display: true, text: 'ha' } }, y: { stacked: true, ticks: { autoSkip: false } } } } });
    var h = '<tr><th>Commune</th><th>Surface (ha)</th><th>Boisement IFN</th><th>Herbe (UF/ha)</th><th>Ligneux (UF/ha)</th><th>Glands (UF/ha)</th><th>Pluie 12 mois / normale</th><th>Capacité (vaches OZ)</th><th>vaches / 100 ha</th></tr>';
    L.forEach(function (p, i) { h += '<tr><td>' + F.nomCommune(p.Nom) + '</td><td class="n">' + F.fmt(p.ha) + '</td><td class="n">' + F.fmt(p.taux_boisement) + ' %</td><td class="n">' + F.fmt(her[i]) + '</td><td class="n">' + F.fmt(lig[i]) + '</td><td class="n">' + F.fmt(gl[i]) + '</td><td class="n">' + F.fmt(rapportPluie(p.Nom).r * 100) + ' %</td><td class="n">' + F.fmt(p.VOZ_total) + '</td><td class="n">' + F.fmt(p.VOZ_100ha, 1) + '</td></tr>'; });
    document.getElementById('f-tab').innerHTML = h;
  }

  /* ===================== ÉLEVAGE ===================== */
  var CLE = 'fmerboz_effectifs_v1', EFF = {};
  try { EFF = JSON.parse(localStorage.getItem(CLE) || '{}'); } catch (e) { EFF = {}; }
  function sauver() { try { localStorage.setItem(CLE, JSON.stringify(EFF)); } catch (e) { } }
  var VE = 0.75, UF_BASE = 0.041 * Math.pow(300, 0.75) * 1.2 * 365, DEF_BASE = 0.15;
  function capacite(p, o) {
    var ufAn = 0.041 * Math.pow(o.pv, 0.75) * 1.2 * 365, k = UF_BASE / ufAn * o.mob;
    var fp = o.pluie ? facteurPluie(p.Nom) : 1;
    var foret = p.VOZ_foret * (1 - o.def) / (1 - DEF_BASE) * (0.5 + 0.5 * fp);   // moitié herbe sensible à la pluie (hypothèse)
    var parc = p.VOZ_parcours * fp, chau = p.VOZ_chaumes * fp;
    return { foret: foret * k, parc: parc * k, chau: chau * k, total: (foret + parc + chau) * k, ufAn: ufAn };
  }
  function opts() {
    var o = { pv: +document.getElementById('e-pv').value, mob: +document.getElementById('e-mob').value / 100, def: +document.getElementById('e-def').value / 100, pluie: document.getElementById('e-pluie').checked };
    document.getElementById('e-pv-v').textContent = o.pv; document.getElementById('e-mob-v').textContent = Math.round(o.mob * 100) + ' %'; document.getElementById('e-def-v').textContent = Math.round(o.def * 100) + ' %';
    return o;
  }
  function elevage() {
    if (comURL) { var c = COM.filter(function (p) { return p.Nom === comURL; })[0]; if (c && !c.berceau) document.getElementById('e-per').value = 'tout'; }
    ['e-per', 'e-pv', 'e-mob', 'e-def', 'e-pluie'].forEach(function (id) { document.getElementById(id).addEventListener('input', majE); });
    document.getElementById('e-tab').addEventListener('change', function (e) {
      if (!e.target.dataset.nom) return; var v = parseFloat(String(e.target.value).replace(/\s/g, '').replace(',', '.'));
      if (isNaN(v) || v < 0) delete EFF[e.target.dataset.nom]; else EFF[e.target.dataset.nom] = Math.round(v);
      sauver(); majE();
    });
    document.getElementById('e-export').addEventListener('click', function () {
      telecharger('effectifs_bovins_FMERBOZ.csv', 'commune;effectif_tetes\n' + COM.map(function (p) { return p.Nom + ';' + (EFF[p.Nom] === undefined ? '' : EFF[p.Nom]); }).join('\n'));
    });
    document.getElementById('e-import').addEventListener('change', function () {
      var f = this.files[0]; if (!f) return; var r = new FileReader();
      r.onload = function () {
        r.result.replace(/^\ufeff/, '').split(/\r?\n/).slice(1).forEach(function (l) {
          var c = l.split(/[;,\t]/); if (c.length < 2) return; var n = c[0].trim(), v = parseFloat(c[1]);
          var p = COM.filter(function (x) { return x.Nom === n || F.nomCommune(x.Nom) === n; })[0]; if (p && !isNaN(v)) EFF[p.Nom] = Math.round(v);
        }); sauver(); majE();
      }; r.readAsText(f);
    });
    document.getElementById('e-vider').addEventListener('click', function () { EFF = {}; sauver(); majE(); });
    majE();
  }
  function majE() {
    var o = opts(), ber = document.getElementById('e-per').value === 'berceau', L = ber ? BERCEAU : COM;
    var rows = L.map(function (p) { var c = capacite(p, o); return { p: p, c: c, eff: EFF[p.Nom] }; });
    var tot = rows.reduce(function (s, r) { s.cap += r.c.total; if (r.eff !== undefined) { s.eff += r.eff; s.n++; s.capS += r.c.total; } return s; }, { cap: 0, eff: 0, n: 0, capS: 0 });
    var ufAn = rows[0].c.ufAn;
    var k = '<div class="kpi"><b>' + F.fmt(tot.cap) + '</b><span>vaches Oulmès-Zaër : capacité du périmètre avec ces hypothèses (' + F.fmt(ufAn / 365, 2) + ' UF/j par vache)</span></div>';
    if (ber) k += '<div class="kpi"><b>' + F.fmt(15000 * VE) + '</b><span>vaches-équivalent visées par la convention 2023-2030 (15 000 têtes × 0,75) : ' + (tot.cap >= 15000 * VE ? 'couvertes' : 'non couvertes') + ' par la capacité (' + F.fmt(tot.cap / (15000 * VE) * 100) + ' %)</span></div>';
    else k += '<div class="kpi"><b>' + F.fmt(tot.cap / L.reduce(function (s, p) { return s + p.ha; }, 0) * 100, 1) + '</b><span>vaches par 100 ha en moyenne</span></div>';
    if (tot.n) { var veff = tot.eff * VE, ch = veff / tot.capS, def = Math.max(0, veff - tot.capS) * ufAn; k += '<div class="kpi" style="border-left:6px solid ' + (ch > 1 ? '#d7301f' : ch > 0.8 ? '#fc8d59' : '#41ab5d') + '"><b>' + F.fmt(ch * 100) + ' %</b><span>taux de charge des ' + tot.n + ' commune(s) renseignée(s) : ' + F.fmt(tot.eff) + ' têtes déclarées' + (def > 0 ? ' ; déficit ≈ ' + F.fmt(def / 1000) + ' t d\'orge-équivalent par an' : '') + '</span></div>'; }
    else k += '<div class="kpi"><b>–</b><span>Saisissez les effectifs ci-dessous pour calculer le taux de charge et le déficit fourrager.</span></div>';
    document.getElementById('e-kpi').innerHTML = k;
    var lab = rows.map(function (r) { return F.nomCommune(r.p.Nom); });
    graph('g-elev', { type: 'bar', data: { labels: lab, datasets: [
      { label: 'Capacité forêt', data: rows.map(function (r) { return Math.round(r.c.foret); }), backgroundColor: '#386641', stack: 'cap' },
      { label: 'Capacité parcours', data: rows.map(function (r) { return Math.round(r.c.parc); }), backgroundColor: '#e9c46a', stack: 'cap' },
      { label: 'Capacité chaumes', data: rows.map(function (r) { return Math.round(r.c.chau); }), backgroundColor: '#bc8a5f', stack: 'cap' },
      { label: 'Effectif déclaré (vaches-équivalent)', data: rows.map(function (r) { return r.eff === undefined ? null : Math.round(r.eff * VE); }), backgroundColor: '#B0122B', stack: 'eff' }] },
      options: { maintainAspectRatio: false, animation: false, plugins: { legend: { position: 'bottom' } }, scales: { x: { stacked: true }, y: { stacked: true, title: { display: true, text: 'vaches Oulmès-Zaër' } } } } });
    var h = '<tr><th>Commune</th><th>Capacité (vaches)</th><th>Effectif déclaré (têtes)</th><th>Vaches-équivalent</th><th>Taux de charge</th><th></th><th>Déficit (t orge-éq./an)</th></tr>';
    rows.forEach(function (r) {
      var ve = r.eff === undefined ? null : r.eff * VE, ch = ve === null ? null : ve / r.c.total, col = ch > 1 ? '#d7301f' : ch > 0.8 ? '#fc8d59' : '#41ab5d';
      h += '<tr><td>' + F.nomCommune(r.p.Nom) + '</td><td class="n">' + F.fmt(r.c.total) + '</td><td class="n"><input inputmode="numeric" data-nom="' + F.esc(r.p.Nom) + '" value="' + (r.eff === undefined ? '' : r.eff) + '" placeholder="à saisir"></td><td class="n">' + (ve === null ? '–' : F.fmt(ve)) + '</td>' +
        '<td class="n">' + (ch === null ? '–' : F.fmt(ch * 100) + ' %') + '</td><td>' + (ch === null ? '' : '<div class="jauge"><span style="width:' + Math.min(100, ch * 100) + '%;background:' + col + '"></span></div>') + '</td><td class="n">' + (ch === null ? '–' : F.fmt(Math.max(0, ve - r.c.total) * r.c.ufAn / 1000)) + '</td></tr>';
    });
    h += '<tr class="total"><td>Total</td><td class="n">' + F.fmt(tot.cap) + '</td><td class="n">' + (tot.n ? F.fmt(tot.eff) : '–') + '</td><td class="n">' + (tot.n ? F.fmt(tot.eff * VE) : '–') + '</td><td class="n">' + (tot.n ? F.fmt(tot.eff * VE / tot.capS * 100) + ' %' : '–') + '</td><td></td><td></td></tr>';
    var act = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.nom : null;
    document.getElementById('e-tab').innerHTML = h;
    if (act) { var inp = document.querySelector('#e-tab input[data-nom="' + act + '"]'); if (inp) inp.focus(); }
  }

  onglet(location.hash.slice(1) || 'spi');
})();
