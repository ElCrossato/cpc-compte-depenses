# Frais de transport · Postes Canada

Application web pour saisir mes frais de transport au quotidien, voir les totaux (jour, semaine, mois, année),
regrouper les journées en **comptes de dépenses**, marquer ceux qui sont payés (journées en vert #9DD099)
et imprimer le rapport.

- `index.html` : page d'accueil aux couleurs de Postes Canada, avec le bouton **Compte de Dépenses**.
- `app.html` : l'application (le bouton ouvre directement `app.html#comptes`).

## Mettre en ligne avec GitHub Pages

1. Sur github.com, créer un nouveau dépôt **privé** (ex. `frais-de-transport`).
2. **Add file → Upload files** : glisser tout le contenu de ce dossier (y compris le dossier `.github`), puis **Commit changes**.
   > Le dossier `.github` est caché sur certains ordinateurs : affichez les fichiers cachés, ou créez le fichier
   > `.github/workflows/deploy.yml` avec **Add file → Create new file** et collez-y son contenu.
3. **Settings → Pages → Build and deployment → Source : GitHub Actions**.
4. Onglet **Actions** : attendre la fin de « Publier sur GitHub Pages » (1 à 2 minutes).
5. L'adresse du site s'affiche dans **Settings → Pages** (ex. `https://<utilisateur>.github.io/frais-de-transport/`).

> GitHub Pages sur un dépôt privé demande un forfait GitHub payant (Pro, Team ou Enterprise).
> Avec un compte gratuit, le dépôt doit être public : le code serait alors visible par tous
> (vos données, elles, ne sont jamais dans le dépôt).

## Où sont mes données ?

Les saisies sont conservées **dans le navigateur** (localStorage) de l'appareil utilisé.
Elles ne sont pas envoyées sur Internet, ni dans GitHub, ni synchronisées entre appareils.
Effacer les données du navigateur les supprime.

## Travailler sur le code (facultatif)

```bash
npm install
npm run dev      # aperçu local
npm run build    # génère le dossier dist/
```

Les montants alloués, les dépôts (`src/data/reference.ts`) et les jours fériés se modifient dans le code
ou directement dans l'application (bouton **Montants alloués**).
