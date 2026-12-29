# Wedding invitation

An invitation website guests open from a link, with online replies and a private dashboard for the hosts.

| Page | Who it is for |
| --- | --- |
| `/` | Guests: the invitation and reply form |
| `/dashboard` | Hosts: approve replies, send confirmations, download the list |

## Run it

Requires Node.js 22.13 or newer.

1. `npm install`
2. Copy `.env.example` to `.env` and set `DASHBOARD_PASSWORD`.
3. `npm start`, then open http://localhost:3000

`npm run dev` restarts the server when files change. `npm test` runs the tests.

## Make it yours

Edit `config/wedding.json`, then restart. Names, dates, venues, programme, notes and contact all live there.

- **Dates** include the UTC offset: `2027-09-04T11:00:00+02:00` is 11:00 in Lusaka.
- **Map links** use a venue's `coordinates` (`"latitude,longitude"`). Remove them to search by name instead. To copy exact ones, right-click the spot in Google Maps.
- **Replies** close by themselves after `rsvpDeadline`.
- **Portraits**: put files in `public/photos/` and set `"photo": "bride.jpg"`. Without one, an initial is shown.
- **Gallery**: add entries such as `{ "file": "lake.jpg", "description": "The two of us at the lake" }`. The section is hidden while the list is empty.
- **Colours** are at the top of `public/css/base.css`.

## Dashboard password

`DASHBOARD_PASSWORD` is the first password. **Change password** in the dashboard replaces it and signs out every other device.

Forgotten it? Run `npm run reset-password`, then sign in with `DASHBOARD_PASSWORD` again.

## How a reply works

1. A guest replies and appears as **Pending**. Guests who cannot come are listed as **Can't attend**.
2. A host approves or declines. Automatic approval can be switched on in the dashboard.
3. **Send confirmation** opens WhatsApp with the guest's message and reference number ready to send.

## Put it online

Use a host that runs Node.js **and offers a persistent disk**. Without one, replies are lost on each restart.

**Render:** `render.yaml` sets up everything below. Open https://render.com/deploy?repo=https://github.com/Lwaano/Wedding_invitation_link, sign in, choose a strong dashboard password and confirm. Later pushes to `main` go live automatically.

**Any other host:**

- Build command: `npm install`. Start command: `npm start`.
- Set `NODE_ENV=production`, `DASHBOARD_PASSWORD`, and `DATA_DIR` (the disk's folder).
- The site must be served over https, or signing in to the dashboard will not work in production mode.
- Back up `wedding.db` in `DATA_DIR`, and download the CSV from time to time.

## Structure

```
config/wedding.json   The wedding's details
server/               Express app: pages, replies, guests, sign-in, storage
views/                HTML templates
public/               CSS, browser JavaScript, images, photos
test/                 Automated tests
data/                 The guest database (created on first start, never committed)
```
