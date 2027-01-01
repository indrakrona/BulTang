# BulTang

A 3D kampung badminton game for the phone browser. Play a quick match, climb the eight-level competition from the RT to the world, or play a friend online with a 4-letter code.

## Run it

```
npm install
npm start          # http://localhost:8080
npm test
```

There is no build step. Edit the files in `public/` and restart the server.

## How it fits together

| Path | What it does |
| --- | --- |
| `public/index.html` | All screens and styling |
| `public/game.js` | Scenes, controls, scoring, tournament, online flow |
| `public/logic.js` | Shuttle flight, shots, opponents and difficulty |
| `public/rig.js`, `kit.js`, `crowd.js` | Characters, court, audience |
| `public/foes.js` | How each opponent looks. Their play styles are `FOES` in `logic.js` |
| `public/places.js` | Gang, minimarket, pasar and Senayan, and the `SPONSOR` name and sign |
| `public/sound.js` | Effects and the three songs, generated in the browser |
| `public/online.js` | Online play. Uses the match server here, or claude.ai's live rooms when opened there |
| `server/index.js` | Serves the game and passes messages between two players |

## Change the competition or the sponsor

- Levels, opponents, prizes and strength are the `TOUR` list in `public/logic.js`.
- For the sponsor's official artwork, put the files in `public/` and name them in `SPONSOR` in `public/places.js`: `sign` is the logo board (2.86 to 1, used as supplied), `band` the strip along the shop front (stretched sideways).

## The match server

- Players who enter the same code are put in one room over a WebSocket at `/ws`.
- Matches are not saved. A room disappears when its players leave.
- A player who loses signal has 20 seconds to get the same seat back.
- It limits message size, message rate, connections per address and number of rooms, and only accepts connections from its own page.
- `/health` returns the number of rooms and players.
- Rooms live in memory, so run **one** copy. Restarting it ends matches in progress.

Settings: `PORT` (default 8080) and `PUBLIC_URL` (used in the preview when the link is shared).

## Admin: dashboard and content

Open `/admin`. The first time, the server log shows a one-time setup code (Docker Manager, project `bultang`, logs); enter it and choose a password.

- **Dashboard**: games, visitors, length of games and visits, and who comes back. Days are Jakarta days.
- **Content**: announcement, rules, sponsor, places, music, opponents and the competition. Changes are drafts until you publish. Earlier versions can be brought back.
- **Forgot the password**: set `ADMIN_RESET=1`, update the project, use the new code from the log, then set it back to `0`.
- **Privacy**: each browser gets a random number. No names or IP addresses are stored. Details are deleted after 400 days. Browsers that ask not to be tracked are not counted.
- Everything is in one SQLite file in the `data` volume, with a daily copy kept for 7 days in the same volume.

What the CMS may change is defined in `public/content.js`; the server checks everything against it.

## On deflave.com

https://deflave.com/play/bultang shows this server's game in a frame, so every deploy here reaches Deflave by itself. The frame is one small file on Deflave's hosting, `public_html/bultang/index.html` (repo `deflave`, `website/public/bultang/index.html`). `frame-ancestors` in `server/index.js` lists the websites that may do this; add a new one there if the game's address or Deflave's domain changes.

The game's own address is https://bultang.deflave.com, and the dashboard is https://bultang.deflave.com/admin. The first address, `bultang.31-97-67-61.sslip.io`, leads there (`OLD_DOMAIN` in the project settings).

`public/deflave-ads.js` is a copy of the ad kit in the `deflave` repo (`website/public/js/deflave-ads.js`). It shows Deflave's full-screen ads before the first match and after a match, except in online play, and does nothing on other addresses.

## Deploy to the VPS

1. Push to `main`. GitHub tests the code and publishes `ghcr.io/indrakrona/bultang:main`.
2. Point the domain's A record at the VPS.
3. In Hostinger Docker Manager, create a project named `bultang` from `docker-compose.yml` with `DOMAIN=<your domain>`. Traefik issues the certificate.
4. To ship a new version, push, wait for the build, then update the project.

The server must be able to pull the image, so either the package is public or the VPS is signed in to ghcr.io.

`public/scores.js` is Deflave's daily score table, copied from the `deflave` repo (`website/games/shared/scores.js`; `website/games/copy.sh` copies it here). The server side and the limits are on deflave.com, and lines can be hidden in the CMS under Community > Score tables. Matches against a friend earn no points.

The white Deflave bar on the first and the result screen is not in this repository: `deflave-ads.js` loads it from https://deflave.com/frame.js (`deflave` repo, `website/public/js/deflave-frame.js`). It is hidden whenever `<body data-screen>` is `play`.
