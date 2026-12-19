# Repère — espace de révision

Repère est un site statique, sans compte ni backend. Les DS, matières, ressources, cartes et statistiques sont stockés dans `localStorage` sur l’appareil et dans le navigateur où le site est ouvert. Utilise **Données & réglages → Exporter JSON** pour garder une sauvegarde ou transférer ton espace.

## Lancer en local

Évite d’ouvrir `index.html` directement : les navigateurs peuvent bloquer le chargement de `data/infos.json` depuis une adresse `file://`.

### Windows : double-clic

Double-clique sur **`Lancer-Repere.bat`** dans le dossier du site. Le lanceur démarre le serveur local et ouvre automatiquement http://localhost:8000 dans le navigateur. Laisse sa fenêtre ouverte pendant l’utilisation ; ferme-la pour arrêter le serveur.

Pour avoir une icône sur le bureau : clic droit sur `Lancer-Repere.bat` → **Envoyer vers** → **Bureau (créer un raccourci)**, puis renomme le raccourci en « Repère » si tu veux. Ne déplace pas le fichier `.bat` lui-même hors du dossier du site.

Python ne doit être installé qu’une seule fois. En revanche, le petit serveur local doit être démarré à chaque session d’utilisation : c’est exactement ce que le lanceur automatise.

### Lancement manuel

Depuis le dossier du site :

```bash
python -m http.server 8000
```

Puis visite [http://localhost:8000](http://localhost:8000). Aucune compilation n’est nécessaire.

## Publier

Le dossier `repere` est la racine du site. Publie son contenu sur GitHub Pages ou Cloudflare Pages comme site statique, sans commande de build. Vérifie que le fichier `data/infos.json` est inclus au chemin `data/infos.json`.

## Infos quotidiennes

Le site recharge `data/infos.json` à l’ouverture. Une autre IA ou une personne peut remplacer ce fichier chaque jour. Format attendu :

```json
{
  "generated_at": "2026-12-19T07:00:00+01:00",
  "date": "2026-12-19",
  "items": [
    {
      "id": "physique-2026-12-19-1",
      "category": "physique",
      "title": "Titre",
      "summary": "Résumé court",
      "why_it_matters": "Pourquoi c’est intéressant",
      "image_url": "https://…",
      "image_alt": "Description accessible de l’image",
      "image_credit": "Photo ou illustration : nom du crédit",
      "source_name": "Nom de la source",
      "source_url": "https://example.org/article",
      "tags": ["espace", "quantique"]
    }
  ]
}
```

Catégories prévues : `physique`, `maths`, `film`. Le fichier fourni contient l’édition du 19 décembre 2026 préparée par goat (physique, maths et film, avec sources). L’édition du 18 décembre 2026 est conservée dans `data/infos-2026-12-18.json`. Pour publier une nouvelle édition, remplace `data/infos.json` par un fichier au même format.

## Fonctions

- Tableau de bord avec prochaine action, infos récentes, DS à venir, matières et objectif hebdomadaire.
- Ajout, modification, suppression et filtres pour les DS (date, matière, chapitres, priorité, statut).
- Bibliothèque de matières avec cours, khôlles, fiches et exercices.
- Cartes de révision avec intervalles progressifs inspirés de la répétition espacée : « À revoir », « Difficile », « Bien », « Facile ».
- Création simple de cartes depuis les lignes d’un cours, édition manuelle, ou import en lots au format `question | réponse`.
- Bibliothèque PDF persistante dans IndexedDB : import multiple par sélection ou glisser-déposer, classement par matière/chapitre/DS lié, recherche, dernière page, marque-pages, notes et création de cartes depuis les notes. Les fichiers ne quittent pas l’appareil.
- Export/import JSON des données utilisateur.
- Plan de révision automatique avant un DS : rétroplanning J-14 à J-1 selon le temps restant, chapitres classés par maîtrise croissante, sessions ajoutées au planning hebdomadaire et visibles dans « À faire aujourd’hui ».
- Application web installable (PWA) : manifeste, icônes, bouton d’installation quand le navigateur le propose et cache hors ligne de l’interface.
- Interface responsive, navigation mobile, filtres et commandes utilisables au clavier.

La création de cartes depuis des notes est une aide locale par ligne, pas une génération par modèle d’IA. Les cartes obtenues sont à relire et corriger. Le site n’envoie aucun cours à un service externe.

## Vie privée et limites

Les données du navigateur ne sont pas synchronisées entre appareils et peuvent disparaître si les données du site sont effacées. Exporte régulièrement une sauvegarde. Les PDF sont conservés dans IndexedDB sur cet appareil et dans ce navigateur, mais ils ne sont pas inclus dans l’export JSON ; télécharge-les depuis la bibliothèque si tu veux une copie de secours. Les infos quotidiennes sont des contenus éditoriaux à sourcer ; le site se contente d’afficher le fichier fourni.

## Planning, maîtrise et concentration

Le planning hebdomadaire accepte des sessions avec matière, chapitre, date, heure et durée. Chaque ressource de cours ou de khôlle possède aussi un niveau de maîtrise à mettre à jour dans la bibliothèque. Le minuteur de concentration dure 25 minutes ; seules les sessions terminées sont ajoutées au total hebdomadaire.
## Exercices Python

La page **Python** propose 18 exercices où tu écris du code dans un éditeur, exécutes ton programme et le compares à des tests automatiques. Les sujets couvrent les variables, les conditions, les boucles, les listes, les fonctions et les chaînes de caractères. Chaque exercice comprend un indice, une solution consultable et un niveau allant de débutant à défi ; le parcours augmente progressivement en difficulté.

L’exécution utilise [Pyodide](https://pyodide.org/en/stable/usage/downloading-and-deploying.html), chargé à la première exécution depuis le CDN officiel jsDelivr (version 314.0.8). Le code s’exécute dans un Web Worker module sur ton appareil ; le site ne transmet ni ton code ni tes réponses. Une connexion Internet est nécessaire pour télécharger le moteur au premier lancement. Les exécutions sont interrompues après 8 secondes pour éviter qu’un code bloqué ne fige la page. Pour le lancement local, démarre le serveur décrit plus haut au lieu d’ouvrir directement `index.html`.



## Plan automatique, PDF et application

### Plan de révision automatique

Dans **Planning**, choisis un DS, une durée de session et une heure habituelle, puis clique sur **Générer mon plan**. Repère crée des sessions de diagnostic, cours, exercices, annale chronométrée, correction d’erreurs et synthèse jusqu’à la veille du DS. Les chapitres viennent des ressources de la matière, en commençant par les moins maîtrisés, ou du sujet du DS. Régénérer le plan remplace les anciennes sessions automatiques de ce DS sans toucher aux sessions manuelles. La case dans le formulaire d’ajout de DS peut aussi générer le plan immédiatement.

### Bibliothèque PDF

Dans **Bibliothèque PDF**, renseigne éventuellement matière, chapitre et DS lié avant de déposer un ou plusieurs PDF. Ils sont stockés localement dans IndexedDB. À l’ouverture, tu peux enregistrer la dernière page, ajouter des marque-pages, prendre des notes et transformer ces notes en flashcards. Le classement reste modifiable dans le lecteur.

### Installer Repère comme application

Repère contient un manifeste PWA, des icônes et un service worker. Sur Windows, ouvre le site avec Edge ou Chrome via le lanceur local, puis utilise **Données & réglages → Installer Repère** si le bouton apparaît, ou le menu du navigateur. L’interface est ensuite mise en cache pour le mode hors ligne ; les infos du jour sont rafraîchies quand le réseau est disponible.

Pour une installation complète sur iPhone et un accès sans lanceur, il faudra publier le dossier sur une adresse HTTPS, par exemple GitHub Pages ou Cloudflare Pages, puis utiliser **Partager → Sur l’écran d’accueil** dans Safari.

## Fonctions complètes ajoutées le 19 décembre 2026

### Journal d’erreurs

L’onglet **Journal d’erreurs** permet de noter matière, chapitre, type d’erreur, description et correction. Chaque erreur reçoit une date « à refaire » (trois jours plus tard par défaut), peut être reportée, marquée comme corrigée ou transformée en flashcard. Les statistiques montrent les erreurs dues et le type le plus fréquent.

### Flashcards avancées

Chaque réponse est historisée pour calculer la rétention sur 30 jours, le nombre de révisions, les cartes matures et les cartes dues pendant les sept prochains jours. Les cartes peuvent être exportées et importées au format texte tabulé d’Anki. Une photo de cours peut aussi être analysée par OCR dans le navigateur, après chargement de Tesseract.js depuis Internet ; le texte reconnu doit être relu avant création des cartes.

### Infos interactives

Les infos disposent d’archives par date via `data/archives.json`, de favoris, d’un marquage lu/non lu, d’un mini-quiz de trois questions, d’une explication simplifiée et d’un rapprochement automatique avec les matières, chapitres et DS renseignés dans Repère.

### Synchronisation et publication

Le site reste installable comme PWA et prêt à publier en HTTPS. Dans **Données & réglages**, une synchronisation optionnelle peut envoyer ou récupérer la sauvegarde JSON dans un dépôt GitHub privé. Le jeton doit être finement limité à ce dépôt ; il reste dans la session du navigateur et n’est pas exporté. Ne jamais synchroniser de données personnelles vers un dépôt public.

La publication elle-même demande un compte d’hébergement, par exemple GitHub Pages, Cloudflare Pages ou Vercel. Une fois le site publié en HTTPS et le dépôt relié à goat, les éditions quotidiennes pourront mettre à jour `data/infos.json` et les archives directement dans le dépôt.

### Identité goat

Le bouton **Mode goat néon** active un thème sombre comic néon avec l’avatar ingénieur/physicien de goat. La page d’accueil affiche des badges de régularité fondés sur les sessions, cartes, exercices Python, erreurs corrigées, plans terminés et infos favorites.

## Accueil personnalisé et confidentialité

Au premier lancement, Repère propose un court questionnaire : prénom, surnom, filière, niveau, matières, emploi du temps de révision et centres d’intérêt. Le profil sert à créer les matières, régler l’objectif hebdomadaire, proposer des horaires de plan automatique et mettre en avant localement les infos correspondantes.

Le profil est stocké uniquement dans le navigateur de chaque personne. Il n’y a ni compte, ni analytics, ni envoi du profil vers un serveur. Chaque ami qui ouvre le site publié obtient donc son propre espace, séparé de celui des autres. La synchronisation GitHub reste facultative et doit utiliser un dépôt privé personnel.

Le site inclut `noindex`, une politique de sécurité du contenu, `Referrer-Policy: no-referrer` et des en-têtes de sécurité pour Vercel/Cloudflare/Netlify. Ces protections réduisent les risques, mais l’adresse publiée reste accessible à toute personne qui la connaît : seules l’interface et les infos quotidiennes sont publiques, pas les données personnelles locales.

## Programmes, khôlles et thèmes PDF

- **Programmes** : génération automatique sur 7, 14 ou 28 jours à partir des DS, cours et niveaux de maîtrise, flashcards dues, erreurs à refaire, khôlles et emploi du temps du profil. Export calendrier `.ics` et impression.
- **Khôlles** : espace classe préparatoire avec planning des oraux, examinateur, salle, programme, note, retour, bibliothèque PDF des planches et simulateur oral chronométré.
- **Bibliothèque PDF par thèmes** : classement par matière, chapitre, thème libre et type (cours, khôlle, annale, exercices, fiche, correction), avec collections de thèmes cliquables.
- Une khôlle peut générer une erreur à refaire ou une flashcard ; le programme automatique tient compte des khôlles à venir.

## Synchronisation PC et téléphone

La synchronisation utilise un dépôt GitHub privé séparé, par défaut `baptvndb/repere-data`, et un jeton finement limité à ce seul dépôt avec Contents en lecture/écriture. Le jeton est enregistré uniquement sur chaque appareil. Une fois configurée, Repère envoie automatiquement les modifications quelques secondes après chaque changement et récupère les nouveautés à l’ouverture ou au retour dans l’application. En cas de modifications simultanées sur deux appareils, Repère signale le conflit au lieu d’écraser silencieusement les données. Les fichiers PDF restent locaux à chaque appareil.
