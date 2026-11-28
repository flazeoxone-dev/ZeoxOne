# Indexation SEO automatique de ZeoxOne

## Ce qui est automatisé

Lorsqu'un article est ajouté ou modifié dans `articles/` et référencé dans `articles.json`, puis que le changement arrive sur `main`, GitHub Actions exécute `scripts/generate-sitemap.mjs`.

Le script :
- vérifie que chaque URL d'article du catalogue correspond à un fichier HTML existant ;
- reconstruit `sitemap.xml` à partir du catalogue et des pages publiques stables ;
- utilise la date du dernier commit Git du fichier pour `lastmod`, plutôt que la date de publication ;
- exclut `feedback.html` (volontairement en `noindex`), les paramètres de filtre et le doublon `index.html` ;
- échoue si un article du catalogue pointe vers un fichier manquant, un chemin invalide ou une URL dupliquée.

Le fichier `robots.txt` déclare déjà le sitemap de ZeoxOne. Google peut donc découvrir les nouvelles URLs à partir du sitemap mis à jour.

## Procédure pour chaque article

1. Créer le fichier HTML dans `articles/`.
2. Ajouter l'article à `articles.json` avec son URL relative.
3. Vérifier le HTML, les sources, le titre, la description, la canonical, le maillage interne et l'affichage mobile.
4. Fusionner/pousser l'article sur `main`.
5. Vérifier l'exécution du workflow **Update SEO sitemap** dans l'onglet Actions.
6. Contrôler ensuite l'état de l'URL dans Google Search Console ou OpenSEO.

Test local du sitemap :

```bash
node scripts/generate-sitemap.mjs --check
```

## Limite importante : sitemap ≠ indexation garantie

Cette automatisation met à jour le sitemap et facilite la découverte des nouvelles pages. Elle ne force pas Google à indexer une URL et ne garantit ni délai ni classement.

L'API d'inspection de Google Search Console permet de lire l'état d'indexation ; elle ne fournit pas de commande API pour demander l'indexation d'une URL. Pour une demande individuelle de nouvelle exploration, utiliser l'outil **Inspection de l'URL** dans Search Console. Google indique que l'exploration peut prendre de quelques jours à quelques semaines.

Documentation officielle :
- [Demander une nouvelle exploration à Google](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl)
- [API Search Console](https://developers.google.com/webmaster-tools/v1/api_reference_index)

## Permissions GitHub

Le workflow utilise le jeton automatique GitHub avec `contents: write`. Si le commit automatique est refusé, vérifier dans **Settings → Actions → General → Workflow permissions** que les workflows peuvent lire et écrire dans le dépôt.
