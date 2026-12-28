# Shall Strike

A 2D anime chibi side-scrolling shooter for the browser: 6 Shalls, 10 stages, 10 bosses. Computer first, works by touch on phones too.

## Controls

| | Computer | Controller (computer only) | Phone |
|---|---|---|---|
| Jump and dodge (change level) | up and down arrows | up and down, or left stick | tap a level |
| Fire a beam | Space or left click | ✕ / A | tap |
| Skills | A and D | □ ○ / X B | tap the skill icons |

On a computer, Settings has a switch that turns controllers on or off.

Four levels are on the character screen: Shall Chill (easy), Shall Fight (normal), Shall Strike (hard) and Shall Perish (maniac). Every stage is harder than the one before, and harder levels give more points and rarer cards. The first win over Stage 10 always gives an Ultra card, one time only.

## Run it

Plain HTML and JavaScript, nothing to install or build. The sound needs a web server, so from this folder run:

```
python3 -m http.server
```

then open http://localhost:8000

## Ladder

Every stage has its own ranking. Without a server each device keeps its own top 10 (`ladder.js` holds an empty address).

For a world ranking, deploy this folder to Cloudflare: `wrangler.jsonc` and `cloudflare/worker.js` serve the game and store the scores in a D1 database that is made on the first deploy.

```
npx wrangler deploy
```

Scores come from the players' own browsers, so they can be faked. To remove one, open the database in the Cloudflare dashboard and run `DELETE FROM scores WHERE stage = 0 AND name = '...'` (stage 1 is 0).

## Credits

Images sponsored by Spadaken. Shäll cards by OtakuAI Studio.
