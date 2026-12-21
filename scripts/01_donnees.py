"""Prépare les données du site FMERBOZ : GeoJSON allégés (data/*.js), SPI par commune, rasters -> PNG."""
import json, re, numpy as np, pandas as pd, geopandas as gpd, xarray as xr, rasterio
from rasterio.warp import calculate_default_transform, reproject, Resampling
from scipy import stats
from PIL import Image
W = '/home/user/w/'; A = W + 'atlas/donnees/'; P = '/mnt/project-files/atlas/'
SP = P + 'atlas_sylvopastoral/'; IV = P + 'annexe_services_ecosystemiques/'
OUT = W + 'site/data/'; IMG = W + 'site/img/overlays/'

def ecrire(nom, obj):
    s = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    open(OUT + nom + '.js', 'w').write(f'window.FMERBOZ=window.FMERBOZ||{{}};FMERBOZ["{nom}"]={s};\n')
    print(nom, round(len(s) / 1e6, 2), 'Mo')

def geo(g, simpl=None, prec=5, cols=None):
    g = g.copy()
    if simpl: g['geometry'] = g.geometry.simplify(simpl, preserve_topology=True)
    g = g.to_crs(4326)
    if cols: g = g[cols + ['geometry']]
    g = g[~g.geometry.is_empty & g.geometry.notna()]
    gj = json.loads(g.to_json(drop_id=True))
    def rnd(c):
        return [rnd(x) for x in c] if isinstance(c[0], (list, tuple)) else [round(c[0], prec), round(c[1], prec)]
    for f in gj['features']:
        f['geometry']['coordinates'] = rnd(f['geometry']['coordinates'])
        f['properties'] = {k: (round(v, 2) if isinstance(v, float) else v) for k, v in f['properties'].items() if v is not None and not (isinstance(v, float) and np.isnan(v))}
    return gj

# ---------- SPI par commune (MERRA-2 PRECTOTCORR mensuel, gamma, réf. 1991-2020)
com = gpd.read_file(A + 'communes.gpkg')
pr = xr.open_dataarray(W + 'precip_monthly.nc')
pr = pr.where(pr > -900).dropna('time', how='all')
cent = com.to_crs(4326).geometry.representative_point()
def spi(s, k):
    r = s.rolling(k).sum(); out = pd.Series(np.nan, index=s.index)
    for m in range(1, 13):
        x = r[r.index.month == m]; ref = x['1991':'2020'].dropna().values
        q0 = (ref == 0).mean(); a, loc, sc = stats.gamma.fit(ref[ref > 0], floc=0)
        p = np.clip(q0 + (1 - q0) * stats.gamma.cdf(x.values, a, scale=sc), 1e-4, 1 - 1e-4)
        out[x.index] = np.where(np.isnan(x.values), np.nan, stats.norm.ppf(p))
    return out
series = {}
def serie(s):
    return {'P': s.round(1).tolist(), 'SPI3': spi(s, 3).round(2).tolist(), 'SPI6': spi(s, 6).round(2).tolist(), 'SPI12': spi(s, 12).round(2).tolist()}
for nom, pt in zip(com.Nom, cent):
    s = pr.interp(lat=pt.y, lon=pt.x).to_series()
    series[nom] = serie(s)
zs = gpd.read_file(A + 'zone_etude.gpkg').to_crs(4326).geometry.union_all().representative_point()
series['Zone d\'étude'] = serie(pr.interp(lat=zs.y, lon=zs.x).to_series())
t = pr.time.to_index()
ecrire('spi', {'debut': t[0].strftime('%Y-%m'), 'fin': t[-1].strftime('%Y-%m'), 'n': len(t), 'series': series,
               'source': 'NASA POWER, précipitations corrigées MERRA-2 mensuelles (s3://nasa-power), interpolées au centre de chaque commune ; SPI loi gamma, référence 1991–2020 (McKee et al. 1993).'})

# ---------- communes enrichies
cap = pd.read_csv(SP + 'tables/capacite_bovine_par_commune.csv')
syn = pd.read_csv(SP + 'tables/synthese_par_commune.csv')
inv = pd.read_csv(IV + 'tables/synthese_par_commune.csv').rename(columns={'commune': 'Nom'})
chg = gpd.read_file(A + 'charge_pastorale_v0.gpkg')[['Nom', 'UF_ha_an', 'EO_ha_an']]
c = com.merge(cap.drop(columns=['ha']), on='Nom', how='left').merge(syn.drop(columns=['ha']), on='Nom', how='left')
c = c.merge(inv.drop(columns=['surface_ha']), on='Nom', how='left').merge(chg, on='Nom', how='left')
for nom in c.Nom:
    s = series[nom]
    i = len(s['SPI12']) - 1
    c.loc[c.Nom == nom, 'SPI12_dernier'] = s['SPI12'][i]; c.loc[c.Nom == nom, 'SPI3_dernier'] = s['SPI3'][i]
c['berceau'] = c.Nom.isin(['Oulmes', 'Bouqachmir', 'Ait Ichou'])
ecrire('communes', geo(c, 30))
cols_tab = [x for x in c.columns if x != 'geometry']
c[cols_tab].to_csv(W + 'site/data/indicateurs_communes.csv', index=False)

# ---------- unités sylvopastorales
u = gpd.read_file(SP + 'donnees/unites_sylvopastorales.gpkg')
keep = ['Type', 'Nom', 'unite', 'unite_lib', 'ha', 'R_arbore', 'R_arbustif', 'R_herbace', 'H_dom_m', 'espece_dominante',
        'R_appetible', 'ms_ligneux_kg', 'ms_herbe_kg', 'glands_kg', 'UF_ha', 'EO_ha', 'vulnerabilite', 'ecart_ndvi', 'zone_etude']
ecrire('unites', geo(u, 35, 4, keep))
# ---------- autres couches
ecrire('zone', geo(gpd.read_file(A + 'zone_etude.gpkg'), 30))
pl = gpd.read_file(SP + 'donnees/placettes_sylvopastorales.gpkg'); print('placettes cols', pl.columns.tolist()[:25])
ecrire('placettes', geo(pl, None, 5, [k for k in ['code', 'statut', 'strate', 'commune', 'classe_alt', 'exposition', 'alt_m', 'pente_pct', 'unite', 'espece_dominante', 'R_arbore', 'R_arbustif', 'R_herbace', 'UF_ha', 'EO_ha'] if k in pl.columns]))
r = gpd.read_file(A + 'routes_pistes.gpkg')
ecrire('routes', geo(r[r.classe.isin(['Route principale', 'Route régionale', 'Route provinciale'])], 20, 5, ['classe', 'name', 'ref']))
ecrire('pistes', geo(r[r.classe.isin(['Piste'])], 25, 4, ['classe']))
ecrire('oueds', geo(gpd.read_file(A + 'oueds.gpkg'), 30, 4, ['name']))
ap = gpd.read_file(A + 'aires_protegees.gpkg'); ecrire('aires', geo(ap, 30, 5, ['NAME', 'DESIG', 'IUCN_CAT']))
ecrire('douars', geo(gpd.read_file(A + 'douars_overture.gpkg').assign(geometry=lambda g: g.geometry.centroid), None, 5, ['n_bat', 'classe', 'commune']))
ecrire('points', geo(gpd.read_file(A + 'points_remarquables.gpkg'), None, 5, ['type', 'nom', 'alt']))

# ---------- rasters -> PNG EPSG:4326 colorés selon les .qml de l'atlas
def rampe(qml):
    t = open(qml).read()
    it = re.findall(r'<item[^>]*?value="([^"]+)"[^>]*?label="([^"]*)"[^>]*?color="(#[0-9a-fA-F]{6})"', t)
    it += [(v, l, c) for c, v, l in []]
    if not it:
        it = [(v, l, c) for c, v, l in re.findall(r'<item[^>]*?color="(#[0-9a-fA-F]{6})"[^>]*?value="([^"]+)"[^>]*?label="([^"]*)"', t)]
        it = it or [(v, l, c) for v, c, l in re.findall(r'<item[^>]*?value="([^"]+)"[^>]*?color="(#[0-9a-fA-F]{6})"[^>]*?label="([^"]*)"', t)]
    pal = re.findall(r'paletteEntry value="([^"]+)" color="(#[0-9a-fA-F]{6})" label="([^"]*)"', t)
    disc = 'DISCRETE' in t or 'colorRampType="DISCRETE"' in t
    if pal: return 'pal', [(float(v), c, l) for v, c, l in pal]
    return ('disc' if disc else 'lin'), [(float('inf') if v == 'inf' else float(v), c, l) for v, l, c in it]
def hexrgb(h): return [int(h[i:i + 2], 16) for i in (1, 3, 5)]
overlays = []
def raster(src, nom, titre, unite, maxpx=1600):
    mode, items = rampe(src.replace('.tif', '.qml'))
    with rasterio.open(src) as s:
        tr, w, h = calculate_default_transform(s.crs, 'EPSG:4326', s.width, s.height, *s.bounds)
        f = max(w, h) / maxpx
        if f > 1: tr, w, h = calculate_default_transform(s.crs, 'EPSG:4326', s.width, s.height, *s.bounds, dst_width=int(w / f), dst_height=int(h / f))
        a = np.full((h, w), np.nan, 'float32')
        reproject(rasterio.band(s, 1), a, src_nodata=s.nodata, dst_transform=tr, dst_crs='EPSG:4326', dst_nodata=np.nan,
                  resampling=Resampling.nearest if mode == 'pal' else Resampling.average)
    rgba = np.zeros((h, w, 4), 'uint8'); ok = np.isfinite(a)
    if mode == 'pal':
        for v, c, l in items:
            m = ok & (np.round(a) == v); rgba[m, :3] = hexrgb(c); rgba[m, 3] = 255
    elif mode == 'disc':
        prev = -np.inf
        for v, c, l in items:
            m = ok & (a > prev) & (a <= v); rgba[m, :3] = hexrgb(c); rgba[m, 3] = 255; prev = v
    else:
        vs = np.array([v for v, _, _ in items]); cs = np.array([hexrgb(c) for _, c, _ in items])
        for k in range(3): rgba[..., k] = np.interp(np.where(ok, a, vs[0]), vs, cs[:, k]).astype('uint8')
        rgba[ok, 3] = 255
    Image.fromarray(rgba).save(IMG + nom + '.png', optimize=True)
    b = [[tr.f + h * tr.e, tr.c], [tr.f, tr.c + w * tr.a]]
    overlays.append({'id': nom, 'titre': titre, 'unite': unite, 'mode': mode, 'bounds': b,
                     'legende': [{'c': c, 'l': l} for v, c, l in items]})
    print(nom, w, h, mode, len(items))
raster(SP + 'donnees/capacite_bovine_VOZ_100ha.tif', 'capacite_bovine', 'Capacité de charge bovine', 'vaches Oulmès-Zaër / 100 ha')
raster(SP + 'donnees/offre_UF_ha_bovins.tif', 'offre_uf', 'Offre fourragère totale', 'UF / ha / an')
raster(A + 'strates_pastorales_10m.tif', 'strates', 'Strates pastorales (Sentinel-2)', '', 2000)
raster(A + 'ndvi_anomalie_printemps_2026.tif', 'ndvi_anomalie', 'Anomalie de NDVI, printemps 2026', 'écart à la moyenne')
raster(A + 'npp_gC_m2_2025_26.tif', 'npp', 'Productivité primaire nette 2025-26', 'g C / m² / an')
raster(A + 'pluie_annuelle_mm.tif', 'pluie', 'Pluie annuelle moyenne', 'mm / an')
ecrire('overlays', overlays)
