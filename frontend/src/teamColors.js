// Team colors are user/browser preferences until persisted by the backend.
export const TEAM_COLORS = [
  { label: "Midnight Navy", value: "#001F3F" },
  { label: "Ocean Blue", value: "#0077B6" },
  { label: "Emerald", value: "#008F73" },
  { label: "Royal Plum", value: "#7542A8" },
  { label: "Coral", value: "#E56A54" },
  { label: "Golden Amber", value: "#D59B2A" },
];

const key = (userId, teamId) =>
  `meettask.team-color.${userId ?? "account"}.${teamId}`;

const PREVIOUS_COLORS = {
  "#2563eb": "#0077B6",
  "#059669": "#008F73",
  "#7c3aed": "#7542A8",
  "#ea580c": "#D59B2A",
  "#e11d48": "#E56A54",
  "#0d9488": "#008F73",
  "#005b99": "#0077B6",
  "#ff7a66": "#E56A54",
  "#ffb6c1": "#E56A54",
  "#b8a6e3": "#7542A8",
  "#a4d65e": "#008F73",
};

export function getTeamColor(userId, teamId) {
  try {
    const saved = localStorage.getItem(key(userId, teamId));
    if (!saved) return TEAM_COLORS[0].value;
    const normalized = saved.toLowerCase();
    if (PREVIOUS_COLORS[normalized]) return PREVIOUS_COLORS[normalized];
    return TEAM_COLORS.find(c => c.value.toLowerCase() === normalized)?.value ?? TEAM_COLORS[0].value;
  } catch {
    return TEAM_COLORS[0].value;
  }
}

export function setTeamColor(userId, teamId, color) {
  if (!TEAM_COLORS.some(c => c.value === color)) return;
  try { localStorage.setItem(key(userId, teamId), color); }
  catch { /* Preferences are optional, backend teams remain unchanged. */ }
}
