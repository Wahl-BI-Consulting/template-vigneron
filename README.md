# Clos du Vallon, démonstration vigneron

Site vitrine fictif conçu par Wahl BI Consulting : https://vigneron.wahl-bi-consulting.ch

- `index.html`, `style.css`, `app.js`, `coteau.js`, `menu.js` : page unique, sans bibliothèque ni requête externe.
- `coteau.js` : terrasses, murs, ceps, village, Alpes et lac en 3D (WebGL 2), éclairés par la position réelle du soleil à Lavaux. La vigne suit la saison ; une frise montre les douze mois. `coteau.webp` est une vue fixe du même décor, servie sans WebGL ou sans JavaScript.
- Vins : millésimes qui avancent chaque année en mai, conseil d’après le plat, fenêtre de garde.
- Carton de six : retrait ou envoi daté, fiche de cave A4 à imprimer, lien qui rouvre le même carton (`#carton=112345x1`).
- Trois soleils : lumière directe, réflexion de l’eau (loi de Fresnel) et chaleur des murs.
- Visites : heures d’ouverture, jours fériés vaudois, balades terminées avant le coucher du soleil, fichier d’agenda `.ics`. Rien n’est envoyé ni enregistré.
- Polices sous licence OFL dans `polices/`.

Publication : GitHub Pages, branche `main`. Le fichier `CNAME` porte le sous-domaine.
