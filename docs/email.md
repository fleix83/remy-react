# E-Mail-Versand (Auth-Mails)

Stand: 2026-12-17

## Ausgangslage

Supabase verschickt die Auth-Mails (Passwort zurücksetzen, Einladung durch
Admin, E-Mail-Bestätigung bei der Registrierung) derzeit über den eigenen,
geteilten Absender `noreply@mail.app.supabase.io`.

- Die Mails kommen an, landen aber im **Spam**: Der Absender gehört nicht zur
  eigenen Domain, Mail-Provider vertrauen ihm deshalb wenig, besonders bei
  Login- und Passwort-Links.
- Der eingebaute Versand ist auf **wenige Mails pro Stunde** begrenzt. Das
  betrifft auch Admin-Einladungen ("+ Neuer User" ohne Passwort) und die
  Bestätigung bei der Registrierung.
- Ohne eigenes SMTP stellt Supabase je nach Projekt-Einstellung nur an
  Mitglieder des Supabase-Teams zu.
- Wiederholte Anfragen innerhalb einer Minute lehnt Supabase ab
  ("For security purposes, you can only request this after N seconds") —
  das ist Drosselung, kein Fehler der App.

## Vor dem Launch erledigen

1. **Mail-Provider wählen** und als SMTP für die eigene Domain einrichten,
   z. B. Infomaniak (wird schon für die KI-Moderation genutzt), Postmark
   oder Brevo.
2. **In Supabase eintragen:** Dashboard → Authentication → Emails →
   SMTP Settings. Absender z. B. `noreply@remyforum.ch`.
3. **DNS-Einträge für remyforum.ch** setzen: **SPF, DKIM und DMARC**. Die
   genauen Werte liefert der Mail-Provider. Diese Einträge sorgen dafür,
   dass die Mails nicht im Spam landen.
4. **Optional:** Mail-Vorlagen unter Authentication → Email Templates auf
   Deutsch und im Ton von Remy formulieren (Passwort zurücksetzen,
   Einladung, Bestätigung). Klare, neutrale Formulierungen helfen auch
   gegen Spamfilter.

## Ebenfalls prüfen: Redirect-URLs

Der Reset-Link führt zurück auf `<Site-URL>/reset-password`
(`VITE_SITE_URL`, siehe `src/stores/auth.store.ts`). Steht die Adresse nicht
in der Liste der erlaubten Redirect-URLs, nimmt Supabase stattdessen die
Standard-Site-URL.

- Dashboard → Authentication → URL Configuration → Redirect URLs:
  `https://staging.remyforum.ch/**` und `https://remyforum.ch/**` eintragen.
- Im Repo (`supabase/config.toml`, nur lokal relevant) stehen bisher nur
  `remyforum.ch`, `www.remyforum.ch` und `localhost`.

## E-Mail-Adresse ändern (seit 2026-12-18)

- User ändern ihre Adresse in den Profil-Einstellungen unter «Login-Daten».
  Zuerst wird das aktuelle Passwort geprüft, dann schickt Supabase einen
  Bestätigungslink an die **neue** Adresse.
- Damit nur die neue Adresse bestätigen muss, im Dashboard ausschalten:
  Authentication → Providers → Email → **Secure email change**. Ist es an,
  geht der Link an beide Adressen und wer die alte nicht mehr hat, bleibt
  hängen. (`supabase/config.toml`: `double_confirm_changes = false`, gilt nur
  lokal.)
- Notfall (alte Adresse weg und ausgeloggt): Admin → Users → Brief-Symbol.
  Setzt die neue Adresse sofort als bestätigt, ohne Mail. Danach setzt die
  Person über «Passwort vergessen» ein neues Passwort.
- Wechsel auf eine Nicht-HIN-Adresse hebt die Therapeuten-Verifizierung auf
  (Trigger `on_auth_user_email_changed`), auch bei von Hand verifizierten
  Accounts. Die Admin-Checkbox kann sie wieder setzen.
