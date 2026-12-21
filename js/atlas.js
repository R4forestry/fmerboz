(function () {
  var A = FMERBOZ.atlas, courant = null, liste = [], pos = 0;
  var ong = document.getElementById('onglets'), cont = document.getElementById('contenu');
  ong.innerHTML = A.map(function (a) { return '<button data-id="' + a.id + '">' + a.titre + '</button>'; }).join('');
  ong.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { location.hash = b.dataset.id; } });
  function afficher(id) {
    courant = A.filter(function (a) { return a.id === id; })[0] || A[0];
    [].forEach.call(ong.children, function (b) { b.classList.toggle('actif', b.dataset.id === courant.id); });
    cont.innerHTML = '<div class="atlas-tete"><img src="img/atlas/' + courant.id + '/couverture_v.jpg" alt="Couverture"><div class="txt"><h2 style="margin-top:0">' + courant.titre +
      '</h2><p class="note">' + courant.version + ' · ' + courant.planches.length + ' planches</p><p>' + courant.resume + '</p>' +
      '<p><span class="btn plein" style="opacity:.6;cursor:not-allowed" aria-disabled="true" title="Le PDF de l\'atlas sera disponible bientôt">PDF : sera disponible bientôt</span></p>' +
      '<input class="recherche" id="filtre" type="search" placeholder="Filtrer les planches (ex. NDVI, glandée, carbone)"></div></div><div class="galerie" id="galerie"></div>';
    document.getElementById('filtre').addEventListener('input', function () { grille(this.value); });
    grille('');
  }
  function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function grille(q) {
    var g = document.getElementById('galerie'), h = '', partie = null; q = norm(q);
    liste = courant.planches.filter(function (p) { return !q || norm(p.titre + ' ' + p.partie + ' ' + p.num).indexOf(q) >= 0; });
    liste.forEach(function (p, i) {
      if (p.partie !== partie) { partie = p.partie; h += '<h3 class="partie">' + partie + '</h3>'; }
      h += '<button class="planche" data-i="' + i + '"><img loading="lazy" src="img/atlas/' + courant.id + '/' + p.id + '_v.jpg" alt=""><div><b>' + p.num + '</b>' + p.titre + '</div></button>';
    });
    g.innerHTML = h || '<p>Aucune planche ne correspond.</p>';
  }
  cont.addEventListener('click', function (e) { var b = e.target.closest('.planche'); if (b) ouvrir(+b.dataset.i); });
  var vis = document.getElementById('vis'), img = document.getElementById('v-img'), scene = document.getElementById('v-scene');
  function ouvrir(i) {
    pos = (i + liste.length) % liste.length; var p = liste[pos], src = 'img/atlas/' + courant.id + '/' + p.id + '.jpg';
    img.src = src; img.alt = p.titre; document.getElementById('v-tele').href = src;
    document.getElementById('v-titre').textContent = p.num + ' · ' + p.titre + '  (' + (pos + 1) + '/' + liste.length + ')';
    scene.classList.remove('zoom'); vis.classList.add('ouverte'); document.body.style.overflow = 'hidden';
  }
  function fermer() { vis.classList.remove('ouverte'); document.body.style.overflow = ''; }
  document.getElementById('v-prec').addEventListener('click', function () { ouvrir(pos - 1); });
  document.getElementById('v-suiv').addEventListener('click', function () { ouvrir(pos + 1); });
  document.getElementById('v-fermer').addEventListener('click', fermer);
  img.addEventListener('click', function () { scene.classList.toggle('zoom'); });
  document.addEventListener('keydown', function (e) {
    if (!vis.classList.contains('ouverte')) return;
    if (e.key === 'Escape') fermer(); if (e.key === 'ArrowLeft') ouvrir(pos - 1); if (e.key === 'ArrowRight') ouvrir(pos + 1);
  });
  window.addEventListener('hashchange', function () { afficher(location.hash.slice(1)); });
  afficher(location.hash.slice(1));
})();
