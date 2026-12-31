const COLORS = {
  "Mumbai Indians": { primary: "#004BA0", secondary: "#0067CF", accent: "#00A3E0" },
  "Chennai Super Kings": { primary: "#F7B731", secondary: "#E6A020", accent: "#FCD116" },
  "Royal Challengers Bengaluru": { primary: "#C70000", secondary: "#A00000", accent: "#FF4A33" },
  "Kolkata Knight Riders": { primary: "#552583", secondary: "#3A225D", accent: "#B06BC4" },
  "Rajasthan Royals": { primary: "#E91E8C", secondary: "#C41870", accent: "#FF45A8" },
  "Delhi Capitals": { primary: "#004C93", secondary: "#C01C2B", accent: "#3D8FE0" },
  "Punjab Kings": { primary: "#AA4545", secondary: "#C41230", accent: "#F0525F" },
  "Sunrisers Hyderabad": { primary: "#F26522", secondary: "#D84F10", accent: "#FF8040" },
  "Gujarat Titans": { primary: "#334480", secondary: "#1C2B5A", accent: "#7DB7E5" },
  "Lucknow Super Giants": { primary: "#A72056", secondary: "#841A44", accent: "#E85A90" },
  "Deccan Chargers": { primary: "#4A5A6A", secondary: "#2F3B47", accent: "#A9BCD0" },
  "Kochi Tuskers Kerala": { primary: "#E07B00", secondary: "#6B2C91", accent: "#FFA63D" },
  "Pune Warriors": { primary: "#2F9BE3", secondary: "#1D6FA8", accent: "#6CC1F5" },
  "Rising Pune Supergiants": { primary: "#7B2C6F", secondary: "#4E1C47", accent: "#D07AC2" },
  "Gujarat Lions": { primary: "#E04F16", secondary: "#A83A0F", accent: "#FF8A5C" },
};

// A team that is not listed yet gets its own steady colour, worked out from its name.
export function teamColors(name = "") {
  if (COLORS[name]) return COLORS[name];
  const hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  return { primary: hslToHex(hue, 60, 40), secondary: hslToHex(hue, 60, 28), accent: hslToHex(hue, 80, 68) };
}

function hslToHex(h, s, l) {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const part = (n) => {
    const k = (n + h / 30) % 12;
    const v = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * v).toString(16).padStart(2, "0");
  };
  return `#${part(0)}${part(8)}${part(4)}`;
}

export function shortDate(iso) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
