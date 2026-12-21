(function () {
  var D = FMERBOZ, C = CONFIG_CARTE;
  var map = L.map('carte', { preferCanvas: true, zoomControl: true }).setView(C.centre, C.zoom);
  L.control.scale({ imperial: false }).addTo(map);
  var fonds = {
    osm: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© contributeurs OpenStreetMap' }),
    sat: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 18, attribution: 'Imagerie © Esri, Maxar, Earthstar Geographics' }),
    topo: L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 17, attribution: '© OpenStreetMap, SRTM, style © OpenTopoMap (CC-BY-SA)' })
  };
  var fond = fonds.osm.addTo(map);
  document.getElementById('fond').addEventListener('change', function () { if (fond) map.removeLayer(fond); fond = fonds[this.value] || null; if (fond) fond.addTo(map).bringToBack(); });
  map.createPane('rasters').style.zIndex = 350;
  map.createPane('unites').style.zIndex = 380;
  map.createPane('communes').style.zIndex = 420;
  var legendes = {};
  var leg = L.control({ position: 'bottomright' });
  leg.onAdd = function () { this._d = L.DomUtil.create('div', 'legende'); L.DomEvent.disableScrollPropagation(this._d); return this._d; };
  leg.addTo(map);
  function majLegende() { var h = Object.keys(legendes).map(function (k) { return legendes[k] ? '<div class="bloc">' + legendes[k] + '</div>' : ''; }).join(''); leg._d.innerHTML = h; leg._d.style.display = h ? '' : 'none'; }
  function tableau(lignes) { return '<table>' + lignes.filter(function (l) { return l[1] !== undefined && l[1] !== null && l[1] !== '–'; }).map(function (l) { return '<tr><td>' + l[0] + '</td><td>' + l[1] + '</td></tr>'; }).join('') + '</table>'; }
  function rampe(n, cols) { return cols; }
  var VERTS = ['#f7fcb9', '#c2e699', '#78c679', '#31a354', '#006837'];
  var ROUGES = ['#fee5d9', '#fcae91', '#fb6a4a', '#de2d26', '#a50f15'];
  var BLEUS = ['#eff3ff', '#bdd7e7', '#6baed6', '#3182bd', '#08519c'];
  function quantiles(vals, n) { var v = vals.filter(function (x) { return x !== undefined && !isNaN(x); }).sort(function (a, b) { return a - b; }); var b = []; for (var i = 1; i < n; i++) b.push(v[Math.floor(i * v.length / n)]); return b; }
  function classe(v, br) { for (var i = 0; i < br.length; i++) if (v < br[i]) return i; return br.length; }

  /* ---------- communes */
  var IND = [
    ['', 'Contours seulement'], ['VOZ_100ha', 'Capacité bovine (vaches OZ / 100 ha)', VERTS, 1], ['VOZ_total', 'Capacité bovine totale (vaches OZ)', VERTS, 0],
    ['UF_ha', 'Offre fourragère des forêts (UF / ha / an)', VERTS, 0], ['EO_ha', 'Charge admissible en forêt (EO / ha)', VERTS, 2],
    ['taux_boisement', 'Taux de boisement IFN (%)', VERTS, 0], ['vulnerabilite', 'Vulnérabilité de la régénération (indice)', ROUGES, 1],
    ['SPI3_dernier', 'SPI-3, dernier mois disponible', 'spi', 2], ['SPI12_dernier', 'SPI-12, dernier mois disponible', 'spi', 2],
    ['carbone_moy_tCha', 'Carbone total moyen (t C / ha)', VERTS, 0], ['usle_moy_t_ha_an', 'Perte de sol USLE (t / ha / an)', ROUGES, 1],
    ['rendement_hydrique_mm', 'Rendement hydrique (mm / an)', BLEUS, 0], ['qualite_habitat_moy', "Qualité de l'habitat (0-1)", VERTS, 2]];
  var selC = document.getElementById('ind-com');
  selC.innerHTML = IND.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join('');
  var indC = null, brC = [];
  var comLayer = L.geoJSON(D.communes, {
    pane: 'communes',
    style: function (f) { return styleCom(f); },
    onEachFeature: function (f, l) {
      l.bindTooltip(F.nomCommune(f.properties.Nom), { sticky: true });
      l.on('click', function (e) { ficheCommune(f.properties); L.DomEvent.stopPropagation(e); l.bindPopup(popupCommune(f.properties)).openPopup(e.latlng); });
    }
  }).addTo(map);
  function styleCom(f) {
    var p = f.properties, s = { color: '#3a3a3a', weight: 1.2, fillOpacity: 0, dashArray: '4 3' };
    if (indC) {
      var v = p[indC[0]];
      s.fillColor = indC[2] === 'spi' ? F.classeSPI(v).c : indC[2][classe(v, brC)];
      s.fillOpacity = 0.7; s.dashArray = null;
    }
    if (p.berceau) { s.weight = 2.2; }
    return s;
  }
  function popupCommune(p) {
    return '<div class="popup"><h4>' + F.nomCommune(p.Nom) + '</h4><p class="note" style="margin:0 0 4px">Province de ' + p.Province + (p.berceau ? ' · berceau de la race' : '') + '</p>' + tableau([
      ['Surface', F.fmt(p.ha) + ' ha'], ['Capacité bovine', F.fmt(p.VOZ_total) + ' vaches'], ['soit', F.fmt(p.VOZ_100ha, 1) + ' / 100 ha'],
      ['Offre forêts', F.fmt(p.UF_ha) + ' UF/ha'], ['SPI-12', F.fmt(p.SPI12_dernier, 2)]]) +
      '<p style="margin:6px 0 0"><a href="observatoire.html?commune=' + encodeURIComponent(p.Nom) + '#spi">Sécheresse</a> · <a href="observatoire.html?commune=' + encodeURIComponent(p.Nom) + '#elevage">Élevage</a></p></div>';
  }
  function ficheCommune(p) {
    document.getElementById('fiche').innerHTML = '<div class="fiche"><b>' + F.nomCommune(p.Nom) + '</b> <span class="note">(' + p.Province + ')</span>' + tableau([
      ['Surface', F.fmt(p.ha) + ' ha'], ['Taux de boisement IFN', F.fmt(p.taux_boisement) + ' %'],
      ['Capacité bovine totale', F.fmt(p.VOZ_total) + ' VOZ'], ['dont forêt', F.fmt(p.VOZ_foret)], ['dont parcours', F.fmt(p.VOZ_parcours)], ['dont chaumes', F.fmt(p.VOZ_chaumes)],
      ['Offre fourragère forêts', F.fmt(p.UF_ha) + ' UF/ha'], ['Recouvrement arboré', F.fmt(p.R_arbore) + ' %'], ['Strate herbacée', F.fmt(p.R_herbace) + ' %'],
      ['Carbone total', F.fmt(p.carbone_total_t / 1000) + ' kt C'], ['Perte de sol', F.fmt(p.usle_moy_t_ha_an, 1) + ' t/ha/an'],
      ['SPI-3 / SPI-12', F.fmt(p.SPI3_dernier, 2) + ' / ' + F.fmt(p.SPI12_dernier, 2)]]) + '</div>';
  }
  selC.addEventListener('change', function () {
    var x = IND.filter(function (i) { return i[0] === selC.value; })[0]; indC = x[0] ? x : null;
    if (indC && indC[2] !== 'spi') brC = quantiles(D.communes.features.map(function (f) { return f.properties[indC[0]]; }), 5);
    comLayer.setStyle(styleCom);
    if (indC && selU.value) { selU.value = ''; majUni(); }
    if (!indC) legendes.com = null;
    else if (indC[2] === 'spi') legendes.com = '<h4>' + indC[1] + '</h4>' + [-2, -1.5, -1, -0.5, 0.5, 1.2, 1.7, 2.2].map(function (v) { var k = F.classeSPI(v); return '<div><i style="background:' + k.c + '"></i>' + k.l + '</div>'; }).join('');
    else { var b = [null].concat(brC).concat([null]); legendes.com = '<h4>' + indC[1] + '</h4>' + indC[2].map(function (c, i) { return '<div><i style="background:' + c + '"></i>' + (b[i] === null ? '< ' + F.fmt(b[i + 1], indC[3]) : b[i + 1] === null ? '≥ ' + F.fmt(b[i], indC[3]) : F.fmt(b[i], indC[3]) + ' – ' + F.fmt(b[i + 1], indC[3])) + '</div>'; }).join(''); }
    majLegende();
  });

  /* ---------- unités sylvopastorales */
  var UCOL = { U1: '#1B5E20', U2: '#8DB35A', U3: '#D7301F', U4: '#E9C46A', U5: '#3C6E8F' };
  var ULIB = { U1: 'U1 Forêt dense : glandée, arrière-saison', U2: 'U2 Forêt claire : rotation', U3: 'U3 Régénération sensible : défens tournant', U4: 'U4 Matorral : broutage', U5: 'U5 Reboisement : pâturage réglementé' };
  var INDU = [['', 'Masquer'], ['unite', 'Unité sylvopastorale (U1 à U5)'], ['UF_ha', 'Offre fourragère (UF / ha / an)', VERTS, 0], ['EO_ha', 'Charge admissible (EO / ha)', VERTS, 2],
    ['glands_kg', 'Glandée (kg MS / ha)', VERTS, 0], ['R_arbore', 'Recouvrement arboré (%)', VERTS, 0], ['vulnerabilite', 'Vulnérabilité de la régénération', ROUGES, 0], ['ecart_ndvi', 'Écart au NDVI attendu (été 2026)', 'div', 2]];
  var DIV = ['#b2182b', '#ef8a62', '#f7f7f7', '#67a9cf', '#2166ac'];
  var selU = document.getElementById('ind-uni');
  selU.innerHTML = INDU.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join('');
  selU.value = 'unite';
  var indU = INDU[1], brU = [];
  var uniLayer = L.geoJSON(D.unites, {
    pane: 'unites', style: styleUni,
    onEachFeature: function (f, l) {
      l.on('click', function (e) {
        var p = f.properties;
        L.popup().setLatLng(e.latlng).setContent('<div class="popup"><h4>' + F.esc(p.unite_lib || p.unite) + '</h4><p class="note" style="margin:0 0 4px">Type IFN ' + F.esc(p.Type) + ' · ' + F.nomCommune(p.Nom) + '</p>' + tableau([
          ['Surface', F.fmt(p.ha, 1) + ' ha'], ['Espèce dominante', F.esc(p.espece_dominante)], ['Hauteur dominante', F.fmt(p.H_dom_m, 1) + ' m'],
          ['Recouvrement arboré / arbustif', F.fmt(p.R_arbore) + ' / ' + F.fmt(p.R_arbustif) + ' %'], ['Strate herbacée', F.fmt(p.R_herbace) + ' %'],
          ['Ligneux consommables', F.fmt(p.ms_ligneux_kg) + ' kg MS/ha'], ['Herbe', F.fmt(p.ms_herbe_kg) + ' kg MS/ha'], ['Glands', F.fmt(p.glands_kg) + ' kg MS/ha'],
          ['Offre fourragère', F.fmt(p.UF_ha) + ' UF/ha/an'], ['Charge admissible', F.fmt(p.EO_ha, 2) + ' EO/ha'], ['Vulnérabilité régénération', F.fmt(p.vulnerabilite)]]) + '</div>').openOn(map);
        L.DomEvent.stopPropagation(e);
      });
    }
  }).addTo(map);
  function styleUni(f) {
    var p = f.properties; if (!indU) return { stroke: false, fillOpacity: 0 };
    var c = indU[0] === 'unite' ? UCOL[p.unite] || '#999' : indU[2] === 'div' ? DIV[classe(p[indU[0]], brU)] : indU[2][classe(p[indU[0]], brU)];
    return { color: '#444', weight: 0.3, fillColor: c, fillOpacity: 0.65 };
  }
  function majUni() {
    var x = INDU.filter(function (i) { return i[0] === selU.value; })[0]; indU = x[0] ? x : null;
    if (indU && indU[0] === 'ecart_ndvi') brU = [-0.1, -0.03, 0.03, 0.1];
    else if (indU && indU[0] !== 'unite') brU = quantiles(D.unites.features.map(function (f) { return f.properties[indU[0]]; }), 5);
    uniLayer.setStyle(styleUni);
    if (!indU) legendes.uni = null;
    else if (indU[0] === 'unite') legendes.uni = '<h4>Unités sylvopastorales</h4>' + Object.keys(ULIB).map(function (k) { return '<div><i style="background:' + UCOL[k] + '"></i>' + ULIB[k] + '</div>'; }).join('');
    else { var cols = indU[2] === 'div' ? DIV : indU[2], b = [null].concat(brU).concat([null]); legendes.uni = '<h4>' + indU[1] + '</h4>' + cols.map(function (c, i) { return '<div><i style="background:' + c + '"></i>' + (b[i] === null ? '< ' + F.fmt(b[i + 1], indU[3]) : b[i + 1] === null ? '≥ ' + F.fmt(b[i], indU[3]) : F.fmt(b[i], indU[3]) + ' – ' + F.fmt(b[i + 1], indU[3])) + '</div>'; }).join(''); }
    majLegende();
  }
  selU.addEventListener('change', majUni); majUni();

  /* ---------- rasters */
  var rast = null, op = document.getElementById('opacite');
  var R = document.getElementById('rasters');
  R.innerHTML = '<label><input type="radio" name="r" value="" checked> Aucune</label>' + D.overlays.map(function (o) { return '<label><input type="radio" name="r" value="' + o.id + '"> ' + o.titre + '</label>'; }).join('');
  R.addEventListener('change', function (e) {
    if (rast) map.removeLayer(rast); rast = null; legendes.rast = null;
    var o = D.overlays.filter(function (x) { return x.id === e.target.value; })[0];
    if (o) {
      rast = L.imageOverlay('img/overlays/' + o.id + '.png', o.bounds, { pane: 'rasters', opacity: +op.value, className: 'raster' }).addTo(map);
      legendes.rast = '<h4>' + o.titre + (o.unite ? ' <span class="note">(' + o.unite + ')</span>' : '') + '</h4>' + o.legende.map(function (l) { return '<div><i style="background:' + l.c + '"></i>' + F.esc(l.l) + '</div>'; }).join('');
      if (selU.value) { selU.value = ''; majUni(); }
    }
    majLegende();
  });
  op.addEventListener('input', function () { if (rast) rast.setOpacity(+op.value); });

  /* ---------- repères */
  function pt(col, r) { return function (f, ll) { return L.circleMarker(ll, { radius: r, color: '#fff', weight: 1, fillColor: col, fillOpacity: 0.95 }); }; }
  function pop(fn) { return function (f, l) { l.bindPopup(function () { return '<div class="popup">' + fn(f.properties) + '</div>'; }); }; }
  var REP = [
    ['zone', "Zone d'étude (berceau)", L.geoJSON(D.zone, { style: { color: '#B0122B', weight: 3, fill: false } }), true],
    ['routes', 'Routes principales', L.geoJSON(D.routes, { style: function (f) { return { color: '#c0392b', weight: f.properties.classe === 'Route principale' ? 3 : 2 }; }, onEachFeature: pop(function (p) { return '<b>' + F.esc(p.classe) + '</b><br>' + F.esc(p.ref || '') + ' ' + F.esc(p.name || ''); }) }), true],
    ['pistes', 'Pistes', L.geoJSON(D.pistes, { style: { color: '#8C5A2B', weight: 1, dashArray: '3 3' } }), false],
    ['oueds', 'Oueds', L.geoJSON(D.oueds, { style: { color: '#2b7bba', weight: 1.4 }, onEachFeature: pop(function (p) { return F.esc(p.name || 'Oued'); }) }), false],
    ['aires', 'Aires protégées', L.geoJSON(D.aires, { style: { color: '#6a3d9a', weight: 1.5, fillOpacity: 0.08 }, onEachFeature: pop(function (p) { return '<b>' + F.esc(p.NAME) + '</b><br>' + F.esc(p.DESIG); }) }), false],
    ['douars', 'Douars et agglomérations', L.geoJSON(D.douars, { pointToLayer: pt('#6d4c41', 3), onEachFeature: pop(function (p) { return '<b>' + F.esc(p.classe) + '</b><br>' + F.fmt(p.n_bat) + ' bâtiments · ' + F.nomCommune(p.commune); }) }), false],
    ['placettes', 'Placettes de terrain prévues', L.geoJSON(D.placettes, { pointToLayer: pt('#f1c40f', 4.5), onEachFeature: pop(function (p) { return '<h4>Placette ' + F.esc(p.code) + '</h4>' + tableau([['Statut', F.esc(p.statut)], ['Strate', F.esc(p.strate)], ['Commune', F.nomCommune(p.commune)], ['Altitude', F.fmt(p.alt_m) + ' m'], ['Pente', F.fmt(p.pente_pct) + ' %'], ['Exposition', F.esc(p.exposition)], ['Unité', F.esc(p.unite)], ['Espèce dominante', F.esc(p.espece_dominante)]]); }) }), false],
    ['points', 'Points remarquables', L.geoJSON(D.points, { pointToLayer: pt('#B0122B', 3.5), onEachFeature: pop(function (p) { return '<b>' + F.esc(p.nom || p.type) + '</b>' + (p.alt ? '<br>' + F.fmt(p.alt) + ' m' : ''); }) }), false]];
  (C.wms || []).forEach(function (w, i) { REP.push(['wms' + i, w.titre, L.tileLayer.wms(w.url, { layers: w.couches, format: 'image/png', transparent: true, pane: 'rasters' }), !!w.visible]); });
  var RP = document.getElementById('reperes');
  RP.innerHTML = REP.map(function (r) { return '<label><input type="checkbox" data-id="' + r[0] + '"' + (r[3] ? ' checked' : '') + '> ' + r[1] + '</label>'; }).join('');
  REP.forEach(function (r) { if (r[3]) r[2].addTo(map); });
  RP.addEventListener('change', function (e) { var r = REP.filter(function (x) { return x[0] === e.target.dataset.id; })[0]; if (e.target.checked) r[2].addTo(map); else map.removeLayer(r[2]); });

  /* ---------- paramètres d'URL : ?commune=Oulmes */
  var q = new URLSearchParams(location.search).get('commune');
  comLayer.eachLayer(function (l) { if (l.feature.properties.Nom === q) { map.fitBounds(l.getBounds()); ficheCommune(l.feature.properties); } });
  if (!q) map.fitBounds(comLayer.getBounds());
  majLegende();
})();
