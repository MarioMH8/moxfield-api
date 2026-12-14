---
'moxfield-api': minor
---

Add the `moxfield-api login` command. It opens the browser already installed on the machine, lets a person sign in and solve Moxfield's Turnstile challenge, and writes the session to `$XDG_CONFIG_HOME/moxfield-api/auth.json` with mode `600`, ready to pass as `auth`. It needs the optional `playwright-core` peer and never stores or forwards a password.
