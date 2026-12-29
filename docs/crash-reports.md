# Rapports de plantage · Crash reports (HSH-73)

*On since alpha 0.27. No Jira key anywhere: not in the page, not in the relay.*

```mermaid
flowchart LR
  A[📱 L'appli plante<br>app crashes] --> B["« Oups… Envoyer ? »<br>one calm line"]
  B -- tap Envoyer / Send --> C[Relais Supabase<br>crash-report]
  C --> D[(Table privée<br>private table<br>crash_reports)]
  D -- 1 fois par jour<br>once a day --> E[Jira HSH / KAN<br>1 ticket par bogue<br>1 issue per bug]
  B -- ✕ --> F[Rien n'est envoyé<br>nothing sent]
```

## Français

**Comment ça marche :**
- L'appli attrape les plantages et montre une seule ligne calme : « Oups, quelque chose a coincé. M'envoyer un rapport ? (rien de personnel) ». Rien ne part sans le tap.
- Le rapport contient : l'appli et sa version, l'écran, l'erreur, le navigateur et le téléphone, l'heure, et les 8 derniers boutons touchés (leur nom, jamais le texte). Les courriels et les numéros sont retirés sur le téléphone, puis encore une fois par le relais.
- Une seule fois par jour pour le même bogue, sur un même téléphone. Les pertes de réseau ne comptent pas comme des bogues.
- Le relais (`supabase/functions/crash-report`) vérifie le rapport et le range dans une **table privée** (`crash_reports`) : une ligne par bogue et par jour, avec un compteur « vu ». Il refuse les autres sites, les rapports de plus de 8 Ko et plus de 5 rapports par heure pour une même adresse. Au maximum 200 bogues différents par jour.
- Personne ne peut lire cette table depuis l'appli : seulement toi, dans le tableau de bord Supabase.
- **Une fois par jour**, une tâche classe les nouveaux bogues dans Jira (un ticket par bogue, un commentaire « vu encore » s'il revient).
- Un seul relais pour Home Sweet Home (HSH) et Trajet (KAN).
- La page Confidentialité l'explique.

Coût : 0 $ (Supabase gratuit).

## English

**How it works:**
- The app catches crashes and shows one calm line: "Oops, something got stuck. Send me a report? (nothing personal)". Nothing leaves without the tap.
- The report holds: the app and its version, the screen, the error, the browser and phone, the time, and the last 8 taps (their names, never the text). Emails and numbers are removed on the phone, then again by the relay.
- Only once a day per bug, per phone. Network drops don't count as bugs.
- The relay (`supabase/functions/crash-report`) checks the report and stores it in a **private table** (`crash_reports`): one row per bug per day, with a "seen" count. It refuses other websites, reports over 8 KB, and more than 5 reports an hour from one address. At most 200 different bugs a day.
- Nobody can read that table from the app: only you, in the Supabase dashboard.
- **Once a day**, a job files new bugs in Jira (one issue per bug, a "seen again" comment if it comes back).
- One relay for both Home Sweet Home (HSH) and Trajet (KAN).
- The Privacy page explains it.

Cost: $0 (Supabase free plan).

## Technical

- App side: `app/crash.js`, switched on by `CRASH_REPORTS: true` in `app/config.js`. Posts to `/functions/v1/crash-report` with the public key only.
- Relay: `supabase/functions/crash-report/index.ts` (verify JWT off). Inserts through `rpc('record_crash')` with the service role key, which only the function holds (Supabase sets it as a function secret).
- Database: `crash_reports` and `record_crash()` in `supabase/schema.sql`. RLS on, no policy; only `service_role` can run `record_crash`.
