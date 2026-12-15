# tiznit-tracker

Broiler farm tracker (farms, rounds, expenses, sales, deaths, rent, workers),
running as one Cloudflare Worker with a D1 database (`tiznit-access-history`)
and a Google Sheet.

`src/worker.js` is the deployed bundle (server, page and browser code in one
file). There is no other copy of the source.

## Where the data lives

The owner chooses in the app: Account > Manage people > Database.

- **Google Sheet** (the default): the app reads and writes the Sheet directly,
  as it always has. D1 holds members, who-changed-what, the audit log, deleted
  rows and the write journal.
- **Database (D1)**: pressing "Move data to the database" copies the whole
  Sheet into D1 once (table `sheet_tabs`). From then on the app reads and
  writes D1 only, so opening it never waits on Google and Google's per-minute
  limits no longer matter. Every write is also queued (table `mirror`) and
  copied to the Sheet right after it is saved, and by a cron job every 5
  minutes, so the Sheet stays a live copy for viewing, printing and its
  formulas. If Google is down, saving still works and the copy catches up.
  Edits typed directly in the Sheet no longer reach the app.
- "Go back to Google Sheet" is allowed once every queued write has reached
  the Sheet.

## Tests

No credentials or network needed: the tests run the real Worker against an
in-memory Google Sheet and a SQLite stand-in for D1.

    npm test                                        # server checks
    node --no-warnings test/browser-queue.e2e.mjs   # offline queue, in Chromium
    node --no-warnings test/browser-admin.e2e.mjs   # Database switch, in Chromium

## Deploy

    npx wrangler deploy

`keep_vars = true` in `wrangler.toml` keeps the variables and secrets already
set in the Cloudflare dashboard. Check `compatibility_date` against the
dashboard (Worker > Settings) before the first deploy from here.

Optional variable: `ADMIN_EMAIL` sets the owner account (the email built into
the code is used when it is not set).
