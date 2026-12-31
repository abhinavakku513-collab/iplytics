# IPLytics

IPL statistics and predictions from every match since 2008, updated automatically.

**Live site:** [iplytics.vercel.app](https://iplytics.vercel.app)

## What it shows

- **Home:** a stadium where every seat is a match, coloured by the winner; a race of career runs and wickets through the seasons; and a season-by-season table
- **Teams:** wins each season, best players, records and results against every other team
- **Players:** a page for every player with season totals, scoring by stage of the innings, dismissals, best performances and results against each team, plus search and comparison
- **Predict:** the chance of each team winning a match, and title chances for the next season

## How it updates

`.github/workflows/update-data.yml` downloads the latest scorecards from Cricsheet every night from March to June, and once a week in other months. It runs the tests, rebuilds every number, checks the result and saves it to `src/data/`.

New seasons, teams, players and grounds appear without any code change. If a team is renamed, add the old and new names to `pipeline/names.py` so its history stays together. The job shows a warning when it sees a new team name.

Nothing changes on the site if matches go missing, a season is incomplete or the totals are not believable. The checks are in `pipeline/checks.py`.

## How the predictions work

Each team has an Elo rating that moves after every result. A logistic regression combines the rating gap, form over the last five matches and the toss. Title chances come from simulating the season 20,000 times.

The accuracy shown on the Predict page comes from the last five finished seasons, each predicted using only earlier ones. On 2022-2026 it is about as good as a coin flip (50.3% of 362 matches). Player form and home advantage were also tried and did not help enough to keep. The model does not know about injuries, auctions or team line-ups.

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

## Player photos

Players are shown as team shirts. To show a photo instead, put a picture you have the right to use in `public/players/` and list it in `src/data/photos.json`:

```json
{ "V Kohli": { "src": "/players/kohli.jpg", "credit": "Photographer, licence" } }
```

## Data notes

- Abandoned matches with no play are not in the data. Super overs decide the winner but do not count in player figures.
- Old team names count towards today's team: Delhi Daredevils with Delhi Capitals, and Kings XI Punjab with Punjab Kings. Deccan Chargers and Sunrisers Hyderabad are separate teams.

Contains information from [Cricsheet](https://cricsheet.org), made available under the [ODC Attribution License](https://opendatacommons.org/licenses/by/1-0/).

## Author

KA Abhinav, B.Tech CSE (Cyber Security), SRMIST. GitHub: [@abhinavakku513-collab](https://github.com/abhinavakku513-collab)
