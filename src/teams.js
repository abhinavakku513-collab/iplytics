// kit: shirt and bars. trim: second colour. seat: a brighter version that shows up on dark green.
const COLORS = {
  "Mumbai Indians": { kit: "#0b5cad", trim: "#d9b45b", seat: "#4aa3ff" },
  "Chennai Super Kings": { kit: "#f8c51c", trim: "#1f4fa3", seat: "#ffd83d" },
  "Royal Challengers Bengaluru": { kit: "#c3161f", trim: "#e2bd6b", seat: "#ff4b3e" },
  "Kolkata Knight Riders": { kit: "#45256b", trim: "#e6b93f", seat: "#b98af0" },
  "Rajasthan Royals": { kit: "#d9267d", trim: "#1c3f94", seat: "#ff6db3" },
  "Delhi Capitals": { kit: "#17479e", trim: "#d71920", seat: "#7d9bff" },
  "Punjab Kings": { kit: "#b3202c", trim: "#d5d8dc", seat: "#ff9a94" },
  "Sunrisers Hyderabad": { kit: "#ee6a1f", trim: "#16130f", seat: "#ff9340" },
  "Gujarat Titans": { kit: "#1b2a4a", trim: "#c9a765", seat: "#c3d4ea" },
  "Lucknow Super Giants": { kit: "#0b6c86", trim: "#f08a24", seat: "#3ed6d0" },
  "Deccan Chargers": { kit: "#3c4d63", trim: "#c7ced8", seat: "#aebccd" },
  "Kochi Tuskers Kerala": { kit: "#d96a10", trim: "#5b2a86", seat: "#ffb066" },
  "Pune Warriors": { kit: "#2580b8", trim: "#d8dde2", seat: "#8fd2f7" },
  "Rising Pune Supergiants": { kit: "#6b2468", trim: "#e3963e", seat: "#dd9bd6" },
  "Gujarat Lions": { kit: "#d4531c", trim: "#24304f", seat: "#ffb38a" },
};

// A team that is not listed yet gets its own steady colours, worked out from its name.
export function teamColors(name = "") {
  const c = COLORS[name] ?? fromName(name);
  return { ...c, ink: isLight(c.kit) ? "#14231c" : "#fff" };
}

function fromName(name) {
  const hue = [...name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 7);
  return { kit: hex(hue, 60, 34), trim: hex((hue + 150) % 360, 50, 72), seat: hex(hue, 85, 70) };
}

function hex(h, s, l) {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const part = (n) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0");
  };
  return `#${part(0)}${part(8)}${part(4)}`;
}

function isLight(color) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
}

export function shortDate(iso) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export const num = (n) => n.toLocaleString("en-IN");
