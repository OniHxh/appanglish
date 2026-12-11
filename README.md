# AppAnglish 🦝

Web app installable (PWA) pour apprendre l'**anglais américain** de zéro jusqu'au niveau **B1**, en 360 jours, avec Rocky le raton laveur voyageur. Interface en français, sans serveur, sans compte, sans IA : tout le contenu est embarqué et la progression reste sur l'appareil.

## État d'avancement

| Étape du plan (§15) | État |
|---|---|
| 1. Squelette, PWA, déploiement, sauvegarde export/import | ✅ |
| 2. Moteur de leçon (10 types d'exercices), cœurs, écran de fin, **unité 1 complète** | ✅ |
| 3. Gamification : XP, niveaux, série, gels, gemmes, boutique, badges, mascotte SVG | ✅ |
| 4. Répétition espacée (Leitner), entraînement, « Mes mots » | ✅ |
| 5. Contenu A1 : unités 2 à 9, test de fin d'étape (jour 90) — 865 mots | ✅ |
| 6. Finitions : onboarding, mode sombre, journal hors appli ✅ · tests sur iPhone réel ⏳ | 🟡 |
| 7. Contenu A2 (unités 10–18) | ⏳ |
| 8. Contenu B1 (unités 19–36) | ⏳ |

Les types `dictation`, `reading`, `dialogue_listening` et `writing_model` sont déjà implémentés dans le moteur ; ils seront utilisés par le contenu des étapes 2 et 3.

## Lancer en local

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # tests unitaires (Vitest)
npm run validate-content
npm run build        # build de production dans dist/
npm run preview      # sert dist/ pour tester le mode hors ligne
```

## Déployer sur GitHub Pages

1. Créer un dépôt GitHub (n'importe quel nom : l'appli utilise des chemins relatifs).
2. Pousser le code sur la branche `main`.
3. Dans le dépôt : **Settings → Pages → Build and deployment → Source : GitHub Actions**.
4. Chaque push sur `main` lance `.github/workflows/deploy.yml` : validation du contenu, tests, build, déploiement. L'adresse s'affiche dans l'onglet *Actions* (forme `https://<utilisateur>.github.io/<dépôt>/`).

## Installer sur iPhone

1. Ouvrir l'adresse GitHub Pages dans **Safari**.
2. Bouton **Partager** → **Sur l'écran d'accueil** → **Ajouter**.
3. Ouvrir l'appli une fois en ligne : tout est ensuite mis en cache et fonctionne **hors ligne**.
4. Couper le mode silencieux pour entendre la voix. Le micro (exercices de prononciation) dépend de Safari : s'il n'est pas disponible, ces exercices sont simplement retirés.

⚠️ La progression est stockée dans le navigateur de l'appareil. Exporter régulièrement depuis **Paramètres → Exporter ma progression** (vers Fichiers / iCloud Drive). L'import se fait depuis le même écran.

## Organisation du code

```
src/
  content/        contenu pédagogique
    unit01.ts       unité 1 écrite à la main (format « source » détaillé)
    unit02…09.ts    unités 2 à 9 au format compact `L(...)`
    source.ts       format source : mots, grammaire, phrases avec [trous], dialogue, phrases à prononcer
    generate.ts     génère les exercices (QCM, ordre des mots, écoute, trous, paires…) de façon déterministe
    index.ts        assemble les unités : leçons (jours 1–4, 6–9), révision (jour 5), test (jour 10) ;
                    test de fin d'étape aux jours 90, 180 et 360
    plan.ts         titres et couleurs des 36 unités
  lib/            logique pure, testée
    answer.ts       normalisation, contractions, dictée, similarité de prononciation
    leitner.ts      5 boîtes (1, 2, 4, 8, 16 jours)
    streak.ts       série + gels de série (date locale)
    xp.ts           XP et niveaux
    game.ts         déblocage, séance du jour, fin de session, boutique, journal
    practice.ts     révision espacée, compétence du jour, entraînement générés à la volée
    progress.ts     objet de progression versionné, migrations, export/import
    speech.ts       synthèse vocale en-US + reconnaissance vocale
    sfx.ts          sons d'interface (Web Audio)
  components/     Rocky (SVG), exercices, UI
  screens/        accueil, session, fin, mots, journal, boutique, profil, paramètres, onboarding
scripts/validate-content.ts
tests/
```

### Ajouter une unité

1. Copier `src/content/unit09.ts` en `unitNN.ts` (8 leçons `L(...)`, jours `(N-1)*10 + 1…4` et `+6…9`).
2. L'ajouter à `UNIT_SOURCES` dans `src/content/index.ts`.
3. `npm run validate-content` : vérifie jours sans trou, ids uniques, réponses présentes dans les choix, mots introduits avant usage, aucun mot anglais réintroduit deux fois, orthographe et vocabulaire britanniques.

## Choix faits (§16) — à valider

- **Nom** : « AppAnglish » ; **mascotte** : « Rocky », raton laveur avec casquette rouge et sac à dos (thème road trip). Faciles à changer (`index.html`, `vite.config.ts`, `src/components/Mascot.tsx`).
- **Stockage** : `localStorage` (synchrone, simple ; la progression fait quelques dizaines de Ko).
- **Police** : Nunito, embarquée via `@fontsource` (fonctionne hors ligne, pas d'appel à Google Fonts).
- **Couleurs des unités** : palette de 9 couleurs qui tourne (`src/content/plan.ts`).
- **Niveaux** : passer du niveau n à n+1 coûte 50 × n XP.
- **Prix boutique** : gel 50, recharge de cœurs 100, accessoires 40 à 120 gemmes. Gemmes de série : 20 / 50 / 100 / 150 / 250 aux paliers 7 / 30 / 100 / 200 / 365 jours.
- **Gemmes** gagnées seulement à la première réussite d'une leçon (pas en la refaisant), pour éviter le farming.
- **Séance du jour** : le bloc « Révision espacée » est validé d'office s'il n'y a aucun mot dû.
- **Exercices** générés à partir de phrases écrites à la main : le contenu reste lisible et rapide à écrire, et chaque leçon garde 18–22 exercices dont ~30 % réutilisent les leçons précédentes.
