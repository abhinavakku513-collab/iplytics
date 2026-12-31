import { lazy, Suspense } from "react";
import stats from "./data/stats.json";
import Home from "./pages/Home";
import { link, useRoute } from "./route";
import { shortDate } from "./teams";

const Teams = lazy(() => import("./pages/Teams"));
const Team = lazy(() => import("./pages/Team"));
const Players = lazy(() => import("./pages/Players"));
const Player = lazy(() => import("./pages/Player"));
const Predict = lazy(() => import("./pages/Predict"));

const PAGES = [["", "Home"], ["teams", "Teams"], ["players", "Players"], ["predict", "Predict"]];

function Page({ route: [page, name] }) {
  if (page === "teams") return name ? <Team key={name} name={name} /> : <Teams />;
  if (page === "players") return name ? <Player key={name} name={name} /> : <Players />;
  if (page === "predict") return <Predict />;
  return <Home />;
}

export default function App() {
  const route = useRoute();
  return (
    <>
      <header className="top">
        <a className="brand" href={link("")}><img src="/favicon.svg" alt="" width="26" height="26" />IPLytics</a>
        <nav aria-label="Main">
          {PAGES.map(([path, label]) => <a key={label} href={link(path)} aria-current={route[0] === path ? "page" : undefined}>{label}</a>)}
        </nav>
      </header>
      <main>
        <Suspense fallback={<p className="wrap loading">Loading the scorebook</p>}><Page route={route} /></Suspense>
      </main>
      <footer className="wrap foot">
        <p>Data up to {shortDate(stats.meta.last_match)}, last checked {shortDate(stats.meta.checked)}. New matches are added automatically.</p>
        <p>Contains information from <a href="https://cricsheet.org">Cricsheet</a>, made available under the <a href="https://opendatacommons.org/licenses/by/1-0/">ODC Attribution License</a>. An independent student project, not connected with the BCCI or the IPL.</p>
      </footer>
    </>
  );
}
