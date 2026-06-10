#  IPLytics — IPL Analytics & Prediction Portal

> A full-stack cricket intelligence platform built on 816 IPL matches (2008–2020), featuring interactive statistical dashboards and ML-powered match predictions.

![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=flat-square&logo=python&logoColor=white)
![Scikit-Learn](https://img.shields.io/badge/Scikit--Learn-ML-F7931E?style=flat-square&logo=scikit-learn&logoColor=white)
![React](https://img.shields.io/badge/React-Vite-61DAFB?style=flat-square&logo=react&logoColor=white)
![Power BI](https://img.shields.io/badge/Power%20BI-Dashboard-F2C811?style=flat-square&logo=powerbi&logoColor=black)
![Dataset](https://img.shields.io/badge/Dataset-Kaggle%20IPL-20BEFF?style=flat-square&logo=kaggle&logoColor=white)
![Matches](https://img.shields.io/badge/Matches-816-orange?style=flat-square)
![Data Points](https://img.shields.io/badge/Data%20Points-193K%2B-gold?style=flat-square)

---

## Preview

![IPLytics Dashboard](./preview.png)

---

##  Machine Learning Models

### Model 1 — Match Winner Prediction
| Property | Details |
|---|---|
| Algorithm | Random Forest Classifier |
| Input Features | Team 1, Team 2, Venue, Toss Winner, Toss Decision |
| Output | Predicted Match Winner |

**Example:**
```
Input:  MI vs CSK | Venue: Wankhede | Toss: MI (bat)
Output: Mumbai Indians 
```

---

### Model 2 — IPL Champion Prediction
| Property | Details |
|---|---|
| Algorithm | Logistic Regression |
| Input Features | Historical team performance, win statistics, season results |
| Output | Champion probability for every team + `ipl_predictions.csv` |

**Example:**
```
Season 2027 Predictions:
MI    → 18.5%
CSK   → 16.2%
RCB   → 14.8%
GT    → 11.3%
```
The output CSV (`ipl_predictions.csv`) is integrated directly into Power BI for visual reporting.

---

##  Dashboard Sections

| Section | What It Shows |
|---|---|
| **Home / Overview** | Total Matches, Runs, Wickets, IPL-wide KPIs |
| **Orange Cap Analysis** | Top run scorers, season-wise batting performance |
| **Purple Cap Analysis** | Top wicket takers, bowling analysis |
| **Season Winners** | IPL champions across all seasons |
| **Team Analysis** | Wins, win %, top batsmen & bowlers per team |
| **Team Comparison** | Head-to-head stats between any two teams |
| **Venue Analysis** | Match stats, avg runs, most successful teams per venue |
| **Predictions** | Match winner prediction + Champion probability estimator |

---

## Dataset

**Source:** [Kaggle — IPL Dataset](https://www.kaggle.com/datasets/manasgarg/ipl)

| File | Key Columns |
|---|---|
| `matches.csv` | Season, Team1, Team2, Venue, Toss Winner, Toss Decision, Winner |
| `deliveries.csv` | Match ID, Batsman, Bowler, Runs, Wickets, Ball-by-ball data |

Used for dashboard creation, statistical analysis, and ML model training.

---

##  Tech Stack

### Analytics & Visualization
- **Power BI** — Interactive dashboards with DAX measures, slicers, KPI cards
- **React + Vite** — Web frontend portal

### Machine Learning & Data Processing
- **Python** — Core programming language
- **Pandas & NumPy** — Data wrangling and feature engineering
- **Scikit-Learn** — ML model training (Random Forest, Logistic Regression)
- **Joblib** — Model serialization and loading

---

##  Project Structure

```
iplytics/
├── src/
│   ├── App.jsx              # Main React application
│   └── main.jsx             # Entry point
├── ml/
│   ├── match_predictor.py   # Random Forest match winner model
│   ├── champion_predictor.py # Logistic Regression champion model
│   └── ipl_predictions.csv  # Model output (used in Power BI)
├── data/
│   ├── matches.csv          # IPL match-level data (2008–2020)
│   └── deliveries.csv       # Ball-by-ball delivery data
├── public/
├── README.md
└── package.json
```

---

##  Getting Started

### Prerequisites
- Node.js v18+
- Python 3.10+

### Frontend Setup
```bash
git clone https://github.com/YOUR_USERNAME/iplytics.git
cd iplytics
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173)

### ML Models Setup
```bash
pip install pandas numpy scikit-learn joblib
python ml/match_predictor.py
python ml/champion_predictor.py
```

---

##  Live Demo

  [iplytics.vercel.app](https://iplytics.vercel.app)

---

##  Roadmap

- [x] Power BI analytics dashboard
- [x] Match winner prediction (Random Forest)
- [x] Champion probability prediction (Logistic Regression)
- [x] React web portal
- [ ] Streamlit integration for ML model UI
- [ ] Player performance prediction
- [ ] Live IPL data integration

---

##  Author

**Abhinav**
B.Tech CSE (Cyber Security) — SRMIST
GitHub:[@abhinavakku513-collab](https://github.com/abhinavakku513-collab)

---

##  License

[MIT](./LICENSE)