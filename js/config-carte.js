/* Configuration de la carte.
   Pour brancher plus tard un serveur cartographique (QGIS Server, MapServer, GeoServer),
   ajoutez ses couches WMS ici : elles apparaîtront dans le panneau « Repères ».
   Exemple :
   { titre: 'Altitude (WMS)', url: 'https://carto.exemple.ma/ows?MAP=/srv/fmerboz.qgs', couches: 'altitude_m', visible: false }
*/
window.CONFIG_CARTE = {
  centre: [33.40, -5.95], zoom: 10,
  wms: []
};
