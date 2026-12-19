# Connexion par courriel / Email sign-in link

Le code est prêt, mais caché (`EMAIL_LINK: false` dans `app/config.js`). Il reste à brancher un expéditeur de courriels gratuit.
The code is ready but hidden (`EMAIL_LINK: false` in `app/config.js`). It needs a free email sender first.

Pourquoi : l'expéditeur par défaut de Supabase n'écrit qu'aux membres de l'équipe du projet.
Why: Supabase's built-in sender only mails members of the project team.

## Étapes / Steps (gratuit / $0)

1. Crée un compte Gmail réservé à l'appli (ton courriel perso reste privé). / Create a Gmail account just for the app (keeps your personal address private).
2. Dans ce compte, active la validation en deux étapes. / In that account, turn on 2-Step Verification.
3. Va à myaccount.google.com/apppasswords et crée un mot de passe d'application. / Create an app password at myaccount.google.com/apppasswords.
4. Supabase → Authentication → Emails → SMTP Settings → active / turn on:
   - Host `smtp.gmail.com`, Port `465`
   - Username et Sender email : le Gmail de l'appli / the app's Gmail
   - Password : le mot de passe d'application / the app password
   - Sender name : `Home Sweet Home`
5. Authentication → URL Configuration : Site URL et Redirect URLs = `https://valeriapetit.github.io/glowing-octo-telegram/`

Ne colle jamais le mot de passe dans un clavardage ou dans le code : seulement dans Supabase.
Never paste the password into a chat or the code: only into Supabase.

Ensuite, dis « c'est fait » : on passe `EMAIL_LINK` à `true`, on met à jour la page Confidentialité et on teste.
Then say "done": we switch `EMAIL_LINK` to `true`, update the privacy page and test.
