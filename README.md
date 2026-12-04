# CPC Compte de Dépenses

Application web pour saisir mes frais de transport au quotidien, voir les totaux (jour, semaine, mois, année),
regrouper les journées en **comptes de dépenses**, marquer ceux qui sont payés (journées en vert #9DD099)
et imprimer le rapport. Les données se synchronisent entre tous mes appareils avec **Firebase**.

- `index.html` : page d'accueil aux couleurs de Postes Canada, avec le bouton **Compte de Dépenses**.
- `app.html` : l'application (connexion Google, puis calendrier et comptes de dépenses).
- Site : https://elcrossato.github.io/cpc-compte-depenses/

## Détail par journée (pour recopier le compte de dépenses)

Dans **Comptes de dépenses**, ouvre un compte : l'onglet **Détail par journée** montre chaque date avec le dépôt, l'adresse de départ
et l'adresse d'arrivée de chaque trajet (aller et retour), les km, le per diem choisi (déjeuner, dîner, souper, faux frais), les autres
frais et les remarques. Chaque adresse a son bouton **Copier**, chaque journée aussi, et **Copier tout** copie le compte au complet.
Le rapport imprimé contient la même section.

## Calcul des kilomètres

Dans **Paramètres**, entre l'adresse de ton domicile et celle de ton bureau chef. Pour chaque journée, l'application calcule
l'aller-retour vers le dépôt depuis chacun des deux, avec OpenStreetMap (gratuit, sans clé). Elle présélectionne le plus court
et remplit les km de l'aller et du retour (modifiables à la main). Les anciennes journées gardent leurs trajets de la charte. Les distances sont gardées sur l'appareil après le premier calcul.

## Où sont mes données ?

- Dans **Cloud Firestore** (projet Firebase `cpc-compte-depenses`, région Montréal), document `utilisateurs/<mon identifiant>`.
- Seul le compte Google connecté peut lire ou modifier ses données (règles Firestore ci-dessous).
- Hors ligne, les modifications restent sur l'appareil et sont envoyées automatiquement au retour du réseau.
- Un document Firestore est limité à environ 1 Mo, soit plusieurs années de saisies.

Règles Firestore à publier (Firestore Database → Règles) :

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /utilisateurs/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

Dans Firebase → Authentication : fournisseur **Google** activé, et `elcrossato.github.io` dans **Domaines autorisés**.

## Mise en ligne

Chaque modification poussée sur la branche `main` est publiée automatiquement par GitHub Actions
(`.github/workflows/deploy.yml`) sur GitHub Pages (Settings → Pages → Source : GitHub Actions).

## Travailler sur le code (facultatif)

```bash
npm install
npm run dev      # aperçu local
npm run build    # vérifie les types et génère dist/
```
