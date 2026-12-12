# CI/CD : ce qui tourne aujourd'hui · What runs today

*Prep for the CI/CD lesson. Plain language, French first, then English.*

```mermaid
flowchart LR
  A[Claude pousse sur main<br>push to main] --> B[✅ tests<br>37 vérifications · checks]
  A -. à la main · by hand .-> C[publish-pages.sh<br>→ gh-pages]
  C --> D[GitHub Pages<br>met en ligne · goes live]
  D --> E[🌐 live site check<br>le vrai site · the real site]
  F[Chaque lundi<br>every Monday] --> E
```

## Français

**CI** (intégration continue) = des robots qui vérifient chaque changement.
**CD** (déploiement continu) = des robots qui mettent en ligne ce qui a passé les vérifications.

### Ce qu'on a déjà

| Quand | Quoi | Combien de temps |
|---|---|---|
| Chaque envoi (push) sur GitHub | **tests** : ouvre l'appli comme un téléphone et clique partout, vérifie la vie privée (personne ne voit les données d'un autre), le pot à pourboires et le fichier calendrier. 37 vérifications. | ~1 min |
| Après chaque mise en ligne | **GitHub Pages** publie le site. | ~30 s |
| Après chaque mise en ligne + chaque lundi | **live site check** : les mêmes tests, mais sur le vrai site en ligne. | ~2 min |

Coût : 0 $. GitHub Actions est gratuit pour un dépôt public.

### Ce qui manque (du plus utile au moins utile)

1. **La mise en ligne n'attend pas les tests.** Aujourd'hui, c'est Claude qui lance `publish-pages.sh` à la main, après avoir vu les tests passer. Un robot pourrait le faire lui-même, *seulement si* les tests sont verts. C'est le vrai « CD ». Aucun secret à ajouter.
2. **Les changements de base de données (Supabase) ne sont pas automatiques.** C'est pour ça que l'équipe et « Fermer mon compte » attendent encore (HSH-69). On peut les automatiser, mais il faut une clé Supabase rangée comme secret GitHub, donc ton accord et quelques étapes de ta part.
3. **Alertes de sécurité GitHub** (Dependabot, blocage des secrets) : deux interrupteurs à allumer dans les réglages du dépôt (HSH-33, besoin de toi).
4. **Vérif d'accessibilité automatique** (contraste, étiquettes pour lecteur d'écran) : gratuit, à ajouter aux tests.
5. **Même chose pour Trajet** : un seul modèle de robot pour toutes tes applis.

Rien de cassé trouvé : je n'ai rien changé à la CI.

## English

**CI** (continuous integration) = robots that check every change.
**CD** (continuous delivery) = robots that put online whatever passed the checks.

### What we already have

| When | What | How long |
|---|---|---|
| Every push to GitHub | **tests**: opens the app like a phone and taps everywhere, checks privacy (nobody sees anyone else's data), the tip jar and the calendar file. 37 checks. | ~1 min |
| After each publish | **GitHub Pages** puts the site online. | ~30 s |
| After each publish + every Monday | **live site check**: the same tests, run against the real live site. | ~2 min |

Cost: $0. GitHub Actions is free for a public repository.

### What's missing (most useful first)

1. **Publishing doesn't wait for the tests.** Today Claude runs `publish-pages.sh` by hand after seeing the tests pass. A robot could do it, *only when* the tests are green. That's real "CD". No secret needed.
2. **Database (Supabase) changes aren't automatic.** That's why the team and "Close my account" are still waiting (HSH-69). We can automate it, but it needs a Supabase key stored as a GitHub secret, so your OK and a few steps from you.
3. **GitHub security alerts** (Dependabot, secret push protection): two switches in the repository settings (HSH-33, needs you).
4. **Automatic accessibility check** (contrast, screen-reader labels): free, can be added to the tests.
5. **The same for Trajet**: one robot template for all your apps.

Nothing broken found: I changed nothing in CI.
