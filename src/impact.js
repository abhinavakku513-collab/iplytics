export const signed = (n, digits = 0) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toFixed(digits)}`;
export const shortNote = (runs) => (runs === 0 ? "a dot ball" : runs === 4 ? "four" : runs === 6 ? "six" : `${runs} ${runs === 1 ? "run" : "runs"}`);

// How two players are alike, in words. The number is which way they both differ from the usual player.
const WORDS = {
  bat: [["come in early", "come in late"], ["face little of the powerplay", "face a lot of the powerplay"], ["face few balls at the death", "face a lot of balls at the death"], ["score slower than usual", "score faster than usual"], ["few dot balls", "plenty of dot balls"], ["fewer fours", "more fours"], ["fewer sixes", "more sixes"], ["get out often", "hard to get out"]],
  bowl: [["rarely bowl in the powerplay", "bowl a lot in the powerplay"], ["rarely bowl at the death", "bowl a lot at the death"], ["hard to score off", "go for more than usual"], ["fewer dot balls", "plenty of dot balls"], ["few boundaries hit off them", "more boundaries hit off them"], ["take wickets often", "wickets are rare"], ["few bowled or lbw", "plenty of bowled and lbw"], ["few stumpings", "plenty of stumpings"]],
};
export const alikeText = (kind, share) => { const t = share.map(([trait, way]) => WORDS[kind][trait][way > 0 ? 1 : 0]).join(", "); return t && `${t[0].toUpperCase()}${t.slice(1)}`; };
