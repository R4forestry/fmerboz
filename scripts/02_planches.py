"""Planches des trois atlas -> JPEG web (grand 2000 px, vignette 480 px) + catalogue data/atlas.js"""
import json, os
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
W = '/home/user/w/'; OUT = W + 'site/img/atlas/'; P = '/mnt/project-files/atlas/'
PARTS = [('I. Cadre général', ['Situation et découpage administratif', 'Réseau routier et points remarquables']),
 ('II. Milieu physique', ['Relief et hypsométrie', 'Pentes', 'Expositions des versants']),
 ('III. Climat', ['Précipitations annuelles (P)', 'Précipitations mensuelles', 'Maxima du mois le plus chaud (M)', 'Minima du mois le plus froid (m)', "Quotient d'Emberger (Q2) et étages bioclimatiques", 'Sécheresse : SPI 1982–2026']),
 ('IV. Sols et érosion', ['Sols I : acidité, matière organique, texture', 'Sols II : texture, fertilité, compacité', "Risque d'érosion (RUSLE)"]),
 ('V. Végétation et forêts', ['Occupation du sol (WorldCover)', 'Peuplements forestiers par essence', 'Structure et densité des peuplements', 'Couvert arboré']),
 ('VI. Suivi de la végétation par satellite', ['NDVI saisonnier 2025–2026', 'Phénologie : pic et amplitude de verdure', 'Anomalie de NDVI au printemps 2026', 'Productivité primaire nette']),
 ('VII. Biodiversité', ["Aires protégées et sites d'intérêt", 'Observations naturalistes (GBIF)']),
 ('VIII. Pastoralisme', ['Strates pastorales', 'Agglomérations et douars', "Pression pastorale : douars et points d'eau", 'Charge pastorale admissible (v0)', "Plan d'échantillonnage", 'Accessibilité du terrain'])]
SYLVO = {'SP01': 'Peuplements IFN et placettes', 'SP02': 'Jointure IFN × fiches espèces', 'SP03': 'Recouvrement arboré', 'SP04': 'Strate arbustive',
 'SP05': 'Hauteur dominante', 'SP06': 'Strate herbacée', 'SP07': 'Espèces ligneuses', 'SP08': 'Espèce dominante', 'SP09': 'Ligneux appétibles',
 'SP10': 'Offre fourragère ligneuse', 'SP11': 'Offre fourragère herbacée', 'SP12': 'Glandée', 'SP13': 'Offre fourragère totale (UF)',
 'SP14': 'Capacité de charge (EO)', 'SP15': 'Capacité de charge bovine (VOZ)', 'SP16': 'Vulnérabilité de la régénération', 'SP17': 'Unités sylvopastorales U1–U5',
 'SP18': 'Calendrier sylvopastoral', 'SP19': 'Placettes de terrain', 'SP20': 'Contrôle par le NDVI', 'SP21': 'Synthèse par commune',
 'SP22a': 'Matrice communes × faciès (1/5)', 'SP22b': 'Matrice communes × faciès (2/5)', 'SP22c': 'Matrice communes × faciès (3/5)', 'SP22d': 'Matrice communes × faciès (4/5)', 'SP22e': 'Matrice communes × faciès (5/5)', 'SP23': 'Matrice placettes × espèces'}
INV = {'S01': 'Occupation du sol (LULC)', 'S02': "Données d'entrée", 'S03': 'Carbone total', 'S04': 'Carbone de la biomasse', 'S05': 'Carbone du sol',
 'S06': 'Perte de sol (USLE)', 'S07': 'Export de sédiments', 'S08': 'Érosion évitée', 'S09': 'Rendement hydrique', 'S10': 'Évapotranspiration réelle',
 'S11': "Qualité de l'habitat", 'S12': "Dégradation de l'habitat", 'S13': 'Points chauds multiservices', 'S14': 'Synthèse par commune'}
def conv(src, dst_id, sub):
    os.makedirs(OUT + sub, exist_ok=True)
    im = Image.open(src).convert('RGB')
    g = im.copy(); g.thumbnail((2000, 2000), Image.LANCZOS); g.save(f'{OUT}{sub}/{dst_id}.jpg', quality=82, optimize=True, progressive=True)
    t = im.copy(); t.thumbnail((480, 480), Image.LANCZOS); t.save(f'{OUT}{sub}/{dst_id}_v.jpg', quality=78, optimize=True)
cat = []
# 1. Atlas cartographique
R = W + 'atlas/recueil_png/'
pl = []; n = 1
for part, ts in PARTS:
    for t in ts:
        i = f'planche_{n:02d}'; conv(R + i + '.png', i, 'cartographique'); pl.append({'id': i, 'num': f'{n:02d}', 'titre': t, 'partie': part}); n += 1
conv(R + 'p00_couverture.png', 'couverture', 'cartographique')
cat.append({'id': 'cartographique', 'titre': "Atlas cartographique du plateau d'Oulmès", 'version': 'v1.0 · décembre 2026',
            'resume': "30 planches A3 en huit parties : cadre général, milieu physique, climat, sols et érosion, végétation et forêts, suivi satellitaire, biodiversité et pastoralisme.",
            'pdf': 'telechargements/Atlas_FMERBOZ_Oulmes_v1.0_ecran.pdf', 'planches': pl})
# 2. Atlas sylvopastoral
R = P + 'atlas_sylvopastoral/recueil_png/'
pl = []
for f in sorted(os.listdir(R)):
    if f.startswith('planche_'):
        code = f.split('_')[1]; i = f[:-4]; conv(R + f, i, 'sylvopastoral')
        pl.append({'id': i, 'num': code, 'titre': SYLVO.get(code, code), 'partie': 'Matrices de végétation' if code.startswith('SP22') or code == 'SP23' else 'Planches sylvopastorales'})
conv(R + 'p00_couverture.png', 'couverture', 'sylvopastoral')
cat.append({'id': 'sylvopastoral', 'titre': 'Atlas sylvopastoral du berceau Oulmès-Zaër', 'version': 'v1.1 · décembre 2026',
            'resume': "Offre fourragère (ligneux, herbe, glands), capacité de charge bovine, vulnérabilité de la régénération et unités sylvopastorales U1 à U5 à partir de l'IFN et des fiches espèces.",
            'pdf': 'telechargements/Atlas_sylvopastoral_FMERBOZ_Oulmes_v1.1_ecran.pdf', 'planches': pl})
# 3. InVEST
R = P + 'annexe_services_ecosystemiques/recueil_png/'
pl = []
for f in sorted(os.listdir(R)):
    if f.startswith('planche_'):
        code = f.split('_')[1]; i = f[:-4]; conv(R + f, i, 'services')
        pl.append({'id': i, 'num': code, 'titre': INV.get(code, code), 'partie': 'Services écosystémiques'})
conv(R + 'p00_couverture.png', 'couverture', 'services')
cat.append({'id': 'services', 'titre': 'Annexe : services écosystémiques (InVEST)', 'version': 'v1.0 · décembre 2026',
            'resume': "Stock de carbone, érosion et sédiments, rendement hydrique, qualité de l'habitat et points chauds multiservices, modélisés avec InVEST.",
            'pdf': 'telechargements/Annexe_services_ecosystemiques_InVEST_v1.0.pdf', 'planches': pl})
s = json.dumps(cat, ensure_ascii=False)
open(W + 'site/data/atlas.js', 'w').write(f'window.FMERBOZ=window.FMERBOZ||{{}};FMERBOZ["atlas"]={s};\n')
print(sum(len(c['planches']) for c in cat))
