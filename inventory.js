// The appliance inventory (HSH-65): appliances as items in an RPG-style inventory.
// The game look never hides the facts: what it is, when it was bought, until when it's covered.

const P = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
// Line-art icons, one weight, in the same hand as Clé.
export const ICONS = {
  fridge: `<rect x="6" y="2.5" width="12" height="19" rx="2.2"/><path d="M6 10h12M9 5.5v2.5M9 12.5v3.5"/>`,
  stove: `<rect x="4" y="8" width="16" height="13" rx="2"/><rect x="7" y="12" width="10" height="6" rx="1"/><path d="M7 5h.01M12 5h.01M17 5h.01"/>`,
  washer: `<rect x="5" y="2.5" width="14" height="19" rx="2.2"/><path d="M5 7h14M8 4.8h.01"/><circle cx="12" cy="14" r="4.3"/><path d="M9.6 14.6c1.2 1 3.6 1 4.8 0"/>`,
  dryer: `<rect x="5" y="2.5" width="14" height="19" rx="2.2"/><path d="M5 7h14M8 4.8h.01M11 4.8h5"/><circle cx="12" cy="14" r="4.3"/><path d="M10.2 13.3a1.8 1.8 0 0 1 3.6 0"/>`,
  dishwasher: `<rect x="5" y="2.5" width="14" height="19" rx="2.2"/><path d="M5 8h14M9 5.3h6M8 12.5h8M8 15.5h8M8 18.5h8"/>`,
  "water-heater": `<rect x="7" y="2.5" width="10" height="17" rx="5"/><path d="M10 21.5v-2M14 21.5v-2M10 9h4M12 12.5c-1.3 1.4-1.3 2.6 0 3.5c1.3-.9 1.3-2.1 0-3.5"/>`,
  other: `<path d="M12 2.8l8 4.5v9.4L12 21.2l-8-4.5V7.3z"/><path d="M12 12l8-4.6M12 12v9.2M12 12L4 7.4"/>`,
};
export const icon = (kind, size = 34) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" ${P} aria-hidden="true">${ICONS[kind] || ICONS.other}</svg>`;

const DAY = 864e5;
// How well an item is covered today: the later of the maker's warranty and the legal warranty.
export function coverage(a, legal, today) {
  const ends = [a.warranty_end ? new Date(a.warranty_end + "T00:00") : null, legal?.until || null].filter(Boolean);
  if (!ends.length) return { state: "unknown" };
  const end = new Date(Math.max(...ends)), left = Math.round((end - today) / DAY);
  if (left < 0) return { state: "ended", end, left };
  const start = a.bought ? new Date(a.bought + "T00:00") : null;
  const pct = start && end > start ? Math.max(4, Math.min(100, Math.round(100 * (end - today) / (end - start)))) : 100;
  return { state: left <= 90 ? "soon" : "ok", end, left, pct };
}

// "5 years left", "8 months left", "12 days left", in plain words.
export function leftText(t, left) {
  if (left >= 365) { const y = Math.floor(left / 365.25); return t("inv_left_y", y); }
  if (left >= 45) return t("inv_left_m", Math.round(left / 30.44));
  return t("inv_left_d", left);
}

// Which item the card shows when nothing is picked: the one whose cover ends soonest, else the first.
export function pickDefault(items, covOf) {
  const live = items.map(a => [a, covOf(a)]).filter(([, c]) => c.state === "soon" || c.state === "ok").sort((x, y) => x[1].left - y[1].left);
  return (live[0] || [items[0]])[0];
}
