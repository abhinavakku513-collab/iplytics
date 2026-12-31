import { lazy } from "react";
import { prefetch } from "./load";
import { read as route } from "./route";

// One loader for each page. The menu shows the ones with a label.
const load = (get) => { const page = lazy(get); page.get = () => get().then((m) => { page.now = m.default; }); return page; };
export const PAGES = {
  seasons: ["Seasons", load(() => import("./pages/Seasons")), load(() => import("./pages/Season"))],
  playoffs: ["Playoff race", load(() => import("./pages/Playoffs"))],
  teams: ["Teams", load(() => import("./pages/Teams")), load(() => import("./pages/Team"))],
  players: ["Players", load(() => import("./pages/Players")), load(() => import("./pages/Player"))],
  winners: ["Match winners", load(() => import("./pages/Winners"))],
  duels: ["Batter v bowler", load(() => import("./pages/Duels"))],
  grounds: ["Grounds", load(() => import("./pages/Grounds")), load(() => import("./pages/Ground"))],
  records: ["Records", load(() => import("./pages/Records"))],
  predict: ["Predict", load(() => import("./pages/Predict"))],
  quiz: ["Quiz", load(() => import("./pages/Quiz"))],
  stages: [null, load(() => import("./pages/Stages"))],
  partnerships: [null, load(() => import("./pages/Partnerships"))],
};
export const Match = load(() => import("./pages/Match"));

export const MORE = [["stages", "Powerplay and death-over specialists"], ["partnerships", "Partnerships"], ["winners", "Match winners"], ["playoffs", "Playoff race"], ["records", "Records"], ["quiz", "Daily quiz"]];

// Fetches what the first page needs, so the text already on screen stays until the real page can replace it.
export async function prepare() {
  const [page, name] = route();
  const wanted = page === "matches" ? Match : PAGES[page]?.[name && PAGES[page][2] ? 2 : 1];
  await Promise.all([wanted?.get(), prefetch(page, name)]);
}
