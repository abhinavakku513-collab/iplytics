import full from "./data/full_names.json";

// The data gives initials ("V Kohli"). Full names are kept by hand in src/data/full_names.json.
export const fullName = (name) => full[name] ?? name;
export const matches = (words, name, team = "") => {
  const text = `${name} ${fullName(name)} ${team}`.toLowerCase();
  return words.every((w) => text.includes(w));
};
