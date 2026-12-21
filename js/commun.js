/* En-tête et pied de page communs à toutes les pages */
(function () {
  var pages = [['index.html', 'Accueil'], ['atlas.html', 'Atlas'], ['carte.html', 'Carte interactive'], ['observatoire.html', 'Observatoire'], ['methodes.html', 'Données et méthodes']];
  var ici = location.pathname.split('/').pop() || 'index.html';
  var h = document.createElement('header'); h.className = 'site';
  h.innerHTML = '<div class="inner"><a class="marque" href="index.html"><img src="img/logos/logo_federation.png" alt="Logo FMERBOZ">' +
    '<span><b>FMERBOZ</b><small>Fédération Marocaine des Éleveurs<br>de la Race Bovine Oulmès-Zaër</small></span></a>' +
    '<button class="burger" aria-label="Menu">☰</button><nav class="menu">' +
    pages.map(function (p) { return '<a href="' + p[0] + '"' + (p[0] === ici ? ' class="actif"' : '') + '>' + p[1] + '</a>'; }).join('') + '</nav></div>';
  document.body.insertBefore(h, document.body.firstChild);
  h.querySelector('.burger').addEventListener('click', function () { h.querySelector('nav').classList.toggle('ouvert'); });
  var f = document.createElement('footer'); f.className = 'site';
  f.innerHTML = '<div class="inner"><div><b>FMERBOZ</b> · Convention FMERBOZ – ENFI n°03/2025<br>Atlas réalisés avec l\'École Nationale Forestière d\'Ingénieurs (ENFI), Salé.</div>' +
    '<div><a href="methodes.html">Données, méthodes et limites</a><br>Fonds de carte © contributeurs OpenStreetMap, Esri.</div>' +
    '<div><img src="img/logos/logo_enfi.png" alt="Logo ENFI" style="height:52px;background:#fff;border-radius:6px;padding:3px"></div></div>';
  document.body.appendChild(f);
})();
/* Outils partagés */
window.F = {
  fmt: function (v, d) { if (v === null || v === undefined || isNaN(v)) return '–'; return Number(v).toLocaleString('fr-FR', { maximumFractionDigits: d === undefined ? 0 : d, minimumFractionDigits: d === undefined ? 0 : Math.min(d, 1) }); },
  nomCommune: function (n) { return ({ 'Ait Ichou': 'Aït Ichou', 'Ait Ikkou': 'Aït Ikkou', 'Ait Mimoune': 'Aït Mimoune', 'Ait Ouikhalfen': 'Aït Ouikhalfen', 'Oulmes': 'Oulmès', 'Sebt Ait Rahou': 'Sebt Aït Rahou', 'Bouqachmir': 'Boukachmir', 'Majmaa Tolba': 'Mejmaâ Tolba' })[n] || n; },
  classeSPI: function (v) {
    if (v === null || isNaN(v)) return { l: 'n.d.', c: '#999' };
    if (v <= -2) return { l: 'Sécheresse extrême', c: '#7f0000' };
    if (v <= -1.5) return { l: 'Sécheresse sévère', c: '#d7301f' };
    if (v <= -1) return { l: 'Sécheresse modérée', c: '#fc8d59' };
    if (v < 0) return { l: 'Légèrement sec', c: '#fdcc8a' };
    if (v < 1) return { l: 'Légèrement humide', c: '#a6d96a' };
    if (v < 1.5) return { l: 'Modérément humide', c: '#41ab5d' };
    if (v < 2) return { l: 'Très humide', c: '#1a9850' };
    return { l: 'Extrêmement humide', c: '#00441b' };
  },
  mois: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
  dates: function (spi) { var a = +spi.debut.slice(0, 4), m = +spi.debut.slice(5, 7) - 1, r = []; for (var i = 0; i < spi.n; i++) { r.push([a + Math.floor((m + i) / 12), (m + i) % 12]); } return r; },
  esc: function (s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
};
