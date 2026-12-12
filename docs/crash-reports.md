# Rapports de plantage · Crash reports (HSH-73)

*Built on the `crash-log` branch, switched OFF. Nothing is live until you do the 3 steps below.*

```mermaid
flowchart LR
  A[📱 L'appli plante<br>app crashes] --> B["« Oups… Envoyer ? »<br>one calm line"]
  B -- tap Envoyer / Send --> C[Relais Supabase<br>tient la clé Jira<br>holds the Jira key]
  C --> D[Jira HSH / KAN<br>1 ticket par bogue<br>1 issue per bug]
  B -- ✕ --> E[Rien n'est envoyé<br>nothing sent]
```

## Français

**Ce qui est prêt (testé) :**
- L'appli attrape les plantages et montre une seule ligne calme : « Oups, quelque chose a coincé. M'envoyer un rapport ? (rien de personnel) ». Rien ne part sans le tap.
- Le rapport contient : l'appli et sa version, l'écran, l'erreur, le navigateur et le téléphone, l'heure, et les 8 derniers boutons touchés (leur nom, jamais le texte). Les courriels et les numéros sont retirés.
- Une seule fois par jour pour le même bogue, sur un même téléphone. Les pertes de réseau ne comptent pas comme des bogues.
- Le relais crée un ticket Jira (étiquette « crash »). Si le même bogue revient, il ajoute un commentaire « vu encore » au lieu d'un nouveau ticket. Il refuse les autres sites et ralentit les abus.
- Un seul relais pour Home Sweet Home (HSH) et Trajet (KAN).
- La page Confidentialité l'explique.

**Ce qu'il te faut faire (10 minutes) — ne colle jamais la clé dans une conversation :**
1. **Créer une clé Jira.** Va sur id.atlassian.com → *Sécurité* → *Créer et gérer les jetons d'API* → *Créer un jeton d'API*. Nom : `crash relay`. Copie-la.
2. **La ranger dans Supabase.** Tableau de bord Supabase → ton projet → *Edge Functions* → *Secrets* → ajoute :
   - `JIRA_SITE` = `trajet-alpha.atlassian.net`
   - `JIRA_EMAIL` = le courriel de ton compte Atlassian
   - `JIRA_TOKEN` = la clé copiée à l'étape 1
3. **Me dire « vas-y ».** Je déploie le relais (sans clé dans le code) et j'allume `CRASH_REPORTS` dans une nouvelle version alpha.

Pour Trajet : dis-moi l'adresse en ligne de Trajet, je l'ajoute à la liste des sites acceptés.

Coût : 0 $ (Supabase gratuit : 500 000 appels par mois).

## English

**What's ready (tested):**
- The app catches crashes and shows one calm line: "Oops, something got stuck. Send me a report? (nothing personal)". Nothing leaves without the tap.
- The report holds: the app and its version, the screen, the error, the browser and phone, the time, and the last 8 taps (their names, never the text). Emails and numbers are removed.
- Only once a day per bug, per phone. Network drops don't count as bugs.
- The relay files a Jira issue (label "crash"). If the same bug comes back, it adds a "seen again" comment instead of a new issue. It refuses other websites and slows down abuse.
- One relay for both Home Sweet Home (HSH) and Trajet (KAN).
- The Privacy page explains it.

**What you need to do (10 minutes) — never paste the key into a chat:**
1. **Make a Jira key.** Go to id.atlassian.com → *Security* → *Create and manage API tokens* → *Create API token*. Name: `crash relay`. Copy it.
2. **Store it in Supabase.** Supabase dashboard → your project → *Edge Functions* → *Secrets* → add:
   - `JIRA_SITE` = `trajet-alpha.atlassian.net`
   - `JIRA_EMAIL` = your Atlassian account email
   - `JIRA_TOKEN` = the key from step 1
3. **Tell me "go".** I deploy the relay (no key in the code) and switch on `CRASH_REPORTS` in a new alpha.

For Trajet: tell me Trajet's live address and I'll add it to the allowed sites.

Cost: $0 (Supabase free plan: 500,000 calls a month).
