# Wedding invitation

An invitation website guests open from a link, with online replies and a private dashboard for the hosts.

| Page | Who it is for |
| --- | --- |
| `/` | Guests: the invitation and reply form |
| `/dashboard` | Hosts: approve replies, send confirmations, download the list |

## Run it

Requires Node.js 24.2 or newer.

1. `npm install`
2. Copy `.env.example` to `.env` and set `DASHBOARD_PASSWORD`.
3. `npm start`, then open http://localhost:3000

`npm run dev` restarts the server when files change. `npm test` runs the tests.

## Make it yours

Edit `config/wedding.json`, then restart. Names, dates, venues, programme, notes and contact all live there.

- **Dates** include the UTC offset: `2027-09-04T11:00:00+02:00` is 11:00 in Lusaka.
- **Map links**: paste the link from Share in Google Maps as `"mapUrl"`. Without one, `"coordinates"` (`"latitude,longitude"`) are used, or a search for the venue's name.
- **Replies** close by themselves after `rsvpDeadline`.
- **Portraits**: put files in `public/photos/` and set `"photo": "bride.jpg"`. Without one, an initial is shown.
- **Gallery**: add entries such as `{ "file": "lake.jpg", "description": "The two of us at the lake" }`. The section is hidden while the list is empty.
- **Colours** are at the top of `public/css/base.css`.

## Dashboard password

`DASHBOARD_PASSWORD` is the first password. **Change password** in the dashboard replaces it and signs out every other device.

Forgotten it? Set `DASHBOARD_PASSWORD` to something new (in `.env` on your computer, or under environment variables on Netlify), then restart or redeploy. The new value works straight away.

## How a reply works

1. A guest replies and appears as **Pending**. Guests who cannot come are listed as **Can't attend**.
2. A host approves or declines. Automatic approval can be switched on in the dashboard.
3. **Send confirmation** opens WhatsApp with the guest's message and reference number ready to send.

## Put it online

The site is made for Netlify's free plan.

1. Sign in at https://app.netlify.com with GitHub and import this repository. `netlify.toml` fills in the build settings.
2. Add the environment variable `DASHBOARD_PASSWORD` with a strong password **before** the first deploy.
3. Deploy, then make sure the project's visibility is **public**, so guests can open it.

Good to know:

- The free plan has 300 credits a month and each production deploy uses 15. If they run out, the site is paused until the next month, so collect your edits and push them together.
- Every push to `main` is a production deploy.
- After renaming the site on Netlify, redeploy once so link previews use the new address.
- Download the CSV from the dashboard from time to time as a backup.

## Structure

```
config/wedding.json   The wedding's details
views/                HTML templates
public/               CSS, browser JavaScript, images, photos
scripts/build.js      Turns the above into the finished pages in dist/
server/               The API: replies, guests, sign-in, storage
netlify/functions/    Runs the API on Netlify
test/                 Automated tests
data/                 Replies saved while running on your computer (never committed)
```

Replies are stored in Netlify Blobs. On your computer, the same code uses Netlify's local version of it.
