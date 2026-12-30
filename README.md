# Shall Strike

A 2D anime chibi side-scrolling shooter for the browser: 6 Shalls, 20 stages in two chapters, 20 bosses. Computer first, works by touch on phones too.

## Controls

| | Computer | Controller (computer only) | Phone |
|---|---|---|---|
| Jump and dodge (change level) | up and down arrows | up and down, or left stick | tap a level |
| Fire a beam | Space or left click | ✕ / A | tap |
| Skills | A and D | □ ○ / X B | tap the skill icons |

On a computer, Settings has a switch that turns controllers on or off.

Four levels are on the character screen: Shall Chill (easy), Shall Fight (normal), Shall Strike (hard) and Shall Perish (maniac). Every stage is harder than the one before, and harder levels give more points and rarer cards. On the two hard levels monsters come in packs (`PACKS` in `game.js`), about twice as many, and on Shall Perish skills take longer to refill. The first win over Stage 10 always gives an Ultra card, one time only.

## Run it

Plain HTML and JavaScript, nothing to install or build. The sound needs a web server, so from this folder run:

```
python3 -m http.server
```

then open http://localhost:8000

## Accounts

On the website, a player can make an account with an ID and a password (the Account tab on the home screen). Stages, cards, songs, scores, name and outfit are then saved online and follow the player to any device. The password is scrambled on the player's device and never sent. There is no email, so a lost password cannot be reset. The server part is in `cloudflare/worker.js`.

## Ladder

Every stage has its own ranking. Without a server each device keeps its own top 10 (`ladder.js` holds an empty address).

For a world ranking, deploy this folder to Cloudflare: `wrangler.jsonc` and `cloudflare/worker.js` serve the game and store the scores in a D1 database that is made on the first deploy.

```
npx wrangler deploy
```

Scores come from the players' own browsers, so they can be faked. To remove one, open the database in the Cloudflare dashboard and run `DELETE FROM scores WHERE stage = 0 AND name = '...'` (stage 1 is 0).

## The vending machine

`wallet.js` holds the rules: prices, chances, posters and when they open. The Cloudflare worker and the page both use it. `helpers.js` describes the friends, `gacha.js` draws the can, and tabs and friends of every player are kept in the `wallets` table.

`admin.html` looks up players and sends tabs or gift boxes. It works only for accounts whose number is in the `admins` table, and that table is filled by hand in the Cloudflare dashboard.

## Credits

Images sponsored by Spadaken. Shäll cards by OtakuAI Studio.

## Art and effects

Character sheets are described in `art/meta.js` (width, height, frames, foot x, foot y, columns and, if the sheet is sharper than usual, its scale). The small `art/bl_*.webp` files hold the closed eyes for blinking. Moving effects are films of a few frames named `art/y_*.webp`; `FILM` in `game.js` lists their frames and columns and `reel()` draws them. The changes of each version are in `Shall-Strike-1.3-changes.pdf`, linked from the News tab.
