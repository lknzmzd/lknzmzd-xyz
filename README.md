# LKNZMZD.XYZ · Systems Gateway 3.0

[Directory](https://lknzmzd.xyz/#modules) · [Web applications](https://lknzmzd.xyz/#apps) · [Chrome extensions](https://lknzmzd.xyz/#extensions) · [Updates](https://lknzmzd.xyz/updates.html)

The gateway has a single searchable directory. The first three entries launch Career Manager, OWNIT and LearnFlow on their original domains. Six Chrome extension entries point to their public GitHub projects. The details dialog retains the full project description and its input, process and output. Status labels describe project stages and access, without probing external hosts.

- Use the bookmark icon to save a module, then open Saved. Saved IDs and the layout preference stay in the current browser profile. Searches stay on the page.
- Press / to search, or Ctrl+K (⌘ K on Mac) for commands. Try `open ownit`, `extensions`, `modules`, `latest` or `help`.
- Use the footer's Play intro link to replay the identity animation. The gateway opens directly by default.
- All existing module IDs, application URLs, subscription endpoints, and Signals history remain available. No database or Worker migration is required for 3.0.

## Maintaining the directory

Edit `systems.json` for the grid, list, status page and palette. Keep IDs and command keys unique. A pending project has URL `#`. When publishing an extension homepage, replace the GitHub URL with the verified HTTPS URL, update its status from SOURCE, and sync its alias in `routes.json` and fallback link in `index.html`. Use a symbol from `assets/icons.svg` and a tile color defined in `style.css`.

Run `node tests/directory.mjs` to validate the catalog, links, icons, and static content. Serve this directory with `python3 -m http.server 8080 --bind 127.0.0.1` and open http://127.0.0.1:8080/ for local testing. Use test doubles for subscription and administration endpoints during UI checks.

## Static site

The root directory is the deployable site. It uses standard browser modules and local assets, with no build step. `main.js` handles navigation and search. `signals.js` keeps the subscription and admin controls separate from the directory. `archive.js` renders the update history. The service worker only handles same-origin public assets and selected public pages.

Local fonts use the SIL Open Font License. Lucide icons and the font licenses are in `assets/`. The rest of the repository retains its existing license.

## Signals email integration (v2.7)

V2.7 upgrades the working V2.6 subscriber control layer into a controlled email sending layer.

## What V2.7 adds

- Resend REST API integration for Cloudflare Workers.
- Test email endpoint and admin UI button.
- Controlled broadcast endpoint for active subscribers.
- `EMAIL_DRY_RUN` mode so you can test the pipeline without sending real email.
- Campaign logs in Supabase.
- Delivery logs in Supabase.
- Tokenized unsubscribe links included in every broadcast email.
- Optional welcome email after subscribe.
- Admin email status endpoint.
- Frontend `admin.html` email control panel.

## Worker endpoints

```text
GET  /admin/email/status
POST /admin/email/test
POST /admin/email/broadcast
GET  /admin/campaigns
```

All admin endpoints require:

```text
Authorization: Bearer ADMIN_TOKEN
```

## Static deployment

Upload all root files directly to the `lknzmzd-xyz` GitHub repo root. Do not upload the ZIP as a nested folder.

Important root files:

```text
index.html
style.css
main.js
systems.json
updates.json
subscribe.html
unsubscribe.html
admin.html
updates.html
status.html
division.html
privacy.html
backend/
```

## Backend deployment/update

Read:

```text
/backend/README.md
```

Fast path after V2.6 is already working:

1. Run updated `/backend/supabase-signals-subscribers.sql` in Supabase SQL Editor.
2. Add Resend API key only after your sending domain is verified.
3. Keep `EMAIL_DRY_RUN=true` until test sends are proven.
4. Deploy the Worker.
5. Test `/admin/email/status`.
6. Test `/admin/email/test`.
7. Only then enable real sending and broadcast.

## Current production domains

```text
Frontend: https://lknzmzd.xyz
Backend:  https://signals.lknzmzd.xyz
```

## Before broadcasting

Do not broadcast until these are proven:

```text
/admin/email/status works
/admin/email/test works
unsubscribe link works
Supabase campaign log appears
Supabase delivery log appears
```
