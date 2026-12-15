# tiznit-tracker

Broiler farm tracker (farms, rounds, expenses, sales, deaths, rent, workers),
running as one Cloudflare Worker. The Google Sheet holds the farm data; the
D1 database `tiznit-access-history` holds members, who-changed-what metadata,
the audit log, deleted rows and the write journal.

`src/worker.js` is the deployed bundle (server, page and browser code in one
file). There is no other copy of the source.

## Tests

No credentials or network needed: the tests run the real Worker against an
in-memory Google Sheet and a SQLite stand-in for D1.

    npm test                                       # server checks
    node --no-warnings test/browser-queue.e2e.mjs  # offline queue, in Chromium

## Deploy

    npx wrangler deploy

`keep_vars = true` in `wrangler.toml` keeps the variables and secrets already
set in the Cloudflare dashboard. Check `compatibility_date` against the
dashboard (Worker > Settings) before the first deploy from here.
