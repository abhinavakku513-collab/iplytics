# IPLytics

IPL statistics and predictions from every match since 2008, updated automatically.

**Live site:** [iplytics.vercel.app](https://iplytics.vercel.app)

## What it shows

- **Home:** a stadium where every seat is a match, coloured by the winner, and a race of career runs and wickets
- **Seasons:** points tables, playoffs, top players and every scorecard
- **Matches:** full scorecards, the win chance after every ball, the overs that changed the game and a run-by-run graph
- **Teams, players and grounds:** a page for each, with records and results
- **Batter v bowler:** every ball between any two players
- **Records:** fastest fifties, best bowling, highest totals, closest finishes and more
- **Match winners:** every ball scored by how much it changed the result, with the greatest escapes and most dramatic matches
- **What if?** Change any ball of any match and see how it would have ended
- **Has anyone won from here?** Set a score and see every past side in nearly the same position
- **Playoff race:** each side's chance of the top four, and what it needs, on any day of any season
- **Specialists and partnerships:** the best in the powerplay and at the death, and the biggest stands
- **Players with a similar style**, and a **daily quiz**
- **Predict:** the win chance from any point in a match, a pre-match prediction and title chances

## How it updates

`.github/workflows/update-data.yml` downloads the latest scorecards from Cricsheet every night from March to June, and once a week in other months. It runs the tests, rebuilds every number, checks the result and saves it to `src/data/`.

New seasons, teams, players and grounds appear without any code change. If a team is renamed, add the old and new names to `pipeline/names.py` so its history stays together. The job shows a warning when it sees a new team name.

Nothing changes on the site if matches go missing, a season is incomplete or the totals are not believable. The checks are in `pipeline/checks.py`.

## How the predictions work

**During a match.** From past first innings, the model learns how many more runs a side usually makes for every number of balls left and wickets in hand, and how much that varies. This says how far ahead or behind a side is, and a logistic curve turns it into a chance of winning. Scoring has risen over the years, so the usual score comes from the last 120 matches.

Tested on 2022-2026, with each season predicted using only earlier ones, the favourite went on to win:

| Point in the match | Favourite won |
|---|---|
| After 10 overs of the first innings | 66% |
| Halfway break | 71% |
| After 10 overs of the chase | 81% |
| After 15 overs of the chase | 87% |

The settings were chosen on 2012-2021 only. Letting the curve change as balls run out, and using a longer run of past matches, cut the error (log loss) on 2022-2026 from 0.518 to 0.515. A coin flip scores 0.693.

It assumes two typical sides. Ratings of the batters and bowlers still to come, and the usual score at the ground, were also tried. They did not improve it, so they were left out. Matches changed by rain have no win chance. The code is in `pipeline/winchance.py`, and `src/winchance.js` does the same sums in the browser.

**Before a match.** Each team has an Elo rating that moves after every result, combined with recent form and the toss. On the same seasons it was right in 50.3% of 362 matches, about as good as a coin flip. The site says so.

## How the other numbers work

**Match winners** (`pipeline/impact.py`). Each ball moves the win chance. The change goes to the batter, and the opposite to the bowler. A run out counts against the player who was out, and byes count for nobody. The official player of the match is in this method's top three 83% of the time. It does not adjust for how good the opponent was. The idea is known as win probability added in baseball, and ESPNcricinfo's Smart Stats has a similar aim.

**Similar players** (`pipeline/style.py`). Each player is described by eight traits, such as when they bat or bowl, dot balls and boundaries, measured against the usual player in the same seasons. The closest players by distance are shown. As a test, each player's matches were split into two halves. From one half, the other half was among the five closest styles for 48% of 146 batters and 32% of 160 bowlers. Picking at random would manage about 3%.

**Playoff race** (`src/playoffs.js`). The rest of the season is played out 4,000 times. Every match is treated as even, because the pre-match model does no better. With no matches left it gives the four sides that really went through in all 19 seasons. The fixtures still to come are not in the data, so during a season opponents are drawn at random.

## Search engines

`npm run build` puts the main facts of every page into its HTML and writes `sitemap.xml` and `robots.txt`. The file `public/google*.html` proves to Google Search Console who owns the site, so keep it.

## Run it

Requires Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

To rebuild the data (Python 3.11 or newer):

```bash
pip install -r requirements.txt
python -m pytest
python -m pipeline.update
```

To test the website in a real browser:

```bash
npx playwright install chromium
npm run build
npm test
```

Both sets of tests run on every pull request (`.github/workflows/test.yml`) and before new data is saved.

`npm run build` also writes an HTML file for every page (`scripts/pages.mjs`), so search engines and shared links can read it. Set `SITE_URL` if the address is not `https://iplytics.vercel.app`.

## Player photos

Players are shown as team shirts. To show a photo instead, put a picture you have the right to use in `public/players/` and list it in `src/data/photos.json`:

```json
{ "V Kohli": { "src": "/players/kohli.jpg", "credit": "Photographer, licence" } }
```

## Data notes

- Abandoned matches with no play are not in the data. Super overs decide the winner but do not count in player figures.
- Points tables follow the usual rules. Matches washed out without a ball are not in the data, so they are added as one point each. Net run rates can differ slightly from the official ones in seasons with rain-shortened matches.
- Full names are kept by hand in `src/data/full_names.json`. Players who are not listed appear with initials, as in the source data.
- Old team names count towards today's team: Delhi Daredevils with Delhi Capitals, and Kings XI Punjab with Punjab Kings. Deccan Chargers and Sunrisers Hyderabad are separate teams.

Contains information from [Cricsheet](https://cricsheet.org), made available under the [ODC Attribution License](https://opendatacommons.org/licenses/by/1-0/).

## Author

KA Abhinav, B.Tech CSE (Cyber Security), SRMIST. GitHub: [@abhinavakku513-collab](https://github.com/abhinavakku513-collab)
