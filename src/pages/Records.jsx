import { useState } from "react";
import records from "../data/records.json";
import { TeamTag } from "../parts/Bits";
import { fullName } from "../names";
import { link, useTitle } from "../route";
import { shortDate } from "../teams";

const TABS = { batting: "Batting", bowling: "Bowling", team: "Teams", close: "Close finishes" };

function Row({ row, person }) {
  const [value, a, b, c, ...rest] = row;
  const [id, , date] = person ? rest : [c, ...rest];
  return (
    <li>
      <b>{value}</b>
      <span>{person ? <a href={link("players", a)}>{fullName(a)}</a> : <TeamTag name={a} />}<br /><small>{person ? `${b} against ${c}` : `against ${b}`}, <a href={link("matches", id)}>{shortDate(date)}</a></small></span>
    </li>
  );
}

export default function Records() {
  const [tab, setTab] = useState("batting");
  const [open, setOpen] = useState({});
  useTitle("Records");
  const person = tab === "batting" || tab === "bowling";
  return (
    <div className="wrap page">
      <h1>Records</h1>
      <div className="controls">{Object.entries(TABS).map(([k, label]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{label}</button>)}</div>
      <div className="record-grid" key={tab}>
        {Object.entries(records[tab]).map(([title, rows]) => {
          const all = open[title];
          return (
            <section key={title}>
              <h2>{title}</h2>
              <ol className="record-list">{rows.slice(0, all ? rows.length : 5).map((r, i) => <Row key={i} row={r} person={person} />)}</ol>
              {rows.length > 5 && <button onClick={() => setOpen({ ...open, [title]: !all })}>{all ? "Show fewer" : `Show all ${rows.length}`}</button>}
            </section>
          );
        })}
      </div>
      <p className="note">Based on every ball in the data since 2008. Fifties and hundreds are timed in balls faced.</p>
    </div>
  );
}
