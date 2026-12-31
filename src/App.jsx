import { Suspense, useEffect, useRef } from "react";
import stats from "./data/stats.json";
import Home from "./pages/Home";
import { Match, MORE, PAGES } from "./pages.js";
import { link, useRoute, useTitle } from "./route";
import { shortDate } from "./teams";

function Missing() {
  useTitle("Page not found");
  return <div className="wrap page"><h1>Nothing at this address</h1><p><a href={link("")}>Go to the home page</a></p></div>;
}

function Page({ route: [page, name, other] }) {
  if (!page) return <Home />;
  if (page === "matches" && name) { const One = Match.now ?? Match; return <One key={name} id={name} />; }
  if (!PAGES[page]) return <Missing />;
  const [List, One] = PAGES[page].slice(1).map((p) => p.now ?? p);
  return name && One ? <One key={name} slug={name} /> : <List first={name} second={other} />;
}

export default function App() {
  const route = useRoute();
  const nav = useRef(null);
  // On a phone the menu scrolls sideways, so bring the current page into view.
  useEffect(() => { const a = nav.current.querySelector("[aria-current]"); if (a) nav.current.scrollLeft = a.offsetLeft - 80; }, [route]);
  return (
    <>
      <header className="top">
        <a className="brand" href={link("")}><img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width="26" height="26" />IPLytics</a>
        <nav aria-label="Main" ref={nav}>
          {Object.entries(PAGES).filter(([, [label]]) => label).map(([path, [label]]) => <a key={path} href={link(path)} aria-current={route[0] === path ? "page" : undefined}>{label}</a>)}
        </nav>
      </header>
      <main>
        <Suspense fallback={<p className="wrap loading">Loading the scorebook</p>}><Page route={route} /></Suspense>
      </main>
      <footer className="wrap foot">
        <nav aria-label="More pages">{MORE.map(([path, label]) => <a key={path} href={link(path)}>{label}</a>)}</nav>
        <p>Data up to {shortDate(stats.meta.last_match)}, last checked {shortDate(stats.meta.checked)}. New matches are added automatically.</p>
        <p>Contains information from <a href="https://cricsheet.org">Cricsheet</a>, made available under the <a href="https://opendatacommons.org/licenses/by/1-0/">ODC Attribution License</a>. An independent student project, not connected with the BCCI or the IPL.</p>
      </footer>
    </>
  );
}
