# Fieldwork Coffee • Web

This independent demo simulates pickup. No payment provider or real fulfillment is connected. Use fictional aliases. Staff access is a shared key for this private demo only. Do not publish the key or use this setup for a real café.

## Run locally
Use Node 22.13+ and npm. From this folder run the following in a POSIX shell. Generate the local key once, never reuse the live key. Only run the initial migration once per fresh database.

    npm ci
    printf 'STAFF_KEY=%s\n' "$(openssl rand -hex 16)" > .dev.vars
    npm run build
    node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_curvy_secret_warriors.sql
    node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_amusing_mole_man.sql
    npm run start -- --env-file "$PWD/.dev.vars" --port 8794

Open http://127.0.0.1:8794 in a browser. Use the key value from the local .dev.vars file at Staff. Keep that file private. Run the following from a second terminal against a disposable local database. It adds a sample order and temporarily changes stock.

    PORT=8794 node --env-file=.dev.vars test.mjs

## Operate
Select Help me choose, try Fruity under $30 and ask What about 20 cups? Add the two bags and continue to checkout. The 4242 test card simulates approval. The 0002 card simulates a decline without creating an order. Cancel returns to the intact basket. Pay at pickup reserves the order with a pickup payment label. No actual card entry or financial network is involved. In Staff, advance the order through preparing, ready and collected. Return to Orders and view the receipt. Only the ten most recent receipt references are kept on a browser. Clearing browser storage loses them. The staff queue shows up to 200 orders, with outstanding orders first. Its demo value summarizes that view. Sign out after use. To test sold-out behavior, toggle an item in Staff and try to buy it. Restore its availability afterward.

Brew Guide uses a local catalog and matching rules. A compatible installed browser LanguageModel can also classify taste. Voice uses the device browser's dictation and read-aloud features. Availability depends on the browser, hardware, permissions and connection. Do not speak private information. On mobile, add the site to the home screen. First visit online. Offline mode offers a read-only catalog and marks favorites.

## Deployment and recovery
This source copy is independent of the original hosting account. To deploy on Sites, register a new project and database first. GitHub Pages alone cannot run the server or database. Keep D1 binding DB and set STAFF_KEY as a secret before deployment. To rotate the staff key, update that secret and redeploy. Existing keys stop working once that version serves. Before changes, retain a known good version and a provider database backup. Append migrations under drizzle and review them before publishing. To roll back, restore the previous compatible build. Restore any backup into a separate database first and check order counts before switching. A code rollback does not reverse a migration.

Before any commercial use replace staff keys with individual accounts, add abuse controls, retention rules, order reconciliation and operational monitoring, obtain business approval of privacy, payment and pickup terms, and verify devices and accessibility.
