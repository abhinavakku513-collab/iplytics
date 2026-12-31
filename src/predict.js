// Uses the weights and ratings saved by pipeline/model.py. Keep the features in the same order as there.
export function winChance(model, team1, team2, tossWinner, tossDecision) {
  const first = tossDecision === "bat" ? tossWinner : tossWinner === team1 ? team2 : team1;
  const x = [
    (model.ratings[team1] - model.ratings[team2]) / 100,
    model.form[team1] - model.form[team2],
    tossWinner === team1 ? 1 : -1,
    first === team1 ? 1 : -1,
  ];
  return 1 / (1 + Math.exp(-x.reduce((sum, v, i) => sum + v * model.weights[i], 0)));
}

export function predictMatch(model, form, h2h, venues) {
  const { team1, team2, venue } = form;
  const p = winChance(model, team1, team2, form.toss_winner, form.toss_decision);
  const best = Math.round(100 * Math.max(p, 1 - p));
  const record = h2h[`${team1}_vs_${team2}`] || h2h[`${team2}_vs_${team1}`];
  const ground = venues.find((v) => v.name === venue);
  const wins = (t) => (record.team1 === t ? record.team1_wins : record.team2_wins);
  return {
    winner: p >= 0.5 ? team1 : team2,
    winner_prob: best,
    loser_prob: 100 - best,
    confidence: best >= 65 ? "clear favourite" : best >= 56 ? "slight favourite" : "nearly even",
    key_factors: [
      `Rating: ${team1} ${Math.round(model.ratings[team1])}, ${team2} ${Math.round(model.ratings[team2])}`,
      record ? `Head-to-head: ${team1} ${wins(team1)}, ${team2} ${wins(team2)} (for context, not used)` : "They have never met",
      ground && `At ${venue}, the side batting first won ${ground.bat_first_wins} of ${ground.decided} (for context, not used)`,
    ].filter(Boolean),
  };
}
