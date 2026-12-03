### Public features

- Added: Degapp members can sign in with their Degapp email and password, without signing up first.
- Changed: signing up with your Degapp email and password links Degapp right away and skips the confirmation email.
- Changed: you can no longer sign up with an email that is already linked to a Degapp account; sign in instead.
- Added: the dashboard shows a block asking you to link Degapp when it is not linked yet.
- Added: when Degapp is linked, the dashboard explains what Deel je auto can do for now and links out to Degapp for everything else.
- Changed: the Degapp blocks sit in the same row as the other dashboard cards, at the same size, whether Degapp is linked or not.
- Changed: the link-Degapp card matches the other dashboard cards, with a shiny gradient border. The linked-account card matches them without that border.
- Removed: the sign-in choice between Degapp and owner onboarding; the sign-in button now opens the sign-in page directly.
- Added: a dedicated page explains how this app and Degapp connect, with a page for people who do not have a Degapp account yet.
- Changed: a Degapp account can be linked to only one account in this app.
- Fixed: you cannot link a Degapp email that another account already uses to sign in.
- Fixed: signing in with Degapp replaces the password on an account that was never confirmed.

### Technical

- Added the `playConnectorAuth` better-auth plugin: a Play fallback after `/sign-in/email` and a Play-aware hook before `/sign-up/email`.
- Play logins now time out after 8 seconds.
- Play connector emails are stored in lowercase and indexed. Existing rows with mixed-case emails still match, because lookups ignore case.
