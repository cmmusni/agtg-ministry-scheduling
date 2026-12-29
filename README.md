# AGTG Ministry Scheduling

Frontend for assigning church members to ministries. It uses the
`agtg-membership` backend.

- **Admins** log in with their membership account, create a link for each month,
  and see everything on a calendar.
- **Members** open the availability link (no login), find their name, and block
  the Sundays they can't serve.
- **Cellgroup leaders** open the leaders' link (no login), pick their name and ministry,
  then select members for each Sunday.

Only owners, or users with admin access to the "Ministry Management" menu, can
use the admin pages.

## Run locally

Start the backend and apply its migrations first, then:

```bash
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5174.

## Google sign-in (optional)

Members and leaders can secure their name with the Google account that matches
their email in member management. Everything works without it.

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials),
   create an OAuth client ID of type "Web application".
2. Under "Authorized JavaScript origins", add this app's address. For local use,
   add both `http://localhost` and `http://localhost:5174`.
3. Set the client ID as `GOOGLE_CLIENT_ID` in the backend and restart it. This
   app gets the ID from the backend, so it needs no setting of its own.

## Deploy

Run `npm run build` and host the `dist` folder. The host must serve `index.html`
for unknown paths, otherwise links such as `/schedule/<token>` return 404.
